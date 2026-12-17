type TokenType = 'number' | 'string' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof';
interface Token {
    type: TokenType;
    value: string;
}
export declare function tokenize(input: string): Token[];
type AstNode = {
    kind: 'literal';
    value: any;
} | {
    kind: 'ident';
    name: string;
} | {
    kind: 'unary';
    op: string;
    arg: AstNode;
} | {
    kind: 'binary';
    op: string;
    left: AstNode;
    right: AstNode;
} | {
    kind: 'call';
    name: string;
    args: AstNode[];
};
export declare const SAFE_V1_HELPERS: Record<string, (...args: any[]) => any>;
export declare function parseSafeV1(expression: string, maxDepth?: number): AstNode;
export declare function evalSafeV1(expression: string, context: Record<string, any>, options?: {
    maxLength?: number;
    maxDepth?: number;
}): any;
export declare function isSafeV1Expression(expression: string, options?: {
    maxLength?: number;
    maxDepth?: number;
}): boolean;
export {};
