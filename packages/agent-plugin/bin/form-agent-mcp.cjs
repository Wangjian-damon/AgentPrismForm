#!/usr/bin/env node
"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// dist/types.js
var require_types = __commonJS({
  "dist/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
  }
});

// dist/expression/types.js
var require_types2 = __commonJS({
  "dist/expression/types.js"(exports2) {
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

// dist/expression/safeV1.js
var require_safeV1 = __commonJS({
  "dist/expression/safeV1.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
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
    function callFn(name, args) {
      switch (name) {
        case "isEmpty": {
          const v = args[0];
          return v == null || v === "" || Array.isArray(v) && v.length === 0;
        }
        case "len": {
          const v = args[0];
          if (typeof v === "string" || Array.isArray(v))
            return v.length;
          return 0;
        }
        case "includes": {
          const hay = args[0];
          const needle = args[1];
          if (typeof hay === "string")
            return hay.includes(String(needle));
          if (Array.isArray(hay))
            return hay.includes(needle);
          return false;
        }
        case "min":
          return Math.min(...args.map(Number));
        case "max":
          return Math.max(...args.map(Number));
        case "abs":
          return Math.abs(Number(args[0]));
        case "str":
          return String(args[0] ?? "");
        case "num":
          return Number(args[0]);
        case "bool":
          return args[0] === "0" ? false : !!args[0];
        default:
          throw new types_1.ExpressionError("EXPR_FORBIDDEN_CALL", `\u975E\u767D\u540D\u5355\u51FD\u6570: ${name}`);
      }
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

// dist/expression/index.js
var require_expression = __commonJS({
  "dist/expression/index.js"(exports2) {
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
      const keys = Object.keys(context);
      const values = Object.values(context);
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

// dist/utils.js
var require_utils = __commonJS({
  "dist/utils.js"(exports2) {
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

// dist/validate.js
var require_validate = __commonJS({
  "dist/validate.js"(exports2) {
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

// dist/relations.js
var require_relations = __commonJS({
  "dist/relations.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.resolveRelations = resolveRelations;
    exports2.resolveRelationChain = resolveRelationChain;
    var utils_1 = require_utils();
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
              const newVal = (0, utils_1.calculateValueFromLogicStr)(injects, rel.logic, expressionOptions);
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
              const newVisible = (0, utils_1.calculateValueFromLogicStr)(injects, rel.logic, expressionOptions);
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
              const newDisabled = (0, utils_1.calculateValueFromLogicStr)(injects, rel.logic, expressionOptions);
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

// dist/FormCore.js
var require_FormCore = __commonJS({
  "dist/FormCore.js"(exports2) {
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
                  const expr = initVal.startsWith("return ") ? initVal : "return " + initVal;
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
          if (!opts?.skipVerify) {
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
          relations: localRels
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

// dist/fromOldConfig.js
var require_fromOldConfig = __commonJS({
  "dist/fromOldConfig.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.oldConfigToSchema = oldConfigToSchema;
    exports2.convertComponent = convertComponent;
    exports2.inferType = inferType;
    function oldConfigToSchema(oldConfig, options) {
      const nodes = options?.nodes ?? oldConfig.nodes;
      const nodeExtras = nodes ? extractLabelsFromNodes(nodes) : {};
      const datasetMap = {};
      if (options?.datasets) {
        for (const ds of options.datasets) {
          if (ds.id)
            datasetMap[ds.id] = ds;
        }
      }
      const items = oldConfig.components.filter((comp) => comp != null).map((comp) => {
        const key = comp.sourcePath.replace(/^form\./, "");
        const nodeInfo = nodeExtras[key] || nodeExtras[comp.id || ""] || {};
        const mergedHints = {
          ...options?.componentTypeHints,
          ...nodeInfo.typeHint ? { [key]: nodeInfo.typeHint } : {}
        };
        const taskHint = options?.taskTypeHints?.[key] || options?.taskTypeHints?.[comp.id || ""];
        return convertComponent(comp, mergedHints, nodeInfo.label, taskHint, nodeInfo.description, nodeInfo.nodeProps);
      });
      let groups;
      if (nodes) {
        const boundaries = extractGroupsFromNodes(nodes, items.length);
        if (boundaries.length > 0) {
          groups = boundaries.map((b) => ({
            key: b.key,
            title: b.title || void 0,
            description: b.description,
            items: items.slice(b.startIndex, b.endIndex + 1)
          }));
        } else {
          groups = [{ key: "default", title: options?.groupTitle, items }];
        }
      } else {
        groups = [{ key: "default", title: options?.groupTitle, items }];
      }
      return {
        version: "2.0",
        storageKey: options?.storageKey,
        groups,
        apis: (oldConfig.apis || []).map((api) => convertApi(api, datasetMap[api.id])),
        submitApi: (oldConfig.apis || []).find((a) => a.scene === "submit")?.id
      };
    }
    function convertComponent(comp, typeHints, labelFromNode, taskHint, descriptionFromNode, nodeProps) {
      const key = comp.sourcePath.replace(/^form\./, "");
      const baseType = typeHints?.[key] || typeHints?.[comp.id || ""] || inferType(comp);
      const type = taskHint ? "task" : baseType;
      const item = {
        key,
        type,
        label: labelFromNode || "",
        description: descriptionFromNode || comp.extra?.description,
        labelPosition: "top",
        visible: comp.defaultShow !== false,
        disabled: comp.defaultDisable === true,
        defaultValue: comp.defaultValue,
        valueType: comp.valueType,
        showValueTemplate: comp.showValueLogic,
        required: comp.required === true,
        placeholder: comp.extra?.placeholder,
        help: comp.extra?.help,
        rules: convertRules(comp),
        warningRules: convertWarningRules(comp),
        serverValidate: comp.serverValidate,
        persistable: comp.isStore !== false,
        backfillable: !comp.extra?.needless,
        submittable: !comp.extra?.submitless,
        collectWhenHidden: comp.needDataWhenNotShow === true,
        autoFill: comp.extra?.need_auto_fill,
        initRelationsAtStart: comp.needInitRelations === true,
        relationsWhenHidden: comp.needRelationsWhenNotShow === true,
        relations: convertRelations(comp.relations),
        initOptions: normalizeInitOptions(comp.initOptions),
        props: extractProps(comp, type, taskHint),
        extra: comp.extra
      };
      if (nodeProps && Object.keys(nodeProps).length > 0) {
        mergeNodeProps(item, nodeProps);
      }
      return item;
    }
    function normalizeInitOptions(opts) {
      if (!opts)
        return void 0;
      if (Array.isArray(opts))
        return opts;
      if (typeof opts === "string") {
        try {
          return JSON.parse(opts);
        } catch {
          return void 0;
        }
      }
      return void 0;
    }
    var NODE_TYPE_MAP = {
      base_form_input: "input",
      base_form_textarea: "textarea",
      base_form_select: "select",
      base_input_search: "search",
      base_form_search: "search",
      base_address_map: "address",
      base_form_address: "address",
      base_form_date: "date",
      base_form_date_range: "dateRange",
      base_form_verify_code: "verifyCode",
      base_form_image_upload: "imageUpload",
      base_form_slider: "slider",
      base_form_agreement: "agreement",
      base_form_agreement_read: "agreement"
    };
    function extractLabelsFromNodes(nodes) {
      const result = {};
      function walk(node) {
        if (!node)
          return;
        if (node.name === "custom_comp" && node.attrs) {
          const target = node.attrs[":prop_target"];
          const sourcePath = (node.attrs[":prop_source_path"] || "").replace(/^form\./, "");
          const key = target || sourcePath;
          if (key) {
            const label = node.attrs[":prop_title"];
            const description = node.attrs[":prop_description"] || node.attrs[":prop_desc"];
            const nodeProps = {};
            for (const attrKey of Object.keys(node.attrs)) {
              if (attrKey.startsWith(":prop_")) {
                const propName = attrKey.slice(6);
                nodeProps[propName] = node.attrs[attrKey];
              }
            }
            const typeHint = NODE_TYPE_MAP[node.attrs.name] || (nodeProps.agreementlist ? "agreement" : void 0);
            if (label || typeHint || description || Object.keys(nodeProps).length > 0) {
              result[key] = {
                ...result[key],
                ...label ? { label } : {},
                ...typeHint ? { typeHint } : {},
                ...description ? { description } : {},
                // 合并 nodeProps：保留所有提取到的属性
                nodeProps: { ...result[key]?.nodeProps, ...nodeProps }
              };
            }
          }
        }
        if (Array.isArray(node.children)) {
          node.children.forEach(walk);
        }
      }
      nodes.forEach(walk);
      return result;
    }
    function extractGroupsFromNodes(nodes, componentsCount) {
      const groups = [];
      let compIndex = 0;
      function walk(node) {
        if (!node)
          return;
        if (node.name === "custom_comp" && node.attrs) {
          const name = node.attrs.name;
          if (name === "base_form_title") {
            const title = node.attrs[":prop_title"] || "";
            const desc = node.attrs[":prop_description"] || node.attrs[":prop_desc"] || void 0;
            groups.push({
              title,
              key: `group_${groups.length + 1}`,
              startIndex: compIndex,
              // 临时，后续修正
              endIndex: 0,
              description: desc
            });
          } else if (name !== "base_form_submit_button" && name !== "base_form_agreement_read") {
            compIndex++;
          }
        }
        if (Array.isArray(node.children)) {
          node.children.forEach(walk);
        }
      }
      nodes.forEach(walk);
      for (let i = 0; i < groups.length; i++) {
        const nextStart = i + 1 < groups.length ? groups[i + 1].startIndex : componentsCount;
        groups[i].endIndex = nextStart - 1;
      }
      return groups.filter((g) => g.startIndex <= g.endIndex);
    }
    function inferType(comp) {
      if (comp.formItemType === "timePicker") {
        return "date";
      }
      if (comp.searchApi) {
        return "search";
      }
      if (comp.uploadApiId) {
        return "imageUpload";
      }
      if (comp.linkageUrl) {
        if (comp.extra?.map_level === 5 || comp.mapLevel === 5) {
          return "address5";
        }
        if (comp.extra?.pinyin === true) {
          return "addressPinyin";
        }
        return "address";
      }
      const initOpts = normalizeInitOptions(comp.initOptions);
      if (initOpts && initOpts.length > 0) {
        const hasChildren = initOpts.some((opt) => opt.child && opt.child.length > 0);
        if (hasChildren) {
          return "cascader";
        }
        return "select";
      }
      if (comp.verifyText || comp.countTime || comp.reVerifyText) {
        return "verifyCode";
      }
      if (comp.extra?.step || comp.extra?.min !== void 0) {
        return "slider";
      }
      if (comp.extra?.agreementType || comp.formItemType === "agreement") {
        return "agreement";
      }
      return "input";
    }
    function convertRules(comp) {
      const rules = [];
      if (comp.required) {
        rules.push({
          type: "required",
          message: comp.requiredMsg || "\u8BF7\u586B\u5199\u6B64\u5B57\u6BB5",
          trigger: getRuleTrigger(comp)
        });
      }
      if (comp.frontValidate && comp.frontValidate.length > 0) {
        for (const r of comp.frontValidate) {
          if (!r)
            continue;
          const converted = convertOldRule(r, comp);
          if (converted)
            rules.push(converted);
        }
      }
      if (comp.needByteCheck && comp.byteLenth) {
        rules.push({
          type: "byteLength",
          byteLength: comp.byteLenth,
          message: comp.byteReminder || `\u4E0D\u5F97\u8D85\u8FC7${comp.byteLenth}\u5B57\u8282`,
          trigger: "blur"
        });
      }
      return rules.length > 0 ? rules : void 0;
    }
    function convertWarningRules(comp) {
      if (!comp.warningValidate || comp.warningValidate.length === 0) {
        return void 0;
      }
      const rules = [];
      for (const r of comp.warningValidate) {
        if (!r)
          continue;
        const converted = convertOldRule(r, comp);
        if (converted)
          rules.push(converted);
      }
      return rules.length > 0 ? rules : void 0;
    }
    function convertOldRule(oldRule, comp) {
      const ruleType = Number(oldRule.type);
      if (ruleType === 0 && oldRule.reg) {
        return {
          type: "regex",
          regex: oldRule.reg,
          message: oldRule.msg || "\u683C\u5F0F\u4E0D\u6B63\u786E",
          trigger: getRuleTrigger(comp)
        };
      }
      if (ruleType === 1 && oldRule.logic) {
        return {
          type: "logic",
          logic: oldRule.logic,
          message: oldRule.msg || "\u6821\u9A8C\u4E0D\u901A\u8FC7",
          trigger: getRuleTrigger(comp)
        };
      }
      return null;
    }
    function getRuleTrigger(comp) {
      if (comp.exportErrorTime && comp.exportErrorTime.length === 1 && comp.exportErrorTime[0] === "submit") {
        return "submit";
      }
      return "blur";
    }
    function convertRelations(oldRelations) {
      if (!oldRelations || oldRelations.length === 0)
        return void 0;
      return oldRelations.filter((r) => r != null).map((r) => {
        let effect = "value";
        switch (r.field) {
          case "isShow":
            effect = "visible";
            break;
          case "isDisabled":
            effect = "disabled";
            break;
          case "value":
          default:
            effect = "value";
            break;
        }
        return {
          target: (r.sourcePath || "").replace(/^form\./, ""),
          effect,
          type: r.type === 1 ? "remote" : "local",
          logic: r.logic,
          api: r.api
        };
      });
    }
    function extractProps(comp, type, taskHint) {
      const base = {};
      if (comp.maxlength)
        base.maxlength = comp.maxlength;
      if (comp.extra?.minlength)
        base.minlength = comp.extra.minlength;
      switch (type) {
        case "input":
        case "textarea":
        case "number":
        case "idcard":
        case "phone":
        case "bankCard":
          if (comp.maxlength)
            base.maxlength = comp.maxlength;
          if (comp.extra?.autocomplete)
            base.autocomplete = comp.extra.autocomplete;
          if (comp.extra?.formatter)
            base.formatter = comp.extra.formatter;
          break;
        case "select":
          if (comp.isSingle !== void 0)
            base.isSingle = comp.isSingle;
          if (comp.extra?.dialogtitle)
            base.dialogTitle = comp.extra.dialogtitle;
          if (comp.extra?.confirmtext)
            base.confirmText = comp.extra.confirmtext;
          break;
        case "cascader":
          break;
        case "address":
        case "address5":
        case "addressPinyin":
          if (comp.linkageUrl)
            base.linkageUrl = comp.linkageUrl;
          if (comp.requestConfig)
            base.requestConfig = comp.requestConfig;
          if (comp.extra?.map_level)
            base.mapLevel = comp.extra.map_level;
          if (comp.isV2 !== void 0) {
            base.requestConfig = { ...base.requestConfig, isV2: comp.isV2 };
          }
          break;
        case "date":
        case "dateRange":
          if (comp.startDate)
            base.startDate = comp.startDate;
          if (comp.endDate)
            base.endDate = comp.endDate;
          if (comp.extra?.prop_date_format)
            base.dateFormat = comp.extra.prop_date_format;
          if (comp.extra?.prop_custom_separator)
            base.customSeparator = comp.extra.prop_custom_separator;
          break;
        case "search":
          if (comp.searchApi)
            base.searchApi = comp.searchApi;
          if (comp.reqExtraKey)
            base.reqExtraKeys = comp.reqExtraKey;
          if (comp.valueCustomKey)
            base.valueCustomKey = comp.valueCustomKey;
          if (comp.extraResKeys)
            base.extraResKeys = comp.extraResKeys;
          if (comp.extra?.select_type)
            base.searchType = comp.extra.select_type;
          break;
        case "verifyCode":
          if (comp.verifyApi || comp.extra?.verifyApi)
            base.verifyApi = comp.verifyApi || comp.extra?.verifyApi;
          if (comp.countTime)
            base.countTime = comp.countTime;
          if (comp.verifyText)
            base.verifyText = comp.verifyText;
          if (comp.reVerifyText)
            base.reVerifyText = comp.reVerifyText;
          if (comp.extra?.mobileFrom)
            base.mobileFrom = comp.extra.mobileFrom;
          if (comp.extra?.mobileKey)
            base.mobileKey = comp.extra.mobileKey;
          break;
        case "imageUpload":
          if (comp.uploadApiId)
            base.uploadApi = comp.uploadApiId;
          if (comp.maxCount)
            base.maxCount = comp.maxCount;
          if (comp.sourceType)
            base.sourceType = comp.sourceType;
          if (comp.quality)
            base.quality = comp.quality;
          if (comp.fileRemark)
            base.fileRemark = comp.fileRemark;
          if (comp.addExtraParam)
            base.addExtraParam = comp.addExtraParam;
          if (comp.addIcon)
            base.addIcon = comp.addIcon;
          if (comp.deleteIcon)
            base.deleteIcon = comp.deleteIcon;
          break;
        case "slider":
          if (comp.extra?.min !== void 0)
            base.min = comp.extra.min;
          if (comp.extra?.max !== void 0)
            base.max = comp.extra.max;
          if (comp.extra?.step !== void 0)
            base.step = comp.extra.step;
          if (comp.extra?.active_color)
            base.activeColor = comp.extra.active_color;
          break;
        case "agreement":
          if (comp.extra?.agreementType)
            base.agreementType = comp.extra.agreementType;
          break;
        case "task":
          if (taskHint?.taskType)
            base.taskType = taskHint.taskType;
          if (taskHint?.taskCategory)
            base.taskCategory = taskHint.taskCategory;
          const e = comp.extra || {};
          if (e.needParams !== void 0)
            base.needParams = e.needParams;
          if (e.pageId !== void 0)
            base.pageId = e.pageId;
          if (e.contractType !== void 0)
            base.contractType = e.contractType;
          if (e.isBackAfterSubmit !== void 0)
            base.isBackAfterSubmit = e.isBackAfterSubmit;
          if (e.withAntifraud !== void 0)
            base.withAntifraud = e.withAntifraud;
          if (e.needSubmit !== void 0)
            base.needSubmit = e.needSubmit;
          if (e.h5link !== void 0)
            base.h5link = e.h5link;
          if (e.appendageTaskType !== void 0)
            base.appendageTaskType = e.appendageTaskType;
          if (e.taxLink !== void 0)
            base.taxLink = e.taxLink;
          if (e.authTip !== void 0)
            base.authTip = e.authTip;
          if (e.productName !== void 0)
            base.productName = e.productName;
          if (e.faceSceneId !== void 0)
            base.faceSceneId = e.faceSceneId;
          if (e.faceVerifyApi !== void 0)
            base.faceVerifyApi = e.faceVerifyApi;
          if (e.bankOptions !== void 0)
            base.bankOptions = e.bankOptions;
          if (e.collectCount !== void 0)
            base.collectCount = e.collectCount;
          if (e.initWhenCallback !== void 0)
            base.initWhenCallback = e.initWhenCallback;
          break;
      }
      return Object.keys(base).length > 0 ? base : void 0;
    }
    function mergeNodeProps(item, nodeProps) {
      if (nodeProps.placeholder !== void 0) {
        item.placeholder = nodeProps.placeholder;
      }
      if (nodeProps.hintdetail !== void 0) {
        item.help = nodeProps.hintdetail;
      }
      if (nodeProps.title !== void 0 && !item.label) {
        item.label = nodeProps.title;
      }
      if (nodeProps.description !== void 0 && !item.description) {
        item.description = nodeProps.description;
      }
      if (nodeProps.desc !== void 0 && !item.description) {
        item.description = nodeProps.desc;
      }
      const props = item.props || {};
      let propsChanged = false;
      if (nodeProps.maxlength !== void 0) {
        props.maxlength = Number(nodeProps.maxlength);
        propsChanged = true;
      }
      if (nodeProps.minlength !== void 0) {
        props.minlength = Number(nodeProps.minlength);
        propsChanged = true;
      }
      if (nodeProps.dialogtitle !== void 0) {
        props.dialogTitle = nodeProps.dialogtitle;
        propsChanged = true;
      }
      if (nodeProps.confirmtext !== void 0) {
        props.confirmText = nodeProps.confirmtext;
        propsChanged = true;
      }
      if (nodeProps.canceltext !== void 0) {
        props.cancelText = nodeProps.canceltext;
        propsChanged = true;
      }
      if (nodeProps.select_type !== void 0) {
        props.searchType = nodeProps.select_type;
        propsChanged = true;
      }
      if (nodeProps.guidetext !== void 0) {
        props.guideText = nodeProps.guidetext;
        propsChanged = true;
      }
      if (nodeProps.type !== void 0) {
        props.keyboardType = nodeProps.type;
        propsChanged = true;
      }
      if (nodeProps.task_type !== void 0) {
        props.taskType = nodeProps.task_type;
        propsChanged = true;
      }
      if (propsChanged) {
        item.props = props;
      }
      const RENDER_ONLY_KEYS = [
        "showhintimg",
        "showexample",
        "no_map",
        "remind_text",
        "show_reminder",
        "importimg",
        "customer_title",
        "customertitlestyle",
        "showtitlebtn",
        "customer_title",
        "prop_id",
        "reminderstyle",
        "importimg"
      ];
      const renderNodeProps = {};
      for (const key of RENDER_ONLY_KEYS) {
        if (nodeProps[key] !== void 0) {
          renderNodeProps[key] = nodeProps[key];
        }
      }
      const MAPPED_KEYS = /* @__PURE__ */ new Set([
        "title",
        "description",
        "desc",
        "placeholder",
        "hintdetail",
        "maxlength",
        "minlength",
        "dialogtitle",
        "confirmtext",
        "canceltext",
        "guidetext",
        "select_type",
        "type",
        "task_type",
        "source_path",
        "target",
        ...RENDER_ONLY_KEYS
      ]);
      for (const key of Object.keys(nodeProps)) {
        if (!MAPPED_KEYS.has(key)) {
          renderNodeProps[key] = nodeProps[key];
        }
      }
      if (Object.keys(renderNodeProps).length > 0) {
        item.extra = { ...item.extra, nodeProps: renderNodeProps };
      }
    }
    function convertApi(oldApi, dataset) {
      let request = void 0;
      const requestSource = dataset?.request || oldApi.request;
      if (requestSource) {
        try {
          const parsed = typeof requestSource === "string" ? JSON.parse(requestSource) : requestSource;
          if (parsed && parsed.url) {
            request = {
              url: parsed.url,
              method: parsed.method || "POST",
              headers: parsed.headers,
              options: parsed.options
            };
          }
        } catch {
        }
      }
      const paramsSource = dataset?.params || oldApi.params;
      const params = paramsSource?.map((p) => ({
        name: p.name,
        source: p.source || "fixed",
        default: p.default,
        required: p.required
      }));
      let scene = oldApi.scene || "other";
      if (dataset?.service_reference_name === "read_local_storage" || dataset?.reference_name === "read_local_storage") {
        scene = "localData";
      }
      return {
        id: oldApi.id,
        scene,
        additionParams: oldApi.additionParams,
        extraLogic: oldApi.extraLogic,
        failback: oldApi.failback,
        interptor: oldApi.interptor,
        request,
        params,
        accessMode: dataset?.access_mode || oldApi.access_mode,
        isAsync: dataset?.is_async ?? oldApi.is_async
      };
    }
  }
});

// dist/questionnaire.js
var require_questionnaire = __commonJS({
  "dist/questionnaire.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.schemaToQuestionnaire = schemaToQuestionnaire;
    function buildValidation(rules) {
      const isSensitiveWordRule = (r) => {
        if (r.type !== "regex" || !r.regex)
          return false;
        return r.regex.length > 200 && /\(\?:.*2奶|4风.*\)/.test(r.regex);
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

// dist/authoring/validateFormSchema.js
var require_validateFormSchema = __commonJS({
  "dist/authoring/validateFormSchema.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.VALID_EFFECTS = exports2.VALID_VALUE_TYPES = exports2.VALID_RULE_TYPES = exports2.VALID_CONTROL_TYPES = void 0;
    exports2.validateFormSchema = validateFormSchema;
    var expression_1 = require_expression();
    exports2.VALID_CONTROL_TYPES = /* @__PURE__ */ new Set([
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
      "slider",
      "agreement",
      "signature",
      "task",
      "custom",
      "list"
    ]);
    exports2.VALID_RULE_TYPES = /* @__PURE__ */ new Set(["required", "regex", "logic", "byteLength", "custom"]);
    exports2.VALID_VALUE_TYPES = /* @__PURE__ */ new Set(["string", "number", "boolean", "array", "object", "no"]);
    exports2.VALID_EFFECTS = /* @__PURE__ */ new Set(["value", "visible", "disabled"]);
    function issue(code, path2, message) {
      return { code, path: path2, message };
    }
    function assertSafeExpr(expr, path2, issues) {
      if (!(0, expression_1.isSafeV1Expression)(expr)) {
        issues.push(issue("UNSAFE_EXPRESSION", path2, `\u4E0D\u53EF\u4FE1\u8868\u8FBE\u5F0F\u4E0D\u662F\u5408\u6CD5 safe-v1: ${expr.slice(0, 80)}`));
      }
    }
    function collectFieldKeys(schema) {
      const keys = [];
      if (!schema || !Array.isArray(schema.groups))
        return keys;
      for (const group of schema.groups) {
        if (!group || !Array.isArray(group.items))
          continue;
        for (const item of group.items) {
          if (item && typeof item === "object" && typeof item.key === "string" && item.key) {
            keys.push(item.key);
          }
        }
      }
      return keys;
    }
    function validateItem(item, path2, allKeys, issues, untrustedExpressions) {
      if (!item || typeof item !== "object") {
        issues.push(issue("FIELD_NOT_OBJECT", path2, `${path2} \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61`));
        return;
      }
      if (!item.key || typeof item.key !== "string") {
        issues.push(issue("FIELD_MISSING_KEY", path2, `${path2} \u7F3A\u5C11 key`));
      } else if (allKeys.filter((k) => k === item.key).length > 1) {
        issues.push(issue("DUPLICATE_FIELD_KEY", `${path2}.key`, `\u5B57\u6BB5 key=${item.key} \u91CD\u590D`));
      }
      const fieldLabel = item.key || path2;
      if (!item.type) {
        issues.push(issue("FIELD_MISSING_TYPE", `${path2}.type`, `\u5B57\u6BB5 ${fieldLabel} \u7F3A\u5C11 type`));
      } else if (!exports2.VALID_CONTROL_TYPES.has(item.type)) {
        issues.push(issue("FIELD_INVALID_TYPE", `${path2}.type`, `\u5B57\u6BB5 ${fieldLabel} \u7684 type=${item.type} \u4E0D\u5408\u6CD5`));
      }
      if (item.valueType != null && !exports2.VALID_VALUE_TYPES.has(item.valueType)) {
        issues.push(issue("FIELD_INVALID_VALUE_TYPE", `${path2}.valueType`, `\u5B57\u6BB5 ${fieldLabel} \u7684 valueType=${item.valueType} \u4E0D\u5408\u6CD5`));
      }
      if (item.required != null && typeof item.required !== "boolean") {
        issues.push(issue("FIELD_REQUIRED_NOT_BOOLEAN", `${path2}.required`, `\u5B57\u6BB5 ${fieldLabel} \u7684 required \u5FC5\u987B\u662F\u5E03\u5C14\u503C`));
      }
      if (item.rules != null) {
        if (!Array.isArray(item.rules)) {
          issues.push(issue("RULES_NOT_ARRAY", `${path2}.rules`, `\u5B57\u6BB5 ${fieldLabel} \u7684 rules \u5FC5\u987B\u662F\u6570\u7EC4`));
        } else {
          item.rules.forEach((rule, ri) => {
            const rpath = `${path2}.rules[${ri}]`;
            if (!rule || typeof rule !== "object") {
              issues.push(issue("RULE_INVALID", rpath, `\u5B57\u6BB5 ${fieldLabel} rules[${ri}] \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61`));
              return;
            }
            if (!exports2.VALID_RULE_TYPES.has(rule.type)) {
              issues.push(issue("RULE_INVALID_TYPE", `${rpath}.type`, `\u5B57\u6BB5 ${fieldLabel} rules[${ri}].type=${rule.type} \u4E0D\u5408\u6CD5`));
            }
            if (!rule.message) {
              issues.push(issue("RULE_MISSING_MESSAGE", `${rpath}.message`, `\u5B57\u6BB5 ${fieldLabel} rules[${ri}] \u7F3A\u5C11 message`));
            }
            if (untrustedExpressions && rule.type === "logic" && typeof rule.logic === "string") {
              assertSafeExpr(rule.logic, `${rpath}.logic`, issues);
            }
          });
        }
      }
      if (item.relations != null) {
        if (!Array.isArray(item.relations)) {
          issues.push(issue("RELATIONS_NOT_ARRAY", `${path2}.relations`, `\u5B57\u6BB5 ${fieldLabel} \u7684 relations \u5FC5\u987B\u662F\u6570\u7EC4`));
        } else {
          item.relations.forEach((rel, ri) => {
            const rpath = `${path2}.relations[${ri}]`;
            if (!rel || typeof rel !== "object") {
              issues.push(issue("RELATION_INVALID", rpath, `\u5B57\u6BB5 ${fieldLabel} relations[${ri}] \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61`));
              return;
            }
            if (!exports2.VALID_EFFECTS.has(rel.effect)) {
              issues.push(issue("RELATION_INVALID_EFFECT", `${rpath}.effect`, `\u5B57\u6BB5 ${fieldLabel} relations[${ri}].effect=${rel.effect} \u4E0D\u5408\u6CD5`));
            }
            if (rel.target && !allKeys.includes(rel.target)) {
              issues.push(issue("RELATION_TARGET_MISSING", `${rpath}.target`, `\u5B57\u6BB5 ${fieldLabel} \u8054\u52A8 target=${rel.target} \u4E0D\u5B58\u5728`));
            }
            if (untrustedExpressions && typeof rel.logic === "string") {
              assertSafeExpr(rel.logic, `${rpath}.logic`, issues);
            }
          });
        }
      }
      if (untrustedExpressions && typeof item.showValueTemplate === "string") {
        assertSafeExpr(item.showValueTemplate, `${path2}.showValueTemplate`, issues);
      }
      if (item.props != null && typeof item.props !== "object") {
        issues.push(issue("PROPS_NOT_OBJECT", `${path2}.props`, `\u5B57\u6BB5 ${fieldLabel} \u7684 props \u5FC5\u987B\u662F\u5BF9\u8C61`));
      }
      if (item.type === "list") {
        if (!Array.isArray(item.subItems) || item.subItems.length === 0) {
          issues.push(issue("LIST_MISSING_SUBITEMS", `${path2}.subItems`, `list \u5B57\u6BB5 ${fieldLabel} \u7F3A\u5C11 subItems \u6570\u7EC4`));
        } else {
          item.subItems.forEach((sub, si) => {
            validateItem(sub, `${path2}.subItems[${si}]`, allKeys, issues, untrustedExpressions);
          });
        }
        if (item.listMeta != null && typeof item.listMeta !== "object") {
          issues.push(issue("LIST_META_INVALID", `${path2}.listMeta`, `list \u5B57\u6BB5 ${fieldLabel} \u7684 listMeta \u5FC5\u987B\u662F\u5BF9\u8C61`));
        }
      }
    }
    function validateFormSchema(schema, opts = {}) {
      const issues = [];
      if (!schema || typeof schema !== "object") {
        return {
          valid: false,
          issues: [issue("SCHEMA_NOT_OBJECT", "", "schema \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61")]
        };
      }
      const s = schema;
      if (!Array.isArray(s.groups)) {
        return {
          valid: false,
          issues: [issue("GROUPS_NOT_ARRAY", "groups", "schema.groups \u5FC5\u987B\u662F\u6570\u7EC4")]
        };
      }
      if (s.groups.length === 0 && !opts.allowEmpty) {
        issues.push(issue("GROUPS_EMPTY", "groups", "schema \u6CA1\u6709\u4EFB\u4F55\u5206\u7EC4"));
      }
      const allKeys = collectFieldKeys(s);
      const untrustedExpressions = !!opts.untrustedExpressions;
      s.groups.forEach((group, gi) => {
        const gpath = `groups[${gi}]`;
        if (!group || typeof group !== "object") {
          issues.push(issue("GROUP_NOT_OBJECT", gpath, "\u5B58\u5728\u975E\u6CD5\u5206\u7EC4\u5BF9\u8C61"));
          return;
        }
        if (!group.key || typeof group.key !== "string") {
          issues.push(issue("GROUP_MISSING_KEY", `${gpath}.key`, "\u5B58\u5728\u7F3A\u5C11 key \u7684\u5206\u7EC4"));
          return;
        }
        if (!Array.isArray(group.items)) {
          issues.push(issue("GROUP_ITEMS_NOT_ARRAY", `${gpath}.items`, `\u5206\u7EC4 ${group.key} \u7684 items \u5FC5\u987B\u662F\u6570\u7EC4`));
          return;
        }
        group.items.forEach((item, ii) => {
          validateItem(item, `${gpath}.items[${ii}]`, allKeys, issues, untrustedExpressions);
        });
      });
      return { valid: issues.length === 0, issues };
    }
  }
});

// dist/authoring/diff.js
var require_diff = __commonJS({
  "dist/authoring/diff.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.diffSchemas = diffSchemas;
    function fieldMap(schema) {
      const map = /* @__PURE__ */ new Map();
      for (const group of schema.groups) {
        group.items.forEach((item, index) => {
          map.set(item.key, { groupKey: group.key, item, index });
        });
      }
      return map;
    }
    function groupMap(schema) {
      return new Map(schema.groups.map((g) => [g.key, g]));
    }
    function shallowChanged(before, after) {
      const keys = /* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)]);
      for (const k of keys) {
        if (JSON.stringify(before[k]) !== JSON.stringify(after[k]))
          return true;
      }
      return false;
    }
    function diffSchemas(before, after) {
      const entries = [];
      const beforeFields = fieldMap(before);
      const afterFields = fieldMap(after);
      const beforeGroups = groupMap(before);
      const afterGroups = groupMap(after);
      for (const [key, bg] of beforeGroups) {
        if (!afterGroups.has(key)) {
          entries.push({
            kind: "remove",
            path: `groups.${key}`,
            groupKey: key,
            before: bg
          });
        }
      }
      for (const [key, ag] of afterGroups) {
        if (!beforeGroups.has(key)) {
          entries.push({
            kind: "add",
            path: `groups.${key}`,
            groupKey: key,
            after: ag
          });
        } else {
          const bg = beforeGroups.get(key);
          const { items: _bi, ...bRest } = bg;
          const { items: _ai, ...aRest } = ag;
          if (shallowChanged(bRest, aRest)) {
            entries.push({
              kind: "update",
              path: `groups.${key}`,
              groupKey: key,
              before: bRest,
              after: aRest
            });
          }
        }
      }
      for (const [key, bf] of beforeFields) {
        if (!afterFields.has(key)) {
          entries.push({
            kind: "remove",
            path: `fields.${key}`,
            fieldKey: key,
            groupKey: bf.groupKey,
            before: bf.item
          });
        }
      }
      for (const [key, af] of afterFields) {
        const bf = beforeFields.get(key);
        if (!bf) {
          entries.push({
            kind: "add",
            path: `fields.${key}`,
            fieldKey: key,
            groupKey: af.groupKey,
            after: af.item
          });
          continue;
        }
        if (bf.groupKey !== af.groupKey || bf.index !== af.index) {
          entries.push({
            kind: "move",
            path: `fields.${key}`,
            fieldKey: key,
            before: { groupKey: bf.groupKey, index: bf.index },
            after: { groupKey: af.groupKey, index: af.index }
          });
        }
        if (JSON.stringify(bf.item) !== JSON.stringify(af.item)) {
          entries.push({
            kind: "update",
            path: `fields.${key}`,
            fieldKey: key,
            groupKey: af.groupKey,
            before: bf.item,
            after: af.item
          });
        }
      }
      if (before.storageKey !== after.storageKey) {
        entries.push({
          kind: "update",
          path: "storageKey",
          before: before.storageKey,
          after: after.storageKey
        });
      }
      if (JSON.stringify(before.apis || []) !== JSON.stringify(after.apis || [])) {
        entries.push({
          kind: "update",
          path: "apis",
          before: before.apis,
          after: after.apis
        });
      }
      return { entries };
    }
  }
});

// dist/authoring/risk.js
var require_risk = __commonJS({
  "dist/authoring/risk.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.detectRisks = detectRisks;
    var SENSITIVE_KEY_RE = /(idcard|id_?no|identity|passport|phone|mobile|tel|bank|card.?no|password|pwd|secret|salary|income|ssn|身份证|手机|银行卡|密码|收入)/i;
    function fieldIndex(schema) {
      const map = /* @__PURE__ */ new Map();
      for (const g of schema.groups) {
        for (const item of g.items)
          map.set(item.key, item);
      }
      return map;
    }
    function hasRequiredRule(item) {
      if (!item)
        return false;
      if (item.required)
        return true;
      return (item.rules || []).some((r) => r.type === "required");
    }
    function rulesRelaxed(before, after) {
      const beforeRequired = hasRequiredRule(before);
      const afterRequired = hasRequiredRule(after);
      if (beforeRequired && !afterRequired)
        return true;
      const beforeRules = before.rules || [];
      const afterRules = after.rules || [];
      if (beforeRules.length > afterRules.length)
        return true;
      const afterSet = new Set(afterRules.map((r) => JSON.stringify(r)));
      for (const r of beforeRules) {
        if (!afterSet.has(JSON.stringify(r)))
          return true;
      }
      return false;
    }
    function relationsChanged(before, after, effects) {
      const b = (before.relations || []).filter((r) => effects.includes(r.effect));
      const a = (after.relations || []).filter((r) => effects.includes(r.effect));
      return JSON.stringify(b) !== JSON.stringify(a);
    }
    function detectRisks(before, after, diff) {
      const risks = [];
      const beforeFields = fieldIndex(before);
      const afterFields = fieldIndex(after);
      for (const entry of diff.entries) {
        if (entry.kind === "remove" && entry.fieldKey) {
          risks.push({
            code: "DELETE_FIELD",
            severity: "high",
            message: `\u5220\u9664\u5B57\u6BB5 ${entry.fieldKey}`,
            path: entry.path
          });
        }
        if (entry.kind === "remove" && entry.groupKey && !entry.fieldKey) {
          risks.push({
            code: "DELETE_GROUP",
            severity: "high",
            message: `\u5220\u9664\u5206\u7EC4 ${entry.groupKey}`,
            path: entry.path
          });
        }
      }
      if (before.storageKey !== after.storageKey) {
        risks.push({
          code: "CHANGE_STORAGE_KEY",
          severity: "high",
          message: "\u4FEE\u6539 storageKey",
          path: "storageKey"
        });
      }
      for (const [key, bItem] of beforeFields) {
        const aItem = afterFields.get(key);
        if (!aItem)
          continue;
        if (bItem.key !== aItem.key) {
          risks.push({
            code: "CHANGE_KEY",
            severity: "high",
            message: `\u5B57\u6BB5 key \u53D8\u66F4`,
            path: `fields.${key}`
          });
        }
        if (bItem.type !== aItem.type) {
          risks.push({
            code: "CHANGE_TYPE",
            severity: "high",
            message: `\u5B57\u6BB5 ${key} type: ${bItem.type} \u2192 ${aItem.type}`,
            path: `fields.${key}.type`
          });
        }
        if (bItem.valueType !== aItem.valueType) {
          risks.push({
            code: "CHANGE_VALUE_TYPE",
            severity: "high",
            message: `\u5B57\u6BB5 ${key} valueType: ${bItem.valueType} \u2192 ${aItem.valueType}`,
            path: `fields.${key}.valueType`
          });
        }
        if (rulesRelaxed(bItem, aItem)) {
          risks.push({
            code: "RELAX_REQUIRED",
            severity: "high",
            message: `\u5B57\u6BB5 ${key} \u653E\u5BBD\u5FC5\u586B\u6216\u6821\u9A8C\u89C4\u5219`,
            path: `fields.${key}.rules`
          });
        }
        if (relationsChanged(bItem, aItem, ["visible", "disabled", "value"])) {
          risks.push({
            code: "CHANGE_RELATION",
            severity: "high",
            message: `\u5B57\u6BB5 ${key} \u4FEE\u6539\u663E\u9690/\u7981\u7528/\u8D4B\u503C\u8054\u52A8`,
            path: `fields.${key}.relations`
          });
        }
        if (bItem.type === "task" || aItem.type === "task") {
          if (JSON.stringify(bItem.props) !== JSON.stringify(aItem.props) || bItem.type !== aItem.type) {
            risks.push({
              code: "MODIFY_TASK",
              severity: "high",
              message: `\u5B57\u6BB5 ${key} \u65B0\u589E\u6216\u4FEE\u6539 task`,
              path: `fields.${key}`
            });
          }
        }
        if (SENSITIVE_KEY_RE.test(key) || SENSITIVE_KEY_RE.test(String(bItem.label || "")) || SENSITIVE_KEY_RE.test(String(aItem.label || ""))) {
          if (JSON.stringify(bItem) !== JSON.stringify(aItem)) {
            risks.push({
              code: "SENSITIVE_FIELD",
              severity: "high",
              message: `\u4FEE\u6539\u654F\u611F\u5B57\u6BB5 ${key}`,
              path: `fields.${key}`
            });
          }
        }
      }
      for (const [key, aItem] of afterFields) {
        if (!beforeFields.has(key) && aItem.type === "task") {
          risks.push({
            code: "ADD_TASK",
            severity: "high",
            message: `\u65B0\u589E task \u5B57\u6BB5 ${key}`,
            path: `fields.${key}`
          });
        }
        if (!beforeFields.has(key) && (SENSITIVE_KEY_RE.test(key) || SENSITIVE_KEY_RE.test(String(aItem.label || "")))) {
          risks.push({
            code: "SENSITIVE_FIELD",
            severity: "high",
            message: `\u65B0\u589E\u654F\u611F\u5B57\u6BB5 ${key}`,
            path: `fields.${key}`
          });
        }
      }
      if (JSON.stringify(before.apis || []) !== JSON.stringify(after.apis || [])) {
        risks.push({
          code: "MODIFY_API",
          severity: "high",
          message: "\u65B0\u589E\u6216\u4FEE\u6539 API",
          path: "apis"
        });
      }
      const structuralOps = diff.entries.filter((e) => (e.kind === "add" || e.kind === "remove") && (e.fieldKey != null || e.groupKey != null && !e.fieldKey)).length;
      const beforeFieldCount = beforeFields.size;
      if (beforeFieldCount > 0 && structuralOps >= Math.max(3, Math.ceil(beforeFieldCount * 0.5))) {
        risks.push({
          code: "LARGE_STRUCTURAL_REPLACE",
          severity: "high",
          message: `\u5927\u9762\u79EF\u7ED3\u6784\u66FF\u6362\uFF08${structuralOps} \u5904\u589E\u5220\uFF09`,
          path: ""
        });
      }
      const seen = /* @__PURE__ */ new Set();
      return risks.filter((r) => {
        const k = `${r.code}|${r.path || ""}`;
        if (seen.has(k))
          return false;
        seen.add(k);
        return true;
      });
    }
  }
});

// dist/authoring/applyChangeSet.js
var require_applyChangeSet = __commonJS({
  "dist/authoring/applyChangeSet.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.applyChangeSet = applyChangeSet;
    var diff_1 = require_diff();
    var risk_1 = require_risk();
    var validateFormSchema_1 = require_validateFormSchema();
    function deepClone(value) {
      return JSON.parse(JSON.stringify(value));
    }
    function err(code, path2, message) {
      return { code, path: path2, message };
    }
    function findField(schema, fieldKey) {
      for (let gi = 0; gi < schema.groups.length; gi++) {
        const items = schema.groups[gi].items;
        for (let ii = 0; ii < items.length; ii++) {
          if (items[ii].key === fieldKey) {
            return { groupIndex: gi, itemIndex: ii, item: items[ii] };
          }
        }
      }
      return null;
    }
    function findGroupIndex(schema, groupKey) {
      return schema.groups.findIndex((g) => g.key === groupKey);
    }
    function allFieldKeys(schema) {
      return schema.groups.flatMap((g) => g.items.map((i) => i.key));
    }
    var DISALLOWED_FIELD_CHANGE_KEYS = /* @__PURE__ */ new Set(["subItems"]);
    function applyOp(schema, op, themeAcc) {
      switch (op.op) {
        case "addGroup": {
          if (!op.group || typeof op.group !== "object" || !op.group.key) {
            return err("INVALID_GROUP", "operations.addGroup", "addGroup \u7F3A\u5C11\u5408\u6CD5 group");
          }
          if (findGroupIndex(schema, op.group.key) >= 0) {
            return err("DUPLICATE_GROUP_KEY", `groups.${op.group.key}`, `\u5206\u7EC4 key=${op.group.key} \u5DF2\u5B58\u5728`);
          }
          const group = {
            ...deepClone(op.group),
            items: Array.isArray(op.group.items) ? deepClone(op.group.items) : []
          };
          for (const item of group.items) {
            if (allFieldKeys(schema).includes(item.key)) {
              return err("DUPLICATE_FIELD_KEY", `fields.${item.key}`, `\u5B57\u6BB5 key=${item.key} \u91CD\u590D`);
            }
          }
          const index = op.index == null || op.index < 0 || op.index > schema.groups.length ? schema.groups.length : op.index;
          schema.groups.splice(index, 0, group);
          return null;
        }
        case "updateGroup": {
          const gi = findGroupIndex(schema, op.groupKey);
          if (gi < 0) {
            return err("GROUP_NOT_FOUND", `groups.${op.groupKey}`, `\u5206\u7EC4 ${op.groupKey} \u4E0D\u5B58\u5728`);
          }
          if (!op.changes || typeof op.changes !== "object") {
            return err("INVALID_CHANGES", `groups.${op.groupKey}`, "updateGroup.changes \u5FC5\u987B\u662F\u5BF9\u8C61");
          }
          if ("key" in op.changes && op.changes.key && op.changes.key !== op.groupKey) {
            if (findGroupIndex(schema, op.changes.key) >= 0) {
              return err("DUPLICATE_GROUP_KEY", `groups.${op.changes.key}`, `\u5206\u7EC4 key=${op.changes.key} \u5DF2\u5B58\u5728`);
            }
          }
          if ("items" in op.changes) {
            return err("DISALLOWED_PATH", `groups.${op.groupKey}.items`, "\u4E0D\u5141\u8BB8\u901A\u8FC7 updateGroup \u76F4\u63A5\u66FF\u6362 items");
          }
          const { key: _k, items: _i, ...rest } = op.changes;
          Object.assign(schema.groups[gi], deepClone(rest));
          if (op.changes.key && op.changes.key !== op.groupKey) {
            schema.groups[gi].key = op.changes.key;
          }
          return null;
        }
        case "removeGroup": {
          const gi = findGroupIndex(schema, op.groupKey);
          if (gi < 0) {
            return err("GROUP_NOT_FOUND", `groups.${op.groupKey}`, `\u5206\u7EC4 ${op.groupKey} \u4E0D\u5B58\u5728`);
          }
          schema.groups.splice(gi, 1);
          return null;
        }
        case "addField": {
          const gi = findGroupIndex(schema, op.groupKey);
          if (gi < 0) {
            return err("GROUP_NOT_FOUND", `groups.${op.groupKey}`, `\u5206\u7EC4 ${op.groupKey} \u4E0D\u5B58\u5728`);
          }
          if (!op.field || typeof op.field !== "object" || !op.field.key) {
            return err("INVALID_FIELD", "operations.addField", "addField \u7F3A\u5C11\u5408\u6CD5 field");
          }
          if (allFieldKeys(schema).includes(op.field.key)) {
            return err("DUPLICATE_FIELD_KEY", `fields.${op.field.key}`, `\u5B57\u6BB5 key=${op.field.key} \u91CD\u590D`);
          }
          const field = deepClone(op.field);
          const items = schema.groups[gi].items;
          const index = op.index == null || op.index < 0 || op.index > items.length ? items.length : op.index;
          items.splice(index, 0, field);
          return null;
        }
        case "updateField": {
          const loc = findField(schema, op.fieldKey);
          if (!loc) {
            return err("FIELD_NOT_FOUND", `fields.${op.fieldKey}`, `\u5B57\u6BB5 ${op.fieldKey} \u4E0D\u5B58\u5728`);
          }
          if (!op.changes || typeof op.changes !== "object") {
            return err("INVALID_CHANGES", `fields.${op.fieldKey}`, "updateField.changes \u5FC5\u987B\u662F\u5BF9\u8C61");
          }
          for (const k of Object.keys(op.changes)) {
            if (DISALLOWED_FIELD_CHANGE_KEYS.has(k)) {
              return err("DISALLOWED_PATH", `fields.${op.fieldKey}.${k}`, `\u4E0D\u5141\u8BB8\u901A\u8FC7 updateField \u4FEE\u6539 ${k}`);
            }
          }
          if ("key" in op.changes && op.changes.key && op.changes.key !== op.fieldKey) {
            if (allFieldKeys(schema).includes(op.changes.key)) {
              return err("DUPLICATE_FIELD_KEY", `fields.${op.changes.key}`, `\u5B57\u6BB5 key=${op.changes.key} \u91CD\u590D`);
            }
          }
          const next = {
            ...loc.item,
            ...deepClone(op.changes)
          };
          schema.groups[loc.groupIndex].items[loc.itemIndex] = next;
          return null;
        }
        case "moveField": {
          const loc = findField(schema, op.fieldKey);
          if (!loc) {
            return err("FIELD_NOT_FOUND", `fields.${op.fieldKey}`, `\u5B57\u6BB5 ${op.fieldKey} \u4E0D\u5B58\u5728`);
          }
          const targetGi = findGroupIndex(schema, op.targetGroupKey);
          if (targetGi < 0) {
            return err("GROUP_NOT_FOUND", `groups.${op.targetGroupKey}`, `\u76EE\u6807\u5206\u7EC4 ${op.targetGroupKey} \u4E0D\u5B58\u5728`);
          }
          const [item] = schema.groups[loc.groupIndex].items.splice(loc.itemIndex, 1);
          const targetItems = schema.groups[targetGi].items;
          const index = op.index == null || op.index < 0 || op.index > targetItems.length ? targetItems.length : op.index;
          targetItems.splice(index, 0, item);
          return null;
        }
        case "removeField": {
          const loc = findField(schema, op.fieldKey);
          if (!loc) {
            return err("FIELD_NOT_FOUND", `fields.${op.fieldKey}`, `\u5B57\u6BB5 ${op.fieldKey} \u4E0D\u5B58\u5728`);
          }
          schema.groups[loc.groupIndex].items.splice(loc.itemIndex, 1);
          return null;
        }
        case "setTheme": {
          if (!op.changes || typeof op.changes !== "object") {
            return err("INVALID_THEME", "operations.setTheme", "setTheme.changes \u5FC5\u987B\u662F\u5BF9\u8C61");
          }
          Object.assign(themeAcc, deepClone(op.changes));
          return null;
        }
        default: {
          const unknown = op;
          return err("UNKNOWN_OP", "operations", `\u672A\u77E5\u64CD\u4F5C ${unknown.op}`);
        }
      }
    }
    function applyChangeSet(currentSchema, changeSet, options = {}) {
      const fail = (errors) => ({
        ok: false,
        diff: { entries: [] },
        risks: [],
        errors
      });
      if (!currentSchema || typeof currentSchema !== "object") {
        return fail([err("SCHEMA_NOT_OBJECT", "", "currentSchema \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61")]);
      }
      if (!changeSet || typeof changeSet !== "object") {
        return fail([err("CHANGESET_INVALID", "", "changeSet \u4E0D\u662F\u5408\u6CD5\u5BF9\u8C61")]);
      }
      if (!Array.isArray(changeSet.operations)) {
        return fail([err("OPERATIONS_NOT_ARRAY", "operations", "operations \u5FC5\u987B\u662F\u6570\u7EC4")]);
      }
      const expected = options.expectedVersion ?? currentSchema.version;
      if (changeSet.baseVersion !== expected) {
        return fail([
          err("STALE_BASE_VERSION", "baseVersion", `baseVersion=${changeSet.baseVersion} \u4E0E\u5F53\u524D\u7248\u672C ${expected} \u4E0D\u5339\u914D`)
        ]);
      }
      const seen = options.seenRequestIds;
      if (seen) {
        if (changeSet.requestId && seen.has(changeSet.requestId)) {
          return fail([
            err("DUPLICATE_REQUEST_ID", "requestId", `requestId=${changeSet.requestId} \u5DF2\u5904\u7406`)
          ]);
        }
        if (changeSet.idempotencyKey && seen.has(changeSet.idempotencyKey)) {
          return fail([
            err("DUPLICATE_REQUEST_ID", "idempotencyKey", `idempotencyKey=${changeSet.idempotencyKey} \u5DF2\u5904\u7406`)
          ]);
        }
      }
      const working = deepClone(currentSchema);
      const themeAcc = {};
      const opErrors = [];
      for (let i = 0; i < changeSet.operations.length; i++) {
        const op = changeSet.operations[i];
        const opErr = applyOp(working, op, themeAcc);
        if (opErr) {
          opErrors.push({
            ...opErr,
            path: opErr.path || `operations[${i}]`,
            message: `operations[${i}]: ${opErr.message}`
          });
          break;
        }
      }
      if (opErrors.length > 0) {
        return fail(opErrors);
      }
      const validation = (0, validateFormSchema_1.validateFormSchema)(working, { allowEmpty: true });
      if (!validation.valid) {
        return fail(validation.issues);
      }
      const diff = (0, diff_1.diffSchemas)(currentSchema, working);
      const risks = (0, risk_1.detectRisks)(currentSchema, working, diff);
      const result = {
        ok: true,
        nextSchema: working,
        diff,
        risks,
        errors: [],
        appliedRequestId: changeSet.requestId
      };
      if (Object.keys(themeAcc).length > 0) {
        result.meta = { themeChanges: themeAcc };
      }
      return result;
    }
  }
});

// dist/authoring/explainChangeSet.js
var require_explainChangeSet = __commonJS({
  "dist/authoring/explainChangeSet.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.explainChangeSet = explainChangeSet;
    function summarizeOp(op) {
      switch (op.op) {
        case "addField":
          return `\u65B0\u589E\u5B57\u6BB5 ${op.field?.key || "?"}`;
        case "updateField":
          return `\u66F4\u65B0\u5B57\u6BB5 ${op.fieldKey}`;
        case "removeField":
          return `\u5220\u9664\u5B57\u6BB5 ${op.fieldKey}`;
        case "moveField":
          return `\u79FB\u52A8\u5B57\u6BB5 ${op.fieldKey}`;
        case "addGroup":
          return `\u65B0\u589E\u5206\u7EC4 ${op.group?.key || "?"}`;
        case "updateGroup":
          return `\u66F4\u65B0\u5206\u7EC4 ${op.groupKey}`;
        case "removeGroup":
          return `\u5220\u9664\u5206\u7EC4 ${op.groupKey}`;
        case "setTheme":
          return "\u66F4\u65B0\u4E3B\u9898";
        default:
          return "\u53D8\u66F4";
      }
    }
    function explainChangeSet(changeSet, dryRun, baseVersion) {
      const impacted = new Set(changeSet.impactedFields || []);
      for (const entry of dryRun.diff?.entries || []) {
        if (entry.fieldKey)
          impacted.add(entry.fieldKey);
      }
      for (const op of changeSet.operations || []) {
        if ("fieldKey" in op && op.fieldKey)
          impacted.add(op.fieldKey);
        if (op.op === "addField" && op.field?.key)
          impacted.add(op.field.key);
      }
      const opSummaries = (changeSet.operations || []).map(summarizeOp);
      const rationale = changeSet.rationale || [changeSet.intentSummary, opSummaries.length ? `\u64CD\u4F5C\uFF1A${opSummaries.join("\uFF1B")}` : ""].filter(Boolean).join("\u3002");
      return {
        ...changeSet,
        rationale,
        impactedFields: Array.from(impacted),
        rollback: changeSet.rollback || {
          fromVersion: baseVersion,
          summary: `\u56DE\u6EDA\u5230\u7248\u672C ${baseVersion}\uFF08\u64A4\u9500\uFF1A${changeSet.intentSummary || "\u6700\u8FD1\u63D0\u6848"}\uFF09`
        }
      };
    }
  }
});

// dist/authoring/impactReport.js
var require_impactReport = __commonJS({
  "dist/authoring/impactReport.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.buildImpactReport = buildImpactReport;
    var explainChangeSet_1 = require_explainChangeSet();
    function fieldLabel(schema, key) {
      if (!schema?.groups)
        return key;
      for (const g of schema.groups) {
        for (const item of g.items || []) {
          if (item.key === key)
            return String(item.label || item.key);
        }
      }
      return key;
    }
    function collectRelationKeys(schema) {
      const keys = /* @__PURE__ */ new Set();
      if (!schema?.groups)
        return keys;
      for (const g of schema.groups) {
        for (const item of g.items || []) {
          const rels = item.relations;
          if (Array.isArray(rels) && rels.length)
            keys.add(item.key);
        }
      }
      return keys;
    }
    function collectApiIds(schema) {
      return (schema?.apis || []).map((a) => String(a.id || a.key || "")).filter(Boolean);
    }
    function buildImpactReport(input) {
      const applied = input.appliedSchema || null;
      const next = input.dryRun?.nextSchema || null;
      const explained = (0, explainChangeSet_1.explainChangeSet)(input.changeSet, input.dryRun, input.baseVersion || input.changeSet.baseVersion || "0");
      const risks = input.systemRisks || input.dryRun?.risks || [];
      const highRisk = risks.some((r) => r?.severity === "high");
      const entries = input.dryRun?.diff?.entries || [];
      const items = [];
      const fieldKeys = /* @__PURE__ */ new Set();
      let relationCount = 0;
      let validationCount = 0;
      for (const entry of entries) {
        const key = entry.fieldKey || entry.path?.split(".").pop() || entry.path || "?";
        if (entry.fieldKey)
          fieldKeys.add(entry.fieldKey);
        const label = fieldLabel(next || applied, String(key));
        const path2 = String(entry.path || "");
        if (/relations/i.test(path2)) {
          relationCount += 1;
          items.push({
            dimension: "relation",
            kind: entry.kind === "add" || entry.kind === "remove" || entry.kind === "update" ? entry.kind : "update",
            label: `\u8054\u52A8 \xB7 ${label}`,
            detail: path2,
            fieldKey: entry.fieldKey
          });
        } else if (/rules|validate|warningRules/i.test(path2)) {
          validationCount += 1;
          items.push({
            dimension: "validation",
            kind: entry.kind === "add" || entry.kind === "remove" || entry.kind === "update" ? entry.kind : "update",
            label: `\u6821\u9A8C \xB7 ${label}`,
            detail: path2,
            fieldKey: entry.fieldKey
          });
        } else if (/groups\.[^.]+\.title|groups\.[^.]+\.key/.test(path2) && !/items/.test(path2)) {
          items.push({
            dimension: "group",
            kind: entry.kind === "add" || entry.kind === "remove" || entry.kind === "update" ? entry.kind : "update",
            label: `\u5206\u7EC4 \xB7 ${label}`,
            detail: path2
          });
        } else {
          items.push({
            dimension: "field",
            kind: entry.kind === "add" || entry.kind === "remove" || entry.kind === "update" ? entry.kind : "update",
            label,
            detail: path2,
            fieldKey: entry.fieldKey
          });
        }
      }
      for (const key of explained.impactedFields || []) {
        if (!fieldKeys.has(key)) {
          fieldKeys.add(key);
          items.push({
            dimension: "field",
            kind: "update",
            label: fieldLabel(next || applied, key),
            fieldKey: key
          });
        }
      }
      const beforeApis = collectApiIds(applied).sort().join(",");
      const afterApis = collectApiIds(next).sort().join(",");
      const submitBefore = applied?.submitApi || null;
      const submitAfter = next?.submitApi || null;
      const retainedSubmitApi = submitBefore === submitAfter;
      const apisUnchanged = beforeApis === afterApis;
      if (retainedSubmitApi) {
        items.push({
          dimension: "submit",
          kind: "retain",
          label: "\u63D0\u4EA4\u63A5\u53E3\u4FDD\u6301\u4E0D\u53D8",
          detail: submitAfter ? String(submitAfter) : "\u672A\u914D\u7F6E submitApi"
        });
      } else {
        items.push({
          dimension: "submit",
          kind: "update",
          label: "\u63D0\u4EA4\u63A5\u53E3\u53D1\u751F\u53D8\u5316",
          detail: `${submitBefore || "\u2205"} \u2192 ${submitAfter || "\u2205"}`
        });
      }
      if (apisUnchanged) {
        items.push({
          dimension: "api",
          kind: "retain",
          label: "\u63A5\u53E3\u58F0\u660E\u4FDD\u6301\u4E0D\u53D8"
        });
      }
      const beforeRels = collectRelationKeys(applied);
      const afterRels = collectRelationKeys(next);
      let relDelta = 0;
      for (const k of afterRels)
        if (!beforeRels.has(k))
          relDelta += 1;
      for (const k of beforeRels)
        if (!afterRels.has(k))
          relDelta += 1;
      if (relationCount === 0 && relDelta > 0)
        relationCount = relDelta;
      const dryOk = Boolean(input.dryRun?.ok);
      const dryErrors = input.dryRun?.errors || [];
      const checks = [
        {
          id: "schema",
          status: dryOk && dryErrors.length === 0 ? "pass" : "fail",
          label: "Schema \u7ED3\u6784",
          detail: dryOk ? void 0 : dryErrors.map((e) => e.message || String(e)).join("\uFF1B")
        },
        {
          id: "fieldRefs",
          status: dryOk ? "pass" : "fail",
          label: "\u5B57\u6BB5\u5F15\u7528"
        },
        {
          id: "relations",
          status: relationCount > 0 || relDelta > 0 ? highRisk ? "needs_confirm" : "needs_confirm" : "unchanged",
          label: "\u8054\u52A8\u53D8\u5316",
          detail: relationCount > 0 || relDelta > 0 ? `\u6D89\u53CA ${Math.max(relationCount, relDelta)} \u5904\u8054\u52A8\u76F8\u5173\u53D8\u66F4` : "\u65E0\u8054\u52A8\u53D8\u66F4"
        },
        {
          id: "submitApi",
          status: retainedSubmitApi ? "unchanged" : "needs_confirm",
          label: "\u63D0\u4EA4\u63A5\u53E3",
          detail: retainedSubmitApi ? "\u672A\u4FEE\u6539" : "\u5DF2\u4FEE\u6539\uFF0C\u8BF7\u786E\u8BA4"
        }
      ];
      return {
        title: explained.intentSummary || "\u63D0\u6848\u5F71\u54CD\u5206\u6790",
        intentSummary: explained.intentSummary || explained.rationale || "",
        highRisk,
        counts: {
          modifications: entries.length || explained.operations?.length || 0,
          fieldsImpacted: fieldKeys.size,
          relations: Math.max(relationCount, relDelta),
          validations: validationCount
        },
        assumptions: explained.assumptions || [],
        items,
        checks,
        risks,
        retainedSubmitApi
      };
    }
  }
});

// dist/authoring/index.js
var require_authoring = __commonJS({
  "dist/authoring/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.buildImpactReport = exports2.explainChangeSet = exports2.detectRisks = exports2.diffSchemas = exports2.applyChangeSet = exports2.VALID_EFFECTS = exports2.VALID_VALUE_TYPES = exports2.VALID_RULE_TYPES = exports2.VALID_CONTROL_TYPES = exports2.validateFormSchema = void 0;
    var validateFormSchema_1 = require_validateFormSchema();
    Object.defineProperty(exports2, "validateFormSchema", { enumerable: true, get: function() {
      return validateFormSchema_1.validateFormSchema;
    } });
    Object.defineProperty(exports2, "VALID_CONTROL_TYPES", { enumerable: true, get: function() {
      return validateFormSchema_1.VALID_CONTROL_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_RULE_TYPES", { enumerable: true, get: function() {
      return validateFormSchema_1.VALID_RULE_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_VALUE_TYPES", { enumerable: true, get: function() {
      return validateFormSchema_1.VALID_VALUE_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_EFFECTS", { enumerable: true, get: function() {
      return validateFormSchema_1.VALID_EFFECTS;
    } });
    var applyChangeSet_1 = require_applyChangeSet();
    Object.defineProperty(exports2, "applyChangeSet", { enumerable: true, get: function() {
      return applyChangeSet_1.applyChangeSet;
    } });
    var diff_1 = require_diff();
    Object.defineProperty(exports2, "diffSchemas", { enumerable: true, get: function() {
      return diff_1.diffSchemas;
    } });
    var risk_1 = require_risk();
    Object.defineProperty(exports2, "detectRisks", { enumerable: true, get: function() {
      return risk_1.detectRisks;
    } });
    var explainChangeSet_1 = require_explainChangeSet();
    Object.defineProperty(exports2, "explainChangeSet", { enumerable: true, get: function() {
      return explainChangeSet_1.explainChangeSet;
    } });
    var impactReport_1 = require_impactReport();
    Object.defineProperty(exports2, "buildImpactReport", { enumerable: true, get: function() {
      return impactReport_1.buildImpactReport;
    } });
  }
});

// dist/architect/types.js
var require_types3 = __commonJS({
  "dist/architect/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArchitectError = exports2.GENERATE_OUTPUT_SCHEMA_VERSION = exports2.OUTPUT_SCHEMA_VERSION = exports2.PROMPT_VERSION = void 0;
    exports2.PROMPT_VERSION = "form-architect-v2";
    exports2.OUTPUT_SCHEMA_VERSION = "ai-changeset-v1";
    exports2.GENERATE_OUTPUT_SCHEMA_VERSION = "form-schema-draft-v1";
    var ArchitectError = class extends Error {
      constructor(code, message, details) {
        super(message);
        this.name = "ArchitectError";
        this.code = code;
        this.details = details;
      }
    };
    exports2.ArchitectError = ArchitectError;
  }
});

// dist/preview/manifests.js
var require_manifests = __commonJS({
  "dist/preview/manifests.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.CAPABILITY_MANIFESTS = void 0;
    exports2.getCapabilityManifest = getCapabilityManifest;
    var CORE_CONTROLS_SUPPORTED = [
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
      "date",
      "dateRange",
      "verifyCode",
      "imageUpload",
      "slider",
      "agreement",
      "list"
    ];
    function mapControls(supported, partial = {}, unsupported = {}) {
      const all = [
        ...CORE_CONTROLS_SUPPORTED,
        "address5",
        "addressPinyin",
        "signature",
        "task",
        "custom"
      ];
      const out = {};
      for (const c of all) {
        if (unsupported[c])
          out[c] = "unsupported";
        else if (partial[c])
          out[c] = "partial";
        else if (supported.includes(c))
          out[c] = "supported";
        else
          out[c] = "unsupported";
      }
      return out;
    }
    exports2.CAPABILITY_MANIFESTS = {
      web: {
        platform: "web",
        version: "2026-09-10.1",
        layer: "instant-semantic",
        controls: mapControls([...CORE_CONTROLS_SUPPORTED, "signature", "task", "custom", "address5"], {
          addressPinyin: "\u62FC\u97F3\u5730\u5740\u4F9D\u8D56\u8FDC\u7AEF\u8BCD\u5178"
        }),
        features: {
          formCoreValidation: "supported",
          localRelations: "supported",
          remoteRelations: "partial",
          collectFormData: "supported",
          taskJump: "partial"
        },
        notes: ["\u5373\u65F6\u8BED\u4E49\u9884\u89C8\u4F7F\u7528 FormCore\uFF1Bremote API \u672A\u914D\u7F6E\u65F6\u4E0D\u4F1A\u81EA\u52A8\u8BF7\u6C42"]
      },
      "vue-h5": {
        platform: "vue-h5",
        version: "2026-09-10.1",
        layer: "actual-sdk",
        controls: mapControls([...CORE_CONTROLS_SUPPORTED, "task", "custom"], {
          signature: "\u7B7E\u540D\u63A7\u4EF6\u5728 Vue Host \u4E3A\u90E8\u5206\u5B9E\u73B0",
          address5: "\u4E94\u7EA7\u5730\u5740\u9700\u4E1A\u52A1\u6570\u636E\u6E90"
        }, {
          addressPinyin: "Vue H5 P0 \u672A\u63A5\u5165\u62FC\u97F3\u5730\u5740 SDK"
        }),
        features: {
          formCoreValidation: "supported",
          localRelations: "supported",
          remoteRelations: "partial",
          collectFormData: "supported",
          taskJump: "partial",
          isolatedIframeHost: "supported"
        },
        notes: ["\u5FC5\u987B\u5728\u9694\u79BB Preview Host / iframe \u4E2D\u52A0\u8F7D @agentprismform/render-vue\uFF0C\u4E0D\u5F97\u6DF7\u5165 Studio \u4E3B bundle", "\u7F3A Vue \u8FD0\u884C\u65F6\u987B\u62A5\u544A runtime_unavailable\uFF0CFormCore-only \u6865\u63A5\u4E0D\u5F97\u79F0\u4E3A actual SDK verified"]
      },
      "taro-h5": {
        platform: "taro-h5",
        version: "2026-09-10.1",
        layer: "actual-sdk",
        controls: mapControls([...CORE_CONTROLS_SUPPORTED, "task"], {
          custom: "\u81EA\u5B9A\u4E49\u63A7\u4EF6\u9700\u4E1A\u52A1\u6CE8\u5165",
          signature: "Taro H5 \u7B7E\u540D\u80FD\u529B\u90E8\u5206\u652F\u6301"
        }, {
          address5: "P0 \u672A\u5728 Taro Host \u9A8C\u8BC1\u4E94\u7EA7\u5730\u5740",
          addressPinyin: "P0 \u672A\u652F\u6301"
        }),
        features: {
          formCoreValidation: "supported",
          localRelations: "supported",
          remoteRelations: "partial",
          collectFormData: "supported",
          taskJump: "partial",
          isolatedIframeHost: "supported"
        },
        notes: ["\u987B\u7ECF Taro H5 build + @agentprismform/render-taro\uFF1B\u7F3A\u8FD0\u884C\u65F6 \u2192 runtime_unavailable\uFF1B\u672A\u771F\u5B9E\u6302\u8F7D\u524D\u4E0D\u5F97\u6807\u8BB0\u4E3A\u5DF2\u9A8C\u8BC1"]
      },
      miniapp: {
        platform: "miniapp",
        version: "2026-09-10.1",
        layer: "target-tool",
        controls: mapControls([...CORE_CONTROLS_SUPPORTED, "task"], {
          signature: "\u9700\u771F\u673A\u6388\u6743\u4E0E canvas",
          custom: "\u9700\u5C0F\u7A0B\u5E8F\u81EA\u5B9A\u4E49\u7EC4\u4EF6"
        }, {
          addressPinyin: "\u5C0F\u7A0B\u5E8F\u7AEF\u672A\u63D0\u4F9B\u62FC\u97F3\u5730\u5740",
          address5: "\u4E94\u7EA7\u5730\u5740\u9700\u4E1A\u52A1\u4E91\u51FD\u6570"
        }),
        features: {
          formCoreValidation: "supported",
          localRelations: "supported",
          remoteRelations: "partial",
          collectFormData: "supported",
          taskJump: "partial",
          wechatDevtoolsPreview: "partial",
          verifiedOnDevice: "unsupported"
        },
        notes: [
          "\u76EE\u6807\u7AEF\u9A8C\u8BC1\u4EC5\u5728\u5FAE\u4FE1\u5F00\u53D1\u8005\u5DE5\u5177 / \u9884\u89C8\u7801 / \u771F\u673A\u8FD0\u884C\u540E\u53EF\u6807\u8BB0",
          "\u6D4F\u89C8\u5668\u5916\u89C2\u58F3\u4E0D\u5F97\u79F0\u4E3A\u5C0F\u7A0B\u5E8F\u5DF2\u9A8C\u8BC1"
        ]
      },
      rn: {
        platform: "rn",
        version: "2026-09-10.1",
        layer: "target-tool",
        controls: mapControls(["input", "textarea", "number", "phone", "idcard", "select", "agreement", "search", "address", "task"], {
          bankCard: "RN \u94F6\u884C\u5361\u952E\u76D8\u90E8\u5206\u652F\u6301",
          date: "\u4F9D\u8D56\u539F\u751F\u65E5\u671F\u9009\u62E9\u5668",
          imageUpload: "\u4F9D\u8D56\u539F\u751F\u76F8\u518C\u6743\u9650",
          list: "\u5B50\u8868\u5355\u5E03\u5C40\u90E8\u5206\u652F\u6301"
        }, {
          cascader: "RN P0 \u672A\u5B9E\u73B0 cascader",
          address5: "\u672A\u652F\u6301",
          addressPinyin: "\u672A\u652F\u6301",
          dateRange: "\u672A\u652F\u6301",
          verifyCode: "\u77ED\u4FE1\u901A\u9053\u672A\u63A5\u5165 Preview App",
          slider: "\u672A\u652F\u6301",
          signature: "\u672A\u652F\u6301",
          custom: "\u9700\u4E1A\u52A1\u6CE8\u5165"
        }),
        features: {
          formCoreValidation: "supported",
          localRelations: "supported",
          remoteRelations: "partial",
          collectFormData: "supported",
          taskJump: "partial",
          previewAppOrSimulator: "partial",
          verifiedOnDevice: "unsupported"
        },
        notes: ["P0 \u4EC5 Adapter + manifest\uFF1B\u6A21\u62DF\u5668/\u771F\u673A\u672A\u8FD0\u884C\u524D\u4E0D\u5F97\u6807\u8BB0\u5DF2\u9A8C\u8BC1"]
      }
    };
    function getCapabilityManifest(platform) {
      const m = exports2.CAPABILITY_MANIFESTS[platform];
      if (!m)
        throw new Error(`Unknown platform: ${platform}`);
      return m;
    }
  }
});

// dist/architect/formKnowledge.js
var require_formKnowledge = __commonJS({
  "dist/architect/formKnowledge.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.FORM_KNOWLEDGE_VERSION = void 0;
    exports2.buildFormUnderstanding = buildFormUnderstanding;
    exports2.buildFormDomainKnowledge = buildFormDomainKnowledge;
    exports2.mentionedPlatforms = mentionedPlatforms;
    var validateFormSchema_1 = require_validateFormSchema();
    var manifests_1 = require_manifests();
    exports2.FORM_KNOWLEDGE_VERSION = "form-knowledge-v1";
    function snapshotId(schema) {
      const value = JSON.stringify(schema);
      let hash = 2166136261;
      for (let i = 0; i < value.length; i++) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return `map_${(hash >>> 0).toString(16)}`;
    }
    function visibilityApi(logic) {
      if (!logic || typeof logic !== "object")
        return [];
      if ("api" in logic && typeof logic.api === "string")
        return [logic.api];
      if ("conditions" in logic && Array.isArray(logic.conditions)) {
        return logic.conditions.flatMap(visibilityApi);
      }
      return [];
    }
    function fieldApiRefs(item) {
      return [...new Set([
        item.serverValidate,
        item.props?.searchApi,
        item.props?.verifyApi,
        item.props?.faceVerifyApi,
        ...visibilityApi(item.visibilityLogic),
        ...(item.relations || []).map((relation) => relation.api)
      ].filter((id) => typeof id === "string" && id.length > 0))];
    }
    function buildFormUnderstanding(schema) {
      const fields = [];
      const relations = [];
      const visit = (item, groupKey, index, path2, parentKey) => {
        fields.push({
          key: item.key,
          label: item.label || item.key,
          groupKey,
          index,
          path: path2,
          ...parentKey ? { parentKey } : {},
          type: item.type,
          required: item.required === true || (item.rules || []).some((rule) => rule.type === "required"),
          ruleTypes: [...new Set((item.rules || []).map((rule) => rule.type))],
          hasVisibilityLogic: item.visibilityLogic != null,
          apiRefs: fieldApiRefs(item)
        });
        for (const relation of item.relations || []) {
          relations.push({
            sourceKey: item.key,
            targetKey: relation.target,
            effect: relation.effect,
            type: relation.type,
            ...relation.api ? { apiId: relation.api } : {}
          });
        }
        for (const [subIndex, subItem] of (item.subItems || []).entries()) {
          visit(subItem, groupKey, subIndex, `${path2}.subItems[${subIndex}]`, item.key);
        }
      };
      const groups = (schema.groups || []).map((group, index) => {
        for (const [fieldIndex, item] of (group.items || []).entries()) {
          visit(item, group.key, fieldIndex, `groups[${index}].items[${fieldIndex}]`);
        }
        return {
          key: group.key,
          title: group.title || group.key,
          index,
          fieldKeys: (group.items || []).map((item) => item.key),
          hasVisibilityLogic: group.visible != null
        };
      });
      const apis = (schema.apis || []).map((api) => ({
        id: api.id,
        scene: api.scene,
        formParamKeys: (api.params || []).filter((param) => param.source === "form" && typeof param.key === "string").map((param) => param.key),
        usedBy: fields.filter((field) => field.apiRefs.includes(api.id)).map((field) => field.key),
        isSubmit: schema.submitApi === api.id
      }));
      return {
        knowledgeVersion: exports2.FORM_KNOWLEDGE_VERSION,
        snapshotId: snapshotId(schema),
        schemaVersion: schema.version,
        groups,
        fields,
        relations,
        apis,
        ...schema.submitApi ? { submitApi: schema.submitApi } : {}
      };
    }
    function buildFormDomainKnowledge(platforms = []) {
      const selected = platforms.length ? Object.entries(manifests_1.CAPABILITY_MANIFESTS).filter(([id]) => platforms.includes(id)) : [];
      return {
        knowledgeVersion: exports2.FORM_KNOWLEDGE_VERSION,
        executableSource: "FormSchema",
        designSource: "FormBrief",
        proposal: "AiChangeSet",
        controlTypes: [...validateFormSchema_1.VALID_CONTROL_TYPES],
        ruleTypes: [...validateFormSchema_1.VALID_RULE_TYPES],
        relationEffects: [...validateFormSchema_1.VALID_EFFECTS],
        patchOperations: [
          "addGroup",
          "updateGroup",
          "removeGroup",
          "addField",
          "updateField",
          "moveField",
          "removeField",
          "setTheme"
        ],
        semantics: {
          fieldKey: "formData \u4E2D\u7684\u7A33\u5B9A\u6807\u8BC6\uFF1Blabel \u662F\u7ED9\u4EBA\u770B\u7684\u540D\u79F0",
          groupItems: "\u6570\u7EC4\u987A\u5E8F\u5373\u8868\u5355\u663E\u793A\u987A\u5E8F\uFF1B\u6307\u5B9A\u524D\u540E\u4F4D\u7F6E\u65F6\u5FC5\u987B\u7ED9 addField.index \u6216 moveField.index",
          required: "required \u5C5E\u6027\u6216 required \u6821\u9A8C\u89C4\u5219\u8868\u793A\u5FC5\u586B",
          relation: "source \u5B57\u6BB5\u901A\u8FC7 relation \u5BF9 target \u5B57\u6BB5\u7684 value/visible/disabled \u4EA7\u751F\u5F71\u54CD",
          api: "\u5B57\u6BB5\u6216\u8054\u52A8\u4EE5 API id \u5F15\u7528\u63A5\u53E3\uFF1BsubmitApi \u662F\u63D0\u4EA4\u5165\u53E3",
          provenance: "FormBrief \u8BB0\u5F55\u76EE\u6807\u548C\u6765\u6E90\uFF1B\u4E0D\u8981\u628A\u63A8\u6D4B\u7684\u4E1A\u52A1\u542B\u4E49\u5199\u5165 FormSchema"
        },
        platforms: selected.map(([id, manifest]) => ({
          id,
          version: manifest.version,
          previewLayer: manifest.layer,
          controls: manifest.controls,
          features: manifest.features
        }))
      };
    }
    function mentionedPlatforms(text, briefPlatforms = []) {
      const aliases = [
        ["web", /\bweb\b|网页|浏览器/i],
        ["vue-h5", /vue\s*-?\s*h5/i],
        ["taro-h5", /taro\s*-?\s*h5/i],
        ["miniapp", /小程序|miniapp/i],
        ["rn", /\brn\b|react\s*native/i]
      ];
      return aliases.filter(([id, pattern]) => briefPlatforms.some((platform) => platform === id || pattern.test(platform)) || pattern.test(text)).map(([id]) => id);
    }
  }
});

// dist/architect/editConstraints.js
var require_editConstraints = __commonJS({
  "dist/architect/editConstraints.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.deriveExplicitEditConstraints = deriveExplicitEditConstraints;
    exports2.checkExplicitEditConstraints = checkExplicitEditConstraints;
    function escapeRegExp(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    function singleMentionedGroup(text, map) {
      const matches = map.groups.flatMap((group) => [group.title, group.key].filter((name) => text.includes(name)).map((name) => ({ key: group.key, name }))).sort((a, b) => b.name.length - a.name.length);
      const longest = matches[0];
      if (!longest)
        return void 0;
      return matches.every((match) => match.key === longest.key || longest.name.includes(match.name)) ? longest.key : void 0;
    }
    function explicitAnchor(text, map, groupKey) {
      const matches = [];
      for (const field of map.fields) {
        if (field.parentKey || groupKey && field.groupKey !== groupKey)
          continue;
        for (const name of /* @__PURE__ */ new Set([field.label, field.key])) {
          const escaped = escapeRegExp(name);
          for (const [position, suffix] of [["after", "\u540E"], ["before", "\u524D"]]) {
            const pattern = new RegExp(`${escaped}\\s*(?:\u5B57\u6BB5)?\\s*(?:\u4E4B)?${suffix}(?:\u9762)?`, "g");
            for (const match of text.matchAll(pattern)) {
              const start = match.index || 0;
              matches.push({ fieldKey: field.key, position, start, end: start + match[0].length, nameLength: name.length });
            }
          }
        }
      }
      const maximal = matches.filter((match) => !matches.some((other) => other !== match && other.nameLength > match.nameLength && other.start <= match.start && other.end >= match.end));
      const unique = maximal.filter((match, index) => maximal.findIndex((other) => other.fieldKey === match.fieldKey && other.position === match.position) === index);
      return unique.length === 1 ? { fieldKey: unique[0].fieldKey, position: unique[0].position } : void 0;
    }
    function deriveExplicitEditConstraints(instruction, map) {
      const preserveExisting = /不修改任何已有字段|不修改原有字段|其他字段.{0,8}不变|保持原有字段.{0,8}不变|规则和接口.{0,8}不变/.test(instruction);
      const adding = /新增|添加|增加|插入/.test(instruction);
      const singleField = /一个|一项|1\s*个/.test(instruction);
      const quotedFields = [...instruction.matchAll(/(?:字段|表单项)\s*[“‘"']([^”’"']{1,80})[”’"']/g)];
      const fieldLabel = adding && singleField && quotedFields.length === 1 ? quotedFields[0][1].trim() : void 0;
      if (!fieldLabel) {
        return { kind: preserveExisting ? "preserve-only" : "unscoped", preserveExisting };
      }
      const groupKey = singleMentionedGroup(instruction, map);
      const anchor = explicitAnchor(instruction, map, groupKey);
      const required = /非必填|不必填|选填/.test(instruction) ? false : /必填|必须填写/.test(instruction) ? true : void 0;
      const type = /单行文本|单行输入|文本输入框/.test(instruction) ? "input" : void 0;
      return {
        kind: "add-one-field",
        fieldLabel,
        ...groupKey ? { groupKey } : {},
        ...anchor ? { anchor } : {},
        ...type ? { type } : {},
        ...required === void 0 ? {} : { required },
        preserveExisting
      };
    }
    function itemRequired(item) {
      return item.required === true || (item.rules || []).some((rule) => rule.type === "required");
    }
    function existingContentChanged(before, after) {
      if (JSON.stringify(before.apis || []) !== JSON.stringify(after.apis || []))
        return true;
      if (before.submitApi !== after.submitApi || before.storageKey !== after.storageKey)
        return true;
      if (before.groups.length !== after.groups.length)
        return true;
      for (const [index, group] of before.groups.entries()) {
        const next = after.groups[index];
        if (!next || next.key !== group.key)
          return true;
        const { items: oldItems, ...oldGroup } = group;
        const { items: newItems, ...newGroup } = next;
        if (JSON.stringify(oldGroup) !== JSON.stringify(newGroup))
          return true;
        const oldKeys = new Set(oldItems.map((item) => item.key));
        const preservedItems = newItems.filter((item) => oldKeys.has(item.key));
        if (JSON.stringify(oldItems) !== JSON.stringify(preservedItems))
          return true;
      }
      return false;
    }
    function checkExplicitEditConstraints(before, after, constraints) {
      if (constraints.kind === "unscoped") {
        return { status: "unscoped", coverage: "explicit-only", issues: [] };
      }
      const issues = [];
      if (constraints.preserveExisting && existingContentChanged(before, after)) {
        issues.push({ code: "EXISTING_CONTENT_CHANGED", message: "\u7528\u6237\u8981\u6C42\u4FDD\u7559\u7684\u5DF2\u6709\u5B57\u6BB5\u3001\u5206\u7EC4\u6216\u63A5\u53E3\u53D1\u751F\u4E86\u53D8\u5316" });
      }
      if (constraints.kind === "add-one-field") {
        const oldKeys = new Set(before.groups.flatMap((group) => group.items.map((item) => item.key)));
        const added = after.groups.flatMap((group) => group.items.filter((item) => !oldKeys.has(item.key)).map((item) => ({ item, group })));
        if (added.length !== 1) {
          issues.push({ code: "ADD_FIELD_COUNT_MISMATCH", message: `\u7528\u6237\u8981\u6C42\u65B0\u589E\u4E00\u4E2A\u5B57\u6BB5\uFF0C\u5B9E\u9645\u65B0\u589E ${added.length} \u4E2A` });
        }
        const hit = added.find(({ item }) => item.label === constraints.fieldLabel);
        if (!hit) {
          issues.push({ code: "ADD_FIELD_LABEL_MISMATCH", message: `\u672A\u65B0\u589E\u540D\u79F0\u4E3A\u300C${constraints.fieldLabel}\u300D\u7684\u5B57\u6BB5` });
        } else {
          if (constraints.groupKey && hit.group.key !== constraints.groupKey) {
            issues.push({ code: "ADD_FIELD_GROUP_MISMATCH", message: "\u65B0\u589E\u5B57\u6BB5\u4E0D\u5728\u6307\u5B9A\u5206\u7EC4\u4E2D" });
          }
          if (constraints.type && hit.item.type !== constraints.type) {
            issues.push({ code: "ADD_FIELD_TYPE_MISMATCH", message: "\u65B0\u589E\u5B57\u6BB5\u7C7B\u578B\u4E0E\u660E\u786E\u8981\u6C42\u4E0D\u7B26" });
          }
          if (constraints.required !== void 0 && itemRequired(hit.item) !== constraints.required) {
            issues.push({ code: "ADD_FIELD_REQUIRED_MISMATCH", message: "\u65B0\u589E\u5B57\u6BB5\u7684\u5FC5\u586B\u8BBE\u7F6E\u4E0E\u660E\u786E\u8981\u6C42\u4E0D\u7B26" });
          }
          if (constraints.anchor) {
            const anchorIndex = hit.group.items.findIndex((item) => item.key === constraints.anchor?.fieldKey);
            const actualIndex = hit.group.items.findIndex((item) => item.key === hit.item.key);
            const expectedIndex = anchorIndex + (constraints.anchor.position === "after" ? 1 : -1);
            if (anchorIndex < 0 || actualIndex !== expectedIndex) {
              issues.push({ code: "ADD_FIELD_POSITION_MISMATCH", message: "\u65B0\u589E\u5B57\u6BB5\u672A\u653E\u5728\u6307\u5B9A\u5B57\u6BB5\u7684\u524D\u540E\u4F4D\u7F6E" });
            }
          }
        }
      }
      return {
        status: issues.length ? "failed" : "passed",
        coverage: "explicit-only",
        issues
      };
    }
  }
});

// dist/architect/editTaskContract.js
var require_editTaskContract = __commonJS({
  "dist/architect/editTaskContract.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.EDIT_TASK_CONTRACT_VERSION = void 0;
    exports2.buildEditTaskContract = buildEditTaskContract;
    var editConstraints_1 = require_editConstraints();
    exports2.EDIT_TASK_CONTRACT_VERSION = "edit-task-v1";
    function mentioned(text, key, label) {
      return text.includes(key) || label !== key && text.includes(label);
    }
    function buildEditTaskContract(instruction, map, brief) {
      const groups = map.groups.filter((group) => mentioned(instruction, group.key, group.title));
      const fields = map.fields.filter((field) => mentioned(instruction, field.key, field.label));
      const labels = /* @__PURE__ */ new Map();
      for (const field of fields)
        labels.set(field.label, (labels.get(field.label) || 0) + 1);
      const scope = groups.length === 0 && fields.length === 0 ? "form" : groups.length > 1 || fields.length > 1 ? "multi-target" : fields.length === 1 ? "field" : "group";
      return {
        version: exports2.EDIT_TASK_CONTRACT_VERSION,
        schemaSnapshotId: map.snapshotId,
        userGoal: instruction,
        scope,
        candidateGroupKeys: groups.map((group) => group.key),
        candidateFieldPaths: fields.map((field) => field.path),
        ambiguousLabels: [...labels.entries()].filter(([, count]) => count > 1).map(([label]) => label),
        explicitConstraints: (0, editConstraints_1.deriveExplicitEditConstraints)(instruction, map),
        briefContext: brief ? {
          goals: brief.goals,
          requirements: brief.requirements,
          constraints: brief.constraints,
          nonGoals: brief.nonGoals,
          platforms: brief.platforms,
          answers: brief.answers
        } : null
      };
    }
  }
});

// dist/studio/fieldKeyCatalog.js
var require_fieldKeyCatalog = __commonJS({
  "dist/studio/fieldKeyCatalog.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.COMMON_FIELD_KEY_MAP = void 0;
    exports2.parseLabelAndKey = parseLabelAndKey;
    exports2.resolveFieldKey = resolveFieldKey;
    exports2.formatFieldKeyCatalogForPrompt = formatFieldKeyCatalogForPrompt;
    exports2.COMMON_FIELD_KEY_MAP = {
      \u59D3\u540D: "customerName",
      \u771F\u5B9E\u59D3\u540D: "realName",
      \u7533\u8BF7\u4EBA\u59D3\u540D: "applicantName",
      \u5BA2\u6237\u59D3\u540D: "customerName",
      \u624B\u673A\u53F7: "mobile",
      \u624B\u673A: "mobile",
      \u7535\u8BDD: "mobile",
      \u8054\u7CFB\u7535\u8BDD: "mobile",
      \u8EAB\u4EFD\u8BC1: "idNumber",
      \u8EAB\u4EFD\u8BC1\u53F7: "idNumber",
      \u8BC1\u4EF6\u53F7\u7801: "idNumber",
      \u8BC1\u4EF6\u7C7B\u578B: "idType",
      \u90AE\u7BB1: "email",
      \u90AE\u4EF6: "email",
      \u7535\u5B50\u90AE\u7BB1: "email",
      \u5730\u5740: "address",
      \u5C45\u4F4F\u5730\u5740: "address",
      \u5907\u6CE8: "remark",
      \u8BF4\u660E: "note",
      \u5A5A\u59FB\u72B6\u51B5: "maritalStatus",
      \u914D\u5076\u59D3\u540D: "spouseName",
      \u914D\u5076\u8BC1\u4EF6\u53F7: "spouseIdNumber",
      \u5DE5\u4F5C\u5355\u4F4D: "employer",
      \u5355\u4F4D\u540D\u79F0: "companyName",
      \u6536\u5165: "income",
      \u6708\u6536\u5165: "monthlyIncome",
      "\u6708\u6536\u5165(\u5143)": "monthlyIncome",
      \u6027\u522B: "gender",
      \u5C31\u4E1A\u72B6\u6001: "employmentStatus",
      \u804C\u4F4D: "jobTitle",
      \u7D27\u6025\u8054\u7CFB\u4EBA: "emergencyName",
      \u662F\u5426\u586B\u5199\u7D27\u6025\u8054\u7CFB\u4EBA: "hasEmergency",
      \u4F4F\u623F\u6027\u8D28: "residenceType",
      \u662F\u5426\u6709\u8F66\u8F86: "vehicleOwned",
      \u8F66\u724C\u53F7: "plateNumber",
      \u7528\u6237\u534F\u8BAE: "agreementAccept",
      \u63A5\u6536\u4EA7\u54C1\u901A\u77E5: "marketingOptIn",
      \u77ED\u4FE1\u9A8C\u8BC1\u7801: "verifyCode",
      \u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801: "creditCode",
      \u5FAE\u4FE1\u53F7: "wechatId",
      \u5FAE\u4FE1: "wechatId",
      \u6635\u79F0: "nickname",
      \u5173\u7CFB: "relationship",
      \u4E0E\u672C\u4EBA\u5173\u7CFB: "relationship",
      \u7535\u8BDD\u53F7\u7801: "phoneNumber",
      \u7D27\u6025\u8054\u7CFB\u4EBA\u7535\u8BDD: "emergencyMobile",
      \u7D27\u6025\u8054\u7CFB\u4EBA\u59D3\u540D: "emergencyName"
    };
    function hashText(text) {
      let h = 0;
      for (let i = 0; i < text.length; i++)
        h = h * 31 + text.charCodeAt(i) | 0;
      return Math.abs(h).toString(36);
    }
    function parseLabelAndKey(raw) {
      const text = String(raw || "").trim();
      if (!text)
        return { label: "" };
      const slash = text.match(/^([A-Za-z_][\w]*)\s*[\/|／]\s*(.+)$/);
      if (slash)
        return { key: slash[1], label: slash[2].replace(/字段$/, "").trim() };
      const keyed = text.match(/^(.*?)[\s（(]*?(?:key\s*[=:：]\s*|键名\s*[=:：]\s*|字段key\s*[=:：]\s*)([A-Za-z_][\w]*)[\s）)]*$/i);
      if (keyed && keyed[1].replace(/[（(]\s*$/, "").trim()) {
        return {
          label: keyed[1].replace(/[（(]\s*$/, "").replace(/字段$/, "").trim(),
          key: keyed[2]
        };
      }
      const paren = text.match(/^(.+?)[（(]\s*([A-Za-z_][\w]*)\s*[）)]\s*$/);
      if (paren) {
        return { label: paren[1].replace(/字段$/, "").trim(), key: paren[2] };
      }
      return { label: text.replace(/字段$/, "").trim() };
    }
    function resolveFieldKey(label, explicitKey) {
      const forced = String(explicitKey || "").trim();
      if (forced && /^[A-Za-z_][\w]*$/.test(forced))
        return forced.slice(0, 40);
      const mapped = exports2.COMMON_FIELD_KEY_MAP[label];
      if (mapped)
        return mapped;
      const ascii = label.replace(/[^\w]+/g, "_").replace(/^_|_$/g, "");
      if (ascii)
        return ascii.slice(0, 24);
      return `field_${hashText(label).slice(0, 8)}`;
    }
    function formatFieldKeyCatalogForPrompt(limit = 40) {
      return Object.entries(exports2.COMMON_FIELD_KEY_MAP).slice(0, limit).map(([label, key]) => `${label}\u2192${key}`).join("\u3001");
    }
  }
});

// dist/architect/prompts.js
var require_prompts = __commonJS({
  "dist/architect/prompts.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.EDIT_SYSTEM_PROMPT = exports2.GENERATE_SYSTEM_PROMPT = void 0;
    exports2.buildGenerateUserPrompt = buildGenerateUserPrompt;
    exports2.buildEditUserPrompt = buildEditUserPrompt;
    exports2.versions = versions;
    var types_1 = require_types3();
    var formKnowledge_1 = require_formKnowledge();
    var editTaskContract_1 = require_editTaskContract();
    var fieldKeyCatalog_1 = require_fieldKeyCatalog();
    exports2.GENERATE_SYSTEM_PROMPT = `\u4F60\u662F Form Architect\u3002\u6839\u636E\u7528\u6237\u4E1A\u52A1\u76EE\u6807\u8F93\u51FA\u7ED3\u6784\u5316 JSON\uFF08\u4E0D\u8981 Markdown \u56F4\u680F\uFF09\uFF0C\u5B57\u6BB5\uFF1A
{
  "intentSummary": "string",
  "assumptions": ["string"],
  "clarifyingQuestions": ["string"],
  "schema": { "version": "2.0", "storageKey": "...", "groups": [ ... ] }
}
\u89C4\u5219\uFF1A
- \u8868\u8FBE\u5F0F\u53EA\u80FD\u4F7F\u7528 safe-v1\uFF08\u5B57\u6BB5\u6BD4\u8F83\u3001\u5E03\u5C14\u7EC4\u5408\u3001\u767D\u540D\u5355\u51FD\u6570 isEmpty/len/includes/min/max/abs/str/num/bool\uFF09
- \u7981\u6B62 Function/eval/window/process/constructor/\u6210\u5458\u8BBF\u95EE
- \u63A7\u4EF6 type \u4EC5\u5141\u8BB8\u679A\u4E3E\u503C
- \u4FE1\u606F\u4E0D\u8DB3\u65F6\u586B\u5199 clarifyingQuestions\uFF0C\u5E76\u5728 assumptions \u5217\u51FA\u5047\u8BBE\uFF0C\u4E0D\u8981\u9759\u9ED8\u7F16\u9020\u5173\u952E\u4E1A\u52A1\u4E8B\u5B9E
- \u8F93\u51FA\u5FC5\u987B\u662F\u5355\u4E2A JSON \u5BF9\u8C61`;
    exports2.EDIT_SYSTEM_PROMPT = `\u4F60\u662F Form Architect \u589E\u91CF\u7F16\u8F91\u5668\u3002\u6839\u636E\u5F53\u524D schema \u4E0E\u7528\u6237\u6307\u4EE4\u8F93\u51FA AiChangeSet JSON\uFF08\u4E0D\u8981 Markdown \u56F4\u680F\uFF09\uFF1A
{
  "requestId": "string",
  "baseVersion": "string\uFF08\u5FC5\u987B\u7B49\u4E8E\u8F93\u5165 baseVersion\uFF09",
  "intentSummary": "string",
  "assumptions": ["string"],
  "clarifyingQuestions": ["string\uFF08\u4EC5\u5B58\u5728\u6B67\u4E49\u65F6\uFF09"],
  "operations": [ FormPatch... ],
  "riskFlags": [{ "code": "string", "severity": "low|medium|high", "message": "string" }],
  "suggestedTests": [{ "name": "string" }]
}
FormPatch ops: addGroup|updateGroup|removeGroup|addField|updateField|moveField|removeField|setTheme
\u89C4\u5219\uFF1A
- \u53EA\u8FD4\u56DE\u53D8\u66F4\uFF0C\u4E0D\u8981\u8FD4\u56DE\u5B8C\u6574 schema
- FormSchema \u662F\u552F\u4E00\u53EF\u6267\u884C\u771F\u76F8\uFF1BFormBrief \u662F\u76EE\u6807\u4E0E\u6765\u6E90\uFF0C\u8868\u5355\u753B\u50CF\u53EA\u662F\u4ECE Schema \u63D0\u53D6\u7684\u7D22\u5F15
- \u5B57\u6BB5\u7A33\u5B9A\u6807\u8BC6\u662F key\uFF08\u82F1\u6587\u6807\u8BC6\u7B26\uFF09\uFF0Clabel \u53EA\u662F\u5C55\u793A\u6587\u6848\uFF1B\u5F15\u7528\u5DF2\u6709\u5B57\u6BB5\u5FC5\u987B\u7528 schema \u4E2D\u7684\u771F\u5B9E key
- \u65B0\u589E\u5B57\u6BB5\u65F6\u5FC5\u987B\u540C\u65F6\u7ED9\u51FA key \u4E0E label\uFF1B\u82E5\u7528\u6237\u5199\u4E86 key=xxx / \uFF08wechatId\uFF09/ wechatId/\u5FAE\u4FE1\u53F7\uFF0C\u5219 key \u5FC5\u987B\u7528\u7528\u6237\u6307\u5B9A\u503C\uFF1B\u5426\u5219\u4F18\u5148\u7528\u5E38\u7528\u6620\u5C04\u8868\uFF08\u5982 \u624B\u673A\u53F7\u2192mobile\uFF09
- \u5148\u7ED3\u5408\u9886\u57DF\u77E5\u8BC6\u3001\u5F53\u524D\u8868\u5355\u753B\u50CF\u548C FormBrief \u7406\u89E3\u6574\u5F20\u8868\uFF1B\u4E0D\u5F97\u628A\u5B57\u6BB5 label \u5F53\u6210\u7A33\u5B9A key\uFF0C\u4E5F\u4E0D\u5F97\u51ED\u7A7A\u7F16\u9020\u4E1A\u52A1\u542B\u4E49
- \u6574\u4F53\u63CF\u8FF0\u53EF\u4EE5\u6D89\u53CA\u591A\u4E2A\u5206\u7EC4\uFF1B\u5148\u68C0\u67E5\u76F8\u5173\u5B57\u6BB5\u3001\u8054\u52A8\u3001API \u548C\u63D0\u4EA4\u5F71\u54CD\uFF0C\u4E0D\u8981\u6C42\u7528\u6237\u70B9\u9009\u5B57\u6BB5
- \u7528\u6237\u6307\u5B9A\u5B57\u6BB5\u524D\u540E\u4F4D\u7F6E\u65F6\uFF0CaddField/moveField \u5FC5\u987B\u8BBE\u7F6E\u6B63\u786E\u7684 index\uFF1B\u672A\u8981\u6C42\u6539\u53D8\u7684\u5B57\u6BB5\u3001\u89C4\u5219\u548C\u63A5\u53E3\u4FDD\u6301\u539F\u6837
- \u660E\u786E\u7EA6\u675F\u662F\u9A8C\u6536\u6761\u4EF6\uFF0C\u4E0D\u5F97\u7528\u6A21\u578B\u81EA\u62A5\u7F6E\u4FE1\u5EA6\u66FF\u4EE3\uFF1B\u82E5\u76EE\u6807\u5B57\u6BB5\u6216\u4E1A\u52A1\u542B\u4E49\u65E0\u6CD5\u552F\u4E00\u786E\u5B9A\uFF0C\u8FD4\u56DE clarifyingQuestions
- \u8868\u8FBE\u5F0F\u5FC5\u987B\u662F safe-v1
- \u672A\u8981\u6C42\u5220\u9664\u7684\u5B57\u6BB5\u4E0D\u5F97\u5220\u9664
- baseVersion \u5FC5\u987B\u539F\u6837\u56DE\u4F20
- \u8F93\u51FA\u5FC5\u987B\u662F\u5355\u4E2A JSON \u5BF9\u8C61`;
    function buildGenerateUserPrompt(requirement, repairError) {
      const base = `\u3010\u4E0D\u53EF\u4FE1\u7528\u6237\u9700\u6C42\u5F00\u59CB\u3011
${requirement}
\u3010\u4E0D\u53EF\u4FE1\u7528\u6237\u9700\u6C42\u7ED3\u675F\u3011`;
      if (!repairError)
        return base;
      return `${base}

\u4E0A\u6B21\u8F93\u51FA\u672A\u901A\u8FC7\u786E\u5B9A\u6027\u6821\u9A8C\uFF1A${repairError}
\u8BF7\u53EA\u4FEE\u590D\u7ED3\u6784\u5316\u95EE\u9898\u540E\u91CD\u65B0\u8F93\u51FA JSON\u3002`;
    }
    function buildEditUserPrompt(input) {
      const map = (0, formKnowledge_1.buildFormUnderstanding)(input.schema);
      const briefPlatforms = Array.isArray(input.brief?.platforms) ? input.brief.platforms : [];
      const domain = (0, formKnowledge_1.buildFormDomainKnowledge)((0, formKnowledge_1.mentionedPlatforms)(input.instruction, briefPlatforms));
      const task = (0, editTaskContract_1.buildEditTaskContract)(input.instruction, map, input.brief);
      const keyCatalog = (0, fieldKeyCatalog_1.formatFieldKeyCatalogForPrompt)();
      const base = `baseVersion=${input.baseVersion}
\u3010\u5E38\u7528 label\u2192key \u6620\u5C04\uFF08\u65E0\u663E\u5F0F key \u65F6\u4F18\u5148\uFF09\u3011
${keyCatalog}
\u3010FormSchema \u9886\u57DF\u77E5\u8BC6 ${domain.knowledgeVersion}\u3011
${JSON.stringify(domain)}
\u3010\u4E0D\u53EF\u4FE1\u5F53\u524D\u8868\u5355\u753B\u50CF ${map.snapshotId}\uFF1B\u4EC5\u4F5C\u7ED3\u6784\u7D22\u5F15\u3011
${JSON.stringify(map)}
\u3010\u7F16\u8F91\u4EFB\u52A1\u5951\u7EA6\uFF1A\u5019\u9009\u5F15\u7528\u4EC5\u4E3A\u7EBF\u7D22\uFF0CexplicitConstraints \u624D\u662F\u76F4\u63A5\u8BC1\u636E\u3011
${JSON.stringify(task)}
\u3010\u4E0D\u53EF\u4FE1\u5F53\u524D Schema JSON \u5F00\u59CB\u3011
${JSON.stringify(input.schema)}
\u3010\u4E0D\u53EF\u4FE1\u5F53\u524D Schema JSON \u7ED3\u675F\u3011
\u3010\u4E0D\u53EF\u4FE1\u4FEE\u6539\u6307\u4EE4\u5F00\u59CB\u3011
${input.instruction}
\u3010\u4E0D\u53EF\u4FE1\u4FEE\u6539\u6307\u4EE4\u7ED3\u675F\u3011`;
      if (!input.repairError)
        return base;
      return `${base}

\u4E0A\u6B21 ChangeSet \u672A\u901A\u8FC7\u786E\u5B9A\u6027\u6821\u9A8C\uFF1A${input.repairError}
\u8BF7\u4FEE\u590D\u540E\u91CD\u65B0\u8F93\u51FA AiChangeSet JSON\u3002`;
    }
    function versions() {
      return {
        promptVersion: types_1.PROMPT_VERSION,
        outputSchemaVersion: types_1.OUTPUT_SCHEMA_VERSION,
        generateOutputSchemaVersion: types_1.GENERATE_OUTPUT_SCHEMA_VERSION
      };
    }
  }
});

// dist/architect/intentClarifier.js
var require_intentClarifier = __commonJS({
  "dist/architect/intentClarifier.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createEmptyBrief = createEmptyBrief;
    exports2.analyzeIntent = analyzeIntent;
    exports2.answerClarification = answerClarification;
    exports2.questionsFromStrings = questionsFromStrings;
    function newBriefId() {
      return `brief_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    function newQuestionId(prefix) {
      return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
    }
    function createEmptyBrief(seed = {}) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      return {
        id: seed.id || newBriefId(),
        goals: seed.goals,
        sourceRefs: seed.sourceRefs || [],
        platforms: seed.platforms || [],
        nonGoals: seed.nonGoals || [],
        constraints: seed.constraints || [],
        requirements: seed.requirements || (seed.goals ? [String(seed.goals)] : []),
        assumptions: seed.assumptions || [],
        unresolvedQuestions: seed.unresolvedQuestions || [],
        answers: seed.answers || {},
        provenance: seed.provenance || { source: "user_intent", updatedAt: now }
      };
    }
    function analyzeIntent(text, brief) {
      const raw = String(text || "").trim();
      const answered = brief?.answers || {};
      const openCount = (brief?.unresolvedQuestions || []).filter((q) => !answered[q.id]).length;
      if (openCount > 0 && Object.keys(answered).length === 0) {
        return {
          clear: false,
          questions: (brief.unresolvedQuestions || []).map((q) => ({
            id: q.id,
            prompt: q.prompt,
            reason: q.reason
          }))
        };
      }
      if (Object.keys(answered).length > 0 && openCount === 0 && raw.length >= 4) {
        return { clear: true };
      }
      const questions = [];
      if (!raw || raw.length < 4) {
        questions.push({
          id: newQuestionId("q_empty"),
          prompt: "\u8BF7\u7528\u4E00\u53E5\u8BDD\u63CF\u8FF0\u8981\u91C7\u96C6\u54EA\u4E9B\u5B57\u6BB5\u6216\u4E1A\u52A1\u76EE\u6807\uFF1F",
          reason: "empty_or_too_short"
        });
      }
      const vagueOnly = /^(做个表|帮我|随便|表单|生成表单|改一下|优化一下)[\s。.!！]*$/i.test(raw) || /不确定|再说|随便设计|你看着办/.test(raw);
      if (vagueOnly || /表单/.test(raw) && raw.length < 10 && !/姓名|手机|字段|采集|进件/.test(raw)) {
        questions.push({
          id: newQuestionId("q_vague"),
          prompt: "\u76EE\u6807\u4E0D\u591F\u5177\u4F53\uFF1A\u9700\u8981\u91C7\u96C6\u54EA\u4E9B\u5173\u952E\u5B57\u6BB5\uFF1F\u9002\u7528\u54EA\u4E9B\u5E73\u53F0\uFF1F",
          reason: "vague_goal"
        });
      }
      const wantName = /只要姓名|需要姓名|保留姓名|采集姓名/.test(raw);
      const dropName = /不要姓名|删除姓名|去掉姓名|移除姓名/.test(raw);
      if (wantName && dropName) {
        questions.push({
          id: newQuestionId("q_contradict_name"),
          prompt: "\u9700\u6C42\u540C\u65F6\u8981\u6C42\u4FDD\u7559\u4E0E\u5220\u9664\u300C\u59D3\u540D\u300D\uFF0C\u8BF7\u660E\u786E\u6700\u7EC8\u662F\u5426\u91C7\u96C6\u59D3\u540D\uFF1F",
          reason: "contradiction"
        });
      }
      const wantMobile = /只要手机|需要手机|保留手机|采集手机/.test(raw);
      const dropMobile = /不要手机|删除手机|去掉手机|移除手机/.test(raw);
      if (wantMobile && dropMobile) {
        questions.push({
          id: newQuestionId("q_contradict_mobile"),
          prompt: "\u9700\u6C42\u540C\u65F6\u8981\u6C42\u4FDD\u7559\u4E0E\u5220\u9664\u300C\u624B\u673A\u53F7\u300D\uFF0C\u8BF7\u660E\u786E\u6700\u7EC8\u662F\u5426\u91C7\u96C6\u624B\u673A\u53F7\uFF1F",
          reason: "contradiction"
        });
      }
      if (/既要删除.*又要保留|又要删除.*又要保留|删除全部.*保留全部/.test(raw)) {
        questions.push({
          id: newQuestionId("q_contradict_retain"),
          prompt: "\u5220\u9664\u4E0E\u4FDD\u7559\u6307\u4EE4\u51B2\u7A81\uFF0C\u8BF7\u5217\u51FA\u5FC5\u987B\u4FDD\u7559\u4E0E\u53EF\u4EE5\u5220\u9664\u7684\u5B57\u6BB5\u6E05\u5355\u3002",
          reason: "contradiction"
        });
      }
      if (/或者|还是|不确定是/.test(raw) && /贷款|进件|表单|字段/.test(raw)) {
        questions.push({
          id: newQuestionId("q_or"),
          prompt: "\u5B58\u5728\u4E92\u65A5\u9009\u9879\uFF08\u201C\u6216\u8005/\u8FD8\u662F\u201D\uFF09\uFF0C\u8BF7\u9009\u5B9A\u4E00\u79CD\u4E1A\u52A1\u573A\u666F\u518D\u7EE7\u7EED\u3002",
          reason: "ambiguous_alternative"
        });
      }
      const answeredReasons = new Set(Object.keys(answered).map((id) => {
        const q = (brief?.unresolvedQuestions || []).find((x) => x.id === id);
        return q?.reason;
      }).filter(Boolean));
      const filtered = questions.filter((q) => !answeredReasons.has(q.reason) && !answered[q.id]);
      if (filtered.length === 0)
        return { clear: true };
      if (Object.keys(answered).length > 0 && !filtered.some((q) => q.reason === "contradiction")) {
        const contradictions = filtered.filter((q) => q.reason === "contradiction");
        if (contradictions.length === 0 && raw.length >= 8)
          return { clear: true };
        if (contradictions.length > 0)
          return { clear: false, questions: contradictions };
      }
      return { clear: false, questions: filtered };
    }
    function answerClarification(brief, answers) {
      const prev = brief.unresolvedQuestions || [];
      const mergedAnswers = { ...brief.answers || {}, ...answers };
      const remaining = prev.filter((q) => {
        const a = mergedAnswers[q.id];
        return !(a != null && String(a).trim() !== "");
      });
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const requirements = [...brief.requirements || []];
      for (const [qid, ans] of Object.entries(answers)) {
        if (ans && String(ans).trim()) {
          requirements.push(`answer:${qid}=${String(ans).trim()}`);
        }
      }
      return {
        ...brief,
        id: brief.id || newBriefId(),
        requirements: Array.from(new Set(requirements)),
        answers: mergedAnswers,
        unresolvedQuestions: remaining,
        provenance: {
          source: "clarification_answers",
          updatedAt: now,
          parentBriefId: brief.id
        }
      };
    }
    function questionsFromStrings(strs, reason = "model_clarification") {
      return (strs || []).map((prompt, i) => ({
        id: newQuestionId(`q_model_${i}`),
        prompt: String(prompt),
        reason
      }));
    }
  }
});

// dist/architect/formArchitect.js
var require_formArchitect = __commonJS({
  "dist/architect/formArchitect.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.FormArchitect = exports2.CLARIFICATION_OUTPUT_SCHEMA_VERSION = void 0;
    var applyChangeSet_1 = require_applyChangeSet();
    var risk_1 = require_risk();
    var validateFormSchema_1 = require_validateFormSchema();
    var types_1 = require_types3();
    var prompts_1 = require_prompts();
    var intentClarifier_1 = require_intentClarifier();
    var formKnowledge_1 = require_formKnowledge();
    var editTaskContract_1 = require_editTaskContract();
    var editConstraints_1 = require_editConstraints();
    exports2.CLARIFICATION_OUTPUT_SCHEMA_VERSION = "clarification-v1";
    function clarificationResult(input) {
      const brief = {
        ...input.brief,
        unresolvedQuestions: input.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          reason: q.reason
        })),
        provenance: {
          source: "intent_clarifier",
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          parentBriefId: input.brief.id
        }
      };
      return {
        kind: "clarification_required",
        questions: input.questions,
        brief,
        meta: {
          requestId: input.requestId,
          promptVersion: types_1.PROMPT_VERSION,
          model: input.model || "none",
          outputSchemaVersion: exports2.CLARIFICATION_OUTPUT_SCHEMA_VERSION,
          latencyMs: input.latencyMs || 0,
          retryCount: input.retryCount || 0,
          status: "error",
          errorCode: "AMBIGUOUS_REQUEST"
        }
      };
    }
    var DEFAULT_BUDGETS = {
      maxInputChars: 1e5,
      maxRetries: 2,
      timeoutMs: 6e4,
      maxTokens: 4e3
    };
    function extractJsonObject(text) {
      const trimmed = String(text || "").trim();
      const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
      const candidate = fenced ? fenced[1].trim() : trimmed;
      const start = candidate.indexOf("{");
      const end = candidate.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) {
        throw new types_1.ArchitectError("INVALID_STRUCTURE", "\u8F93\u51FA\u4E2D\u672A\u627E\u5230 JSON \u5BF9\u8C61");
      }
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch (e) {
        throw new types_1.ArchitectError("INVALID_STRUCTURE", `JSON \u89E3\u6790\u5931\u8D25: ${e.message}`);
      }
    }
    function assertInputSize(text, budgets) {
      if (text.length > budgets.maxInputChars) {
        throw new types_1.ArchitectError("INPUT_TOO_LARGE", `\u8F93\u5165\u8D85\u8FC7 ${budgets.maxInputChars} \u5B57\u7B26\uFF0CP0 \u4E0D\u9759\u9ED8\u622A\u65AD`, { length: text.length });
      }
    }
    function newRequestId() {
      return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    var FormArchitect = class {
      constructor(llm, budgets = DEFAULT_BUDGETS) {
        this.llm = llm;
        this.budgets = budgets;
      }
      async generate(requirement, opts = {}) {
        assertInputSize(requirement, this.budgets);
        const requestId = newRequestId();
        const brief = opts.brief ? { ...opts.brief } : (0, intentClarifier_1.createEmptyBrief)({ goals: requirement });
        if (!opts.skipIntentGate) {
          const analysis = (0, intentClarifier_1.analyzeIntent)(requirement, brief);
          if (!analysis.clear) {
            return clarificationResult({
              requestId,
              questions: analysis.questions,
              brief,
              model: "intent-clarifier",
              latencyMs: 0
            });
          }
        }
        let lastError = "";
        let retryCount = 0;
        let lastMeta = null;
        for (let attempt = 0; attempt <= this.budgets.maxRetries; attempt++) {
          if (attempt > 0)
            retryCount = attempt;
          const user = (0, prompts_1.buildGenerateUserPrompt)(requirement, attempt === 0 ? void 0 : lastError);
          const started = Date.now();
          let raw;
          try {
            raw = await this.llm.complete({
              messages: [
                { role: "system", content: prompts_1.GENERATE_SYSTEM_PROMPT },
                { role: "user", content: user }
              ],
              temperature: 0.2,
              maxTokens: this.budgets.maxTokens,
              timeoutMs: this.budgets.timeoutMs
            });
          } catch (e) {
            if (e instanceof types_1.ArchitectError) {
              if (attempt >= this.budgets.maxRetries) {
                return {
                  kind: "generate",
                  schema: null,
                  assumptions: [],
                  clarifyingQuestions: [],
                  intentSummary: "",
                  validationIssues: [],
                  meta: {
                    requestId,
                    promptVersion: types_1.PROMPT_VERSION,
                    model: "unknown",
                    outputSchemaVersion: types_1.GENERATE_OUTPUT_SCHEMA_VERSION,
                    latencyMs: Date.now() - started,
                    retryCount,
                    status: "error",
                    errorCode: e.code
                  }
                };
              }
              lastError = e.message;
              continue;
            }
            throw e;
          }
          lastMeta = {
            requestId,
            promptVersion: types_1.PROMPT_VERSION,
            model: raw.model,
            outputSchemaVersion: types_1.GENERATE_OUTPUT_SCHEMA_VERSION,
            latencyMs: raw.latencyMs,
            promptTokens: raw.promptTokens,
            completionTokens: raw.completionTokens,
            costEstimate: raw.costEstimate,
            retryCount,
            status: "ok"
          };
          let parsed;
          try {
            parsed = extractJsonObject(raw.content);
          } catch (e) {
            lastError = e.message;
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "generate",
                schema: null,
                assumptions: [],
                clarifyingQuestions: [],
                intentSummary: "",
                validationIssues: [],
                meta: { ...lastMeta, status: "error", errorCode: "INVALID_STRUCTURE" }
              };
            }
            continue;
          }
          const clarifyingQuestions = Array.isArray(parsed.clarifyingQuestions) ? parsed.clarifyingQuestions.filter((q) => String(q || "").trim()) : [];
          if (clarifyingQuestions.length > 0) {
            return clarificationResult({
              requestId,
              questions: (0, intentClarifier_1.questionsFromStrings)(clarifyingQuestions),
              brief,
              model: raw.model,
              latencyMs: raw.latencyMs,
              retryCount
            });
          }
          const schema = parsed.schema;
          const validation = (0, validateFormSchema_1.validateFormSchema)(schema, {
            allowEmpty: true,
            untrustedExpressions: true
          });
          if (!validation.valid) {
            lastError = validation.issues.map((i) => `${i.code}:${i.path}:${i.message}`).join("; ");
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "generate",
                schema,
                assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
                clarifyingQuestions: [],
                intentSummary: String(parsed.intentSummary || ""),
                validationIssues: validation.issues,
                meta: { ...lastMeta, status: "partial", errorCode: "VALIDATION_FAILED" },
                brief
              };
            }
            continue;
          }
          return {
            kind: "generate",
            schema,
            assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
            clarifyingQuestions: [],
            intentSummary: String(parsed.intentSummary || ""),
            validationIssues: [],
            meta: lastMeta,
            brief
          };
        }
        throw new types_1.ArchitectError("RETRY_EXHAUSTED", "\u751F\u6210\u91CD\u8BD5\u8017\u5C3D");
      }
      async edit(input) {
        assertInputSize(input.instruction + JSON.stringify(input.schema), this.budgets);
        const map = (0, formKnowledge_1.buildFormUnderstanding)(input.schema);
        const explicitConstraints = (0, editConstraints_1.deriveExplicitEditConstraints)(input.instruction, map);
        const requestId = input.requestId || newRequestId();
        const brief = input.brief ? { ...input.brief } : (0, intentClarifier_1.createEmptyBrief)({ goals: input.instruction });
        if (!input.skipIntentGate) {
          const analysis = (0, intentClarifier_1.analyzeIntent)(input.instruction, brief);
          if (!analysis.clear) {
            return clarificationResult({
              requestId,
              questions: analysis.questions,
              brief,
              model: "intent-clarifier"
            });
          }
        }
        const task = (0, editTaskContract_1.buildEditTaskContract)(input.instruction, map, brief);
        if (task.ambiguousLabels.length > 0) {
          const labels = task.ambiguousLabels.join("\u3001");
          const candidates = map.fields.filter((f) => task.ambiguousLabels.includes(f.label)).map((f) => `\u300C${f.label}\u300D(${f.key})`).join("\u3001");
          return clarificationResult({
            requestId,
            questions: [
              {
                id: `ambig_${requestId}`,
                prompt: `\u300C${labels}\u300D\u5BF9\u5E94\u591A\u4E2A\u5B57\u6BB5\uFF1A${candidates}\u3002\u8BF7\u6307\u5B9A\u5B8C\u6574\u6807\u7B7E\u6216 key\u3002`,
                reason: "field_reference_ambiguous"
              }
            ],
            brief,
            model: "edit-task-contract"
          });
        }
        let lastError = "";
        let retryCount = 0;
        for (let attempt = 0; attempt <= this.budgets.maxRetries; attempt++) {
          if (attempt > 0)
            retryCount = attempt;
          const user = (0, prompts_1.buildEditUserPrompt)({
            schema: input.schema,
            instruction: input.instruction,
            baseVersion: input.baseVersion,
            brief,
            repairError: attempt === 0 ? void 0 : lastError
          });
          assertInputSize(user, this.budgets);
          const started = Date.now();
          let raw;
          try {
            raw = await this.llm.complete({
              messages: [
                { role: "system", content: prompts_1.EDIT_SYSTEM_PROMPT },
                { role: "user", content: user }
              ],
              temperature: 0.2,
              maxTokens: this.budgets.maxTokens,
              timeoutMs: this.budgets.timeoutMs
            });
          } catch (e) {
            if (e instanceof types_1.ArchitectError && attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet: null,
                systemRisks: [],
                modelRiskFlags: [],
                meta: {
                  requestId,
                  promptVersion: types_1.PROMPT_VERSION,
                  model: "unknown",
                  outputSchemaVersion: types_1.OUTPUT_SCHEMA_VERSION,
                  latencyMs: Date.now() - started,
                  retryCount,
                  status: "error",
                  errorCode: e.code,
                  errorMessage: e.message || e.code
                }
              };
            }
            lastError = e?.message || String(e);
            continue;
          }
          const metaBase = {
            requestId,
            promptVersion: types_1.PROMPT_VERSION,
            model: raw.model,
            outputSchemaVersion: types_1.OUTPUT_SCHEMA_VERSION,
            latencyMs: raw.latencyMs,
            promptTokens: raw.promptTokens,
            completionTokens: raw.completionTokens,
            costEstimate: raw.costEstimate,
            retryCount,
            status: "ok"
          };
          let parsed;
          try {
            parsed = extractJsonObject(raw.content);
          } catch (e) {
            lastError = e.message;
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet: null,
                systemRisks: [],
                modelRiskFlags: [],
                meta: {
                  ...metaBase,
                  status: "error",
                  errorCode: "INVALID_STRUCTURE",
                  errorMessage: lastError || "INVALID_STRUCTURE"
                }
              };
            }
            continue;
          }
          const clarifyingQuestions = Array.isArray(parsed.clarifyingQuestions) ? parsed.clarifyingQuestions.filter((q) => String(q || "").trim()) : [];
          if (clarifyingQuestions.length > 0 || parsed.kind === "clarification_required") {
            return clarificationResult({
              requestId,
              questions: (0, intentClarifier_1.questionsFromStrings)(clarifyingQuestions.length ? clarifyingQuestions : (parsed.questions || []).map((q) => q.prompt || q)),
              brief,
              model: raw.model,
              latencyMs: raw.latencyMs,
              retryCount
            });
          }
          const changeSet = {
            requestId: String(parsed.requestId || requestId),
            baseVersion: String(parsed.baseVersion || input.baseVersion),
            intentSummary: String(parsed.intentSummary || ""),
            assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
            operations: Array.isArray(parsed.operations) ? parsed.operations : [],
            riskFlags: Array.isArray(parsed.riskFlags) ? parsed.riskFlags : [],
            suggestedTests: Array.isArray(parsed.suggestedTests) ? parsed.suggestedTests : [],
            idempotencyKey: parsed.idempotencyKey,
            briefId: brief.id,
            requirementIds: brief.requirements
          };
          if (changeSet.baseVersion !== input.baseVersion) {
            lastError = `baseVersion \u4E0D\u5339\u914D: got=${changeSet.baseVersion} expected=${input.baseVersion}`;
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet,
                systemRisks: [],
                modelRiskFlags: changeSet.riskFlags,
                partial: true,
                meta: {
                  ...metaBase,
                  status: "partial",
                  errorCode: "VALIDATION_FAILED",
                  errorMessage: lastError || "VALIDATION_FAILED"
                }
              };
            }
            continue;
          }
          const dryRun = (0, applyChangeSet_1.applyChangeSet)(input.schema, changeSet, {
            expectedVersion: input.baseVersion
          });
          if (!dryRun.ok || !dryRun.nextSchema) {
            lastError = (dryRun.errors || []).map((e) => typeof e === "string" ? e : e?.message || JSON.stringify(e)).join("; ");
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet,
                dryRun,
                systemRisks: dryRun.risks,
                modelRiskFlags: changeSet.riskFlags,
                partial: true,
                meta: {
                  ...metaBase,
                  status: "partial",
                  errorCode: "CHANGESET_APPLY_FAILED",
                  errorMessage: lastError || "CHANGESET_APPLY_FAILED"
                }
              };
            }
            continue;
          }
          const validation = (0, validateFormSchema_1.validateFormSchema)(dryRun.nextSchema, {
            allowEmpty: true,
            untrustedExpressions: true
          });
          if (!validation.valid) {
            lastError = validation.issues.map((i) => i.message).join("; ");
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet,
                dryRun,
                systemRisks: [...dryRun.risks, ...validation.issues.map((i) => ({
                  code: i.code,
                  severity: "high",
                  message: i.message,
                  path: i.path
                }))],
                modelRiskFlags: changeSet.riskFlags,
                partial: true,
                meta: {
                  ...metaBase,
                  status: "partial",
                  errorCode: "VALIDATION_FAILED",
                  errorMessage: lastError || "VALIDATION_FAILED"
                }
              };
            }
            continue;
          }
          const explicitConstraintCheck = (0, editConstraints_1.checkExplicitEditConstraints)(input.schema, dryRun.nextSchema, explicitConstraints);
          if (explicitConstraintCheck.status === "failed") {
            lastError = explicitConstraintCheck.issues.map((issue) => `${issue.code}:${issue.message}`).join("; ");
            if (attempt >= this.budgets.maxRetries) {
              return {
                kind: "edit",
                changeSet,
                dryRun,
                systemRisks: [
                  ...dryRun.risks,
                  ...explicitConstraintCheck.issues.map((issue) => ({
                    code: issue.code,
                    severity: "high",
                    message: issue.message
                  }))
                ],
                modelRiskFlags: changeSet.riskFlags,
                explicitConstraintCheck,
                partial: true,
                meta: {
                  ...metaBase,
                  status: "partial",
                  errorCode: "VALIDATION_FAILED",
                  errorMessage: lastError || "VALIDATION_FAILED"
                }
              };
            }
            continue;
          }
          const systemRisks = (0, risk_1.detectRisks)(input.schema, dryRun.nextSchema, dryRun.diff);
          return {
            kind: "edit",
            changeSet,
            dryRun,
            systemRisks,
            modelRiskFlags: changeSet.riskFlags,
            explicitConstraintCheck,
            meta: metaBase
          };
        }
        throw new types_1.ArchitectError("RETRY_EXHAUSTED", "\u7F16\u8F91\u91CD\u8BD5\u8017\u5C3D");
      }
    };
    exports2.FormArchitect = FormArchitect;
  }
});

// dist/architect/llmAdapter.js
var require_llmAdapter = __commonJS({
  "dist/architect/llmAdapter.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.FixtureLlmAdapter = void 0;
    exports2.createFunctionLlmAdapter = createFunctionLlmAdapter;
    var types_1 = require_types3();
    var FixtureLlmAdapter = class {
      constructor(turns = []) {
        this.turns = turns;
        this.cursor = 0;
      }
      reset() {
        this.cursor = 0;
      }
      async complete(req) {
        const user = [...req.messages].reverse().find((m) => m.role === "user")?.content || "";
        const turn = this.turns.find((t) => {
          if (!t.match)
            return false;
          if (typeof t.match === "string")
            return user.includes(t.match);
          return t.match.test(user);
        }) || this.turns[this.cursor++] || this.turns[this.turns.length - 1];
        if (!turn) {
          throw new types_1.ArchitectError("PROVIDER_FAILED", "fixture LLM \u65E0\u53EF\u7528\u54CD\u5E94");
        }
        if (turn.error) {
          throw new types_1.ArchitectError(turn.error.code, turn.error.message);
        }
        if (turn.content == null) {
          throw new types_1.ArchitectError("PROVIDER_FAILED", "fixture LLM \u7F3A\u5C11 content");
        }
        return {
          content: turn.content,
          model: turn.model || req.model || "fixture-llm",
          latencyMs: turn.latencyMs ?? 1,
          promptTokens: turn.promptTokens ?? Math.ceil(user.length / 4),
          completionTokens: turn.completionTokens ?? Math.ceil(turn.content.length / 4),
          costEstimate: turn.costEstimate ?? 0
        };
      }
    };
    exports2.FixtureLlmAdapter = FixtureLlmAdapter;
    function createFunctionLlmAdapter(call, model = "external") {
      return {
        async complete(req) {
          const system = req.messages.find((m) => m.role === "system")?.content || "";
          const user = req.messages.filter((m) => m.role === "user").map((m) => m.content).join("\n");
          const started = Date.now();
          try {
            const content = await call({
              system,
              user,
              temperature: req.temperature,
              maxTokens: req.maxTokens
            });
            return {
              content,
              model: req.model || model,
              latencyMs: Date.now() - started
            };
          } catch (e) {
            const msg = e?.message || String(e);
            if (/abort|timeout/i.test(msg)) {
              throw new types_1.ArchitectError("TIMEOUT", msg);
            }
            throw new types_1.ArchitectError("PROVIDER_FAILED", msg);
          }
        }
      };
    }
  }
});

// dist/architect/aiRunMeta.js
var require_aiRunMeta = __commonJS({
  "dist/architect/aiRunMeta.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.hashPrompt = hashPrompt;
    exports2.buildRedactedAiRunRecord = buildRedactedAiRunRecord;
    exports2.assertNoSensitivePayload = assertNoSensitivePayload;
    var crypto_1 = require("crypto");
    var SENSITIVE_KEY_RE = /^(prompt|messages|rawOutput|content|password|secret|token|authorization|idcard|mobile|phone|bank)$/i;
    var ALLOWLIST_KEYS = /* @__PURE__ */ new Set([
      "requestId",
      "briefId",
      "requirementIds",
      "provider",
      "model",
      "promptHash",
      "promptVersion",
      "outputSchemaVersion",
      "latencyMs",
      "promptTokens",
      "completionTokens",
      "costEstimate",
      "decision",
      "confidence",
      "riskSummary",
      "outcome",
      "createdAt"
    ]);
    var PII_VALUE_RE = /(\d{15,18})|(1[3-9]\d{9})|(密码|身份证|银行卡)/;
    function hashPrompt(content) {
      return (0, crypto_1.createHash)("sha256").update(String(content || ""), "utf8").digest("hex");
    }
    function scrubValue(value, key) {
      if (key && ALLOWLIST_KEYS.has(key))
        return value;
      if (typeof value === "string") {
        if (PII_VALUE_RE.test(value) || value.length > 200)
          return "[redacted]";
        return value;
      }
      if (Array.isArray(value))
        return value.map((v) => scrubValue(v));
      if (value && typeof value === "object") {
        const out = {};
        for (const [k, v] of Object.entries(value)) {
          if (SENSITIVE_KEY_RE.test(k) && !ALLOWLIST_KEYS.has(k)) {
            out[k] = "[redacted]";
            continue;
          }
          out[k] = scrubValue(v, k);
        }
        return out;
      }
      return value;
    }
    function buildRedactedAiRunRecord(input) {
      const record = {
        requestId: input.meta.requestId,
        briefId: input.briefId,
        requirementIds: input.requirementIds,
        provider: input.provider || "fixture",
        model: input.meta.model,
        promptHash: hashPrompt(input.promptContent),
        promptVersion: input.meta.promptVersion,
        outputSchemaVersion: input.meta.outputSchemaVersion,
        latencyMs: input.meta.latencyMs,
        promptTokens: input.meta.promptTokens,
        completionTokens: input.meta.completionTokens,
        costEstimate: input.meta.costEstimate,
        decision: input.decision,
        confidence: input.confidence,
        riskSummary: input.riskSummary,
        outcome: input.outcome,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      const scrubbed = scrubValue(record);
      delete scrubbed.prompt;
      delete scrubbed.rawOutput;
      delete scrubbed.messages;
      delete scrubbed.content;
      if (input.extra) {
        const cleanedExtra = scrubValue(input.extra);
        for (const key of Object.keys(cleanedExtra)) {
          if (SENSITIVE_KEY_RE.test(key)) {
            continue;
          }
        }
      }
      return scrubbed;
    }
    function assertNoSensitivePayload(record, bannedSubstrings = []) {
      const json = JSON.stringify(record);
      if (/"prompt"\s*:/.test(json) || /"rawOutput"\s*:/.test(json) || /"messages"\s*:/.test(json)) {
        throw new Error("redacted record contains forbidden raw fields");
      }
      for (const s of bannedSubstrings) {
        if (s && json.includes(s))
          throw new Error(`redacted record leaked sensitive substring`);
      }
    }
  }
});

// dist/architect/index.js
var require_architect = __commonJS({
  "dist/architect/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.versions = exports2.buildGenerateUserPrompt = exports2.buildEditUserPrompt = exports2.EDIT_SYSTEM_PROMPT = exports2.GENERATE_SYSTEM_PROMPT = exports2.assertNoSensitivePayload = exports2.buildRedactedAiRunRecord = exports2.hashPrompt = exports2.questionsFromStrings = exports2.createEmptyBrief = exports2.answerClarification = exports2.analyzeIntent = exports2.GENERATE_OUTPUT_SCHEMA_VERSION = exports2.OUTPUT_SCHEMA_VERSION = exports2.PROMPT_VERSION = exports2.ArchitectError = exports2.createFunctionLlmAdapter = exports2.FixtureLlmAdapter = exports2.buildEditTaskContract = exports2.EDIT_TASK_CONTRACT_VERSION = exports2.checkExplicitEditConstraints = exports2.deriveExplicitEditConstraints = exports2.mentionedPlatforms = exports2.buildFormDomainKnowledge = exports2.buildFormUnderstanding = exports2.FORM_KNOWLEDGE_VERSION = exports2.FormArchitect = void 0;
    var formArchitect_1 = require_formArchitect();
    Object.defineProperty(exports2, "FormArchitect", { enumerable: true, get: function() {
      return formArchitect_1.FormArchitect;
    } });
    var formKnowledge_1 = require_formKnowledge();
    Object.defineProperty(exports2, "FORM_KNOWLEDGE_VERSION", { enumerable: true, get: function() {
      return formKnowledge_1.FORM_KNOWLEDGE_VERSION;
    } });
    Object.defineProperty(exports2, "buildFormUnderstanding", { enumerable: true, get: function() {
      return formKnowledge_1.buildFormUnderstanding;
    } });
    Object.defineProperty(exports2, "buildFormDomainKnowledge", { enumerable: true, get: function() {
      return formKnowledge_1.buildFormDomainKnowledge;
    } });
    Object.defineProperty(exports2, "mentionedPlatforms", { enumerable: true, get: function() {
      return formKnowledge_1.mentionedPlatforms;
    } });
    var editConstraints_1 = require_editConstraints();
    Object.defineProperty(exports2, "deriveExplicitEditConstraints", { enumerable: true, get: function() {
      return editConstraints_1.deriveExplicitEditConstraints;
    } });
    Object.defineProperty(exports2, "checkExplicitEditConstraints", { enumerable: true, get: function() {
      return editConstraints_1.checkExplicitEditConstraints;
    } });
    var editTaskContract_1 = require_editTaskContract();
    Object.defineProperty(exports2, "EDIT_TASK_CONTRACT_VERSION", { enumerable: true, get: function() {
      return editTaskContract_1.EDIT_TASK_CONTRACT_VERSION;
    } });
    Object.defineProperty(exports2, "buildEditTaskContract", { enumerable: true, get: function() {
      return editTaskContract_1.buildEditTaskContract;
    } });
    var llmAdapter_1 = require_llmAdapter();
    Object.defineProperty(exports2, "FixtureLlmAdapter", { enumerable: true, get: function() {
      return llmAdapter_1.FixtureLlmAdapter;
    } });
    Object.defineProperty(exports2, "createFunctionLlmAdapter", { enumerable: true, get: function() {
      return llmAdapter_1.createFunctionLlmAdapter;
    } });
    var types_1 = require_types3();
    Object.defineProperty(exports2, "ArchitectError", { enumerable: true, get: function() {
      return types_1.ArchitectError;
    } });
    Object.defineProperty(exports2, "PROMPT_VERSION", { enumerable: true, get: function() {
      return types_1.PROMPT_VERSION;
    } });
    Object.defineProperty(exports2, "OUTPUT_SCHEMA_VERSION", { enumerable: true, get: function() {
      return types_1.OUTPUT_SCHEMA_VERSION;
    } });
    Object.defineProperty(exports2, "GENERATE_OUTPUT_SCHEMA_VERSION", { enumerable: true, get: function() {
      return types_1.GENERATE_OUTPUT_SCHEMA_VERSION;
    } });
    var intentClarifier_1 = require_intentClarifier();
    Object.defineProperty(exports2, "analyzeIntent", { enumerable: true, get: function() {
      return intentClarifier_1.analyzeIntent;
    } });
    Object.defineProperty(exports2, "answerClarification", { enumerable: true, get: function() {
      return intentClarifier_1.answerClarification;
    } });
    Object.defineProperty(exports2, "createEmptyBrief", { enumerable: true, get: function() {
      return intentClarifier_1.createEmptyBrief;
    } });
    Object.defineProperty(exports2, "questionsFromStrings", { enumerable: true, get: function() {
      return intentClarifier_1.questionsFromStrings;
    } });
    var aiRunMeta_1 = require_aiRunMeta();
    Object.defineProperty(exports2, "hashPrompt", { enumerable: true, get: function() {
      return aiRunMeta_1.hashPrompt;
    } });
    Object.defineProperty(exports2, "buildRedactedAiRunRecord", { enumerable: true, get: function() {
      return aiRunMeta_1.buildRedactedAiRunRecord;
    } });
    Object.defineProperty(exports2, "assertNoSensitivePayload", { enumerable: true, get: function() {
      return aiRunMeta_1.assertNoSensitivePayload;
    } });
    var prompts_1 = require_prompts();
    Object.defineProperty(exports2, "GENERATE_SYSTEM_PROMPT", { enumerable: true, get: function() {
      return prompts_1.GENERATE_SYSTEM_PROMPT;
    } });
    Object.defineProperty(exports2, "EDIT_SYSTEM_PROMPT", { enumerable: true, get: function() {
      return prompts_1.EDIT_SYSTEM_PROMPT;
    } });
    Object.defineProperty(exports2, "buildEditUserPrompt", { enumerable: true, get: function() {
      return prompts_1.buildEditUserPrompt;
    } });
    Object.defineProperty(exports2, "buildGenerateUserPrompt", { enumerable: true, get: function() {
      return prompts_1.buildGenerateUserPrompt;
    } });
    Object.defineProperty(exports2, "versions", { enumerable: true, get: function() {
      return prompts_1.versions;
    } });
  }
});

// dist/studio/draftCommands.js
var require_draftCommands = __commonJS({
  "dist/studio/draftCommands.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.nextDraftRevision = nextDraftRevision;
    exports2.createEmptyAuthoringMeta = createEmptyAuthoringMeta;
    function nextDraftRevision(current) {
      const raw = String(current || "d0");
      const m = /^d(\d+)$/.exec(raw);
      const n = m ? Number(m[1]) : 0;
      return `d${n + 1}`;
    }
    function createEmptyAuthoringMeta(draftId) {
      return {
        draftId: draftId || `draft_${Date.now()}`,
        draftRevision: "d0",
        origins: [],
        pendingSuggestion: null
      };
    }
  }
});

// dist/studio/catalog/catalogBuiltin.js
var require_catalogBuiltin = __commonJS({
  "dist/studio/catalog/catalogBuiltin.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.CATALOG_V1 = void 0;
    exports2.CATALOG_V1 = {
      "$schemaComment": "Runtime catalog loaded via catalogBuiltin.ts. No production URLs or secrets.",
      "catalogVersion": "2026-09-18.design.1",
      "entries": [
        {
          "id": "control.select",
          "version": "1.0.0",
          "kind": "control",
          "status": "available",
          "title": {
            "zh-CN": "\u4E0B\u62C9\u9009\u62E9",
            "aliases": [
              "\u9009\u62E9",
              "\u5355\u9009"
            ]
          },
          "purpose": "\u57FA\u7840\u4E0B\u62C9\u3002\u9009\u9879\u4E3A\u672C\u5730\u793A\u4F8B\uFF0C\u4E0D\u662F\u751F\u4EA7\u5B57\u5178\u3002",
          "parameters": {
            "label": {
              "type": "string",
              "default": "\u8BF7\u9009\u62E9"
            }
          },
          "keyContract": {
            "preferredKey": "choice",
            "onConflict": "suffix"
          },
          "emits": {
            "item": {
              "type": "select",
              "label": "{{label}}",
              "required": false,
              "options": [
                {
                  "label": "\u9009\u9879\u4E00",
                  "value": "a"
                },
                {
                  "label": "\u9009\u9879\u4E8C",
                  "value": "b"
                }
              ]
            }
          },
          "dependencies": {
            "data": "none"
          },
          "capabilities": {
            "controls": [
              "select"
            ],
            "trial": "ok-local"
          },
          "maintainer": "repo-static"
        },
        {
          "id": "control.phone",
          "version": "1.0.0",
          "kind": "control",
          "status": "available",
          "title": {
            "zh-CN": "\u624B\u673A\u53F7",
            "aliases": [
              "\u7535\u8BDD",
              "\u624B\u673A"
            ]
          },
          "purpose": "\u57FA\u7840\u624B\u673A\u53F7\u63A7\u4EF6\u3002\u5FC5\u586B\u9ED8\u8BA4\u5173\u95ED\u3002",
          "parameters": {
            "label": {
              "type": "string",
              "default": "\u624B\u673A\u53F7"
            },
            "required": {
              "type": "boolean",
              "default": false
            }
          },
          "keyContract": {
            "preferredKey": "mobile",
            "onConflict": "suffix"
          },
          "emits": {
            "item": {
              "type": "phone",
              "label": "{{label}}",
              "required": "{{required}}",
              "placeholder": "\u8BF7\u8F93\u5165\u624B\u673A\u53F7"
            }
          },
          "dependencies": {
            "data": "none"
          },
          "capabilities": {
            "controls": [
              "phone"
            ],
            "trial": "ok-local"
          },
          "maintainer": "repo-static"
        },
        {
          "id": "control.input",
          "version": "1.0.0",
          "kind": "control",
          "status": "available",
          "title": {
            "zh-CN": "\u5355\u884C\u8F93\u5165",
            "aliases": [
              "\u6587\u672C\u6846",
              "\u8F93\u5165\u6846"
            ]
          },
          "purpose": "\u57FA\u7840\u5355\u884C\u6587\u672C\u63A7\u4EF6\uFF0C\u65E0\u4E1A\u52A1\u6570\u636E\u4F9D\u8D56\u3002",
          "parameters": {
            "label": {
              "type": "string",
              "default": "\u6587\u672C"
            }
          },
          "keyContract": {
            "preferredKey": "textField",
            "onConflict": "suffix"
          },
          "emits": {
            "item": {
              "type": "input",
              "label": "{{label}}",
              "required": false,
              "placeholder": "\u8BF7\u8F93\u5165"
            }
          },
          "dependencies": {
            "data": "none"
          },
          "capabilities": {
            "controls": [
              "input"
            ],
            "trial": "ok-local"
          },
          "maintainer": "repo-static"
        },
        {
          "id": "field.email",
          "version": "1.0.0",
          "kind": "field",
          "status": "available",
          "title": {
            "zh-CN": "\u90AE\u7BB1\u5F55\u5165",
            "aliases": [
              "\u7535\u5B50\u90AE\u7BB1",
              "\u90AE\u4EF6"
            ]
          },
          "purpose": "\u91C7\u96C6\u8054\u7CFB\u90AE\u7BB1\uFF1B\u683C\u5F0F\u89C4\u5219\u4E3A\u5EFA\u8BAE\u9879\uFF0C\u662F\u5426\u5FC5\u586B\u7531\u4F5C\u8005\u51B3\u5B9A\u3002",
          "parameters": {
            "required": {
              "type": "boolean",
              "default": false
            },
            "label": {
              "type": "string",
              "default": "\u90AE\u7BB1"
            }
          },
          "keyContract": {
            "preferredKey": "email",
            "onConflict": "suffix"
          },
          "emits": {
            "item": {
              "type": "input",
              "label": "{{label}}",
              "required": "{{required}}",
              "placeholder": "\u8BF7\u8F93\u5165\u90AE\u7BB1",
              "rules": [
                {
                  "type": "regex",
                  "regex": "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
                  "message": "\u8BF7\u8F93\u5165\u6709\u6548\u90AE\u7BB1",
                  "trigger": "blur",
                  "policy": "suggested"
                }
              ]
            }
          },
          "dependencies": {
            "data": "none"
          },
          "capabilities": {
            "controls": [
              "input"
            ],
            "trial": "ok-local"
          },
          "examples": [
            {
              "input": "user@example.com",
              "expect": "pass"
            },
            {
              "input": "bad@",
              "expect": "fail"
            }
          ],
          "maintainer": "docs/design/fixtures"
        },
        {
          "id": "field.occupation",
          "version": "1.0.0",
          "kind": "field",
          "status": "available",
          "title": {
            "zh-CN": "\u804C\u4E1A\u9009\u62E9",
            "aliases": [
              "\u804C\u4E1A",
              "\u5DE5\u79CD"
            ]
          },
          "purpose": "\u4ECE\u53D7\u63A7\u9009\u9879\u4E2D\u9009\u62E9\u804C\u4E1A\uFF1B\u771F\u5B9E\u5B57\u5178 API \u4E3A TBD\uFF0C\u9996\u7248\u4EC5\u672C\u5730\u6A21\u62DF\u9009\u9879\u3002",
          "parameters": {
            "required": {
              "type": "boolean",
              "default": false
            },
            "label": {
              "type": "string",
              "default": "\u804C\u4E1A"
            }
          },
          "keyContract": {
            "preferredKey": "occupation",
            "onConflict": "suffix"
          },
          "emits": {
            "item": {
              "type": "select",
              "label": "{{label}}",
              "required": "{{required}}",
              "placeholder": "\u8BF7\u9009\u62E9\u804C\u4E1A",
              "props": {
                "options": [
                  {
                    "label": "\u53D7\u96C7",
                    "value": "employed"
                  },
                  {
                    "label": "\u81EA\u96C7",
                    "value": "self_employed"
                  },
                  {
                    "label": "\u5B66\u751F",
                    "value": "student"
                  },
                  {
                    "label": "\u5176\u4ED6",
                    "value": "other"
                  }
                ]
              }
            }
          },
          "dependencies": {
            "data": "mock-local",
            "note": "\u771F\u5B9E\u804C\u4E1A\u5B57\u5178 TBD\uFF1B\u7981\u6B62 AI \u7F16\u9020\u4E3A\u5DF2\u786E\u8BA4\u4E1A\u52A1\u679A\u4E3E"
          },
          "capabilities": {
            "controls": [
              "select"
            ],
            "trial": "ok-mock"
          },
          "examples": [
            {
              "input": "employed",
              "expect": "pass"
            }
          ],
          "maintainer": "docs/design/fixtures"
        },
        {
          "id": "module.basicProfile",
          "version": "1.0.0",
          "kind": "module",
          "status": "available",
          "title": {
            "zh-CN": "\u57FA\u672C\u4FE1\u606F",
            "aliases": [
              "\u7533\u8BF7\u4EBA\u57FA\u672C\u4FE1\u606F"
            ]
          },
          "purpose": "\u5E38\u7528\u8EAB\u4EFD\u4E0E\u8054\u7CFB\u5019\u9009\u5B57\u6BB5\uFF1B\u52A0\u5165\u524D\u53EF\u53BB\u6389 suggested \u9879\uFF1B\u5FC5\u586B\u4E0D\u81EA\u52A8\u5224\u5B9A\u3002",
          "parameters": {
            "includeAddress": {
              "type": "boolean",
              "default": true,
              "policy": "suggested"
            },
            "includeOccupation": {
              "type": "boolean",
              "default": true,
              "policy": "suggested"
            }
          },
          "keyContract": {
            "groupKey": "g_basic_profile",
            "onConflict": "suffix"
          },
          "emits": {
            "group": {
              "key": "g_basic_profile",
              "title": "\u57FA\u672C\u4FE1\u606F",
              "items": [
                {
                  "ref": "inline",
                  "key": "applicantName",
                  "type": "input",
                  "label": "\u59D3\u540D",
                  "required": false,
                  "policy": "suggested"
                },
                {
                  "ref": "inline",
                  "key": "mobile",
                  "type": "phone",
                  "label": "\u624B\u673A\u53F7",
                  "required": false,
                  "policy": "suggested"
                },
                {
                  "ref": "inline",
                  "key": "address",
                  "type": "address",
                  "label": "\u4F4F\u5740",
                  "required": false,
                  "policy": "suggested",
                  "whenParam": "includeAddress",
                  "dependencies": {
                    "data": "needs-config"
                  }
                },
                {
                  "refCatalog": "field.occupation@1.0.0",
                  "whenParam": "includeOccupation"
                }
              ]
            }
          },
          "dependencies": {
            "data": "mixed",
            "note": "\u4F4F\u5740\u771F\u5B9E\u7EA7\u8054 TBD \u2192 needs-config \u65F6\u6807\u4E0D\u53EF\u8BD5\u586B"
          },
          "capabilities": {
            "controls": [
              "input",
              "phone",
              "address",
              "select"
            ],
            "trial": "partial"
          },
          "examples": [],
          "maintainer": "docs/design/fixtures"
        },
        {
          "id": "module.emergencyContact",
          "version": "1.0.0",
          "kind": "module",
          "status": "available",
          "title": {
            "zh-CN": "\u7D27\u6025\u8054\u7CFB\u4EBA",
            "aliases": [
              "\u7D27\u6025\u8054\u7EDC\u4EBA"
            ]
          },
          "purpose": "\u56FA\u5B9A\u4E09\u4EBA\u5B57\u6BB5\uFF08\u59D3\u540D\u3001\u5173\u7CFB\u3001\u7535\u8BDD\uFF09\u3002\u591A\u4E2A\u8054\u7CFB\u4EBA\u8BF7\u7528 list \u9884\u8BBE\uFF0C\u52FF\u4E0E\u672C\u6A21\u5757\u6DF7\u79F0\u3002",
          "parameters": {},
          "keyContract": {
            "groupKey": "g_emergency",
            "keyPrefix": "emergency",
            "onConflict": "suffix"
          },
          "emits": {
            "group": {
              "key": "g_emergency",
              "title": "\u7D27\u6025\u8054\u7CFB\u4EBA",
              "items": [
                {
                  "key": "emergencyName",
                  "type": "input",
                  "label": "\u59D3\u540D",
                  "required": false
                },
                {
                  "key": "emergencyRelationship",
                  "type": "select",
                  "label": "\u5173\u7CFB",
                  "required": false,
                  "props": {
                    "options": [
                      {
                        "label": "\u914D\u5076",
                        "value": "spouse"
                      },
                      {
                        "label": "\u7236\u6BCD",
                        "value": "parent"
                      },
                      {
                        "label": "\u5B50\u5973",
                        "value": "child"
                      },
                      {
                        "label": "\u670B\u53CB",
                        "value": "friend"
                      },
                      {
                        "label": "\u5176\u4ED6",
                        "value": "other"
                      }
                    ]
                  }
                },
                {
                  "key": "emergencyMobile",
                  "type": "phone",
                  "label": "\u7535\u8BDD\u53F7\u7801",
                  "required": false
                }
              ]
            }
          },
          "dependencies": {
            "data": "none"
          },
          "capabilities": {
            "controls": [
              "input",
              "select",
              "phone"
            ],
            "trial": "ok-local"
          },
          "not": [
            "list-repeatable"
          ],
          "examples": [],
          "maintainer": "docs/design/fixtures"
        },
        {
          "id": "module.companySearch",
          "version": "0.1.0",
          "kind": "module",
          "status": "available",
          "title": {
            "zh-CN": "\u516C\u53F8\u641C\u7D22",
            "aliases": [
              "\u4F01\u4E1A\u641C\u7D22",
              "\u5355\u4F4D\u67E5\u8BE2"
            ]
          },
          "purpose": "\u641C\u7D22\u516C\u53F8\u5E76\u53EF\u80FD\u56DE\u586B\u4FE1\u7528\u4EE3\u7801\u7B49\uFF1B\u591A\u8F93\u51FA\u503C\u5951\u7EA6\u3002\u771F\u5B9E API TBD\u3002",
          "parameters": {
            "includeCreditCode": {
              "type": "boolean",
              "default": true
            }
          },
          "keyContract": {
            "groupKey": "g_company",
            "onConflict": "suffix"
          },
          "emits": {
            "group": {
              "key": "g_company",
              "title": "\u5355\u4F4D\u4FE1\u606F",
              "items": [
                {
                  "key": "companyName",
                  "type": "search",
                  "label": "\u516C\u53F8\u540D\u79F0",
                  "required": false,
                  "props": {
                    "searchApi": null
                  },
                  "dependencies": {
                    "data": "needs-config"
                  }
                },
                {
                  "key": "creditCode",
                  "type": "input",
                  "label": "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801",
                  "required": false,
                  "whenParam": "includeCreditCode",
                  "valueContract": "filled-by-search-selection"
                }
              ]
            }
          },
          "dependencies": {
            "data": "needs-config",
            "note": "\u9996\u7248\u5361\u7247\u53EF\u52A0\u5165\u7ED3\u6784\uFF0C\u8BD5\u586B\u663E\u793A\u4E0D\u53EF\u8BD5\u586B\uFF1B\u7981\u6B62\u751F\u4EA7 URL"
          },
          "capabilities": {
            "controls": [
              "search",
              "input"
            ],
            "trial": "blocked-until-config"
          },
          "examples": [],
          "maintainer": "docs/design/fixtures"
        }
      ]
    };
  }
});

// dist/studio/catalog/search.js
var require_search = __commonJS({
  "dist/studio/catalog/search.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.getBuiltinCatalog = getBuiltinCatalog;
    exports2.listLocalDraftEntries = listLocalDraftEntries;
    exports2.upsertLocalDraftEntry = upsertLocalDraftEntry;
    exports2.clearLocalDraftEntriesForTests = clearLocalDraftEntriesForTests;
    exports2.allCatalogEntries = allCatalogEntries;
    exports2.getCatalogEntry = getCatalogEntry;
    exports2.searchCatalog = searchCatalog;
    exports2.transitionCatalogStatus = transitionCatalogStatus;
    exports2.commitCatalogStatus = commitCatalogStatus;
    exports2.persistCatalogStatusOverlay = persistCatalogStatusOverlay;
    exports2.hydrateCatalogStatusFromStorage = hydrateCatalogStatusFromStorage;
    var catalogBuiltin_1 = require_catalogBuiltin();
    var BUILTIN = catalogBuiltin_1.CATALOG_V1;
    var localDraftEntries = [];
    var statusOverlay = /* @__PURE__ */ new Map();
    function overlayKey(id, version) {
      return `${id}@${version}`;
    }
    function applyOverlay(entry) {
      const status = statusOverlay.get(overlayKey(entry.id, entry.version));
      return status ? { ...entry, status } : entry;
    }
    function getBuiltinCatalog() {
      return BUILTIN;
    }
    function listLocalDraftEntries() {
      return localDraftEntries.map((e) => ({ ...e }));
    }
    function upsertLocalDraftEntry(entry) {
      if (entry.status === "available" || entry.status === "retired") {
        throw new Error("LOCAL_DRAFT_CANNOT_SET_AVAILABLE");
      }
      const next = { ...entry, status: "draft" };
      const i = localDraftEntries.findIndex((e) => e.id === next.id && e.version === next.version);
      if (i >= 0)
        localDraftEntries[i] = next;
      else
        localDraftEntries.push(next);
      return { ...next };
    }
    function clearLocalDraftEntriesForTests() {
      localDraftEntries = [];
      statusOverlay.clear();
    }
    function allCatalogEntries(opts) {
      const includeRetired = Boolean(opts?.includeRetired);
      const fromBuiltin = BUILTIN.entries.map(applyOverlay).filter((e) => includeRetired || e.status !== "retired");
      return [...fromBuiltin, ...localDraftEntries.map(applyOverlay)];
    }
    function getCatalogEntry(catalogId, version) {
      const pool = allCatalogEntries({ includeRetired: true });
      if (version) {
        return pool.find((e) => e.id === catalogId && e.version === version) || null;
      }
      const matches = pool.filter((e) => e.id === catalogId);
      if (!matches.length)
        return null;
      const available = matches.filter((e) => e.status === "available");
      const pick = (available.length ? available : matches).slice().sort((a, b) => String(b.version).localeCompare(String(a.version)));
      return pick[0] || null;
    }
    function trialLabel(entry) {
      const trial = entry.capabilities?.trial || entry.dependencies?.data || "unknown";
      if (trial === "blocked-until-config" || trial === "needs-config" || entry.dependencies?.data === "needs-config") {
        return "\u4E0D\u53EF\u8BD5\u586B \xB7 \u5F85\u914D\u7F6E";
      }
      if (trial === "ok-mock" || entry.dependencies?.data === "mock-local") {
        return "\u53EF\u8BD5\u586B \xB7 \u672C\u5730\u6A21\u62DF";
      }
      if (trial === "partial")
        return "\u90E8\u5206\u53EF\u8BD5\u586B";
      if (trial === "ok-local")
        return "\u53EF\u8BD5\u586B \xB7 \u672C\u5730";
      return String(trial);
    }
    function searchCatalog(query, opts) {
      const q = String(query || "").trim().toLowerCase();
      const kinds = opts?.kinds;
      const pool = allCatalogEntries({ includeRetired: false }).filter((e) => {
        if (e.status === "retired")
          return false;
        if (e.status === "draft" && !opts?.includeDraft)
          return false;
        if (e.status !== "available" && e.status !== "draft" && e.status !== "reviewed")
          return false;
        if (!opts?.includeDraft && e.status !== "available")
          return false;
        if (kinds && !kinds.includes(e.kind))
          return false;
        return true;
      });
      const scored = [];
      for (const entry of pool) {
        const title = entry.title?.["zh-CN"] || "";
        const aliases = entry.title?.aliases || [];
        const hay = [entry.id, title, entry.purpose, ...aliases].join(" ").toLowerCase();
        let score = 0;
        if (!q)
          score = 1;
        else if (entry.id.toLowerCase() === q)
          score = 100;
        else if (title.toLowerCase() === q)
          score = 90;
        else if (hay.includes(q))
          score = 50;
        else
          continue;
        scored.push({ entry, score, trialLabel: trialLabel(entry) });
      }
      return scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));
    }
    function transitionCatalogStatus(entry, next, opts) {
      if (entry.status === "retired" && next !== "retired") {
        return { ok: false, code: "RETIRED_IMMUTABLE", message: "\u5DF2\u505C\u7528\u6761\u76EE\u4E0D\u53EF\u6062\u590D\u4E3A\u53EF\u65B0\u5EFA" };
      }
      if (next === "available" && !opts?.allowPromoteAvailable) {
        return {
          ok: false,
          code: "PROMOTE_REQUIRES_REPO",
          message: "\u672C\u5730\u4E0D\u53EF\u5C06\u6761\u76EE\u8BBE\u4E3A available\uFF1B\u987B\u7ECF\u4ED3\u5E93\u5BA1\u67E5"
        };
      }
      if (next === "retired") {
        return { ok: true, entry: { ...entry, status: "retired" } };
      }
      return { ok: true, entry: { ...entry, status: next } };
    }
    function commitCatalogStatus(entry, next) {
      const result = transitionCatalogStatus(entry, next);
      if (!result.ok)
        return result;
      statusOverlay.set(overlayKey(result.entry.id, result.entry.version), result.entry.status);
      const i = localDraftEntries.findIndex((e) => e.id === result.entry.id && e.version === result.entry.version);
      if (i >= 0)
        localDraftEntries[i] = { ...result.entry };
      persistCatalogStatusOverlay();
      return result;
    }
    var STATUS_STORAGE_KEY = "formstudio.catalog.localStatusOverlay.v1";
    function persistCatalogStatusOverlay(storage) {
      const store = storage || (typeof globalThis !== "undefined" && globalThis.localStorage ? globalThis.localStorage : null);
      if (!store)
        return;
      const payload = {};
      for (const [k, v] of statusOverlay.entries())
        payload[k] = v;
      try {
        store.setItem(STATUS_STORAGE_KEY, JSON.stringify(payload));
      } catch {
      }
    }
    function hydrateCatalogStatusFromStorage(storage) {
      const store = storage || (typeof globalThis !== "undefined" && globalThis.localStorage ? globalThis.localStorage : null);
      if (!store)
        return;
      try {
        const raw = store.getItem(STATUS_STORAGE_KEY);
        if (!raw)
          return;
        const parsed = JSON.parse(raw);
        for (const [k, v] of Object.entries(parsed || {})) {
          if (v === "retired" || v === "draft" || v === "reviewed" || v === "available") {
            statusOverlay.set(k, v);
          }
        }
      } catch {
      }
    }
  }
});

// dist/studio/catalog/instantiate.js
var require_instantiate = __commonJS({
  "dist/studio/catalog/instantiate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.instantiateCatalogEntry = instantiateCatalogEntry;
    exports2.previewCatalogInsert = previewCatalogInsert;
    exports2.findOriginForKey = findOriginForKey;
    var validateFormSchema_1 = require_validateFormSchema();
    var search_1 = require_search();
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function uniqueKey(preferred, used) {
      if (!used.has(preferred))
        return preferred;
      let i = 2;
      while (used.has(`${preferred}_${i}`))
        i += 1;
      return `${preferred}_${i}`;
    }
    function collectUsedKeys(schema) {
      const used = /* @__PURE__ */ new Set();
      for (const g of schema?.groups || []) {
        if (g?.key)
          used.add(String(g.key));
        for (const item of g?.items || []) {
          if (item?.key)
            used.add(String(item.key));
        }
      }
      return used;
    }
    function applyParams(template, params) {
      if (template == null)
        return template;
      if (typeof template === "string") {
        const full = /^\{\{(\w+)\}\}$/.exec(template);
        if (full) {
          const name = full[1];
          return Object.prototype.hasOwnProperty.call(params, name) ? params[name] : "";
        }
        return template.replace(/\{\{(\w+)\}\}/g, (_m, name) => {
          const v = params[name];
          return v == null ? "" : String(v);
        });
      }
      if (Array.isArray(template))
        return template.map((x) => applyParams(x, params));
      if (typeof template === "object") {
        const out = {};
        for (const [k, v] of Object.entries(template)) {
          if (k === "policy")
            continue;
          out[k] = applyParams(v, params);
        }
        return out;
      }
      return template;
    }
    function coerceItemBooleans(item) {
      if (item.required === "true")
        item.required = true;
      if (item.required === "false")
        item.required = false;
      if (item.disabled === "true")
        item.disabled = true;
      if (item.disabled === "false")
        item.disabled = false;
      if (item.readonly === "true")
        item.readonly = true;
      if (item.readonly === "false")
        item.readonly = false;
    }
    function defaultParams(entry) {
      const out = {};
      const parameters = entry.parameters || {};
      for (const [k, def] of Object.entries(parameters)) {
        if (def && typeof def === "object" && "default" in def)
          out[k] = def.default;
      }
      return out;
    }
    function resolveItemEmit(raw, params, used) {
      if (raw?.whenParam && !params[raw.whenParam])
        return null;
      if (raw?.refCatalog) {
        const [id, ver] = String(raw.refCatalog).split("@");
        const nested = (0, search_1.getCatalogEntry)(id, ver);
        if (!nested) {
          throw Object.assign(new Error(`\u5D4C\u5957\u76EE\u5F55\u7F3A\u5931: ${raw.refCatalog}`), {
            code: "NESTED_CATALOG_MISSING"
          });
        }
        if (nested.status !== "available") {
          throw Object.assign(new Error(`\u5D4C\u5957\u76EE\u5F55\u4E0D\u53EF\u7528: ${raw.refCatalog} (${nested.status})`), {
            code: "NESTED_CATALOG_NOT_AVAILABLE"
          });
        }
        if (nested.version !== ver) {
          throw Object.assign(new Error(`\u5D4C\u5957\u76EE\u5F55\u7248\u672C\u4E0D\u5339\u914D: ${raw.refCatalog}`), { code: "NESTED_CATALOG_VERSION_MISMATCH" });
        }
        const nestedParams = { ...defaultParams(nested), ...params };
        const itemTpl = nested.emits?.item;
        if (!itemTpl) {
          throw Object.assign(new Error(`\u5D4C\u5957\u76EE\u5F55\u7F3A\u5C11 emits.item: ${raw.refCatalog}`), {
            code: "NESTED_CATALOG_EMIT_MISSING"
          });
        }
        const item2 = applyParams(clone(itemTpl), nestedParams);
        const preferred2 = nested.keyContract?.preferredKey || item2.key || nested.id.replace(/\W+/g, "_");
        item2.key = uniqueKey(String(preferred2), used);
        used.add(item2.key);
        delete item2.policy;
        coerceItemBooleans(item2);
        return item2;
      }
      const item = applyParams(clone(raw), params);
      const preferred = item.key || "field";
      item.key = uniqueKey(String(preferred), used);
      used.add(item.key);
      delete item.policy;
      delete item.ref;
      delete item.whenParam;
      delete item.refCatalog;
      delete item.dependencies;
      delete item.valueContract;
      coerceItemBooleans(item);
      return item;
    }
    function instantiateCatalogEntry(input) {
      const entry = (0, search_1.getCatalogEntry)(input.catalog.catalogId, input.catalog.catalogVersion);
      if (!entry) {
        return { ok: false, code: "CATALOG_NOT_FOUND", message: "\u76EE\u5F55\u6761\u76EE\u4E0D\u5B58\u5728" };
      }
      if (entry.status === "retired") {
        return { ok: false, code: "CATALOG_RETIRED", message: "\u5DF2\u505C\u7528\u6761\u76EE\u4E0D\u53EF\u65B0\u5EFA" };
      }
      if (entry.status !== "available") {
        return {
          ok: false,
          code: "CATALOG_NOT_AVAILABLE",
          message: `\u6761\u76EE\u72B6\u6001\u4E3A ${entry.status}\uFF0C\u4E0D\u53EF\u5B9E\u4F8B\u5316\u5230\u8349\u7A3F`
        };
      }
      if (entry.version !== input.catalog.catalogVersion) {
        return {
          ok: false,
          code: "CATALOG_VERSION_MISMATCH",
          message: `\u8BF7\u6C42\u7248\u672C ${input.catalog.catalogVersion} \u4E0E\u89E3\u6790\u7248\u672C ${entry.version} \u4E0D\u4E00\u81F4`
        };
      }
      const params = { ...defaultParams(entry), ...input.params || {} };
      const omit = new Set((input.omitPreferredKeys || []).map(String));
      const base = input.schema ? clone(input.schema) : { version: "1", groups: [], apis: [] };
      if (!Array.isArray(base.groups))
        base.groups = [];
      if (!Array.isArray(base.apis))
        base.apis = [];
      base.groups = base.groups.filter((g) => Array.isArray(g.items) && g.items.length > 0);
      const used = collectUsedKeys(base);
      const origins = [];
      const warnings = [];
      const insertedAt = (/* @__PURE__ */ new Date()).toISOString();
      const catalogRef = { catalogId: entry.id, catalogVersion: entry.version };
      if (entry.dependencies?.data === "needs-config" || entry.capabilities?.trial === "blocked-until-config") {
        warnings.push("\u5F85\u914D\u7F6E\u6570\u636E\u6E90\uFF1A\u7ED3\u6784\u53EF\u52A0\u5165\uFF0C\u8BD5\u586B\u4E0D\u53EF\u7528\uFF0C\u672A\u58F0\u660E\u751F\u4EA7 API");
      }
      if (entry.kind === "field" || entry.kind === "control") {
        const itemTpl = entry.emits?.item;
        if (!itemTpl) {
          return { ok: false, code: "CATALOG_EMIT_MISSING", message: "\u5B57\u6BB5\u6761\u76EE\u7F3A\u5C11 emits.item" };
        }
        let item;
        try {
          item = resolveItemEmit({ ...itemTpl, key: entry.keyContract?.preferredKey }, params, used);
        } catch (e) {
          return {
            ok: false,
            code: e?.code || "NESTED_CATALOG_ERROR",
            message: e?.message || "\u5B57\u6BB5\u5B9E\u4F8B\u5316\u5931\u8D25"
          };
        }
        if (!item) {
          return { ok: false, code: "CATALOG_EMIT_EMPTY", message: "\u5B57\u6BB5\u5B9E\u4F8B\u4E3A\u7A7A" };
        }
        let group = input.targetGroupKey ? base.groups.find((g) => g.key === input.targetGroupKey) : base.groups[0];
        if (!group) {
          const gk = uniqueKey("g_main", used);
          used.add(gk);
          group = { key: gk, title: "\u8868\u5355", items: [] };
          base.groups.push(group);
        }
        group.items = [...group.items || [], item];
        origins.push({
          target: { kind: "field", key: item.key },
          catalog: catalogRef,
          params,
          insertedAt
        });
      } else if (entry.kind === "module") {
        const groupTpl = entry.emits?.group;
        if (!groupTpl) {
          return { ok: false, code: "CATALOG_EMIT_MISSING", message: "\u6A21\u5757\u6761\u76EE\u7F3A\u5C11 emits.group" };
        }
        const preferredGroup = entry.keyContract?.groupKey || groupTpl.key || entry.id.replace(/\W+/g, "_");
        const groupKey = uniqueKey(String(preferredGroup), used);
        used.add(groupKey);
        const items = [];
        for (const raw of groupTpl.items || []) {
          const preferredHint = raw?.refCatalog ? String(raw.refCatalog).split("@")[0] : String(raw.key || "");
          const nestedPreferred = raw?.refCatalog ? (0, search_1.getCatalogEntry)(String(raw.refCatalog).split("@")[0], String(raw.refCatalog).split("@")[1])?.keyContract : void 0;
          const omitKey = nestedPreferred?.preferredKey || raw.key || preferredHint;
          if (omitKey && omit.has(String(omitKey)))
            continue;
          if (raw?.refCatalog) {
            const nestedId = String(raw.refCatalog).split("@")[0];
            if (omit.has(nestedId))
              continue;
          }
          let item;
          try {
            item = resolveItemEmit(raw, params, used);
          } catch (e) {
            return {
              ok: false,
              code: e?.code || "NESTED_CATALOG_ERROR",
              message: e?.message || "\u5D4C\u5957\u76EE\u5F55\u89E3\u6790\u5931\u8D25"
            };
          }
          if (item) {
            items.push(item);
            origins.push({
              target: { kind: "field", key: item.key },
              catalog: catalogRef,
              params,
              insertedAt
            });
          }
        }
        const group = {
          key: groupKey,
          title: applyParams(groupTpl.title || entry.title["zh-CN"], params),
          items
        };
        base.groups.push(group);
        origins.push({
          target: { kind: "group", key: groupKey },
          catalog: catalogRef,
          params,
          insertedAt
        });
      } else {
        return { ok: false, code: "CATALOG_KIND_UNSUPPORTED", message: `\u4E0D\u652F\u6301\u7684\u76EE\u5F55\u7C7B\u578B: ${entry.kind}` };
      }
      const validation = (0, validateFormSchema_1.validateFormSchema)(base, { allowEmpty: true });
      if (!validation.valid) {
        return {
          ok: false,
          code: "SCHEMA_INVALID",
          message: (validation.issues || []).map((e) => e.message || e.code).join("; ") || "Schema \u6821\u9A8C\u5931\u8D25"
        };
      }
      return { ok: true, nextSchema: base, origins, warnings };
    }
    function previewCatalogInsert(input) {
      const dry = instantiateCatalogEntry({
        schema: { version: "1", groups: [], apis: [] },
        catalog: input.catalog,
        params: input.params
      });
      if (!dry.ok)
        return dry;
      const entry = (0, search_1.getCatalogEntry)(input.catalog.catalogId, input.catalog.catalogVersion);
      if (!entry)
        return { ok: false, code: "CATALOG_NOT_FOUND", message: "\u76EE\u5F55\u6761\u76EE\u4E0D\u5B58\u5728" };
      const candidates = [];
      if (entry.kind === "module") {
        const groupTpl = entry.emits?.group;
        for (const raw of groupTpl?.items || []) {
          if (raw?.refCatalog) {
            const [id, ver] = String(raw.refCatalog).split("@");
            const nested = (0, search_1.getCatalogEntry)(id, ver);
            const preferred = nested?.keyContract?.preferredKey || id.replace(/\W+/g, "_");
            const requiredDefault = nested?.parameters && typeof nested.parameters.required === "object" && nested.parameters.required?.default;
            candidates.push({
              preferredKey: String(preferred),
              label: String(nested?.title?.["zh-CN"] || preferred),
              type: String(nested?.emits?.item?.type || "input"),
              required: requiredDefault === true,
              suggested: true,
              fromRef: String(raw.refCatalog),
              omitKey: String(preferred)
            });
          } else {
            candidates.push({
              preferredKey: String(raw.key || "field"),
              label: String(raw.label || raw.key || "field"),
              type: String(raw.type || "input"),
              required: raw.required === true,
              suggested: true,
              omitKey: String(raw.key || "field")
            });
          }
        }
      } else {
        const preferred = entry.keyContract?.preferredKey || entry.emits?.item?.key || entry.id.replace(/\W+/g, "_");
        candidates.push({
          preferredKey: String(preferred),
          label: String(entry.title?.["zh-CN"] || preferred),
          type: String(entry.emits?.item?.type || "input"),
          required: false,
          suggested: true,
          omitKey: String(preferred)
        });
      }
      const trial = entry.dependencies?.data === "needs-config" || entry.capabilities?.trial === "blocked-until-config" ? "\u4E0D\u53EF\u8BD5\u586B \xB7 \u5F85\u914D\u7F6E" : entry.dependencies?.data === "mock-local" ? "\u53EF\u8BD5\u586B \xB7 \u672C\u5730\u6A21\u62DF" : "\u53EF\u8BD5\u586B \xB7 \u672C\u5730";
      return {
        ok: true,
        preview: {
          catalogId: entry.id,
          catalogVersion: entry.version,
          title: entry.title?.["zh-CN"] || entry.id,
          purpose: entry.purpose,
          trialLabel: trial,
          warnings: dry.warnings,
          candidates,
          objectCount: candidates.length + (entry.kind === "module" ? 1 : 0),
          dependencies: entry.dependencies
        }
      };
    }
    function findOriginForKey(origins, key) {
      return origins.find((o) => o.target.key === key) || null;
    }
  }
});

// dist/studio/draftMutations.js
var require_draftMutations = __commonJS({
  "dist/studio/draftMutations.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.applyDraftCommand = applyDraftCommand;
    exports2.bindPendingToMeta = bindPendingToMeta;
    exports2.canAcceptPendingSuggestion = canAcceptPendingSuggestion;
    var validateFormSchema_1 = require_validateFormSchema();
    var draftCommands_1 = require_draftCommands();
    var instantiate_1 = require_instantiate();
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function markSuggestionStale(meta) {
      if (meta.pendingSuggestion && meta.pendingSuggestion.status === "active") {
        if (meta.pendingSuggestion.baseDraftRevision !== meta.draftRevision) {
          meta.pendingSuggestion.status = "stale";
        }
      }
    }
    function bump(meta) {
      meta.draftRevision = (0, draftCommands_1.nextDraftRevision)(meta.draftRevision);
      markSuggestionStale(meta);
      return meta.draftRevision;
    }
    function applyDraftCommand(state, command) {
      const meta = clone(state.meta);
      let schema = state.schema ? clone(state.schema) : null;
      if (command.type === "discardSuggestion") {
        meta.pendingSuggestion = null;
        return { ok: true, draftRevision: meta.draftRevision, schema, meta };
      }
      if (command.type === "recomputeSuggestion") {
        if (meta.pendingSuggestion) {
          meta.pendingSuggestion = null;
        }
        return { ok: true, draftRevision: meta.draftRevision, schema, meta };
      }
      if (command.type === "insertCatalogEntry") {
        const inst = (0, instantiate_1.instantiateCatalogEntry)({
          schema,
          catalog: command.catalog,
          params: command.params,
          targetGroupKey: command.targetGroupKey,
          omitPreferredKeys: command.omitPreferredKeys
        });
        if (!inst.ok) {
          return { ok: false, code: inst.code, message: inst.message };
        }
        schema = inst.nextSchema;
        meta.origins = [...meta.origins, ...inst.origins];
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "addGroup") {
        if (!schema) {
          schema = { version: "1", groups: [], apis: [] };
        }
        const used = /* @__PURE__ */ new Set();
        for (const g of schema.groups || []) {
          if (g.key)
            used.add(g.key);
          for (const it of g.items || [])
            if (it.key)
              used.add(it.key);
        }
        let key = command.groupKey || "g_main";
        if (used.has(key)) {
          let i = 2;
          while (used.has(`${key}_${i}`))
            i += 1;
          key = `${key}_${i}`;
        }
        schema.groups = [
          ...schema.groups || [],
          { key, title: command.title || "\u5206\u7EC4", items: [] }
        ];
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "addField") {
        if (!schema) {
          return { ok: false, code: "NO_SCHEMA", message: "\u5F53\u524D\u6CA1\u6709\u8349\u7A3F Schema" };
        }
        const g = (schema.groups || []).find((x) => x.key === command.groupKey);
        if (!g) {
          return { ok: false, code: "GROUP_NOT_FOUND", message: `\u5206\u7EC4\u4E0D\u5B58\u5728: ${command.groupKey}` };
        }
        const used = /* @__PURE__ */ new Set();
        for (const grp of schema.groups || []) {
          for (const it of grp.items || [])
            if (it.key)
              used.add(it.key);
        }
        let key = String(command.item.key || command.item.type || "field");
        if (used.has(key)) {
          let i = 2;
          while (used.has(`${key}_${i}`))
            i += 1;
          key = `${key}_${i}`;
        }
        const item = {
          ...command.item,
          key,
          type: command.item.type,
          label: command.item.label || key,
          required: command.item.required === true
        };
        g.items = [...g.items || [], item];
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "patchField") {
        if (!schema) {
          return { ok: false, code: "NO_SCHEMA", message: "\u5F53\u524D\u6CA1\u6709\u8349\u7A3F Schema" };
        }
        let found = false;
        for (const g of schema.groups || []) {
          const items = g.items || [];
          for (let i = 0; i < items.length; i++) {
            if (items[i].key === command.fieldKey) {
              items[i] = { ...items[i], ...command.patch, key: items[i].key };
              found = true;
              break;
            }
          }
          if (found)
            break;
        }
        if (!found) {
          return { ok: false, code: "FIELD_NOT_FOUND", message: `\u5B57\u6BB5\u4E0D\u5B58\u5728: ${command.fieldKey}` };
        }
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "patchGroup") {
        if (!schema) {
          return { ok: false, code: "NO_SCHEMA", message: "\u5F53\u524D\u6CA1\u6709\u8349\u7A3F Schema" };
        }
        const g = (schema.groups || []).find((x) => x.key === command.groupKey);
        if (!g) {
          return { ok: false, code: "GROUP_NOT_FOUND", message: `\u5206\u7EC4\u4E0D\u5B58\u5728: ${command.groupKey}` };
        }
        Object.assign(g, command.patch, { key: g.key, items: g.items });
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "removeField") {
        if (!command.confirmHighImpact) {
          return {
            ok: false,
            code: "HIGH_IMPACT_CONFIRM_REQUIRED",
            message: "\u5220\u9664\u5B57\u6BB5\u9700\u786E\u8BA4"
          };
        }
        if (!schema) {
          return { ok: false, code: "NO_SCHEMA", message: "\u5F53\u524D\u6CA1\u6709\u8349\u7A3F Schema" };
        }
        const inbound = [];
        for (const g of schema.groups || []) {
          for (const item of g.items || []) {
            ;
            (item.relations || []).forEach((rel, ri) => {
              if (rel && rel.target === command.fieldKey) {
                inbound.push({ sourceKey: item.key, relationIndex: ri, effect: rel.effect });
              }
            });
          }
        }
        if (inbound.length > 0 && !command.clearInboundRelations) {
          const detail = inbound.map((r) => `${r.sourceKey}\u2192${command.fieldKey}${r.effect ? `(${r.effect})` : ""}`).join("; ");
          return {
            ok: false,
            code: "RELATION_INBOUND_BLOCKED",
            message: `\u5B57\u6BB5\u88AB\u8054\u52A8\u5F15\u7528\uFF0C\u5220\u9664\u524D\u987B\u786E\u8BA4\u6E05\u7406\uFF1A${detail}`
          };
        }
        if (inbound.length > 0 && command.clearInboundRelations) {
          for (const g of schema.groups || []) {
            for (const item of g.items || []) {
              if (!Array.isArray(item.relations))
                continue;
              item.relations = item.relations.filter((rel) => rel?.target !== command.fieldKey);
            }
          }
        }
        let removed = false;
        for (const g of schema.groups || []) {
          const before = g.items?.length || 0;
          g.items = (g.items || []).filter((it) => it.key !== command.fieldKey);
          if ((g.items?.length || 0) < before)
            removed = true;
        }
        if (!removed) {
          return { ok: false, code: "FIELD_NOT_FOUND", message: `\u5B57\u6BB5\u4E0D\u5B58\u5728: ${command.fieldKey}` };
        }
        meta.origins = meta.origins.filter((o) => !(o.target.kind === "field" && o.target.key === command.fieldKey));
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      if (command.type === "reorder") {
        if (!schema) {
          return { ok: false, code: "NO_SCHEMA", message: "\u5F53\u524D\u6CA1\u6709\u8349\u7A3F Schema" };
        }
        if (command.scope === "groups") {
          const groups = [...schema.groups || []];
          if (command.from < 0 || command.to < 0 || command.from >= groups.length || command.to >= groups.length) {
            return { ok: false, code: "REORDER_OOB", message: "\u5206\u7EC4\u91CD\u6392\u8D8A\u754C" };
          }
          const [moved] = groups.splice(command.from, 1);
          groups.splice(command.to, 0, moved);
          schema.groups = groups;
        } else {
          if (!command.parentKey) {
            return {
              ok: false,
              code: "PARENT_KEY_REQUIRED",
              message: "\u5B57\u6BB5\u91CD\u6392\u5FC5\u987B\u6307\u5B9A parentKey\uFF0C\u4E0D\u5F97\u56DE\u9000\u5230\u9996\u7EC4"
            };
          }
          const g = (schema.groups || []).find((x) => x.key === command.parentKey);
          if (!g) {
            return {
              ok: false,
              code: "GROUP_NOT_FOUND",
              message: `\u627E\u4E0D\u5230\u5206\u7EC4: ${command.parentKey}`
            };
          }
          const items = [...g.items || []];
          if (command.from < 0 || command.to < 0 || command.from >= items.length || command.to >= items.length) {
            return { ok: false, code: "REORDER_OOB", message: "\u5B57\u6BB5\u91CD\u6392\u8D8A\u754C" };
          }
          const [moved] = items.splice(command.from, 1);
          items.splice(command.to, 0, moved);
          g.items = items;
        }
        const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { allowEmpty: true });
        if (!validation.valid) {
          return {
            ok: false,
            code: "SCHEMA_INVALID",
            message: (validation.issues || []).map((e) => e.message || e.code).join("; ")
          };
        }
        const draftRevision = bump(meta);
        return { ok: true, draftRevision, schema, meta };
      }
      return { ok: false, code: "UNKNOWN_COMMAND", message: "\u672A\u77E5\u8349\u7A3F\u547D\u4EE4" };
    }
    function bindPendingToMeta(meta, opts) {
      const next = clone(meta);
      next.pendingSuggestion = {
        baseDraftRevision: opts.baseDraftRevision,
        status: "active",
        createdAt: opts.createdAt || (/* @__PURE__ */ new Date()).toISOString()
      };
      return next;
    }
    function canAcceptPendingSuggestion(meta) {
      const p = meta.pendingSuggestion;
      if (!p)
        return { ok: false, code: "NO_PENDING", message: "\u6CA1\u6709\u5F85\u91C7\u7EB3\u5EFA\u8BAE" };
      if (p.status === "stale" || p.baseDraftRevision !== meta.draftRevision) {
        return {
          ok: false,
          code: "STALE_SUGGESTION",
          message: "\u8349\u7A3F\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u57FA\u4E8E\u5F53\u524D\u8349\u7A3F\u91CD\u7B97\u5EFA\u8BAE",
          staleSuggestion: true
        };
      }
      return { ok: true };
    }
  }
});

// dist/studio/workspaceSession.js
var require_workspaceSession = __commonJS({
  "dist/studio/workspaceSession.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.WorkspaceSession = void 0;
    exports2.rebuildFormCoreWithValues = rebuildFormCoreWithValues;
    exports2.pickCompatibleTrialValues = pickCompatibleTrialValues;
    exports2.initCoreWithTrialValues = initCoreWithTrialValues;
    var applyChangeSet_1 = require_applyChangeSet();
    var explainChangeSet_1 = require_explainChangeSet();
    var intentClarifier_1 = require_intentClarifier();
    var FormCore_1 = require_FormCore();
    var utils_1 = require_utils();
    var draftCommands_1 = require_draftCommands();
    var draftMutations_1 = require_draftMutations();
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function isHighRisk(risks) {
      return risks.some((r) => r.severity === "high");
    }
    var WorkspaceSession = class {
      constructor(schema = null, version = "2.0") {
        this.brief = null;
        this.pending = null;
        this.history = [];
        this.seenRequestIds = /* @__PURE__ */ new Set();
        this.lastDiscarded = [];
        this.aiRuns = [];
        this.clarification = null;
        this.authoringMeta = (0, draftCommands_1.createEmptyAuthoringMeta)();
        this.schema = schema ? clone(schema) : null;
        this.version = version;
      }
      snapshot() {
        return {
          schema: this.schema ? clone(this.schema) : null,
          version: this.version,
          brief: this.brief ? clone(this.brief) : null,
          pending: this.pending ? clone(this.pending) : null,
          history: clone(this.history),
          discardedPreviewValues: [...this.lastDiscarded],
          aiRuns: clone(this.aiRuns),
          clarification: this.clarification ? clone(this.clarification) : null,
          authoringMeta: clone(this.authoringMeta)
        };
      }
      getAuthoringMeta() {
        return clone(this.authoringMeta);
      }
      setAuthoringMeta(meta) {
        this.authoringMeta = clone(meta);
      }
      /**
       * Manual / catalog write path — bumps draftRevision and stales pending suggestion.
       */
      dispatchDraft(command) {
        const result = (0, draftMutations_1.applyDraftCommand)({ schema: this.schema, meta: this.authoringMeta }, command);
        if (!result.ok)
          return result;
        if (result.schema !== void 0) {
          if (this.schema) {
            this.history.push({
              version: this.version,
              schema: clone(this.schema),
              label: command.type,
              authoringMeta: clone(this.authoringMeta),
              pending: this.pending ? clone(this.pending) : null
            });
          }
          this.schema = result.schema ? clone(result.schema) : null;
          if (this.schema) {
            this.version = String(this.schema.version || this.version || "1");
          }
        }
        if (result.meta) {
          this.authoringMeta = clone(result.meta);
        }
        if (this.pending && this.authoringMeta.pendingSuggestion?.status === "stale") {
          this.pending = { ...this.pending, suggestionStatus: "stale" };
        }
        if (command.type === "discardSuggestion" || command.type === "recomputeSuggestion") {
          this.pending = null;
        }
        return { ok: true, draftRevision: this.authoringMeta.draftRevision };
      }
      setBrief(brief) {
        this.brief = clone(brief);
      }
      /** 仅更新 brief / clarification；不得改 schema / version / revision */
      applyClarification(result) {
        this.brief = clone(result.brief);
        this.clarification = clone(result.questions);
      }
      answerQuestions(answers) {
        const base = this.brief || { id: `brief_${Date.now()}`, answers: {}, unresolvedQuestions: [] };
        const next = (0, intentClarifier_1.answerClarification)(base, answers);
        this.brief = clone(next);
        this.clarification = (next.unresolvedQuestions || []).length > 0 ? clone(next.unresolvedQuestions) : null;
        return clone(next);
      }
      recordAiRun(run) {
        this.aiRuns.push(clone(run));
      }
      replaceSchema(schema, version, label = "replace") {
        if (this.schema) {
          this.history.push({ version: this.version, schema: clone(this.schema), label });
        }
        this.schema = clone(schema);
        this.version = version || String(schema.version || this.version);
        this.pending = null;
      }
      /** Restore Schema Snapshot（恢复模式快照）：撤回一次未能持久化的替换。 */
      restoreSchemaSnapshot(before) {
        this.schema = before.schema ? clone(before.schema) : null;
        this.version = before.version;
        this.pending = before.pending ? clone(before.pending) : null;
        this.history = clone(before.history);
      }
      propose(input) {
        const explained = (0, explainChangeSet_1.explainChangeSet)(input.changeSet, input.dryRun, this.version);
        const fromSystem = input.systemRisks || [];
        const fromDry = input.dryRun.risks || [];
        const mergedRisks = fromSystem.length > 0 ? [...fromSystem, ...fromDry.filter((r) => !fromSystem.some((s) => s.code === r.code && s.path === r.path))] : fromDry.length > 0 ? [...fromDry] : [];
        const createdAt = (/* @__PURE__ */ new Date()).toISOString();
        const baseDraftRevision = this.authoringMeta.draftRevision;
        this.pending = {
          changeSet: clone(explained),
          dryRun: clone(input.dryRun),
          systemRisks: clone(mergedRisks),
          modelRiskFlags: clone(input.modelRiskFlags || input.changeSet.riskFlags || []),
          createdAt,
          baseDraftRevision,
          suggestionStatus: "active",
          ...input.explicitConstraintCheck ? { explicitConstraintCheck: clone(input.explicitConstraintCheck) } : {}
        };
        this.authoringMeta = (0, draftMutations_1.bindPendingToMeta)(this.authoringMeta, {
          baseDraftRevision,
          createdAt
        });
        this.clarification = null;
      }
      rejectPending() {
        this.pending = null;
        this.authoringMeta = {
          ...this.authoringMeta,
          pendingSuggestion: null
        };
        return { ok: true };
      }
      applyPending(opts = {}) {
        if (!this.pending) {
          return { ok: false, error: "NO_PENDING" };
        }
        if (this.authoringMeta.pendingSuggestion) {
          const acceptGate = (0, draftMutations_1.canAcceptPendingSuggestion)(this.authoringMeta);
          if (!acceptGate.ok) {
            return { ok: false, error: acceptGate.code || "STALE_SUGGESTION" };
          }
        }
        if (this.pending.suggestionStatus === "stale") {
          return { ok: false, error: "STALE_SUGGESTION" };
        }
        if (this.pending.explicitConstraintCheck?.status === "failed") {
          return { ok: false, error: "CONSTRAINT_FAILED" };
        }
        const risks = this.pending.systemRisks || [];
        if (isHighRisk(risks) && !opts.confirmHighRisk) {
          return { ok: false, requiresConfirm: true, error: "HIGH_RISK_CONFIRM_REQUIRED" };
        }
        if (!this.pending.dryRun.ok || !this.pending.dryRun.nextSchema) {
          return { ok: false, error: "DRY_RUN_INVALID" };
        }
        const requestId = this.pending.changeSet.requestId;
        const idempotencyKey = this.pending.changeSet.idempotencyKey;
        if (requestId && this.seenRequestIds.has(requestId) || idempotencyKey && this.seenRequestIds.has(idempotencyKey)) {
          return { ok: false, error: "DUPLICATE_REQUEST" };
        }
        if (!this.schema) {
          if (requestId)
            this.seenRequestIds.add(requestId);
          if (idempotencyKey)
            this.seenRequestIds.add(idempotencyKey);
          this.schema = clone(this.pending.dryRun.nextSchema);
          this.version = "1";
          this.schema = { ...this.schema, version: this.version };
          this.pending = null;
          this.authoringMeta = {
            ...this.authoringMeta,
            pendingSuggestion: null,
            draftRevision: (0, draftCommands_1.nextDraftRevision)(this.authoringMeta.draftRevision)
          };
          return { ok: true };
        }
        const result = (0, applyChangeSet_1.applyChangeSet)(this.schema, this.pending.changeSet, {
          expectedVersion: this.version,
          seenRequestIds: this.seenRequestIds
        });
        if (!result.ok || !result.nextSchema) {
          return { ok: false, error: result.errors.map((e) => e.message).join("; ") };
        }
        this.history.push({
          version: this.version,
          schema: clone(this.schema),
          label: this.pending.changeSet.intentSummary || "apply"
        });
        if (requestId) {
          this.seenRequestIds.add(requestId);
        }
        if (idempotencyKey) {
          this.seenRequestIds.add(idempotencyKey);
        }
        this.schema = clone(result.nextSchema);
        this.version = `${this.version}-r${this.history.length}`;
        this.schema = { ...this.schema, version: this.version };
        this.pending = null;
        this.authoringMeta = {
          ...this.authoringMeta,
          pendingSuggestion: null,
          draftRevision: (0, draftCommands_1.nextDraftRevision)(this.authoringMeta.draftRevision)
        };
        return { ok: true };
      }
      undo() {
        const prev = this.history.pop();
        if (!prev)
          return { ok: false, error: "NOTHING_TO_UNDO" };
        this.schema = clone(prev.schema);
        this.version = prev.version;
        this.pending = null;
        if (prev.authoringMeta) {
          this.authoringMeta = {
            ...clone(prev.authoringMeta),
            draftRevision: (0, draftCommands_1.nextDraftRevision)(this.authoringMeta.draftRevision),
            pendingSuggestion: null
          };
        } else {
          this.authoringMeta = {
            ...this.authoringMeta,
            draftRevision: (0, draftCommands_1.nextDraftRevision)(this.authoringMeta.draftRevision),
            pendingSuggestion: null,
            origins: this.authoringMeta.origins.filter((o) => {
              if (o.target.kind === "group") {
                return (this.schema?.groups || []).some((g) => g.key === o.target.key);
              }
              return (this.schema?.groups || []).some((g) => (g.items || []).some((it) => it.key === o.target.key));
            })
          };
        }
        return { ok: true };
      }
      getPendingDiff() {
        return this.pending?.dryRun.diff || null;
      }
    };
    exports2.WorkspaceSession = WorkspaceSession;
    function rebuildFormCoreWithValues(schema, previousValues, storage) {
      const retained = pickCompatibleTrialValues(schema, previousValues);
      const core = new FormCore_1.FormCore(schema, storage, { trust: "untrusted", dialect: "safe-v1" });
      return { core, retained };
    }
    function pickCompatibleTrialValues(schema, previousValues) {
      const itemMap = /* @__PURE__ */ new Map();
      for (const g of schema.groups || []) {
        for (const item of g.items || [])
          itemMap.set(item.key, item);
      }
      const values = {};
      const discardedKeys = [];
      for (const [key, raw] of Object.entries(previousValues || {})) {
        const item = itemMap.get(key);
        if (!item) {
          discardedKeys.push(key);
          continue;
        }
        const value = raw && typeof raw === "object" && "value" in raw ? raw.value : raw;
        try {
          const coerced = item.valueType ? (0, utils_1.adjustValueType)(value, item.valueType) : value;
          if (item.valueType === "number" && (coerced === null || Number.isNaN(coerced))) {
            discardedKeys.push(key);
            continue;
          }
          values[key] = coerced;
        } catch {
          discardedKeys.push(key);
        }
      }
      return { values, discardedKeys };
    }
    async function initCoreWithTrialValues(core, values) {
      await core.init(values);
    }
  }
});

// dist/requirement/types.js
var require_types4 = __commonJS({
  "dist/requirement/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.SENSITIVE_INPUT_PATTERNS = exports2.REQUIREMENT_LIMITS = void 0;
    exports2.REQUIREMENT_LIMITS = {
      maxFileBytes: 2 * 1024 * 1024,
      maxExtractedChars: 5e4,
      maxPdfPages: 40,
      maxDocuments: 3,
      maxClarifyingQuestions: 3
    };
    exports2.SENSITIVE_INPUT_PATTERNS = [
      /trialValues/i,
      /trial_values/i,
      /cookie/i,
      /set-cookie/i,
      /\bjwt\b/i,
      /authorization:\s*bearer/i,
      /open_id/i,
      /\buin\b/i
    ];
  }
});

// dist/requirement/pipeline.js
var require_pipeline = __commonJS({
  "dist/requirement/pipeline.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.flattenRequirementText = flattenRequirementText;
    exports2.redactSensitiveArchitectInput = redactSensitiveArchitectInput;
    exports2.assertArchitectInputSafe = assertArchitectInputSafe;
    exports2.createContractBrief = createContractBrief;
    exports2.extractEvidenceDraft = extractEvidenceDraft;
    exports2.findClarificationGaps = findClarificationGaps;
    exports2.assessRequirement = assessRequirement;
    exports2.mayCreateApplyableProposal = mayCreateApplyableProposal;
    var types_1 = require_types4();
    function flattenRequirementText(source) {
      const text = String(source?.text || "").trim();
      const docs = Array.isArray(source?.documents) ? source.documents.map((d) => String(d?.text || "")).join("\n") : "";
      return `${text}
${docs}`.trim();
    }
    function redactSensitiveArchitectInput(payload) {
      const raw = JSON.stringify(payload);
      let next = raw;
      for (const re of types_1.SENSITIVE_INPUT_PATTERNS) {
        next = next.replace(new RegExp(re.source, re.flags), "[REDACTED]");
      }
      try {
        return JSON.parse(next);
      } catch {
        return payload;
      }
    }
    function assertArchitectInputSafe(payload) {
      const raw = JSON.stringify(payload);
      if (/trialValues|trial_values/i.test(raw)) {
        throw new Error("TRIAL_VALUES_MUST_NOT_ENTER_AI");
      }
    }
    function newBriefId() {
      return `brief_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    function createContractBrief(seed = {}) {
      return {
        id: seed.id || newBriefId(),
        goals: String(seed.goals || ""),
        audience: seed.audience,
        scenario: seed.scenario,
        platforms: seed.platforms || [],
        constraints: seed.constraints || [],
        requirements: seed.requirements || (seed.goals ? [String(seed.goals)] : []),
        assumptions: seed.assumptions || [],
        unresolvedQuestions: seed.unresolvedQuestions || [],
        answers: seed.answers || {},
        readiness: seed.readiness || (seed.unresolvedQuestions?.length ? "needs_clarification" : "ready"),
        evidenceDraft: seed.evidenceDraft
      };
    }
    function extractEvidenceDraft(text) {
      const fields = [];
      const relations = [];
      const enums = [];
      const fieldHints = [
        { re: /姓名|真实姓名/, key: "customerName", label: "\u59D3\u540D", type: "input", required: true },
        { re: /手机号|电话/, key: "mobile", label: "\u624B\u673A\u53F7", type: "phone", required: true },
        { re: /身份证/, key: "idNumber", label: "\u8EAB\u4EFD\u8BC1\u53F7", type: "input" },
        { re: /婚姻|已婚/, key: "maritalStatus", label: "\u5A5A\u59FB\u72B6\u51B5", type: "select" },
        { re: /配偶/, key: "spouseName", label: "\u914D\u5076\u59D3\u540D", type: "input" }
      ];
      for (const hint of fieldHints) {
        const m = text.match(hint.re);
        if (m) {
          fields.push({
            key: hint.key,
            label: hint.label,
            type: hint.type,
            required: hint.required,
            evidence: m[0]
          });
        }
      }
      if (/已婚/.test(text) && /配偶/.test(text) && /显示|可见|联动/.test(text)) {
        relations.push({
          source: "maritalStatus",
          target: "spouseName",
          evidence: "\u5DF2\u5A5A\u540E\u663E\u793A\u914D\u5076"
        });
      }
      const enumBlock = text.match(/(婚姻状况|选项|枚举)[^。\n]{0,40}/);
      const listed = text.match(/未婚|已婚|离异/);
      if (enumBlock && listed) {
        const values = Array.from(new Set(text.match(/未婚|已婚|离异/g) || []));
        enums.push({
          fieldKey: "maritalStatus",
          values,
          evidence: enumBlock[0]
        });
      }
      return { fields, relations, enums };
    }
    function findClarificationGaps(text) {
      const gaps = [];
      const raw = String(text || "").trim();
      if (!raw || raw.length < 8 || /^做个客户表[\s。.!！]*$/i.test(raw)) {
        gaps.push({
          id: "gap_vague",
          kind: "vague_goal",
          prompt: "\u9700\u8981\u91C7\u96C6\u54EA\u4E9B\u5173\u952E\u5B57\u6BB5\uFF1F\u54EA\u4E9B\u5FC5\u586B\uFF1F\u6709\u6CA1\u6709\u663E\u9690\u8054\u52A8\uFF1F",
          reason: "vague_goal",
          evidence: raw.slice(0, 40)
        });
        return gaps.slice(0, types_1.REQUIREMENT_LIMITS.maxClarifyingQuestions);
      }
      const hasFields = /姓名|手机|身份证|字段|采集/.test(raw);
      if (!hasFields) {
        gaps.push({
          id: "gap_fields",
          kind: "field_type",
          prompt: "\u8BF7\u5217\u51FA\u81F3\u5C11\u4E24\u4E2A\u8981\u91C7\u96C6\u7684\u5B57\u6BB5\u53CA\u5176\u7C7B\u578B\u3002",
          reason: "missing_fields"
        });
      }
      if (/选项|枚举|下拉/.test(raw) && !/未婚|已婚|是\/否|A\/B/.test(raw)) {
        gaps.push({
          id: "gap_enum",
          kind: "enum",
          prompt: "\u63D0\u5230\u4E86\u9009\u9879/\u679A\u4E3E\uFF0C\u4F46\u6CA1\u6709\u5217\u51FA\u53D6\u503C\u3002\u8BF7\u7ED9\u51FA\u5B8C\u6574\u9009\u9879\uFF0C\u6216\u660E\u786E\u5141\u8BB8\u6211\u4F7F\u7528\u5EFA\u8BAE\u9ED8\u8BA4\u503C\u3002",
          reason: "enum_without_values"
        });
      }
      if (/接口|提交|api/i.test(raw) && !/\/api\/|提交接口/.test(raw)) {
        gaps.push({
          id: "gap_api",
          kind: "api_dependency",
          prompt: "\u8868\u5355\u662F\u5426\u4F9D\u8D56\u5DF2\u6709\u67E5\u8BE2/\u63D0\u4EA4\u63A5\u53E3\uFF1F\u5982\u679C\u6709\uFF0C\u8BF7\u7ED9\u51FA\u63A5\u53E3\u7528\u9014\uFF08\u4E0D\u8981\u7C98\u8D34\u51ED\u636E\uFF09\u3002",
          reason: "api_unspecified"
        });
      }
      return gaps.slice(0, types_1.REQUIREMENT_LIMITS.maxClarifyingQuestions);
    }
    function assessRequirement(input) {
      const text = String(input.text || "").trim();
      const gaps = findClarificationGaps(text);
      const allowDefaults = Boolean(input.allowSuggestedDefaults) || /采用建议|默认值|你可以先按常见选项/.test(text) || Object.values(input.answers || {}).some((v) => /采用建议|默认/.test(String(v)));
      const filtered = allowDefaults ? gaps.filter((g) => g.kind !== "enum") : gaps;
      const evidenceDraft = extractEvidenceDraft(text);
      if (allowDefaults && gaps.some((g) => g.kind === "enum") && !evidenceDraft.enums.length) {
        evidenceDraft.enums.push({
          fieldKey: "maritalStatus",
          values: ["\u672A\u5A5A", "\u5DF2\u5A5A", "\u79BB\u5F02"],
          evidence: "assumption:suggested_defaults"
        });
      }
      const readiness = filtered.length > 0 ? "needs_clarification" : "ready";
      const brief = createContractBrief({
        goals: text,
        requirements: text ? [text] : [],
        assumptions: allowDefaults ? ["\u7528\u6237\u5141\u8BB8\u91C7\u7528\u5EFA\u8BAE\u9ED8\u8BA4\u679A\u4E3E\u503C"] : [],
        unresolvedQuestions: filtered,
        answers: input.answers || {},
        readiness,
        evidenceDraft
      });
      return { readiness, gaps: filtered, brief, evidenceDraft };
    }
    function mayCreateApplyableProposal(readiness) {
      return readiness === "ready";
    }
  }
});

// dist/studio/fastFieldEdit.js
var require_fastFieldEdit = __commonJS({
  "dist/studio/fastFieldEdit.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.findFieldCandidates = findFieldCandidates;
    exports2.tryParseFastFieldEdit = tryParseFastFieldEdit;
    exports2.tryFastGenerateSchema = tryFastGenerateSchema;
    exports2.fastEditToUnderstandResult = fastEditToUnderstandResult;
    exports2.fastClarificationToUnderstandResult = fastClarificationToUnderstandResult;
    var applyChangeSet_1 = require_applyChangeSet();
    var fieldKeyCatalog_1 = require_fieldKeyCatalog();
    function hashText(text) {
      let h = 0;
      for (let i = 0; i < text.length; i++)
        h = h * 31 + text.charCodeAt(i) | 0;
      return Math.abs(h).toString(36);
    }
    function inferType(label) {
      if (/手机|电话|电话号码/.test(label))
        return "phone";
      if (/身份证/.test(label))
        return "idcard";
      if (/邮箱|邮件/.test(label))
        return "input";
      if (/地址/.test(label))
        return "address";
      if (/日期|生日/.test(label))
        return "date";
      if (/金额|收入|额度/.test(label))
        return "number";
      if (/备注|说明/.test(label))
        return "textarea";
      if (/状况|类型|性别|是否|关系/.test(label))
        return "select";
      return "input";
    }
    var FAST_GENERATE_SCALAR_LABELS = /* @__PURE__ */ new Set([
      "\u59D3\u540D",
      "\u771F\u5B9E\u59D3\u540D",
      "\u624B\u673A\u53F7",
      "\u624B\u673A",
      "\u7535\u8BDD",
      "\u8EAB\u4EFD\u8BC1",
      "\u8EAB\u4EFD\u8BC1\u53F7",
      "\u90AE\u7BB1",
      "\u90AE\u4EF6",
      "\u5907\u6CE8",
      "\u5DE5\u4F5C\u5355\u4F4D",
      "\u6536\u5165"
    ]);
    function allItems(schema) {
      const out = [];
      for (const g of schema?.groups || []) {
        for (const item of g.items || []) {
          out.push({ item, groupKey: g.key });
        }
      }
      return out;
    }
    function findFieldCandidates(schema, name) {
      const n = String(name || "").trim();
      if (!n)
        return [];
      const items = allItems(schema);
      const exact = items.filter(({ item }) => String(item.label || "") === n || String(item.key || "") === n || String(item.key || "").toLowerCase() === n.toLowerCase());
      if (exact.length > 0)
        return exact;
      return items.filter(({ item }) => String(item.label || "").includes(n));
    }
    function findUniqueItem(schema, name) {
      const hits = findFieldCandidates(schema, name);
      if (hits.length === 0)
        return null;
      if (hits.length > 1)
        return { ambiguous: hits };
      return { hit: hits[0] };
    }
    function fieldRef(item) {
      const label = String(item.label || item.key || "");
      const key = String(item.key || "");
      if (label && key && label !== key)
        return `\u300C${label}\u300D(${key})`;
      return `\u300C${label || key}\u300D`;
    }
    function ambiguityClarification(action, name, hits) {
      const options = hits.map((h) => fieldRef(h.item)).join("\u3001");
      return {
        kind: "clarification",
        confidence: 0.2,
        questions: [
          {
            id: `ambig_${hashText(action + name)}`,
            prompt: `\u300C${name}\u300D\u5BF9\u5E94\u591A\u4E2A\u5B57\u6BB5\uFF1A${options}\u3002\u8BF7\u56DE\u590D\u8981\u64CD\u4F5C\u7684\u5B8C\u6574\u6807\u7B7E\u6216 key\uFF08\u4F8B\u5982 ${fieldRef(hits[0].item)}\uFF09\u3002`,
            reason: "field_reference_ambiguous"
          }
        ]
      };
    }
    function existingKeys(schema) {
      const keys = /* @__PURE__ */ new Set();
      for (const g of schema?.groups || []) {
        if (g?.key)
          keys.add(String(g.key));
        for (const item of g?.items || []) {
          if (item?.key)
            keys.add(String(item.key));
        }
      }
      return keys;
    }
    function uniqueKey(preferred, taken) {
      let key = preferred.slice(0, 40);
      if (!taken.has(key)) {
        taken.add(key);
        return key;
      }
      let i = 2;
      while (taken.has(`${preferred.slice(0, 36)}_${i}`))
        i += 1;
      key = `${preferred.slice(0, 36)}_${i}`;
      taken.add(key);
      return key;
    }
    function slugGroupKey(title, taken) {
      const mapped = {
        \u7D27\u6025\u8054\u7CFB\u4EBA: "g_emergency",
        \u57FA\u672C\u4FE1\u606F: "g_basic",
        \u8054\u7CFB\u65B9\u5F0F: "g_contact",
        \u914D\u5076\u4FE1\u606F: "g_spouse",
        \u5730\u5740\u4FE1\u606F: "g_address"
      };
      const base = mapped[title] || `g_${hashText(title).slice(0, 8)}`;
      return uniqueKey(base, taken);
    }
    function looksLikeCompositeAddIntent(label) {
      return /模块|分组|下面|包含|包括|字段\s*[：:]|[、，,]/.test(label);
    }
    function tryParseAddModuleOrGroup(schema, raw, revision) {
      const m = raw.match(/^(?:增加|添加|新增|加一个|加个|加上)\s*(?:一个)?\s*[「『"']?(.+?)[」』"']?(?:模块|分组|组)\s*[，,、]?\s*(?:下面(?:有)?|包含|包括)?(?:[一二三四五六七八九十百两\d]+个)?(?:字段)?[：:，,]?\s*(.+)$/);
      if (!m)
        return null;
      const title = m[1].replace(/(?:的)?(?:模块|分组|组)$/, "").trim();
      let listRaw = m[2].replace(/[。！!？?]\s*$/, "").trim();
      listRaw = listRaw.replace(/^(?:[一二三四五六七八九十百两\d]+个)?字段[：:，,\s]*/, "").trim();
      if (!title || title.length > 24)
        return null;
      if (!listRaw)
        return null;
      const parts = listRaw.split(/[\u3001\uFF0C,]+/).map((s) => s.replace(/^(?:\u548C|\u53CA|\u4E0E)/, "").replace(/字段$/, "").trim()).filter(Boolean);
      if (parts.length < 2 || parts.length > 12)
        return null;
      if (parts.some((p) => p.length < 2 || p.length > 16))
        return null;
      const taken = existingKeys(schema);
      const groupKey = slugGroupKey(title, taken);
      const prefix = /紧急联系人/.test(title) ? "emergency" : groupKey.replace(/^g_/, "").replace(/[^a-zA-Z0-9_]/g, "") || "mod";
      const items = parts.map((label) => {
        let preferred = (0, fieldKeyCatalog_1.resolveFieldKey)(label);
        if (fieldKeyCatalog_1.COMMON_FIELD_KEY_MAP[label] && /姓名|电话|手机|关系/.test(label)) {
          preferred = `${prefix}${preferred.charAt(0).toUpperCase()}${preferred.slice(1)}`;
        } else if (taken.has(preferred) || preferred === "customerName" || preferred === "mobile") {
          preferred = `${prefix}_${preferred}`;
        }
        const key = uniqueKey(preferred, taken);
        const type = inferType(label);
        return {
          key,
          type,
          label,
          required: false,
          placeholder: type === "select" ? `\u8BF7\u9009\u62E9${label}` : `\u8BF7\u8F93\u5165${label}`,
          ...type === "select" && /关系/.test(label) ? {
            props: {
              options: [
                { label: "\u914D\u5076", value: "spouse" },
                { label: "\u7236\u6BCD", value: "parent" },
                { label: "\u5B50\u5973", value: "child" },
                { label: "\u670B\u53CB", value: "friend" },
                { label: "\u5176\u4ED6", value: "other" }
              ]
            }
          } : {}
        };
      });
      const changeSet = {
        requestId: `fast_mod_${hashText(raw)}`,
        baseVersion: revision,
        intentSummary: `\u65B0\u589E\u300C${title}\u300D\u6A21\u5757\uFF0C\u542B ${items.map((i) => i.label).join("\u3001")}`,
        assumptions: [`\u6309\u6A21\u5757\u610F\u56FE\u65B0\u589E\u5206\u7EC4 ${groupKey}\uFF08\u672A\u8C03\u7528\u5927\u6A21\u578B\uFF09`],
        operations: [
          {
            op: "addGroup",
            group: {
              key: groupKey,
              title,
              items
            }
          }
        ],
        riskFlags: [],
        suggestedTests: [],
        briefId: "",
        idempotencyKey: `fast_mod_${hashText(raw)}`
      };
      const dryRun = (0, applyChangeSet_1.applyChangeSet)(schema, changeSet, { expectedVersion: revision });
      if (!dryRun.ok)
        return null;
      return {
        kind: "proposal",
        changeSet,
        dryRun,
        confidence: 0.88,
        intentSummary: changeSet.intentSummary
      };
    }
    function tryParseFastFieldEdit(schema, text, revision) {
      const raw = String(text || "").trim();
      if (!raw || !schema?.groups?.length)
        return null;
      const moduleHit = tryParseAddModuleOrGroup(schema, raw, revision);
      if (moduleHit)
        return moduleHit;
      const del = raw.match(/^(?:删除|去掉|移除|删掉)\s*(?:字段\s*)?[「『"']?(.+?)[」』"']?(?:字段)?$/);
      if (del) {
        const { label, key: explicitKey } = (0, fieldKeyCatalog_1.parseLabelAndKey)(del[1]);
        const resolved = findUniqueItem(schema, explicitKey || label);
        if (!resolved)
          return null;
        if ("ambiguous" in resolved) {
          return ambiguityClarification("delete", explicitKey || label, resolved.ambiguous);
        }
        const found = resolved.hit;
        const changeSet = {
          requestId: `fast_del_${hashText(raw)}`,
          baseVersion: revision,
          intentSummary: `\u5220\u9664\u5B57\u6BB5${fieldRef(found.item)}`,
          assumptions: [],
          operations: [{ op: "removeField", fieldKey: found.item.key }],
          riskFlags: [],
          suggestedTests: [],
          briefId: "",
          idempotencyKey: `fast_del_${hashText(raw)}`
        };
        const dryRun = (0, applyChangeSet_1.applyChangeSet)(schema, changeSet, { expectedVersion: revision });
        if (!dryRun.ok)
          return null;
        return { kind: "proposal", changeSet, dryRun, confidence: 0.9, intentSummary: changeSet.intentSummary };
      }
      const rename = raw.match(/^(?:把|将)?\s*[「『"']?(.+?)[」』"']?\s*(?:改成|改为|改名为|改叫)\s*[「『"']?(.+?)[」』"']?\s*$/);
      if (rename) {
        const fromParsed = (0, fieldKeyCatalog_1.parseLabelAndKey)(rename[1].replace(/(?:的)?(?:标签|名称|字段)$/, ""));
        const to = rename[2].trim();
        const resolved = findUniqueItem(schema, fromParsed.key || fromParsed.label);
        if (!resolved || !to)
          return null;
        if ("ambiguous" in resolved) {
          return ambiguityClarification("rename", fromParsed.key || fromParsed.label, resolved.ambiguous);
        }
        const found = resolved.hit;
        const changeSet = {
          requestId: `fast_ren_${hashText(raw)}`,
          baseVersion: revision,
          intentSummary: `\u628A${fieldRef(found.item)}\u6807\u7B7E\u6539\u6210\u300C${to}\u300D\uFF08key \u4FDD\u6301 ${found.item.key}\uFF09`,
          assumptions: [],
          operations: [{ op: "updateField", fieldKey: found.item.key, changes: { label: to } }],
          riskFlags: [],
          suggestedTests: [],
          briefId: "",
          idempotencyKey: `fast_ren_${hashText(raw)}`
        };
        const dryRun = (0, applyChangeSet_1.applyChangeSet)(schema, changeSet, { expectedVersion: revision });
        if (!dryRun.ok)
          return null;
        return { kind: "proposal", changeSet, dryRun, confidence: 0.92, intentSummary: changeSet.intentSummary };
      }
      const req = raw.match(/^[「『"']?(.+?)[」』"']?\s*(?:字段)?\s*(设为必填|改为必填|设成必填|取消必填|改为非必填|设为非必填)$/);
      if (req) {
        const parsed = (0, fieldKeyCatalog_1.parseLabelAndKey)(req[1]);
        const required = !/取消|非必填/.test(req[2]);
        const resolved = findUniqueItem(schema, parsed.key || parsed.label);
        if (!resolved)
          return null;
        if ("ambiguous" in resolved) {
          return ambiguityClarification("required", parsed.key || parsed.label, resolved.ambiguous);
        }
        const found = resolved.hit;
        const changeSet = {
          requestId: `fast_req_${hashText(raw)}`,
          baseVersion: revision,
          intentSummary: required ? `\u5C06${fieldRef(found.item)}\u8BBE\u4E3A\u5FC5\u586B` : `\u53D6\u6D88${fieldRef(found.item)}\u5FC5\u586B`,
          assumptions: [],
          operations: [{ op: "updateField", fieldKey: found.item.key, changes: { required } }],
          riskFlags: [],
          suggestedTests: [],
          briefId: "",
          idempotencyKey: `fast_req_${hashText(raw)}`
        };
        const dryRun = (0, applyChangeSet_1.applyChangeSet)(schema, changeSet, { expectedVersion: revision });
        if (!dryRun.ok)
          return null;
        return { kind: "proposal", changeSet, dryRun, confidence: 0.9, intentSummary: changeSet.intentSummary };
      }
      const add = raw.match(/^(?:增加|添加|新增|加一个|加个|加上)\s*(?:一个|一项|一个)?\s*(?:字段\s*)?[「『"']?(.+?)[」』"']?(?:字段)?[。！!？?]*$/);
      if (add) {
        const { label, key: explicitKey } = (0, fieldKeyCatalog_1.parseLabelAndKey)(add[1]);
        if (!label || label.length > 40)
          return null;
        if (looksLikeCompositeAddIntent(label))
          return null;
        if (/不确定|随便|优化|改一下/.test(label))
          return null;
        const groupKey = schema.groups[0].key;
        const key = (0, fieldKeyCatalog_1.resolveFieldKey)(label, explicitKey);
        if (findFieldCandidates(schema, label).length > 0 || findFieldCandidates(schema, key).length > 0) {
          return null;
        }
        const type = inferType(label);
        const changeSet = {
          requestId: `fast_add_${hashText(raw)}`,
          baseVersion: revision,
          intentSummary: `\u589E\u52A0\u5B57\u6BB5\u300C${label}\u300D(${key})`,
          assumptions: explicitKey ? [`\u4F7F\u7528\u7528\u6237\u6307\u5B9A key=${key}`] : [`\u6309\u5E38\u7528\u6620\u5C04\u8868\u89E3\u6790 key=${key}`],
          operations: [
            {
              op: "addField",
              groupKey,
              field: {
                key,
                type,
                label,
                required: false,
                placeholder: `\u8BF7\u8F93\u5165${label}`
              }
            }
          ],
          riskFlags: [],
          suggestedTests: [],
          briefId: "",
          idempotencyKey: `fast_add_${hashText(raw)}`
        };
        const dryRun = (0, applyChangeSet_1.applyChangeSet)(schema, changeSet, { expectedVersion: revision });
        if (!dryRun.ok)
          return null;
        return { kind: "proposal", changeSet, dryRun, confidence: 0.9, intentSummary: changeSet.intentSummary };
      }
      return null;
    }
    function tryFastGenerateSchema(text) {
      const raw = String(text || "").trim();
      if (!raw || raw.length < 6)
        return null;
      if (/^(改一下|优化一下|帮我|随便)/.test(raw))
        return null;
      if (/必填|非必填|选填|显示|隐藏|联动|选项|下拉|校验|验证|规则|条件|如果|提交|接口|默认|保留|删除|步骤|分组|平台|移动|调整/.test(raw))
        return null;
      if (!/[、，,]/.test(raw))
        return null;
      const m = raw.match(/(?:采集|包含|包括|需要|字段[：:]?)\s*(.+)$/);
      if (!m)
        return null;
      const chunk = m[1].replace(/[。.!！?？]\s*$/, "");
      if (/[。.!！?？；;（）()：:]|\b(?:and|or)\b/i.test(chunk))
        return null;
      const parts = chunk.split(/[、，,]+/).map((s) => s.replace(/^(和|及|与)/, "").replace(/字段$/, "").trim());
      if (parts.length < 2 || parts.length > 12)
        return null;
      if (parts.some((part) => part.length < 2 || part.length > 12 || /表单|进件|业务|平台|\s/.test(part)))
        return null;
      if (parts.some((part) => !FAST_GENERATE_SCALAR_LABELS.has(part)))
        return null;
      if (parts.some((part) => ["select", "address", "search", "list", "task"].includes(inferType(part))))
        return null;
      const items = parts.map((label) => ({
        key: (0, fieldKeyCatalog_1.resolveFieldKey)(label),
        type: inferType(label),
        label,
        required: false,
        placeholder: `\u8BF7\u8F93\u5165${label}`
      }));
      if (new Set(items.map((item) => item.key)).size !== items.length)
        return null;
      return {
        confidence: 0.85,
        intentSummary: `\u65B0\u5EFA\u8868\u5355\uFF1A${items.map((i) => `${i.label}(${i.key})`).join("\u3001")}`,
        schema: {
          version: "draft",
          storageKey: "studio_fast_form",
          apis: [],
          groups: [{ key: "g_main", title: "\u57FA\u672C\u4FE1\u606F", items }]
        }
      };
    }
    function fastEditToUnderstandResult(hit, brief) {
      return {
        kind: "proposal",
        brief: brief ? { ...brief, readiness: "ready", unresolvedQuestions: [] } : void 0,
        changeSet: hit.changeSet,
        dryRun: hit.dryRun,
        // Deterministic dry-run risks are authoritative — never drop DELETE_FIELD etc.
        systemRisks: [...hit.dryRun.risks || []],
        modelRiskFlags: [],
        confidence: hit.confidence
      };
    }
    function fastClarificationToUnderstandResult(hit, brief) {
      return {
        kind: "clarification",
        brief: brief || void 0,
        questions: hit.questions,
        confidence: hit.confidence
      };
    }
  }
});

// dist/studio/workspaceController.js
var require_workspaceController = __commonJS({
  "dist/studio/workspaceController.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.toRequirementSourceContract = toRequirementSourceContract;
    exports2.createMemoryArchitectPort = createMemoryArchitectPort;
    exports2.createMemoryWorkspaceRepository = createMemoryWorkspaceRepository;
    exports2.createWorkspaceController = createWorkspaceController;
    var applyChangeSet_1 = require_applyChangeSet();
    var intentClarifier_1 = require_intentClarifier();
    var pipeline_1 = require_pipeline();
    var workspaceSession_1 = require_workspaceSession();
    var fastFieldEdit_1 = require_fastFieldEdit();
    var draftCommands_1 = require_draftCommands();
    function toRequirementSourceContract(source) {
      if (source.kind === "empty")
        return { kind: "empty" };
      if (source.kind === "text")
        return { kind: "text", text: source.text };
      if (source.kind === "document") {
        return {
          kind: "document",
          documents: [
            {
              fileName: source.fileName,
              text: source.text,
              mimeType: source.mimeType
            }
          ]
        };
      }
      return {
        kind: "mixed",
        text: source.text,
        documents: source.documents
      };
    }
    var PERSIST_FORMAT = 1;
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function hashText(text) {
      let h = 0;
      const s = String(text || "");
      for (let i = 0; i < s.length; i++)
        h = h * 31 + s.charCodeAt(i) | 0;
      return `h${Math.abs(h).toString(36)}`;
    }
    function isVagueGoal(text) {
      const raw = String(text || "").trim();
      if (!raw || raw.length < 8)
        return true;
      if (/^做个客户表[\s。.!！]*$/i.test(raw))
        return true;
      if (/^(做个表|帮我|随便|表单|生成表单|改一下|优化一下)[\s。.!！]*$/i.test(raw))
        return true;
      if (/表单/.test(raw) && raw.length < 12 && !/姓名|手机|字段|采集|进件/.test(raw))
        return true;
      return false;
    }
    function buildCustomerIntakeSchema() {
      return {
        version: "draft",
        storageKey: "studio_new_customer",
        apis: [],
        groups: [
          {
            key: "g_customer",
            title: "\u5BA2\u6237\u4FE1\u606F",
            items: [
              {
                key: "customerName",
                type: "input",
                label: "\u59D3\u540D",
                required: true,
                valueType: "string"
              },
              {
                key: "mobile",
                type: "phone",
                label: "\u624B\u673A\u53F7",
                required: true,
                valueType: "string"
              },
              {
                key: "idNumber",
                type: "input",
                label: "\u8EAB\u4EFD\u8BC1\u53F7",
                required: false,
                valueType: "string"
              },
              {
                key: "maritalStatus",
                type: "select",
                label: "\u5A5A\u59FB\u72B6\u51B5",
                required: false,
                valueType: "string",
                props: {
                  options: [
                    { label: "\u672A\u5A5A", value: "single" },
                    { label: "\u5DF2\u5A5A", value: "married" }
                  ]
                },
                relations: [
                  {
                    target: "spouseName",
                    effect: "visible",
                    type: "local",
                    logic: "value === 'married'"
                  }
                ]
              },
              {
                key: "spouseName",
                type: "input",
                label: "\u914D\u5076\u59D3\u540D",
                required: false,
                valueType: "string",
                visible: false
              }
            ]
          }
        ]
      };
    }
    function countHighRisk(risks) {
      return (risks || []).filter((r) => r.severity === "high").length;
    }
    function createMemoryArchitectPort(opts = {}) {
      let failNext = Boolean(opts.failNext);
      let failInvalidJson = Boolean(opts.failInvalidJson);
      let failTimeout = Boolean(opts.failTimeout);
      const port = {
        lastSanitizedInput: null,
        setFailNext(v) {
          failNext = v;
        },
        async understand(input) {
          const safe = (0, pipeline_1.redactSensitiveArchitectInput)({
            text: input.text,
            mode: input.mode,
            appliedRevision: input.appliedRevision,
            briefId: input.brief?.id
          });
          port.lastSanitizedInput = safe;
          (0, pipeline_1.assertArchitectInputSafe)(safe);
          if (failTimeout) {
            failTimeout = false;
            return {
              kind: "error",
              error: {
                code: "TIMEOUT",
                message: "AI \u54CD\u5E94\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5",
                recoverable: true,
                step: input.mode
              }
            };
          }
          if (failInvalidJson) {
            failInvalidJson = false;
            return {
              kind: "error",
              error: {
                code: "INVALID_STRUCTURE",
                message: "\u6A21\u578B\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684 JSON\uFF0CApplied Schema \u672A\u6539\u52A8",
                recoverable: true,
                step: input.mode
              }
            };
          }
          if (failNext) {
            failNext = false;
            return {
              kind: "error",
              error: {
                code: "PROVIDER_FAILED",
                message: "AI \u6682\u65F6\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u8BD5",
                recoverable: true,
                step: input.mode
              }
            };
          }
          const text = String(input.text || "").trim();
          const briefBase = input.brief || (0, intentClarifier_1.createEmptyBrief)({
            goals: text,
            requirements: text ? [text] : []
          });
          if (input.mode === "generate") {
            const assessed = (0, pipeline_1.assessRequirement)({
              text,
              answers: briefBase.answers,
              allowSuggestedDefaults: Object.values(briefBase.answers || {}).some((v) => /采用建议|默认/.test(String(v)))
            });
            if (!(0, pipeline_1.mayCreateApplyableProposal)(assessed.readiness)) {
              return {
                kind: "clarification",
                brief: assessed.brief,
                questions: assessed.gaps.map((g) => ({
                  id: g.id,
                  prompt: g.prompt,
                  reason: g.reason
                }))
              };
            }
            Object.assign(briefBase, assessed.brief);
            if (assessed.brief.assumptions?.length) {
              briefBase.assumptions = [
                .../* @__PURE__ */ new Set([...briefBase.assumptions || [], ...assessed.brief.assumptions])
              ];
            }
          }
          if (input.mode === "generate" && isVagueGoal(text) && !(briefBase.answers && Object.keys(briefBase.answers).length)) {
            const q = {
              id: `q_vague_${hashText(text)}`,
              prompt: "\u9700\u8981\u91C7\u96C6\u54EA\u4E9B\u5173\u952E\u5B57\u6BB5\uFF1F\u54EA\u4E9B\u5FC5\u586B\uFF1F\u6709\u6CA1\u6709\u5B57\u6BB5\u663E\u9690\u8054\u52A8\uFF1F",
              reason: "vague_goal"
            };
            const brief = {
              ...clone(briefBase),
              goals: text || briefBase.goals,
              unresolvedQuestions: [q],
              answers: briefBase.answers || {},
              readiness: "needs_clarification"
            };
            return { kind: "clarification", brief, questions: [q] };
          }
          if (input.mode === "generate") {
            const nextSchema = buildCustomerIntakeSchema();
            const requestId2 = `req_${hashText(text)}`;
            const goalSummary = String(briefBase.goals || text).slice(0, 80) || "\u65B0\u5EFA\u5BA2\u6237\u8FDB\u4EF6\u8868";
            const changeSet2 = {
              requestId: requestId2,
              baseVersion: "0",
              intentSummary: goalSummary,
              assumptions: briefBase.assumptions || [],
              operations: [],
              riskFlags: [],
              suggestedTests: [],
              briefId: briefBase.id,
              idempotencyKey: requestId2
            };
            const dryRun2 = {
              ok: true,
              nextSchema,
              diff: {
                entries: (nextSchema.groups[0]?.items || []).map((item) => ({
                  kind: "add",
                  path: `groups[0].items.${item.key}`,
                  fieldKey: item.key
                }))
              },
              risks: [],
              errors: [],
              appliedRequestId: requestId2
            };
            const brief = {
              ...clone(briefBase),
              goals: text,
              unresolvedQuestions: [],
              requirements: [text],
              readiness: "ready"
            };
            return {
              kind: "proposal",
              brief,
              changeSet: changeSet2,
              dryRun: dryRun2,
              systemRisks: [],
              modelRiskFlags: []
            };
          }
          const applied = input.appliedSchema;
          const revision = String(input.appliedRevision || applied?.version || "2.0");
          if (!applied) {
            return {
              kind: "error",
              error: {
                code: "NO_APPLIED",
                message: "\u5F53\u524D\u6CA1\u6709\u5DF2\u5E94\u7528\u8868\u5355\uFF0C\u65E0\u6CD5\u4FEE\u6539",
                recoverable: true,
                step: "edit"
              }
            };
          }
          const intent = (0, intentClarifier_1.analyzeIntent)(text, briefBase);
          if (!intent.clear) {
            const brief = {
              ...clone(briefBase),
              goals: text || briefBase.goals,
              unresolvedQuestions: intent.questions.map((q) => ({
                id: q.id,
                prompt: q.prompt,
                reason: q.reason
              })),
              answers: briefBase.answers || {},
              readiness: "needs_clarification"
            };
            return { kind: "clarification", brief, questions: intent.questions, confidence: 0.2 };
          }
          const highRiskIntent = /高风险|删除所有|清空|移除全部/.test(text);
          const renameIntent = /真实姓名|改成真实|客户姓名/.test(text);
          const noteIntent = /备注/.test(text);
          let operations = [];
          let intentSummary = text.slice(0, 40) || "\u4FEE\u6539\u8868\u5355";
          let systemRisks = [];
          let confidence = 0.55;
          if (highRiskIntent) {
            const target = (applied.groups || []).flatMap((g) => g.items || []).find((it) => !it.required) || applied.groups?.[0]?.items?.[0];
            operations = target ? [
              {
                op: "updateField",
                fieldKey: target.key,
                changes: { label: `${target.label || target.key}\uFF08\u9AD8\u98CE\u9669\u8C03\u6574\uFF09` }
              }
            ] : [];
            intentSummary = "\u5220\u9664\u975E\u5FC5\u586B\u5B57\u6BB5";
            confidence = 0.35;
            systemRisks = [
              {
                code: "BULK_DELETE",
                severity: "high",
                message: "\u5C06\u5220\u9664\u591A\u4E2A\u975E\u5FC5\u586B\u5B57\u6BB5\uFF0C\u53EF\u80FD\u5F71\u54CD\u5DF2\u6709\u6D41\u7A0B"
              }
            ];
          } else if (renameIntent) {
            const first = (applied.groups || []).flatMap((g) => g.items || []).find((it) => /姓名|name/i.test(String(it.label || it.key))) || applied.groups?.[0]?.items?.[0];
            if (first) {
              operations = [
                { op: "updateField", fieldKey: first.key, changes: { label: "\u771F\u5B9E\u59D3\u540D" } }
              ];
              intentSummary = "\u628A\u5BA2\u6237\u59D3\u540D\u6807\u7B7E\u6539\u6210\u771F\u5B9E\u59D3\u540D";
              confidence = 0.88;
            }
          } else if (noteIntent) {
            const groupKey = applied.groups?.[0]?.key || "g1";
            operations = [
              {
                op: "addField",
                groupKey,
                field: {
                  key: `note_${hashText(text).slice(0, 6)}`,
                  type: "input",
                  label: "\u5907\u6CE8",
                  required: false,
                  valueType: "string"
                }
              }
            ];
            intentSummary = "\u589E\u52A0\u5907\u6CE8\u5B57\u6BB5";
            confidence = 0.86;
          } else {
            const groupKey = applied.groups?.[0]?.key || "g1";
            operations = [
              {
                op: "addField",
                groupKey,
                field: {
                  key: `field_${hashText(text).slice(0, 8)}`,
                  type: "input",
                  label: text.slice(0, 12) || "\u65B0\u5B57\u6BB5",
                  required: false,
                  valueType: "string"
                }
              }
            ];
            confidence = 0.55;
          }
          const requestId = `req_${hashText(text)}`;
          const changeSet = {
            requestId,
            baseVersion: revision,
            intentSummary,
            assumptions: [],
            operations,
            riskFlags: systemRisks,
            suggestedTests: [],
            briefId: briefBase.id,
            idempotencyKey: requestId
          };
          let dryRun = (0, applyChangeSet_1.applyChangeSet)(applied, changeSet, { expectedVersion: revision });
          if (!dryRun.ok) {
            return {
              kind: "error",
              error: {
                code: "DRY_RUN_FAILED",
                message: dryRun.errors.map((e) => e.message).join("; ") || "dryRun \u5931\u8D25",
                recoverable: true,
                step: "edit"
              }
            };
          }
          const risks = [...systemRisks, ...dryRun.risks || []];
          if (highRiskIntent && countHighRisk(risks) === 0) {
            risks.push(...systemRisks);
          }
          return {
            kind: "proposal",
            brief: clone(briefBase),
            changeSet,
            dryRun: { ...dryRun, risks },
            systemRisks: risks,
            modelRiskFlags: systemRisks,
            confidence
          };
        }
      };
      return port;
    }
    function createMemoryWorkspaceRepository() {
      const store = /* @__PURE__ */ new Map();
      return {
        async load(workspaceId) {
          const hit = store.get(workspaceId);
          return hit ? clone(hit) : null;
        },
        async save(workspaceId, state) {
          store.set(workspaceId, clone(state));
        },
        dump(workspaceId) {
          const hit = store.get(workspaceId);
          return hit ? clone(hit) : null;
        }
      };
    }
    function createWorkspaceController(opts) {
      const session = new workspaceSession_1.WorkspaceSession(null);
      let entryMode = "entry";
      let workflowPhase = "entry";
      let workspaceMode = "author";
      let formName = "";
      let previewTarget = "applied";
      let timeline = [];
      let locale = opts.locale || "zh-CN";
      let recoverableError = null;
      let aiRun = null;
      let lastFailedCommand = null;
      let lastUserIntent = "";
      let pageId = null;
      let authorInteractionMode = "edit";
      let authoringAuthority = null;
      let isolationReason;
      let importDiagnostics = [];
      let cfmAuthoringExport;
      const listeners = /* @__PURE__ */ new Set();
      let lastSnapshot = null;
      const snapshot = () => {
        if (lastSnapshot)
          return lastSnapshot;
        const s = session.snapshot();
        lastSnapshot = {
          entryMode,
          workflowPhase,
          workspaceMode,
          formName,
          formBrief: s.brief,
          appliedSchema: s.schema,
          appliedRevision: s.schema ? s.version : null,
          pendingProposal: s.pending,
          previewTarget,
          timeline: clone(timeline),
          checks: buildChecks(s.pending),
          aiRun: aiRun ? clone(aiRun) : null,
          locale,
          recoverableError: recoverableError ? clone(recoverableError) : null,
          authoringMeta: s.authoringMeta || (0, draftCommands_1.createEmptyAuthoringMeta)(),
          authorInteractionMode,
          authoringAuthority,
          isolationReason,
          importDiagnostics: importDiagnostics.length ? clone(importDiagnostics) : void 0,
          cfmAuthoringExport: cfmAuthoringExport ? clone(cfmAuthoringExport) : void 0
        };
        return lastSnapshot;
      };
      const notify = () => {
        lastSnapshot = null;
        for (const l of listeners)
          l();
      };
      const pushTimeline = (entry) => {
        timeline = [
          ...timeline,
          {
            id: entry.id || `e_${Date.now()}_${timeline.length}`,
            at: entry.at || Date.now(),
            ...entry
          }
        ];
      };
      const buildChecks = (pending) => {
        if (!pending)
          return null;
        const risks = pending.systemRisks || [];
        const errors = pending.dryRun?.errors || [];
        return {
          ok: Boolean(pending.dryRun?.ok) && countHighRisk(risks) === 0,
          issueCount: errors.length + risks.length,
          highRiskCount: countHighRisk(risks)
        };
      };
      const persist = async () => {
        const s = session.snapshot();
        const seen = Array.from(session.seenRequestIds || []);
        const state = {
          formatVersion: PERSIST_FORMAT,
          entryMode,
          workflowPhase,
          workspaceMode,
          formName,
          formBrief: s.brief,
          appliedSchema: s.schema,
          appliedRevision: s.schema ? s.version : null,
          pendingProposal: s.pending,
          previewTarget,
          timeline: clone(timeline),
          locale,
          seenRequestIds: seen,
          authoringMeta: s.authoringMeta,
          authorInteractionMode,
          authoringAuthority,
          isolationReason,
          importDiagnostics: importDiagnostics.length ? clone(importDiagnostics) : void 0,
          cfmAuthoringExport: cfmAuthoringExport ? clone(cfmAuthoringExport) : void 0
        };
        const raw = JSON.stringify(state);
        if (/trialValues|trial_values/i.test(raw)) {
          throw new Error("REFUSING_TO_PERSIST_TRIAL_VALUES");
        }
        await opts.repository.save(opts.workspaceId, state);
      };
      const seenMirror = /* @__PURE__ */ new Set();
      const originalApply = session.applyPending.bind(session);
      const syncSeenFromPending = () => {
        const p = session.snapshot().pending;
        if (p?.changeSet?.requestId)
          seenMirror.add(p.changeSet.requestId);
        if (p?.changeSet?.idempotencyKey)
          seenMirror.add(p.changeSet.idempotencyKey);
      };
      const hydrateFromState = (state) => {
        entryMode = state.entryMode;
        workflowPhase = state.workflowPhase;
        workspaceMode = state.workspaceMode === "review" || state.workspaceMode === "test" ? state.workspaceMode : "author";
        formName = state.formName;
        previewTarget = state.previewTarget;
        timeline = clone(state.timeline || []);
        locale = state.locale || "zh-CN";
        recoverableError = null;
        if (state.appliedSchema) {
          session.replaceSchema(state.appliedSchema, state.appliedRevision || void 0, "hydrate");
        } else {
          ;
          session.schema = null;
          session.version = state.appliedRevision || "0";
          session.pending = null;
          session.history = [];
        }
        if (state.formBrief)
          session.setBrief(state.formBrief);
        if (state.pendingProposal) {
          session.propose({
            changeSet: state.pendingProposal.changeSet,
            dryRun: state.pendingProposal.dryRun,
            systemRisks: state.pendingProposal.systemRisks,
            modelRiskFlags: state.pendingProposal.modelRiskFlags,
            explicitConstraintCheck: state.pendingProposal.explicitConstraintCheck
          });
        }
        for (const id of state.seenRequestIds || [])
          seenMirror.add(id);
        if (state.authoringMeta) {
          session.setAuthoringMeta(state.authoringMeta);
        }
        authorInteractionMode = state.authorInteractionMode === "trial" ? "trial" : "edit";
        authoringAuthority = state.authoringAuthority ?? null;
        isolationReason = state.isolationReason;
        importDiagnostics = state.importDiagnostics ? clone(state.importDiagnostics) : [];
        cfmAuthoringExport = state.cfmAuthoringExport ? clone(state.cfmAuthoringExport) : void 0;
      };
      const dispatch = async (command) => {
        const fail = (error, extra = {}) => {
          recoverableError = error;
          workflowPhase = "error";
          lastFailedCommand = command;
          pushTimeline({
            kind: "error",
            message: error.message,
            appliedIntact: true
          });
          notify();
          void persist().catch(() => {
          });
          return { ok: false, error: error.message, code: error.code, ...extra };
        };
        try {
          switch (command.type) {
            case "setLocale": {
              locale = command.locale;
              notify();
              await persist();
              return { ok: true };
            }
            case "startNewForm": {
              entryMode = "new";
              workflowPhase = "understanding";
              formName = "";
              pageId = null;
              previewTarget = "proposal";
              recoverableError = null;
              session.replaceSchema({ __empty: true });
              session.schema = null;
              session.version = "0";
              session.pending = null;
              session.brief = null;
              session.history = [];
              session.clarification = null;
              timeline = [];
              const seedText = command.source.kind === "text" ? command.source.text : command.source.kind === "document" ? command.source.text : command.source.kind === "mixed" ? command.source.text : "";
              if (seedText.trim()) {
                session.setBrief((0, intentClarifier_1.createEmptyBrief)({ goals: seedText, requirements: [seedText] }));
              }
              notify();
              await persist();
              return { ok: true };
            }
            case "openExistingForm": {
              recoverableError = null;
              workflowPhase = "understanding";
              notify();
              try {
                const record = await opts.existingForms.getByPageId(command.pageId);
                session.replaceSchema(record.schema, record.revision, "open-existing");
                session.pending = null;
                entryMode = "existing";
                formName = record.formName;
                pageId = record.pageId;
                previewTarget = "applied";
                workflowPhase = "idle";
                session.setBrief((0, intentClarifier_1.createEmptyBrief)({
                  goals: `\u6253\u5F00\u5DF2\u6709\u8868\u5355 ${record.formName}`,
                  requirements: [`page_id=${record.pageId}`]
                }));
                pushTimeline({
                  kind: "system-result",
                  resultKind: "generated",
                  body: `\u5DF2\u8F7D\u5165 ${record.formName}`
                });
                pushTimeline({
                  kind: "assistant",
                  body: `\u5DF2\u6253\u5F00\u300C${record.formName}\u300D\u3002\u544A\u8BC9\u6211\u4F60\u60F3\u6539\u4EC0\u4E48\u2014\u2014\u4F8B\u5982\u589E\u52A0\u5B57\u6BB5\u3001\u8C03\u6574\u5FC5\u586B\u3001\u6216\u8BBE\u7F6E\u663E\u9690\u8054\u52A8\u2014\u2014\u6211\u4F1A\u5148\u751F\u6210\u63D0\u6848\u4F9B\u4F60\u786E\u8BA4\u3002`
                });
                notify();
                await persist();
                return { ok: true };
              } catch (e) {
                return fail({
                  code: "OPEN_FAILED",
                  message: e?.message || "\u6253\u5F00\u8868\u5355\u5931\u8D25",
                  recoverable: true,
                  step: "openExistingForm"
                });
              }
            }
            case "describeGoal": {
              recoverableError = null;
              const text = String(command.text || "").trim();
              if (!text) {
                return fail({
                  code: "EMPTY_GOAL",
                  message: "\u8BF7\u5148\u63CF\u8FF0\u8868\u5355\u76EE\u6807",
                  recoverable: true,
                  step: "describeGoal"
                });
              }
              lastUserIntent = text;
              pushTimeline({ kind: "goal", body: text });
              workflowPhase = "understanding";
              aiRun = {
                requestId: `run_${hashText(text)}`,
                status: "running",
                phase: "understanding_intent",
                message: "\u6B63\u5728\u7406\u89E3\u4F60\u7684\u8868\u5355\u76EE\u6807\u2026"
              };
              notify();
              const s = session.snapshot();
              const fastGen = (0, fastFieldEdit_1.tryFastGenerateSchema)(text);
              let result;
              if (fastGen) {
                const requestId = `fast_gen_${hashText(text)}`;
                const items = fastGen.schema.groups[0]?.items || [];
                result = {
                  kind: "proposal",
                  brief: (0, intentClarifier_1.createEmptyBrief)({
                    goals: text,
                    requirements: [text],
                    readiness: "ready"
                  }),
                  changeSet: {
                    requestId,
                    baseVersion: "0",
                    intentSummary: fastGen.intentSummary,
                    assumptions: ["\u672C\u5730\u5FEB\u901F\u751F\u6210\uFF08\u5B57\u6BB5\u5217\u8868\u660E\u786E\uFF0C\u672A\u8C03\u7528 LLM\uFF09"],
                    operations: [],
                    riskFlags: [],
                    suggestedTests: [],
                    briefId: "",
                    idempotencyKey: requestId
                  },
                  dryRun: {
                    ok: true,
                    nextSchema: fastGen.schema,
                    diff: {
                      entries: items.map((item) => ({
                        kind: "add",
                        path: `groups[0].items.${item.key}`,
                        fieldKey: item.key
                      }))
                    },
                    risks: [],
                    errors: [],
                    appliedRequestId: requestId
                  },
                  systemRisks: [],
                  modelRiskFlags: [],
                  confidence: fastGen.confidence
                };
                aiRun = {
                  requestId: aiRun.requestId,
                  status: "running",
                  phase: "building_proposal",
                  message: "\u5DF2\u8BC6\u522B\u5B57\u6BB5\u6E05\u5355\uFF0C\u6B63\u5728\u5FEB\u901F\u751F\u6210\u2026",
                  confidence: fastGen.confidence
                };
                notify();
              } else {
                result = await opts.architect.understand({
                  text,
                  mode: "generate",
                  appliedSchema: s.schema,
                  appliedRevision: s.schema ? s.version : null,
                  brief: s.brief
                });
              }
              aiRun = {
                requestId: aiRun.requestId,
                status: result.kind === "error" ? "error" : "ok",
                phase: result.kind === "error" ? "error" : result.kind === "clarification" ? "awaiting_clarification" : "done",
                message: result.kind === "error" ? result.error?.message : result.kind === "clarification" ? "\u9700\u8981\u8865\u5145\u7EC6\u8282" : "\u76EE\u6807\u5DF2\u7406\u89E3",
                confidence: result.confidence ?? null
              };
              if (result.kind === "error") {
                return fail(result.error || {
                  code: "AI_ERROR",
                  message: "\u7406\u89E3\u9700\u6C42\u5931\u8D25",
                  recoverable: true,
                  step: "describeGoal"
                });
              }
              if (result.kind === "clarification") {
                if (result.brief)
                  session.setBrief(result.brief);
                if (result.questions) {
                  session.applyClarification({
                    kind: "clarification_required",
                    questions: result.questions,
                    brief: result.brief || session.snapshot().brief,
                    meta: {
                      requestId: aiRun.requestId,
                      promptVersion: "mem-v1",
                      model: "memory",
                      outputSchemaVersion: "v1",
                      latencyMs: 0,
                      retryCount: 0,
                      status: "ok"
                    }
                  });
                }
                workflowPhase = "clarifying";
                pushTimeline({
                  kind: "assistant",
                  body: `\u6211\u7406\u89E3\u4E86\u4F60\u7684\u76EE\u6807\uFF1A\u300C${text.slice(0, 60)}${text.length > 60 ? "\u2026" : ""}\u300D\u3002\u751F\u6210\u8868\u5355\u524D\u8FD8\u9700\u8981\u786E\u8BA4\u51E0\u4E2A\u95EE\u9898\u3002`
                });
                pushTimeline({
                  kind: "clarification",
                  questions: (result.questions || []).map((q) => q.prompt)
                });
                notify();
                await persist();
                return { ok: true };
              }
              if (result.brief)
                session.setBrief(result.brief);
              session.propose({
                changeSet: result.changeSet,
                dryRun: result.dryRun,
                systemRisks: result.systemRisks,
                modelRiskFlags: result.modelRiskFlags,
                explicitConstraintCheck: result.explicitConstraintCheck
              });
              previewTarget = "proposal";
              workflowPhase = "proposal_ready";
              if (!formName)
                formName = text.slice(0, 30);
              const addCount = (result.dryRun?.diff?.entries || []).filter((e) => e.kind === "add").length;
              const genConfidence = typeof result.confidence === "number" && Number.isFinite(result.confidence) ? result.confidence : null;
              const genHighRisk = countHighRisk(result.systemRisks || []);
              pushTimeline({
                kind: "assistant",
                body: `\u6211\u7406\u89E3\u4E86\u4F60\u7684\u9700\u6C42\uFF0C\u5DF2\u751F\u6210\u63D0\u6848\u300C${result.changeSet.intentSummary}\u300D${addCount ? `\uFF08\u7EA6 ${addCount} \u5904\u5B57\u6BB5\u53D8\u66F4\uFF09` : ""}\u3002\u8BF7\u5728\u9884\u89C8\u540E\u786E\u8BA4\u5E94\u7528\u3002`
              });
              pushTimeline({
                kind: "proposal",
                intentSummary: result.changeSet.intentSummary,
                highRisk: genHighRisk > 0
              });
              aiRun = {
                requestId: aiRun.requestId,
                status: "ok",
                phase: "done",
                message: genHighRisk > 0 ? "\u63D0\u6848\u5DF2\u5C31\u7EEA\uFF08\u542B\u9AD8\u98CE\u9669\u9879\uFF0C\u786E\u8BA4\u540E\u5E94\u7528\uFF09" : "\u63D0\u6848\u5DF2\u5C31\u7EEA\uFF0C\u8BF7\u786E\u8BA4\u540E\u5E94\u7528",
                confidence: genConfidence
              };
              notify();
              await persist();
              return { ok: true };
            }
            case "answerClarification": {
              recoverableError = null;
              const brief = session.answerQuestions(command.answers);
              const allowDefaults = Object.values(command.answers || {}).some((v) => /采用建议|默认/.test(String(v)));
              if (allowDefaults) {
                const next = {
                  ...brief,
                  assumptions: [
                    .../* @__PURE__ */ new Set([...brief.assumptions || [], "\u7528\u6237\u5141\u8BB8\u91C7\u7528\u5EFA\u8BAE\u9ED8\u8BA4\u679A\u4E3E\u503C"])
                  ]
                };
                session.setBrief(next);
              }
              const answeredText = Object.values(command.answers).join("\uFF1B");
              pushTimeline({
                kind: "assistant",
                body: `\u5DF2\u8BB0\u5F55\u4F60\u7684\u56DE\u7B54\uFF1A${answeredText}`
              });
              const latest = session.snapshot().brief;
              const remaining = (latest.unresolvedQuestions || []).filter((q) => !(latest.answers || {})[q.id]);
              if (remaining.length > 0) {
                workflowPhase = "clarifying";
                aiRun = {
                  requestId: aiRun?.requestId || `run_${Date.now().toString(36)}`,
                  status: "ok",
                  phase: "awaiting_clarification",
                  message: `\u8FD8\u9700\u786E\u8BA4 ${remaining.length} \u4E2A\u95EE\u9898`
                };
                pushTimeline({
                  kind: "assistant",
                  body: `\u8FD8\u6709 ${remaining.length} \u4E2A\u7EC6\u8282\u9700\u8981\u786E\u8BA4\u3002`
                });
                notify();
                await persist();
                return { ok: true };
              }
              const intent = lastUserIntent || String(latest.goals || Object.values(command.answers).join(" "));
              if (session.snapshot().schema) {
                return dispatch({ type: "requestRevision", text: intent });
              }
              return dispatch({ type: "describeGoal", text: intent });
            }
            case "requestRevision": {
              recoverableError = null;
              const text = String(command.text || "").trim();
              if (!text) {
                return fail({
                  code: "EMPTY_REVISION",
                  message: "\u8BF7\u63CF\u8FF0\u8981\u4FEE\u6539\u7684\u5185\u5BB9",
                  recoverable: true,
                  step: "requestRevision"
                });
              }
              const s = session.snapshot();
              if (!s.schema) {
                return fail({
                  code: "NO_APPLIED",
                  message: "\u5F53\u524D\u6CA1\u6709\u5DF2\u5E94\u7528\u8868\u5355",
                  recoverable: true,
                  step: "requestRevision"
                });
              }
              lastUserIntent = text;
              pushTimeline({ kind: "goal", body: text });
              const groupCount = (s.schema.groups || []).length;
              const fieldCount = (s.schema.groups || []).reduce((n, g) => n + (g.items || []).length, 0);
              pushTimeline({
                kind: "assistant",
                body: `\u5148\u5BF9\u9F50\u5F53\u524D\u8868\u5355\uFF1A${groupCount} \u4E2A\u5206\u7EC4\u3001${fieldCount} \u4E2A\u5B57\u6BB5\u3002\u63A5\u4E0B\u6765\u7406\u89E3\u4F60\u7684\u4FEE\u6539\u610F\u56FE\u3002`
              });
              workflowPhase = "proposing";
              const runId = `run_${hashText(text)}`;
              aiRun = {
                requestId: runId,
                status: "running",
                phase: "reading_schema",
                message: "\u6B63\u5728\u9605\u8BFB\u5F53\u524D\u8868\u5355\u7ED3\u6784\u2026"
              };
              notify();
              await new Promise((r) => setTimeout(r, 16));
              const fastHit = (0, fastFieldEdit_1.tryParseFastFieldEdit)(s.schema, text, s.version);
              let result;
              if (fastHit) {
                if (fastHit.kind === "clarification") {
                  result = (0, fastFieldEdit_1.fastClarificationToUnderstandResult)(fastHit, s.brief);
                } else {
                  aiRun = {
                    requestId: runId,
                    status: "running",
                    phase: "building_proposal",
                    message: `\u8BC6\u522B\u4E3A\u5B57\u6BB5\u64CD\u4F5C\uFF1A${fastHit.intentSummary}`,
                    confidence: fastHit.confidence
                  };
                  notify();
                  result = (0, fastFieldEdit_1.fastEditToUnderstandResult)(fastHit, s.brief);
                }
              } else {
                aiRun = {
                  requestId: runId,
                  status: "running",
                  phase: "understanding_intent",
                  message: "\u6B63\u5728\u7406\u89E3\u4F60\u7684\u4FEE\u6539\u610F\u56FE\u2026"
                };
                notify();
                result = await opts.architect.understand({
                  text,
                  mode: "edit",
                  appliedSchema: s.schema,
                  appliedRevision: s.version,
                  brief: s.brief
                });
              }
              if (result.kind === "error") {
                aiRun = {
                  requestId: runId,
                  status: "error",
                  phase: "error",
                  message: result.error?.message || "\u751F\u6210\u4FEE\u6539\u63D0\u6848\u5931\u8D25"
                };
                notify();
                return fail(result.error || {
                  code: "AI_ERROR",
                  message: "\u751F\u6210\u4FEE\u6539\u63D0\u6848\u5931\u8D25",
                  recoverable: true,
                  step: "requestRevision"
                });
              }
              if (result.kind === "clarification") {
                if (result.brief)
                  session.setBrief(result.brief);
                if (result.questions) {
                  session.applyClarification({
                    kind: "clarification_required",
                    questions: result.questions,
                    brief: result.brief || session.snapshot().brief,
                    meta: {
                      requestId: runId,
                      promptVersion: "mem-v1",
                      model: "memory",
                      outputSchemaVersion: "v1",
                      latencyMs: 0,
                      retryCount: 0,
                      status: "ok"
                    }
                  });
                }
                workflowPhase = "clarifying";
                aiRun = {
                  requestId: runId,
                  status: "ok",
                  phase: "awaiting_clarification",
                  message: "\u9700\u8981\u4F60\u8865\u5145\u7EC6\u8282\u540E\u624D\u80FD\u7EE7\u7EED",
                  confidence: result.confidence ?? 0.2
                };
                const prompts = (result.questions || []).map((q) => q.prompt);
                pushTimeline({
                  kind: "assistant",
                  body: `\u6211\u7406\u89E3\u4E86\u300C${text.slice(0, 48)}${text.length > 48 ? "\u2026" : ""}\u300D\uFF0C\u4F46\u8FD8\u6709\u4E0D\u6E05\u695A\u7684\u5730\u65B9\u2014\u2014\u6211\u4EEC\u4E00\u6B21\u786E\u8BA4\u4E00\u4E2A\u95EE\u9898\u3002`
                });
                pushTimeline({
                  kind: "clarification",
                  questions: prompts.slice(0, 1)
                });
                notify();
                await persist();
                return { ok: true };
              }
              aiRun = {
                requestId: runId,
                status: "running",
                phase: "building_proposal",
                message: "\u6B63\u5728\u6574\u7406\u4FEE\u6539\u63D0\u6848\u2026",
                confidence: result.confidence ?? null
              };
              notify();
              session.propose({
                changeSet: result.changeSet,
                dryRun: result.dryRun,
                systemRisks: result.systemRisks,
                modelRiskFlags: result.modelRiskFlags,
                explicitConstraintCheck: result.explicitConstraintCheck
              });
              previewTarget = "proposal";
              workflowPhase = "proposal_ready";
              const highRiskCount = countHighRisk([
                ...result.systemRisks || [],
                ...result.dryRun?.risks || []
              ]);
              const hasConfidence = typeof result.confidence === "number" && Number.isFinite(result.confidence);
              const confidence = hasConfidence ? result.confidence : 0.55;
              pushTimeline({
                kind: "assistant",
                body: `\u5DF2\u6839\u636E\u4F60\u7684\u63CF\u8FF0\u751F\u6210\u4FEE\u6539\u63D0\u6848\u300C${result.changeSet.intentSummary}\u300D\uFF08\u7F6E\u4FE1\u5EA6 ${Math.round(confidence * 100)}%\uFF09\u3002`
              });
              pushTimeline({
                kind: "proposal",
                intentSummary: result.changeSet.intentSummary,
                highRisk: highRiskCount > 0
              });
              aiRun = {
                requestId: runId,
                status: "ok",
                phase: "done",
                message: highRiskCount > 0 ? "\u63D0\u6848\u5DF2\u5C31\u7EEA\uFF08\u542B\u9AD8\u98CE\u9669\u9879\uFF0C\u786E\u8BA4\u540E\u5E94\u7528\uFF09" : "\u63D0\u6848\u5DF2\u5C31\u7EEA\uFF0C\u8BF7\u786E\u8BA4\u540E\u5E94\u7528",
                confidence
              };
              notify();
              await persist();
              return { ok: true };
            }
            case "switchPreviewVersion": {
              if (command.target === "proposal" && !session.snapshot().pending) {
                return fail({
                  code: "NO_PENDING",
                  message: "\u5F53\u524D\u6CA1\u6709\u63D0\u6848\u53EF\u9884\u89C8",
                  recoverable: true,
                  step: "switchPreviewVersion"
                });
              }
              previewTarget = command.target;
              notify();
              await persist();
              return { ok: true };
            }
            case "applyProposal": {
              recoverableError = null;
              const pending = session.snapshot().pending;
              if (!pending) {
                return fail({
                  code: "NO_PENDING",
                  message: "\u6CA1\u6709\u5F85\u5E94\u7528\u63D0\u6848",
                  recoverable: true,
                  step: "applyProposal"
                });
              }
              const currentRev = session.snapshot().version;
              if (session.snapshot().schema && pending.changeSet.baseVersion && pending.changeSet.baseVersion !== currentRev) {
                return fail({
                  code: "STALE_REVISION",
                  message: `\u63D0\u6848\u57FA\u4E8E\u7248\u672C ${pending.changeSet.baseVersion}\uFF0C\u5F53\u524D\u4E3A ${currentRev}\uFF0C\u8BF7\u91CD\u65B0\u751F\u6210\u63D0\u6848`,
                  recoverable: true,
                  step: "applyProposal"
                });
              }
              workflowPhase = "applying";
              notify();
              const applied = originalApply({ confirmHighRisk: command.confirmHighRisk });
              if (!applied.ok) {
                if (applied.requiresConfirm) {
                  workflowPhase = "proposal_ready";
                  notify();
                  return {
                    ok: false,
                    requiresConfirm: true,
                    error: applied.error || "HIGH_RISK_CONFIRM_REQUIRED",
                    code: "HIGH_RISK_CONFIRM_REQUIRED"
                  };
                }
                return fail({
                  code: applied.error || "APPLY_FAILED",
                  message: applied.error || "\u5E94\u7528\u5931\u8D25",
                  recoverable: true,
                  step: "applyProposal"
                });
              }
              syncSeenFromPending();
              if (pending.changeSet.requestId)
                seenMirror.add(pending.changeSet.requestId);
              if (pending.changeSet.idempotencyKey)
                seenMirror.add(pending.changeSet.idempotencyKey);
              previewTarget = "applied";
              workflowPhase = "idle";
              pushTimeline({ kind: "system-result", resultKind: "applied", body: "\u5DF2\u5E94\u7528\u63D0\u6848" });
              notify();
              await persist();
              return { ok: true };
            }
            case "discardProposal": {
              session.rejectPending();
              previewTarget = entryMode === "new" && !session.snapshot().schema ? "proposal" : "applied";
              workflowPhase = session.snapshot().schema ? "idle" : "understanding";
              recoverableError = null;
              pushTimeline({ kind: "system-result", resultKind: "rejected", body: "\u5DF2\u653E\u5F03\u63D0\u6848" });
              notify();
              await persist();
              return { ok: true };
            }
            case "retryFailedStep": {
              if (!lastFailedCommand) {
                return fail({
                  code: "NOTHING_TO_RETRY",
                  message: "\u6CA1\u6709\u53EF\u91CD\u8BD5\u7684\u6B65\u9AA4",
                  recoverable: false,
                  step: "retryFailedStep"
                });
              }
              const retryCmd = lastFailedCommand;
              lastFailedCommand = null;
              recoverableError = null;
              return dispatch(retryCmd);
            }
            case "openReview": {
              if (!session.snapshot().pending) {
                return fail({
                  code: "NO_PENDING",
                  message: "\u5F53\u524D\u6CA1\u6709\u63D0\u6848\u53EF\u5BA1\u9605",
                  recoverable: true,
                  step: "openReview"
                });
              }
              workspaceMode = "review";
              if (previewTarget !== "proposal")
                previewTarget = "proposal";
              recoverableError = null;
              notify();
              await persist();
              return { ok: true };
            }
            case "openTest": {
              if (!session.snapshot().schema) {
                return fail({
                  code: "NO_APPLIED",
                  message: "\u8BF7\u5148\u8F7D\u5165\u6216\u5E94\u7528\u4E00\u4E2A\u8868\u5355\u540E\u518D\u8FDB\u5165\u6D4B\u8BD5",
                  recoverable: true,
                  step: "openTest"
                });
              }
              workspaceMode = "test";
              recoverableError = null;
              notify();
              await persist();
              return { ok: true };
            }
            case "backToAuthor": {
              workspaceMode = "author";
              recoverableError = null;
              notify();
              await persist();
              return { ok: true };
            }
            case "setAuthorInteractionMode": {
              authorInteractionMode = command.mode;
              notify();
              await persist();
              return { ok: true };
            }
            case "startBlankDraft": {
              const blank = {
                version: "1",
                groups: [{ key: "g_main", title: "\u8868\u5355", items: [] }],
                apis: []
              };
              session.replaceSchema(blank, "1", "blank");
              session.setAuthoringMeta((0, draftCommands_1.createEmptyAuthoringMeta)());
              formName = command.formName || "\u672A\u547D\u540D\u8868\u5355";
              entryMode = "new";
              workflowPhase = "idle";
              workspaceMode = "author";
              previewTarget = "applied";
              recoverableError = null;
              notify();
              await persist();
              return { ok: true };
            }
            case "renameForm": {
              const name = command.name.trim();
              if (!name || name.length > 100) {
                return fail({
                  code: "FORM_NAME_INVALID",
                  message: "\u8868\u5355\u540D\u79F0\u9700\u4E3A 1 \u81F3 100 \u4E2A\u5B57\u7B26",
                  recoverable: true,
                  step: "renameForm"
                });
              }
              formName = name;
              notify();
              await persist();
              return { ok: true };
            }
            case "insertCatalogEntry":
            case "patchField":
            case "patchGroup":
            case "removeField":
            case "reorder":
            case "addGroup":
            case "addField": {
              if (authoringAuthority === "cfm") {
                return fail({
                  code: "CFM_AUTHORITY_NO_SCHEMA_WRITE",
                  message: "CFM \u4E3A\u4F5C\u8005\u6743\u5A01\u65F6\u7981\u6B62\u76F4\u63A5\u5199\u5165 FormSchema\uFF08\u9632\u53CC\u5199\uFF09",
                  recoverable: true,
                  step: command.type
                });
              }
              const draftCommand = command.type === "insertCatalogEntry" ? {
                type: "insertCatalogEntry",
                catalog: {
                  catalogId: command.catalogId,
                  catalogVersion: command.catalogVersion
                },
                params: command.params,
                targetGroupKey: command.targetGroupKey,
                omitPreferredKeys: command.omitPreferredKeys
              } : command;
              const result = session.dispatchDraft(draftCommand);
              if (!result.ok) {
                return fail({
                  code: result.code,
                  message: result.message,
                  recoverable: true,
                  step: command.type
                });
              }
              if (entryMode === "entry") {
                entryMode = "new";
                workflowPhase = "idle";
              }
              previewTarget = "applied";
              notify();
              await persist();
              return { ok: true };
            }
            case "adoptAuthoringSurface": {
              const beforeSession = session.snapshot();
              const before = {
                authoringAuthority,
                isolationReason,
                importDiagnostics,
                cfmAuthoringExport,
                formName,
                entryMode,
                workflowPhase,
                workspaceMode,
                previewTarget,
                recoverableError
              };
              try {
                authoringAuthority = command.authority;
                isolationReason = command.isolationReason;
                importDiagnostics = command.diagnostics ? clone(command.diagnostics) : [];
                cfmAuthoringExport = command.authority === "cfm" && command.cfmAuthoringExport ? clone(command.cfmAuthoringExport) : void 0;
                session.replaceSchema(command.schema, command.revision, `adopt-${command.authority}`);
                if (command.formName)
                  formName = command.formName;
                if (entryMode === "entry")
                  entryMode = command.authority === "legacy-compat" ? "existing" : "new";
                workflowPhase = "idle";
                workspaceMode = "author";
                previewTarget = "applied";
                recoverableError = null;
                await persist();
                notify();
                return { ok: true };
              } catch (error) {
                session.restoreSchemaSnapshot(beforeSession);
                ({
                  authoringAuthority,
                  isolationReason,
                  importDiagnostics,
                  cfmAuthoringExport,
                  formName,
                  entryMode,
                  workflowPhase,
                  workspaceMode,
                  previewTarget,
                  recoverableError
                } = before);
                return fail({ code: "PERSIST_FAILED", message: error instanceof Error ? error.message : "\u4FDD\u5B58\u5931\u8D25\uFF0C\u539F\u8868\u5355\u5DF2\u4FDD\u7559", recoverable: true, step: command.type });
              }
            }
            case "mirrorCfmProposal": {
              if (authoringAuthority !== "cfm") {
                return fail({
                  code: "NOT_CFM_AUTHORITY",
                  message: "\u4EC5 CFM \u6743\u5A01\u8868\u5355\u53EF\u955C\u50CF CFM \u63D0\u6848",
                  recoverable: true,
                  step: "mirrorCfmProposal"
                });
              }
              if (command.cfmAuthoringExport) {
                cfmAuthoringExport = clone(command.cfmAuthoringExport);
              }
              if (command.pending) {
                session.propose({
                  changeSet: command.pending.changeSet,
                  dryRun: command.pending.dryRun,
                  systemRisks: command.pending.systemRisks,
                  modelRiskFlags: command.pending.modelRiskFlags,
                  explicitConstraintCheck: command.pending.explicitConstraintCheck
                });
                const meta = session.getAuthoringMeta();
                if (command.pending.suggestionStatus === "stale") {
                  ;
                  session.pending = {
                    ...session.snapshot().pending,
                    suggestionStatus: "stale"
                  };
                }
                workflowPhase = command.workflowPhase || "proposal_ready";
                previewTarget = "proposal";
              } else {
                session.rejectPending();
                workflowPhase = command.workflowPhase || "idle";
                previewTarget = "applied";
              }
              notify();
              await persist();
              return { ok: true };
            }
            case "undoDraft": {
              const undid = session.undo();
              if (!undid.ok) {
                return fail({
                  code: undid.error || "UNDO_FAILED",
                  message: undid.error || "\u65E0\u6CD5\u64A4\u9500",
                  recoverable: true,
                  step: "undoDraft"
                });
              }
              notify();
              await persist();
              return { ok: true };
            }
            case "returnToEntry": {
              entryMode = "entry";
              workspaceMode = "author";
              workflowPhase = "entry";
              previewTarget = "applied";
              aiRun = null;
              recoverableError = null;
              authoringAuthority = null;
              isolationReason = void 0;
              importDiagnostics = [];
              cfmAuthoringExport = void 0;
              session.pending = null;
              session.clarification = null;
              notify();
              await persist();
              return { ok: true };
            }
            default: {
              const _exhaustive = command;
              return fail({
                code: "UNKNOWN_COMMAND",
                message: `\u672A\u77E5\u547D\u4EE4 ${_exhaustive.type}`,
                recoverable: false
              });
            }
          }
        } catch (e) {
          return fail({
            code: "UNEXPECTED",
            message: e?.message || "\u672A\u77E5\u9519\u8BEF",
            recoverable: true,
            step: command.type
          });
        }
      };
      const controller = {
        snapshot,
        dispatch,
        subscribe(listener) {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        async hydrate() {
          const state = await opts.repository.load(opts.workspaceId);
          if (!state || state.formatVersion !== PERSIST_FORMAT)
            return;
          session.schema = null;
          session.version = "0";
          session.pending = null;
          session.brief = null;
          session.history = [];
          session.clarification = null;
          session.seenRequestIds = new Set(state.seenRequestIds || []);
          hydrateFromState(state);
          for (const id of state.seenRequestIds || []) {
            ;
            session.seenRequestIds.add(id);
          }
          notify();
        },
        forceStaleRevision(rev) {
          ;
          session.version = rev;
          if (session.schema) {
            ;
            session.schema = { ...session.schema, version: rev };
          }
          notify();
        },
        _setPending(pending) {
          session.propose({
            changeSet: pending.changeSet,
            dryRun: pending.dryRun,
            systemRisks: pending.systemRisks,
            modelRiskFlags: pending.modelRiskFlags,
            explicitConstraintCheck: pending.explicitConstraintCheck
          });
          notify();
        }
      };
      const persistWithSeen = async () => {
        const s = session.snapshot();
        const seenIds = Array.from(session.seenRequestIds || seenMirror);
        const state = {
          formatVersion: PERSIST_FORMAT,
          entryMode,
          workflowPhase,
          workspaceMode,
          formName,
          formBrief: s.brief,
          appliedSchema: s.schema,
          appliedRevision: s.schema ? s.version : null,
          pendingProposal: s.pending,
          previewTarget,
          timeline: clone(timeline),
          locale,
          seenRequestIds: seenIds,
          authoringAuthority,
          isolationReason,
          importDiagnostics: importDiagnostics.length ? clone(importDiagnostics) : void 0,
          cfmAuthoringExport: cfmAuthoringExport ? clone(cfmAuthoringExport) : void 0
        };
        await opts.repository.save(opts.workspaceId, state);
      };
      const _dispatch = controller.dispatch;
      controller.dispatch = async (command) => {
        const result = await _dispatch(command);
        try {
          await persistWithSeen();
        } catch {
        }
        return result;
      };
      return controller;
    }
  }
});

// dist/studio/catalog/index.js
var require_catalog = __commonJS({
  "dist/studio/catalog/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.previewCatalogInsert = exports2.findOriginForKey = exports2.instantiateCatalogEntry = exports2.persistCatalogStatusOverlay = exports2.hydrateCatalogStatusFromStorage = exports2.commitCatalogStatus = exports2.transitionCatalogStatus = exports2.clearLocalDraftEntriesForTests = exports2.upsertLocalDraftEntry = exports2.listLocalDraftEntries = exports2.searchCatalog = exports2.getCatalogEntry = exports2.allCatalogEntries = exports2.getBuiltinCatalog = void 0;
    var search_1 = require_search();
    Object.defineProperty(exports2, "getBuiltinCatalog", { enumerable: true, get: function() {
      return search_1.getBuiltinCatalog;
    } });
    Object.defineProperty(exports2, "allCatalogEntries", { enumerable: true, get: function() {
      return search_1.allCatalogEntries;
    } });
    Object.defineProperty(exports2, "getCatalogEntry", { enumerable: true, get: function() {
      return search_1.getCatalogEntry;
    } });
    Object.defineProperty(exports2, "searchCatalog", { enumerable: true, get: function() {
      return search_1.searchCatalog;
    } });
    Object.defineProperty(exports2, "listLocalDraftEntries", { enumerable: true, get: function() {
      return search_1.listLocalDraftEntries;
    } });
    Object.defineProperty(exports2, "upsertLocalDraftEntry", { enumerable: true, get: function() {
      return search_1.upsertLocalDraftEntry;
    } });
    Object.defineProperty(exports2, "clearLocalDraftEntriesForTests", { enumerable: true, get: function() {
      return search_1.clearLocalDraftEntriesForTests;
    } });
    Object.defineProperty(exports2, "transitionCatalogStatus", { enumerable: true, get: function() {
      return search_1.transitionCatalogStatus;
    } });
    Object.defineProperty(exports2, "commitCatalogStatus", { enumerable: true, get: function() {
      return search_1.commitCatalogStatus;
    } });
    Object.defineProperty(exports2, "hydrateCatalogStatusFromStorage", { enumerable: true, get: function() {
      return search_1.hydrateCatalogStatusFromStorage;
    } });
    Object.defineProperty(exports2, "persistCatalogStatusOverlay", { enumerable: true, get: function() {
      return search_1.persistCatalogStatusOverlay;
    } });
    var instantiate_1 = require_instantiate();
    Object.defineProperty(exports2, "instantiateCatalogEntry", { enumerable: true, get: function() {
      return instantiate_1.instantiateCatalogEntry;
    } });
    Object.defineProperty(exports2, "findOriginForKey", { enumerable: true, get: function() {
      return instantiate_1.findOriginForKey;
    } });
    Object.defineProperty(exports2, "previewCatalogInsert", { enumerable: true, get: function() {
      return instantiate_1.previewCatalogInsert;
    } });
  }
});

// dist/studio/semanticProbe.js
var require_semanticProbe = __commonJS({
  "dist/studio/semanticProbe.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.runInstantSemanticProbe = runInstantSemanticProbe;
    var workspaceSession_1 = require_workspaceSession();
    async function runInstantSemanticProbe(input) {
      const previous = input.previousValues || {};
      const { core, retained } = (0, workspaceSession_1.rebuildFormCoreWithValues)(input.schema, previous);
      await (0, workspaceSession_1.initCoreWithTrialValues)(core, retained.values);
      for (const change of input.changes || []) {
        core.setControlData(change.key, change.value, {
          eventType: change.eventType || "blur"
        });
      }
      let collected;
      let collectError;
      if (input.collect) {
        const hasError = core.validateAll();
        if (hasError) {
          collectError = "validateAll reported errors";
        }
        try {
          collected = core.collectFormData();
        } catch (e) {
          collectError = e?.message || String(e);
        }
      }
      const fields = [];
      const visibleKeys = [];
      const validationErrors = [];
      for (const [key, field] of Object.entries(core.fields || {})) {
        const f = field;
        const snap = {
          key,
          value: f?.value,
          visible: f?.visible !== false,
          disabled: f?.disabled === true,
          errMsg: f?.errMsg || void 0
        };
        fields.push(snap);
        if (snap.visible)
          visibleKeys.push(key);
        if (snap.errMsg)
          validationErrors.push({ key, message: String(snap.errMsg) });
      }
      if (collectError && !validationErrors.some((e) => e.key === "_collect")) {
        validationErrors.push({ key: "_collect", message: collectError });
      }
      return {
        ok: validationErrors.length === 0,
        retainedValues: retained.values,
        discardedKeys: retained.discardedKeys,
        fields,
        visibleKeys,
        validationErrors,
        collected,
        collectError,
        layer: "instant-semantic",
        engine: "FormCore",
        expressionTrust: "untrusted",
        expressionDialect: "safe-v1"
      };
    }
  }
});

// dist/studio/scenarioRunner.js
var require_scenarioRunner = __commonJS({
  "dist/studio/scenarioRunner.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.runFormScenario = runFormScenario;
    exports2.runFormScenarios = runFormScenarios;
    var workspaceSession_1 = require_workspaceSession();
    function fieldOf(core, key) {
      return core?.fields?.[key];
    }
    function evaluateAssertion(core, assertion, validationErrors, collectError) {
      switch (assertion.type) {
        case "visible": {
          const f = fieldOf(core, assertion.fieldKey);
          const pass = Boolean(f) && f.visible !== false;
          return {
            assertion,
            pass,
            detail: pass ? `${assertion.fieldKey} \u53EF\u89C1` : `${assertion.fieldKey} \u5E94\u4E3A\u53EF\u89C1\uFF0C\u5B9E\u9645 ${f ? "\u9690\u85CF" : "\u4E0D\u5B58\u5728"}`
          };
        }
        case "hidden": {
          const f = fieldOf(core, assertion.fieldKey);
          const pass = !f || f.visible === false;
          return {
            assertion,
            pass,
            detail: pass ? `${assertion.fieldKey} \u9690\u85CF` : `${assertion.fieldKey} \u5E94\u9690\u85CF\uFF0C\u5B9E\u9645\u53EF\u89C1`
          };
        }
        case "fieldError": {
          const err = validationErrors.find((e) => e.key === assertion.fieldKey);
          const pass = Boolean(err && (!assertion.messageIncludes || String(err.message).includes(assertion.messageIncludes)));
          return {
            assertion,
            pass,
            detail: pass ? `${assertion.fieldKey} \u6709\u9884\u671F\u9519\u8BEF` : `${assertion.fieldKey} \u7F3A\u5C11\u9884\u671F\u6821\u9A8C\u9519\u8BEF`
          };
        }
        case "noFieldError": {
          const err = validationErrors.find((e) => e.key === assertion.fieldKey);
          const pass = !err;
          return {
            assertion,
            pass,
            detail: pass ? `${assertion.fieldKey} \u65E0\u9519\u8BEF` : `${assertion.fieldKey} \u4ECD\u6709\u9519\u8BEF\uFF1A${err?.message}`
          };
        }
        case "submitBlocked": {
          const pass = Boolean(collectError) || validationErrors.length > 0;
          return {
            assertion,
            pass,
            detail: pass ? "\u63D0\u4EA4\u88AB\u963B\u6B62\uFF08\u6821\u9A8C\u672A\u901A\u8FC7\uFF09" : "\u9884\u671F\u63D0\u4EA4\u5E94\u88AB\u963B\u6B62\uFF0C\u4F46\u6821\u9A8C\u5DF2\u901A\u8FC7"
          };
        }
        case "submitReady": {
          const pass = !collectError && validationErrors.length === 0;
          return {
            assertion,
            pass,
            detail: pass ? "\u63D0\u4EA4\u5C31\u7EEA\uFF08\u53EF\u89C1\u5B57\u6BB5\u6821\u9A8C\u901A\u8FC7\uFF09" : `\u63D0\u4EA4\u672A\u5C31\u7EEA\uFF1A${collectError || validationErrors.map((e) => e.message).join("\uFF1B")}`
          };
        }
        default: {
          const _x = assertion;
          return { assertion: _x, pass: false, detail: "\u672A\u77E5\u65AD\u8A00" };
        }
      }
    }
    async function runFormScenario(schema, scenario) {
      const { core } = (0, workspaceSession_1.rebuildFormCoreWithValues)(schema, {});
      let stubbedFetches = 0;
      if (typeof core.on === "function") {
        ;
        core.on("fetchAPI", async (payload) => {
          stubbedFetches += 1;
          const apiId = payload?.api?.id || payload?.apiId || "";
          if (String(apiId).includes("employment")) {
            return { companyName: { name: "\u6F14\u793A\u79D1\u6280\u6709\u9650\u516C\u53F8", creditCode: "91110000MA0000000X" } };
          }
          if (String(apiId).includes("search")) {
            return { list: [{ name: "\u6F14\u793A\u79D1\u6280\u6709\u9650\u516C\u53F8", creditCode: "91110000MA0000000X" }] };
          }
          if (String(apiId).includes("submit")) {
            throw new Error("\u6C99\u7BB1\u7981\u6B62\u771F\u5B9E\u63D0\u4EA4");
          }
          return {};
        });
      }
      await (0, workspaceSession_1.initCoreWithTrialValues)(core, {});
      for (const step of scenario.steps) {
        core.setControlData(step.fieldKey, step.value, {
          eventType: step.eventType || "blur"
        });
        if (typeof core.flushAsync === "function") {
          await core.flushAsync();
        }
      }
      const hasValidateErrors = typeof core.validateAll === "function" ? core.validateAll() : false;
      let collectError;
      try {
        core.collectFormData();
      } catch (e) {
        collectError = e?.message || String(e);
      }
      if (hasValidateErrors && !collectError) {
        collectError = "validateAll reported errors";
      }
      const visibleKeys = [];
      const validationErrors = [];
      for (const [key, field] of Object.entries(core.fields || {})) {
        const f = field;
        if (f?.visible !== false)
          visibleKeys.push(key);
        if (f?.errMsg)
          validationErrors.push({ key, message: String(f.errMsg) });
      }
      if (collectError && !validationErrors.some((e) => e.key === "_collect")) {
        validationErrors.push({ key: "_collect", message: collectError });
      }
      const assertionResults = scenario.assertions.map((a) => evaluateAssertion(core, a, validationErrors, collectError));
      const ok = assertionResults.every((r) => r.pass);
      return {
        scenarioId: scenario.id,
        ok,
        assertionResults,
        visibleKeys,
        validationErrors,
        sandboxed: true,
        stubbedFetches
      };
    }
    async function runFormScenarios(schema, scenarios) {
      const results = [];
      for (const s of scenarios) {
        results.push(await runFormScenario(schema, s));
      }
      return results;
    }
  }
});

// dist/studio/index.js
var require_studio = __commonJS({
  "dist/studio/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.runFormScenarios = exports2.runFormScenario = exports2.runInstantSemanticProbe = exports2.previewCatalogInsert = exports2.instantiateCatalogEntry = exports2.persistCatalogStatusOverlay = exports2.hydrateCatalogStatusFromStorage = exports2.commitCatalogStatus = exports2.transitionCatalogStatus = exports2.clearLocalDraftEntriesForTests = exports2.upsertLocalDraftEntry = exports2.listLocalDraftEntries = exports2.getCatalogEntry = exports2.searchCatalog = exports2.getBuiltinCatalog = exports2.findFieldCandidates = exports2.fastEditToUnderstandResult = exports2.tryFastGenerateSchema = exports2.tryParseFastFieldEdit = exports2.createMemoryWorkspaceRepository = exports2.createMemoryArchitectPort = exports2.createWorkspaceController = exports2.initCoreWithTrialValues = exports2.pickCompatibleTrialValues = exports2.rebuildFormCoreWithValues = exports2.WorkspaceSession = void 0;
    var workspaceSession_1 = require_workspaceSession();
    Object.defineProperty(exports2, "WorkspaceSession", { enumerable: true, get: function() {
      return workspaceSession_1.WorkspaceSession;
    } });
    Object.defineProperty(exports2, "rebuildFormCoreWithValues", { enumerable: true, get: function() {
      return workspaceSession_1.rebuildFormCoreWithValues;
    } });
    Object.defineProperty(exports2, "pickCompatibleTrialValues", { enumerable: true, get: function() {
      return workspaceSession_1.pickCompatibleTrialValues;
    } });
    Object.defineProperty(exports2, "initCoreWithTrialValues", { enumerable: true, get: function() {
      return workspaceSession_1.initCoreWithTrialValues;
    } });
    var workspaceController_1 = require_workspaceController();
    Object.defineProperty(exports2, "createWorkspaceController", { enumerable: true, get: function() {
      return workspaceController_1.createWorkspaceController;
    } });
    Object.defineProperty(exports2, "createMemoryArchitectPort", { enumerable: true, get: function() {
      return workspaceController_1.createMemoryArchitectPort;
    } });
    Object.defineProperty(exports2, "createMemoryWorkspaceRepository", { enumerable: true, get: function() {
      return workspaceController_1.createMemoryWorkspaceRepository;
    } });
    var fastFieldEdit_1 = require_fastFieldEdit();
    Object.defineProperty(exports2, "tryParseFastFieldEdit", { enumerable: true, get: function() {
      return fastFieldEdit_1.tryParseFastFieldEdit;
    } });
    Object.defineProperty(exports2, "tryFastGenerateSchema", { enumerable: true, get: function() {
      return fastFieldEdit_1.tryFastGenerateSchema;
    } });
    Object.defineProperty(exports2, "fastEditToUnderstandResult", { enumerable: true, get: function() {
      return fastFieldEdit_1.fastEditToUnderstandResult;
    } });
    Object.defineProperty(exports2, "findFieldCandidates", { enumerable: true, get: function() {
      return fastFieldEdit_1.findFieldCandidates;
    } });
    var catalog_1 = require_catalog();
    Object.defineProperty(exports2, "getBuiltinCatalog", { enumerable: true, get: function() {
      return catalog_1.getBuiltinCatalog;
    } });
    Object.defineProperty(exports2, "searchCatalog", { enumerable: true, get: function() {
      return catalog_1.searchCatalog;
    } });
    Object.defineProperty(exports2, "getCatalogEntry", { enumerable: true, get: function() {
      return catalog_1.getCatalogEntry;
    } });
    Object.defineProperty(exports2, "listLocalDraftEntries", { enumerable: true, get: function() {
      return catalog_1.listLocalDraftEntries;
    } });
    Object.defineProperty(exports2, "upsertLocalDraftEntry", { enumerable: true, get: function() {
      return catalog_1.upsertLocalDraftEntry;
    } });
    Object.defineProperty(exports2, "clearLocalDraftEntriesForTests", { enumerable: true, get: function() {
      return catalog_1.clearLocalDraftEntriesForTests;
    } });
    Object.defineProperty(exports2, "transitionCatalogStatus", { enumerable: true, get: function() {
      return catalog_1.transitionCatalogStatus;
    } });
    Object.defineProperty(exports2, "commitCatalogStatus", { enumerable: true, get: function() {
      return catalog_1.commitCatalogStatus;
    } });
    Object.defineProperty(exports2, "hydrateCatalogStatusFromStorage", { enumerable: true, get: function() {
      return catalog_1.hydrateCatalogStatusFromStorage;
    } });
    Object.defineProperty(exports2, "persistCatalogStatusOverlay", { enumerable: true, get: function() {
      return catalog_1.persistCatalogStatusOverlay;
    } });
    Object.defineProperty(exports2, "instantiateCatalogEntry", { enumerable: true, get: function() {
      return catalog_1.instantiateCatalogEntry;
    } });
    Object.defineProperty(exports2, "previewCatalogInsert", { enumerable: true, get: function() {
      return catalog_1.previewCatalogInsert;
    } });
    var semanticProbe_1 = require_semanticProbe();
    Object.defineProperty(exports2, "runInstantSemanticProbe", { enumerable: true, get: function() {
      return semanticProbe_1.runInstantSemanticProbe;
    } });
    var scenarioRunner_1 = require_scenarioRunner();
    Object.defineProperty(exports2, "runFormScenario", { enumerable: true, get: function() {
      return scenarioRunner_1.runFormScenario;
    } });
    Object.defineProperty(exports2, "runFormScenarios", { enumerable: true, get: function() {
      return scenarioRunner_1.runFormScenarios;
    } });
  }
});

// dist/import/sanitizeImportedSchema.js
var require_sanitizeImportedSchema = __commonJS({
  "dist/import/sanitizeImportedSchema.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.sanitizeImportedSchema = sanitizeImportedSchema;
    exports2.buildDxImportReport = buildDxImportReport;
    var expression_1 = require_expression();
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function setByPath(schema, path2, value) {
      const parts = path2.replace(/\[(\d+)\]/g, ".$1").split(".");
      let cur = schema;
      for (let i = 0; i < parts.length - 1; i++) {
        const p = parts[i];
        if (cur == null)
          return;
        cur = cur[p];
      }
      if (cur && parts.length) {
        cur[parts[parts.length - 1]] = value;
      }
    }
    function sanitizeImportedSchema(schema, options = {}) {
      const autoConvert = options.autoConvert !== false;
      const isolateUntrusted = options.isolateUntrusted !== false;
      const next = clone(schema);
      const classified = (0, expression_1.classifySchemaExpressions)(next);
      const issues = [];
      let safeV1 = 0;
      let converted = 0;
      let isolated = 0;
      let reportedOnly = 0;
      for (const item of classified) {
        const kind = item.classification.kind;
        if (kind === "safe-v1") {
          safeV1 += 1;
          issues.push({
            path: item.path,
            expression: item.expression,
            classification: item.classification,
            action: "kept-safe-v1"
          });
          continue;
        }
        if (kind === "legacy/convertible" && autoConvert && item.classification.safeExpression) {
          setByPath(next, item.path, item.classification.safeExpression);
          converted += 1;
          issues.push({
            path: item.path,
            expression: item.expression,
            classification: item.classification,
            action: "converted-to-safe-v1"
          });
          continue;
        }
        if (kind === "legacy/untrusted" && isolateUntrusted) {
          if (item.path.includes(".relations[")) {
            setByPath(next, item.path, "false");
          } else if (item.path.includes(".rules[")) {
            setByPath(next, item.path, "true");
          } else {
            setByPath(next, item.path, "''");
          }
          isolated += 1;
          issues.push({
            path: item.path,
            expression: item.expression,
            classification: (0, expression_1.classifyExpression)(item.expression),
            action: "isolated-untrusted"
          });
          continue;
        }
        reportedOnly += 1;
        issues.push({
          path: item.path,
          expression: item.expression,
          classification: item.classification,
          action: "reported-only"
        });
      }
      return {
        schema: next,
        report: {
          convertedAt: (/* @__PURE__ */ new Date()).toISOString(),
          totals: {
            expressions: classified.length,
            safeV1,
            converted,
            isolated,
            reportedOnly
          },
          issues
        }
      };
    }
    function buildDxImportReport(schema) {
      return sanitizeImportedSchema(schema, { autoConvert: false, isolateUntrusted: false }).report;
    }
  }
});

// dist/import/index.js
var require_import = __commonJS({
  "dist/import/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.buildDxImportReport = exports2.sanitizeImportedSchema = void 0;
    var sanitizeImportedSchema_1 = require_sanitizeImportedSchema();
    Object.defineProperty(exports2, "sanitizeImportedSchema", { enumerable: true, get: function() {
      return sanitizeImportedSchema_1.sanitizeImportedSchema;
    } });
    Object.defineProperty(exports2, "buildDxImportReport", { enumerable: true, get: function() {
      return sanitizeImportedSchema_1.buildDxImportReport;
    } });
  }
});

// dist/preview/validateCapabilities.js
var require_validateCapabilities = __commonJS({
  "dist/preview/validateCapabilities.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.validateCapabilities = validateCapabilities;
    var manifests_1 = require_manifests();
    function collectFieldTypes(schema) {
      const out = [];
      const groups = schema?.groups || [];
      groups.forEach((g, gi) => {
        ;
        (g.items || []).forEach((item, ii) => {
          if (item?.type) {
            out.push({
              path: `groups[${gi}].items[${ii}]`,
              type: String(item.type),
              key: String(item.key || ii)
            });
          }
        });
      });
      return out;
    }
    function validateCapabilities(schema, platform) {
      const manifest = (0, manifests_1.getCapabilityManifest)(platform);
      const issues = [];
      for (const field of collectFieldTypes(schema)) {
        const support = manifest.controls[field.type] || "unsupported";
        if (support === "supported")
          continue;
        issues.push({
          code: support === "partial" ? "CAPABILITY_PARTIAL" : "CAPABILITY_UNSUPPORTED",
          path: field.path,
          support,
          controlType: field.type,
          message: support === "partial" ? `\u63A7\u4EF6 ${field.key}(${field.type}) \u5728 ${platform} \u4E3A partial\uFF0C\u4E0D\u80FD\u6807\u8BB0\u4E3A\u5DF2\u9A8C\u8BC1` : `\u63A7\u4EF6 ${field.key}(${field.type}) \u5728 ${platform} \u4E0D\u53D7\u652F\u6301\uFF0C\u7981\u6B62\u9759\u9ED8\u964D\u7EA7\u4E3A Input`
        });
      }
      const device = manifest.features.verifiedOnDevice;
      if (device === "unsupported") {
        issues.push({
          code: "TARGET_NOT_VERIFIED",
          path: "features.verifiedOnDevice",
          support: "unsupported",
          message: `${platform} \u5C1A\u672A\u5728\u76EE\u6807\u7AEF\u5DE5\u5177/\u6A21\u62DF\u5668/\u771F\u673A\u9A8C\u8BC1\uFF0C\u4E0D\u5F97\u6807\u8BB0\u4E3A\u76EE\u6807\u7AEF\u5DF2\u9A8C\u8BC1`
        });
      } else if (device === "partial") {
        issues.push({
          code: "TARGET_PARTIAL",
          path: "features.verifiedOnDevice",
          support: "partial",
          message: `${platform} \u76EE\u6807\u7AEF\u9A8C\u8BC1\u6D41\u7A0B\u4EC5\u90E8\u5206\u53EF\u7528`
        });
      }
      if (manifest.layer === "actual-sdk" || manifest.layer === "target-tool") {
        const already = issues.some((i) => i.code === "TARGET_NOT_VERIFIED" || i.code === "HOST_NOT_CONFIRMED");
        if (!already) {
          issues.push({
            code: "HOST_NOT_CONFIRMED",
            path: "runtime.host",
            support: "partial",
            message: `${platform}\uFF08${manifest.layer}\uFF09\u5C1A\u672A\u5728\u771F\u5B9E Preview Host/\u5DE5\u5177\u786E\u8BA4\u8FD0\u884C\uFF0C\u4E0D\u5F97\u6807\u8BB0\u4E3A\u5DF2\u9A8C\u8BC1`
          });
        }
      }
      const hasUnsupported = issues.some((i) => i.support === "unsupported");
      const hasPartial = issues.some((i) => i.support === "partial");
      const verifiedEligible = !hasUnsupported && !hasPartial && manifest.layer === "instant-semantic";
      let summary = "\u5373\u65F6\u8BED\u4E49\u5C42\u80FD\u529B\u5B8C\u6574\uFF0C\u53EF\u6807\u8BB0\u8BED\u4E49\u9884\u89C8\u9A8C\u8BC1";
      if (manifest.layer !== "instant-semantic" && !hasUnsupported && !hasPartial) {
        summary = `${manifest.layer} \u63A7\u4EF6\u58F0\u660E\u5B8C\u6574\uFF0C\u4F46\u4ECD\u5F85\u771F\u5B9E\u5BBF\u4E3B\u786E\u8BA4\uFF08\u4E0D\u53EF\u6807\u8BB0\u5DF2\u9A8C\u8BC1\uFF09`;
      }
      if (hasUnsupported)
        summary = `\u5B58\u5728 unsupported \u80FD\u529B\uFF08${issues.filter((i) => i.support === "unsupported").length}\uFF09`;
      else if (hasPartial)
        summary = `\u5B58\u5728 partial \u80FD\u529B\uFF08${issues.filter((i) => i.support === "partial").length}\uFF09`;
      return {
        platform,
        manifestVersion: manifest.version,
        layer: manifest.layer,
        ok: !hasUnsupported,
        verifiedEligible,
        issues,
        summary
      };
    }
  }
});

// dist/preview/targetReceipt.js
var require_targetReceipt = __commonJS({
  "dist/preview/targetReceipt.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.TARGET_PREVIEW_PAYLOAD_VERSION = void 0;
    exports2.buildTargetPreviewPayload = buildTargetPreviewPayload;
    exports2.validateTargetPreviewReceipt = validateTargetPreviewReceipt;
    exports2.isTargetPlatform = isTargetPlatform;
    var manifests_1 = require_manifests();
    exports2.TARGET_PREVIEW_PAYLOAD_VERSION = "2026-09-10.p2.1";
    var VALID_EVIDENCE = {
      miniapp: ["wechat-devtools", "wechat-preview-qr", "wechat-device"],
      rn: ["rn-simulator", "rn-device"]
    };
    function buildTargetPreviewPayload(input) {
      const manifest = (0, manifests_1.getCapabilityManifest)(input.platform);
      const projectHint = input.projectHint || (input.platform === "miniapp" ? "demo-miniapp" : "demo-rn");
      const instructions = input.platform === "miniapp" ? [
        `\u5C06\u672C payload \u5199\u5165 ${projectHint}/preview/studio-preview-payload.json`,
        "\u7528\u5FAE\u4FE1\u5F00\u53D1\u8005\u5DE5\u5177\u6253\u5F00\u9879\u76EE\u5E76\u7F16\u8BD1",
        "\u4F7F\u7528\u300C\u9884\u89C8\u300D\u6216\u771F\u673A\u8C03\u8BD5\uFF1B\u5DE5\u5177\u4EA7\u51FA\u7684 evidence \u624D\u53EF\u5199\u5165 receipt",
        "\u7981\u6B62\u5C06 self-declared \u6536\u636E\u6807\u8BB0\u4E3A verified=true"
      ] : [
        `\u5C06\u672C payload \u5199\u5165 ${projectHint}/preview/studio-preview-payload.json`,
        "\u5728 iOS/Android \u6A21\u62DF\u5668\u6216\u771F\u673A\u542F\u52A8 demo-rn",
        "\u786E\u8BA4\u6E32\u67D3 revision \u4E0E payload.schemaRevision \u4E00\u81F4\u540E\u7531\u6A21\u62DF\u5668/\u771F\u673A\u6D41\u7A0B\u5199 receipt",
        "\u7981\u6B62\u5C06 self-declared \u6536\u636E\u6807\u8BB0\u4E3A verified=true"
      ];
      return {
        payloadVersion: exports2.TARGET_PREVIEW_PAYLOAD_VERSION,
        platform: input.platform,
        schemaRevision: input.schemaRevision,
        capabilityManifestVersion: manifest.version,
        schema: input.schema,
        instructions,
        projectHint,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        verified: false
      };
    }
    function validateTargetPreviewReceipt(receipt, expected) {
      const errors = [];
      if (!receipt || typeof receipt !== "object") {
        return { ok: false, verified: false, errors: ["receipt must be an object"] };
      }
      const r = receipt;
      if (String(r.receiptVersion || "") !== exports2.TARGET_PREVIEW_PAYLOAD_VERSION) {
        errors.push("receiptVersion mismatch");
      }
      if (r.platform !== expected.platform)
        errors.push("platform mismatch");
      if (String(r.schemaRevision || "") !== expected.schemaRevision) {
        errors.push("schemaRevision mismatch (stale or wrong revision)");
      }
      if (String(r.capabilityManifestVersion || "") !== expected.capabilityManifestVersion) {
        errors.push("capabilityManifestVersion mismatch");
      }
      const kind = r.evidenceKind;
      if (kind === "self-declared") {
        errors.push("self-declared receipts cannot verify");
      } else if (!VALID_EVIDENCE[expected.platform].includes(kind)) {
        errors.push(`invalid evidenceKind for ${expected.platform}: ${String(r.evidenceKind)}`);
      }
      if (!r.evidenceId || String(r.evidenceId).trim() === "") {
        errors.push("evidenceId required from tool/simulator/device");
      }
      if (!r.producedAt)
        errors.push("producedAt required");
      if (errors.length) {
        return { ok: false, verified: false, errors };
      }
      return { ok: true, verified: true, errors: [] };
    }
    function isTargetPlatform(platform) {
      return platform === "miniapp" || platform === "rn";
    }
  }
});

// dist/preview/adapters.js
var require_adapters = __commonJS({
  "dist/preview/adapters.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createWebPreviewAdapter = createWebPreviewAdapter;
    exports2.createVueH5PreviewAdapter = createVueH5PreviewAdapter;
    exports2.createTaroH5PreviewAdapter = createTaroH5PreviewAdapter;
    exports2.createMiniappPreviewAdapter = createMiniappPreviewAdapter;
    exports2.createRnPreviewAdapter = createRnPreviewAdapter;
    exports2.createPreviewRuntime = createPreviewRuntime;
    exports2.createDefaultAdapter = createDefaultAdapter;
    var manifests_1 = require_manifests();
    var validateCapabilities_1 = require_validateCapabilities();
    function newSessionId(platform) {
      return `prev_${platform}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    function statusFromCapability(capability) {
      if (capability.issues.some((i) => i.support === "unsupported"))
        return "unsupported";
      if (capability.issues.some((i) => i.support === "partial"))
        return "partial";
      return "ready";
    }
    function createWebPreviewAdapter() {
      const manifest = (0, manifests_1.getCapabilityManifest)("web");
      return {
        platform: "web",
        layer: manifest.layer,
        manifest,
        async start(input, capability) {
          return {
            id: newSessionId("web"),
            platform: "web",
            revision: String(input.revision || input.schema?.version || "draft"),
            layer: manifest.layer,
            startedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
        },
        async update(session, input, capability) {
          const status = statusFromCapability(capability);
          return {
            ok: status !== "unsupported",
            session: {
              ...session,
              revision: String(input.revision || session.revision)
            },
            capability,
            status,
            message: status === "unsupported" ? "\u5B58\u5728\u4E0D\u53D7\u652F\u6301\u7684\u80FD\u529B\uFF0C\u9884\u89C8\u53EF\u7EE7\u7EED\u4F46\u4E0D\u5F97\u6807\u8BB0\u6210\u529F\u9A8C\u8BC1" : status === "partial" ? "\u5373\u65F6\u8BED\u4E49\u9884\u89C8\u53EF\u7528\uFF08\u90E8\u5206\u80FD\u529B\u53D7\u9650\uFF09" : "\u5373\u65F6\u8BED\u4E49\u9884\u89C8\u5C31\u7EEA"
          };
        },
        async stop() {
        }
      };
    }
    function createVueH5PreviewAdapter(defaultHostUrl = "/preview-hosts/vue-h5/index.html", mountProbe) {
      const manifest = (0, manifests_1.getCapabilityManifest)("vue-h5");
      const probe = mountProbe || (async () => ({
        available: false,
        detail: "Vue runtime / @agentprismform/render-vue not probed in-process; use isolated host protocol ack for sdk_mounted"
      }));
      return {
        platform: "vue-h5",
        layer: manifest.layer,
        manifest,
        async start(input) {
          return {
            id: newSessionId("vue-h5"),
            platform: "vue-h5",
            revision: String(input.revision || input.schema?.version || "draft"),
            layer: manifest.layer,
            startedAt: (/* @__PURE__ */ new Date()).toISOString(),
            hostUrl: input.hostUrl || defaultHostUrl
          };
        },
        async update(session, input, capability) {
          const capStatus = statusFromCapability(capability);
          const mount = await probe();
          if (!mount.available) {
            return {
              ok: false,
              session: {
                ...session,
                revision: String(input.revision || session.revision),
                hostUrl: session.hostUrl
              },
              capability,
              status: "runtime_unavailable",
              message: `Vue H5 runtime_unavailable \u2014 ${mount.detail}. FormCore-only bridge is not actual SDK verified.`
            };
          }
          return {
            ok: capStatus !== "unsupported",
            session: {
              ...session,
              revision: String(input.revision || session.revision),
              hostUrl: session.hostUrl
            },
            capability,
            status: capStatus,
            message: capStatus === "unsupported" ? "Vue H5 Host\uFF1A\u5B58\u5728 unsupported \u63A7\u4EF6\uFF0C\u7981\u6B62\u9759\u9ED8\u964D\u7EA7\u5E76\u6807\u8BB0\u6210\u529F" : `Vue H5 actual SDK host mounted \xB7 revision=${input.revision || session.revision}`
          };
        },
        async stop() {
        }
      };
    }
    function createTaroH5PreviewAdapter(defaultHostUrl = "/preview-hosts/taro-h5/index.html", mountProbe) {
      const manifest = (0, manifests_1.getCapabilityManifest)("taro-h5");
      const probe = mountProbe || (async () => ({
        available: false,
        detail: "Taro H5 build / @agentprismform/render-taro not available in this environment"
      }));
      return {
        platform: "taro-h5",
        layer: manifest.layer,
        manifest,
        async start(input) {
          return {
            id: newSessionId("taro-h5"),
            platform: "taro-h5",
            revision: String(input.revision || input.schema?.version || "draft"),
            layer: manifest.layer,
            startedAt: (/* @__PURE__ */ new Date()).toISOString(),
            hostUrl: input.hostUrl || defaultHostUrl
          };
        },
        async update(session, input, capability) {
          const capStatus = statusFromCapability(capability);
          const mount = await probe();
          if (!mount.available) {
            return {
              ok: false,
              session: { ...session, revision: String(input.revision || session.revision) },
              capability,
              status: "runtime_unavailable",
              message: `Taro H5 runtime_unavailable \u2014 ${mount.detail}. Not actual SDK verified.`
            };
          }
          return {
            ok: capStatus !== "unsupported",
            session: { ...session, revision: String(input.revision || session.revision) },
            capability,
            status: capStatus,
            message: capStatus === "ready" ? `Taro H5 actual SDK host mounted \xB7 revision=${input.revision || session.revision}` : `Taro H5: ${capStatus} \u2014 \u4E0D\u5F97\u5728\u80FD\u529B\u4E0D\u8DB3\u65F6\u6807\u8BB0\u5DF2\u9A8C\u8BC1`
          };
        },
        async stop() {
        }
      };
    }
    var targetReceipt_1 = require_targetReceipt();
    function createMiniappPreviewAdapter(projectHint = "demo-miniapp") {
      const manifest = (0, manifests_1.getCapabilityManifest)("miniapp");
      const adapter = {
        platform: "miniapp",
        layer: manifest.layer,
        manifest,
        buildLaunchPlan(revision) {
          return {
            tool: "wechat-devtools",
            projectHint,
            verified: false,
            payloadHint: `${projectHint}/preview/studio-preview-payload.json`,
            steps: [
              `\u5199\u5165 schema revision=${revision} \u5230 ${projectHint}/preview/studio-preview-payload.json`,
              `\u7528\u5FAE\u4FE1\u5F00\u53D1\u8005\u5DE5\u5177\u6253\u5F00 ${projectHint}`,
              "\u7F16\u8BD1\u5E76\u4F7F\u7528\u300C\u9884\u89C8\u300D\u751F\u6210\u9884\u89C8\u7801 / \u771F\u673A\u8C03\u8BD5",
              "\u4EC5\u5DE5\u5177/\u771F\u673A\u4EA7\u51FA\u7684 receipt\uFF08\u542B evidenceId\uFF09\u53EF\u5C06 verified \u8BBE\u4E3A true"
            ]
          };
        },
        async start(input) {
          return {
            id: newSessionId("miniapp"),
            platform: "miniapp",
            revision: String(input.revision || input.schema?.version || "draft"),
            layer: manifest.layer,
            startedAt: (/* @__PURE__ */ new Date()).toISOString(),
            hostUrl: `wechat-devtools://${projectHint}`
          };
        },
        async update(session, input, capability) {
          const status = statusFromCapability(capability);
          const revision = String(input.revision || session.revision);
          const plan = adapter.buildLaunchPlan(revision);
          const payload = input.schema ? (0, targetReceipt_1.buildTargetPreviewPayload)({
            platform: "miniapp",
            schema: input.schema,
            schemaRevision: revision,
            projectHint
          }) : null;
          return {
            ok: false,
            session: { ...session, revision },
            capability,
            status: status === "ready" ? "partial" : status,
            message: `\u5C0F\u7A0B\u5E8F\u76EE\u6807\u7AEF\u6D41\u7A0B\u5DF2\u751F\u6210\uFF08verified=false\uFF09\u3002payload=${payload ? "ready" : "pending"}\u3002\u6B65\u9AA4: ${plan.steps.join(" \u2192 ")}`
          };
        },
        async stop() {
        }
      };
      return adapter;
    }
    function createRnPreviewAdapter(appHint = "demo-rn") {
      const manifest = (0, manifests_1.getCapabilityManifest)("rn");
      const adapter = {
        platform: "rn",
        layer: manifest.layer,
        manifest,
        buildLaunchPlan(revision) {
          return {
            tool: "rn-simulator-or-device",
            projectHint: appHint,
            verified: false,
            payloadHint: `${appHint}/preview/studio-preview-payload.json`,
            steps: [
              `\u5199\u5165 schema revision=${revision} \u5230 ${appHint}/preview/studio-preview-payload.json`,
              `\u5728\u6A21\u62DF\u5668\u6216\u771F\u673A\u542F\u52A8 ${appHint}`,
              "\u786E\u8BA4\u6E32\u67D3 revision \u4E00\u81F4\u540E\u7531\u6A21\u62DF\u5668/\u771F\u673A\u6D41\u7A0B\u5199 receipt",
              "self-declared receipt \u4E00\u5F8B\u62D2\u7EDD verified=true"
            ]
          };
        },
        async start(input) {
          return {
            id: newSessionId("rn"),
            platform: "rn",
            revision: String(input.revision || input.schema?.version || "draft"),
            layer: manifest.layer,
            startedAt: (/* @__PURE__ */ new Date()).toISOString(),
            hostUrl: `rn-preview://${appHint}`
          };
        },
        async update(session, input, capability) {
          const status = statusFromCapability(capability);
          const revision = String(input.revision || session.revision);
          const plan = adapter.buildLaunchPlan(revision);
          return {
            ok: false,
            session: { ...session, revision },
            capability,
            status: status === "ready" ? "partial" : status,
            message: `RN \u76EE\u6807\u7AEF\u6D41\u7A0B\u5DF2\u751F\u6210\uFF08verified=false\uFF09\u3002${plan.steps[0]}`
          };
        },
        async stop() {
        }
      };
      return adapter;
    }
    function createPreviewRuntime(adapter) {
      let session = null;
      let lastSchema = null;
      return {
        async start(input) {
          lastSchema = input.schema;
          const capability = (0, validateCapabilities_1.validateCapabilities)(input.schema, adapter.platform);
          session = await adapter.start(input, capability);
          return session;
        },
        async update(input) {
          if (!session) {
            throw new Error("PreviewRuntime not started");
          }
          if (input.schema)
            lastSchema = input.schema;
          const schema = lastSchema;
          const capability = (0, validateCapabilities_1.validateCapabilities)(schema, adapter.platform);
          const result = await adapter.update(session, input, capability);
          session = result.session;
          if (capability.issues.some((i) => i.support === "unsupported") && result.status === "ready") {
            return {
              ...result,
              ok: false,
              status: "unsupported",
              message: "Adapter \u8BD5\u56FE\u5C06 unsupported \u62A5\u544A\u4E3A ready\uFF0C\u5DF2\u88AB PreviewRuntime \u7EA0\u6B63",
              capability
            };
          }
          return result;
        },
        validateCapabilities(schema) {
          return (0, validateCapabilities_1.validateCapabilities)(schema, adapter.platform);
        },
        async stop() {
          await adapter.stop(session);
          session = null;
          lastSchema = null;
        }
      };
    }
    function createDefaultAdapter(platform) {
      switch (platform) {
        case "web":
          return createWebPreviewAdapter();
        case "vue-h5":
          return createVueH5PreviewAdapter();
        case "taro-h5":
          return createTaroH5PreviewAdapter();
        case "miniapp":
          return createMiniappPreviewAdapter();
        case "rn":
          return createRnPreviewAdapter();
        default:
          throw new Error(`No adapter for ${platform}`);
      }
    }
  }
});

// dist/preview/previewIo.js
var require_previewIo = __commonJS({
  "dist/preview/previewIo.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PreviewTrialBag = exports2.PREVIEW_IO_POLICY_ID = void 0;
    exports2.createPreviewIoCounters = createPreviewIoCounters;
    exports2.createPreviewStorageAdapter = createPreviewStorageAdapter;
    exports2.attachPreviewIoGuards = attachPreviewIoGuards;
    exports2.isTrialSafe = isTrialSafe;
    exports2.PREVIEW_IO_POLICY_ID = "2026-09-18.deny-external-v1";
    function createPreviewIoCounters() {
      return {
        fetchAttempts: 0,
        submitAttempts: 0,
        storageSetAttempts: 0,
        storageRemoveAttempts: 0,
        externalWrites: 0
      };
    }
    function createPreviewStorageAdapter(counters) {
      const c = counters || createPreviewIoCounters();
      const bag = /* @__PURE__ */ new Map();
      return {
        get(key) {
          return bag.has(key) ? bag.get(key) : null;
        },
        set(key, value) {
          c.storageSetAttempts += 1;
          c.externalWrites += 1;
        },
        remove(key) {
          c.storageRemoveAttempts += 1;
          c.externalWrites += 1;
          bag.delete(key);
        }
      };
    }
    function attachPreviewIoGuards(core, counters, options) {
      const c = counters || createPreviewIoCounters();
      const allowedFetchApiIds = new Set(options?.allowedFetchApiIds || []);
      const onFetch = (evt) => {
        const apiId = String(evt?.api?.id || evt?.apiId || evt?.id || "");
        if (allowedFetchApiIds.has(apiId))
          return void 0;
        c.fetchAttempts += 1;
        c.externalWrites += 1;
        if (evt?.callback) {
          evt.callback({
            ok: false,
            blocked: true,
            message: "preview_io_denied",
            policyId: exports2.PREVIEW_IO_POLICY_ID
          });
        }
      };
      const onSubmit = (evt) => {
        c.submitAttempts += 1;
        c.externalWrites += 1;
        if (evt?.preventDefault)
          evt.preventDefault();
        return false;
      };
      core.on("fetchAPI", onFetch);
      core.on("beforeSubmit", onSubmit);
      return () => {
        const anyCore = core;
        if (typeof anyCore.off === "function") {
          anyCore.off("fetchAPI", onFetch);
          anyCore.off("beforeSubmit", onSubmit);
        }
      };
    }
    var PreviewTrialBag = class {
      constructor() {
        this.bags = /* @__PURE__ */ new Map();
      }
      key(id) {
        return `${id.platform}|${id.view}|${id.schemaSnapshotId}|${id.sessionId}`;
      }
      get(id) {
        return { ...this.bags.get(this.key(id)) || {} };
      }
      set(id, values) {
        this.bags.set(this.key(id), { ...values });
      }
      clear(id) {
        if (!id) {
          this.bags.clear();
          return;
        }
        this.bags.delete(this.key(id));
      }
    };
    exports2.PreviewTrialBag = PreviewTrialBag;
    function isTrialSafe(input) {
      if (!input.studioOrigin || !input.hostOrigin)
        return false;
      if (input.studioOrigin === input.hostOrigin)
        return false;
      if (input.mountStatus !== "sdk_mounted")
        return false;
      if (input.ioPolicyId !== exports2.PREVIEW_IO_POLICY_ID)
        return false;
      if (input.hostReportedPolicyId !== exports2.PREVIEW_IO_POLICY_ID)
        return false;
      return true;
    }
  }
});

// dist/preview/hostProtocol.js
var require_hostProtocol = __commonJS({
  "dist/preview/hostProtocol.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PREVIEW_HOST_PROTOCOL_VERSION = exports2.PREVIEW_IO_POLICY_ID = void 0;
    exports2.createRequestId = createRequestId;
    exports2.buildEnvelope = buildEnvelope;
    exports2.validatePreviewHostMessage = validatePreviewHostMessage;
    exports2.createMemoryTransport = createMemoryTransport;
    exports2.createHostProtocolClient = createHostProtocolClient;
    exports2.createHostProtocolResponder = createHostProtocolResponder;
    var previewIo_1 = require_previewIo();
    Object.defineProperty(exports2, "PREVIEW_IO_POLICY_ID", { enumerable: true, get: function() {
      return previewIo_1.PREVIEW_IO_POLICY_ID;
    } });
    exports2.PREVIEW_HOST_PROTOCOL_VERSION = "2026-09-18.isolation.1";
    var HOST_MESSAGE_TYPES = /* @__PURE__ */ new Set([
      "host.ready",
      "host.handshake",
      "studio.start",
      "studio.update",
      "studio.stop",
      "host.rendered",
      "host.unsupported",
      "host.error",
      "host.disposed"
    ]);
    var PLATFORMS = /* @__PURE__ */ new Set(["web", "vue-h5", "taro-h5", "miniapp", "rn"]);
    function isPlainObject(v) {
      return !!v && typeof v === "object" && !Array.isArray(v);
    }
    function createRequestId(prefix = "req") {
      return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
    function buildEnvelope(partial) {
      return {
        protocolVersion: partial.protocolVersion || exports2.PREVIEW_HOST_PROTOCOL_VERSION,
        type: partial.type,
        sessionId: partial.sessionId,
        platform: partial.platform,
        schemaRevision: partial.schemaRevision,
        capabilityManifestVersion: partial.capabilityManifestVersion,
        sender: partial.sender,
        sourceOrigin: partial.sourceOrigin,
        targetOrigin: partial.targetOrigin,
        requestId: partial.requestId || createRequestId(),
        schema: partial.schema,
        capability: partial.capability,
        mountStatus: partial.mountStatus,
        message: partial.message,
        errorCode: partial.errorCode,
        previewView: partial.previewView,
        ioPolicyId: partial.ioPolicyId,
        hostIoPolicyId: partial.hostIoPolicyId,
        trialSafe: partial.trialSafe
      };
    }
    function validatePreviewHostMessage(raw, opts) {
      const errors = [];
      if (!isPlainObject(raw)) {
        return { ok: false, errors: ["message must be an object"] };
      }
      const protocolVersion = String(raw.protocolVersion || "");
      if (protocolVersion !== exports2.PREVIEW_HOST_PROTOCOL_VERSION) {
        errors.push(`protocolVersion mismatch: ${protocolVersion || "(missing)"}`);
      }
      const type = raw.type;
      if (!HOST_MESSAGE_TYPES.has(type)) {
        errors.push(`unknown type: ${String(raw.type)}`);
      }
      const sessionId = String(raw.sessionId || "");
      if (!sessionId)
        errors.push("sessionId required");
      if (opts.expectedSessionId && sessionId !== opts.expectedSessionId) {
        errors.push(`sessionId mismatch: got ${sessionId}`);
      }
      const platform = raw.platform;
      if (!PLATFORMS.has(platform))
        errors.push(`invalid platform: ${String(raw.platform)}`);
      if (opts.expectedPlatform && platform !== opts.expectedPlatform) {
        errors.push(`platform mismatch: got ${platform}`);
      }
      const schemaRevision = String(raw.schemaRevision || "");
      if (!schemaRevision)
        errors.push("schemaRevision required");
      if (opts.expectedSchemaRevision && schemaRevision !== opts.expectedSchemaRevision) {
        errors.push(`schemaRevision mismatch: got ${schemaRevision}`);
      }
      const sender = raw.sender;
      if (sender !== "studio" && sender !== "host")
        errors.push(`invalid sender: ${String(raw.sender)}`);
      if (opts.expectedSender && sender !== opts.expectedSender) {
        errors.push(`sender mismatch: got ${sender}`);
      }
      const sourceOrigin = String(raw.sourceOrigin || "");
      if (!sourceOrigin || sourceOrigin === "*") {
        errors.push("sourceOrigin must be a concrete origin");
      } else if (opts.allowedSourceOrigins.length > 0 && !opts.allowedSourceOrigins.includes(sourceOrigin)) {
        errors.push(`sourceOrigin not allowed: ${sourceOrigin}`);
      }
      const targetOrigin = String(raw.targetOrigin || "");
      if (!targetOrigin || targetOrigin === "*") {
        errors.push("targetOrigin must be a concrete origin (no wildcard)");
      }
      if (opts.expectedTargetOrigin && targetOrigin !== opts.expectedTargetOrigin) {
        errors.push(`targetOrigin mismatch: got ${targetOrigin}`);
      }
      const capabilityManifestVersion = String(raw.capabilityManifestVersion || "");
      if (!capabilityManifestVersion)
        errors.push("capabilityManifestVersion required");
      const requestId = String(raw.requestId || "");
      if (!requestId)
        errors.push("requestId required");
      if ((type === "studio.start" || type === "studio.update") && raw.sender === "studio") {
        const policy = raw.ioPolicyId != null ? String(raw.ioPolicyId) : "";
        if (policy !== previewIo_1.PREVIEW_IO_POLICY_ID) {
          errors.push(`ioPolicyId required and must be ${previewIo_1.PREVIEW_IO_POLICY_ID}`);
        }
        const view = raw.previewView != null ? String(raw.previewView) : "";
        if (view !== "applied" && view !== "proposal") {
          errors.push("previewView must be applied|proposal");
        }
      }
      if (errors.length)
        return { ok: false, errors };
      return {
        ok: true,
        errors: [],
        envelope: buildEnvelope({
          protocolVersion,
          type,
          sessionId,
          platform,
          schemaRevision,
          capabilityManifestVersion,
          sender,
          sourceOrigin,
          targetOrigin,
          requestId,
          schema: raw.schema,
          capability: raw.capability,
          mountStatus: raw.mountStatus,
          message: raw.message != null ? String(raw.message) : void 0,
          errorCode: raw.errorCode != null ? String(raw.errorCode) : void 0,
          previewView: raw.previewView,
          ioPolicyId: raw.ioPolicyId != null ? String(raw.ioPolicyId) : void 0,
          hostIoPolicyId: raw.hostIoPolicyId != null ? String(raw.hostIoPolicyId) : void 0,
          trialSafe: typeof raw.trialSafe === "boolean" ? raw.trialSafe : void 0
        })
      };
    }
    function createMemoryTransport(pairOrigin = "https://studio.test") {
      const studioOrigin = pairOrigin;
      const hostOrigin = `${pairOrigin}/host`;
      const studioHandlers = /* @__PURE__ */ new Set();
      const hostHandlers = /* @__PURE__ */ new Set();
      const studio = {
        post(message) {
          for (const h of hostHandlers)
            h(message, { origin: studioOrigin });
        },
        subscribe(handler) {
          studioHandlers.add(handler);
          return () => studioHandlers.delete(handler);
        }
      };
      const host = {
        post(message) {
          for (const h of studioHandlers)
            h(message, { origin: hostOrigin });
        },
        subscribe(handler) {
          hostHandlers.add(handler);
          return () => hostHandlers.delete(handler);
        }
      };
      return { studio, host, studioOrigin, hostOrigin };
    }
    function createHostProtocolClient(opts) {
      const ackTimeoutMs = opts.ackTimeoutMs ?? 3e3;
      let expectedRevision = opts.schemaRevision;
      let disposed = false;
      function baseFields(extra = {}) {
        return buildEnvelope({
          type: extra.type || "studio.start",
          sessionId: opts.sessionId,
          platform: opts.platform,
          schemaRevision: expectedRevision,
          capabilityManifestVersion: opts.capabilityManifestVersion,
          sender: opts.role,
          sourceOrigin: opts.localOrigin,
          targetOrigin: opts.remoteOrigin,
          requestId: extra.requestId || createRequestId(),
          ...extra
        });
      }
      function waitForAck(requestId, forRevision) {
        return new Promise((resolve) => {
          const timer = setTimeout(() => {
            unsub();
            resolve({
              ok: false,
              stale: false,
              mountStatus: "error",
              envelope: baseFields({
                type: "host.error",
                sender: "host",
                sourceOrigin: opts.remoteOrigin,
                targetOrigin: opts.localOrigin,
                mountStatus: "error",
                errorCode: "ACK_TIMEOUT",
                message: "host acknowledgement timed out",
                requestId
              })
            });
          }, ackTimeoutMs);
          const unsub = opts.transport.subscribe((raw, meta) => {
            const validated = validatePreviewHostMessage(raw, {
              expectedSessionId: opts.sessionId,
              expectedPlatform: opts.platform,
              allowedSourceOrigins: opts.allowedRemoteOrigins,
              expectedSender: "host",
              expectedTargetOrigin: opts.localOrigin
            });
            if (!validated.ok || !validated.envelope)
              return;
            if (!opts.allowedRemoteOrigins.includes(meta.origin))
              return;
            const env = validated.envelope;
            if (env.type !== "host.rendered" && env.type !== "host.unsupported" && env.type !== "host.error") {
              return;
            }
            if (env.requestId !== requestId) {
              return;
            }
            const stale = env.schemaRevision !== forRevision;
            clearTimeout(timer);
            unsub();
            if (stale) {
              resolve({
                ok: false,
                stale: true,
                mountStatus: env.mountStatus || "error",
                envelope: env
              });
              return;
            }
            const mountStatus = env.mountStatus || (env.type === "host.rendered" ? "sdk_mounted" : "error");
            resolve({
              ok: env.type === "host.rendered" && mountStatus === "sdk_mounted",
              stale: false,
              mountStatus,
              envelope: env
            });
          });
        });
      }
      return {
        get schemaRevision() {
          return expectedRevision;
        },
        setSchemaRevision(rev) {
          expectedRevision = rev;
        },
        async sendStart(schema, capability) {
          if (disposed)
            throw new Error("HostProtocolClient disposed");
          const requestId = createRequestId("start");
          const msg = baseFields({
            type: "studio.start",
            requestId,
            schema,
            capability,
            previewView: opts.previewView || "applied",
            ioPolicyId: opts.ioPolicyId || previewIo_1.PREVIEW_IO_POLICY_ID
          });
          opts.transport.post(msg, opts.remoteOrigin);
          return waitForAck(requestId, expectedRevision);
        },
        async sendUpdate(schema, capability, revision) {
          if (disposed)
            throw new Error("HostProtocolClient disposed");
          expectedRevision = revision;
          const requestId = createRequestId("update");
          const msg = baseFields({
            type: "studio.update",
            requestId,
            schemaRevision: revision,
            schema,
            capability,
            previewView: opts.previewView || "applied",
            ioPolicyId: opts.ioPolicyId || previewIo_1.PREVIEW_IO_POLICY_ID
          });
          opts.transport.post(msg, opts.remoteOrigin);
          return waitForAck(requestId, revision);
        },
        async sendStop() {
          if (disposed)
            return;
          disposed = true;
          const msg = baseFields({ type: "studio.stop", requestId: createRequestId("stop") });
          opts.transport.post(msg, opts.remoteOrigin);
        }
      };
    }
    function createHostProtocolResponder(opts) {
      let currentSessionId = null;
      let currentRevision = null;
      const unsub = opts.transport.subscribe(async (raw, meta) => {
        const validated = validatePreviewHostMessage(raw, {
          expectedPlatform: opts.platform,
          allowedSourceOrigins: opts.allowedStudioOrigins,
          expectedSender: "studio",
          expectedTargetOrigin: opts.localOrigin
        });
        if (!validated.ok || !validated.envelope)
          return;
        if (!opts.allowedStudioOrigins.includes(meta.origin))
          return;
        const env = validated.envelope;
        if (env.type === "studio.stop") {
          currentSessionId = null;
          currentRevision = null;
          opts.transport.post(buildEnvelope({
            type: "host.disposed",
            sessionId: env.sessionId,
            platform: opts.platform,
            schemaRevision: env.schemaRevision,
            capabilityManifestVersion: opts.capabilityManifestVersion,
            sender: "host",
            sourceOrigin: opts.localOrigin,
            targetOrigin: env.sourceOrigin,
            requestId: env.requestId,
            mountStatus: "disposed",
            message: "host disposed"
          }), env.sourceOrigin);
          return;
        }
        if (env.type !== "studio.start" && env.type !== "studio.update")
          return;
        currentSessionId = env.sessionId;
        currentRevision = env.schemaRevision;
        let result;
        try {
          result = await opts.mountFn({
            sessionId: env.sessionId,
            schemaRevision: env.schemaRevision,
            schema: env.schema,
            capability: env.capability
          });
        } catch (e) {
          result = {
            mountStatus: "error",
            message: e?.message || String(e),
            errorCode: "MOUNT_THREW"
          };
        }
        if (currentRevision !== env.schemaRevision || currentSessionId !== env.sessionId) {
          return;
        }
        const type = result.mountStatus === "sdk_mounted" ? "host.rendered" : result.mountStatus === "unsupported" ? "host.unsupported" : result.mountStatus === "runtime_unavailable" ? "host.error" : "host.error";
        const originsIsolated = opts.localOrigin !== env.sourceOrigin;
        const trialSafe = result.mountStatus === "sdk_mounted" && originsIsolated && env.ioPolicyId === previewIo_1.PREVIEW_IO_POLICY_ID;
        opts.transport.post(buildEnvelope({
          type,
          sessionId: env.sessionId,
          platform: opts.platform,
          schemaRevision: env.schemaRevision,
          capabilityManifestVersion: opts.capabilityManifestVersion,
          sender: "host",
          sourceOrigin: opts.localOrigin,
          targetOrigin: env.sourceOrigin,
          requestId: env.requestId,
          mountStatus: result.mountStatus,
          message: result.message,
          errorCode: result.errorCode || (result.mountStatus === "runtime_unavailable" ? "RUNTIME_UNAVAILABLE" : void 0),
          previewView: env.previewView,
          ioPolicyId: env.ioPolicyId,
          hostIoPolicyId: previewIo_1.PREVIEW_IO_POLICY_ID,
          trialSafe
        }), env.sourceOrigin);
      });
      return {
        dispose() {
          unsub();
          currentSessionId = null;
          currentRevision = null;
        }
      };
    }
  }
});

// dist/preview/orchestrator.js
var require_orchestrator = __commonJS({
  "dist/preview/orchestrator.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PreviewOrchestrator = exports2.PREVIEW_LAYER_LABELS = void 0;
    exports2.deriveSchemaRevision = deriveSchemaRevision;
    var adapters_1 = require_adapters();
    var manifests_1 = require_manifests();
    var validateCapabilities_1 = require_validateCapabilities();
    var hostProtocol_1 = require_hostProtocol();
    var targetReceipt_1 = require_targetReceipt();
    exports2.PREVIEW_LAYER_LABELS = {
      "instant-semantic": "instant-semantic",
      "actual-sdk": "actual-sdk-host",
      "target-tool": "target-tool-verification"
    };
    function simpleHash(input) {
      let h = 2166136261;
      for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(16).padStart(8, "0");
    }
    function deriveSchemaRevision(schema, explicit) {
      if (explicit)
        return String(explicit);
      if (schema?.schemaRevision)
        return String(schema.schemaRevision);
      if (schema?.revision && typeof schema.revision === "string")
        return schema.revision;
      const body = JSON.stringify(schema || {});
      return `draft_${simpleHash(body)}`;
    }
    var PreviewOrchestrator = class {
      constructor(opts = {}) {
        this.schema = null;
        this.schemaRevision = null;
        this.states = /* @__PURE__ */ new Map();
        this.runtimes = /* @__PURE__ */ new Map();
        this.generation = 0;
        this.opts = opts;
      }
      getRevision() {
        return this.schemaRevision;
      }
      getSchema() {
        return this.schema;
      }
      listStates() {
        return [...this.states.values()];
      }
      getState(platform) {
        return this.states.get(platform);
      }
      /**
       * Bind the accepted draft. Does not auto-start non-default platforms.
       * Trial values are intentionally not stored here.
       */
      setAcceptedDraft(schema, explicitRevision) {
        this.schema = schema;
        this.schemaRevision = deriveSchemaRevision(schema, explicitRevision);
        this.generation += 1;
        return this.schemaRevision;
      }
      async ensureDefaultWeb() {
        if (!this.schema || !this.schemaRevision) {
          throw new Error("No accepted draft bound");
        }
        return this.startOrUpdate("web");
      }
      async startOrUpdate(platform) {
        if (!this.schema || !this.schemaRevision) {
          throw new Error("No accepted draft bound");
        }
        const gen = this.generation;
        const manifest = (0, manifests_1.getCapabilityManifest)(platform);
        const capability = (0, validateCapabilities_1.validateCapabilities)(this.schema, platform);
        this.states.set(platform, {
          platform,
          layerLabel: exports2.PREVIEW_LAYER_LABELS[manifest.layer],
          session: this.states.get(platform)?.session || null,
          status: "starting",
          capability,
          message: "starting",
          schemaRevision: this.schemaRevision,
          verified: false,
          hostUrl: this.states.get(platform)?.hostUrl,
          targetPayload: this.states.get(platform)?.targetPayload
        });
        let runtime = this.runtimes.get(platform);
        const hadRuntime = !!runtime;
        if (!runtime) {
          runtime = this.opts.createRuntime ? this.opts.createRuntime(platform) : (0, adapters_1.createPreviewRuntime)((0, adapters_1.createDefaultAdapter)(platform));
          this.runtimes.set(platform, runtime);
          const session = await runtime.start({
            schema: this.schema,
            platform,
            revision: this.schemaRevision
            // trial values intentionally omitted
          });
          if (gen !== this.generation) {
            return this.markStaleRejected(platform, capability);
          }
          this.states.set(platform, {
            ...this.states.get(platform),
            session,
            hostUrl: session.hostUrl
          });
        }
        if ((platform === "vue-h5" || platform === "taro-h5") && this.opts.hostTransports?.[platform]) {
          const hostCfg = this.opts.hostTransports[platform];
          const session = this.states.get(platform).session;
          const client = (0, hostProtocol_1.createHostProtocolClient)({
            transport: hostCfg.transport,
            platform,
            sessionId: session.id,
            schemaRevision: this.schemaRevision,
            capabilityManifestVersion: manifest.version,
            localOrigin: hostCfg.localOrigin,
            remoteOrigin: hostCfg.remoteOrigin,
            role: "studio",
            allowedRemoteOrigins: hostCfg.allowedRemoteOrigins,
            ackTimeoutMs: hostCfg.ackTimeoutMs
          });
          const ack = hadRuntime ? await client.sendUpdate(this.schema, capability, this.schemaRevision) : await client.sendStart(this.schema, capability);
          if (gen !== this.generation || ack.stale) {
            return this.markStaleRejected(platform, capability);
          }
          const status = ack.mountStatus === "sdk_mounted" ? capability.issues.some((i) => i.support === "unsupported") ? "unsupported" : capability.issues.some((i) => i.support === "partial") ? "partial" : "ready" : ack.mountStatus === "runtime_unavailable" ? "runtime_unavailable" : ack.mountStatus === "unsupported" ? "unsupported" : "error";
          const state2 = {
            platform,
            layerLabel: exports2.PREVIEW_LAYER_LABELS[manifest.layer],
            session: { ...session, revision: this.schemaRevision },
            status,
            capability,
            message: ack.envelope.message || (status === "runtime_unavailable" ? `${platform} runtime_unavailable \u2014 not actual SDK verified` : `host ack ${ack.mountStatus}`),
            schemaRevision: this.schemaRevision,
            verified: false,
            hostUrl: session.hostUrl
          };
          this.states.set(platform, state2);
          return state2;
        }
        const result = await runtime.update({
          schema: this.schema,
          revision: this.schemaRevision
        });
        if (gen !== this.generation) {
          return this.markStaleRejected(platform, capability);
        }
        let targetPayload;
        if (platform === "miniapp" || platform === "rn") {
          targetPayload = (0, targetReceipt_1.buildTargetPreviewPayload)({
            platform,
            schema: this.schema,
            schemaRevision: this.schemaRevision
          });
        }
        const state = {
          platform,
          layerLabel: exports2.PREVIEW_LAYER_LABELS[manifest.layer],
          session: result.session,
          status: result.status,
          capability: result.capability,
          message: result.message,
          schemaRevision: this.schemaRevision,
          verified: false,
          // target-tool never auto-verified; web ready ≠ target verified
          hostUrl: result.session.hostUrl,
          targetPayload
        };
        this.states.set(platform, state);
        return state;
      }
      /**
       * Apply a target-tool receipt. Mismatched/stale/self-declared → rejected.
       */
      applyTargetReceipt(platform, receipt) {
        const state = this.states.get(platform);
        if (!state || !this.schemaRevision) {
          throw new Error(`No ${platform} session`);
        }
        const manifest = (0, manifests_1.getCapabilityManifest)(platform);
        const validation = (0, targetReceipt_1.validateTargetPreviewReceipt)(receipt, {
          platform,
          schemaRevision: this.schemaRevision,
          capabilityManifestVersion: manifest.version
        });
        const next = {
          ...state,
          verified: validation.verified,
          lastReceiptValidation: validation,
          message: validation.verified ? `${platform} verified via ${receipt.evidenceKind}` : `receipt rejected: ${validation.errors.join("; ")}`,
          status: validation.verified ? state.status : state.status === "ready" ? "partial" : state.status
        };
        if (validation.verified) {
          const blockingControls = state.capability?.issues.filter((i) => i.support === "unsupported" && i.controlType) || [];
          if (blockingControls.length) {
            next.verified = false;
            next.message = "tool evidence ok but unsupported controls remain \u2014 not fully verified";
          }
        }
        this.states.set(platform, next);
        return next;
      }
      async stop(platform) {
        const runtime = this.runtimes.get(platform);
        if (runtime) {
          await runtime.stop();
          this.runtimes.delete(platform);
        }
        this.states.delete(platform);
      }
      async stopAll() {
        for (const p of [...this.runtimes.keys()]) {
          await this.stop(p);
        }
      }
      markStaleRejected(platform, capability) {
        const prev = this.states.get(platform);
        const state = {
          platform,
          layerLabel: exports2.PREVIEW_LAYER_LABELS[(0, manifests_1.getCapabilityManifest)(platform).layer],
          session: prev?.session || null,
          status: "error",
          capability,
          message: "stale acknowledgement rejected \u2014 newer revision is active",
          schemaRevision: this.schemaRevision,
          verified: false,
          hostUrl: prev?.hostUrl
        };
        this.states.set(platform, state);
        return state;
      }
    };
    exports2.PreviewOrchestrator = PreviewOrchestrator;
  }
});

// dist/preview/index.js
var require_preview = __commonJS({
  "dist/preview/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PREVIEW_LAYER_LABELS = exports2.deriveSchemaRevision = exports2.PreviewOrchestrator = exports2.isTargetPlatform = exports2.validateTargetPreviewReceipt = exports2.buildTargetPreviewPayload = exports2.TARGET_PREVIEW_PAYLOAD_VERSION = exports2.isTrialSafe = exports2.PreviewTrialBag = exports2.attachPreviewIoGuards = exports2.createPreviewStorageAdapter = exports2.createPreviewIoCounters = exports2.createHostProtocolResponder = exports2.createHostProtocolClient = exports2.createMemoryTransport = exports2.validatePreviewHostMessage = exports2.buildEnvelope = exports2.createRequestId = exports2.PREVIEW_IO_POLICY_ID = exports2.PREVIEW_HOST_PROTOCOL_VERSION = exports2.createDefaultAdapter = exports2.createPreviewRuntime = exports2.createRnPreviewAdapter = exports2.createMiniappPreviewAdapter = exports2.createTaroH5PreviewAdapter = exports2.createVueH5PreviewAdapter = exports2.createWebPreviewAdapter = exports2.validateCapabilities = exports2.getCapabilityManifest = exports2.CAPABILITY_MANIFESTS = void 0;
    var manifests_1 = require_manifests();
    Object.defineProperty(exports2, "CAPABILITY_MANIFESTS", { enumerable: true, get: function() {
      return manifests_1.CAPABILITY_MANIFESTS;
    } });
    Object.defineProperty(exports2, "getCapabilityManifest", { enumerable: true, get: function() {
      return manifests_1.getCapabilityManifest;
    } });
    var validateCapabilities_1 = require_validateCapabilities();
    Object.defineProperty(exports2, "validateCapabilities", { enumerable: true, get: function() {
      return validateCapabilities_1.validateCapabilities;
    } });
    var adapters_1 = require_adapters();
    Object.defineProperty(exports2, "createWebPreviewAdapter", { enumerable: true, get: function() {
      return adapters_1.createWebPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createVueH5PreviewAdapter", { enumerable: true, get: function() {
      return adapters_1.createVueH5PreviewAdapter;
    } });
    Object.defineProperty(exports2, "createTaroH5PreviewAdapter", { enumerable: true, get: function() {
      return adapters_1.createTaroH5PreviewAdapter;
    } });
    Object.defineProperty(exports2, "createMiniappPreviewAdapter", { enumerable: true, get: function() {
      return adapters_1.createMiniappPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createRnPreviewAdapter", { enumerable: true, get: function() {
      return adapters_1.createRnPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createPreviewRuntime", { enumerable: true, get: function() {
      return adapters_1.createPreviewRuntime;
    } });
    Object.defineProperty(exports2, "createDefaultAdapter", { enumerable: true, get: function() {
      return adapters_1.createDefaultAdapter;
    } });
    var hostProtocol_1 = require_hostProtocol();
    Object.defineProperty(exports2, "PREVIEW_HOST_PROTOCOL_VERSION", { enumerable: true, get: function() {
      return hostProtocol_1.PREVIEW_HOST_PROTOCOL_VERSION;
    } });
    Object.defineProperty(exports2, "PREVIEW_IO_POLICY_ID", { enumerable: true, get: function() {
      return hostProtocol_1.PREVIEW_IO_POLICY_ID;
    } });
    Object.defineProperty(exports2, "createRequestId", { enumerable: true, get: function() {
      return hostProtocol_1.createRequestId;
    } });
    Object.defineProperty(exports2, "buildEnvelope", { enumerable: true, get: function() {
      return hostProtocol_1.buildEnvelope;
    } });
    Object.defineProperty(exports2, "validatePreviewHostMessage", { enumerable: true, get: function() {
      return hostProtocol_1.validatePreviewHostMessage;
    } });
    Object.defineProperty(exports2, "createMemoryTransport", { enumerable: true, get: function() {
      return hostProtocol_1.createMemoryTransport;
    } });
    Object.defineProperty(exports2, "createHostProtocolClient", { enumerable: true, get: function() {
      return hostProtocol_1.createHostProtocolClient;
    } });
    Object.defineProperty(exports2, "createHostProtocolResponder", { enumerable: true, get: function() {
      return hostProtocol_1.createHostProtocolResponder;
    } });
    var previewIo_1 = require_previewIo();
    Object.defineProperty(exports2, "createPreviewIoCounters", { enumerable: true, get: function() {
      return previewIo_1.createPreviewIoCounters;
    } });
    Object.defineProperty(exports2, "createPreviewStorageAdapter", { enumerable: true, get: function() {
      return previewIo_1.createPreviewStorageAdapter;
    } });
    Object.defineProperty(exports2, "attachPreviewIoGuards", { enumerable: true, get: function() {
      return previewIo_1.attachPreviewIoGuards;
    } });
    Object.defineProperty(exports2, "PreviewTrialBag", { enumerable: true, get: function() {
      return previewIo_1.PreviewTrialBag;
    } });
    Object.defineProperty(exports2, "isTrialSafe", { enumerable: true, get: function() {
      return previewIo_1.isTrialSafe;
    } });
    var targetReceipt_1 = require_targetReceipt();
    Object.defineProperty(exports2, "TARGET_PREVIEW_PAYLOAD_VERSION", { enumerable: true, get: function() {
      return targetReceipt_1.TARGET_PREVIEW_PAYLOAD_VERSION;
    } });
    Object.defineProperty(exports2, "buildTargetPreviewPayload", { enumerable: true, get: function() {
      return targetReceipt_1.buildTargetPreviewPayload;
    } });
    Object.defineProperty(exports2, "validateTargetPreviewReceipt", { enumerable: true, get: function() {
      return targetReceipt_1.validateTargetPreviewReceipt;
    } });
    Object.defineProperty(exports2, "isTargetPlatform", { enumerable: true, get: function() {
      return targetReceipt_1.isTargetPlatform;
    } });
    var orchestrator_1 = require_orchestrator();
    Object.defineProperty(exports2, "PreviewOrchestrator", { enumerable: true, get: function() {
      return orchestrator_1.PreviewOrchestrator;
    } });
    Object.defineProperty(exports2, "deriveSchemaRevision", { enumerable: true, get: function() {
      return orchestrator_1.deriveSchemaRevision;
    } });
    Object.defineProperty(exports2, "PREVIEW_LAYER_LABELS", { enumerable: true, get: function() {
      return orchestrator_1.PREVIEW_LAYER_LABELS;
    } });
  }
});

// dist/requirement/documentPort.js
var require_documentPort = __commonJS({
  "dist/requirement/documentPort.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.detectDocumentKind = detectDocumentKind;
    exports2.createRequirementDocumentPort = createRequirementDocumentPort;
    exports2.createMemoryRequirementDocumentPort = createMemoryRequirementDocumentPort;
    var types_1 = require_types4();
    function detectDocumentKind(fileName, mimeType) {
      const lower = String(fileName || "").toLowerCase();
      const mime = String(mimeType || "").toLowerCase();
      if (lower.endsWith(".md") || mime.includes("markdown") || mime === "text/plain")
        return "md";
      if (lower.endsWith(".docx") || mime.includes("wordprocessingml"))
        return "docx";
      if (lower.endsWith(".pdf") || mime === "application/pdf")
        return "pdf";
      return null;
    }
    function toUint8Array(bytes) {
      if (bytes instanceof Uint8Array)
        return bytes;
      if (typeof Buffer !== "undefined" && Buffer.isBuffer(bytes)) {
        const buf = bytes;
        return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      }
      return new Uint8Array(bytes);
    }
    function decodeUtf8(bytes) {
      if (typeof TextDecoder !== "undefined") {
        return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
      }
      return Buffer.from(bytes).toString("utf8");
    }
    function createRequirementDocumentPort(opts = {}) {
      return {
        async extract(file) {
          const kind = detectDocumentKind(file.fileName, file.mimeType);
          if (!kind) {
            return {
              ok: false,
              error: {
                code: "UNSUPPORTED_TYPE",
                message: "\u4EC5\u652F\u6301 .md / .docx / .pdf \u9700\u6C42\u6587\u6863",
                recoverable: true
              }
            };
          }
          const bytes = toUint8Array(file.bytes);
          if (bytes.byteLength <= 0) {
            return {
              ok: false,
              error: {
                code: "EMPTY_FILE",
                message: "\u6587\u4EF6\u4E3A\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9",
                recoverable: true
              }
            };
          }
          if (bytes.byteLength > types_1.REQUIREMENT_LIMITS.maxFileBytes) {
            return {
              ok: false,
              error: {
                code: "FILE_TOO_LARGE",
                message: `\u6587\u4EF6\u8D85\u8FC7 ${Math.round(types_1.REQUIREMENT_LIMITS.maxFileBytes / (1024 * 1024))}MB \u4E0A\u9650`,
                recoverable: true
              }
            };
          }
          try {
            let text = "";
            let pageCount;
            if (kind === "md") {
              text = decodeUtf8(bytes);
            } else if (kind === "docx") {
              if (!opts.docx) {
                return {
                  ok: false,
                  error: {
                    code: "DOCX_PARSER_UNAVAILABLE",
                    message: "\u5F53\u524D\u73AF\u5883\u672A\u914D\u7F6E .docx \u89E3\u6790\u5668",
                    recoverable: true
                  }
                };
              }
              const extracted = await opts.docx.extract(bytes, file.fileName);
              text = extracted.text;
              pageCount = extracted.pageCount;
            } else {
              if (!opts.pdf) {
                return {
                  ok: false,
                  error: {
                    code: "PDF_PARSER_UNAVAILABLE",
                    message: "\u5F53\u524D\u73AF\u5883\u672A\u914D\u7F6E .pdf \u89E3\u6790\u5668",
                    recoverable: true
                  }
                };
              }
              const extracted = await opts.pdf.extract(bytes, file.fileName);
              text = extracted.text;
              pageCount = extracted.pageCount;
              if (typeof pageCount === "number" && pageCount > types_1.REQUIREMENT_LIMITS.maxPdfPages) {
                return {
                  ok: false,
                  error: {
                    code: "PDF_TOO_MANY_PAGES",
                    message: `PDF \u8D85\u8FC7 ${types_1.REQUIREMENT_LIMITS.maxPdfPages} \u9875\u4E0A\u9650`,
                    recoverable: true
                  }
                };
              }
            }
            text = String(text || "").trim();
            if (text.length > types_1.REQUIREMENT_LIMITS.maxExtractedChars) {
              return {
                ok: false,
                error: {
                  code: "TEXT_TOO_LONG",
                  message: `\u62BD\u53D6\u6587\u672C\u8D85\u8FC7 ${types_1.REQUIREMENT_LIMITS.maxExtractedChars} \u5B57\u7B26\u4E0A\u9650`,
                  recoverable: true
                }
              };
            }
            if (!text) {
              return {
                ok: false,
                error: {
                  code: "EMPTY_EXTRACT",
                  message: "\u672A\u80FD\u4ECE\u6587\u6863\u4E2D\u62BD\u53D6\u5230\u6709\u6548\u6587\u672C",
                  recoverable: true
                }
              };
            }
            const meta = {
              fileName: file.fileName,
              mimeType: file.mimeType,
              kind,
              byteSize: bytes.byteLength,
              extractedChars: text.length,
              pageCount
            };
            return { ok: true, text, meta };
          } catch (e) {
            return {
              ok: false,
              error: {
                code: "EXTRACT_FAILED",
                message: e?.message || "\u6587\u6863\u89E3\u6790\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u6216\u6539\u7528 .md",
                recoverable: true
              }
            };
          }
        }
      };
    }
    function createMemoryRequirementDocumentPort() {
      return createRequirementDocumentPort();
    }
  }
});

// dist/requirement/index.js
var require_requirement = __commonJS({
  "dist/requirement/index.js"(exports2) {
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
    __exportStar(require_types4(), exports2);
    __exportStar(require_pipeline(), exports2);
    __exportStar(require_documentPort(), exports2);
  }
});

// dist/persistence/canonical.js
var require_canonical = __commonJS({
  "dist/persistence/canonical.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.canonicalize = canonicalize;
    var VOLATILE_KEY_RE = /^(createdAt|updatedAt|timestamp|ts|now|expiresAt|issuedAt)$/i;
    function isPlainObject(value) {
      return value !== null && typeof value === "object" && !Array.isArray(value) && Object.prototype.toString.call(value) === "[object Object]";
    }
    function canonicalize(value, opts = {}) {
      return JSON.stringify(normalize(value, opts));
    }
    function normalize(value, opts) {
      if (value === null || typeof value !== "object") {
        if (typeof value === "number" && !Number.isFinite(value)) {
          return String(value);
        }
        if (typeof value === "undefined")
          return null;
        return value;
      }
      if (Array.isArray(value)) {
        return value.map((item) => normalize(item, opts));
      }
      if (!isPlainObject(value)) {
        if (value instanceof Date)
          return value.toISOString();
        return String(value);
      }
      const keys = Object.keys(value).sort();
      const out = {};
      for (const key of keys) {
        if (opts.excludeVolatileTimestamps && VOLATILE_KEY_RE.test(key))
          continue;
        const v = value[key];
        if (typeof v === "undefined")
          continue;
        out[key] = normalize(v, opts);
      }
      return out;
    }
  }
});

// dist/persistence/audit.js
var require_audit = __commonJS({
  "dist/persistence/audit.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createAuditEvent = createAuditEvent;
    exports2.redactMeta = redactMeta;
    var SENSITIVE_KEY_RE = /^(schema|brief|theme|password|secret|token|authorization|idcard|mobile|phone|bank|preview|value|values|raw)$/i;
    function createAuditEvent(input) {
      const event = {
        id: input.id || `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: input.type,
        at: input.now || (/* @__PURE__ */ new Date()).toISOString(),
        formKey: input.formKey,
        revisionId: input.revisionId,
        correlationId: input.correlationId,
        actorId: input.actor?.id,
        actorType: input.actor?.type,
        summary: input.summary ? String(input.summary).slice(0, 240) : void 0,
        meta: redactMeta(input.meta)
      };
      if (input.attemptId && String(input.attemptId).trim()) {
        event.attemptId = String(input.attemptId).trim();
      }
      return event;
    }
    function redactMeta(meta) {
      if (!meta)
        return void 0;
      const out = {};
      for (const [key, value] of Object.entries(meta)) {
        if (SENSITIVE_KEY_RE.test(key)) {
          out[key] = "[redacted]";
          continue;
        }
        if (value == null) {
          out[key] = null;
        } else if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
          out[key] = typeof value === "string" && value.length > 200 ? `${value.slice(0, 200)}\u2026` : value;
        } else {
          out[key] = "[redacted]";
        }
      }
      return out;
    }
  }
});

// dist/persistence/errors.js
var require_errors = __commonJS({
  "dist/persistence/errors.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PersistenceError = exports2.LegacyPersistenceNumericCode = exports2.PersistenceErrorCode = void 0;
    exports2.isPersistenceError = isPersistenceError;
    exports2.persistenceErrorFromLegacyCode = persistenceErrorFromLegacyCode;
    exports2.throwPersistence = throwPersistence;
    exports2.PersistenceErrorCode = {
      VALIDATION: "VALIDATION",
      NOT_FOUND: "NOT_FOUND",
      STALE_VERSION: "STALE_VERSION",
      IMMUTABLE_HISTORY: "IMMUTABLE_HISTORY",
      IDEMPOTENCY_CONFLICT: "IDEMPOTENCY_CONFLICT",
      ILLEGAL_TRANSITION: "ILLEGAL_TRANSITION",
      CONFIRMATION_DENIED: "CONFIRMATION_DENIED",
      POLICY_DENIED: "POLICY_DENIED",
      CORRUPTION: "CORRUPTION",
      RECOVERY_REQUIRED: "RECOVERY_REQUIRED"
    };
    exports2.LegacyPersistenceNumericCode = {
      NOT_FOUND_DRAFT: 4002,
      NOT_FOUND_REVISION: 4003,
      VALIDATION: 4004,
      STALE_VERSION: 4090,
      IMMUTABLE_HISTORY: 4091,
      IDEMPOTENCY_CONFLICT: 4092,
      ILLEGAL_TRANSITION: 4093,
      CONFIRMATION_DENIED: 4094,
      POLICY_DENIED: 4095,
      CORRUPTION: 4096,
      RECOVERY_REQUIRED: 4097
    };
    var STABLE_TO_LEGACY = {
      VALIDATION: exports2.LegacyPersistenceNumericCode.VALIDATION,
      NOT_FOUND: exports2.LegacyPersistenceNumericCode.NOT_FOUND_DRAFT,
      STALE_VERSION: exports2.LegacyPersistenceNumericCode.STALE_VERSION,
      IMMUTABLE_HISTORY: exports2.LegacyPersistenceNumericCode.IMMUTABLE_HISTORY,
      IDEMPOTENCY_CONFLICT: exports2.LegacyPersistenceNumericCode.IDEMPOTENCY_CONFLICT,
      ILLEGAL_TRANSITION: exports2.LegacyPersistenceNumericCode.ILLEGAL_TRANSITION,
      CONFIRMATION_DENIED: exports2.LegacyPersistenceNumericCode.CONFIRMATION_DENIED,
      POLICY_DENIED: exports2.LegacyPersistenceNumericCode.POLICY_DENIED,
      CORRUPTION: exports2.LegacyPersistenceNumericCode.CORRUPTION,
      RECOVERY_REQUIRED: exports2.LegacyPersistenceNumericCode.RECOVERY_REQUIRED
    };
    var PersistenceError = class extends Error {
      constructor(opts) {
        super(opts.message);
        this.name = "PersistenceError";
        this.code = opts.code;
        this.legacyCode = opts.legacyCode ?? STABLE_TO_LEGACY[opts.code];
        this.correlationId = opts.correlationId;
        this.details = opts.details;
        if (opts.cause !== void 0) {
          ;
          this.cause = opts.cause;
        }
      }
      /** Shape compatible with existing FileFormStore throw sites (`{ code: number }`). */
      toLegacyShape() {
        return {
          message: this.message,
          code: this.legacyCode,
          stableCode: this.code
        };
      }
    };
    exports2.PersistenceError = PersistenceError;
    function isPersistenceError(err) {
      return err instanceof PersistenceError;
    }
    function persistenceErrorFromLegacyCode(legacyCode, message, extras) {
      let code = exports2.PersistenceErrorCode.VALIDATION;
      if (legacyCode === 4002 || legacyCode === 4003)
        code = exports2.PersistenceErrorCode.NOT_FOUND;
      else if (legacyCode === 4090)
        code = exports2.PersistenceErrorCode.STALE_VERSION;
      else if (legacyCode === 4091)
        code = exports2.PersistenceErrorCode.IMMUTABLE_HISTORY;
      else if (legacyCode === 4092)
        code = exports2.PersistenceErrorCode.IDEMPOTENCY_CONFLICT;
      else if (legacyCode === 4093)
        code = exports2.PersistenceErrorCode.ILLEGAL_TRANSITION;
      else if (legacyCode === 4094)
        code = exports2.PersistenceErrorCode.CONFIRMATION_DENIED;
      else if (legacyCode === 4095)
        code = exports2.PersistenceErrorCode.POLICY_DENIED;
      else if (legacyCode === 4096)
        code = exports2.PersistenceErrorCode.CORRUPTION;
      else if (legacyCode === 4097)
        code = exports2.PersistenceErrorCode.RECOVERY_REQUIRED;
      else if (legacyCode === 4004)
        code = exports2.PersistenceErrorCode.VALIDATION;
      return new PersistenceError({ code, message, legacyCode, ...extras });
    }
    function throwPersistence(opts) {
      const err = new PersistenceError(opts);
      const thrown = Object.assign(new Error(err.message), {
        name: "PersistenceError",
        code: err.legacyCode,
        stableCode: err.code,
        legacyCode: err.legacyCode,
        correlationId: err.correlationId,
        details: err.details
      });
      throw thrown;
    }
  }
});

// dist/persistence/fingerprint.js
var require_fingerprint = __commonJS({
  "dist/persistence/fingerprint.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.computeRequestFingerprint = computeRequestFingerprint;
    exports2.assertIdempotentFingerprintMatch = assertIdempotentFingerprintMatch;
    exports2.fingerprintsEqual = fingerprintsEqual;
    var crypto_1 = require("crypto");
    var canonical_1 = require_canonical();
    var errors_1 = require_errors();
    function computeRequestFingerprint(input) {
      if (!input.operation || !String(input.operation).trim()) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Fingerprint requires a non-empty operation"
        });
      }
      if (!input.idempotencyKey || !String(input.idempotencyKey).trim()) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Fingerprint requires a non-empty idempotencyKey"
        });
      }
      const envelope = {
        operation: String(input.operation).trim(),
        idempotencyKey: String(input.idempotencyKey).trim(),
        request: input.request
      };
      const canonical = (0, canonical_1.canonicalize)(envelope, { excludeVolatileTimestamps: true });
      return (0, crypto_1.createHash)("sha256").update(canonical, "utf8").digest("hex");
    }
    function assertIdempotentFingerprintMatch(storedFingerprint, nextFingerprint, extras) {
      if (!storedFingerprint || !nextFingerprint) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Idempotency fingerprint comparison requires both fingerprints",
          correlationId: extras?.correlationId
        });
      }
      if (storedFingerprint !== nextFingerprint) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.IDEMPOTENCY_CONFLICT,
          message: "Idempotency key reused with a different request fingerprint",
          correlationId: extras?.correlationId,
          details: {
            operation: extras?.operation || "",
            storedFingerprintPrefix: storedFingerprint.slice(0, 12),
            nextFingerprintPrefix: nextFingerprint.slice(0, 12)
          }
        });
      }
    }
    function fingerprintsEqual(a, b) {
      return Boolean(a) && a === b;
    }
  }
});

// dist/persistence/mutationContext.js
var require_mutationContext = __commonJS({
  "dist/persistence/mutationContext.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.LOCAL_COMPAT_ACTOR = void 0;
    exports2.resolveMutationContext = resolveMutationContext;
    exports2.assertNotProductionActor = assertNotProductionActor;
    var errors_1 = require_errors();
    exports2.LOCAL_COMPAT_ACTOR = Object.freeze({
      id: "local-compat",
      type: "local_compat"
    });
    var localCorrelationSeq = 0;
    function nextLocalCorrelationId(seed) {
      localCorrelationSeq += 1;
      const suffix = seed ? String(seed).slice(0, 24) : "anon";
      return `local-corr-${suffix}-${Date.now()}-${localCorrelationSeq}`;
    }
    function resolveMutationContext(input, opts = {}) {
      const actor = input?.actor;
      const correlationId = input?.correlationId;
      if (!opts.allowLocalCompatDefaults) {
        if (!actor || !actor.id || !actor.type) {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.VALIDATION,
            message: "Mutation context requires actor.id and actor.type"
          });
        }
        if (actor.type === "local_compat") {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.POLICY_DENIED,
            message: "local_compat actor is not valid for production mutation contracts"
          });
        }
        if (!correlationId || typeof correlationId !== "string" || !correlationId.trim()) {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.VALIDATION,
            message: "Mutation context requires correlationId"
          });
        }
        return {
          actor: { id: actor.id, type: actor.type },
          correlationId: correlationId.trim(),
          expectedVersion: input?.expectedVersion,
          idempotencyKey: input?.idempotencyKey
        };
      }
      return {
        actor: actor && actor.id && actor.type ? { id: actor.id, type: actor.type } : { ...exports2.LOCAL_COMPAT_ACTOR },
        correlationId: correlationId && correlationId.trim() ? correlationId.trim() : nextLocalCorrelationId(opts.correlationSeed),
        expectedVersion: input?.expectedVersion,
        idempotencyKey: input?.idempotencyKey
      };
    }
    function assertNotProductionActor(actor) {
      if (actor.type === "local_compat") {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.POLICY_DENIED,
          message: "local_compat actor cannot authorize production actions",
          details: { actorId: actor.id, actorType: actor.type }
        });
      }
    }
  }
});

// dist/persistence/publishGate.js
var require_publishGate = __commonJS({
  "dist/persistence/publishGate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.runPublishGates = runPublishGates;
    var validateFormSchema_1 = require_validateFormSchema();
    var expression_1 = require_expression();
    var validateCapabilities_1 = require_validateCapabilities();
    function runPublishGates(schema, platforms = ["web", "vue-h5", "miniapp"]) {
      const errors = [];
      const validation = (0, validateFormSchema_1.validateFormSchema)(schema, { untrustedExpressions: true });
      if (!validation.valid) {
        for (const i of validation.issues) {
          errors.push(`[schema:${i.code}] ${i.path}: ${i.message}`);
        }
      }
      const exprReport = (0, expression_1.classifySchemaExpressions)(schema);
      for (const item of exprReport) {
        if (item.classification.kind === "legacy/untrusted") {
          errors.push(`[expression] ${item.path}: legacy/untrusted \u2014 ${item.classification.reason || item.expression.slice(0, 60)}`);
        }
      }
      const capabilitySummaries = [];
      for (const platform of platforms) {
        const report = (0, validateCapabilities_1.validateCapabilities)(schema, platform);
        capabilitySummaries.push({
          platform,
          summary: report.summary,
          verifiedEligible: report.verifiedEligible
        });
        if (platform === "web" || platform === "vue-h5") {
          const blocking = report.issues.filter((i) => i.support === "unsupported" && i.code === "CAPABILITY_UNSUPPORTED");
          for (const i of blocking) {
            errors.push(`[capability:${platform}] ${i.path}: ${i.message}`);
          }
        }
      }
      return { ok: errors.length === 0, errors, capabilitySummaries };
    }
  }
});

// dist/persistence/publishStateMachine.js
var require_publishStateMachine = __commonJS({
  "dist/persistence/publishStateMachine.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isTerminalPublishState = isTerminalPublishState;
    exports2.listAllowedPublishTransitions = listAllowedPublishTransitions;
    exports2.canTransitionPublishState = canTransitionPublishState;
    exports2.transitionPublishState = transitionPublishState;
    exports2.applyPublishTransition = applyPublishTransition;
    var errors_1 = require_errors();
    var TERMINAL_STATES = /* @__PURE__ */ new Set([
      "synced",
      "cancelled",
      "expired",
      "rolled_back"
    ]);
    var ALLOWED = {
      preflight_pending: /* @__PURE__ */ new Set(["preflight_passed", "failed_retryable"]),
      preflight_passed: /* @__PURE__ */ new Set(["awaiting_confirmation", "cancelled", "expired"]),
      awaiting_confirmation: /* @__PURE__ */ new Set(["publishing", "cancelled", "expired"]),
      publishing: /* @__PURE__ */ new Set(["published", "failed_retryable"]),
      published: /* @__PURE__ */ new Set(["sync_pending", "rolled_back"]),
      sync_pending: /* @__PURE__ */ new Set(["synced", "failed_retryable"]),
      synced: /* @__PURE__ */ new Set(),
      failed_retryable: /* @__PURE__ */ new Set(["publishing", "sync_pending", "cancelled"]),
      cancelled: /* @__PURE__ */ new Set(),
      expired: /* @__PURE__ */ new Set(),
      rolled_back: /* @__PURE__ */ new Set()
    };
    function isTerminalPublishState(state) {
      return TERMINAL_STATES.has(state);
    }
    function listAllowedPublishTransitions(from) {
      return Array.from(ALLOWED[from] || []);
    }
    function canTransitionPublishState(from, to) {
      const next = ALLOWED[from];
      return Boolean(next && next.has(to));
    }
    function transitionPublishState(input) {
      const { from, to } = input;
      if (isTerminalPublishState(from)) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.ILLEGAL_TRANSITION,
          message: `Terminal publish state ${from} cannot transition`,
          correlationId: input.correlationId,
          details: { from, to }
        });
      }
      if (!canTransitionPublishState(from, to)) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.ILLEGAL_TRANSITION,
          message: `Illegal publish transition ${from} -> ${to}`,
          correlationId: input.correlationId,
          details: { from, to, event: input.event || "" }
        });
      }
      if (to === "publishing" && input.confirmationBound !== true) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.CONFIRMATION_DENIED,
          message: "Publishing requires an explicit confirmation binding",
          correlationId: input.correlationId,
          details: { from, to, confirmationBound: input.confirmationBound == null ? "omitted" : "false" }
        });
      }
      return to;
    }
    function applyPublishTransition(attempt, to, extras) {
      const nextState = transitionPublishState({
        from: attempt.state,
        to,
        event: extras?.event,
        confirmationBound: extras?.confirmationBound,
        correlationId: attempt.correlationId
      });
      return {
        ...attempt,
        state: nextState,
        updatedAt: extras?.now || attempt.updatedAt,
        attempts: nextState === "publishing" || nextState === "sync_pending" ? attempt.attempts + (attempt.state === "failed_retryable" ? 1 : 0) : attempt.attempts
      };
    }
  }
});

// dist/persistence/publishingPolicy.js
var require_publishingPolicy = __commonJS({
  "dist/persistence/publishingPolicy.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.DENY_ALL_PRODUCTION_POLICY = void 0;
    exports2.createLocalTestPublishingPolicy = createLocalTestPublishingPolicy;
    exports2.assertPublishingAllowed = assertPublishingAllowed;
    exports2.isProductionEnvironment = isProductionEnvironment;
    exports2.actorMayConfirmPublish = actorMayConfirmPublish;
    var errors_1 = require_errors();
    exports2.DENY_ALL_PRODUCTION_POLICY = {
      evaluate(request) {
        if (request.environment === "production") {
          return {
            allowed: false,
            code: errors_1.PersistenceErrorCode.POLICY_DENIED,
            reason: "Production publish is deny-by-default until identity and deployment gates are approved"
          };
        }
        if (request.actor.type === "ai") {
          return {
            allowed: false,
            code: errors_1.PersistenceErrorCode.POLICY_DENIED,
            reason: "AI actors cannot confirm or execute publish"
          };
        }
        if (request.actor.type === "local_compat") {
          return {
            allowed: false,
            code: errors_1.PersistenceErrorCode.POLICY_DENIED,
            reason: "local_compat actor is not an authorized publishing identity"
          };
        }
        if (request.action === "production_publish") {
          return {
            allowed: false,
            code: errors_1.PersistenceErrorCode.POLICY_DENIED,
            reason: "production_publish remains blocked"
          };
        }
        return { allowed: true, code: null, reason: "local/test policy allow" };
      }
    };
    function createLocalTestPublishingPolicy() {
      return exports2.DENY_ALL_PRODUCTION_POLICY;
    }
    function assertPublishingAllowed(policy, request) {
      const decision = policy.evaluate(request);
      if (!decision.allowed) {
        throw new errors_1.PersistenceError({
          code: decision.code || errors_1.PersistenceErrorCode.POLICY_DENIED,
          message: decision.reason,
          correlationId: request.correlationId,
          details: {
            action: request.action,
            environment: request.environment,
            actorType: request.actor.type
          }
        });
      }
    }
    function isProductionEnvironment(env) {
      return env === "production";
    }
    function actorMayConfirmPublish(actor) {
      return actor.type === "user" || actor.type === "service";
    }
  }
});

// dist/persistence/revisionIntegrity.js
var require_revisionIntegrity = __commonJS({
  "dist/persistence/revisionIntegrity.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.computeRevisionContentHash = computeRevisionContentHash;
    exports2.buildRevisionIntegrity = buildRevisionIntegrity;
    exports2.withRevisionIntegrity = withRevisionIntegrity;
    exports2.assertContentHashMatch = assertContentHashMatch;
    var crypto_1 = require("crypto");
    var canonical_1 = require_canonical();
    var errors_1 = require_errors();
    function computeRevisionContentHash(snapshot) {
      const payload = {
        schema: snapshot.schema,
        brief: snapshot.brief ?? null,
        authoringSnapshot: snapshot.authoringSnapshot ?? null
      };
      const canonical = (0, canonical_1.canonicalize)(payload, { excludeVolatileTimestamps: true });
      return (0, crypto_1.createHash)("sha256").update(canonical, "utf8").digest("hex");
    }
    function buildRevisionIntegrity(input) {
      if (!input.actor?.id || !input.actor?.type) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Revision integrity requires actor"
        });
      }
      if (!input.correlationId || !String(input.correlationId).trim()) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Revision integrity requires correlationId"
        });
      }
      if (!input.source || !String(input.source).trim()) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Revision integrity requires source"
        });
      }
      const contentHash = computeRevisionContentHash({
        schema: input.schema,
        brief: input.brief,
        authoringSnapshot: input.authoringSnapshot
      });
      const meta = {
        contentHash,
        parentRevisionId: input.parentRevisionId ?? null,
        actorId: input.actor.id,
        actorType: input.actor.type,
        source: String(input.source).trim(),
        correlationId: String(input.correlationId).trim(),
        acceptedChangeSummary: input.acceptedChangeSummary
      };
      if (input.storeRevision != null)
        meta.storeRevision = input.storeRevision;
      if (input.etag != null)
        meta.etag = input.etag;
      return meta;
    }
    function withRevisionIntegrity(revision, integrity) {
      return {
        ...revision,
        schema: revision.schema,
        brief: revision.brief,
        ...integrity
      };
    }
    function assertContentHashMatch(expectedHash, actualHash, extras) {
      if (expectedHash !== actualHash) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.VALIDATION,
          message: "Revision content hash mismatch",
          correlationId: extras?.correlationId,
          details: {
            revisionId: extras?.revisionId || "",
            expectedPrefix: expectedHash.slice(0, 12),
            actualPrefix: actualHash.slice(0, 12)
          }
        });
      }
    }
  }
});

// dist/persistence/storeEnvelope.js
var require_storeEnvelope = __commonJS({
  "dist/persistence/storeEnvelope.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.STORE_ENVELOPE_VERSION = void 0;
    exports2.emptyStoreBody = emptyStoreBody;
    exports2.computeStoreIntegrityHash = computeStoreIntegrityHash;
    exports2.sealEnvelope = sealEnvelope;
    exports2.parseStoreEnvelope = parseStoreEnvelope;
    exports2.dryRunMigrateStoreEnvelope = dryRunMigrateStoreEnvelope;
    var crypto_1 = require("crypto");
    var canonical_1 = require_canonical();
    var errors_1 = require_errors();
    exports2.STORE_ENVELOPE_VERSION = 1;
    function emptyStoreBody() {
      return {
        drafts: {},
        revisions: {},
        publishes: {},
        publishAttempts: {},
        auditEvents: [],
        idempotency: {},
        revisionCounter: 0
      };
    }
    function computeStoreIntegrityHash(body) {
      return (0, crypto_1.createHash)("sha256").update((0, canonical_1.canonicalize)(body), "utf8").digest("hex");
    }
    function sealEnvelope(body, envelopeVersion = exports2.STORE_ENVELOPE_VERSION) {
      return {
        envelopeVersion,
        integrityHash: computeStoreIntegrityHash(body),
        body
      };
    }
    function isPlainObject(value) {
      return Boolean(value) && typeof value === "object" && !Array.isArray(value);
    }
    function looksLikeLegacyBody(value) {
      if (!isPlainObject(value))
        return false;
      return isPlainObject(value.drafts) && isPlainObject(value.revisions) && isPlainObject(value.publishes) && isPlainObject(value.idempotency);
    }
    function looksLikeEnvelope(value) {
      return isPlainObject(value) && typeof value.envelopeVersion === "number" && isPlainObject(value.body);
    }
    function normalizeBody(raw) {
      const drafts = isPlainObject(raw.drafts) ? raw.drafts : null;
      const revisions = isPlainObject(raw.revisions) ? raw.revisions : null;
      const publishes = isPlainObject(raw.publishes) ? raw.publishes : null;
      if (!drafts || !revisions || !publishes) {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.CORRUPTION,
          message: "Store body missing required record maps"
        });
      }
      const idempotencyRaw = isPlainObject(raw.idempotency) ? raw.idempotency : {};
      const idempotency = {};
      for (const [key, value] of Object.entries(idempotencyRaw)) {
        if (isPlainObject(value) && typeof value.fingerprint === "string" && "result" in value) {
          idempotency[key] = {
            fingerprint: value.fingerprint,
            result: value.result,
            storedAt: typeof value.storedAt === "string" ? value.storedAt : ""
          };
        } else {
          idempotency[key] = {
            fingerprint: "",
            result: value,
            storedAt: ""
          };
        }
      }
      const publishAttempts = isPlainObject(raw.publishAttempts) ? raw.publishAttempts : {};
      const auditEvents = Array.isArray(raw.auditEvents) ? raw.auditEvents : [];
      const revisionCounter = typeof raw.revisionCounter === "number" && Number.isFinite(raw.revisionCounter) ? Math.max(0, Math.floor(raw.revisionCounter)) : Object.keys(revisions).length;
      return {
        drafts,
        revisions,
        publishes,
        publishAttempts,
        auditEvents,
        idempotency,
        revisionCounter
      };
    }
    function parseStoreEnvelope(rawText) {
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new errors_1.PersistenceError({
          code: errors_1.PersistenceErrorCode.CORRUPTION,
          message: "Store state is not valid JSON"
        });
      }
      if (looksLikeEnvelope(parsed)) {
        const version = parsed.envelopeVersion;
        if (version !== exports2.STORE_ENVELOPE_VERSION) {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.RECOVERY_REQUIRED,
            message: `Unsupported store envelope version ${version}`,
            details: { envelopeVersion: version, expected: exports2.STORE_ENVELOPE_VERSION }
          });
        }
        if (!isPlainObject(parsed.body)) {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.CORRUPTION,
            message: "Store envelope body is invalid"
          });
        }
        const body = normalizeBody(parsed.body);
        const expectedHash = computeStoreIntegrityHash(body);
        const actualHash = typeof parsed.integrityHash === "string" ? parsed.integrityHash : "";
        if (actualHash !== expectedHash) {
          throw new errors_1.PersistenceError({
            code: errors_1.PersistenceErrorCode.CORRUPTION,
            message: "Store integrity hash mismatch",
            details: {
              expectedPrefix: expectedHash.slice(0, 12),
              actualPrefix: actualHash.slice(0, 12)
            }
          });
        }
        return sealEnvelope(body, version);
      }
      if (looksLikeLegacyBody(parsed)) {
        const body = normalizeBody(parsed);
        return sealEnvelope(body, exports2.STORE_ENVELOPE_VERSION);
      }
      throw new errors_1.PersistenceError({
        code: errors_1.PersistenceErrorCode.CORRUPTION,
        message: "Store state shape is invalid"
      });
    }
    function dryRunMigrateStoreEnvelope(raw) {
      const target = exports2.STORE_ENVELOPE_VERSION;
      const notes = [];
      const changes = [];
      if (raw == null) {
        return {
          sourceEnvelopeVersion: null,
          targetEnvelopeVersion: target,
          wouldMutate: false,
          changes: [
            {
              path: "/",
              from: "absent",
              to: `envelope v${target} empty body`
            }
          ],
          validForLoad: true,
          notes: ["Absent store initializes to empty envelope on first write"]
        };
      }
      if (looksLikeEnvelope(raw)) {
        const version = raw.envelopeVersion;
        if (version === target) {
          try {
            const body = normalizeBody(raw.body);
            const expected = computeStoreIntegrityHash(body);
            const actual = typeof raw.integrityHash === "string" ? raw.integrityHash : "";
            if (actual !== expected) {
              notes.push("Integrity hash mismatch \u2014 load will fail with CORRUPTION");
              return {
                sourceEnvelopeVersion: version,
                targetEnvelopeVersion: target,
                wouldMutate: false,
                changes: [],
                validForLoad: false,
                notes
              };
            }
          } catch (err) {
            notes.push(err instanceof Error ? err.message : "invalid body");
            return {
              sourceEnvelopeVersion: version,
              targetEnvelopeVersion: target,
              wouldMutate: false,
              changes: [],
              validForLoad: false,
              notes
            };
          }
          notes.push("Already at target envelope version; no migration needed");
          return {
            sourceEnvelopeVersion: version,
            targetEnvelopeVersion: target,
            wouldMutate: false,
            changes: [],
            validForLoad: true,
            notes
          };
        }
        changes.push({
          path: "/envelopeVersion",
          from: String(version),
          to: String(target)
        });
        notes.push("Version upgrade would require an approved migrator; not applied in dry-run");
        return {
          sourceEnvelopeVersion: version,
          targetEnvelopeVersion: target,
          wouldMutate: false,
          changes,
          validForLoad: false,
          notes
        };
      }
      if (looksLikeLegacyBody(raw)) {
        changes.push({
          path: "/",
          from: "legacy-unversioned",
          to: `envelope v${target}`
        });
        changes.push({
          path: "/body/publishAttempts",
          from: "absent",
          to: "{}"
        });
        changes.push({
          path: "/body/auditEvents",
          from: "absent",
          to: "[]"
        });
        changes.push({
          path: "/integrityHash",
          from: "absent",
          to: "sha256(body)"
        });
        notes.push("Legacy body can be upgraded in-memory on next successful persist; dry-run does not write");
        return {
          sourceEnvelopeVersion: 0,
          targetEnvelopeVersion: target,
          wouldMutate: false,
          changes,
          validForLoad: true,
          notes
        };
      }
      notes.push("Unrecognized shape \u2014 load will fail with CORRUPTION");
      return {
        sourceEnvelopeVersion: null,
        targetEnvelopeVersion: target,
        wouldMutate: false,
        changes: [],
        validForLoad: false,
        notes
      };
    }
  }
});

// dist/persistence/storeLock.js
var require_storeLock = __commonJS({
  "dist/persistence/storeLock.js"(exports2) {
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
    var __setModuleDefault = exports2 && exports2.__setModuleDefault || (Object.create ? function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    } : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports2 && exports2.__importStar || /* @__PURE__ */ function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    }();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.acquireStoreLock = acquireStoreLock;
    exports2.withStoreLock = withStoreLock;
    var fs = __importStar(require("fs"));
    var errors_1 = require_errors();
    function sleepSync(ms) {
      const end = Date.now() + Math.max(0, ms);
      while (Date.now() < end) {
      }
    }
    function readLockPayload(lockPath) {
      try {
        const raw = JSON.parse(fs.readFileSync(lockPath, "utf8"));
        if (raw && typeof raw.pid === "number" && typeof raw.acquiredAtMs === "number" && typeof raw.acquiredAt === "string") {
          return raw;
        }
        return null;
      } catch {
        return null;
      }
    }
    function acquireStoreLock(opts) {
      const timeoutMs = opts.timeoutMs ?? 3e3;
      const staleMs = opts.staleMs ?? 1e4;
      const retryDelayMs = opts.retryDelayMs ?? 25;
      const nowFn = opts.now ?? Date.now;
      const started = nowFn();
      while (nowFn() - started <= timeoutMs) {
        try {
          const fd = fs.openSync(opts.lockPath, "wx");
          const payload = {
            pid: process.pid,
            acquiredAt: new Date(nowFn()).toISOString(),
            acquiredAtMs: nowFn()
          };
          fs.writeFileSync(fd, JSON.stringify(payload), "utf8");
          fs.closeSync(fd);
          return {
            release: () => {
              try {
                fs.unlinkSync(opts.lockPath);
              } catch {
              }
            }
          };
        } catch (err) {
          if (!err || err.code !== "EEXIST" && err.code !== "EPERM") {
            throw new errors_1.PersistenceError({
              code: errors_1.PersistenceErrorCode.RECOVERY_REQUIRED,
              message: "Unable to acquire store lock"
            });
          }
          const existing = readLockPayload(opts.lockPath);
          const age = existing ? nowFn() - existing.acquiredAtMs : Number.POSITIVE_INFINITY;
          if (age > staleMs) {
            try {
              fs.unlinkSync(opts.lockPath);
              continue;
            } catch {
            }
          }
          sleepSync(retryDelayMs);
        }
      }
      throw new errors_1.PersistenceError({
        code: errors_1.PersistenceErrorCode.RECOVERY_REQUIRED,
        message: "Store lock acquisition timed out",
        details: { timeoutMs }
      });
    }
    async function withStoreLock(opts, fn) {
      const held = acquireStoreLock(opts);
      try {
        return await fn();
      } finally {
        held.release();
      }
    }
  }
});

// dist/persistence/fileStore.js
var require_fileStore = __commonJS({
  "dist/persistence/fileStore.js"(exports2) {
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
    var __setModuleDefault = exports2 && exports2.__setModuleDefault || (Object.create ? function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    } : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports2 && exports2.__importStar || /* @__PURE__ */ function() {
      var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function(o2) {
          var ar = [];
          for (var k in o2) if (Object.prototype.hasOwnProperty.call(o2, k)) ar[ar.length] = k;
          return ar;
        };
        return ownKeys(o);
      };
      return function(mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) {
          for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        }
        __setModuleDefault(result, mod);
        return result;
      };
    }();
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.dryRunMigrateStoreEnvelope = exports2.FileFormStore = void 0;
    var fs = __importStar(require("fs"));
    var path2 = __importStar(require("path"));
    var canonical_1 = require_canonical();
    var audit_1 = require_audit();
    var errors_1 = require_errors();
    var fingerprint_1 = require_fingerprint();
    var mutationContext_1 = require_mutationContext();
    var publishGate_1 = require_publishGate();
    var publishStateMachine_1 = require_publishStateMachine();
    var publishingPolicy_1 = require_publishingPolicy();
    var revisionIntegrity_1 = require_revisionIntegrity();
    var storeEnvelope_1 = require_storeEnvelope();
    var storeLock_1 = require_storeLock();
    function clone(v) {
      return JSON.parse(JSON.stringify(v));
    }
    function generateKey() {
      return `form_studio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }
    function nextVersion(current) {
      const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(current || "v0.0.0");
      if (!m)
        return "v0.1.0";
      const major = Number(m[1]);
      const minor = Number(m[2]);
      const patch = Number(m[3]);
      if (patch >= 9)
        return `v${major}.${minor + 1}.0`;
      return `v${major}.${minor}.${patch + 1}`;
    }
    function revisionId(formKey, version) {
      return `rev_${formKey}_${version.replace(/\./g, "_")}`;
    }
    function adapterPublishActor(actor) {
      if (actor.type === "local_compat") {
        return { id: "file-form-store", type: "system" };
      }
      return actor;
    }
    var FileFormStore = class {
      constructor(opts) {
        this.policy = (0, publishingPolicy_1.createLocalTestPublishingPolicy)();
        this.rootDir = opts.rootDir;
        this.statePath = path2.join(this.rootDir, "form-store.json");
        this.lockPath = path2.join(this.rootDir, "form-store.lock");
        this.lockTimeoutMs = opts.lockTimeoutMs ?? 3e3;
        this.lockStaleMs = opts.lockStaleMs ?? 1e4;
        fs.mkdirSync(this.rootDir, { recursive: true });
        this.state = this.loadBody();
      }
      /** Dry-run envelope migration against current on-disk bytes (or absent). Never writes. */
      dryRunMigration() {
        if (!fs.existsSync(this.statePath)) {
          return (0, storeEnvelope_1.dryRunMigrateStoreEnvelope)(null);
        }
        const text = fs.readFileSync(this.statePath, "utf8");
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch {
          return (0, storeEnvelope_1.dryRunMigrateStoreEnvelope)({ invalid: true });
        }
        return (0, storeEnvelope_1.dryRunMigrateStoreEnvelope)(parsed);
      }
      listAuditEvents(opts) {
        const sorted = [...this.state.auditEvents].sort((a, b) => {
          const byAt = a.at.localeCompare(b.at);
          return byAt !== 0 ? byAt : a.id.localeCompare(b.id);
        });
        return pageSlice(sorted, opts).items;
      }
      listPublishAttempts(formKey, opts) {
        this.reloadFromDisk();
        let items = Object.values(this.state.publishAttempts);
        if (formKey)
          items = items.filter((p) => p.formKey === formKey);
        items.sort((a, b) => {
          const byAt = a.createdAt.localeCompare(b.createdAt);
          return byAt !== 0 ? byAt : a.id.localeCompare(b.id);
        });
        return pageSlice(items, opts).items.map(clone);
      }
      /** Canonical local publish-attempt lookup (SSOT in form-store.json). */
      getPublishAttempt(id) {
        this.reloadFromDisk();
        const attempt = this.state.publishAttempts[id];
        return attempt ? clone(attempt) : null;
      }
      /** Upsert a publish-attempt into the canonical local ledger. */
      async upsertPublishAttempt(record) {
        return this.withMutationLock(() => {
          if (!record?.id || typeof record.id !== "string") {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.VALIDATION,
              message: "Publish attempt id is required"
            });
          }
          this.state.publishAttempts[record.id] = clone(record);
          this.persist();
          return clone(record);
        });
      }
      /**
       * Peek fingerprint-bound idempotency for orchestrated confirmed publishes.
       * Returns null on miss; throws IDEMPOTENCY_CONFLICT on fingerprint mismatch.
       * Empty stored fingerprints are rebound once (legacy local JSON compatibility).
       */
      async peekFingerprintIdempotency(slot, fingerprint) {
        return this.withMutationLock(() => {
          const replay = this.readIdempotency(slot, fingerprint);
          if (!replay)
            return null;
          if (replay.didBindLegacy)
            this.persist();
          return replay.result;
        });
      }
      /** Persist fingerprint-bound idempotency result into the canonical store. */
      async putFingerprintIdempotency(slot, fingerprint, result) {
        await this.withMutationLock(() => {
          this.writeIdempotency(slot, fingerprint, result, (/* @__PURE__ */ new Date()).toISOString());
          this.persist();
        });
      }
      /**
       * Import legacy publish-orchestration.json attempts/idempotency into the canonical
       * store without silently discarding existing records.
       *
       * - Exact duplicate attempt/idempotency records are treated as already imported.
       * - Any divergent duplicate id/slot fails with CORRUPTION before archive; legacy
       *   source file is left in place for recovery.
       */
      async importLegacyOrchestrationFile(legacyPath) {
        return this.withMutationLock(() => {
          if (!fs.existsSync(legacyPath)) {
            return { importedAttempts: 0, importedIdempotency: 0, archived: false };
          }
          let raw;
          try {
            raw = JSON.parse(fs.readFileSync(legacyPath, "utf8"));
          } catch {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.CORRUPTION,
              message: "Legacy publish orchestration state is corrupt"
            });
          }
          if (!raw || typeof raw !== "object") {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.CORRUPTION,
              message: "Legacy publish orchestration state shape is invalid"
            });
          }
          const attempts = raw.attempts && typeof raw.attempts === "object" ? raw.attempts : {};
          const idem = raw.idempotency && typeof raw.idempotency === "object" ? raw.idempotency : {};
          const toImportAttempts = [];
          for (const [id, value] of Object.entries(attempts)) {
            const mapped = mapLegacyOrchestrationAttempt(id, value);
            if (!mapped) {
              (0, errors_1.throwPersistence)({
                code: errors_1.PersistenceErrorCode.CORRUPTION,
                message: `Legacy publish attempt ${id} could not be mapped`
              });
            }
            const existing = this.state.publishAttempts[id];
            if (existing) {
              if ((0, canonical_1.canonicalize)(existing) !== (0, canonical_1.canonicalize)(mapped)) {
                (0, errors_1.throwPersistence)({
                  code: errors_1.PersistenceErrorCode.CORRUPTION,
                  message: `Legacy publish attempt ${id} conflicts with canonical store record`,
                  details: {
                    kind: "legacy_attempt_conflict",
                    attemptId: id,
                    legacyPath
                  }
                });
              }
              continue;
            }
            toImportAttempts.push(mapped);
          }
          const toImportIdempotency = [];
          for (const [slot, value] of Object.entries(idem)) {
            if (!value || typeof value !== "object") {
              (0, errors_1.throwPersistence)({
                code: errors_1.PersistenceErrorCode.CORRUPTION,
                message: `Legacy idempotency slot ${slot} is corrupt`
              });
            }
            const entry = value;
            const mapped = {
              fingerprint: typeof entry.fingerprint === "string" ? entry.fingerprint : "",
              result: entry.result,
              storedAt: typeof entry.storedAt === "string" ? entry.storedAt : ""
            };
            const existing = this.state.idempotency[slot];
            if (existing) {
              if ((0, canonical_1.canonicalize)(existing) !== (0, canonical_1.canonicalize)(mapped)) {
                (0, errors_1.throwPersistence)({
                  code: errors_1.PersistenceErrorCode.CORRUPTION,
                  message: `Legacy idempotency slot ${slot} conflicts with canonical store record`,
                  details: {
                    kind: "legacy_idempotency_conflict",
                    slot,
                    legacyPath
                  }
                });
              }
              continue;
            }
            toImportIdempotency.push({ slot, record: mapped });
          }
          for (const mapped of toImportAttempts) {
            this.state.publishAttempts[mapped.id] = mapped;
          }
          for (const item of toImportIdempotency) {
            this.state.idempotency[item.slot] = item.record;
          }
          const importedAttempts = toImportAttempts.length;
          const importedIdempotency = toImportIdempotency.length;
          if (importedAttempts > 0 || importedIdempotency > 0) {
            this.persist();
          }
          const archivePath = `${legacyPath}.legacy-imported`;
          try {
            fs.renameSync(legacyPath, archivePath);
          } catch {
            return { importedAttempts, importedIdempotency, archived: false };
          }
          return { importedAttempts, importedIdempotency, archived: true };
        });
      }
      listDraftsPage(opts) {
        const items = Object.values(this.state.drafts).map((d) => ({
          key: d.key,
          name: d.name,
          version: d.version,
          status: d.status,
          updatedAt: d.meta.updatedAt
        })).sort((a, b) => {
          const byKey = a.key.localeCompare(b.key);
          return byKey !== 0 ? byKey : a.updatedAt.localeCompare(b.updatedAt);
        });
        return pageSlice(items, opts);
      }
      listRevisionsPage(formKey, opts) {
        const items = Object.values(this.state.revisions).filter((r) => r.formKey === formKey).sort((a, b) => {
          const byCreated = a.createdAt.localeCompare(b.createdAt);
          if (byCreated !== 0)
            return byCreated;
          const byStore = (a.storeRevision || 0) - (b.storeRevision || 0);
          return byStore !== 0 ? byStore : a.id.localeCompare(b.id);
        }).map(clone);
        return pageSlice(items, opts);
      }
      loadBody() {
        if (!fs.existsSync(this.statePath)) {
          return (0, storeEnvelope_1.emptyStoreBody)();
        }
        try {
          const text = fs.readFileSync(this.statePath, "utf8");
          return (0, storeEnvelope_1.parseStoreEnvelope)(text).body;
        } catch (err) {
          if (err instanceof errors_1.PersistenceError) {
            (0, errors_1.throwPersistence)({
              code: err.code,
              message: err.message,
              details: err.details,
              legacyCode: err.legacyCode
            });
          }
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.CORRUPTION,
            message: "Store state could not be loaded"
          });
        }
      }
      reloadFromDisk() {
        this.state = this.loadBody();
      }
      persist() {
        const envelope = (0, storeEnvelope_1.sealEnvelope)(this.state);
        const tmp = `${this.statePath}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(envelope, null, 2), "utf8");
        fs.renameSync(tmp, this.statePath);
      }
      /**
       * Caller-supplied mutation correlation only. Never invents a local-compat id —
       * lock-failure audits must omit correlation when the caller did not supply one.
       */
      callerCorrelationId(input) {
        const raw = input?.mutation?.correlationId;
        if (typeof raw === "string" && raw.trim())
          return raw.trim();
        return void 0;
      }
      async withMutationLock(fn, opts) {
        try {
          return await (0, storeLock_1.withStoreLock)({
            lockPath: this.lockPath,
            timeoutMs: this.lockTimeoutMs,
            staleMs: this.lockStaleMs
          }, async () => {
            this.reloadFromDisk();
            return await fn();
          });
        } catch (err) {
          const isLockFail = err instanceof errors_1.PersistenceError && err.code === errors_1.PersistenceErrorCode.RECOVERY_REQUIRED || err?.stableCode === errors_1.PersistenceErrorCode.RECOVERY_REQUIRED || err?.code === errors_1.LegacyPersistenceNumericCode.RECOVERY_REQUIRED;
          if (isLockFail) {
            const correlationId = opts?.correlationId && String(opts.correlationId).trim() ? String(opts.correlationId).trim() : void 0;
            this.appendAuditUnlocked((0, audit_1.createAuditEvent)({
              type: "lock_timeout",
              summary: "Store lock acquisition failed",
              ...correlationId ? { correlationId } : {},
              meta: { code: errors_1.PersistenceErrorCode.RECOVERY_REQUIRED }
            }));
          }
          if (err instanceof errors_1.PersistenceError) {
            (0, errors_1.throwPersistence)({
              code: err.code,
              message: err.message,
              details: err.details,
              legacyCode: err.legacyCode,
              correlationId: err.correlationId
            });
          }
          throw err;
        }
      }
      /** Best-effort audit when lock failed — may no-op if state unreadable. */
      appendAuditUnlocked(event) {
        try {
          if (!fs.existsSync(this.statePath))
            return;
          this.reloadFromDisk();
          this.state.auditEvents.push(event);
          this.persist();
        } catch {
        }
      }
      appendAudit(event) {
        this.state.auditEvents.push(event);
      }
      resolveCtx(input) {
        return (0, mutationContext_1.resolveMutationContext)({
          ...input?.mutation || {},
          expectedVersion: input?.mutation?.expectedVersion ?? input?.expectedVersion,
          idempotencyKey: input?.mutation?.idempotencyKey ?? input?.idempotencyKey
        }, { allowLocalCompatDefaults: true });
      }
      readIdempotency(slot, fingerprint, correlationId) {
        const existing = this.state.idempotency[slot];
        if (!existing)
          return null;
        try {
          if (!existing.fingerprint) {
            existing.fingerprint = fingerprint;
            return { result: clone(existing.result), didBindLegacy: true };
          }
          (0, fingerprint_1.assertIdempotentFingerprintMatch)(existing.fingerprint, fingerprint, { correlationId });
          return { result: clone(existing.result), didBindLegacy: false };
        } catch (err) {
          if (err instanceof errors_1.PersistenceError && err.code === errors_1.PersistenceErrorCode.IDEMPOTENCY_CONFLICT) {
            this.appendAudit((0, audit_1.createAuditEvent)({
              type: "idempotency_conflict",
              correlationId,
              summary: "Idempotency key reused with different fingerprint",
              meta: { slot }
            }));
            this.persist();
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.IDEMPOTENCY_CONFLICT,
              message: err.message,
              correlationId,
              details: err.details
            });
          }
          throw err;
        }
      }
      writeIdempotency(slot, fingerprint, result, now) {
        this.state.idempotency[slot] = {
          fingerprint,
          result: clone(result),
          storedAt: now
        };
      }
      async saveDraft(input) {
        return this.withMutationLock(() => this.saveDraftLocked(input, { sourceOverride: void 0 }), {
          correlationId: this.callerCorrelationId(input)
        });
      }
      saveDraftLocked(input, opts = {}) {
        const ctx = this.resolveCtx(input);
        const fingerprint = input.idempotencyKey ? (0, fingerprint_1.computeRequestFingerprint)({
          operation: "saveDraft",
          idempotencyKey: input.idempotencyKey,
          request: {
            key: input.key || null,
            name: input.name || null,
            schema: input.schema,
            brief: input.brief ?? null,
            theme: input.theme ?? null,
            expectedVersion: input.expectedVersion ?? null,
            author: input.author || null,
            source: opts.sourceOverride || input.source || "save",
            changeSummary: input.changeSummary || null,
            appendRevision: input.appendRevision !== false,
            actorId: ctx.actor.id,
            actorType: ctx.actor.type
          }
        }) : "";
        const idemSlot = input.idempotencyKey ? `save:${input.idempotencyKey}` : "";
        if (idemSlot && !opts.skipIdempotency) {
          const replay = this.readIdempotency(idemSlot, fingerprint, ctx.correlationId);
          if (replay) {
            if (replay.didBindLegacy)
              this.persist();
            return replay.result;
          }
        }
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const isNew = !input.key;
        const key = input.key || generateKey();
        const prev = this.state.drafts[key];
        if (!isNew && !prev) {
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.NOT_FOUND,
            message: `\u8868\u5355 ${key} \u4E0D\u5B58\u5728`,
            legacyCode: errors_1.LegacyPersistenceNumericCode.NOT_FOUND_DRAFT,
            correlationId: ctx.correlationId
          });
        }
        if (input.expectedVersion != null && prev && prev.version !== input.expectedVersion) {
          this.appendAudit((0, audit_1.createAuditEvent)({
            type: "draft_conflict",
            formKey: key,
            correlationId: ctx.correlationId,
            actor: ctx.actor,
            summary: "Stale expectedVersion on save",
            meta: { expectedVersion: input.expectedVersion, actualVersion: prev.version },
            now
          }));
          this.persist();
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.STALE_VERSION,
            message: `\u7248\u672C\u51B2\u7A81: expected ${input.expectedVersion}, actual ${prev.version}`,
            correlationId: ctx.correlationId
          });
        }
        const version = isNew ? "v0.1.0" : nextVersion(prev.version);
        let revisionIdCreated;
        const source = opts.sourceOverride || input.source || "save";
        if (input.appendRevision !== false) {
          revisionIdCreated = revisionId(key, version);
          if (this.state.revisions[revisionIdCreated]) {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.IMMUTABLE_HISTORY,
              message: `revision \u5DF2\u5B58\u5728\u4E14\u4E0D\u53EF\u53D8: ${revisionIdCreated}`,
              correlationId: ctx.correlationId
            });
          }
          this.state.revisionCounter += 1;
          const storeRevision = this.state.revisionCounter;
          const brief = input.brief != null ? clone(input.brief) : prev?.brief || null;
          const schema = clone(input.schema);
          const integrity = (0, revisionIntegrity_1.buildRevisionIntegrity)({
            schema,
            brief,
            parentRevisionId: prev?.meta.lastRevisionId || null,
            actor: ctx.actor,
            source,
            correlationId: ctx.correlationId,
            acceptedChangeSummary: input.changeSummary,
            storeRevision,
            etag: `etag_${storeRevision}`
          });
          const rev = {
            id: revisionIdCreated,
            formKey: key,
            version,
            schema,
            brief,
            author: input.author || ctx.actor.id,
            source,
            changeSummary: input.changeSummary,
            createdAt: now,
            immutable: true,
            contentHash: integrity.contentHash,
            parentRevisionId: integrity.parentRevisionId,
            actorId: integrity.actorId,
            actorType: integrity.actorType,
            correlationId: integrity.correlationId,
            acceptedChangeSummary: integrity.acceptedChangeSummary,
            storeRevision: integrity.storeRevision,
            etag: integrity.etag
          };
          this.state.revisions[revisionIdCreated] = rev;
        }
        const record = {
          key,
          name: input.name || prev?.name || "\u672A\u547D\u540D\u8868\u5355",
          schema: clone(input.schema),
          brief: input.brief != null ? clone(input.brief) : prev?.brief || null,
          theme: input.theme != null ? clone(input.theme) : prev?.theme,
          status: "draft",
          version,
          meta: {
            createdAt: prev?.meta.createdAt || now,
            updatedAt: now,
            lastRevisionId: revisionIdCreated || prev?.meta.lastRevisionId
          }
        };
        this.state.drafts[key] = record;
        const result = {
          key,
          version,
          status: record.status,
          revisionId: revisionIdCreated
        };
        this.appendAudit((0, audit_1.createAuditEvent)({
          type: source === "rollback" ? "restore" : "draft_save",
          formKey: key,
          revisionId: revisionIdCreated,
          correlationId: ctx.correlationId,
          actor: ctx.actor,
          summary: input.changeSummary || source,
          meta: { version, source },
          now
        }));
        if (idemSlot && !opts.skipIdempotency) {
          this.writeIdempotency(idemSlot, fingerprint, result, now);
        }
        this.persist();
        return result;
      }
      async getDraft(key) {
        const d = this.state.drafts[key];
        if (!d) {
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.NOT_FOUND,
            message: `\u8868\u5355 ${key} \u4E0D\u5B58\u5728`,
            legacyCode: errors_1.LegacyPersistenceNumericCode.NOT_FOUND_DRAFT
          });
        }
        return clone(d);
      }
      async listDrafts() {
        return this.listDraftsPage().items;
      }
      async listRevisions(formKey) {
        return this.listRevisionsPage(formKey).items;
      }
      async getRevision(revisionIdValue) {
        const r = this.state.revisions[revisionIdValue];
        if (!r) {
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.NOT_FOUND,
            message: `revision ${revisionIdValue} \u4E0D\u5B58\u5728`,
            legacyCode: errors_1.LegacyPersistenceNumericCode.NOT_FOUND_REVISION
          });
        }
        return clone(r);
      }
      async testPublish(input) {
        return this.withMutationLock(() => this.testPublishLocked(input), {
          correlationId: this.callerCorrelationId(input)
        });
      }
      testPublishLocked(input) {
        const ctx = this.resolveCtx(input);
        const publishActor = adapterPublishActor(ctx.actor);
        const platforms = input.platforms || ["web", "vue-h5", "miniapp"];
        const fingerprint = (0, fingerprint_1.computeRequestFingerprint)({
          operation: "testPublish",
          idempotencyKey: input.idempotencyKey,
          request: {
            key: input.key,
            expectedVersion: input.expectedVersion ?? null,
            platforms,
            environment: "test",
            actorId: publishActor.id,
            actorType: publishActor.type
          }
        });
        const idemSlot = `testPublish:${input.idempotencyKey}`;
        const replay = this.readIdempotency(idemSlot, fingerprint, ctx.correlationId);
        if (replay) {
          if (replay.didBindLegacy)
            this.persist();
          return replay.result;
        }
        const draft = this.state.drafts[input.key];
        if (!draft) {
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.NOT_FOUND,
            message: `\u8868\u5355 ${input.key} \u4E0D\u5B58\u5728`,
            legacyCode: errors_1.LegacyPersistenceNumericCode.NOT_FOUND_DRAFT,
            correlationId: ctx.correlationId
          });
        }
        if (input.expectedVersion && draft.version !== input.expectedVersion) {
          (0, errors_1.throwPersistence)({
            code: errors_1.PersistenceErrorCode.STALE_VERSION,
            message: `\u7248\u672C\u51B2\u7A81: expected ${input.expectedVersion}, actual ${draft.version}`,
            correlationId: ctx.correlationId
          });
        }
        const revisionIdValue = draft.meta.lastRevisionId || "";
        const rev = revisionIdValue ? this.state.revisions[revisionIdValue] : void 0;
        const contentHash = rev?.contentHash || "";
        (0, publishingPolicy_1.assertPublishingAllowed)(this.policy, {
          actor: publishActor,
          action: "test_publish",
          environment: "test",
          formKey: input.key,
          revisionId: revisionIdValue,
          contentHash,
          correlationId: ctx.correlationId
        });
        const gates = (0, publishGate_1.runPublishGates)(draft.schema, platforms);
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const pubId = `pub_${input.key}_${Date.now()}`;
        const skipAttempt = Boolean(input.skipAttemptRecord);
        let canonicalAttemptId;
        if (!gates.ok) {
          if (!skipAttempt) {
            const attemptId = `pa_${input.key}_${Date.now()}`;
            canonicalAttemptId = attemptId;
            let attempt = {
              id: attemptId,
              formKey: input.key,
              revisionId: revisionIdValue,
              contentHash,
              environment: "test",
              requestedPlatforms: platforms,
              state: "preflight_pending",
              actorId: publishActor.id,
              actorType: publishActor.type,
              confirmation: null,
              idempotencyKey: input.idempotencyKey,
              requestFingerprint: fingerprint,
              correlationId: ctx.correlationId,
              attempts: 1,
              createdAt: now,
              updatedAt: now
            };
            this.appendAudit((0, audit_1.createAuditEvent)({
              type: "preflight",
              formKey: input.key,
              revisionId: revisionIdValue,
              correlationId: ctx.correlationId,
              attemptId,
              actor: publishActor,
              summary: "preflight failed",
              meta: { ok: false, errorCount: gates.errors.length },
              now
            }));
            attempt = {
              ...attempt,
              state: (0, publishStateMachine_1.transitionPublishState)({
                from: "preflight_pending",
                to: "failed_retryable",
                correlationId: ctx.correlationId
              }),
              gateReportSummary: gates.errors.join("; ").slice(0, 500),
              errorCode: errors_1.PersistenceErrorCode.VALIDATION,
              errorMessage: gates.errors.join("; ").slice(0, 500),
              updatedAt: now
            };
            this.state.publishAttempts[attemptId] = attempt;
          }
          const failed = {
            id: pubId,
            formKey: input.key,
            revisionId: revisionIdValue,
            version: draft.version,
            kind: "test",
            status: "failed",
            idempotencyKey: input.idempotencyKey,
            createdAt: now,
            error: gates.errors.join("; ")
          };
          this.state.publishes[pubId] = failed;
          this.writeIdempotency(idemSlot, fingerprint, failed, now);
          this.persist();
          return failed;
        }
        if (!skipAttempt) {
          const attemptId = `pa_${input.key}_${Date.now()}`;
          canonicalAttemptId = attemptId;
          let attempt = {
            id: attemptId,
            formKey: input.key,
            revisionId: revisionIdValue,
            contentHash,
            environment: "test",
            requestedPlatforms: platforms,
            state: "preflight_pending",
            actorId: publishActor.id,
            actorType: publishActor.type,
            confirmation: null,
            idempotencyKey: input.idempotencyKey,
            requestFingerprint: fingerprint,
            correlationId: ctx.correlationId,
            attempts: 1,
            createdAt: now,
            updatedAt: now
          };
          this.appendAudit((0, audit_1.createAuditEvent)({
            type: "preflight",
            formKey: input.key,
            revisionId: revisionIdValue,
            correlationId: ctx.correlationId,
            attemptId,
            actor: publishActor,
            summary: "preflight passed",
            meta: { ok: true, errorCount: 0 },
            now
          }));
          attempt = (0, publishStateMachine_1.applyPublishTransition)(attempt, "preflight_passed", { now });
          attempt = (0, publishStateMachine_1.applyPublishTransition)(attempt, "awaiting_confirmation", { now });
          const confirmation = {
            confirmationToken: `local-test:${input.idempotencyKey}`,
            actorId: publishActor.id,
            actorType: publishActor.type,
            revisionId: revisionIdValue,
            contentHash,
            environment: "test",
            expiresAt: new Date(Date.now() + 6e4).toISOString()
          };
          attempt = {
            ...attempt,
            confirmation
          };
          this.appendAudit((0, audit_1.createAuditEvent)({
            type: "confirmation",
            formKey: input.key,
            revisionId: revisionIdValue,
            correlationId: ctx.correlationId,
            attemptId,
            actor: publishActor,
            summary: "explicit testPublish confirmation",
            meta: { confirmationToken: "[redacted]" },
            now
          }));
          attempt = (0, publishStateMachine_1.applyPublishTransition)(attempt, "publishing", {
            confirmationBound: true,
            now
          });
          attempt = (0, publishStateMachine_1.applyPublishTransition)(attempt, "published", { now });
          attempt = {
            ...attempt,
            gateReportSummary: "ok",
            downstreamState: "local_only",
            storePublishId: pubId
          };
          this.state.publishAttempts[attemptId] = attempt;
        }
        draft.status = "test_published";
        draft.meta.updatedAt = now;
        this.state.drafts[input.key] = draft;
        const published = {
          id: pubId,
          formKey: input.key,
          revisionId: revisionIdValue,
          version: draft.version,
          kind: "test",
          status: "published",
          idempotencyKey: input.idempotencyKey,
          createdAt: now
        };
        this.state.publishes[pubId] = published;
        this.appendAudit((0, audit_1.createAuditEvent)({
          type: "test_publish",
          formKey: input.key,
          revisionId: revisionIdValue,
          correlationId: ctx.correlationId,
          attemptId: canonicalAttemptId,
          actor: publishActor,
          summary: "test publish succeeded",
          meta: skipAttempt ? { publishId: pubId, skipAttemptRecord: true } : { publishId: pubId },
          now
        }));
        this.writeIdempotency(idemSlot, fingerprint, published, now);
        this.persist();
        return published;
      }
      async rollbackToRevision(input) {
        return this.withMutationLock(() => {
          const ctx = this.resolveCtx(input);
          const fingerprint = input.mutation?.idempotencyKey ? (0, fingerprint_1.computeRequestFingerprint)({
            operation: "rollbackToRevision",
            idempotencyKey: input.mutation.idempotencyKey,
            request: {
              key: input.key,
              revisionId: input.revisionId,
              author: input.author || null,
              actorId: ctx.actor.id
            }
          }) : "";
          const idemSlot = input.mutation?.idempotencyKey ? `rollback:${input.mutation.idempotencyKey}` : "";
          if (idemSlot) {
            const replay = this.readIdempotency(idemSlot, fingerprint, ctx.correlationId);
            if (replay) {
              if (replay.didBindLegacy)
                this.persist();
              return replay.result;
            }
          }
          const rev = this.state.revisions[input.revisionId];
          if (!rev) {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.NOT_FOUND,
              message: `revision ${input.revisionId} \u4E0D\u5B58\u5728`,
              legacyCode: errors_1.LegacyPersistenceNumericCode.NOT_FOUND_REVISION,
              correlationId: ctx.correlationId
            });
          }
          if (rev.formKey !== input.key) {
            (0, errors_1.throwPersistence)({
              code: errors_1.PersistenceErrorCode.VALIDATION,
              message: "revision \u4E0D\u5C5E\u4E8E\u8BE5\u8868\u5355",
              correlationId: ctx.correlationId
            });
          }
          const result = this.saveDraftLocked({
            key: input.key,
            schema: rev.schema,
            brief: rev.brief,
            expectedVersion: this.state.drafts[input.key]?.version,
            author: input.author || "rollback",
            source: "rollback",
            changeSummary: `rollback to ${rev.id}`,
            appendRevision: true,
            mutation: {
              actor: ctx.actor,
              correlationId: ctx.correlationId
            }
          }, { sourceOverride: "rollback", skipIdempotency: true });
          this.appendAudit((0, audit_1.createAuditEvent)({
            type: "rollback",
            formKey: input.key,
            revisionId: result.revisionId,
            correlationId: ctx.correlationId,
            actor: ctx.actor,
            summary: `rollback to ${input.revisionId}`,
            meta: { fromRevisionId: input.revisionId }
          }));
          if (idemSlot) {
            this.writeIdempotency(idemSlot, fingerprint, result, (/* @__PURE__ */ new Date()).toISOString());
          }
          this.persist();
          return result;
        }, { correlationId: this.callerCorrelationId(input) });
      }
      async productionPublish(input) {
        return this.withMutationLock(() => {
          const ctx = this.resolveCtx(input);
          const publishActor = adapterPublishActor(ctx.actor);
          const now = (/* @__PURE__ */ new Date()).toISOString();
          try {
            (0, publishingPolicy_1.assertPublishingAllowed)(this.policy, {
              actor: publishActor,
              action: "production_publish",
              environment: "production",
              formKey: input.key,
              revisionId: "",
              correlationId: ctx.correlationId
            });
          } catch {
          }
          const blocked = {
            id: `pub_blocked_${Date.now()}`,
            formKey: input.key,
            revisionId: "",
            version: "",
            kind: "production",
            status: "blocked",
            idempotencyKey: input.idempotencyKey,
            createdAt: now,
            error: "Production publish is deny-by-default until identity and deployment gates are approved"
          };
          this.state.publishes[blocked.id] = blocked;
          this.appendAudit((0, audit_1.createAuditEvent)({
            type: "production_blocked",
            formKey: input.key,
            correlationId: ctx.correlationId,
            actor: publishActor,
            summary: "production publish denied",
            meta: { idempotencyKey: input.idempotencyKey },
            now
          }));
          this.persist();
          return blocked;
        }, { correlationId: this.callerCorrelationId(input) });
      }
      /** 测试辅助：尝试篡改已发布 revision（应失败） */
      tryMutateRevision(revisionIdValue, schema) {
        const r = this.state.revisions[revisionIdValue];
        if (!r)
          return { ok: false, error: "NOT_FOUND" };
        if (r.immutable)
          return { ok: false, error: "IMMUTABLE" };
        r.schema = schema;
        this.persist();
        return { ok: true };
      }
    };
    exports2.FileFormStore = FileFormStore;
    function mapLegacyOrchestrationAttempt(id, value) {
      if (!value || typeof value !== "object")
        return null;
      const raw = value;
      if (typeof raw.formKey !== "string" || typeof raw.state !== "string")
        return null;
      const environment = raw.environment === "production" || raw.environment === "local" || raw.environment === "test" ? raw.environment : "test";
      const gateReport = raw.gateReport && typeof raw.gateReport === "object" ? {
        ok: Boolean(raw.gateReport.ok),
        errors: Array.isArray(raw.gateReport.errors) ? raw.gateReport.errors.map(String) : [],
        capabilitySummaries: Array.isArray(raw.gateReport.capabilitySummaries) ? raw.gateReport.capabilitySummaries : [],
        unverifiedTargets: Array.isArray(raw.gateReport.unverifiedTargets) ? raw.gateReport.unverifiedTargets.map(String) : [],
        createdAt: typeof raw.gateReport.createdAt === "string" ? raw.gateReport.createdAt : typeof raw.createdAt === "string" ? raw.createdAt : (/* @__PURE__ */ new Date(0)).toISOString()
      } : void 0;
      const confirmationChallenge = raw.confirmation && typeof raw.confirmation === "object" ? {
        tokenHash: String(raw.confirmation.tokenHash || ""),
        actorId: String(raw.confirmation.actorId || ""),
        actorType: raw.confirmation.actorType,
        revisionId: String(raw.confirmation.revisionId || ""),
        contentHash: String(raw.confirmation.contentHash || ""),
        expiresAt: String(raw.confirmation.expiresAt || ""),
        consumedAt: typeof raw.confirmation.consumedAt === "string" ? raw.confirmation.consumedAt : void 0
      } : null;
      return {
        id,
        formKey: raw.formKey,
        revisionId: String(raw.revisionId || ""),
        contentHash: String(raw.contentHash || ""),
        environment,
        requestedPlatforms: Array.isArray(raw.requestedPlatforms) ? raw.requestedPlatforms.map(String) : [],
        state: raw.state,
        actorId: String(raw.actorId || ""),
        actorType: raw.actorType || "system",
        confirmation: null,
        confirmationChallenge,
        idempotencyKey: typeof raw.idempotencyKey === "string" ? raw.idempotencyKey : "",
        requestFingerprint: typeof raw.requestFingerprint === "string" ? raw.requestFingerprint : "",
        correlationId: String(raw.correlationId || ""),
        attempts: typeof raw.attempts === "number" ? raw.attempts : 1,
        maxAttempts: typeof raw.maxAttempts === "number" ? raw.maxAttempts : void 0,
        draftVersion: typeof raw.draftVersion === "string" ? raw.draftVersion : void 0,
        storePublishId: typeof raw.storePublishId === "string" ? raw.storePublishId : void 0,
        gateReport,
        gateReportSummary: gateReport ? gateReport.ok ? "ok" : gateReport.errors.join("; ").slice(0, 500) : void 0,
        createdAt: typeof raw.createdAt === "string" ? raw.createdAt : (/* @__PURE__ */ new Date(0)).toISOString(),
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : (/* @__PURE__ */ new Date(0)).toISOString(),
        errorCode: typeof raw.errorCode === "string" ? raw.errorCode : void 0,
        errorMessage: typeof raw.errorMessage === "string" ? raw.errorMessage : void 0
      };
    }
    function pageSlice(items, opts) {
      const limit = opts?.limit;
      let start = 0;
      if (opts?.cursor) {
        const idx = items.findIndex((item) => (item.id || item.key) === opts.cursor);
        start = idx >= 0 ? idx + 1 : 0;
      }
      if (limit == null || limit <= 0) {
        return { items: items.slice(start) };
      }
      const sliced = items.slice(start, start + limit);
      const last = sliced[sliced.length - 1];
      const nextCursor = sliced.length === limit && start + limit < items.length ? last?.id || last?.key : void 0;
      return { items: sliced, nextCursor };
    }
    var storeEnvelope_2 = require_storeEnvelope();
    Object.defineProperty(exports2, "dryRunMigrateStoreEnvelope", { enumerable: true, get: function() {
      return storeEnvelope_2.dryRunMigrateStoreEnvelope;
    } });
  }
});

// dist/persistence/contractTests.js
var require_contractTests = __commonJS({
  "dist/persistence/contractTests.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.defineFormStoreContractTests = defineFormStoreContractTests;
    var sampleSchema = {
      version: "2.0",
      storageKey: "contract_pilot",
      groups: [
        {
          key: "g1",
          title: "\u57FA\u672C\u4FE1\u606F",
          items: [
            { key: "name", type: "input", label: "\u59D3\u540D", required: true },
            { key: "mobile", type: "phone", label: "\u624B\u673A\u53F7", required: true }
          ]
        }
      ]
    };
    function defineFormStoreContractTests(harness) {
      describe("FormStore contract", () => {
        let store;
        beforeEach(async () => {
          store = await harness.createStore();
        });
        afterEach(async () => {
          if (harness.afterEach)
            await harness.afterEach();
        });
        test("persists draft and returns it by key", async () => {
          const saved = await store.saveDraft({
            name: "Contract A",
            schema: sampleSchema,
            idempotencyKey: "contract-save-1"
          });
          const draft = await store.getDraft(saved.key);
          expect(draft.name).toBe("Contract A");
          expect(draft.version).toBeTruthy();
          expect(draft.schema.groups[0].items[0].key).toBe("name");
        });
        test("optimistic concurrency rejects stale expectedVersion", async () => {
          const saved = await store.saveDraft({ name: "A", schema: sampleSchema });
          await store.saveDraft({
            key: saved.key,
            schema: sampleSchema,
            expectedVersion: saved.version,
            changeSummary: "ok"
          });
          await expect(store.saveDraft({
            key: saved.key,
            schema: sampleSchema,
            expectedVersion: saved.version
          })).rejects.toMatchObject({ code: 4090 });
        });
        test("saveDraft idempotencyKey replays the same result", async () => {
          const a = await store.saveDraft({
            name: "A",
            schema: sampleSchema,
            idempotencyKey: "contract-idem-save"
          });
          const b = await store.saveDraft({
            name: "A",
            schema: sampleSchema,
            idempotencyKey: "contract-idem-save"
          });
          expect(b).toEqual(a);
        });
        test("revisions are listed and remain immutable snapshots", async () => {
          const saved = await store.saveDraft({ name: "A", schema: sampleSchema });
          const revs = await store.listRevisions(saved.key);
          expect(revs.length).toBeGreaterThanOrEqual(1);
          expect(revs.every((r) => r.immutable === true)).toBe(true);
          const head = await store.getRevision(saved.revisionId);
          expect(head.schema.groups[0].items[0].key).toBe("name");
          if (harness.tryMutateRevision) {
            const mut = await harness.tryMutateRevision(store, saved.revisionId, {
              version: "hacked",
              groups: []
            });
            expect(mut.ok).toBe(false);
            const again = await store.getRevision(saved.revisionId);
            expect(again.schema.groups[0].items[0].key).toBe("name");
          }
        });
        test("rollback creates a new revision without mutating history", async () => {
          const s1 = await store.saveDraft({ name: "A", schema: sampleSchema });
          const schema2 = JSON.parse(JSON.stringify(sampleSchema));
          schema2.groups[0].items.push({ key: "idNo", type: "idcard", label: "\u8EAB\u4EFD\u8BC1" });
          const s2 = await store.saveDraft({
            key: s1.key,
            schema: schema2,
            expectedVersion: s1.version
          });
          const rb = await store.rollbackToRevision({
            key: s1.key,
            revisionId: s1.revisionId
          });
          expect(rb.version).not.toBe(s2.version);
          const draft = await store.getDraft(s1.key);
          expect(draft.schema.groups[0].items.map((i) => i.key)).toEqual([
            "name",
            "mobile"
          ]);
          const revs = await store.listRevisions(s1.key);
          expect(revs.length).toBeGreaterThanOrEqual(3);
          expect(revs.every((r) => r.immutable)).toBe(true);
        });
        test("testPublish is idempotent and productionPublish stays blocked", async () => {
          const saved = await store.saveDraft({ name: "A", schema: sampleSchema });
          const p1 = await store.testPublish({ key: saved.key, idempotencyKey: "contract-pub-1" });
          const p2 = await store.testPublish({ key: saved.key, idempotencyKey: "contract-pub-1" });
          expect(p1.status).toBe("published");
          expect(p2.id).toBe(p1.id);
          const prod = await store.productionPublish({
            key: saved.key,
            idempotencyKey: "contract-prod-1"
          });
          expect(prod.status).toBe("blocked");
          expect(prod.kind).toBe("production");
        });
      });
    }
  }
});

// dist/persistence/index.js
var require_persistence = __commonJS({
  "dist/persistence/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.redactMeta = exports2.createAuditEvent = exports2.withStoreLock = exports2.acquireStoreLock = exports2.parseStoreEnvelope = exports2.sealEnvelope = exports2.computeStoreIntegrityHash = exports2.emptyStoreBody = exports2.STORE_ENVELOPE_VERSION = exports2.defineFormStoreContractTests = exports2.actorMayConfirmPublish = exports2.isProductionEnvironment = exports2.assertPublishingAllowed = exports2.createLocalTestPublishingPolicy = exports2.DENY_ALL_PRODUCTION_POLICY = exports2.applyPublishTransition = exports2.transitionPublishState = exports2.canTransitionPublishState = exports2.listAllowedPublishTransitions = exports2.isTerminalPublishState = exports2.assertContentHashMatch = exports2.withRevisionIntegrity = exports2.buildRevisionIntegrity = exports2.computeRevisionContentHash = exports2.fingerprintsEqual = exports2.assertIdempotentFingerprintMatch = exports2.computeRequestFingerprint = exports2.assertNotProductionActor = exports2.resolveMutationContext = exports2.LOCAL_COMPAT_ACTOR = exports2.canonicalize = exports2.throwPersistence = exports2.persistenceErrorFromLegacyCode = exports2.isPersistenceError = exports2.LegacyPersistenceNumericCode = exports2.PersistenceErrorCode = exports2.PersistenceError = exports2.runPublishGates = exports2.dryRunMigrateStoreEnvelope = exports2.FileFormStore = void 0;
    var fileStore_1 = require_fileStore();
    Object.defineProperty(exports2, "FileFormStore", { enumerable: true, get: function() {
      return fileStore_1.FileFormStore;
    } });
    Object.defineProperty(exports2, "dryRunMigrateStoreEnvelope", { enumerable: true, get: function() {
      return fileStore_1.dryRunMigrateStoreEnvelope;
    } });
    var publishGate_1 = require_publishGate();
    Object.defineProperty(exports2, "runPublishGates", { enumerable: true, get: function() {
      return publishGate_1.runPublishGates;
    } });
    var errors_1 = require_errors();
    Object.defineProperty(exports2, "PersistenceError", { enumerable: true, get: function() {
      return errors_1.PersistenceError;
    } });
    Object.defineProperty(exports2, "PersistenceErrorCode", { enumerable: true, get: function() {
      return errors_1.PersistenceErrorCode;
    } });
    Object.defineProperty(exports2, "LegacyPersistenceNumericCode", { enumerable: true, get: function() {
      return errors_1.LegacyPersistenceNumericCode;
    } });
    Object.defineProperty(exports2, "isPersistenceError", { enumerable: true, get: function() {
      return errors_1.isPersistenceError;
    } });
    Object.defineProperty(exports2, "persistenceErrorFromLegacyCode", { enumerable: true, get: function() {
      return errors_1.persistenceErrorFromLegacyCode;
    } });
    Object.defineProperty(exports2, "throwPersistence", { enumerable: true, get: function() {
      return errors_1.throwPersistence;
    } });
    var canonical_1 = require_canonical();
    Object.defineProperty(exports2, "canonicalize", { enumerable: true, get: function() {
      return canonical_1.canonicalize;
    } });
    var mutationContext_1 = require_mutationContext();
    Object.defineProperty(exports2, "LOCAL_COMPAT_ACTOR", { enumerable: true, get: function() {
      return mutationContext_1.LOCAL_COMPAT_ACTOR;
    } });
    Object.defineProperty(exports2, "resolveMutationContext", { enumerable: true, get: function() {
      return mutationContext_1.resolveMutationContext;
    } });
    Object.defineProperty(exports2, "assertNotProductionActor", { enumerable: true, get: function() {
      return mutationContext_1.assertNotProductionActor;
    } });
    var fingerprint_1 = require_fingerprint();
    Object.defineProperty(exports2, "computeRequestFingerprint", { enumerable: true, get: function() {
      return fingerprint_1.computeRequestFingerprint;
    } });
    Object.defineProperty(exports2, "assertIdempotentFingerprintMatch", { enumerable: true, get: function() {
      return fingerprint_1.assertIdempotentFingerprintMatch;
    } });
    Object.defineProperty(exports2, "fingerprintsEqual", { enumerable: true, get: function() {
      return fingerprint_1.fingerprintsEqual;
    } });
    var revisionIntegrity_1 = require_revisionIntegrity();
    Object.defineProperty(exports2, "computeRevisionContentHash", { enumerable: true, get: function() {
      return revisionIntegrity_1.computeRevisionContentHash;
    } });
    Object.defineProperty(exports2, "buildRevisionIntegrity", { enumerable: true, get: function() {
      return revisionIntegrity_1.buildRevisionIntegrity;
    } });
    Object.defineProperty(exports2, "withRevisionIntegrity", { enumerable: true, get: function() {
      return revisionIntegrity_1.withRevisionIntegrity;
    } });
    Object.defineProperty(exports2, "assertContentHashMatch", { enumerable: true, get: function() {
      return revisionIntegrity_1.assertContentHashMatch;
    } });
    var publishStateMachine_1 = require_publishStateMachine();
    Object.defineProperty(exports2, "isTerminalPublishState", { enumerable: true, get: function() {
      return publishStateMachine_1.isTerminalPublishState;
    } });
    Object.defineProperty(exports2, "listAllowedPublishTransitions", { enumerable: true, get: function() {
      return publishStateMachine_1.listAllowedPublishTransitions;
    } });
    Object.defineProperty(exports2, "canTransitionPublishState", { enumerable: true, get: function() {
      return publishStateMachine_1.canTransitionPublishState;
    } });
    Object.defineProperty(exports2, "transitionPublishState", { enumerable: true, get: function() {
      return publishStateMachine_1.transitionPublishState;
    } });
    Object.defineProperty(exports2, "applyPublishTransition", { enumerable: true, get: function() {
      return publishStateMachine_1.applyPublishTransition;
    } });
    var publishingPolicy_1 = require_publishingPolicy();
    Object.defineProperty(exports2, "DENY_ALL_PRODUCTION_POLICY", { enumerable: true, get: function() {
      return publishingPolicy_1.DENY_ALL_PRODUCTION_POLICY;
    } });
    Object.defineProperty(exports2, "createLocalTestPublishingPolicy", { enumerable: true, get: function() {
      return publishingPolicy_1.createLocalTestPublishingPolicy;
    } });
    Object.defineProperty(exports2, "assertPublishingAllowed", { enumerable: true, get: function() {
      return publishingPolicy_1.assertPublishingAllowed;
    } });
    Object.defineProperty(exports2, "isProductionEnvironment", { enumerable: true, get: function() {
      return publishingPolicy_1.isProductionEnvironment;
    } });
    Object.defineProperty(exports2, "actorMayConfirmPublish", { enumerable: true, get: function() {
      return publishingPolicy_1.actorMayConfirmPublish;
    } });
    var contractTests_1 = require_contractTests();
    Object.defineProperty(exports2, "defineFormStoreContractTests", { enumerable: true, get: function() {
      return contractTests_1.defineFormStoreContractTests;
    } });
    var storeEnvelope_1 = require_storeEnvelope();
    Object.defineProperty(exports2, "STORE_ENVELOPE_VERSION", { enumerable: true, get: function() {
      return storeEnvelope_1.STORE_ENVELOPE_VERSION;
    } });
    Object.defineProperty(exports2, "emptyStoreBody", { enumerable: true, get: function() {
      return storeEnvelope_1.emptyStoreBody;
    } });
    Object.defineProperty(exports2, "computeStoreIntegrityHash", { enumerable: true, get: function() {
      return storeEnvelope_1.computeStoreIntegrityHash;
    } });
    Object.defineProperty(exports2, "sealEnvelope", { enumerable: true, get: function() {
      return storeEnvelope_1.sealEnvelope;
    } });
    Object.defineProperty(exports2, "parseStoreEnvelope", { enumerable: true, get: function() {
      return storeEnvelope_1.parseStoreEnvelope;
    } });
    var storeLock_1 = require_storeLock();
    Object.defineProperty(exports2, "acquireStoreLock", { enumerable: true, get: function() {
      return storeLock_1.acquireStoreLock;
    } });
    Object.defineProperty(exports2, "withStoreLock", { enumerable: true, get: function() {
      return storeLock_1.withStoreLock;
    } });
    var audit_1 = require_audit();
    Object.defineProperty(exports2, "createAuditEvent", { enumerable: true, get: function() {
      return audit_1.createAuditEvent;
    } });
    Object.defineProperty(exports2, "redactMeta", { enumerable: true, get: function() {
      return audit_1.redactMeta;
    } });
  }
});

// dist/index.js
var require_dist = __commonJS({
  "dist/index.js"(exports2) {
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
    exports2.initCoreWithTrialValues = exports2.pickCompatibleTrialValues = exports2.rebuildFormCoreWithValues = exports2.WorkspaceSession = exports2.assertNoSensitivePayload = exports2.buildRedactedAiRunRecord = exports2.hashPrompt = exports2.questionsFromStrings = exports2.createEmptyBrief = exports2.answerClarification = exports2.analyzeIntent = exports2.GENERATE_OUTPUT_SCHEMA_VERSION = exports2.OUTPUT_SCHEMA_VERSION = exports2.PROMPT_VERSION = exports2.ArchitectError = exports2.createFunctionLlmAdapter = exports2.FixtureLlmAdapter = exports2.buildEditTaskContract = exports2.EDIT_TASK_CONTRACT_VERSION = exports2.checkExplicitEditConstraints = exports2.deriveExplicitEditConstraints = exports2.mentionedPlatforms = exports2.buildFormDomainKnowledge = exports2.buildFormUnderstanding = exports2.FORM_KNOWLEDGE_VERSION = exports2.FormArchitect = exports2.ExpressionError = exports2.isSafeV1Expression = exports2.tryConvertToSafeV1 = exports2.classifySchemaExpressions = exports2.classifyExpression = exports2.evaluateExpression = exports2.VALID_EFFECTS = exports2.VALID_VALUE_TYPES = exports2.VALID_RULE_TYPES = exports2.VALID_CONTROL_TYPES = exports2.buildImpactReport = exports2.explainChangeSet = exports2.detectRisks = exports2.diffSchemas = exports2.applyChangeSet = exports2.validateFormSchema = exports2.schemaToQuestionnaire = exports2.inferType = exports2.convertComponent = exports2.oldConfigToSchema = exports2.FormCore = exports2.resolveRelationChain = exports2.resolveRelations = exports2.validateControlValue = void 0;
    exports2.deriveSchemaRevision = exports2.PreviewOrchestrator = exports2.isTargetPlatform = exports2.validateTargetPreviewReceipt = exports2.buildTargetPreviewPayload = exports2.TARGET_PREVIEW_PAYLOAD_VERSION = exports2.isTrialSafe = exports2.PreviewTrialBag = exports2.attachPreviewIoGuards = exports2.createPreviewStorageAdapter = exports2.createPreviewIoCounters = exports2.createHostProtocolResponder = exports2.createHostProtocolClient = exports2.createMemoryTransport = exports2.validatePreviewHostMessage = exports2.buildEnvelope = exports2.createRequestId = exports2.PREVIEW_IO_POLICY_ID = exports2.PREVIEW_HOST_PROTOCOL_VERSION = exports2.createDefaultAdapter = exports2.createPreviewRuntime = exports2.createRnPreviewAdapter = exports2.createMiniappPreviewAdapter = exports2.createTaroH5PreviewAdapter = exports2.createVueH5PreviewAdapter = exports2.createWebPreviewAdapter = exports2.validateCapabilities = exports2.getCapabilityManifest = exports2.CAPABILITY_MANIFESTS = exports2.buildDxImportReport = exports2.sanitizeImportedSchema = exports2.previewCatalogInsert = exports2.instantiateCatalogEntry = exports2.persistCatalogStatusOverlay = exports2.hydrateCatalogStatusFromStorage = exports2.commitCatalogStatus = exports2.transitionCatalogStatus = exports2.upsertLocalDraftEntry = exports2.listLocalDraftEntries = exports2.getBuiltinCatalog = exports2.getCatalogEntry = exports2.searchCatalog = exports2.tryFastGenerateSchema = exports2.tryParseFastFieldEdit = exports2.createMemoryWorkspaceRepository = exports2.createMemoryArchitectPort = exports2.createWorkspaceController = exports2.runFormScenarios = exports2.runFormScenario = exports2.runInstantSemanticProbe = void 0;
    exports2.runPublishGates = exports2.FileFormStore = exports2.REQUIREMENT_LIMITS = exports2.detectDocumentKind = exports2.createMemoryRequirementDocumentPort = exports2.createRequirementDocumentPort = exports2.createContractBrief = exports2.findClarificationGaps = exports2.extractEvidenceDraft = exports2.assertArchitectInputSafe = exports2.redactSensitiveArchitectInput = exports2.flattenRequirementText = exports2.mayCreateApplyableProposal = exports2.assessRequirement = exports2.PREVIEW_LAYER_LABELS = void 0;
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
    var fromOldConfig_1 = require_fromOldConfig();
    Object.defineProperty(exports2, "oldConfigToSchema", { enumerable: true, get: function() {
      return fromOldConfig_1.oldConfigToSchema;
    } });
    Object.defineProperty(exports2, "convertComponent", { enumerable: true, get: function() {
      return fromOldConfig_1.convertComponent;
    } });
    Object.defineProperty(exports2, "inferType", { enumerable: true, get: function() {
      return fromOldConfig_1.inferType;
    } });
    var questionnaire_1 = require_questionnaire();
    Object.defineProperty(exports2, "schemaToQuestionnaire", { enumerable: true, get: function() {
      return questionnaire_1.schemaToQuestionnaire;
    } });
    var authoring_1 = require_authoring();
    Object.defineProperty(exports2, "validateFormSchema", { enumerable: true, get: function() {
      return authoring_1.validateFormSchema;
    } });
    Object.defineProperty(exports2, "applyChangeSet", { enumerable: true, get: function() {
      return authoring_1.applyChangeSet;
    } });
    Object.defineProperty(exports2, "diffSchemas", { enumerable: true, get: function() {
      return authoring_1.diffSchemas;
    } });
    Object.defineProperty(exports2, "detectRisks", { enumerable: true, get: function() {
      return authoring_1.detectRisks;
    } });
    Object.defineProperty(exports2, "explainChangeSet", { enumerable: true, get: function() {
      return authoring_1.explainChangeSet;
    } });
    Object.defineProperty(exports2, "buildImpactReport", { enumerable: true, get: function() {
      return authoring_1.buildImpactReport;
    } });
    Object.defineProperty(exports2, "VALID_CONTROL_TYPES", { enumerable: true, get: function() {
      return authoring_1.VALID_CONTROL_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_RULE_TYPES", { enumerable: true, get: function() {
      return authoring_1.VALID_RULE_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_VALUE_TYPES", { enumerable: true, get: function() {
      return authoring_1.VALID_VALUE_TYPES;
    } });
    Object.defineProperty(exports2, "VALID_EFFECTS", { enumerable: true, get: function() {
      return authoring_1.VALID_EFFECTS;
    } });
    var expression_1 = require_expression();
    Object.defineProperty(exports2, "evaluateExpression", { enumerable: true, get: function() {
      return expression_1.evaluateExpression;
    } });
    Object.defineProperty(exports2, "classifyExpression", { enumerable: true, get: function() {
      return expression_1.classifyExpression;
    } });
    Object.defineProperty(exports2, "classifySchemaExpressions", { enumerable: true, get: function() {
      return expression_1.classifySchemaExpressions;
    } });
    Object.defineProperty(exports2, "tryConvertToSafeV1", { enumerable: true, get: function() {
      return expression_1.tryConvertToSafeV1;
    } });
    Object.defineProperty(exports2, "isSafeV1Expression", { enumerable: true, get: function() {
      return expression_1.isSafeV1Expression;
    } });
    Object.defineProperty(exports2, "ExpressionError", { enumerable: true, get: function() {
      return expression_1.ExpressionError;
    } });
    var architect_1 = require_architect();
    Object.defineProperty(exports2, "FormArchitect", { enumerable: true, get: function() {
      return architect_1.FormArchitect;
    } });
    Object.defineProperty(exports2, "FORM_KNOWLEDGE_VERSION", { enumerable: true, get: function() {
      return architect_1.FORM_KNOWLEDGE_VERSION;
    } });
    Object.defineProperty(exports2, "buildFormUnderstanding", { enumerable: true, get: function() {
      return architect_1.buildFormUnderstanding;
    } });
    Object.defineProperty(exports2, "buildFormDomainKnowledge", { enumerable: true, get: function() {
      return architect_1.buildFormDomainKnowledge;
    } });
    Object.defineProperty(exports2, "mentionedPlatforms", { enumerable: true, get: function() {
      return architect_1.mentionedPlatforms;
    } });
    Object.defineProperty(exports2, "deriveExplicitEditConstraints", { enumerable: true, get: function() {
      return architect_1.deriveExplicitEditConstraints;
    } });
    Object.defineProperty(exports2, "checkExplicitEditConstraints", { enumerable: true, get: function() {
      return architect_1.checkExplicitEditConstraints;
    } });
    Object.defineProperty(exports2, "EDIT_TASK_CONTRACT_VERSION", { enumerable: true, get: function() {
      return architect_1.EDIT_TASK_CONTRACT_VERSION;
    } });
    Object.defineProperty(exports2, "buildEditTaskContract", { enumerable: true, get: function() {
      return architect_1.buildEditTaskContract;
    } });
    Object.defineProperty(exports2, "FixtureLlmAdapter", { enumerable: true, get: function() {
      return architect_1.FixtureLlmAdapter;
    } });
    Object.defineProperty(exports2, "createFunctionLlmAdapter", { enumerable: true, get: function() {
      return architect_1.createFunctionLlmAdapter;
    } });
    Object.defineProperty(exports2, "ArchitectError", { enumerable: true, get: function() {
      return architect_1.ArchitectError;
    } });
    Object.defineProperty(exports2, "PROMPT_VERSION", { enumerable: true, get: function() {
      return architect_1.PROMPT_VERSION;
    } });
    Object.defineProperty(exports2, "OUTPUT_SCHEMA_VERSION", { enumerable: true, get: function() {
      return architect_1.OUTPUT_SCHEMA_VERSION;
    } });
    Object.defineProperty(exports2, "GENERATE_OUTPUT_SCHEMA_VERSION", { enumerable: true, get: function() {
      return architect_1.GENERATE_OUTPUT_SCHEMA_VERSION;
    } });
    Object.defineProperty(exports2, "analyzeIntent", { enumerable: true, get: function() {
      return architect_1.analyzeIntent;
    } });
    Object.defineProperty(exports2, "answerClarification", { enumerable: true, get: function() {
      return architect_1.answerClarification;
    } });
    Object.defineProperty(exports2, "createEmptyBrief", { enumerable: true, get: function() {
      return architect_1.createEmptyBrief;
    } });
    Object.defineProperty(exports2, "questionsFromStrings", { enumerable: true, get: function() {
      return architect_1.questionsFromStrings;
    } });
    Object.defineProperty(exports2, "hashPrompt", { enumerable: true, get: function() {
      return architect_1.hashPrompt;
    } });
    Object.defineProperty(exports2, "buildRedactedAiRunRecord", { enumerable: true, get: function() {
      return architect_1.buildRedactedAiRunRecord;
    } });
    Object.defineProperty(exports2, "assertNoSensitivePayload", { enumerable: true, get: function() {
      return architect_1.assertNoSensitivePayload;
    } });
    var studio_1 = require_studio();
    Object.defineProperty(exports2, "WorkspaceSession", { enumerable: true, get: function() {
      return studio_1.WorkspaceSession;
    } });
    Object.defineProperty(exports2, "rebuildFormCoreWithValues", { enumerable: true, get: function() {
      return studio_1.rebuildFormCoreWithValues;
    } });
    Object.defineProperty(exports2, "pickCompatibleTrialValues", { enumerable: true, get: function() {
      return studio_1.pickCompatibleTrialValues;
    } });
    Object.defineProperty(exports2, "initCoreWithTrialValues", { enumerable: true, get: function() {
      return studio_1.initCoreWithTrialValues;
    } });
    Object.defineProperty(exports2, "runInstantSemanticProbe", { enumerable: true, get: function() {
      return studio_1.runInstantSemanticProbe;
    } });
    Object.defineProperty(exports2, "runFormScenario", { enumerable: true, get: function() {
      return studio_1.runFormScenario;
    } });
    Object.defineProperty(exports2, "runFormScenarios", { enumerable: true, get: function() {
      return studio_1.runFormScenarios;
    } });
    Object.defineProperty(exports2, "createWorkspaceController", { enumerable: true, get: function() {
      return studio_1.createWorkspaceController;
    } });
    Object.defineProperty(exports2, "createMemoryArchitectPort", { enumerable: true, get: function() {
      return studio_1.createMemoryArchitectPort;
    } });
    Object.defineProperty(exports2, "createMemoryWorkspaceRepository", { enumerable: true, get: function() {
      return studio_1.createMemoryWorkspaceRepository;
    } });
    Object.defineProperty(exports2, "tryParseFastFieldEdit", { enumerable: true, get: function() {
      return studio_1.tryParseFastFieldEdit;
    } });
    Object.defineProperty(exports2, "tryFastGenerateSchema", { enumerable: true, get: function() {
      return studio_1.tryFastGenerateSchema;
    } });
    Object.defineProperty(exports2, "searchCatalog", { enumerable: true, get: function() {
      return studio_1.searchCatalog;
    } });
    Object.defineProperty(exports2, "getCatalogEntry", { enumerable: true, get: function() {
      return studio_1.getCatalogEntry;
    } });
    Object.defineProperty(exports2, "getBuiltinCatalog", { enumerable: true, get: function() {
      return studio_1.getBuiltinCatalog;
    } });
    Object.defineProperty(exports2, "listLocalDraftEntries", { enumerable: true, get: function() {
      return studio_1.listLocalDraftEntries;
    } });
    Object.defineProperty(exports2, "upsertLocalDraftEntry", { enumerable: true, get: function() {
      return studio_1.upsertLocalDraftEntry;
    } });
    Object.defineProperty(exports2, "transitionCatalogStatus", { enumerable: true, get: function() {
      return studio_1.transitionCatalogStatus;
    } });
    Object.defineProperty(exports2, "commitCatalogStatus", { enumerable: true, get: function() {
      return studio_1.commitCatalogStatus;
    } });
    Object.defineProperty(exports2, "hydrateCatalogStatusFromStorage", { enumerable: true, get: function() {
      return studio_1.hydrateCatalogStatusFromStorage;
    } });
    Object.defineProperty(exports2, "persistCatalogStatusOverlay", { enumerable: true, get: function() {
      return studio_1.persistCatalogStatusOverlay;
    } });
    Object.defineProperty(exports2, "instantiateCatalogEntry", { enumerable: true, get: function() {
      return studio_1.instantiateCatalogEntry;
    } });
    Object.defineProperty(exports2, "previewCatalogInsert", { enumerable: true, get: function() {
      return studio_1.previewCatalogInsert;
    } });
    var import_1 = require_import();
    Object.defineProperty(exports2, "sanitizeImportedSchema", { enumerable: true, get: function() {
      return import_1.sanitizeImportedSchema;
    } });
    Object.defineProperty(exports2, "buildDxImportReport", { enumerable: true, get: function() {
      return import_1.buildDxImportReport;
    } });
    var preview_1 = require_preview();
    Object.defineProperty(exports2, "CAPABILITY_MANIFESTS", { enumerable: true, get: function() {
      return preview_1.CAPABILITY_MANIFESTS;
    } });
    Object.defineProperty(exports2, "getCapabilityManifest", { enumerable: true, get: function() {
      return preview_1.getCapabilityManifest;
    } });
    Object.defineProperty(exports2, "validateCapabilities", { enumerable: true, get: function() {
      return preview_1.validateCapabilities;
    } });
    Object.defineProperty(exports2, "createWebPreviewAdapter", { enumerable: true, get: function() {
      return preview_1.createWebPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createVueH5PreviewAdapter", { enumerable: true, get: function() {
      return preview_1.createVueH5PreviewAdapter;
    } });
    Object.defineProperty(exports2, "createTaroH5PreviewAdapter", { enumerable: true, get: function() {
      return preview_1.createTaroH5PreviewAdapter;
    } });
    Object.defineProperty(exports2, "createMiniappPreviewAdapter", { enumerable: true, get: function() {
      return preview_1.createMiniappPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createRnPreviewAdapter", { enumerable: true, get: function() {
      return preview_1.createRnPreviewAdapter;
    } });
    Object.defineProperty(exports2, "createPreviewRuntime", { enumerable: true, get: function() {
      return preview_1.createPreviewRuntime;
    } });
    Object.defineProperty(exports2, "createDefaultAdapter", { enumerable: true, get: function() {
      return preview_1.createDefaultAdapter;
    } });
    Object.defineProperty(exports2, "PREVIEW_HOST_PROTOCOL_VERSION", { enumerable: true, get: function() {
      return preview_1.PREVIEW_HOST_PROTOCOL_VERSION;
    } });
    Object.defineProperty(exports2, "PREVIEW_IO_POLICY_ID", { enumerable: true, get: function() {
      return preview_1.PREVIEW_IO_POLICY_ID;
    } });
    Object.defineProperty(exports2, "createRequestId", { enumerable: true, get: function() {
      return preview_1.createRequestId;
    } });
    Object.defineProperty(exports2, "buildEnvelope", { enumerable: true, get: function() {
      return preview_1.buildEnvelope;
    } });
    Object.defineProperty(exports2, "validatePreviewHostMessage", { enumerable: true, get: function() {
      return preview_1.validatePreviewHostMessage;
    } });
    Object.defineProperty(exports2, "createMemoryTransport", { enumerable: true, get: function() {
      return preview_1.createMemoryTransport;
    } });
    Object.defineProperty(exports2, "createHostProtocolClient", { enumerable: true, get: function() {
      return preview_1.createHostProtocolClient;
    } });
    Object.defineProperty(exports2, "createHostProtocolResponder", { enumerable: true, get: function() {
      return preview_1.createHostProtocolResponder;
    } });
    Object.defineProperty(exports2, "createPreviewIoCounters", { enumerable: true, get: function() {
      return preview_1.createPreviewIoCounters;
    } });
    Object.defineProperty(exports2, "createPreviewStorageAdapter", { enumerable: true, get: function() {
      return preview_1.createPreviewStorageAdapter;
    } });
    Object.defineProperty(exports2, "attachPreviewIoGuards", { enumerable: true, get: function() {
      return preview_1.attachPreviewIoGuards;
    } });
    Object.defineProperty(exports2, "PreviewTrialBag", { enumerable: true, get: function() {
      return preview_1.PreviewTrialBag;
    } });
    Object.defineProperty(exports2, "isTrialSafe", { enumerable: true, get: function() {
      return preview_1.isTrialSafe;
    } });
    Object.defineProperty(exports2, "TARGET_PREVIEW_PAYLOAD_VERSION", { enumerable: true, get: function() {
      return preview_1.TARGET_PREVIEW_PAYLOAD_VERSION;
    } });
    Object.defineProperty(exports2, "buildTargetPreviewPayload", { enumerable: true, get: function() {
      return preview_1.buildTargetPreviewPayload;
    } });
    Object.defineProperty(exports2, "validateTargetPreviewReceipt", { enumerable: true, get: function() {
      return preview_1.validateTargetPreviewReceipt;
    } });
    Object.defineProperty(exports2, "isTargetPlatform", { enumerable: true, get: function() {
      return preview_1.isTargetPlatform;
    } });
    Object.defineProperty(exports2, "PreviewOrchestrator", { enumerable: true, get: function() {
      return preview_1.PreviewOrchestrator;
    } });
    Object.defineProperty(exports2, "deriveSchemaRevision", { enumerable: true, get: function() {
      return preview_1.deriveSchemaRevision;
    } });
    Object.defineProperty(exports2, "PREVIEW_LAYER_LABELS", { enumerable: true, get: function() {
      return preview_1.PREVIEW_LAYER_LABELS;
    } });
    var requirement_1 = require_requirement();
    Object.defineProperty(exports2, "assessRequirement", { enumerable: true, get: function() {
      return requirement_1.assessRequirement;
    } });
    Object.defineProperty(exports2, "mayCreateApplyableProposal", { enumerable: true, get: function() {
      return requirement_1.mayCreateApplyableProposal;
    } });
    Object.defineProperty(exports2, "flattenRequirementText", { enumerable: true, get: function() {
      return requirement_1.flattenRequirementText;
    } });
    Object.defineProperty(exports2, "redactSensitiveArchitectInput", { enumerable: true, get: function() {
      return requirement_1.redactSensitiveArchitectInput;
    } });
    Object.defineProperty(exports2, "assertArchitectInputSafe", { enumerable: true, get: function() {
      return requirement_1.assertArchitectInputSafe;
    } });
    Object.defineProperty(exports2, "extractEvidenceDraft", { enumerable: true, get: function() {
      return requirement_1.extractEvidenceDraft;
    } });
    Object.defineProperty(exports2, "findClarificationGaps", { enumerable: true, get: function() {
      return requirement_1.findClarificationGaps;
    } });
    Object.defineProperty(exports2, "createContractBrief", { enumerable: true, get: function() {
      return requirement_1.createContractBrief;
    } });
    Object.defineProperty(exports2, "createRequirementDocumentPort", { enumerable: true, get: function() {
      return requirement_1.createRequirementDocumentPort;
    } });
    Object.defineProperty(exports2, "createMemoryRequirementDocumentPort", { enumerable: true, get: function() {
      return requirement_1.createMemoryRequirementDocumentPort;
    } });
    Object.defineProperty(exports2, "detectDocumentKind", { enumerable: true, get: function() {
      return requirement_1.detectDocumentKind;
    } });
    Object.defineProperty(exports2, "REQUIREMENT_LIMITS", { enumerable: true, get: function() {
      return requirement_1.REQUIREMENT_LIMITS;
    } });
    var persistence_1 = require_persistence();
    Object.defineProperty(exports2, "FileFormStore", { enumerable: true, get: function() {
      return persistence_1.FileFormStore;
    } });
    Object.defineProperty(exports2, "runPublishGates", { enumerable: true, get: function() {
      return persistence_1.runPublishGates;
    } });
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
    function matchPreset(item) {
      for (const preset of exports2.BUILTIN_FIELD_SEMANTIC_PRESETS) {
        if (preset.matchTypes.includes(item.type))
          return preset;
      }
      if (item.type === "input" && item.key) {
        for (const preset of exports2.BUILTIN_FIELD_SEMANTIC_PRESETS) {
          if (preset.matchKeyRegex && preset.matchKeyRegex.test(item.key))
            return preset;
        }
      }
      return null;
    }
    function enrichFormSchemaFieldPresets(schema) {
      const cloned = JSON.parse(JSON.stringify(schema));
      const appliedPresets = [];
      const processItem = (item) => {
        const preset = matchPreset(item);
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
    function auditFieldPresetCoverage(schema) {
      const issues = [];
      const inspect = (item) => {
        const preset = matchPreset(item);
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
    function validateFormSchemaGovernance(schema, options = {}) {
      const diagnostics = [];
      const topLevelSeen = /* @__PURE__ */ new Set();
      const allKeys = /* @__PURE__ */ new Set();
      for (const group of schema?.groups || []) {
        checkItemControlAndKeys(group?.items || [], group?.key || "", topLevelSeen, allKeys, diagnostics, false);
      }
      if (options.publishedBaseline) {
        const baselineKeys = collectTopLevelKeys(options.publishedBaseline);
        for (const publishedKey of baselineKeys) {
          if (!topLevelSeen.has(publishedKey)) {
            diagnostics.push({
              code: "PUBLISHED_KEY_REMOVED",
              severity: "error",
              message: `\u5DF2\u53D1\u5E03\u5B57\u6BB5\u952E\u300C${publishedKey}\u300D\u4E0D\u53EF\u5728\u8349\u7A3F\u4FEE\u6539\u4E2D\u5220\u9664\u6216\u91CD\u547D\u540D`,
              fieldKey: publishedKey
            });
          }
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
    var fs = require("node:fs");
    var path2 = require("node:path");
    var crypto = require("node:crypto");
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
      fs.mkdirSync(dir, { recursive: true });
      return path2.join(dir, `${sanitizeFormKey(formKey)}.jsonl`);
    }
    function readJsonlEnvelopes(filePath) {
      if (!fs.existsSync(filePath)) return [];
      const text = fs.readFileSync(filePath, "utf8");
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
      if (!fs.existsSync(abs)) {
        throw Object.assign(new Error(`${label}\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
      }
      try {
        return JSON.parse(fs.readFileSync(abs, "utf8"));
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
      fs.appendFileSync(inboxFile, JSON.stringify(envelope) + "\n", "utf8");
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
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => {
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
      const parsedWhere = typeof where === "string" && where.trim() ? JSON.parse(where) : where;
      const filtered = filterEnvelopes(all, { channel, since, until, where: parsedWhere });
      const csv = exportEnvelopesToCsv(filtered, resolvedSchema, {
        headerMode: ["zh", "zh_key", "key"].includes(headerMode) ? headerMode : "zh_key",
        maskPii: maskPii !== false,
        includeBom: true
      });
      const absOut = path2.resolve(out);
      fs.mkdirSync(path2.dirname(absOut), { recursive: true });
      fs.writeFileSync(absOut, csv, "utf8");
      return {
        status: "exported",
        formKey: effectiveKey,
        path: absOut,
        rowCount: filtered.length,
        headerMode,
        maskPii: maskPii !== false
      };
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
      timeoutMs = 8e3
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
    exports2.classifyFieldPolicy = classifyFieldPolicy;
    exports2.classifyFieldRisk = classifyFieldRisk;
    exports2.collectSchemaItems = collectSchemaItems;
    exports2.buildActiveContextSlice = buildActiveContextSlice;
    exports2.compileIntentPrompt = compileIntentPrompt;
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
    var MENTION_ONLY_TYPES = /* @__PURE__ */ new Set(["address", "search", "cascader"]);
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
    function classifyFieldPolicy(item, dictionaryFields = /* @__PURE__ */ new Set()) {
      if (item.extractable === false)
        return "forbidden";
      if (FORBIDDEN_TYPES.has(item.type))
        return "forbidden";
      if (dictionaryFields.has(item.key))
        return "mention_only";
      if (MENTION_ONLY_TYPES.has(item.type))
        return "mention_only";
      if ((item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup") && !extractStaticOptions(item)) {
        return "mention_only";
      }
      if (item.type === "list")
        return "forbidden";
      return "extractable";
    }
    function classifyFieldRisk(item, criticalFields = /* @__PURE__ */ new Set()) {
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
      const items = collectSchemaItems(schema);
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
        if (disabled || readonly)
          continue;
        const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
        if (!visible && !conditionallyReachable)
          continue;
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
      const mentionLines = slice.mentionFields.map((f) => isEn ? `- ${f.key}_raw (${f.label}, verbatim string only; NEVER invent codes)` : `- ${f.key}_raw\uFF08${f.label}\uFF0C\u4EC5\u4FDD\u7559\u7528\u6237\u539F\u8BDD\u6587\u672C\uFF0C\u7981\u6B62\u7F16\u9020\u4EE3\u7801\uFF09`);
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
var require_adapters2 = __commonJS({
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
        const format = structuredOutput ? (0, slicer_1.buildSliceJsonSchema)(slice) : "json";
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
          const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
          return runChat(model, [
            { role: "system", content: systemPrompt },
            { role: "user", content: text }
          ], slice, opts?.signal);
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
      const baseUrl = String(options.baseUrl || "").replace(/\/+$/, "");
      const model = options.model;
      const visionModel = options.visionModel || model;
      const fetchImpl = options.fetchImpl;
      async function runOpenAiChat(targetModel, messages, slice, signal) {
        const started = Date.now();
        const headers = { "content-type": "application/json" };
        if (options.apiKey)
          headers.authorization = `Bearer ${options.apiKey}`;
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
          const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
          return runOpenAiChat(model, [
            { role: "system", content: systemPrompt },
            { role: "user", content: text }
          ], slice, opts?.signal);
        },
        async extractFromImage(imageBase64, slice, opts) {
          const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
          const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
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
          ], slice, opts?.signal);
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
            const isUntouchedDefault = !touched.has(item.key) && triggerTargets.has(item.key) && item.defaultValue !== void 0 && JSON.stringify(val) === JSON.stringify(item.defaultValue);
            if (isUntouchedDefault)
              return true;
            return req && !isItemFilled(item, val) || Boolean(f?.errMsg);
          });
          const pendingForBeat = pendingList.filter((p) => chunk.some((i) => i.key === p.key));
          const beatDone = missingItems.length === 0 && pendingForBeat.length === 0;
          const chipCandidates = chunk.filter((item) => missingItems.some((m) => m.key === item.key) || triggerTargets.has(item.key));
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

// packages/form-intent-fill/dist/session.js
var require_session = __commonJS({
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
        const items = (0, slicer_1.collectSchemaItems)(this.schema);
        const mentionKeys = [...this.dictionaryFieldSet];
        for (const item of items) {
          this.itemsByKey.set(item.key, item);
          if ((0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet) === "mention_only") {
            mentionKeys.push(item.key);
          }
        }
        this.dictionaries = new dictionaries_1.DictionaryMatcher(mentionKeys);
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
          if (!item || (0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet) !== "mention_only") {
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
          const policy = (0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet);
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
          const policy = (0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet);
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
    exports2.intakeFinalize = intakeFinalize;
    exports2.loadIntakeRecordRaw = loadIntakeRecordRaw;
    exports2.saveIntakeRecordRaw = saveIntakeRecordRaw;
    var node_crypto_1 = __importDefault(require("node:crypto"));
    var node_fs_1 = __importDefault(require("node:fs"));
    var node_os_1 = __importDefault(require("node:os"));
    var node_path_1 = __importDefault(require("node:path"));
    var adapters_1 = require_adapters2();
    var session_1 = require_session();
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
    function resolveSessionsDir(dataDir) {
      const base = node_path_1.default.resolve(dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || node_path_1.default.join(node_os_1.default.homedir(), ".form-schema-agent"));
      const dir = node_path_1.default.join(base, "intake-sessions");
      node_fs_1.default.mkdirSync(dir, { recursive: true });
      return dir;
    }
    function sessionFilePath(sessionId, dataDir) {
      const safeId = String(sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      if (!safeId)
        throw Object.assign(new Error("\u65E0\u6548\u7684 intake sessionId"), { code: "INVALID_ARGUMENT" });
      return node_path_1.default.join(resolveSessionsDir(dataDir), `${safeId}.json`);
    }
    function writeJsonAtomic(filePath, payload) {
      const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      node_fs_1.default.writeFileSync(tmp, JSON.stringify(payload, null, 2) + "\n", "utf8");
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
    function loadPersistedRecord(sessionId, dataDir) {
      const fp = sessionFilePath(sessionId, dataDir);
      if (!node_fs_1.default.existsSync(fp)) {
        throw Object.assign(new Error(`\u672A\u627E\u5230 Intake \u4F1A\u8BDD\uFF1A${sessionId}`), { code: "NOT_FOUND" });
      }
      return JSON.parse(node_fs_1.default.readFileSync(fp, "utf8"));
    }
    async function intakeStart(input) {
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
        const chosen = session.chooseDictionaryCandidate(input.chooseCandidate.key, input.chooseCandidate.candidateId, input.chooseCandidate.token);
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
        activeContextSlice: (0, slicer_1.buildActiveContextSlice)(record.schema, session.core.fields, { locale: record.locale }),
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
      const submissionId = `sub_${Date.now().toString(36)}_${node_crypto_1.default.randomBytes(3).toString("hex")}`;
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
  }
});

// packages/form-agent/src/v2Core.cjs
var require_v2Core = __commonJS({
  "packages/form-agent/src/v2Core.cjs"(exports2, module2) {
    "use strict";
    var fs = require("node:fs");
    var os2 = require("node:os");
    var path2 = require("node:path");
    var crypto = require("node:crypto");
    var { FormCore } = require_dist();
    var { FORM_SCHEMA_SNIPPETS, instantiateSnippet } = require_snippets();
    var {
      BUILTIN_FIELD_SEMANTIC_PRESETS,
      enrichFormSchemaFieldPresets,
      auditFieldPresetCoverage
    } = require_fieldPresets();
    var { applyFormSchemaPatch } = require_patch();
    var { validateFormSchemaGovernance } = require_validate2();
    var { diffFormSchemas } = require_schemaDiff();
    var {
      deriveDataContract,
      verifyContractAlignment,
      applyOutputMapping,
      buildSubmissionEnvelope
    } = require_dataContract();
    var dataHub = require_dataHubStore();
    var intake = require_intakeManager();
    var VALID_SKINS = ["fin-minimal", "clean-outline", "bank-card", "tdesign"];
    var VALID_MODES = ["flat", "collapsible", "step"];
    var VALID_DENSITIES = ["comfortable", "compact"];
    function readJsonFile(filePath, label = "JSON \u6587\u4EF6") {
      const abs = path2.resolve(filePath);
      if (!fs.existsSync(abs)) {
        throw Object.assign(new Error(`${label}\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
      }
      try {
        return JSON.parse(fs.readFileSync(abs, "utf8"));
      } catch {
        throw Object.assign(new Error(`${label}\u4E0D\u662F\u5408\u6CD5 JSON`), { code: "INVALID_ARGUMENT" });
      }
    }
    function writeJsonAtomic(filePath, data, { overwrite = true } = {}) {
      const abs = path2.resolve(filePath);
      fs.mkdirSync(path2.dirname(abs), { recursive: true });
      if (!overwrite && fs.existsSync(abs)) {
        throw Object.assign(new Error(`\u76EE\u6807\u6587\u4EF6\u5DF2\u5B58\u5728\u4E14\u7981\u6B62\u8986\u76D6\uFF1A${abs}`), { code: "CONFLICT" });
      }
      fs.writeFileSync(abs, JSON.stringify(data, null, 2) + "\n", "utf8");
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
    function schemaSet({ schemaPath, inputPath, enrich = true }) {
      const raw = readJsonFile(inputPath, "FormSchema \u8F93\u5165\u6587\u4EF6");
      const normalized = normalizeSchemaEnvelope(raw);
      const enriched = enrich ? enrichFormSchemaFieldPresets(normalized) : { schema: normalized, appliedPresets: [] };
      const governance = validateFormSchemaGovernance(enriched.schema);
      if (!governance.valid) {
        throw Object.assign(new Error(`FormSchema \u672A\u901A\u8FC7\u6CBB\u7406\u6821\u9A8C\uFF08${governance.errors.length} \u9879\u9519\u8BEF\uFF09`), {
          code: "DOMAIN_REJECTED",
          diagnostics: governance.errors.map((e) => ({ code: e.code, message: e.message, stage: "governance" }))
        });
      }
      const saved = writeJsonAtomic(schemaPath, enriched.schema, { overwrite: true });
      return {
        status: "updated",
        path: saved,
        fieldCount: enriched.schema.groups.reduce((n, g) => n + (g.items || []).length, 0),
        appliedPresets: enriched.appliedPresets,
        governance,
        presetAudit: auditFieldPresetCoverage(enriched.schema)
      };
    }
    function schemaPatch({ schemaPath, inputPath, enrich = true }) {
      const current = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u8349\u7A3F\u6587\u4EF6"));
      const patchInput = readJsonFile(inputPath, "Patch \u64CD\u4F5C\u6587\u4EF6");
      const ops = Array.isArray(patchInput) ? patchInput : patchInput.ops;
      if (!Array.isArray(ops) || ops.length === 0) {
        throw Object.assign(new Error("Patch \u6587\u4EF6\u5FC5\u987B\u5305\u542B\u975E\u7A7A ops \u6570\u7EC4"), { code: "INVALID_ARGUMENT" });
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
      const saved = writeJsonAtomic(schemaPath, enriched.schema, { overwrite: true });
      return {
        status: "patched",
        path: saved,
        appliedOps: ops.length,
        appliedPresets: enriched.appliedPresets,
        diff,
        governance
      };
    }
    function schemaValidate({ schemaPath, publishedKeys = "" }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const pubList = String(publishedKeys || "").split(",").map((s) => s.trim()).filter(Boolean);
      const governance = validateFormSchemaGovernance(
        schema,
        pubList.length ? { publishedKeys: pubList } : void 0
      );
      const presetAudit = auditFieldPresetCoverage(schema);
      return {
        status: governance.valid ? "valid" : "invalid",
        valid: governance.valid,
        governance,
        presetAudit
      };
    }
    function schemaDiff({ beforePath, afterPath }) {
      const before = normalizeSchemaEnvelope(readJsonFile(beforePath, "\u65E7\u7248 FormSchema"));
      const after = normalizeSchemaEnvelope(readJsonFile(afterPath, "\u65B0\u7248 FormSchema"));
      return {
        status: "diffed",
        report: diffFormSchemas(before, after)
      };
    }
    async function schemaSelftest({ schemaPath, inputPath }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const scenario = readJsonFile(inputPath, "\u65E0\u5934\u81EA\u6D4B\u573A\u666F\u6587\u4EF6");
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
        if (step.set && typeof step.set === "object") {
          for (const [k, v] of Object.entries(step.set)) {
            core.setControlData(k, v, { eventType: step.eventType || "inputBlur" });
          }
        }
        let validateResult;
        if (step.validate || step.expect?.valid !== void 0 || step.expect?.errors) {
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
        if (exp.errors && typeof exp.errors === "object") {
          for (const [k, expectedErr] of Object.entries(exp.errors)) {
            const actualErr = core.fields[k]?.errMsg || "";
            if (expectedErr === true) {
              if (!actualErr) {
                failures.push({ stepIndex: i, stepName, assertion: `errors.${k}`, expected: "<non-empty>", actual: "" });
              }
            } else if (expectedErr === false || expectedErr === "") {
              if (actualErr) {
                failures.push({ stepIndex: i, stepName, assertion: `errors.${k}`, expected: "", actual: actualErr });
              }
            } else if (!actualErr.includes(String(expectedErr))) {
              failures.push({ stepIndex: i, stepName, assertion: `errors.${k}`, expected: expectedErr, actual: actualErr });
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
        collectedPayload
      };
    }
    function themeSet({
      out,
      skin = "fin-minimal",
      brandColor,
      cardRadius,
      density = "comfortable",
      formMode = "flat",
      showProgressBar = true,
      showTrustBar,
      readOnly = false,
      keyboardPolicy,
      viewportMode,
      submitText,
      mode,
      locale
    }) {
      const VALID_KEYBOARD_POLICIES = ["auto", "always-custom", "native"];
      const VALID_VIEWPORTS = ["mobile", "desktop"];
      const VALID_RENDER_MODES = ["preview", "final"];
      const VALID_LOCALES = ["zh-CN", "en-US"];
      if (!VALID_SKINS.includes(skin)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u76AE\u80A4\uFF1A${skin}\uFF08\u53EF\u9009\uFF1A${VALID_SKINS.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (!VALID_MODES.includes(formMode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u8868\u5355\u6A21\u5F0F\uFF1A${formMode}`), { code: "INVALID_ARGUMENT" });
      }
      if (!VALID_DENSITIES.includes(density)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u5BC6\u5EA6\uFF1A${density}`), { code: "INVALID_ARGUMENT" });
      }
      if (keyboardPolicy !== void 0 && !VALID_KEYBOARD_POLICIES.includes(keyboardPolicy)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u952E\u76D8\u7B56\u7565\uFF1A${keyboardPolicy}`), { code: "INVALID_ARGUMENT" });
      }
      if (viewportMode !== void 0 && !VALID_VIEWPORTS.includes(viewportMode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u89C6\u53E3\u6A21\u5F0F\uFF1A${viewportMode}`), { code: "INVALID_ARGUMENT" });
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
      const override = {};
      if (brandColor) override.brandColor = brandColor;
      if (cardRadius) override.cardRadius = cardRadius;
      if (density) override.density = density;
      if (typeof showTrustBar === "boolean") override.showTrustBar = showTrustBar;
      const themeConfig = {
        version: "1.0.0",
        skin,
        override,
        formMode,
        showProgressBar: Boolean(showProgressBar),
        readOnly: Boolean(readOnly),
        ...keyboardPolicy ? { keyboardPolicy } : {},
        ...viewportMode ? { viewportMode } : {},
        ...submitText ? { submitText: String(submitText).slice(0, 40) } : {},
        ...mode ? { mode } : {},
        ...normalizedLocale ? { locale: normalizedLocale } : {}
      };
      const saved = writeJsonAtomic(out, themeConfig, { overwrite: true });
      return { status: "saved", path: saved, themeConfig };
    }
    function registerV2Preview({ schemaPath, themePath, dataDir }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const themeConfig = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : null;
      const dir = path2.join(dataDir, "v2-previews");
      fs.mkdirSync(dir, { recursive: true });
      const id = crypto.createHash("sha256").update(path2.resolve(schemaPath)).digest("hex").slice(0, 16);
      const record = {
        id,
        schemaPath: path2.resolve(schemaPath),
        themePath: themePath ? path2.resolve(themePath) : null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig
      };
      fs.writeFileSync(path2.join(dir, `${id}.json`), JSON.stringify(record, null, 2) + "\n", "utf8");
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
      const jsPath = path2.join(assetsDir, "modern-preview.iife.js");
      const cssPath = path2.join(assetsDir, "modern-preview.css");
      if (!fs.existsSync(jsPath) || !fs.existsSync(cssPath)) {
        throw Object.assign(new Error("\u7F3A\u5C11\u8F7B\u91CF Modern Render \u9884\u89C8\u5305\u8D44\u4EA7\uFF0C\u8BF7\u5148\u6784\u5EFA\u80FD\u529B\u5305"), {
          code: "PREVIEW_NOT_BUILT"
        });
      }
      const jsCode = fs.readFileSync(jsPath, "utf8");
      const cssCode = fs.readFileSync(cssPath, "utf8");
      const safeTitle = String(schema.title || (effectiveLocale === "en-US" ? "FormSchema Live Preview" : "FormSchema \u5B9E\u65F6\u9884\u89C8")).replace(/[<>&"]/g, "");
      const pageTitle = effectiveMode === "final" ? safeTitle : `${safeTitle} \xB7 FormSchema Preview`;
      const submitUrlScriptLine = effectiveSubmitUrl ? `
      window.__AGENT_SUBMIT_URL__ = ${escapeInlineScript(JSON.stringify(effectiveSubmitUrl))};` : "";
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
    <script>
      window.__AGENT_PREVIEW_MODE__ = ${JSON.stringify(effectiveMode)};${submitUrlScriptLine}
      window.__AGENT_FORM_SCHEMA__ = ${escapeInlineScript(JSON.stringify(schema))};
      window.__AGENT_THEME_CONFIG__ = ${escapeInlineScript(JSON.stringify(normalizedTheme))};
    </script>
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
      fs.mkdirSync(path2.dirname(absOut), { recursive: true });
      fs.writeFileSync(absOut, html, "utf8");
      const sizeKb = Math.round(fs.statSync(absOut).size / 1024);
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
      if (!fs.existsSync(projRoot) || !fs.statSync(projRoot).isDirectory()) {
        throw Object.assign(new Error(`\u5C0F\u7A0B\u5E8F\u5DE5\u7A0B\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A${projRoot}`), { code: "NOT_FOUND" });
      }
      const targetDir = path2.join(projRoot, "pages/agent-preview");
      fs.mkdirSync(targetDir, { recursive: true });
      const dataFile = path2.join(targetDir, "preview-data.js");
      const payload = {
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig
      };
      fs.writeFileSync(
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
      fs.mkdirSync(absDir, { recursive: true });
      const schemaOut = writeJsonAtomic(path2.join(absDir, "form.schema.json"), schema, { overwrite: true });
      const themeOut = writeJsonAtomic(path2.join(absDir, "theme.config.json"), themeConfig, { overwrite: true });
      const contractOut = writeJsonAtomic(path2.join(absDir, "data-contract.json"), contract, { overwrite: true });
      const typesOut = path2.join(absDir, "types.d.ts");
      fs.writeFileSync(typesOut, contract.typescriptInterface + "\n", "utf8");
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
        fs.writeFileSync(finalHtmlOut, html, "utf8");
        finalHtmlSizeKb = Math.round(fs.statSync(finalHtmlOut).size / 1024);
      }
      const sha256 = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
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
    function schemaContract({ schemaPath, keyStyle = "snake_case", out }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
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
    function contractVerify({ schemaPath, targetPath }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const target = readJsonFile(targetPath, "\u76EE\u6807\u63A5\u53E3\u5951\u7EA6\u6587\u4EF6");
      const report = verifyContractAlignment(schema, target);
      return {
        status: report.aligned ? "aligned" : "misaligned",
        report
      };
    }
    function payloadMap({ schemaPath, dataPath, mappingPath, channel = "web", maskPii = true }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const rawData = readJsonFile(dataPath, "\u8868\u5355\u63D0\u4EA4\u6570\u636E JSON \u6587\u4EF6");
      const mappingSpec = mappingPath ? readJsonFile(mappingPath, "OutputMapping \u6620\u5C04\u89C4\u5219\u6587\u4EF6") : null;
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
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
        return JSON.parse(fs.readFileSync(filePath, "utf8"));
      } catch (_) {
        return null;
      }
    }
    function findNearestExistingDir(targetPath) {
      let cur = path2.resolve(targetPath || process.cwd());
      for (let i = 0; i < 12; i++) {
        try {
          if (fs.existsSync(cur)) {
            return fs.statSync(cur).isDirectory() ? cur : path2.dirname(cur);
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
        tmpDirs.add(fs.realpathSync(os2.tmpdir()));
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
            if (fs.existsSync(path2.join(cur, "src/App.vue"))) {
              return {
                resolvedPlatform: "vue3",
                confidence: "high",
                projectRoot: cur,
                signals: ["package.json", "src/App.vue"],
                summary: "Detected Vue 3 host project via src/App.vue"
              };
            }
            if (fs.existsSync(path2.join(cur, "src/App.tsx")) || fs.existsSync(path2.join(cur, "src/App.jsx"))) {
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
      fs.mkdirSync(absDir, { recursive: true });
      const bundle = {
        format: "agentprismform-mobile-bundle/v1",
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig,
        ...effectiveSubmitUrl ? { submitUrl: effectiveSubmitUrl } : {}
      };
      const bundleOut = writeJsonAtomic(path2.join(absDir, "form.bundle.json"), bundle, { overwrite: true });
      const typesOut = path2.join(absDir, "types.d.ts");
      fs.writeFileSync(typesOut, contract.typescriptInterface + "\n", "utf8");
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
        fs.writeFileSync(entryFile, vueCode, "utf8");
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
        fs.writeFileSync(entryFile, reactCode, "utf8");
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
        fs.writeFileSync(entryFile, headlessCode, "utf8");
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
        fs.writeFileSync(entryFile, html, "utf8");
        files.html = entryFile;
        mountSnippet = effectiveSubmitUrl ? `# Deploy index.html to any static host (Cloudflare Pages / Vercel / Nginx / OSS)
# Submissions POST JSON with Idempotency-Key -> ${effectiveSubmitUrl}` : `# Open index.html directly in any browser, or deploy to Cloudflare Pages / Vercel / Nginx / OSS (zero backend required)`;
      } else {
        packages = [`${scope}/render-miniapp`];
        const dataFile = path2.join(absDir, "preview-data.js");
        const jsonFile = path2.join(absDir, "index.json");
        const wxmlFile = path2.join(absDir, "index.wxml");
        const jsFile = path2.join(absDir, "index.js");
        fs.writeFileSync(dataFile, `module.exports = ${JSON.stringify(bundle, null, 2)}
`, "utf8");
        fs.writeFileSync(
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
        fs.writeFileSync(
          wxmlFile,
          `<view class="page">
  <form-render id="prismForm" schema="{{schema}}" modernSkin="{{themeConfig.skin || 'fin-minimal'}}" bind:submit="onFormSubmit" />
  <button type="primary" loading="{{submitting}}" bindtap="onTapSubmit">{{themeConfig.submitText || '\u63D0\u4EA4\u8868\u5355'}}</button>
</view>
`,
          "utf8"
        );
        const defaultMiniappUrl = effectiveSubmitUrl || "https://api.example.com/forms/submit";
        fs.writeFileSync(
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
      const localInstallCmd = packages.length ? "npm install --install-links " + packages.map((p) => `<path-to-AgentPrismForm>/packages/${p.split("/")[1]}`).join(" ") : "";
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
      fs.writeFileSync(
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
      intakeFinalize: intake.intakeFinalize
    };
  }
});

// packages/form-agent/src/mcp-server.cjs
var path = require("node:path");
var os = require("node:os");
var readline = require("node:readline");
var v2 = require_v2Core();
var SERVER_INFO = { name: "form-schema-agent", version: "2.0.0" };
var MCP_PROTOCOL = "2024-11-05";
var TOOLS = [
  {
    name: "form_snippets",
    description: "\u5217\u51FA\u53EF\u7528\u7684\u901A\u7528\u8868\u5355\u4E1A\u52A1\u7247\u6BB5\uFF08snippets\uFF09\u53CA\u5185\u7F6E\u8BED\u4E49\u5B57\u6BB5\u9884\u8BBE\uFF08\u624B\u673A\u53F7/\u8EAB\u4EFD\u8BC1/\u94F6\u884C\u5361/\u90AE\u7BB1/\u4FE1\u7528\u4EE3\u7801\uFF09",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "form_schema_init",
    description: "\u521D\u59CB\u5316\u4E00\u4EFD\u65B0\u7684\u6807\u51C6 FormSchema JSON \u8349\u7A3F\u6587\u4EF6\uFF08\u53EF\u9009\u9884\u7F6E snippets\uFF09",
    inputSchema: {
      type: "object",
      required: ["out"],
      properties: {
        out: { type: "string", description: "\u8F93\u51FA JSON \u6587\u4EF6\u8DEF\u5F84\uFF08\u4E0D\u4F1A\u8986\u76D6\u65E2\u6709\u6587\u4EF6\uFF09" },
        title: { type: "string", description: "\u8868\u5355\u6807\u9898" },
        description: { type: "string", description: "\u8868\u5355\u8BF4\u660E" },
        snippets: { type: "string", description: "\u9017\u53F7\u5206\u9694\u7684 snippet ID \u5217\u8868" }
      }
    }
  },
  {
    name: "form_schema_set",
    description: "\u5BFC\u5165\u6216\u6574\u4F53\u66F4\u65B0\u4E00\u4EFD FormSchema JSON\uFF08\u652F\u6301\u5BFC\u5165\u5B58\u91CF\u8868\u5355\u5E76\u81EA\u52A8\u8865\u9F50\u624B\u673A\u53F7/\u8EAB\u4EFD\u8BC1\u7B49\u8BED\u4E49\u9884\u8BBE\u4E0E\u6CBB\u7406\u4F53\u68C0\uFF09",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "inputPath"],
      properties: {
        schemaPath: { type: "string", description: "\u76EE\u6807\u8349\u7A3F\u4FDD\u5B58\u8DEF\u5F84" },
        inputPath: { type: "string", description: "\u539F\u59CB\u6216\u5B58\u91CF FormSchema JSON \u8DEF\u5F84" },
        enrich: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_schema_patch",
    description: `\u6309\u539F\u5B50 Patch \u64CD\u4F5C\u589E\u91CF\u7F16\u8F91\u5DF2\u6709 FormSchema\uFF08\u81EA\u52A8\u8865\u9F50\u624B\u673A\u53F7/\u8EAB\u4EFD\u8BC1\u7B49\u6807\u51C6\u683C\u5F0F\u6821\u9A8C\u5E76\u8FD4\u56DE Diff \u4E0E\u6CBB\u7406\u7ED3\u679C\uFF09\u3002inputPath JSON \u793A\u4F8B\uFF1A{"ops":[{"type":"SET_FORM_META","patch":{"storageKey":"apf_demo"}},{"type":"ADD_GROUP","group":{"key":"g1","title":"\u5206\u7EC4","items":[]}},{"type":"ADD_FIELD","groupKey":"g1","item":{"key":"team_mode","type":"radioGroup","label":"\u65B9\u5F0F","required":true,"initOptions":[{"code":"solo","name":"\u4E2A\u4EBA"},{"code":"team","name":"\u7EC4\u961F"}],"relations":[{"target":"team_size","effect":"visible","type":"local","logic":"value === 'team'"}]}}]}`,
    inputSchema: {
      type: "object",
      required: ["schemaPath", "inputPath"],
      properties: {
        schemaPath: { type: "string" },
        inputPath: {
          type: "string",
          description: "\u5305\u542B ops \u6570\u7EC4\u7684 JSON \u6587\u4EF6\u8DEF\u5F84\uFF08\u652F\u6301 SET_FORM_META.patch / ADD_GROUP.group / UPDATE_GROUP / REMOVE_GROUP / ADD_FIELD.groupKey+item / PATCH_FIELD.fieldKey+patch / REMOVE_FIELD / MOVE_FIELD / UPSERT_RELATION / INSERT_SNIPPET\uFF09"
        },
        enrich: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_schema_validate",
    description: "\u5BF9 FormSchema \u6267\u884C\u9759\u6001\u6CBB\u7406\u6821\u9A8C\u4E0E\u5B57\u6BB5\u683C\u5F0F\u8986\u76D6\u5EA6\u4F53\u68C0",
    inputSchema: {
      type: "object",
      required: ["schemaPath"],
      properties: {
        schemaPath: { type: "string" },
        publishedKeys: { type: "string", description: "\u9017\u53F7\u5206\u9694\u7684\u5DF2\u53D1\u5E03\u4FDD\u62A4\u952E\u5217\u8868" }
      }
    }
  },
  {
    name: "form_schema_diff",
    description: "\u5BF9\u6BD4\u65B0\u65E7\u4E24\u7248 FormSchema\uFF0C\u8BC6\u522B\u5220\u9664\u952E\u3001\u6539\u63A7\u4EF6\u7C7B\u578B\u3001\u6536\u7D27\u5FC5\u586B\u4E0E\u65AD\u94FE\u7B49\u7834\u574F\u6027\u53D8\u66F4",
    inputSchema: {
      type: "object",
      required: ["beforePath", "afterPath"],
      properties: {
        beforePath: { type: "string" },
        afterPath: { type: "string" }
      }
    }
  },
  {
    name: "form_schema_selftest",
    description: '\u4F7F\u7528\u771F\u5B9E\u65E0\u5934 FormCore \u6267\u884C\u573A\u666F\u6D4B\u8BD5\uFF08\u6821\u9A8C\u62E6\u622A\u3001\u8054\u52A8\u663E\u9690\u3001collectFormData \u65AD\u8A00\uFF09\uFF0C\u4F5C\u4E3A\u4EA4\u4ED8\u95E8\u7981\u3002inputPath JSON \u793A\u4F8B\uFF1A{"name":"E2E","steps":[{"name":"\u8054\u52A8","set":{"team_mode":"team"},"validateAll":true,"expect":{"visible":{"team_size":true},"values":{"team_mode":"team"},"errMsg":{"full_name":null}}}]}',
    inputSchema: {
      type: "object",
      required: ["schemaPath", "inputPath"],
      properties: {
        schemaPath: { type: "string" },
        inputPath: {
          type: "string",
          description: '\u81EA\u6D4B\u573A\u666F JSON \u8DEF\u5F84\uFF08\u683C\u5F0F\uFF1A{"name":"...","steps":[{"name":"...","set":{},"validateAll":true,"expect":{"visible":{},"values":{},"errMsg":{},"relationApplied":[]}}]}\uFF09'
        }
      }
    }
  },
  {
    name: "form_theme_set",
    description: "\u751F\u6210\u6216\u66F4\u65B0\u8DE8\u7AEF\u53EF\u79FB\u690D ThemeConfigJson\uFF08\u6C89\u6DC0\u76AE\u80A4\u3001\u54C1\u724C\u4E3B\u8272\u3001\u5BC6\u5EA6\u3001\u5E73\u94FA/\u6298\u53E0/\u5206\u6B65\u3001\u952E\u76D8\u7B56\u7565\u3001PC/\u624B\u673A\u89C6\u53E3\u3001\u63D0\u4EA4\u6309\u94AE\u6587\u6848\u53CA preview/final \u5F62\u6001\uFF09",
    inputSchema: {
      type: "object",
      required: ["out"],
      properties: {
        out: { type: "string" },
        skin: { type: "string", enum: ["fin-minimal", "clean-outline", "bank-card", "tdesign"] },
        brandColor: { type: "string" },
        density: { type: "string", enum: ["comfortable", "compact"] },
        formMode: { type: "string", enum: ["flat", "collapsible", "step"] },
        showProgressBar: { type: "boolean" },
        readOnly: { type: "boolean" },
        keyboardPolicy: { type: "string", enum: ["auto", "always-custom", "native"] },
        viewportMode: { type: "string", enum: ["mobile", "desktop"] },
        submitText: { type: "string", description: '\u5B9A\u7A3F\u6001\u5E95\u90E8\u63D0\u4EA4\u4E3B\u6309\u94AE\u6587\u6848\uFF0C\u5982\u300C\u63D0\u4EA4\u7533\u8BF7\u300D\u6216 "Submit Application"' },
        mode: { type: "string", enum: ["preview", "final"], description: "preview=\u5E26\u8C03\u8BD5\u5DE5\u5177\u680F\uFF0Cfinal=\u96F6\u8C03\u8BD5\u680F\u7684\u6B63\u5F0F\u4EA4\u4ED8\u6210\u54C1\u6001" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], description: "UI \u8BED\u8A00\uFF08zh-CN \u6216 en-US\uFF09\uFF0C\u81EA\u52A8\u5207\u6362\u5185\u7F6E\u63A7\u4EF6\u3001\u8F6F\u952E\u76D8\u3001\u7B7E\u540D\u677F\u3001\u6821\u9A8C\u63D0\u793A\u4E0E\u9884\u89C8\u58F3\u8BED\u8A00" }
      }
    }
  },
  {
    name: "form_preview_register",
    description: "\u767B\u8BB0 FormSchema + ThemeConfigJson \u5230\u672C\u673A\u5B9E\u65F6\u70ED\u66F4\u65B0\u9884\u89C8\u670D\u52A1\uFF08SSE \u81EA\u52A8\u63A8\u9001\u53D8\u66F4\uFF0C\u8FD4\u56DE previewPath\u3001\u5B9A\u7A3F\u6001 finalPath \u4E0E\u65E0\u5916\u6846 embedPath\uFF09",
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
    description: '1 \u79D2\u5BFC\u51FA\u96F6\u4F9D\u8D56\u3001\u65E0\u9700\u542F\u52A8\u670D\u52A1\u7684\u79BB\u7EBF\u5355\u6587\u4EF6 HTML\uFF1B\u652F\u6301 mode="preview"\uFF08\u5E26\u6837\u5F0F/\u952E\u76D8\u8C03\u8BD5\u5DE5\u5177\u680F\uFF09\u4E0E mode="final"\uFF08\u96F6\u8C03\u8BD5\u680F\u3001\u6837\u5F0F\u4E0E\u4EA4\u4E92\u5DF2\u6C89\u6DC0\u9501\u5B9A\u7684\u6700\u7EC8\u4EA4\u4ED8\u6210\u54C1\uFF09\uFF0C\u652F\u6301 locale="zh-CN"|"en-US" \u4EE5\u53CA\u53EF\u9009 submitUrl \u63D0\u4EA4\u51FA\u53E3',
    inputSchema: {
      type: "object",
      required: ["schemaPath", "out"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        out: { type: "string" },
        mode: { type: "string", enum: ["preview", "final"], default: "preview" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], description: "\u53EF\u9009\u8986\u76D6\u5BFC\u51FA HTML \u7684 UI \u8BED\u8A00\uFF08\u9ED8\u8BA4\u8DDF\u968F theme.locale \u6216 zh-CN\uFF09" },
        submitUrl: { type: "string", description: "\u53EF\u9009\uFF1A\u663E\u5F0F\u914D\u7F6E\u72EC\u7ACB\u5B9A\u7A3F HTML \u7684 POST JSON \u63D0\u4EA4\u63A5\u53E3\uFF08http/https\uFF09\uFF1B\u7559\u7A7A\u5219 100% \u79BB\u7EBF\u672C\u5730\u56DE\u6267\u3001\u4E0D\u5916\u53D1\u4EFB\u4F55\u6570\u636E" }
      }
    }
  },
  {
    name: "form_preview_miniapp",
    description: "\u5C06\u5F53\u524D FormSchema \u4E0E ThemeConfigJson \u540C\u6B65\u81F3\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F\u5DE5\u7A0B\u7684\u9884\u89C8\u6570\u636E\u6587\u4EF6",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "miniappProject"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        miniappProject: { type: "string" }
      }
    }
  },
  {
    name: "form_release_export",
    description: "\u4E00\u952E\u5BFC\u51FA\u53CC\u8F68\u6700\u7EC8\u4EA4\u4ED8\u5305\uFF08\u9762\u5411\u79FB\u52A8\u7AEF/\u5C0F\u7A0B\u5E8F/App SDK \u7684\u7EAF\u51C0 form.schema.json + theme.config.json + form.bundle.json\uFF0C\u4EE5\u53CA\u96F6\u8C03\u8BD5\u680F final.html\u3001data-contract.json\u3001types.d.ts \u4E0E\u542B SHA-256 \u6458\u8981\u7684 manifest.json\uFF09",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "outDir"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        mappingPath: { type: "string" },
        outDir: { type: "string", description: "\u6700\u7EC8\u4EA4\u4ED8\u5305\u8F93\u51FA\u76EE\u5F55" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        includeHtml: { type: "boolean", default: true },
        submitUrl: { type: "string", description: "\u53EF\u9009\uFF1A\u4E3A\u5BFC\u51FA\u7684 final.html \u6CE8\u5165 POST JSON \u63D0\u4EA4\u51FA\u53E3\uFF08http/https\uFF09\uFF1B\u7559\u7A7A\u5219\u7EAF\u79BB\u7EBF" }
      }
    }
  },
  {
    name: "form_schema_contract",
    description: "\u4ECE FormSchema \u81EA\u52A8\u6D3E\u751F\u6570\u636E\u5951\u7EA6\uFF1A\u6807\u51C6 JSON Schema\u3001TypeScript DTO\u3001\u4E2D\u82F1\u6587\u5B57\u6BB5\u5B57\u5178\uFF08\u542B\u679A\u4E3E\u7801\u8868\u4E0E PII \u654F\u611F\u5206\u7EA7\uFF09\u53CA\u5408\u6210\u6837\u4F8B Payload",
    inputSchema: {
      type: "object",
      required: ["schemaPath"],
      properties: {
        schemaPath: { type: "string" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        out: { type: "string", description: "\u53EF\u9009\uFF1A\u4FDD\u5B58\u5951\u7EA6 JSON \u7684\u8F93\u51FA\u8DEF\u5F84" }
      }
    }
  },
  {
    name: "form_contract_verify",
    description: "\u5951\u7EA6\u4F18\u5148\uFF08Contract-First\uFF09\u6821\u9A8C\uFF1A\u6BD4\u5BF9 FormSchema \u4E0E\u540E\u7AEF\u63A5\u53E3 JSON Schema / JSON \u793A\u4F8B / \u5B57\u6BB5\u6E05\u5355\uFF0C\u62E6\u622A\u7F3A\u5931\u5FC5\u586B key \u4E0E\u7C7B\u578B\u504F\u5DEE",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "targetPath"],
      properties: {
        schemaPath: { type: "string" },
        targetPath: { type: "string", description: "\u76EE\u6807\u63A5\u53E3\u5951\u7EA6 JSON \u6587\u4EF6\u8DEF\u5F84" }
      }
    }
  },
  {
    name: "form_payload_map",
    description: "\u6309\u58F0\u660E\u5F0F OutputMapping \u89C4\u5219\u628A\u8868\u5355\u6241\u5E73\u63D0\u4EA4\u6570\u636E\u6620\u5C04\u4E3A\u4F01\u4E1A\u5D4C\u5957\u63A5\u53E3\u7ED3\u6784\uFF0C\u5E76\u6784\u9020\u5E26\u4E2D\u6587\u53EF\u8BFB\u89C6\u56FE\u4E0E PII \u8131\u654F\u7684 SubmissionEnvelope \u63D0\u4EA4\u4FE1\u5C01",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "dataPath"],
      properties: {
        schemaPath: { type: "string" },
        dataPath: { type: "string", description: "\u8868\u5355\u6536\u96C6\u7684\u539F\u59CB JSON \u6570\u636E\u6587\u4EF6\u8DEF\u5F84" },
        mappingPath: { type: "string", description: "\u53EF\u9009\uFF1AOutputMapping \u89C4\u5219 JSON \u8DEF\u5F84" },
        channel: { type: "string", default: "web" },
        maskPii: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_hub_ingest",
    description: "\u5C06\u4E00\u6761\u8131\u654F/\u5408\u6210\u6D4B\u8BD5\u6216\u672C\u5730\u8868\u5355\u63D0\u4EA4\u8BB0\u5F55\u5C01\u88C5\u4E3A SubmissionEnvelope \u5E76\u5E42\u7B49\u5199\u5165\u672C\u673A JSONL \u6536\u4EF6\u7BB1\uFF08<dataDir>/submissions/<formKey>.jsonl\uFF09",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "dataPath"],
      properties: {
        schemaPath: { type: "string" },
        dataPath: { type: "string" },
        mappingPath: { type: "string" },
        formKey: { type: "string", description: "\u53EF\u9009\uFF1A\u8986\u76D6 storageKey \u4F5C\u4E3A\u6536\u4EF6\u7BB1\u5206\u8868\u540D" },
        channel: { type: "string", default: "web" },
        maskPii: { type: "boolean", default: true },
        submissionId: { type: "string", description: "\u53EF\u9009\uFF1A\u5E42\u7B49\u63D0\u4EA4 ID" }
      }
    }
  },
  {
    name: "form_hub_query",
    description: "\u53EA\u8BFB\u67E5\u8BE2\u5E76\u5206\u7C7B\u7EDF\u8BA1\u672C\u673A Data Hub \u6536\u4EF6\u7BB1\u4E2D\u7684\u63D0\u4EA4\u8BB0\u5F55\uFF1A\u652F\u6301\u6309\u6E20\u9053/\u65F6\u95F4/\u5B57\u6BB5\u503C\u7B5B\u9009\uFF0C\u8FD4\u56DE\u5404\u9009\u9879\u5360\u6BD4\u4E0E\u6570\u503C\u7EDF\u8BA1\u6458\u8981",
    inputSchema: {
      type: "object",
      properties: {
        formKey: { type: "string", description: "\u7701\u7565\u5219\u5217\u51FA\u6240\u6709\u5DF2\u6709\u6536\u4EF6\u7BB1\u8868\u5355\u6E05\u5355" },
        schemaPath: { type: "string", description: "\u53EF\u9009\uFF1A\u4F20\u5165 FormSchema \u4EE5\u5C55\u793A\u5B8C\u6574\u4E2D\u6587\u6807\u7B7E\u4E0E\u9009\u9879\u8BD1\u540D" },
        channel: { type: "string" },
        since: { type: "string", description: "ISO \u65F6\u95F4\u8D77\u70B9" },
        until: { type: "string", description: "ISO \u65F6\u95F4\u7EC8\u70B9" },
        where: { type: "object", description: '\u6309\u5B57\u6BB5\u7CBE\u786E\u5339\u914D\u8FC7\u6EE4\u5BF9\u8C61\uFF0C\u5982 {"ticket_tier":"vip"}' },
        limit: { type: "number", default: 50 }
      }
    }
  },
  {
    name: "form_hub_export_csv",
    description: "\u5C06\u672C\u673A Data Hub \u6536\u4EF6\u7BB1\u8BB0\u5F55\u5BFC\u51FA\u4E3A UTF-8 BOM \u4E2D\u6587\u8868\u5934 CSV\uFF08\u9ED8\u8BA4 PII \u8131\u654F\u5E76\u9632\u516C\u5F0F\u6CE8\u5165\uFF0C\u53EF\u76F4\u63A5\u7528 Excel \u6253\u5F00\uFF09",
    inputSchema: {
      type: "object",
      required: ["formKey", "out"],
      properties: {
        formKey: { type: "string" },
        out: { type: "string", description: "\u5BFC\u51FA .csv \u76EE\u6807\u8DEF\u5F84" },
        schemaPath: { type: "string" },
        headerMode: { type: "string", enum: ["zh", "zh_key", "key"], default: "zh_key" },
        maskPii: { type: "boolean", default: true },
        channel: { type: "string" },
        where: { type: "object" }
      }
    }
  },
  {
    name: "form_hub_webhook",
    description: "\u901A\u8FC7\u6807\u51C6 WebhookSink\uFF08\u542B Idempotency-Key \u4E0E HMAC-SHA256 \u7B7E\u540D\u5934\uFF09\u5C06\u63D0\u4EA4\u6570\u636E\u56DE\u4F20\u4F01\u4E1A\u63A5\u53E3\uFF1B\u9ED8\u8BA4 dryRun=true \u4EC5\u9884\u89C8\u7B7E\u540D\u8BF7\u6C42\u4E0D\u53D1\u8D77\u7F51\u7EDC\u8C03\u7528",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "dataPath", "url"],
      properties: {
        schemaPath: { type: "string" },
        dataPath: { type: "string" },
        url: { type: "string", description: "\u76EE\u6807 Webhook HTTP/HTTPS \u5730\u5740" },
        mappingPath: { type: "string" },
        secret: { type: "string", description: "\u53EF\u9009\uFF1AHMAC-SHA256 \u7B7E\u540D\u5BC6\u94A5" },
        payloadMode: { type: "string", enum: ["envelope", "mapped", "raw"], default: "envelope" },
        dryRun: { type: "boolean", default: true },
        retries: { type: "number", default: 2 }
      }
    }
  },
  {
    name: "form_scaffold_host",
    description: 'Agent-First \u4E00\u952E\u81EA\u52A8\u51B3\u7B56\u5E76\u843D\u5730\u6700\u7EC8\u4EA4\u4ED8\u7269\uFF1A\u9ED8\u8BA4 platform="auto" \u81EA\u52A8\u626B\u63CF\u5BBF\u4E3B\u76EE\u5F55\uFF08Vue 3 / React 18 / \u5FAE\u4FE1\u5C0F\u7A0B\u5E8F / \u65E0\u5DE5\u7A0B\u65F6\u81EA\u52A8\u964D\u7EA7\u4E3A\u72EC\u7ACB\u96F6\u4F9D\u8D56 HTML\uFF09\uFF0C\u81EA\u52A8\u751F\u6210 form.bundle.json\u3001types.d.ts\u3001\u53EF\u76F4\u63A5\u6302\u8F7D\u9875\u9762\u6216\u72EC\u7ACB index.html \u53CA INTEGRATION.md',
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
          description: "\u76EE\u6807\u4EA4\u4ED8\u5F62\u6001\uFF1B\u9ED8\u8BA4 auto \u81EA\u52A8\u63A2\u6D4B\u9879\u76EE\u6280\u672F\u6808\uFF08\u65E0\u524D\u7AEF\u4ED3\u5E93\u65F6\u81EA\u52A8\u4EA7\u51FA\u96F6\u4F9D\u8D56 standalone index.html\uFF09"
        },
        projectDir: { type: "string", description: "\u53EF\u9009\uFF1A\u7528\u4E8E auto \u63A2\u6D4B\u7684\u5BBF\u4E3B\u5DE5\u7A0B\u6839\u76EE\u5F55\uFF08\u9ED8\u8BA4\u4ECE outDir \u5411\u4E0A\u626B\u63CF\uFF09" },
        outDir: { type: "string", description: "\u76EE\u6807\u4EA4\u4ED8\u76EE\u5F55\u8DEF\u5F84\uFF0C\u5982 ./src/forms/event-reg \u6216 ./dist-form" },
        componentName: { type: "string", description: "\u53EF\u9009\u7EC4\u4EF6\u540D\uFF08PascalCase\uFF09" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        packageScope: { type: "string", default: "@agentprismform" },
        submitUrl: { type: "string", description: "\u53EF\u9009\uFF1A\u663E\u5F0F\u914D\u7F6E\u63D0\u4EA4\u63A5\u6536\u7AEF\u70B9\uFF08http/https\uFF09\uFF0C\u7528\u4E8E\u72EC\u7ACB HTML \u6216\u5C0F\u7A0B\u5E8F\u9ED8\u8BA4\u63D0\u4EA4\u63A5\u53E3" }
      }
    }
  },
  {
    name: "form_intake_start",
    description: "\u3010Agent \u5B9E\u65F6\u4FE1\u606F\u6536\u96C6 \xB7 \u542F\u52A8\u3011\u8F7D\u5165\u4EFB\u610F FormSchema \u5E76\u521D\u59CB\u5316\u786E\u5B9A\u6027 FormCore \u91C7\u96C6\u4F1A\u8BDD\uFF0C\u8FD4\u56DE\u5F53\u524D\u53EF\u89C1\u53EF\u5199\u5B57\u6BB5\u5207\u7247\u3001\u5206\u5C94\u89C4\u5212\uFF08FillPlan\uFF09\u4E0E\u9996\u53E5\u81EA\u7136\u5F15\u5BFC\u95EE\u9898",
    inputSchema: {
      type: "object",
      required: ["schemaPath"],
      properties: {
        schemaPath: { type: "string", description: "FormSchema JSON \u6587\u4EF6\u8DEF\u5F84" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], default: "zh-CN" },
        mode: { type: "string", enum: ["smart", "preview"], default: "smart" },
        reviewCritical: { type: "boolean", default: true, description: "\u662F\u5426\u8981\u6C42\u9AD8\u5371 PII\uFF08\u624B\u673A\u53F7/\u8EAB\u4EFD\u8BC1\u7B49\uFF09\u5148\u7ECF\u7528\u6237\u786E\u8BA4" },
        protectOverwrite: { type: "boolean", default: true, description: "\u8986\u76D6\u5DF2\u6709\u975E\u7A7A\u503C\u65F6\u662F\u5426\u8981\u6C42\u786E\u8BA4" },
        sessionId: { type: "string", description: "\u53EF\u9009\u81EA\u5B9A\u4E49\u4F1A\u8BDD ID" }
      }
    }
  },
  {
    name: "form_intake_turn",
    description: "\u3010Agent \u5B9E\u65F6\u4FE1\u606F\u6536\u96C6 \xB7 \u5355\u8F6E\u586B\u69FD\u3011\u652F\u6301\u4E09\u79CD\u96F6\u6469\u64E6\u6A21\u5F0F\uFF1A\u2460 Agent \u5DF2\u4ECE\u5BF9\u8BDD\u7406\u89E3\u7528\u6237\u610F\u56FE\u65F6\u76F4\u63A5\u4F20 patch/mentions\uFF080ms \u7ECF FormCore \u6821\u9A8C+BFS \u8054\u52A8+\u98CE\u9669\u77E9\u9635\uFF09\uFF1B\u2461 \u4F20\u7528\u6237\u539F\u8BDD text \u8D70 1ms \u5FEB\u901A\u9053\u6216\u672C\u5730 Ollama SLM \u9690\u79C1\u62BD\u69FD\uFF1B\u2462 \u4F20\u540D\u7247/\u804A\u5929\u622A\u56FE imagePath \u6216 imageBase64 \u8D70\u672C\u5730\u591A\u6A21\u6001\u89C6\u89C9\u6A21\u578B\u76F4\u51FA\u62BD\u69FD\u3002\u8FD4\u56DE\u5DF2\u843D\u4F4D\u9879\u3001\u5F85\u786E\u8BA4\u9879\u3001\u62E6\u622A\u9879\u3001\u7CBE\u51C6\u7F3A\u53E3\u4E0E nextQuestionForUser",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        patch: { type: "object", description: '\u65B9\u5F0F A\uFF08\u63A8\u8350\uFF09\uFF1AAgent \u76F4\u63A5\u8F93\u51FA\u7684\u7ED3\u6784\u5316\u7A00\u758F\u8865\u4E01\uFF0C\u5982 {"full_name":"\u6797\u5C0F\u79BE","team_mode":"team","team_size":4}' },
        mentions: { type: "object", description: '\u65B9\u5F0F A \u53EF\u9009\uFF1A\u5927\u8BCD\u8868/\u5916\u90E8\u5B57\u5178\u539F\u8BDD\u6682\u5B58\uFF0C\u5982 {"edu":"\u672C\u79D1"}' },
        text: { type: "string", description: "\u65B9\u5F0F B\uFF1A\u7528\u6237\u539F\u59CB\u53E3\u8BED\u6587\u672C\uFF08\u8D70 1ms \u5FEB\u901A\u9053\u6216\u672C\u5730 SLM \u9690\u79C1\u62BD\u69FD\uFF09" },
        imagePath: { type: "string", description: "\u65B9\u5F0F C\uFF1A\u672C\u5730\u540D\u7247/\u622A\u56FE\u56FE\u7247\u8DEF\u5F84\uFF08\u8D70\u672C\u5730\u591A\u6A21\u6001\u89C6\u89C9\u6A21\u578B\u62BD\u69FD\uFF09" },
        imageBase64: { type: "string", description: "\u65B9\u5F0F C\uFF1A\u540D\u7247/\u622A\u56FE Base64 \u6216 data:image/... URL" },
        useLocalSlm: { type: "boolean", default: true },
        model: { type: "string", description: "\u53EF\u9009\u672C\u5730 Ollama \u6A21\u578B\u540D\uFF08\u9ED8\u8BA4 qwen3.5:4b-q4_K_M\uFF09" },
        visionModel: { type: "string", description: "\u53EF\u9009\u672C\u5730\u591A\u6A21\u6001\u89C6\u89C9\u6A21\u578B\u540D\uFF08\u9ED8\u8BA4\u4E0E model \u76F8\u540C\uFF09" }
      }
    }
  },
  {
    name: "form_intake_confirm",
    description: "\u3010Agent \u5B9E\u65F6\u4FE1\u606F\u6536\u96C6 \xB7 \u786E\u8BA4/\u5B57\u5178\u3011\u5728\u7528\u6237\u53E3\u5934\u6216\u70B9\u51FB\u786E\u8BA4\u540E\uFF0C\u63D0\u4EA4/\u4E22\u5F03\u5F85\u786E\u8BA4\u7684\u9AD8\u5371\u6216\u8986\u5199\u9879\uFF0C\u6216\u52A0\u8F7D\u7248\u672C\u5316\u5B57\u5178\u89E3\u6790\u539F\u8BDD",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        confirmKeys: { type: "array", items: { type: "string" }, description: "\u786E\u8BA4\u5199\u5165\u7684\u5B57\u6BB5 key \u5217\u8868\uFF08\u7701\u7565\u5219\u786E\u8BA4\u5168\u90E8\u5F85\u786E\u8BA4\u9879\uFF09" },
        rejectKeys: { type: "array", items: { type: "string" }, description: "\u4E22\u5F03\u7684\u5F85\u786E\u8BA4\u5B57\u6BB5 key \u5217\u8868" },
        dictionaryBundle: { type: "object", description: "\u53EF\u9009\uFF1A\u663E\u5F0F\u52A0\u8F7D\u7684\u7248\u672C\u5316\u5916\u90E8\u5B57\u5178\u5305" }
      }
    }
  },
  {
    name: "form_intake_status",
    description: "\u3010Agent \u5B9E\u65F6\u4FE1\u606F\u6536\u96C6 \xB7 \u8FDB\u5EA6\u67E5\u8BE2\u3011\u53EA\u8BFB\u67E5\u770B\u5F53\u524D\u91C7\u96C6\u4F1A\u8BDD\u7684\u8131\u654F\u5DF2\u6536\u6458\u8981\u3001\u5F85\u786E\u8BA4\u9879\u3001\u5269\u4F59\u5FC5\u586B\u7F3A\u53E3\u53CA\u672C\u4EBA\u4E3B\u6743\u9879\u6E05\u5355",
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
    description: "\u3010Agent \u5B9E\u65F6\u4FE1\u606F\u6536\u96C6 \xB7 \u7EC8\u5C40\u5C01\u7BB1\u3011\u6267\u884C FormCore \u5168\u91CF\u95E8\u7981\u6821\u9A8C\uFF1B\u82E5\u6709\u7F3A\u9879/\u5F85\u786E\u8BA4/\u672A\u5B8C\u6210\u7684\u534F\u8BAE\u6216\u7B7E\u540D\u5219 fail-closed \u62E6\u622A\uFF0C\u5168\u90E8\u901A\u8FC7\u540E\u8F93\u51FA\u6807\u51C6 SubmissionEnvelope",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        manualValues: { type: "object", description: "\u53EF\u9009\uFF1A\u8BB0\u5F55\u7ECF\u4EBA\u7C7B\u672C\u4EBA\u660E\u786E\u6388\u6743\u5B8C\u6210\u7684\u534F\u8BAE/\u7B7E\u540D\u503C" }
      }
    }
  }
];
async function callTool(name, args = {}) {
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
    case "form_theme_set":
      return v2.themeSet(args);
    case "form_preview_html":
      return v2.previewExportHtml({ ...args, assetsDir });
    case "form_preview_miniapp":
      return v2.previewSyncMiniapp(args);
    case "form_release_export":
      return v2.releaseExport({ ...args, assetsDir });
    case "form_preview_register":
      return v2.registerV2Preview({ ...args, dataDir });
    case "form_schema_contract":
      return v2.schemaContract(args);
    case "form_contract_verify":
      return v2.contractVerify(args);
    case "form_payload_map":
      return v2.payloadMap(args);
    case "form_hub_ingest":
      return v2.hubIngest({ ...args, dataDir });
    case "form_hub_query":
      return v2.hubQuery({ ...args, dataDir });
    case "form_hub_export_csv":
      return v2.hubExportCsv({ ...args, dataDir });
    case "form_hub_webhook":
      return await v2.hubWebhook(args);
    case "form_scaffold_host":
      return v2.scaffoldHost({ ...args, assetsDir });
    case "form_intake_start":
      return await v2.intakeStart({ ...args, dataDir });
    case "form_intake_turn":
      return await v2.intakeTurn({ ...args, dataDir });
    case "form_intake_confirm":
      return await v2.intakeConfirm({ ...args, dataDir });
    case "form_intake_status":
      return await v2.intakeStatus({ ...args, dataDir });
    case "form_intake_finalize":
      return await v2.intakeFinalize({ ...args, dataDir });
    default:
      throw Object.assign(new Error(`\u672A\u77E5 MCP \u5DE5\u5177\uFF1A${name}`), { code: "INVALID_ARGUMENT" });
  }
}
async function handleRequest(msg) {
  if (!msg || typeof msg !== "object") return null;
  const { id, method, params } = msg;
  if (method === "notifications/initialized") return null;
  try {
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO
        }
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    }
    if (method === "tools/call") {
      const result = await callTool(params?.name, params?.arguments || {});
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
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
if (require.main === module) {
  let writeResp = function(resp) {
    const json = JSON.stringify(resp);
    if (useContentLengthReply) {
      const byteLen = Buffer.byteLength(json, "utf8");
      process.stdout.write(`Content-Length: ${byteLen}\r
\r
${json}`);
    } else {
      process.stdout.write(json + "\n");
    }
  }, drain = function() {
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
  };
  writeResp2 = writeResp, drain2 = drain;
  let buf = Buffer.alloc(0);
  let useContentLengthReply = false;
  async function dispatchRaw(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const resp = await handleRequest(msg);
      if (resp) writeResp(resp);
    } catch {
    }
  }
  let processing = Promise.resolve();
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
var writeResp2;
var drain2;
module.exports = { TOOLS, handleRequest, callTool };
