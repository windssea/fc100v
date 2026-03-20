import React from 'react';
import { FC100V } from '../engine/FC100V';
import { KeyCode } from '../engine/KeyCodes';
import './KeyboardGrid.css';

interface Props {
    engine: FC100V;
}

export const KeyboardGrid: React.FC<Props> = ({ engine }) => {
    
    const press = (code: KeyCode) => () => {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(15);
        }
        engine.pressKey(code);
    };

    return (
        <div className="keyboard-grid" onTouchStart={() => {}}>
            {/* Top row: SHIFT, ALPHA, D-Pad, SETUP, ON */}
            <div className="row top-row">
                <div className="top-left-mods">
                    <button className="key modifier shift" onClick={press(KeyCode.SHIFT)}>SHIFT</button>
                    <button className="key modifier alpha" onClick={press(KeyCode.ALPHA)}>ALPHA</button>
                </div>
                
                <div className="dpad-container">
                    <div className="dpad">
                        <button className="key dpad-up" onClick={press(KeyCode.UP)}>▲</button>
                        <button className="key dpad-left" onClick={press(KeyCode.LEFT)}>◀</button>
                        <button className="key dpad-right" onClick={press(KeyCode.RIGHT)}>▶</button>
                        <button className="key dpad-down" onClick={press(KeyCode.DOWN)}>▼</button>
                        <div className="dpad-center">REPLAY</div>
                    </div>
                </div>

                <div className="top-right-mods">
                    <button className="key modifier setup" onClick={press(KeyCode.SETUP)}>SETUP</button>
                    <button className="key modifier on" onClick={press(KeyCode.ON)}>ON</button>
                </div>
            </div>

            {/* Row 2: Shortcuts */}
            <div className="row shortcut-row">
                <button className="key shortcut" onClick={press(KeyCode.SHORTCUT1)}>SHORT<br/>CUT 1</button>
                <button className="key shortcut" onClick={press(KeyCode.SHORTCUT2)}>SHORT<br/>CUT 2</button>
                <div className="spacer"></div>
                <button className="key shortcut" onClick={press(KeyCode.ESC)}>ESC</button>
                <button className="key shortcut solve" onClick={press(KeyCode.SOLVE)}>SOLVE</button>
            </div>

            {/* Row 3: Financial Modes */}
            <div className="row fin-row">
                <button className="key fin fin-green" onClick={press(KeyCode.SMPL)}>SMPL</button>
                <button className="key fin fin-green" onClick={press(KeyCode.CMPD)}>CMPD</button>
                <button className="key fin fin-green" onClick={press(KeyCode.CASH)}>CASH</button>
                <button className="key fin fin-green" onClick={press(KeyCode.AMRT)}>AMRT</button>
                <button className="key fin fin-green" onClick={press(KeyCode.COMP)}>COMP</button>
                <button className="key fin fin-green" onClick={press(KeyCode.STAT)}>STAT</button>
            </div>

            {/* Row 4: Financial Modes II & Math */}
            <div className="row fin-row" style={{ marginTop: '12px' }}>
                <div className="key-container">
                    <span className="label-red">A</span>
                    <button className="key fin fin-green" onClick={press(KeyCode.CNVR)}>CNVR</button>
                </div>
                <div className="key-container">
                    <span className="label-red">B</span>
                    <button className="key fin fin-green" onClick={press(KeyCode.COST)}>COST</button>
                </div>
                <div className="key-container">
                    <span className="label-red">C</span>
                    <button className="key fin fin-green" onClick={press(KeyCode.DAYS)}>DAYS</button>
                </div>
                <div className="key-container">
                    <span className="label-red">D</span>
                    <button className="key fin math" onClick={press(KeyCode.E_X)}>e<sup>x</sup></button>
                </div>
                <div className="key-container">
                    <span className="label-red">X</span>
                    <button className="key fin math" onClick={press(KeyCode.TEN_X)}>10<sup>x</sup></button>
                </div>
                <div className="key-container">
                    <span className="label-red">Y</span>
                    <button className="key fin math" onClick={press(KeyCode.CARET)}>^</button>
                </div>
            </div>

            {/* Row 5: Functions */}
            <div className="row func-row" style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                <button className="key func" onClick={press(KeyCode.NEGATIVE)}>(-)</button>
                <button className="key func" onClick={press(KeyCode.RCL)}>RCL</button>
                <button className="key func" onClick={press(KeyCode.LPAREN)}>(</button>
                <button className="key func" onClick={press(KeyCode.RPAREN)}>)</button>
                <button className="key func" onClick={press(KeyCode.CTLG)}>CTLG</button>
                <div className="key-container">
                    <span className="label-red">M</span>
                    <button className="key func" onClick={press(KeyCode.M_PLUS)}>M+</button>
                </div>
            </div>

            {/* Numpad Block */}
            <div className="numpad-grid">
                <button className="key num" onClick={press(KeyCode.NUM_7)}>7</button>
                <button className="key num" onClick={press(KeyCode.NUM_8)}>8</button>
                <button className="key num" onClick={press(KeyCode.NUM_9)}>9</button>
                <button className="key op error" onClick={press(KeyCode.DEL)}>DEL</button>
                <button className="key op error" onClick={press(KeyCode.AC)}>AC</button>

                <button className="key num" onClick={press(KeyCode.NUM_4)}>4</button>
                <button className="key num" onClick={press(KeyCode.NUM_5)}>5</button>
                <button className="key num" onClick={press(KeyCode.NUM_6)}>6</button>
                <button className="key op" onClick={press(KeyCode.MULT)}>×</button>
                <button className="key op" onClick={press(KeyCode.DIV)}>÷</button>

                <button className="key num" onClick={press(KeyCode.NUM_1)}>1</button>
                <button className="key num" onClick={press(KeyCode.NUM_2)}>2</button>
                <button className="key num" onClick={press(KeyCode.NUM_3)}>3</button>
                <button className="key op" onClick={press(KeyCode.PLUS)}>+</button>
                <button className="key op" onClick={press(KeyCode.MINUS)}>-</button>

                <button className="key num" onClick={press(KeyCode.NUM_0)}>0</button>
                <button className="key num" onClick={press(KeyCode.DOT)}>.</button>
                <button className="key op" onClick={press(KeyCode.EXP_10X)}>×10<sup>x</sup></button>
                <button className="key op" onClick={press(KeyCode.ANS)}>Ans</button>
                <button className="key exe" onClick={press(KeyCode.EXE)}>EXE</button>
            </div>
        </div>
    );
};
