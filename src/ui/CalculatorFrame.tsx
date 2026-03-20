import React, { useState, useEffect } from 'react';
import { FC100V } from '../engine/FC100V';
import { DotMatrixDisplay } from './DotMatrixDisplay';
import { KeyboardGrid } from './KeyboardGrid';
import './CalculatorFrame.css';

interface CalculatorFrameProps {
    engine: FC100V;
}

export const CalculatorFrame: React.FC<CalculatorFrameProps> = ({ engine }) => {
    const [scale, setScale] = useState(1);
    
    useEffect(() => {
        const updateScale = () => {
            const defaultWidth = 380;
            const defaultHeight = 760;
            const padding = 20; // 10px on each side safe area

            const widthRatio = (window.innerWidth - padding) / defaultWidth;
            const heightRatio = (window.innerHeight - padding) / defaultHeight;
            
            // Take the smallest ratio to ensure it always fits securely
            // Max scale 1.1x so it doesn't get ridiculously large on 4K displays
            let newScale = Math.min(widthRatio, heightRatio, 1.1);
            
            // Min scale for incredibly tiny windows
            newScale = Math.max(newScale, 0.4);
            setScale(newScale);
        };

        window.addEventListener('resize', updateScale);
        updateScale(); // Initial execution

        return () => window.removeEventListener('resize', updateScale);
    }, []);

    return (
        <div className="calc-frame">
            <div className="calc-body" style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}>
                <div className="calc-header">
                    <span className="brand">CASIO</span>
                    <span className="model">FC-100V</span>
                </div>
                
                <div className="display-bezel">
                    <DotMatrixDisplay engine={engine} />
                </div>
                
                <div className="keyboard-area">
                    <KeyboardGrid engine={engine} />
                </div>
            </div>
        </div>
    );
};
