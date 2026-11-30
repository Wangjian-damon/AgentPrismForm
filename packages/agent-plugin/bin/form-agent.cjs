#!/usr/bin/env node
"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/types.js
var require_types = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
  }
});

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/types.js
var require_types2 = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/types.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/safeV1.js
var require_safeV1 = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/safeV1.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/index.js
var require_expression = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/expression/index.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/utils.js
var require_utils = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/utils.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/validate.js
var require_validate = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/validate.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/relations.js
var require_relations = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/relations.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/FormCore.js
var require_FormCore = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/FormCore.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/questionnaire.js
var require_questionnaire = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/questionnaire.js"(exports2) {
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

// output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/index.js
var require_dist = __commonJS({
  "output/oss-release/agentprismform-2.0.0-stage/packages/core/dist/index.js"(exports2) {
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
    exports2.schemaToQuestionnaire = exports2.FormCore = exports2.resolveRelationChain = exports2.resolveRelations = exports2.validateControlValue = void 0;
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
    var adapters_1 = require_adapters();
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

// packages/form-agent/src/v2Server.cjs
var require_v2Server = __commonJS({
  "packages/form-agent/src/v2Server.cjs"(exports2, module2) {
    "use strict";
    var fs = require("node:fs");
    var path2 = require("node:path");
    var http = require("node:http");
    var crypto = require("node:crypto");
    var { ingestSubmission, querySubmissions } = require_dataHubStore();
    var { renderStandaloneHtml } = require_v2Core();
    function readJsonBody(req, maxBytes = 256 * 1024) {
      return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on("data", (chunk) => {
          total += chunk.length;
          if (total > maxBytes) {
            reject(Object.assign(new Error("\u8BF7\u6C42\u4F53\u8D85\u51FA 256KB \u4E0A\u9650"), { status: 413 }));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on("end", () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
          } catch {
            reject(Object.assign(new Error("\u8BF7\u6C42\u4F53\u4E0D\u662F\u5408\u6CD5 JSON"), { status: 400 }));
          }
        });
        req.on("error", (err) => reject(Object.assign(err, { status: 400 })));
      });
    }
    var MIME = {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".svg": "image/svg+xml",
      ".png": "image/png",
      ".woff2": "font/woff2"
    };
    async function startV2Server({ dataDir, port = 0, assetsDir = path2.resolve(__dirname, "../preview"), signals = true }) {
      if (!fs.existsSync(path2.join(assetsDir, "modern-preview.html"))) {
        throw Object.assign(new Error("\u7F3A\u5C11\u9884\u89C8\u6784\u5EFA\u4EA7\u7269 modern-preview.html"), { code: "PREVIEW_NOT_BUILT" });
      }
      const root = fs.realpathSync(assetsDir);
      const v2Dir = path2.join(dataDir, "v2-previews");
      const sseClients = /* @__PURE__ */ new Set();
      function readV2PreviewSnapshot(id) {
        const recFile = path2.join(v2Dir, `${id}.json`);
        if (!fs.existsSync(recFile)) return null;
        const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
        const schemaText = rec.schemaPath && fs.existsSync(rec.schemaPath) ? fs.readFileSync(rec.schemaPath, "utf8") : JSON.stringify(rec.schema || null);
        const themeText = rec.themePath && fs.existsSync(rec.themePath) ? fs.readFileSync(rec.themePath, "utf8") : JSON.stringify(rec.themeConfig || null);
        const schemaHash = crypto.createHash("sha1").update(schemaText).digest("hex").slice(0, 12);
        const themeHash = crypto.createHash("sha1").update(themeText).digest("hex").slice(0, 12);
        return {
          id: rec.id,
          schema: JSON.parse(schemaText),
          themeConfig: JSON.parse(themeText),
          schemaHash,
          themeHash,
          revision: `${schemaHash}:${themeHash}`
        };
      }
      const server = http.createServer((req, res) => {
        const send = (status, body = "") => {
          res.writeHead(status, {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
          });
          res.end(body);
        };
        if (req.headers.host !== `127.0.0.1:${server.address().port}` && req.headers.host !== `localhost:${server.address().port}`) {
          return send(403);
        }
        if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}` || req.headers["sec-fetch-site"] === "cross-site") {
          return send(403);
        }
        if (req.url === "/__form_agent/health" && req.method === "GET") {
          res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
          return res.end(
            JSON.stringify({
              name: "form-schema-agent",
              protocolVersion: "1.0",
              v2ModernPreview: true,
              v2LiveReloadSse: true,
              dataId: crypto.createHash("sha256").update(dataDir).digest("hex")
            })
          );
        }
        const sseMatch = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/preview\/([a-f0-9]{8,32})\/events$/);
        if (sseMatch && req.method === "GET") {
          const id = sseMatch[1];
          let initial;
          try {
            initial = readV2PreviewSnapshot(id);
          } catch {
            return send(500);
          }
          if (!initial) return send(404);
          req.setTimeout(0);
          res.setTimeout(0);
          res.writeHead(200, {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Content-Type-Options": "nosniff"
          });
          res.write(
            `event: connected
data: ${JSON.stringify({ id, revision: initial.revision, schemaHash: initial.schemaHash, themeHash: initial.themeHash })}

`
          );
          let lastRevision = initial.revision;
          let lastSchemaHash = initial.schemaHash;
          let lastThemeHash = initial.themeHash;
          let ticks = 0;
          const timer = setInterval(() => {
            ticks += 1;
            try {
              const snap = readV2PreviewSnapshot(id);
              if (snap && snap.revision !== lastRevision) {
                const schemaChanged = snap.schemaHash !== lastSchemaHash;
                const themeChanged = snap.themeHash !== lastThemeHash;
                lastRevision = snap.revision;
                lastSchemaHash = snap.schemaHash;
                lastThemeHash = snap.themeHash;
                res.write(
                  `event: update
data: ${JSON.stringify({
                    id,
                    revision: snap.revision,
                    schemaChanged,
                    themeChanged,
                    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
                  })}

`
                );
                return;
              }
            } catch {
            }
            if (ticks % 40 === 0) res.write(": keepalive\n\n");
          }, 350);
          const cleanup = () => {
            clearInterval(timer);
            sseClients.delete(cleanup);
            try {
              res.end();
            } catch {
            }
          };
          sseClients.add(cleanup);
          req.once("close", cleanup);
          return;
        }
        const v2ThemeMatch = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/preview\/([a-f0-9]{8,32})\/theme$/);
        if (v2ThemeMatch && req.method === "POST") {
          const recFile = path2.join(v2Dir, `${v2ThemeMatch[1]}.json`);
          if (!fs.existsSync(recFile)) return send(404);
          readJsonBody(req).then((body) => {
            const rec = JSON.parse(fs.readFileSync(recFile, "utf8"));
            const themeConfig = body && typeof body.themeConfig === "object" && body.themeConfig ? body.themeConfig : body;
            if (!themeConfig || typeof themeConfig !== "object") return send(400, "invalid themeConfig");
            const savedTheme = {
              version: "1.0.0",
              skin: themeConfig.skin || "fin-minimal",
              override: themeConfig.override && typeof themeConfig.override === "object" ? themeConfig.override : {},
              formMode: themeConfig.formMode || "flat",
              showProgressBar: themeConfig.showProgressBar !== false,
              readOnly: Boolean(themeConfig.readOnly),
              ...themeConfig.keyboardPolicy ? { keyboardPolicy: themeConfig.keyboardPolicy } : {},
              ...themeConfig.viewportMode ? { viewportMode: themeConfig.viewportMode } : {},
              ...themeConfig.submitText ? { submitText: String(themeConfig.submitText).slice(0, 40) } : {},
              ...themeConfig.mode ? { mode: themeConfig.mode } : {}
            };
            rec.themeConfig = savedTheme;
            rec.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
            fs.writeFileSync(recFile, JSON.stringify(rec, null, 2) + "\n", "utf8");
            let savedThemePath = null;
            if (rec.themePath) {
              fs.mkdirSync(path2.dirname(rec.themePath), { recursive: true });
              fs.writeFileSync(rec.themePath, JSON.stringify(savedTheme, null, 2) + "\n", "utf8");
              savedThemePath = rec.themePath;
            }
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
            res.end(JSON.stringify({ ok: true, themePath: savedThemePath, themeConfig: savedTheme }));
          }).catch((err) => send(err?.status || 500, err?.message || "theme save failed"));
          return;
        }
        const v2FinalHtmlMatch = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/preview\/([a-f0-9]{8,32})\/final-html$/);
        if (v2FinalHtmlMatch && req.method === "GET") {
          try {
            const snap = readV2PreviewSnapshot(v2FinalHtmlMatch[1]);
            if (!snap) return send(404);
            const { html } = renderStandaloneHtml({
              schema: snap.schema,
              themeConfig: snap.themeConfig,
              mode: "final",
              assetsDir: root
            });
            const safeName = String(snap.schema?.storageKey || snap.id || "form").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 60);
            res.writeHead(200, {
              "Content-Type": "text/html; charset=utf-8",
              "Content-Disposition": `attachment; filename="${safeName}-final.html"`,
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff"
            });
            return res.end(html);
          } catch (err) {
            return send(500, err?.message || "final html export failed");
          }
        }
        const v2SubmitMatch = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/preview\/([a-f0-9]{8,32})\/submit$/);
        if (v2SubmitMatch && req.method === "POST") {
          const snap = readV2PreviewSnapshot(v2SubmitMatch[1]);
          if (!snap) return send(404);
          readJsonBody(req).then((body) => {
            const rawData = body && typeof body.rawData === "object" && body.rawData ? body.rawData : body;
            const ingested = ingestSubmission({
              schema: snap.schema,
              rawData,
              dataDir,
              formKey: body?.formKey || snap.schema?.storageKey || snap.id,
              channel: body?.channel || "web-preview",
              maskPii: body?.maskPii !== false,
              submissionId: body?.submissionId
            });
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
            res.end(
              JSON.stringify({
                ok: true,
                status: ingested.status,
                formKey: ingested.formKey,
                submissionId: ingested.submissionId,
                totalInInbox: ingested.totalInInbox,
                readableData: ingested.envelope.readableData
              })
            );
          }).catch((err) => send(err?.status || 500, err?.message || "submit failed"));
          return;
        }
        const v2SubListMatch = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/submissions\/([a-zA-Z0-9_-]{1,80})$/);
        if (v2SubListMatch && req.method === "GET") {
          try {
            const result = querySubmissions({ dataDir, formKey: v2SubListMatch[1], limit: 50 });
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
            return res.end(JSON.stringify(result));
          } catch {
            return send(500);
          }
        }
        const v2Match = (req.url || "").split("?")[0].match(/^\/__form_agent\/v2\/preview\/([a-f0-9]{8,32})$/);
        if (v2Match && req.method === "GET") {
          try {
            const snap = readV2PreviewSnapshot(v2Match[1]);
            if (!snap) return send(404);
            res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
            return res.end(
              JSON.stringify({
                id: snap.id,
                revision: snap.revision,
                schema: snap.schema,
                themeConfig: snap.themeConfig
              })
            );
          } catch {
            return send(500);
          }
        }
        if (!["GET", "HEAD"].includes(req.method)) return send(405);
        let route;
        try {
          route = decodeURIComponent((req.url || "").split("?")[0]);
        } catch {
          return send(400);
        }
        if (route === "/") route = "/modern-preview.html";
        const allowedStatic = route === "/modern-preview.html" || route === "/modern-preview.iife.js" || route === "/modern-preview.css";
        if (!allowedStatic) return send(404);
        const target = path2.resolve(root, "." + route);
        try {
          const file = fs.realpathSync(target);
          if (!file.startsWith(root + path2.sep) || !fs.statSync(file).isFile() || !MIME[path2.extname(file)]) {
            return send(404);
          }
          res.writeHead(200, {
            "Content-Type": MIME[path2.extname(file)],
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
          });
          if (req.method === "HEAD") return res.end();
          fs.createReadStream(file).pipe(res);
        } catch {
          send(404);
        }
      });
      server.requestTimeout = 0;
      server.headersTimeout = 1e4;
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      server.removeAllListeners("error");
      const stop = () => {
        for (const cleanup of Array.from(sseClients)) cleanup();
        server.close();
        server.closeAllConnections();
      };
      if (signals) {
        process.once("SIGINT", stop);
        process.once("SIGTERM", stop);
        server.once("close", () => {
          process.removeListener("SIGINT", stop);
          process.removeListener("SIGTERM", stop);
        });
      }
      return { status: "listening", origin: `http://127.0.0.1:${server.address().port}`, processId: process.pid };
    }
    module2.exports = { startV2Server };
  }
});

// output/oss-release/agentprismform-2.0.0-stage/packages/agent-plugin/.oss-cli-entry.cjs
var path = require("node:path");
var os = require("node:os");
var { spawnSync } = require("node:child_process");
if (process.argv[2] === "install") {
  const r = spawnSync(process.execPath, [path.join(__dirname, "install-host.cjs"), ...process.argv.slice(3)], { stdio: "inherit" });
  process.exit(r.status === null ? 1 : r.status);
}
var v2 = require_v2Core();
var { startV2Server: startServer } = require_v2Server();
var protocolVersion = "1.0";
var commands = {
  describe: [],
  snippets: [],
  "schema-init": ["--out"],
  "schema-set": ["--schema", "--input"],
  "schema-patch": ["--schema", "--input"],
  "schema-validate": ["--schema"],
  "schema-diff": ["--before", "--after"],
  "schema-selftest": ["--schema", "--input"],
  "theme-set": ["--out"],
  "preview-register": ["--schema"],
  "preview-html": ["--schema", "--out"],
  "preview-miniapp": ["--schema", "--miniapp-project"],
  "schema-export": ["--schema", "--out"],
  "release-export": ["--schema", "--out-dir"],
  "scaffold-host": ["--schema", "--out-dir"],
  "schema-contract": ["--schema"],
  "contract-verify": ["--schema", "--target"],
  "payload-map": ["--schema", "--data"],
  "hub-ingest": ["--schema", "--data"],
  "hub-query": [],
  "hub-export-csv": ["--form-key", "--out"],
  "hub-webhook": ["--schema", "--data", "--url"],
  "intake-start": ["--schema"],
  "intake-turn": ["--session"],
  "intake-confirm": ["--session"],
  "intake-status": ["--session"],
  "intake-finalize": ["--session"],
  serve: []
};
function parse(argv) {
  const [command, ...rest] = argv;
  if (!Object.hasOwn(commands, command)) throw Object.assign(new Error("Unknown command: " + command), { code: "INVALID_ARGUMENT" });
  const flags = {};
  for (let i = 0; i < rest.length; i += 2) {
    flags[rest[i]] = rest[i + 1];
  }
  for (const req of commands[command]) {
    if (!flags[req]) throw Object.assign(new Error("Missing flag: " + req), { code: "INVALID_ARGUMENT" });
  }
  return { command, flags };
}
async function run() {
  const { command, flags } = parse(process.argv.slice(2));
  const dataDir = path.resolve(flags["--data-dir"] || process.env.FORM_SCHEMA_AGENT_DATA_DIR || path.join(os.homedir(), ".form-schema-agent"));
  const assetsDir = path.resolve(flags["--assets-dir"] || path.join(__dirname, "../preview"));
  let result;
  if (command === "describe") {
    result = { name: "@agentprismform/agent-plugin", version: "2.0.0", protocolVersion, v2Supported: true, v2Loop: Object.keys(commands) };
  } else if (command === "snippets") {
    result = v2.listSnippetsAndPresets();
  } else if (command === "schema-init") {
    result = v2.schemaInit({ out: flags["--out"], title: flags["--title"], description: flags["--description"], snippets: flags["--snippets"] });
  } else if (command === "schema-set") {
    result = v2.schemaSet({ schemaPath: flags["--schema"], inputPath: flags["--input"], enrich: flags["--enrich"] !== "false" });
  } else if (command === "schema-patch") {
    result = v2.schemaPatch({ schemaPath: flags["--schema"], inputPath: flags["--input"], enrich: flags["--enrich"] !== "false" });
  } else if (command === "schema-validate") {
    result = v2.schemaValidate({ schemaPath: flags["--schema"], publishedKeys: flags["--published-keys"] });
  } else if (command === "schema-diff") {
    result = v2.schemaDiff({ beforePath: flags["--before"], afterPath: flags["--after"] });
  } else if (command === "schema-selftest") {
    result = await v2.schemaSelftest({ schemaPath: flags["--schema"], inputPath: flags["--input"] });
  } else if (command === "theme-set") {
    result = v2.themeSet({
      out: flags["--out"],
      skin: flags["--skin"],
      brandColor: flags["--brand-color"],
      cardRadius: flags["--card-radius"],
      density: flags["--density"],
      formMode: flags["--form-mode"],
      showProgressBar: flags["--progress"] === void 0 ? true : flags["--progress"] !== "false",
      readOnly: flags["--readonly"] === "true",
      keyboardPolicy: flags["--keyboard-policy"],
      viewportMode: flags["--viewport"],
      submitText: flags["--submit-text"],
      mode: flags["--mode"],
      locale: flags["--locale"]
    });
  } else if (command === "preview-register") {
    result = v2.registerV2Preview({ schemaPath: flags["--schema"], themePath: flags["--theme"], dataDir });
  } else if (command === "preview-html") {
    result = v2.previewExportHtml({ schemaPath: flags["--schema"], themePath: flags["--theme"], out: flags["--out"], mode: flags["--mode"], locale: flags["--locale"], submitUrl: flags["--submit-url"], assetsDir });
  } else if (command === "preview-miniapp") {
    result = v2.previewSyncMiniapp({ schemaPath: flags["--schema"], themePath: flags["--theme"], miniappProject: flags["--miniapp-project"] });
  } else if (command === "schema-export") {
    result = v2.schemaExport({ schemaPath: flags["--schema"], out: flags["--out"], themePath: flags["--theme"], themeOut: flags["--theme-out"] });
  } else if (command === "release-export") {
    result = v2.releaseExport({
      schemaPath: flags["--schema"],
      themePath: flags["--theme"],
      mappingPath: flags["--mapping"],
      outDir: flags["--out-dir"],
      keyStyle: flags["--key-style"] || "snake_case",
      includeHtml: flags["--include-html"] === void 0 ? true : flags["--include-html"] !== "false",
      submitUrl: flags["--submit-url"],
      assetsDir
    });
  } else if (command === "scaffold-host") {
    result = v2.scaffoldHost({
      schemaPath: flags["--schema"],
      themePath: flags["--theme"],
      platform: flags["--platform"] || "auto",
      outDir: flags["--out-dir"],
      projectDir: flags["--project-dir"],
      componentName: flags["--component-name"],
      keyStyle: flags["--key-style"] || "snake_case",
      packageScope: flags["--scope"] || "@agentprismform",
      submitUrl: flags["--submit-url"],
      assetsDir
    });
  } else if (command === "schema-contract") {
    result = v2.schemaContract({ schemaPath: flags["--schema"], keyStyle: flags["--key-style"], out: flags["--out"] });
  } else if (command === "contract-verify") {
    result = v2.contractVerify({ schemaPath: flags["--schema"], targetPath: flags["--target"] });
  } else if (command === "payload-map") {
    result = v2.payloadMap({
      schemaPath: flags["--schema"],
      dataPath: flags["--data"],
      mappingPath: flags["--mapping"],
      channel: flags["--channel"] || "web",
      maskPii: flags["--mask-pii"] === void 0 ? true : flags["--mask-pii"] !== "false"
    });
  } else if (command === "hub-ingest") {
    result = v2.hubIngest({
      schemaPath: flags["--schema"],
      dataPath: flags["--data"],
      mappingPath: flags["--mapping"],
      dataDir,
      formKey: flags["--form-key"],
      channel: flags["--channel"] || "web",
      maskPii: flags["--mask-pii"] === void 0 ? true : flags["--mask-pii"] !== "false",
      submissionId: flags["--submission-id"]
    });
  } else if (command === "hub-query") {
    result = v2.hubQuery({
      dataDir,
      formKey: flags["--form-key"],
      schemaPath: flags["--schema"],
      channel: flags["--channel"],
      since: flags["--since"],
      until: flags["--until"],
      where: flags["--where"],
      limit: flags["--limit"] ? Number(flags["--limit"]) : 50
    });
  } else if (command === "hub-export-csv") {
    result = v2.hubExportCsv({
      dataDir,
      formKey: flags["--form-key"],
      schemaPath: flags["--schema"],
      out: flags["--out"],
      headerMode: flags["--header-mode"] || "zh_key",
      maskPii: flags["--mask-pii"] === void 0 ? true : flags["--mask-pii"] !== "false",
      channel: flags["--channel"],
      since: flags["--since"],
      until: flags["--until"],
      where: flags["--where"]
    });
  } else if (command === "hub-webhook") {
    result = await v2.hubWebhook({
      schemaPath: flags["--schema"],
      dataPath: flags["--data"],
      mappingPath: flags["--mapping"],
      url: flags["--url"],
      secret: flags["--secret"],
      payloadMode: flags["--payload-mode"] || "envelope",
      channel: flags["--channel"] || "web",
      maskPii: flags["--mask-pii"] === void 0 ? true : flags["--mask-pii"] !== "false",
      submissionId: flags["--submission-id"],
      dryRun: flags["--dry-run"] === void 0 ? true : flags["--dry-run"] !== "false",
      retries: flags["--retries"] !== void 0 ? Number(flags["--retries"]) : 2
    });
  } else if (command === "intake-start") {
    result = await v2.intakeStart({
      schemaPath: flags["--schema"],
      locale: flags["--locale"],
      mode: flags["--mode"],
      reviewCritical: flags["--review-critical"] === void 0 ? true : flags["--review-critical"] !== "false",
      protectOverwrite: flags["--protect-overwrite"] === void 0 ? true : flags["--protect-overwrite"] !== "false",
      sessionId: flags["--session-id"],
      dataDir
    });
  } else if (command === "intake-turn") {
    result = await v2.intakeTurn({
      sessionId: flags["--session"],
      text: flags["--text"],
      patch: flags["--patch"] ? JSON.parse(flags["--patch"]) : void 0,
      mentions: flags["--mentions"] ? JSON.parse(flags["--mentions"]) : void 0,
      imagePath: flags["--image"],
      useLocalSlm: flags["--use-local-slm"] === void 0 ? true : flags["--use-local-slm"] !== "false",
      model: flags["--model"],
      visionModel: flags["--vision-model"],
      ollamaUrl: flags["--ollama-url"],
      dataDir
    });
  } else if (command === "intake-confirm") {
    const fs = require("node:fs");
    result = await v2.intakeConfirm({
      sessionId: flags["--session"],
      confirmKeys: flags["--keys"] ? String(flags["--keys"]).split(",").map((s) => s.trim()).filter(Boolean) : void 0,
      rejectKeys: flags["--reject-keys"] ? String(flags["--reject-keys"]).split(",").map((s) => s.trim()).filter(Boolean) : void 0,
      dictionaryBundle: flags["--dictionary"] ? JSON.parse(fs.readFileSync(path.resolve(flags["--dictionary"]), "utf8")) : void 0,
      dataDir
    });
  } else if (command === "intake-status") {
    result = await v2.intakeStatus({
      sessionId: flags["--session"],
      maskPii: flags["--mask-pii"] === void 0 ? true : flags["--mask-pii"] !== "false",
      dataDir
    });
  } else if (command === "intake-finalize") {
    result = await v2.intakeFinalize({
      sessionId: flags["--session"],
      manualValues: flags["--manual"] ? JSON.parse(flags["--manual"]) : void 0,
      dataDir
    });
  } else if (command === "serve") {
    result = await startServer({ dataDir, port: Number(flags["--port"] || 0), assetsDir });
  }
  process.stdout.write(JSON.stringify({ protocolVersion, ok: true, result }) + "\n");
}
run().catch((err) => {
  process.stdout.write(JSON.stringify({ protocolVersion, ok: false, error: { code: err.code || "TOOL_ERROR", message: err.message, failures: err.failures, diagnostics: err.diagnostics } }) + "\n");
  process.exitCode = 1;
});
