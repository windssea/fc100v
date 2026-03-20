import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type CnvrParamKey = 'n' | 'I%' | 'EFF';

interface Param {
    key: CnvrParamKey;
    label: string;
    value: string;
}

export class ModeCnvr extends BaseMode {
    private params: Param[] = [
        { key: 'n',   label: 'n   =', value: '0' },
        { key: 'I%',  label: 'I%  =', value: '0' },
        { key: 'EFF', label: 'EFF =', value: '0' }
    ];
    
    private selectedIndex: number = 0;
    private inputBuffer: string = '';
    private isEditing: boolean = false;


    public getState(): any {
        return {
            params: this.params.map(p => ({ ...p })),
            selectedIndex: this.selectedIndex,
            isEditing: this.isEditing,
            inputBuffer: this.inputBuffer
        };
    }

    public restoreState(state: any): void {
        if (!state) return;
        if (state.params) this.params = state.params.map((p: any) => ({ ...p }));
        if (state.selectedIndex !== undefined) this.selectedIndex = state.selectedIndex;
        if (state.isEditing !== undefined) this.isEditing = state.isEditing;
        if (state.inputBuffer !== undefined) this.inputBuffer = state.inputBuffer;
        this.updateDisplay();
    }

    onActivate(): void {
        this.selectedIndex = 0;
        this.inputBuffer = '';
        this.isEditing = false;
        this.updateDisplay();
    }

    handleKey(key: KeyCode, modifier: ModifierState): void {
        const currentParam = this.params[this.selectedIndex];

        if (!this.isEditing) {
            if (key === KeyCode.UP) {
                if (this.selectedIndex > 0) this.selectedIndex--;
                this.updateDisplay();
                this.emitChange();
                return;
            }
            if (key === KeyCode.DOWN) {
                if (this.selectedIndex < this.params.length - 1) this.selectedIndex++;
                this.updateDisplay();
                this.emitChange();
                return;
            }
            if (key === KeyCode.SOLVE) {
                this.solveCurrent();
                this.updateDisplay();
                this.emitChange();
                return;
            }
        }

        if (key === KeyCode.AC) {
            this.isEditing = false;
            this.inputBuffer = '';
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.DEL && this.isEditing) {
            if (this.inputBuffer.length > 0) this.inputBuffer = this.inputBuffer.slice(0, -1);
            if (this.inputBuffer.length === 0) this.isEditing = false;
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.EXE) {
            if (this.isEditing) {
                currentParam.value = this.inputBuffer;
                this.isEditing = false;
                this.inputBuffer = '';
                if (this.selectedIndex < this.params.length - 1) this.selectedIndex++;
            } else {
                this.solveCurrent();
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (modifier === ModifierState.NONE && this.isNumericEntry(key)) {
            if (!this.isEditing) {
                this.isEditing = true;
                this.inputBuffer = this.mapNumKey(key);
            } else {
                if (this.inputBuffer.length < 15) this.inputBuffer += this.mapNumKey(key);
            }
        }

        this.updateDisplay();
        this.emitChange();
    }

    private solveCurrent() {
        try {
            const target = this.params[this.selectedIndex].key;
            const n = new Decimal(this.getVal('n') || '0');
            const iPct = new Decimal(this.getVal('I%') || '0');
            const eff = new Decimal(this.getVal('EFF') || '0');

            let result = new Decimal(0);

            if (target === 'EFF') {
                if (n.isZero()) throw new Error("Math ERROR");
                // EFF = [ ( 1 + I%/100 / n )^n - 1 ] * 100
                const base = new Decimal(1).plus(iPct.div(100).div(n));
                result = base.pow(n).minus(1).times(100);
            } else if (target === 'I%') {
                if (n.isZero()) throw new Error("Math ERROR");
                // I% = n * [ ( 1 + EFF/100 )^(1/n) - 1 ] * 100
                const base = new Decimal(1).plus(eff.div(100));
                result = n.times(base.pow(new Decimal(1).div(n)).minus(1)).times(100);
            } else if (target === 'n') {
                // Technically FC-100V does not let you solve for n here, you must give n.
                throw new Error("Syntax ERROR");
            }

            this.params[this.selectedIndex].value = result.toDecimalPlaces(8).toNumber().toString();

        } catch (e: any) {
            this.display.setError(e.message || "Math ERROR");
        }
    }

    private getVal(key: CnvrParamKey): string {
        return this.params.find(p => p.key === key)!.value;
    }

    private isNumericEntry(key: KeyCode): boolean {
        return key >= KeyCode.NUM_0 && key <= KeyCode.NUM_9 || key === KeyCode.DOT || key === KeyCode.NEGATIVE;
    }

    private mapNumKey(key: KeyCode): string {
        if (key === KeyCode.DOT) return '.';
        if (key === KeyCode.NEGATIVE) return '-';
        switch(key) {
            case KeyCode.NUM_0: return '0';
            case KeyCode.NUM_1: return '1';
            case KeyCode.NUM_2: return '2';
            case KeyCode.NUM_3: return '3';
            case KeyCode.NUM_4: return '4';
            case KeyCode.NUM_5: return '5';
            case KeyCode.NUM_6: return '6';
            case KeyCode.NUM_7: return '7';
            case KeyCode.NUM_8: return '8';
            case KeyCode.NUM_9: return '9';
        }
        return '';
    }

    protected updateDisplay(): void {
        this.display.clear();
        for (let i = 0; i < this.params.length; i++) {
            const p = this.params[i];
            
            if (this.selectedIndex === i) {
                if (this.isEditing) {
                    this.display.setLine(i, p.label + this.inputBuffer);
                    this.display.setCursor(i, (p.label + this.inputBuffer).length, true);
                } else {
                    this.display.setLine(i, p.label + p.value);
                    this.display.setCursor(i, 0, true);
                }
            } else {
                this.display.setLine(i, p.label + p.value);
            }
        }
    }
}
