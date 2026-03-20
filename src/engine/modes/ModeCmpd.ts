import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type CmpdParamKey = 'Set' | 'n' | 'I%' | 'PV' | 'PMT' | 'FV' | 'P/Y' | 'C/Y';

interface Param {
    key: CmpdParamKey;
    label: string;
    value: string;
    isSolvable: boolean;
}

export class ModeCmpd extends BaseMode {
    private params: Param[] = [
        { key: 'Set', label: 'Set :', value: 'End', isSolvable: false },
        { key: 'n',   label: 'n   =', value: '0', isSolvable: true },
        { key: 'I%',  label: 'I%  =', value: '0', isSolvable: true },
        { key: 'PV',  label: 'PV  =', value: '0', isSolvable: true },
        { key: 'PMT', label: 'PMT =', value: '0', isSolvable: true },
        { key: 'FV',  label: 'FV  =', value: '0', isSolvable: true },
        { key: 'P/Y', label: 'P/Y =', value: '1', isSolvable: false },
        { key: 'C/Y', label: 'C/Y =', value: '1', isSolvable: false },
    ];
    // Mode UI State Variables
    private selectedIndex: number = 0;
    private inputBuffer: string = '';
    private isEditing: boolean = false;

    public getState(): any {
        return {
            params: this.params.map(p => ({ ...p })), // Deep copy params array
            selectedIndex: this.selectedIndex,
            isEditing: this.isEditing,
            inputBuffer: this.inputBuffer
        };
    }

    public restoreState(state: any): void {
        if (!state) return;
        if (state.params) this.params = state.params.map((p: Param) => ({ ...p })); // Deep copy params array
        if (state.selectedIndex !== undefined) this.selectedIndex = state.selectedIndex;
        if (state.isEditing !== undefined) this.isEditing = state.isEditing;
        if (state.inputBuffer !== undefined) this.inputBuffer = state.inputBuffer;
        this.updateDisplay();
    }

    onActivate(): void {
        this.selectedIndex = 0;
        this.inputBuffer = '';
        this.isEditing = false;
        
        // Sync Set value with global setup
        this.params[0].value = this.setup.getPaymentPeriod() === 0 ? 'End' : 'Bgn';
        
        this.updateDisplay();
    }

    handleKey(key: KeyCode, modifier: ModifierState): void {
        const currentParam = this.params[this.selectedIndex];

        // Specific toggle for 'Set' row
        if (currentParam.key === 'Set' && key === KeyCode.EXE) {
            currentParam.value = currentParam.value === 'End' ? 'Bgn' : 'End';
            this.setup.setPaymentPeriod(currentParam.value === 'End' ? 0 : 1);
            this.updateDisplay();
            this.emitChange();
            return;
        }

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
            if (key === KeyCode.SOLVE && currentParam.isSolvable) {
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
            } else if (currentParam.isSolvable) {
                this.solveCurrent();
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (modifier === ModifierState.NONE && this.isNumericEntry(key) && currentParam.key !== 'Set') {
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

    // Mathematical TVM Solver
    private solveCurrent() {
        try {
            const target = this.params[this.selectedIndex].key;
            const n = new Decimal(this.getVal('n'));
            let I = new Decimal(this.getVal('I%'));
            const PV = new Decimal(this.getVal('PV'));
            const PMT = new Decimal(this.getVal('PMT'));
            const FV = new Decimal(this.getVal('FV'));
            const PY = new Decimal(this.getVal('P/Y'));
            const CY = new Decimal(this.getVal('C/Y'));
            const isBegin = this.params[0].value === 'Bgn';
            
            // Effective interest rate per payment period
            let i = new Decimal(0);
            if (!I.isZero()) {
                if (PY.equals(CY)) {
                    i = I.div(100).div(PY);
                } else {
                    const exponent = CY.div(PY);
                    const base = new Decimal(1).plus(I.div(100).div(CY));
                    i = base.pow(exponent).minus(1);
                }
            }

            const S = isBegin ? new Decimal(1) : new Decimal(0);

            let result = new Decimal(0);

            if (target === 'FV') {
                if (i.isZero()) {
                    result = PV.plus(PMT.times(n)).negated();
                } else {
                    const term1 = PV.times(new Decimal(1).plus(i).pow(n));
                    const term2 = PMT.times(new Decimal(1).plus(i).pow(n).minus(1)).div(i).times(new Decimal(1).plus(i.times(S)));
                    result = term1.plus(term2).negated();
                }
            } else if (target === 'PV') {
                if (i.isZero()) {
                    result = FV.plus(PMT.times(n)).negated();
                } else {
                    const term1 = FV.times(new Decimal(1).plus(i).pow(n.negated()));
                    const term2 = PMT.times(new Decimal(1).minus(new Decimal(1).plus(i).pow(n.negated()))).div(i).times(new Decimal(1).plus(i.times(S)));
                    result = term1.plus(term2).negated();
                }
            } else if (target === 'PMT') {
                if (i.isZero()) {
                    result = PV.plus(FV).div(n).negated();
                } else {
                    const num = PV.plus(FV.times(new Decimal(1).plus(i).pow(n.negated())));
                    const den = new Decimal(1).minus(new Decimal(1).plus(i).pow(n.negated())).div(i).times(new Decimal(1).plus(i.times(S)));
                    result = num.div(den).negated();
                }
            } else if (target === 'n') {
                // Algebra isolation for n
                if (i.isZero()) {
                    result = PV.plus(FV).div(PMT).negated();
                } else {
                    const A = PMT.times(new Decimal(1).plus(i.times(S))).div(i);
                    const num = A.minus(FV);
                    const den = A.plus(PV);
                    // n = log(num / den) / log(1 + i)
                    result = Decimal.log(num.div(den)).div(Decimal.log(new Decimal(1).plus(i)));
                }
            } else if (target === 'I%') {
                // Newton Raphson approximation for I%
                result = this.solveRateNR(n, PV, PMT, FV, PY, CY, S);
            }

            this.params[this.selectedIndex].value = result.toDecimalPlaces(8).toNumber().toString();

        } catch (e) {
            this.display.setError("Math ERROR");
        }
    }

    private solveRateNR(n: Decimal, PV: Decimal, PMT: Decimal, FV: Decimal, PY: Decimal, CY: Decimal, S: Decimal): Decimal {
        // NR approximates i, then we convert back to I%
        // Using secant or Newton method. Due to complexity of derivative, Secant is safer.
        let i0 = new Decimal(0.1); 
        let i1 = new Decimal(0.15); // initial guesses
        
        const f = (rate: Decimal) => {
            if (rate.isZero()) return PV.plus(PMT.times(n)).plus(FV);
            const term1 = PV.times(new Decimal(1).plus(rate).pow(n));
            const term2 = PMT.times(new Decimal(1).plus(rate).pow(n).minus(1)).div(rate).times(new Decimal(1).plus(rate.times(S)));
            return term1.plus(term2).plus(FV);
        };

        for (let iter = 0; iter < 100; iter++) {
            const y0 = f(i0);
            const y1 = f(i1);
            if (y1.abs().lessThan(1e-10)) break;
            const diff = y1.minus(y0);
            if (diff.isZero()) throw new Error("Math ERROR");
            const i2 = i1.minus(y1.times(i1.minus(i0)).div(diff));
            i0 = i1;
            i1 = i2;
        }

        let final_I = new Decimal(0);
        // Convert i back to I%
        if (PY.equals(CY)) {
            final_I = i1.times(PY).times(100);
        } else {
            const exponent = PY.div(CY);
            const base = new Decimal(1).plus(i1);
            final_I = base.pow(exponent).minus(1).times(CY).times(100);
        }
        
        return final_I;
    }

    private getVal(key: CmpdParamKey): string {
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
        
        let startIndex = 0;
        if (this.selectedIndex > 3) {
            startIndex = this.selectedIndex - 3;
        }

        for (let i = 0; i < 4; i++) {
            const paramIdx = startIndex + i;
            if (paramIdx >= this.params.length) break;

            const p = this.params[paramIdx];
            let lineText = p.label;
            
            if (this.selectedIndex === paramIdx) {
                if (this.isEditing) {
                    lineText += this.inputBuffer;
                    this.display.setCursor(i, lineText.length, true);
                } else {
                    lineText += p.value;
                    this.display.setCursor(i, 0, true);
                }
            } else {
                lineText += p.value;
            }

            this.display.setLine(i, lineText);
        }
    }
}
