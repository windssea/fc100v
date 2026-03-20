import Decimal from 'decimal.js';

export type MemoryVariable = 'A' | 'B' | 'C' | 'D' | 'X' | 'Y' | 'M';

export class MemoryManager {
    private ans: Decimal = new Decimal(0);
    private vars: Map<MemoryVariable, Decimal> = new Map();
    
    constructor() {
        this.clearAll();
    }

    public getAns(): Decimal {
        return this.ans;
    }

    public setAns(val: Decimal) {
        this.ans = val;
    }

    public getVar(name: MemoryVariable): Decimal {
        return this.vars.get(name) || new Decimal(0);
    }

    public setVar(name: MemoryVariable, val: Decimal) {
        this.vars.set(name, val);
    }

    public addM(val: Decimal) {
        const current = this.getVar('M');
        this.setVar('M', current.plus(val));
    }

    public subtractM(val: Decimal) {
        const current = this.getVar('M');
        this.setVar('M', current.minus(val));
    }

    public clearAll() {
        this.ans = new Decimal(0);
        const keys: MemoryVariable[] = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'];
        keys.forEach(k => this.vars.set(k, new Decimal(0)));
    }

    // Phase 5: Power-off LocalStorage Persistence
    public getState(): any {
        const state: Record<string, string> = {};
        state['Ans'] = this.ans.toString();
        for (const [key, val] of this.vars.entries()) {
            state[key] = val.toString();
        }
        return state;
    }

    public restoreState(state: any): void {
        if (!state) return;
        if (state['Ans'] !== undefined) this.ans = new Decimal(state['Ans']);
        const keys: MemoryVariable[] = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'];
        for (const k of keys) {
            if (state[k] !== undefined) {
                this.vars.set(k, new Decimal(state[k]));
            }
        }
    }
}
