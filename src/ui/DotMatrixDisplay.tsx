import React, { useEffect, useState, useRef } from 'react';
import { FC100V } from '../engine/FC100V';
import type { DisplayState } from '../engine/DisplayBuffer';
import './DotMatrixDisplay.css';

interface Props {
    engine: FC100V;
}

export const DotMatrixDisplay: React.FC<Props> = ({ engine }) => {
    const [state, setState] = useState<DisplayState>(engine.display.getState());
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Subscribe to engine display updates
    useEffect(() => {
        const handleUpdate = () => {
            setState(engine.display.getState());
        };
        engine.on('display_update', handleUpdate);
        
        // Setup blinking cursor timer
        const blinkInterval = setInterval(() => {
            engine.display.toggleBlink();
            setState(engine.display.getState());
        }, 500);

        return () => {
            engine.off('display_update', handleUpdate);
            clearInterval(blinkInterval);
        };
    }, [engine]);

    // Canvas render logic
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // High DPI scaling to prevent blurry fonts
        const dpr = window.devicePixelRatio || 1;
        // Keep CSS width to 280x100, but scale internal resolution
        canvas.width = 280 * dpr;
        canvas.height = 100 * dpr;
        ctx.scale(dpr, dpr);

        // Clear display (LCD off color)
        ctx.fillStyle = '#7a9e7f'; // slightly better contrast LCD green
        ctx.fillRect(0, 0, 280, 100);

        // Draw indicators
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 11px monospace';
        if (state.indicators.shift) ctx.fillText('S', 5, 12);
        if (state.indicators.alpha) ctx.fillText('A', 20, 12);
        if (state.indicators.stat) ctx.fillText('STAT', 40, 12);
        if (state.indicators.math) ctx.fillText('Math', 250, 12);

        // Draw text lines
        ctx.font = 'bold 18px "Courier New", monospace';
        
        if (state.indicators.error) {
            ctx.fillText(state.errorMsg || 'ERROR', 10, 40);
            ctx.fillText('[AC]  :Cancel', 10, 60);
            ctx.fillText('[<][>]:Goto', 10, 80);
        } else {
            // Line 0 (Input)
            ctx.fillText(state.lines[0], 10, 35);
            
            // Line 3 (Result, right aligned typically)
            const resWidth = ctx.measureText(state.lines[3]).width;
            ctx.fillText(state.lines[3], 280 - resWidth - 10, 85);
            
            // Draw Cursor
            if (state.cursor.visible && state.cursor.blinkState) {
                const cursorX = 10 + ctx.measureText(state.lines[0].substring(0, state.cursor.col)).width;
                ctx.fillRect(cursorX, 22, 10, 15); // Block cursor
            }
        }

    }, [state]);

    return (
        <div className="display-container">
            <canvas 
                ref={canvasRef} 
                className="lcd-canvas"
                style={{ width: '280px', height: '100px' }}
            />
        </div>
    );
};
