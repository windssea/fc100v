import { KeyCode, ModifierState } from './KeyCodes';
import { MemoryManager } from './MemoryManager';
import { DisplayBuffer } from './DisplayBuffer';
import { BaseMode } from './modes/BaseMode';
import { ModeComp } from './modes/ModeComp';
import { ModeSmpl } from './modes/ModeSmpl';
import { ModeCmpd } from './modes/ModeCmpd';
import { ModeCash } from './modes/ModeCash';
import { ModeAmrt } from './modes/ModeAmrt';
import { ModeCost } from './modes/ModeCost';
import { ModeDays } from './modes/ModeDays';
import { ModeCnvr } from './modes/ModeCnvr';
import { ModeStat } from './modes/ModeStat';
import { ModeSetup } from './modes/ModeSetup';
import { SystemSetup } from './SystemSetup';

export type EventListeners = {
    display_update: (() => void)[];
};

export class FC100V {
    public memory: MemoryManager;
    public display: DisplayBuffer;
    public setup: SystemSetup;
    
    private modifierState: ModifierState = ModifierState.NONE;
    private activeMode: BaseMode;
    private modes: Map<KeyCode, BaseMode> = new Map();
    
    // Phase 4: FMEM Shortcut Memory
    private shortcuts: { [key in KeyCode]?: { modeKey: KeyCode, state: any } } = {};
    
    private listeners: EventListeners = {
        display_update: []
    };

    private getModeKey(mode: BaseMode): KeyCode | undefined {
        for (const [key, val] of this.modes.entries()) {
            if (val === mode) return key;
        }
        return undefined;
    }

    constructor() {
        this.memory = new MemoryManager();
        this.display = new DisplayBuffer();
        this.setup = new SystemSetup();
        
        // Initialize modes
        const emitChange = () => this.emit('display_update');
        
        const modeComp = new ModeComp(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.COMP, modeComp);
        
        const modeSmpl = new ModeSmpl(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.SMPL, modeSmpl);
        
        const modeCmpd = new ModeCmpd(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.CMPD, modeCmpd);
        
        const modeCash = new ModeCash(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.CASH, modeCash);
        
        const modeAmrt = new ModeAmrt(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.AMRT, modeAmrt);

        const modeCost = new ModeCost(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.COST, modeCost);

        const modeDays = new ModeDays(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.DAYS, modeDays);

        const modeCnvr = new ModeCnvr(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.CNVR, modeCnvr);
        
        const modeStat = new ModeStat(this.memory, this.display, this.setup, emitChange);
        this.modes.set(KeyCode.STAT, modeStat);
        
        const modeSetup = new ModeSetup(this.memory, this.display, this.setup, emitChange, (prevMode) => {
            this.activeMode = prevMode;
            this.activeMode.onActivate();
            this.emit('display_update');
        });
        this.modes.set(KeyCode.SETUP, modeSetup);
        
        // Set default mode
        this.activeMode = modeComp;
        this.activeMode.onActivate();

        // Phase 5: LocalStorage Restore Sequence
        this.loadState();
    }

    public saveState() {
        try {
            const state = {
                activeModeKey: this.getModeKey(this.activeMode),
                memory: this.memory.getState(),
                setup: this.setup.getState(),
                modes: {} as Record<number, any>,
                shortcuts: this.shortcuts
            };
            for (const [key, mode] of this.modes.entries()) {
                state.modes[key] = mode.getState();
            }
            localStorage.setItem('fc100v_state', JSON.stringify(state));
        } catch (e) {
            console.warn("Failed to save state to localStorage", e);
        }
    }

    public loadState() {
        try {
            const raw = localStorage.getItem('fc100v_state');
            if (!raw) return;
            const state = JSON.parse(raw);
            if (state.memory) this.memory.restoreState(state.memory);
            if (state.setup) this.setup.restoreState(state.setup);
            if (state.modes) {
                for (const [key, modeState] of Object.entries(state.modes)) {
                    const mode = this.modes.get(Number(key));
                    if (mode) mode.restoreState(modeState);
                }
            }
            if (state.shortcuts) {
                this.shortcuts = state.shortcuts;
            }
            if (state.activeModeKey !== undefined) {
                const targetMod = this.modes.get(state.activeModeKey);
                if (targetMod) {
                    this.activeMode = targetMod;
                }
            }
            // Trigger a late-binding display update to reflect loaded state visually
            setTimeout(() => this.emit('display_update'), 0);
        } catch (e) {
            console.warn("Failed to load state from localStorage", e);
        }
    }

    public on(event: keyof EventListeners, callback: () => void) {
        this.listeners[event].push(callback);
    }

    public off(event: keyof EventListeners, callback: () => void) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }

    private emit(event: keyof EventListeners) {
        this.listeners[event].forEach(cb => cb());
        if (event === 'display_update') {
            this.saveState();
        }
    }

    public pressKey(key: KeyCode) {
        if (key === KeyCode.ON) {
            try {
                localStorage.removeItem('fc100v_state');
                window.location.reload();
            } catch(e) { /* ignore */ }
            return;
        }

        // Global Error State Intercept
        if (this.display.getState().indicators.error) {
            if (key === KeyCode.AC || key === KeyCode.LEFT || key === KeyCode.RIGHT) {
                this.display.clearError();
                // Pass the AC/Left/Right to the active mode so it can reset its internal buffers
                this.activeMode.handleKey(key, ModifierState.NONE);
                this.emit('display_update');
            }
            return;
        }

        if (key === KeyCode.SHORTCUT1 || key === KeyCode.SHORTCUT2) {
            if (this.modifierState === ModifierState.SHIFT) {
                // Store FMEM
                const modeKey = this.getModeKey(this.activeMode);
                if (modeKey) {
                    this.shortcuts[key] = {
                        modeKey: modeKey,
                        state: this.activeMode.getState()
                    };
                }
                this.modifierState = ModifierState.NONE;
                this.display.setModifier(ModifierState.NONE);
            } else {
                // Recall FMEM
                const stored = this.shortcuts[key];
                if (stored) {
                    const targetMode = this.modes.get(stored.modeKey);
                    if (targetMode) {
                        this.activeMode = targetMode;
                        this.activeMode.onActivate();
                        this.activeMode.restoreState(stored.state);
                    }
                }
                this.modifierState = ModifierState.NONE;
                this.display.setModifier(ModifierState.NONE);
            }
            this.emit('display_update');
            return;
        }

        // If SETUP is pressed, we overlay without tearing down the previous state completely
        if (key === KeyCode.SETUP) {
            const setupMode = this.modes.get(KeyCode.SETUP) as ModeSetup;
            setupMode.setPreviousMode(this.activeMode);
            this.activeMode = setupMode;
            this.activeMode.onActivate();
            this.emit('display_update');
            return;
        }

        // Handle global modifiers
        if (key === KeyCode.SHIFT) {
            this.modifierState = this.modifierState === ModifierState.SHIFT ? ModifierState.NONE : ModifierState.SHIFT;
            this.display.setModifier(this.modifierState);
            this.emit('display_update');
            return;
        }
        
        if (key === KeyCode.ALPHA) {
            this.modifierState = this.modifierState === ModifierState.ALPHA ? ModifierState.NONE : ModifierState.ALPHA;
            this.display.setModifier(this.modifierState);
            this.emit('display_update');
            return;
        }

        // Handle Mode Switching
        // Real FC-100V requires pressing direct mode keys (like COMP, STAT)
        if (this.modes.has(key)) {
            this.activeMode = this.modes.get(key)!;
            this.modifierState = ModifierState.NONE;
            this.display.setModifier(this.modifierState);
            this.activeMode.onActivate();
            this.emit('display_update');
            return;
        }

        // Route to active mode
        const currentMod = this.modifierState;
        this.modifierState = ModifierState.NONE; // Usually reset after a key press
        this.display.setModifier(this.modifierState);
        
        this.activeMode.handleKey(key, currentMod);
    }
}
