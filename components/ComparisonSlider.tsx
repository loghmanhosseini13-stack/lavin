import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Logo } from './Logo';

interface ComparisonSliderProps {
  before: string;
  after: string;
}

export const ComparisonSlider: React.FC<ComparisonSliderProps> = ({ before, after }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const updatePosition = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    setSliderPosition(percentage);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    updatePosition(e.clientX);
  }, [updatePosition]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    isDragging.current = true;
    updatePosition(e.touches[0].clientX);
  }, [updatePosition]);

  useEffect(() => {
    const handleMouseUp = () => {
      isDragging.current = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        updatePosition(e.clientX);
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging.current) {
        updatePosition(e.touches[0].clientX);
      }
    };

    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchend', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [updatePosition]);

  return (
    <div 
      ref={containerRef}
      className="relative w-full max-w-full max-h-[80vh] select-none overflow-hidden rounded-lg shadow-2xl shadow-black/50 group cursor-ew-resize bg-slate-900"
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {/* After Image (Background - Full View) - Layer 1 */}
      <img 
        src={after} 
        alt="After Design" 
        className="block w-full h-full object-contain max-h-[80vh] pointer-events-none select-none relative z-0" 
        draggable={false}
      />

      {/* Watermark - Attached to After Image - Layer 2 */}
      <div className="absolute bottom-4 left-4 z-10 bg-white/90 backdrop-blur px-2 py-1 rounded-lg shadow-lg pointer-events-none">
         <Logo className="h-5 w-auto" />
      </div>

      {/* Before Image (Foreground - Clipped View) - Layer 3 */}
      <img 
        src={before} 
        alt="Before Design" 
        className="absolute top-0 left-0 w-full h-full object-contain max-h-[80vh] pointer-events-none select-none z-20"
        draggable={false}
        style={{ 
          clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` 
        }}
      />

      {/* Slider Handle Line - Layer 4 */}
      <div 
        className="absolute inset-y-0 w-1 bg-white/80 backdrop-blur-md z-30 pointer-events-none shadow-[0_0_15px_rgba(0,0,0,0.5)]"
        style={{ left: `${sliderPosition}%` }}
      >
        {/* Handle Circle */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-xl flex items-center justify-center border border-slate-200">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-600" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1z" clipRule="evenodd" />
            <path d="M4 10l3-3v6l-3-3zM16 10l-3-3v6l3-3z" />
          </svg>
        </div>
      </div>
      
      {/* Labels */}
      <div className={`absolute top-4 left-4 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-2 py-1 rounded pointer-events-none transition-opacity duration-300 z-30 ${sliderPosition < 10 ? 'opacity-0' : 'opacity-100'}`}>
        قبل (اصلی)
      </div>
      <div className={`absolute top-4 right-4 bg-amber-600/90 backdrop-blur-sm text-white text-xs font-bold px-2 py-1 rounded pointer-events-none transition-opacity duration-300 z-30 ${sliderPosition > 90 ? 'opacity-0' : 'opacity-100'}`}>
        بعد (تغییر یافته)
      </div>
    </div>
  );
};