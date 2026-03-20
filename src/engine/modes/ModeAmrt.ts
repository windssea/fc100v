import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type AmrtParamKey = 'PM1' | 'PM2' | 'n' | 'I%' | 'PV' | 'PMT' | 'FV' | 'P/Y' | 'C/Y' | 'BAL' | 'INT' | 'PRN' | 'ΣINT' | 'ΣPRN';

interface Param {
    key: AmrtParamKey;
    label: string;
    value: string;
    isSolvable: boolean;
}

export class ModeAmrt extends BaseMode {
    private params: Param[] = [
        { key: 'PM1', label: 'PM1 =', value: '1',  isSolvable: false },
        { key: 'PM2', label: 'PM2 =', value: '12', isSolvable: false },
        { key: 'n',   label: 'n   =', value: '0',  isSolvable: false },
        { key: 'I%',  label: 'I%  =', value: '0',  isSolvable: false },
        { key: 'PV',  label: 'PV  =', value: '0',  isSolvable: false },
        { key: 'PMT', label: 'PMT =', value: '0',  isSolvable: false },
        { key: 'FV',  label: 'FV  =', value: '0',  isSolvable: false },
        { key: 'P/Y', label: 'P/Y =', value: '1',  isSolvable: false },
        { key: 'C/Y', label: 'C/Y =', value: '1',  isSolvable: false },
        { key: 'BAL', label: 'BAL =', value: '',   isSolvable: true },
        { key: 'INT', label: 'INT =', value: '',   isSolvable: true },
        { key: 'PRN', label: 'PRN =', value: '',   isSolvable: true },
        { key: 'ΣINT',label: 'ΣINT=', value: '',   isSolvable: true },
        { key: 'ΣPRN',label: 'ΣPRN=', value: '',   isSolvable: true },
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

        if (modifier === ModifierState.NONE && this.isNumericEntry(key) && !currentParam.isSolvable) {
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

    // Solves Amortization schedules using an iterative table approach
    private solveCurrent() {
        try {
            const pm1 = parseInt(this.getVal('PM1') || '1', 10);
            const pm2 = parseInt(this.getVal('PM2') || '12', 10);
            const I = new Decimal(this.getVal('I%') || '0');
            const PV = new Decimal(this.getVal('PV') || '0');
            const PMT = new Decimal(this.getVal('PMT') || '0');
            const PY = new Decimal(this.getVal('P/Y') || '1');
            const CY = new Decimal(this.getVal('C/Y') || '1');

            if (pm1 < 1 || pm2 < pm1) throw new Error("Math ERROR");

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

            let bal = PV;
            let sumInt = new Decimal(0);
            let sumPrn = new Decimal(0);
            let lastInt = new Decimal(0);
            let lastPrn = new Decimal(0);

            // Iterate through payments to build the schedule
            for (let t = 1; t <= pm2; t++) {
                // FC-100V convention: INT = BAL * i. PRN = PMT + INT. (If PV is positive, PMT is usually negative).
                // Actually PMT and INT have same signs normally if PV is positive. Let's use absolute signs for amortized amount
                // INT = -(BAL * i)
                let intPart = bal.times(i).negated();
                let prnPart = PMT.minus(intPart);
                
                if (t >= pm1) {
                    sumInt = sumInt.plus(intPart);
                    sumPrn = sumPrn.plus(prnPart);
                }
                
                bal = bal.plus(prnPart);

                if (t === pm1) {
                    lastInt = intPart;
                    lastPrn = prnPart;
                }
            }

            const target = this.params[this.selectedIndex].key;
            if (target === 'BAL') {
                this.params[this.selectedIndex].value = bal.toDecimalPlaces(8).toNumber().toString();
            } else if (target === 'INT') {
                this.params[this.selectedIndex].value = lastInt.toDecimalPlaces(8).toNumber().toString();
            } else if (target === 'PRN') {
                this.params[this.selectedIndex].value = lastPrn.toDecimalPlaces(8).toNumber().toString();
            } else if (target === 'ΣINT') {
                this.params[this.selectedIndex].value = sumInt.toDecimalPlaces(8).toNumber().toString();
            } else if (target === 'ΣPRN') {
                this.params[this.selectedIndex].value = sumPrn.toDecimalPlaces(8).toNumber().toString();
            }

        } catch (e) {
            this.display.setError("Math ERROR");
        }
    }

    private getVal(key: AmrtParamKey): string {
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
            
            if (this.selectedIndex === paramIdx) {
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
