import { KeyCode, ModifierState } from '../KeyCodes';
import { BaseMode } from './BaseMode';
import { AngleUnit, PaymentPeriod } from '../SystemSetup';

export class ModeSetup extends BaseMode {
    private page: number = 0; // 0 for main menu page 1, 1 for main menu page 2
    private subMenu: 'NONE' | 'PAYMENT' | 'ANGLE' | 'FORMAT' = 'NONE';
    private savedPreviousMode: BaseMode | null = null;
    private engineFn: (mode: BaseMode) => void;

    constructor(
        memory: any, 
        display: any, 
        setup: any, 
        emitChange: () => void,
        engineFn: (mode: BaseMode) => void // Callback to restore mode
    ) {
        super(memory, display, setup, emitChange);
        this.engineFn = engineFn;
    }

    public setPreviousMode(mode: BaseMode) {
        this.savedPreviousMode = mode;
    }

    onActivate(): void {
        this.page = 0;
        this.subMenu = 'NONE';
        this.updateDisplay();
    }

    handleKey(key: KeyCode, _modifier: ModifierState): void {
        if (key === KeyCode.AC || key === KeyCode.SETUP || key === KeyCode.ESC) {
            this.exitSetup();
            return;
        }

        if (this.subMenu === 'NONE') {
            if (key === KeyCode.DOWN || key === KeyCode.UP) {
                this.page = this.page === 0 ? 1 : 0;
            } else if (this.page === 0) {
                if (key === KeyCode.NUM_1) {
                    this.subMenu = 'PAYMENT';
                } else if (key === KeyCode.NUM_2) {
                    this.subMenu = 'ANGLE';
                } else if (key === KeyCode.NUM_3) {
                    this.subMenu = 'FORMAT';
                }
            } else if (this.page === 1) {
                if (key === KeyCode.NUM_1) {
                    this.exitSetup();
                    return;
                }
            }
        } else if (this.subMenu === 'PAYMENT') {
            if (key === KeyCode.NUM_1) {
                this.setup.setPaymentPeriod(PaymentPeriod.BEGIN);
                this.exitSetup();
                return;
            } else if (key === KeyCode.NUM_2) {
                this.setup.setPaymentPeriod(PaymentPeriod.END);
                this.exitSetup();
                return;
            }
        } else if (this.subMenu === 'ANGLE') {
            if (key === KeyCode.NUM_1) {
                this.setup.setAngleUnit(AngleUnit.DEG);
                this.exitSetup();
                return;
            } else if (key === KeyCode.NUM_2) {
                this.setup.setAngleUnit(AngleUnit.RAD);
                this.exitSetup();
                return;
            } else if (key === KeyCode.NUM_3) {
                this.setup.setAngleUnit(AngleUnit.GRA);
                this.exitSetup();
                return;
            }
        } else if (this.subMenu === 'FORMAT') {
            if (key === KeyCode.NUM_1) {
                this.exitSetup();
                return;
            } else if (key === KeyCode.NUM_2) {
                this.exitSetup();
                return;
            } else if (key === KeyCode.NUM_3) {
                this.exitSetup();
                return;
            }
        }

        this.updateDisplay();
        this.emitChange();
    }

    private exitSetup() {
        if (this.savedPreviousMode) {
            this.engineFn(this.savedPreviousMode);
        }
    }

    protected updateDisplay(): void {
        this.display.clear();

        if (this.subMenu === 'NONE') {
            if (this.page === 0) {
                this.display.setLine(0, "1:Payment");
                this.display.setLine(1, "2:Angle");
                this.display.setLine(2, "3:Format");
                this.display.setLine(3, "            ▼");
            } else {
                this.display.setLine(0, "1:Digit Sep.");
                this.display.setLine(1, "");
                this.display.setLine(2, "");
                this.display.setLine(3, "            ▲");
            }
        } else if (this.subMenu === 'PAYMENT') {
            this.display.setLine(0, "Payment:");
            this.display.setLine(1, "1:Begin");
            this.display.setLine(2, "2:End");
        } else if (this.subMenu === 'ANGLE') {
            this.display.setLine(0, "Angle:");
            this.display.setLine(1, "1:Deg");
            this.display.setLine(2, "2:Rad");
            this.display.setLine(3, "3:Gra");
        } else if (this.subMenu === 'FORMAT') {
            this.display.setLine(0, "Format:");
            this.display.setLine(1, "1:Fix");
            this.display.setLine(2, "2:Sci");
            this.display.setLine(3, "3:Norm");
        }

        this.display.setCursor(0, 0, false); 
    }
}
