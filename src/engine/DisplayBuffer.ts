import { ModifierState } from './KeyCodes';

export interface DisplayState {
    indicators: {
        shift: boolean;
        alpha: boolean;
        stat: boolean;
        math: boolean; // Math/Natural display indicator
        error: boolean;
    };
    lines: string[]; // 4 conceptual lines of the dot matrix
    cursor: {
        visible: boolean;
        line: number;
        col: number;
        blinkState: boolean;
    };
    errorMsg: string | null;
}

export class DisplayBuffer {
    private state: DisplayState;

    constructor() {
        this.state = {
            indicators: {
                shift: false,
                alpha: false,
                stat: false,
                math: true, // Default to Math IO
                error: false,
            },
            lines: ['', '', '', ''],
            cursor: {
                visible: true,
                line: 0,
                col: 0,
                blinkState: true
            },
            errorMsg: null
        };
    }

    getState(): DisplayState {
        // Return a copy to avoid unintended mutations
        return JSON.parse(JSON.stringify(this.state));
    }

    clear() {
        if (this.state.indicators.error) return;
        this.state.lines = ['', '', '', ''];
        this.state.errorMsg = null;
        this.state.indicators.error = false;
        this.state.cursor.visible = true;
        this.state.cursor.line = 0;
        this.state.cursor.col = 0;
    }

    setLine(index: number, content: string) {
        if (index >= 0 && index < 4) {
            this.state.lines[index] = content;
        }
    }

    setCursor(line: number, col: number, visible: boolean = true) {
        this.state.cursor.line = line;
        this.state.cursor.col = col;
        this.state.cursor.visible = visible;
    }

    setModifier(modifier: ModifierState) {
        this.state.indicators.shift = modifier === ModifierState.SHIFT;
        this.state.indicators.alpha = modifier === ModifierState.ALPHA;
    }
    
    setError(msg: string) {
        this.state.errorMsg = msg;
        this.state.indicators.error = true;
        this.state.cursor.visible = false;
    }
    
    clearError() {
        this.state.errorMsg = null;
        this.state.indicators.error = false;
    }

    // Toggle cursor visibility for blinking effect in UI
    toggleBlink() {
        this.state.cursor.blinkState = !this.state.cursor.blinkState;
    }
}
