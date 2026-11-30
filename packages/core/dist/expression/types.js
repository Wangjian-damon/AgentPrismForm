"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_MAX_DEPTH = exports.DEFAULT_MAX_LENGTH = exports.ExpressionError = void 0;
class ExpressionError extends Error {
    constructor(code, message) {
        super(message);
        this.name = 'ExpressionError';
        this.code = code;
    }
}
exports.ExpressionError = ExpressionError;
exports.DEFAULT_MAX_LENGTH = 512;
exports.DEFAULT_MAX_DEPTH = 32;
