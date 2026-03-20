import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import Decimal from 'decimal.js';

type ParamKey = 'Set' | 'Days' | 'I%' | 'PRN' | 'SI' | 'SFV';

interface Param {
    key: ParamKey;
    label: string;
    value: string;
    isSolvable: boolean;
}

export class ModeSmpl extends BaseMode {
    private params: Param[] = [
        { key: 'Set', label: 'Set :', value: '360', isSolvable: false },
        { key: 'Days', label: 'Days=', value: '0', isSolvable: false },
        { key: 'I%', label: 'I%  =', value: '0', isSolvable: false },
        { key: 'PRN', label: 'PRN =', value: '0', isSolvable: false },
        { key: 'SI', label: 'SI  =', value: '', isSolvable: true },
        { key: 'SFV', label: 'SFV =', value: '', isSolvable: true },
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

        // Navigation (Up, Down)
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

        // Start editing or handle editing inputs
        if (key === KeyCode.AC) {
            this.isEditing = false;
            this.inputBuffer = '';
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.DEL && this.isEditing) {
            if (this.inputBuffer.length > 0) {
                this.inputBuffer = this.inputBuffer.slice(0, -1);
            }
            if (this.inputBuffer.length === 0) {
                this.isEditing = false;
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        if (key === KeyCode.EXE) {
            if (this.isEditing) {
                // Save value
                currentParam.value = this.inputBuffer;
                this.isEditing = false;
                this.inputBuffer = '';
                // Move down automatically like real hardware
                if (this.selectedIndex < this.params.length - 1) {
                    this.selectedIndex++;
                }
            } else if (currentParam.isSolvable) {
                this.solveCurrent();
            }
            this.updateDisplay();
            this.emitChange();
            return;
        }

        // Handle numeric inputs and toggle edit mode
        if (modifier === ModifierState.NONE && this.isNumericEntry(key)) {
            if (!this.isEditing) {
                this.isEditing = true;
                this.inputBuffer = this.mapNumKey(key);
            } else {
                if (this.inputBuffer.length < 15) {
                    this.inputBuffer += this.mapNumKey(key);
                }
            }
        }

        this.updateDisplay();
        this.emitChange();
    }

    private solveCurrent() {
        try {
            const setVal = new Decimal(this.getVal('Set') || '360');
            const daysVal = new Decimal(this.getVal('Days') || '0');
            const iVal = new Decimal(this.getVal('I%') || '0');
            const prnVal = new Decimal(this.getVal('PRN') || '0');

            // SI = PRN * (I% / 100) * (Days / Set)
            const I = iVal.div(100);
            const ratio = daysVal.div(setVal);
            const SI = prnVal.times(I).times(ratio);
            
            // SFV = PRN + SI
            const SFV = prnVal.plus(SI);

            const curr = this.params[this.selectedIndex];
            if (curr.key === 'SI') {
                curr.value = SI.toNumber().toString(); // remove trailing zeros simply via toNumber
            } else if (curr.key === 'SFV') {
                curr.value = SFV.toNumber().toString();
            }
        } catch (e) {
            this.display.setError("Math ERROR");
        }
    }

    private getVal(key: ParamKey): string {
        return this.params.find(p => p.key === key)!.value;
    }

    private isNumericEntry(key: KeyCode): boolean {
        return key >= KeyCode.NUM_0 && key <= KeyCode.NUM_9 || key === KeyCode.DOT || key === KeyCode.NEGATIVE;
    }

    private mapNumKey(key: KeyCode): string {
        if (key === KeyCode.DOT) return '.';
        if (key === KeyCode.NEGATIVE) return '-';
        // NUM_0 is index 29 based on my enum but safer to resolve mathematically
        // Wait, enum values aren't ordered safely, I'll use switch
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
        
        // LCD on FC-100V has 4 lines. We map the params to the 4 lines.
        // If selectedIndex is near the bottom, scroll down.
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
                    // cursor right after input
                    this.display.setCursor(i, lineText.length, true);
                } else {
                    lineText += p.value;
                    // block cursor on the first letter of the line to show selection
                    this.display.setCursor(i, 0, true);
                }
            } else {
                lineText += p.value;
            }

            this.display.setLine(i, lineText);
        }
    }
}
