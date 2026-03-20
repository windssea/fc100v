import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type CashParamKey = 'I%' | 'Csh' | 'NPV' | 'IRR' | 'PBP' | 'NFV';

interface Param {
    key: CashParamKey;
    label: string;
    value: string;
    isSolvable: boolean;
}

export class ModeCash extends BaseMode {
    private params: Param[] = [
        { key: 'I%',  label: 'I%  =', value: '0', isSolvable: false },
        { key: 'Csh', label: 'Csh=D.Editor', value: 'x', isSolvable: false },
        { key: 'NPV', label: 'NPV:Solve', value: '', isSolvable: true },
        { key: 'IRR', label: 'IRR:Solve', value: '', isSolvable: true },
        { key: 'PBP', label: 'PBP:Solve', value: '', isSolvable: true },
        { key: 'NFV', label: 'NFV:Solve', value: '', isSolvable: true },
    ];
    
    // Editor State
    private isEditorMode = false;
    private cfData: { amount: Decimal, freq: number }[] = [{ amount: new Decimal(0), freq: 1 }]; // index 0 is CF0
    private cfEditorIndex = 0; // 0 = CF0, 1 = CF1, 2 = F1, 3 = CF2, 4 = F2...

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
        this.isEditorMode = false;
        this.updateDisplay();
    }

    handleKey(key: KeyCode, modifier: ModifierState): void {
        if (this.isEditorMode) {
            this.handleEditorKey(key, modifier);
            return;
        }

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
            if (key === KeyCode.EXE && currentParam.key === 'Csh') {
                this.isEditorMode = true;
                this.cfEditorIndex = 0;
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

        if (key === KeyCode.EXE && currentParam.key === 'I%') {
            if (this.isEditing) {
                currentParam.value = this.inputBuffer;
                this.isEditing = false;
                this.inputBuffer = '';
                this.selectedIndex++;
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (modifier === ModifierState.NONE && this.isNumericEntry(key) && currentParam.key === 'I%') {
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

    private handleEditorKey(key: KeyCode, modifier: ModifierState) {
        if (key === KeyCode.AC || key === KeyCode.ESC) {
            this.isEditorMode = false;
            this.isEditing = false;
            this.inputBuffer = '';
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (!this.isEditing) {
            if (key === KeyCode.UP) {
                if (this.cfEditorIndex > 0) this.cfEditorIndex--;
                this.updateDisplay();
                this.emitChange();
                return;
            }
            if (key === KeyCode.DOWN) {
                const maxExpand = (this.cfData.length - 1) * 2 + 1;
                if (this.cfEditorIndex <= maxExpand) {
                    this.cfEditorIndex++;
                    // dynamically expand
                    if (this.cfEditorIndex > maxExpand) {
                        this.cfData.push({ amount: new Decimal(0), freq: 1 });
                    }
                }
                this.updateDisplay();
                this.emitChange();
                return;
            }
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
                const val = new Decimal(this.inputBuffer || 0);
                if (this.cfEditorIndex === 0) {
                    this.cfData[0].amount = val;
                } else {
                    const cfIdx = Math.floor((this.cfEditorIndex + 1) / 2);
                    if (this.cfEditorIndex % 2 === 1) { // CFn
                        this.cfData[cfIdx].amount = val;
                    } else { // Fn
                        this.cfData[cfIdx].freq = Math.max(1, Math.round(val.toNumber())); // enforce int >= 1
                    }
                }
                this.isEditing = false;
                this.inputBuffer = '';
            }
            
            // Advance cursor
            const maxExpand = (this.cfData.length - 1) * 2 + 1;
            if (this.cfEditorIndex <= maxExpand) {
                this.cfEditorIndex++;
                if (this.cfEditorIndex > maxExpand) {
                    this.cfData.push({ amount: new Decimal(0), freq: 1 });
                }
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
            const I = new Decimal(this.params[0].value);
            const rate = I.div(100);

            // Expand cashflows according to frequencies into a flat array
            const exactFlows: Decimal[] = [];
            exactFlows.push(this.cfData[0].amount); // CF0
            
            for (let i = 1; i < this.cfData.length; i++) {
                for (let f = 0; f < this.cfData[i].freq; f++) {
                    exactFlows.push(this.cfData[i].amount);
                }
            }

            if (target === 'NPV') {
                let npv = exactFlows[0];
                for (let t = 1; t < exactFlows.length; t++) {
                    npv = npv.plus(exactFlows[t].div(new Decimal(1).plus(rate).pow(t)));
                }
                this.params[this.selectedIndex].value = npv.toDecimalPlaces(8).toNumber().toString();
                this.params[this.selectedIndex].label = "NPV=";
            } else if (target === 'NFV') {
                let npv = exactFlows[0];
                for (let t = 1; t < exactFlows.length; t++) {
                    npv = npv.plus(exactFlows[t].div(new Decimal(1).plus(rate).pow(t)));
                }
                const nfv = npv.times(new Decimal(1).plus(rate).pow(exactFlows.length - 1));
                this.params[this.selectedIndex].value = nfv.toDecimalPlaces(8).toNumber().toString();
                this.params[this.selectedIndex].label = "NFV=";
            } else if (target === 'IRR') {
                // Newton Raphson for IRR
                let r0 = new Decimal(0.1); 
                let r1 = new Decimal(0.15);
                
                const npvAtR = (r: Decimal) => {
                    let npv = exactFlows[0];
                    for (let t = 1; t < exactFlows.length; t++) {
                        npv = npv.plus(exactFlows[t].div(new Decimal(1).plus(r).pow(t)));
                    }
                    return npv;
                };

                for (let iter = 0; iter < 100; iter++) {
                    const y0 = npvAtR(r0);
                    const y1 = npvAtR(r1);
                    if (y1.abs().lessThan(1e-10)) break;
                    const diff = y1.minus(y0);
                    if (diff.isZero()) throw new Error("Math ERROR");
                    const r2 = r1.minus(y1.times(r1.minus(r0)).div(diff));
                    r0 = r1;
                    r1 = r2;
                }
                
                const irrPercent = r1.times(100);
                this.params[this.selectedIndex].value = irrPercent.toDecimalPlaces(8).toNumber().toString();
                this.params[this.selectedIndex].label = "IRR=";
            } else if (target === 'PBP') {
                // Payback Period
                let cumulative = new Decimal(0);
                let pbp = new Decimal(0);
                let found = false;
                
                for (let t = 0; t < exactFlows.length; t++) {
                    const prevCumulative = cumulative;
                    cumulative = cumulative.plus(exactFlows[t]);
                    
                    if (t > 0 && cumulative.greaterThanOrEqualTo(0) && prevCumulative.lessThan(0)) {
                        // Fraction of period
                        const fraction = prevCumulative.negated().div(exactFlows[t]);
                        pbp = new Decimal(t - 1).plus(fraction);
                        found = true;
                        break;
                    }
                }

                if (!found && cumulative.lessThan(0)) {
                    throw new Error("Math ERROR"); // No payback achieved
                }
                
                this.params[this.selectedIndex].value = pbp.toDecimalPlaces(8).toNumber().toString();
                this.params[this.selectedIndex].label = "PBP=";
            }

        } catch (e) {
            this.display.setError("Math ERROR");
        }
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
        
        if (this.isEditorMode) {
            // Render CF rows
            let startIndex = 0;
            if (this.cfEditorIndex > 3) startIndex = this.cfEditorIndex - 3;

            for (let i = 0; i < 4; i++) {
                const idx = startIndex + i;
                const cfIdx = Math.floor((idx + 1) / 2);
                let label = '';
                let valStr = '';

                if (idx === 0) {
                    label = `CF0 =`;
                    valStr = this.cfData[0].amount.toString();
                } else if (idx % 2 === 1) {
                    label = `CF${cfIdx} =`;
                    valStr = this.cfData[cfIdx] ? this.cfData[cfIdx].amount.toString() : '';
                } else {
                    label = `F${cfIdx}  =`;
                    valStr = this.cfData[cfIdx] ? this.cfData[cfIdx].freq.toString() : '';
                }

                if (idx === this.cfEditorIndex) {
                    if (this.isEditing) {
                        this.display.setLine(i, label + this.inputBuffer);
                        this.display.setCursor(i, (label + this.inputBuffer).length, true);
                    } else {
                        this.display.setLine(i, label + valStr);
                        this.display.setCursor(i, 0, true);
                    }
                } else {
                    this.display.setLine(i, label + valStr);
                }
            }
            return;
        }

        // Normal mode menu
        let startIndex = 0;
        if (this.selectedIndex > 3) {
            startIndex = this.selectedIndex - 3;
        }

        for (let i = 0; i < 4; i++) {
            const paramIdx = startIndex + i;
            if (paramIdx >= this.params.length) break;

            const p = this.params[paramIdx];
            let lineText = p.label;
            
            if (p.isSolvable && p.value) {
                 lineText += p.value; // Already built into label via switch logic or appending
            } else if (!p.isSolvable) {
                 lineText += p.value;
            }

            if (this.selectedIndex === paramIdx) {
                if (this.isEditing) {
                    this.display.setLine(i, p.label + this.inputBuffer);
                    this.display.setCursor(i, (p.label + this.inputBuffer).length, true);
                } else {
                    this.display.setLine(i, lineText);
                    this.display.setCursor(i, 0, true);
                }
            } else {
                this.display.setLine(i, lineText);
            }
        }
    }
}
