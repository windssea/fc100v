import Decimal from 'decimal.js';

// Configure Decimal precision (FC-100V internally calculates up to 15 digits)
Decimal.set({ precision: 15, rounding: Decimal.ROUND_HALF_UP });

export class ExpressionParser {
    private tokens: string[] = [];
    private pos: number = 0;

    /**
     * Evaluates a mathematical string expression using precise decimal math.
     * @param expr The equation string (e.g. "1+2*sin(30)")
     * @returns The calculated result as a string
     */
    public evaluate(expr: string): string {
        if (!expr.trim()) return "0";
        
        try {
            this.tokens = this.tokenize(expr);
            this.pos = 0;
            
            // Allow empty expression evaluation (e.g. user hits EXE on blank screen)
            if (this.tokens.length === 0) return "0";

            const result = this.parseExpression();
            
            if (this.pos < this.tokens.length) {
                throw new Error("Syntax Error");
            }
            
            return result.toString();
        } catch (e: any) {
            // Re-throw any math or syntax errors to be caught by ModeComp
            if (e.message && e.message.includes("Math.Error")) throw e;
            throw new Error("Syntax Error");
        }
    }

    private tokenize(expr: string): string[] {
        let normalized = expr
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/e\^/g, 'exp_')
            .replace(/10\^/g, 'ten_');
            
        // Phase 4: Implicit Multiplication
        // 1. Number/Decimal followed by Letter or '('
        normalized = normalized.replace(/(\d|\.)(?=[A-Za-z(])/g, '$1*');
        // 2. Right Paren followed by Number, Letter, or '('
        normalized = normalized.replace(/\)(?=[A-Za-z\d.(])/g, ')*');
        
        const regex = /\s*([A-Za-z_]+|\d*\.\d+|\d+|[/*+\-^()])\s*/g;
        const tokens: string[] = [];
        let match;
        
        while ((match = regex.exec(normalized)) !== null) {
            if (match[1]) tokens.push(match[1]);
        }
        
        return tokens;
    }

    private peek(): string | null {
        return this.pos < this.tokens.length ? this.tokens[this.pos] : null;
    }

    private consume(expected?: string): string {
        const token = this.peek();
        if (expected && token !== expected) {
            throw new Error(`Expected ${expected} but found ${token}`);
        }
        this.pos++;
        return token!;
    }

    // --- Recursive Descent Rules ---

    // Expression -> Term ( ('+' | '-') Term )*
    private parseExpression(): Decimal {
        let value = this.parseTerm();

        while (this.peek() === '+' || this.peek() === '-') {
            const op = this.consume();
            const nextTerm = this.parseTerm();
            if (op === '+') {
                value = value.plus(nextTerm);
            } else {
                value = value.minus(nextTerm);
            }
        }
        return value;
    }

    // Term -> Factor ( ('*' | '/') Factor )*
    private parseTerm(): Decimal {
        let value = this.parsePower();

        while (this.peek() === '*' || this.peek() === '/') {
            const op = this.consume();
            const nextFactor = this.parsePower();
            if (op === '*') {
                value = value.times(nextFactor);
            } else {
                if (nextFactor.isZero()) {
                    throw new Error("Math.Error: Divide by Zero");
                }
                value = value.dividedBy(nextFactor);
            }
        }
        return value;
    }

    // Power -> Factor ( ('^') Factor )*
    private parsePower(): Decimal {
        let value = this.parseFactor();

        while (this.peek() === '^') {
            this.consume('^');
            const exponent = this.parseFactor();
            value = value.pow(exponent);
        }
        return value;
    }

    // Factor -> Number | '(' Expression ')' | '-' Factor | Func Factor
    private parseFactor(): Decimal {
        const token = this.peek();
        
        if (token === null) {
            throw new Error("Syntax Error: Unexpected end of expression");
        }

        // Unary minus
        if (token === '-') {
            this.consume('-');
            return this.parseFactor().negated();
        }

        // Parentheses
        if (token === '(') {
            this.consume('(');
            const value = this.parseExpression();
            if (this.peek() === ')') {
                this.consume(')');
            } else {
                // FC-100V implicitly closes parentheses at the end of the line if missing
                // So we do not strictly error out if we reach EOF.
            }
            return value;
        }

        // Functions
        if (token && /^[A-Za-z_]+$/.test(token)) {
            const funcName = this.consume();
            
            // Allow implied parenthesis for functions e.g. "sin 30"
            // Usually calculators require "sin(30)", but FC-100V prints "sin(" when button pressed
            // We'll evaluate the next factor
            
            // Peek to see if there is an explicit parenthesis to consume, else just parse Factor
            // Wait, ModeComp currently appends "sin(". The parenthesis will be parsed recursively.
            // If the user did "sin5", we just parse 5 as the factor.
            let arg: Decimal;
            if (this.peek() === '(') {
                this.consume('(');
                arg = this.parseExpression();
                if (this.peek() === ')') this.consume(')');
            } else {
                arg = this.parseFactor();
            }

            return this.executeFunction(funcName, arg);
        }

        // Finally, it must be a Number
        if (/^\d*\.\d+|\d+$/.test(token)) {
            this.consume();
            return new Decimal(token);
        }

        throw new Error(`Syntax Error: Unexpected token '${token}'`);
    }

    private executeFunction(func: string, arg: Decimal): Decimal {
        switch (func) {
            case 'sin':
                // FC-100V assumes degrees by default
                return new Decimal(Math.sin(arg.toNumber() * (Math.PI / 180)));
            case 'cos':
                return new Decimal(Math.cos(arg.toNumber() * (Math.PI / 180)));
            case 'tan':
                // Protect against undefined tangent (e.g. tan 90)
                if (arg.mod(180).abs().eq(90)) {
                    throw new Error("Math.Error");
                }
                return new Decimal(Math.tan(arg.toNumber() * (Math.PI / 180)));
            case 'exp_': // e^
                return Decimal.exp(arg);
            case 'ten_': // 10^
                return new Decimal(10).pow(arg);
            default:
                throw new Error(`Syntax Error: Unknown function '${func}'`);
        }
    }
}
