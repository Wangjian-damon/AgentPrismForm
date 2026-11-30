"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenize = tokenize;
exports.parseSafeV1 = parseSafeV1;
exports.evalSafeV1 = evalSafeV1;
exports.isSafeV1Expression = isSafeV1Expression;
const types_1 = require("./types");
const BLOCKED_IDENTS = new Set([
    'globalThis',
    'window',
    'process',
    'Function',
    'eval',
    'this',
    'constructor',
    '__proto__',
    'prototype',
    'require',
    'module',
    'exports',
    'document',
    'self',
    'Deno',
    'Buffer',
    'setTimeout',
    'setInterval',
    'fetch',
    'XMLHttpRequest',
]);
const WHITELIST_FNS = new Set([
    'isEmpty',
    'len',
    'includes',
    'min',
    'max',
    'abs',
    'str',
    'num',
    'bool',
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
        if (ch === '(') {
            tokens.push({ type: 'lparen', value: ch });
            i += 1;
            continue;
        }
        if (ch === ')') {
            tokens.push({ type: 'rparen', value: ch });
            i += 1;
            continue;
        }
        if (ch === ',') {
            tokens.push({ type: 'comma', value: ch });
            i += 1;
            continue;
        }
        if (ch === "'" || ch === '"') {
            const quote = ch;
            i += 1;
            let value = '';
            while (i < input.length && input[i] !== quote) {
                if (input[i] === '\\' && i + 1 < input.length) {
                    value += input[i + 1];
                    i += 2;
                    continue;
                }
                value += input[i];
                i += 1;
            }
            if (i >= input.length) {
                throw new types_1.ExpressionError('EXPR_UNTERMINATED_STRING', '字符串未正确结束');
            }
            i += 1;
            tokens.push({ type: 'string', value });
            continue;
        }
        if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
            let value = '';
            while (i < input.length && /[0-9.]/.test(input[i])) {
                value += input[i];
                i += 1;
            }
            if (!/^\d+(\.\d+)?$/.test(value)) {
                throw new types_1.ExpressionError('EXPR_INVALID_NUMBER', `非法数字: ${value}`);
            }
            tokens.push({ type: 'number', value });
            continue;
        }
        const two = input.slice(i, i + 2);
        const three = input.slice(i, i + 3);
        if (['===', '!=='].includes(three)) {
            tokens.push({ type: 'op', value: three });
            i += 3;
            continue;
        }
        if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
            tokens.push({ type: 'op', value: two });
            i += 2;
            continue;
        }
        if (['+', '-', '*', '/', '%', '<', '>', '!'].includes(ch)) {
            tokens.push({ type: 'op', value: ch });
            i += 1;
            continue;
        }
        // Member access / brackets are forbidden in safe-v1
        if (ch === '.' || ch === '[' || ch === ']' || ch === '{' || ch === '}' || ch === ';') {
            throw new types_1.ExpressionError('EXPR_FORBIDDEN_TOKEN', `禁止的符号: ${ch}`);
        }
        if (isIdentStart(ch)) {
            let value = '';
            while (i < input.length && isIdentPart(input[i])) {
                value += input[i];
                i += 1;
            }
            tokens.push({ type: 'ident', value });
            continue;
        }
        throw new types_1.ExpressionError('EXPR_UNEXPECTED_CHAR', `意外字符: ${ch}`);
    }
    tokens.push({ type: 'eof', value: '' });
    return tokens;
}
class Parser {
    constructor(tokens, maxDepth) {
        this.tokens = tokens;
        this.maxDepth = maxDepth;
        this.pos = 0;
    }
    parse() {
        const node = this.parseOr(0);
        if (this.current().type !== 'eof') {
            throw new types_1.ExpressionError('EXPR_TRAILING', `多余内容: ${this.current().value}`);
        }
        return node;
    }
    current() {
        return this.tokens[this.pos] || { type: 'eof', value: '' };
    }
    eat() {
        const t = this.current();
        this.pos += 1;
        return t;
    }
    parseOr(depth) {
        this.assertDepth(depth);
        let left = this.parseAnd(depth + 1);
        while (this.current().type === 'op' && this.current().value === '||') {
            const op = this.eat().value;
            const right = this.parseAnd(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseAnd(depth) {
        this.assertDepth(depth);
        let left = this.parseEquality(depth + 1);
        while (this.current().type === 'op' && this.current().value === '&&') {
            const op = this.eat().value;
            const right = this.parseEquality(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseEquality(depth) {
        this.assertDepth(depth);
        let left = this.parseCompare(depth + 1);
        while (this.current().type === 'op' &&
            ['==', '!=', '===', '!=='].includes(this.current().value)) {
            const op = this.eat().value;
            const right = this.parseCompare(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseCompare(depth) {
        this.assertDepth(depth);
        let left = this.parseAdd(depth + 1);
        while (this.current().type === 'op' && ['<', '>', '<=', '>='].includes(this.current().value)) {
            const op = this.eat().value;
            const right = this.parseAdd(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseAdd(depth) {
        this.assertDepth(depth);
        let left = this.parseMul(depth + 1);
        while (this.current().type === 'op' && ['+', '-'].includes(this.current().value)) {
            const op = this.eat().value;
            const right = this.parseMul(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseMul(depth) {
        this.assertDepth(depth);
        let left = this.parseUnary(depth + 1);
        while (this.current().type === 'op' && ['*', '/', '%'].includes(this.current().value)) {
            const op = this.eat().value;
            const right = this.parseUnary(depth + 1);
            left = { kind: 'binary', op, left, right };
        }
        return left;
    }
    parseUnary(depth) {
        this.assertDepth(depth);
        if (this.current().type === 'op' && ['!', '-', '+'].includes(this.current().value)) {
            const op = this.eat().value;
            return { kind: 'unary', op, arg: this.parseUnary(depth + 1) };
        }
        return this.parsePrimary(depth + 1);
    }
    parsePrimary(depth) {
        this.assertDepth(depth);
        const t = this.current();
        if (t.type === 'number') {
            this.eat();
            return { kind: 'literal', value: Number(t.value) };
        }
        if (t.type === 'string') {
            this.eat();
            return { kind: 'literal', value: t.value };
        }
        if (t.type === 'ident') {
            this.eat();
            if (t.value === 'true')
                return { kind: 'literal', value: true };
            if (t.value === 'false')
                return { kind: 'literal', value: false };
            if (t.value === 'null')
                return { kind: 'literal', value: null };
            if (t.value === 'undefined')
                return { kind: 'literal', value: undefined };
            if (BLOCKED_IDENTS.has(t.value)) {
                throw new types_1.ExpressionError('EXPR_FORBIDDEN_IDENT', `禁止标识符: ${t.value}`);
            }
            if (this.current().type === 'lparen') {
                if (!WHITELIST_FNS.has(t.value)) {
                    throw new types_1.ExpressionError('EXPR_FORBIDDEN_CALL', `非白名单函数: ${t.value}`);
                }
                this.eat();
                const args = [];
                if (this.current().type !== 'rparen') {
                    args.push(this.parseOr(depth + 1));
                    while (this.current().type === 'comma') {
                        this.eat();
                        args.push(this.parseOr(depth + 1));
                    }
                }
                if (this.current().type !== 'rparen') {
                    throw new types_1.ExpressionError('EXPR_MISSING_RPAREN', '缺少 )');
                }
                this.eat();
                return { kind: 'call', name: t.value, args };
            }
            return { kind: 'ident', name: t.value };
        }
        if (t.type === 'lparen') {
            this.eat();
            const node = this.parseOr(depth + 1);
            if (this.current().type !== 'rparen') {
                throw new types_1.ExpressionError('EXPR_MISSING_RPAREN', '缺少 )');
            }
            this.eat();
            return node;
        }
        throw new types_1.ExpressionError('EXPR_UNEXPECTED_TOKEN', `意外 token: ${t.value || t.type}`);
    }
    assertDepth(depth) {
        if (depth > this.maxDepth) {
            throw new types_1.ExpressionError('EXPR_TOO_DEEP', `表达式嵌套超过 ${this.maxDepth}`);
        }
    }
}
function callFn(name, args) {
    switch (name) {
        case 'isEmpty': {
            const v = args[0];
            return v == null || v === '' || (Array.isArray(v) && v.length === 0);
        }
        case 'len': {
            const v = args[0];
            if (typeof v === 'string' || Array.isArray(v))
                return v.length;
            return 0;
        }
        case 'includes': {
            const hay = args[0];
            const needle = args[1];
            if (typeof hay === 'string')
                return hay.includes(String(needle));
            if (Array.isArray(hay))
                return hay.includes(needle);
            return false;
        }
        case 'min':
            return Math.min(...args.map(Number));
        case 'max':
            return Math.max(...args.map(Number));
        case 'abs':
            return Math.abs(Number(args[0]));
        case 'str':
            return String(args[0] ?? '');
        case 'num':
            return Number(args[0]);
        case 'bool':
            return args[0] === '0' ? false : !!args[0];
        default:
            throw new types_1.ExpressionError('EXPR_FORBIDDEN_CALL', `非白名单函数: ${name}`);
    }
}
function evalAst(node, context) {
    switch (node.kind) {
        case 'literal':
            return node.value;
        case 'ident': {
            if (BLOCKED_IDENTS.has(node.name)) {
                throw new types_1.ExpressionError('EXPR_FORBIDDEN_IDENT', `禁止标识符: ${node.name}`);
            }
            if (!(node.name in context))
                return undefined;
            const value = context[node.name];
            // Prevent returning callable objects that could be abused later
            if (typeof value === 'function') {
                throw new types_1.ExpressionError('EXPR_FORBIDDEN_VALUE', `字段 ${node.name} 不可为函数`);
            }
            return value;
        }
        case 'unary': {
            const v = evalAst(node.arg, context);
            if (node.op === '!')
                return !v;
            if (node.op === '-')
                return -Number(v);
            if (node.op === '+')
                return +Number(v);
            throw new types_1.ExpressionError('EXPR_UNKNOWN_OP', `未知一元运算: ${node.op}`);
        }
        case 'binary': {
            if (node.op === '&&') {
                const left = evalAst(node.left, context);
                return left ? evalAst(node.right, context) : left;
            }
            if (node.op === '||') {
                const left = evalAst(node.left, context);
                return left ? left : evalAst(node.right, context);
            }
            const left = evalAst(node.left, context);
            const right = evalAst(node.right, context);
            switch (node.op) {
                case '==':
                case '===':
                    return left === right;
                case '!=':
                case '!==':
                    return left !== right;
                case '<':
                    return left < right;
                case '>':
                    return left > right;
                case '<=':
                    return left <= right;
                case '>=':
                    return left >= right;
                case '+':
                    return left + right;
                case '-':
                    return Number(left) - Number(right);
                case '*':
                    return Number(left) * Number(right);
                case '/':
                    return Number(left) / Number(right);
                case '%':
                    return Number(left) % Number(right);
                default:
                    throw new types_1.ExpressionError('EXPR_UNKNOWN_OP', `未知运算: ${node.op}`);
            }
        }
        case 'call':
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
    if (typeof expression !== 'string') {
        throw new types_1.ExpressionError('EXPR_NOT_STRING', '表达式必须是字符串');
    }
    if (expression.length > maxLength) {
        throw new types_1.ExpressionError('EXPR_TOO_LONG', `表达式长度超过 ${maxLength}`);
    }
    const ast = parseSafeV1(expression, maxDepth);
    return evalAst(ast, context || {});
}
function isSafeV1Expression(expression, options) {
    if (typeof expression !== 'string')
        return false;
    const maxLength = options?.maxLength ?? types_1.DEFAULT_MAX_LENGTH;
    if (expression.length > maxLength)
        return false;
    try {
        parseSafeV1(expression, options?.maxDepth ?? types_1.DEFAULT_MAX_DEPTH);
        return true;
    }
    catch {
        return false;
    }
}
