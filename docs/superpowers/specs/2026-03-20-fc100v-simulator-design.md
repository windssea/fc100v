# Casio FC-100V Simulator Design Document

## 1. Project Context & Goals
**Objective:** Create a browser-based, mobile-responsive simulator for the Casio FC-100V financial calculator.
**Appearance:** Skeuomorphic (pixel-perfect replication of the original hardware).
**Functionality:** Exact replication of the internal state machine, screen rendering, and core financial mathematical formulas.
**MVP Scope:** Build the complete underlying architecture (capable of supporting all 9 modes) but only implement the `COMP` (General Calculation) and `SMPL` (Simple Interest) modes initially to validate the design.

## 2. Architecture Overview
The system employs an **OOP Engine + React View** architecture. This strictly separates the complex state machine (the "hardware") from the visual presentation.

### 2.1 The Engine Core (Pure TypeScript)
The engine acts as the calculator's CPU and RAM. It is entirely independent of React and the DOM.
- **`FC100V` (Main Controller)**: Manages global state, active mode routing, and event emitting.
- **`MemoryManager`**: Handles variables (A, B, C, D, X, Y, M) and answer memory (Ans).
- **`DisplayBuffer`**: A high-level representation of the 31x96 dot matrix screen. It maintains state for indicators (SHIFT, ALPHA, STAT) and a 2D array or string format representing the 4-line LCD.
- **`KeyboardMatrix`**: Maps physical key codes to internal events, handling modifier states (SHIFT/ALPHA).
- **`Mode` Interfaces & Implementations**: 
  - `BaseMode`: Abstract class defining required methods (`onKeyPress`, `renderToBuffer`).
  - `ModeComp`: Implementation for general math.
  - `ModeSmpl`: Implementation for simple interest menus and calculations.

### 2.2 The View Layer (React)
- **`CalculatorFrame`**: Renders the skeuomorphic background image of the FC-100V casing.
- **`KeyboardGrid`**: Absolute-positioned transparent touch areas overlaying the buttons on the background image. Translates user clicks to `engine.pressKey(KeyCode)`.
- **`DotMatrixDisplay`**: Subscribes to the engine's `DisplayBuffer`. Renders the pixels using a `<canvas>` element for performance, accurately drawing the dot-matrix font, blinking cursor, and contrast.

## 3. Data Flow
1. **Input:** User taps a button on the React `KeyboardGrid`.
2. **Translation:** React component calls `engine.pressKey(Scancode.SIN)`.
3. **Processing:** 
   - `KeyboardMatrix` checks for SHIFT/ALPHA states and resolves the final action (e.g., `ACTION_SIN` or `ACTION_ASIN`).
   - The action is routed to the currently active mode (e.g., `ModeComp.handleAction(ACTION_SIN)`).
   - The mode updates its internal input buffer.
4. **Rendering:** 
   - The mode updates the `DisplayBuffer`.
   - Engine emits a standard `display_update` event.
   - React's `useEngineDisplay` hook catches the event, reads the new buffer, and triggers a re-render of the `<canvas>`.

## 4. Error Handling and Precision
- **Mathematical Precision:** To avoid JavaScript floating-point errors (e.g., 0.1 + 0.2), the engine will rely on a high-precision library like `decimal.js` or `big.js` for all core calculations.
- **Error States:** The engine will replicate native Casio error states:
  - `Math ERROR`: Invalid mathematical operations (e.g., divide by zero).
  - `Syntax ERROR`: Malformed input expressions.
  - `Argument ERROR`: Invalid arguments given to specific functions.
- When an error occurs, the Engine locks further input until `AC` or a directional arrow is pressed, exactly as the real hardware does.

## 5. Testing Strategy
- **Engine (Core Logic):** High-coverage unit tests using Jest. The engine can be tested rapidly by feeding it sequences of key codes and asserting the final output in the `DisplayBuffer` or `MemoryManager`. No browser required.
  - *Example:* Test that `pressKey(1) -> pressKey(+) -> pressKey(2) -> pressKey(EXE)` yields `3` in the answer buffer.
- **View (UI):** React Testing Library to verify that the `KeyboardGrid` correctly maps clicks to the right engine methods, and that the `canvas` updates when the engine state changes.
- **Integration:** Automated tests simulating complex financial workflows (e.g., setting principal, interest rate, term, and calculating final amount in SMPL mode) to prevent regressions.

## 6. Development Phasing
1. **Phase 1 (Scaffolding):** Set up React, TypeScript, Vite. Implement the `FC100V` pure TS engine skeleton and the `DisplayBuffer`.
2. **Phase 2 (UI Frame):** Implement the React skeuomorphic shell, get the background graphic, map the invisible `KeyboardGrid`.
3. **Phase 3 (COMP Mode):** Implement basic math, expression parsing, and `decimal.js` integration.
4. **Phase 4 (SMPL Mode):** Implement menu navigation, parameter storage, and simple interest formulas.
5. **Phase 5 (Refinement):** Polish canvas rendering (dot matrix font, contrast, blinking cursors).

*End of Document*
