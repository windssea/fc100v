import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import { ExpressionParser } from '../math/ExpressionParser';
import Decimal from 'decimal.js';

export class ModeComp extends BaseMode {
    private inputBuffer: string = '';
    private cursor: number = 0;
    private result: string | null = null;
    private hasError = false;
    private parser = new ExpressionParser();
    
    private actionState: 'NORMAL' | 'AWAIT_RCL' | 'AWAIT_STO' = 'NORMAL';

    // Phase 4 Additions
    private history: string[] = [];
    private historyIndex: number = -1;
    private isOverwrite: boolean = false;

    onActivate(): void {
        this.inputBuffer = '';
        this.cursor = 0;
        this.result = null;
        this.hasError = false;
        this.actionState = 'NORMAL';
        this.historyIndex = -1;
        this.isOverwrite = false;
        this.updateDisplay();
    }

    handleKey(key: KeyCode, modifier: ModifierState): void {
        if (this.hasError) {
            if (key === KeyCode.AC) {
                this.hasError = false;
                this.inputBuffer = '';
                this.cursor = 0;
                this.result = null;
                this.actionState = 'NORMAL';
                this.display.clearError();
                this.updateDisplay();
                this.emitChange();
                return;
            }
            return;
        }

        if (this.actionState === 'AWAIT_RCL' || this.actionState === 'AWAIT_STO') {
            const varName = this.mapVarKey(key);
            if (varName) {
                if (this.actionState === 'AWAIT_RCL') {
                    const val = this.memory.getVar(varName);
                    this.insert(val.toString());
                } else if (this.actionState === 'AWAIT_STO') {
                    if (this.result === null && this.inputBuffer) {
                        this.evaluate();
                    }
                    const valToStore = this.result ? new Decimal(this.result) : new Decimal(0);
                    this.memory.setVar(varName, valToStore);
                    this.inputBuffer = `${varName}=`;
                    this.result = valToStore.toString();
                }
            }
            this.actionState = 'NORMAL';
            this.updateDisplay();
            this.emitChange();
            return;
        }

        // Handle Shift Modifiers
        if (modifier === ModifierState.SHIFT) {
            switch (key) {
                case KeyCode.NUM_1: this.insert('sin('); break;
                case KeyCode.NUM_2: this.insert('cos('); break;
                case KeyCode.NUM_3: this.insert('tan('); break;
                case KeyCode.NEGATIVE: this.insert('(-)'); break;
                case KeyCode.DEL: 
                    this.isOverwrite = !this.isOverwrite; 
                    break;
                case KeyCode.RCL: 
                    this.actionState = 'AWAIT_STO'; 
                    this.display.setLine(0, "STO");
                    this.emitChange();
                    return;
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        // Navigation (Left, Right, Up, Down for REPLAY)
        if (key === KeyCode.LEFT) {
            if (this.cursor > 0) this.cursor--;
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.RIGHT) {
            if (this.cursor < this.inputBuffer.length) this.cursor++;
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.UP) {
            if (this.history.length > 0) {
                if (this.historyIndex === -1) {
                    this.historyIndex = this.history.length - 1; // latest
                } else {
                    this.historyIndex--;
                    if (this.historyIndex < 0) this.historyIndex = this.history.length - 1;
                }
                this.inputBuffer = this.history[this.historyIndex];
                this.cursor = this.inputBuffer.length;
                this.result = null;
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.DOWN) {
            if (this.history.length > 0) {
                if (this.historyIndex === -1) {
                    this.historyIndex = 0; // oldest
                } else {
                    this.historyIndex++;
                    if (this.historyIndex >= this.history.length) this.historyIndex = 0;
                }
                this.inputBuffer = this.history[this.historyIndex];
                this.cursor = this.inputBuffer.length;
                this.result = null;
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        // Deletion
        if (key === KeyCode.DEL) {
            if (this.cursor > 0) {
                this.inputBuffer = this.inputBuffer.slice(0, this.cursor - 1) + this.inputBuffer.slice(this.cursor);
                this.cursor--;
                this.result = null; 
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.AC) {
            this.inputBuffer = ''; 
            this.cursor = 0;
            this.result = null;
            this.historyIndex = -1; // reset history pointer
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.EXE) {
            this.evaluate();
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.RCL) {
            this.actionState = 'AWAIT_RCL';
            this.display.setLine(0, "RCL");
            this.emitChange();
            return;
        }

        switch (key) {
            case KeyCode.NUM_0: this.insert('0'); break;
            case KeyCode.NUM_1: this.insert('1'); break;
            case KeyCode.NUM_2: this.insert('2'); break;
            case KeyCode.NUM_3: this.insert('3'); break;
            case KeyCode.NUM_4: this.insert('4'); break;
            case KeyCode.NUM_5: this.insert('5'); break;
            case KeyCode.NUM_6: this.insert('6'); break;
            case KeyCode.NUM_7: this.insert('7'); break;
            case KeyCode.NUM_8: this.insert('8'); break;
            case KeyCode.NUM_9: this.insert('9'); break;
            case KeyCode.PLUS: this.insert('+'); break;
            case KeyCode.MINUS: this.insert('-'); break;
            case KeyCode.MULT: this.insert('*'); break;
            case KeyCode.DIV: this.insert('/'); break;
            case KeyCode.DOT: this.insert('.'); break;
            case KeyCode.LPAREN: this.insert('('); break;
            case KeyCode.RPAREN: this.insert(')'); break;
            case KeyCode.EXP_10X: this.insert('×10^'); break;
            case KeyCode.E_X: this.insert('e^'); break;
            case KeyCode.TEN_X: this.insert('10^'); break;
            case KeyCode.CARET: this.insert('^'); break;
            case KeyCode.NEGATIVE: this.insert('-'); break;
            case KeyCode.ANS: this.insert('Ans'); break;
            case KeyCode.M_PLUS: 
                if (this.result === null) this.evaluate();
                if (!this.hasError) {
                    this.memory.addM(new Decimal(this.result || 0));
                    this.inputBuffer = `M+`;
                }
                break;
        }

        this.updateDisplay();
        this.emitChange();
    }

    private mapVarKey(key: KeyCode): 'A'|'B'|'C'|'D'|'X'|'Y'|'M' | null {
        switch(key) {
            case KeyCode.CNVR: return 'A';
            case KeyCode.COST: return 'B';
            case KeyCode.DAYS: return 'C';
            case KeyCode.E_X: return 'D';
            case KeyCode.TEN_X: return 'X';
            case KeyCode.CARET: return 'Y';
            case KeyCode.M_PLUS: return 'M';
            default: return null;
        }
    }

    private insert(char: string) {
        if (this.result !== null) {
            this.inputBuffer = '';
            this.cursor = 0;
            this.result = null;
            this.historyIndex = -1;
        }
        
        if (this.inputBuffer.length < 96) {
            if (this.isOverwrite && this.cursor < this.inputBuffer.length) {
                this.inputBuffer = this.inputBuffer.slice(0, this.cursor) + char + this.inputBuffer.slice(this.cursor + 1);
            } else {
                this.inputBuffer = this.inputBuffer.slice(0, this.cursor) + char + this.inputBuffer.slice(this.cursor);
            }
            this.cursor += char.length;
        }
    }

    private evaluate() {
        try {
            if (this.inputBuffer.trim() === '') return;

            const ansStr = this.memory.getAns().toString();
            const parseStr = this.inputBuffer.replace(/Ans/g, `(${ansStr})`);
            
            this.result = this.parser.evaluate(parseStr);
            this.cursor = this.inputBuffer.length;
            
            this.memory.setAns(new Decimal(this.result));

            // Push to history
            if (this.history.length === 0 || this.history[this.history.length - 1] !== this.inputBuffer) {
                this.history.push(this.inputBuffer);
                if (this.history.length > 20) this.history.shift(); // keep last 20
            }
            this.historyIndex = -1; // reset pointer back to "new"

        } catch (e: any) {
            this.hasError = true;
            this.display.setError(e.message || "Math ERROR");
        }
    }

    protected updateDisplay(): void {
        this.display.clear();
        
        if (this.actionState === 'AWAIT_RCL') {
            this.display.setLine(0, "RCL ");
            return;
        }
        if (this.actionState === 'AWAIT_STO') {
            this.display.setLine(0, "STO ");
            return;
        }
        
        this.display.setLine(0, this.inputBuffer);
        
        // Indicate overwrite mode simply by prepending an underscore indicator for MVP, 
        // or just rely entirely on the user memory since real LCD has a block cursor.
        if (this.isOverwrite && this.result === null) {
            this.display.setLine(0, this.inputBuffer + (this.cursor === this.inputBuffer.length ? "_" : ""));
        }
        
        if (this.result !== null) {
            this.display.setLine(3, this.result);
            this.display.setCursor(0, 0, false); 
        } else {
            this.display.setCursor(0, this.cursor, true);
        }
    }
}
