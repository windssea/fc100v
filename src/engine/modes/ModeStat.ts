import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type StatParamKey = 'Editor' | 'n' | 'x_bar' | 'sum_x' | 'sum_x2' | 'sigma_x' | 's_x';

interface Param {
    key: StatParamKey;
    label: string;
    value: string;
    isSolvable: boolean;
}

export class ModeStat extends BaseMode {
    private params: Param[] = [
        { key: 'Editor', label: 'x=D.Editor', value: 'x', isSolvable: false },
        { key: 'n',      label: 'n   :Solve', value: '', isSolvable: true },
        { key: 'x_bar',  label: 'x- :Solve', value: '', isSolvable: true }, // x-bar approximation
        { key: 'sum_x',  label: 'Σx  :Solve', value: '', isSolvable: true },
        { key: 'sum_x2', label: 'Σx2 :Solve', value: '', isSolvable: true },
        { key: 'sigma_x',label: 'σx  :Solve', value: '', isSolvable: true },
        { key: 's_x',    label: 'sx  :Solve', value: '', isSolvable: true },
    ];
    
    // Editor State
    private isEditorMode = false;
    private statData: { x: Decimal, freq: number }[] = [{ x: new Decimal(0), freq: 1 }];
    private statEditorIndex = 0; // 0 = x1, 1 = F1, 2 = x2, 3 = F2...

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
            if (key === KeyCode.EXE && currentParam.key === 'Editor') {
                this.isEditorMode = true;
                this.statEditorIndex = 0;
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

        if (modifier === ModifierState.NONE && this.isNumericEntry(key)) {
            // Cannot edit read-only solve targets or Editor row directly
            // Only via Editor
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
                if (this.statEditorIndex > 0) this.statEditorIndex--;
                this.updateDisplay();
                this.emitChange();
                return;
            }
            if (key === KeyCode.DOWN) {
                const maxExpand = (this.statData.length - 1) * 2 + 1;
                if (this.statEditorIndex <= maxExpand) {
                    this.statEditorIndex++;
                    if (this.statEditorIndex > maxExpand) {
                        this.statData.push({ x: new Decimal(0), freq: 1 });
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
                const dataIdx = Math.floor(this.statEditorIndex / 2);
                if (this.statEditorIndex % 2 === 0) { // x
                    this.statData[dataIdx].x = val;
                } else { // Freq
                    this.statData[dataIdx].freq = Math.max(1, Math.round(val.toNumber()));
                }
                this.isEditing = false;
                this.inputBuffer = '';
            }
            
            const maxExpand = (this.statData.length - 1) * 2 + 1;
            if (this.statEditorIndex <= maxExpand) {
                this.statEditorIndex++;
                if (this.statEditorIndex > maxExpand) {
                    this.statData.push({ x: new Decimal(0), freq: 1 });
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
            
            let sum_x = new Decimal(0);
            let sum_x2 = new Decimal(0);
            let nCalc = 0;

            for (let i = 0; i < this.statData.length - 1 || (this.statData.length === 1); i++) {
                // If the last item is 0,0 usually it's empty, but we'll include it unless it's the auto-allocated trailing zero
                const d = this.statData[i];
                if (i === this.statData.length - 1 && d.x.isZero() && String(d.x) === '0' && this.statData.length > 1) {
                    break; // Skip trailing allocation
                }
                sum_x = sum_x.plus(d.x.times(d.freq));
                sum_x2 = sum_x2.plus(d.x.pow(2).times(d.freq));
                nCalc += d.freq;
            }

            if (nCalc === 0) throw new Error("Math ERROR");
            const mean = sum_x.div(nCalc);

            let result = new Decimal(0);
            if (target === 'n') {
                result = new Decimal(nCalc);
            } else if (target === 'sum_x') {
                result = sum_x;
            } else if (target === 'sum_x2') {
                result = sum_x2;
            } else if (target === 'x_bar') {
                result = mean;
            } else if (target === 'sigma_x') {
                // population std dev
                const variance = sum_x2.div(nCalc).minus(mean.pow(2));
                result = Decimal.sqrt(variance);
            } else if (target === 's_x') {
                // sample std dev
                if (nCalc <= 1) throw new Error("Math ERROR");
                const variance = sum_x2.minus(sum_x.pow(2).div(nCalc)).div(nCalc - 1);
                result = Decimal.sqrt(variance);
            }

            this.params[this.selectedIndex].value = result.toDecimalPlaces(8).toNumber().toString();
            this.params[this.selectedIndex].label = target + "="; // update label to show solved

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
            let startIndex = 0;
            if (this.statEditorIndex > 3) startIndex = this.statEditorIndex - 3;

            for (let i = 0; i < 4; i++) {
                const idx = startIndex + i;
                const dataIdx = Math.floor(idx / 2);
                let label = '';
                let valStr = '';

                if (idx % 2 === 0) {
                    label = `x${dataIdx + 1} =`;
                    valStr = this.statData[dataIdx] ? this.statData[dataIdx].x.toString() : '';
                } else {
                    label = `F${dataIdx + 1} =`;
                    valStr = this.statData[dataIdx] ? this.statData[dataIdx].freq.toString() : '';
                }

                if (idx === this.statEditorIndex) {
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
                 lineText = p.label + p.value;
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
