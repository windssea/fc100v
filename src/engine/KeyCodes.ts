export enum KeyCode {
    // Top modifiers & nav
    SHIFT,
    ALPHA,
    SETUP,
    ON,
    UP,
    DOWN,
    LEFT,
    RIGHT,
    
    // Shortcuts & Solvers
    SHORTCUT1,
    SHORTCUT2,
    ESC,
    SOLVE,
    
    // Direct Mode Keys (Row 1)
    SMPL,
    CMPD,
    CASH,
    AMRT,
    COMP,
    STAT,

    // Direct Mode Keys (Row 2)
    CNVR,
    COST,
    DAYS,
    E_X,
    TEN_X,
    CARET,

    // Functions
    NEGATIVE,
    RCL,
    LPAREN,
    RPAREN,
    CTLG,
    M_PLUS,
    
    // Numbers
    NUM_0,
    NUM_1,
    NUM_2,
    NUM_3,
    NUM_4,
    NUM_5,
    NUM_6,
    NUM_7,
    NUM_8,
    NUM_9,
    DOT,
    
    // Operators
    PLUS,
    MINUS,
    MULT,
    DIV,
    EXE,
    AC,
    DEL,
    ANS,
    EXP_10X, // The x10^x key at the bottom
}

export enum ModifierState {
    NONE,
    SHIFT,
    ALPHA
}
