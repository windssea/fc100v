import { KeyCode, ModifierState } from '../KeyCodes';
import { MemoryManager } from '../MemoryManager';
import { DisplayBuffer } from '../DisplayBuffer';
import { SystemSetup } from '../SystemSetup';

export abstract class BaseMode {
    protected memory: MemoryManager;
    protected display: DisplayBuffer;
    protected setup: SystemSetup;
    protected emitChange: () => void;

    constructor(memory: MemoryManager, display: DisplayBuffer, setup: SystemSetup, emitChange: () => void) {
        this.memory = memory;
        this.display = display;
        this.setup = setup;
        this.emitChange = emitChange;
    }

    /**
     * Handle incoming key press.
     * @param key The physical key code pressed
     * @param modifier The current modifier state (SHIFT, ALPHA, NONE)
     */
    abstract handleKey(key: KeyCode, modifier: ModifierState): void;

    /**
     * Called when the mode becomes active
     */
    abstract onActivate(): void;

    /**
     * Update the display buffer internally (helper method)
     */
    protected abstract updateDisplay(): void;

    // Phase 4: FMEM Shortcut Serialization
    public getState(): any {
        return {};
    }

    public restoreState(_state: any): void {
        // override in children
    }
}
