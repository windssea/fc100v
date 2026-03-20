export enum AngleUnit {
    DEG,
    RAD,
    GRA
}

export enum PaymentPeriod {
    END,
    BEGIN
}

export class SystemSetup {
    private angle: AngleUnit = AngleUnit.DEG;
    private payment: PaymentPeriod = PaymentPeriod.END;

    public getAngleUnit(): AngleUnit {
        return this.angle;
    }

    public setAngleUnit(val: AngleUnit) {
        this.angle = val;
    }

    public getPaymentPeriod(): PaymentPeriod {
        return this.payment;
    }

    public setPaymentPeriod(val: PaymentPeriod) {
        this.payment = val;
    }

    // A helper method for trigonometric conversions based on the current setting
    public toRadians(input: number): number {
        switch (this.angle) {
            case AngleUnit.DEG: return input * (Math.PI / 180);
            case AngleUnit.GRA: return input * (Math.PI / 200);
            case AngleUnit.RAD: return input;
        }
    }

    // Phase 5: Power-off LocalStorage Persistence
    public getState(): any {
        return {
            angle: this.angle,
            payment: this.payment
        };
    }

    public restoreState(state: any): void {
        if (!state) return;
        if (state.angle !== undefined) this.angle = state.angle;
        if (state.payment !== undefined) this.payment = state.payment;
    }
}
