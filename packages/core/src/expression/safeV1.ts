import {
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_LENGTH,
  ExpressionError,
} from './types'

type TokenType =
  | 'number'
  | 'string'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'eof'

interface Token {
  type: TokenType
  value: string
}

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
])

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
])

function isIdentStart(ch: string): boolean {
  return /[A-Za-z_$]/.test(ch)
}

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_$]/.test(ch)
}

export function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch })
      i += 1
      continue
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch })
      i += 1
      continue
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch })
      i += 1
      continue
    }

    if (ch === "'" || ch === '"') {
      const quote = ch
      i += 1
      let value = ''
      while (i < input.length && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < input.length) {
          value += input[i + 1]
          i += 2
          continue
        }
        value += input[i]
        i += 1
      }
      if (i >= input.length) {
        throw new ExpressionError('EXPR_UNTERMINATED_STRING', '字符串未正确结束')
      }
      i += 1
      tokens.push({ type: 'string', value })
      continue
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
      let value = ''
      while (i < input.length && /[0-9.]/.test(input[i])) {
        value += input[i]
        i += 1
      }
      if (!/^\d+(\.\d+)?$/.test(value)) {
        throw new ExpressionError('EXPR_INVALID_NUMBER', `非法数字: ${value}`)
      }
      tokens.push({ type: 'number', value })
      continue
    }

    const two = input.slice(i, i + 2)
    const three = input.slice(i, i + 3)
    if (['===', '!=='].includes(three)) {
      tokens.push({ type: 'op', value: three })
      i += 3
      continue
    }
    if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
      tokens.push({ type: 'op', value: two })
      i += 2
      continue
    }
    if (['+', '-', '*', '/', '%', '<', '>', '!'].includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i += 1
      continue
    }

    // Member access / brackets are forbidden in safe-v1
    if (ch === '.' || ch === '[' || ch === ']' || ch === '{' || ch === '}' || ch === ';') {
      throw new ExpressionError('EXPR_FORBIDDEN_TOKEN', `禁止的符号: ${ch}`)
    }

    if (isIdentStart(ch)) {
      let value = ''
      while (i < input.length && isIdentPart(input[i])) {
        value += input[i]
        i += 1
      }
      tokens.push({ type: 'ident', value })
      continue
    }

    throw new ExpressionError('EXPR_UNEXPECTED_CHAR', `意外字符: ${ch}`)
  }
  tokens.push({ type: 'eof', value: '' })
  return tokens
}

type AstNode =
  | { kind: 'literal'; value: any }
  | { kind: 'ident'; name: string }
  | { kind: 'unary'; op: string; arg: AstNode }
  | { kind: 'binary'; op: string; left: AstNode; right: AstNode }
  | { kind: 'call'; name: string; args: AstNode[] }

class Parser {
  private pos = 0
  constructor(
    private tokens: Token[],
    private maxDepth: number,
  ) {}

  parse(): AstNode {
    const node = this.parseOr(0)
    if (this.current().type !== 'eof') {
      throw new ExpressionError('EXPR_TRAILING', `多余内容: ${this.current().value}`)
    }
    return node
  }

  private current(): Token {
    return this.tokens[this.pos] || { type: 'eof', value: '' }
  }

  private eat(): Token {
    const t = this.current()
    this.pos += 1
    return t
  }

  private parseOr(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseAnd(depth + 1)
    while (this.current().type === 'op' && this.current().value === '||') {
      const op = this.eat().value
      const right = this.parseAnd(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseAnd(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseEquality(depth + 1)
    while (this.current().type === 'op' && this.current().value === '&&') {
      const op = this.eat().value
      const right = this.parseEquality(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseEquality(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseCompare(depth + 1)
    while (
      this.current().type === 'op' &&
      ['==', '!=', '===', '!=='].includes(this.current().value)
    ) {
      const op = this.eat().value
      const right = this.parseCompare(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseCompare(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseAdd(depth + 1)
    while (this.current().type === 'op' && ['<', '>', '<=', '>='].includes(this.current().value)) {
      const op = this.eat().value
      const right = this.parseAdd(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseAdd(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseMul(depth + 1)
    while (this.current().type === 'op' && ['+', '-'].includes(this.current().value)) {
      const op = this.eat().value
      const right = this.parseMul(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseMul(depth: number): AstNode {
    this.assertDepth(depth)
    let left = this.parseUnary(depth + 1)
    while (this.current().type === 'op' && ['*', '/', '%'].includes(this.current().value)) {
      const op = this.eat().value
      const right = this.parseUnary(depth + 1)
      left = { kind: 'binary', op, left, right }
    }
    return left
  }

  private parseUnary(depth: number): AstNode {
    this.assertDepth(depth)
    if (this.current().type === 'op' && ['!', '-', '+'].includes(this.current().value)) {
      const op = this.eat().value
      return { kind: 'unary', op, arg: this.parseUnary(depth + 1) }
    }
    return this.parsePrimary(depth + 1)
  }

  private parsePrimary(depth: number): AstNode {
    this.assertDepth(depth)
    const t = this.current()
    if (t.type === 'number') {
      this.eat()
      return { kind: 'literal', value: Number(t.value) }
    }
    if (t.type === 'string') {
      this.eat()
      return { kind: 'literal', value: t.value }
    }
    if (t.type === 'ident') {
      this.eat()
      if (t.value === 'true') return { kind: 'literal', value: true }
      if (t.value === 'false') return { kind: 'literal', value: false }
      if (t.value === 'null') return { kind: 'literal', value: null }
      if (t.value === 'undefined') return { kind: 'literal', value: undefined }
      if (BLOCKED_IDENTS.has(t.value)) {
        throw new ExpressionError('EXPR_FORBIDDEN_IDENT', `禁止标识符: ${t.value}`)
      }
      if (this.current().type === 'lparen') {
        if (!WHITELIST_FNS.has(t.value)) {
          throw new ExpressionError('EXPR_FORBIDDEN_CALL', `非白名单函数: ${t.value}`)
        }
        this.eat()
        const args: AstNode[] = []
        if (this.current().type !== 'rparen') {
          args.push(this.parseOr(depth + 1))
          while (this.current().type === 'comma') {
            this.eat()
            args.push(this.parseOr(depth + 1))
          }
        }
        if (this.current().type !== 'rparen') {
          throw new ExpressionError('EXPR_MISSING_RPAREN', '缺少 )')
        }
        this.eat()
        return { kind: 'call', name: t.value, args }
      }
      return { kind: 'ident', name: t.value }
    }
    if (t.type === 'lparen') {
      this.eat()
      const node = this.parseOr(depth + 1)
      if (this.current().type !== 'rparen') {
        throw new ExpressionError('EXPR_MISSING_RPAREN', '缺少 )')
      }
      this.eat()
      return node
    }
    throw new ExpressionError('EXPR_UNEXPECTED_TOKEN', `意外 token: ${t.value || t.type}`)
  }

  private assertDepth(depth: number): void {
    if (depth > this.maxDepth) {
      throw new ExpressionError('EXPR_TOO_DEEP', `表达式嵌套超过 ${this.maxDepth}`)
    }
  }
}

function callFn(name: string, args: any[]): any {
  switch (name) {
    case 'isEmpty': {
      const v = args[0]
      return v == null || v === '' || (Array.isArray(v) && v.length === 0)
    }
    case 'len': {
      const v = args[0]
      if (typeof v === 'string' || Array.isArray(v)) return v.length
      return 0
    }
    case 'includes': {
      const hay = args[0]
      const needle = args[1]
      if (typeof hay === 'string') return hay.includes(String(needle))
      if (Array.isArray(hay)) return hay.includes(needle)
      return false
    }
    case 'min':
      return Math.min(...args.map(Number))
    case 'max':
      return Math.max(...args.map(Number))
    case 'abs':
      return Math.abs(Number(args[0]))
    case 'str':
      return String(args[0] ?? '')
    case 'num':
      return Number(args[0])
    case 'bool':
      return args[0] === '0' ? false : !!args[0]
    default:
      throw new ExpressionError('EXPR_FORBIDDEN_CALL', `非白名单函数: ${name}`)
  }
}

function evalAst(node: AstNode, context: Record<string, any>): any {
  switch (node.kind) {
    case 'literal':
      return node.value
    case 'ident': {
      if (BLOCKED_IDENTS.has(node.name)) {
        throw new ExpressionError('EXPR_FORBIDDEN_IDENT', `禁止标识符: ${node.name}`)
      }
      if (!(node.name in context)) return undefined
      const value = context[node.name]
      // Prevent returning callable objects that could be abused later
      if (typeof value === 'function') {
        throw new ExpressionError('EXPR_FORBIDDEN_VALUE', `字段 ${node.name} 不可为函数`)
      }
      return value
    }
    case 'unary': {
      const v = evalAst(node.arg, context)
      if (node.op === '!') return !v
      if (node.op === '-') return -Number(v)
      if (node.op === '+') return +Number(v)
      throw new ExpressionError('EXPR_UNKNOWN_OP', `未知一元运算: ${node.op}`)
    }
    case 'binary': {
      if (node.op === '&&') {
        const left = evalAst(node.left, context)
        return left ? evalAst(node.right, context) : left
      }
      if (node.op === '||') {
        const left = evalAst(node.left, context)
        return left ? left : evalAst(node.right, context)
      }
      const left = evalAst(node.left, context)
      const right = evalAst(node.right, context)
      switch (node.op) {
        case '==':
        case '===':
          return left === right
        case '!=':
        case '!==':
          return left !== right
        case '<':
          return left < right
        case '>':
          return left > right
        case '<=':
          return left <= right
        case '>=':
          return left >= right
        case '+':
          return (left as any) + (right as any)
        case '-':
          return Number(left) - Number(right)
        case '*':
          return Number(left) * Number(right)
        case '/':
          return Number(left) / Number(right)
        case '%':
          return Number(left) % Number(right)
        default:
          throw new ExpressionError('EXPR_UNKNOWN_OP', `未知运算: ${node.op}`)
      }
    }
    case 'call':
      return callFn(
        node.name,
        node.args.map((a) => evalAst(a, context)),
      )
  }
}

export function parseSafeV1(expression: string, maxDepth = DEFAULT_MAX_DEPTH): AstNode {
  const tokens = tokenize(expression)
  return new Parser(tokens, maxDepth).parse()
}

export function evalSafeV1(
  expression: string,
  context: Record<string, any>,
  options?: { maxLength?: number; maxDepth?: number },
): any {
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH
  const maxDepth = options?.maxDepth ?? DEFAULT_MAX_DEPTH
  if (typeof expression !== 'string') {
    throw new ExpressionError('EXPR_NOT_STRING', '表达式必须是字符串')
  }
  if (expression.length > maxLength) {
    throw new ExpressionError('EXPR_TOO_LONG', `表达式长度超过 ${maxLength}`)
  }
  const ast = parseSafeV1(expression, maxDepth)
  return evalAst(ast, context || {})
}

export function isSafeV1Expression(
  expression: string,
  options?: { maxLength?: number; maxDepth?: number },
): boolean {
  if (typeof expression !== 'string') return false
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH
  if (expression.length > maxLength) return false
  try {
    parseSafeV1(expression, options?.maxDepth ?? DEFAULT_MAX_DEPTH)
    return true
  } catch {
    return false
  }
}
