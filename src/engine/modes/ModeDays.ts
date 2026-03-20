import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';

type DaysParamKey = 'd1' | 'd2' | 'Dys';

interface Param {
    key: DaysParamKey;
    label: string;
    value: string;
}

export class ModeDays extends BaseMode {
    private params: Param[] = [
        { key: 'd1', label: 'd1 =', value: '01012000' }, // MMDDYYYY
        { key: 'd2', label: 'd2 =', value: '01012000' },
        { key: 'Dys', label: 'Dys=', value: '0' }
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
                // simple pad left with 0 if length is odd for MMDDYYYY
                let val = this.inputBuffer;
                if (currentParam.key !== 'Dys' && val.length < 8) {
                    val = val.padStart(8, '0');
                }
                currentParam.value = val;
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

    private parseDate(str: string): Date {
        const mm = parseInt(str.substring(0, 2), 10);
        const dd = parseInt(str.substring(2, 4), 10);
        const yyyy = parseInt(str.substring(4, 8), 10);
        return new Date(yyyy, mm - 1, dd, 12, 0, 0); // noon to avoid timezone daylight shifts
    }

    private formatDate(d: Date): string {
        const mm = (d.getMonth() + 1).toString().padStart(2, '0');
        const dd = d.getDate().toString().padStart(2, '0');
        const yyyy = d.getFullYear().toString().padStart(4, '0');
        return `${mm}${dd}${yyyy}`;
    }

    private solveCurrent() {
        try {
            const target = this.params[this.selectedIndex].key;
            
            if (target === 'Dys') {
                const date1 = this.parseDate(this.getVal('d1'));
                const date2 = this.parseDate(this.getVal('d2'));
                const diffTime = date2.getTime() - date1.getTime();
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                this.params[this.selectedIndex].value = diffDays.toString();
            } else if (target === 'd2') {
                const date1 = this.parseDate(this.getVal('d1'));
                const dys = parseInt(this.getVal('Dys'), 10);
                const targetDate = new Date(date1.getTime() + dys * (1000 * 60 * 60 * 24));
                this.params[this.selectedIndex].value = this.formatDate(targetDate);
            } else if (target === 'd1') {
                const date2 = this.parseDate(this.getVal('d2'));
                const dys = parseInt(this.getVal('Dys'), 10);
                const targetDate = new Date(date2.getTime() - dys * (1000 * 60 * 60 * 24));
                this.params[this.selectedIndex].value = this.formatDate(targetDate);
            }
        } catch (e) {
            this.display.setError("Math ERROR");
        }
    }

    private getVal(key: DaysParamKey): string {
        return this.params.find(p => p.key === key)!.value;
    }

    private isNumericEntry(key: KeyCode): boolean {
        return key >= KeyCode.NUM_0 && key <= KeyCode.NUM_9 || key === KeyCode.NEGATIVE;
    }

    private mapNumKey(key: KeyCode): string {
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
