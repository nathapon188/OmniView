import React, { useRef, useEffect, useState } from 'react';
import { MediaFile, ViewerState } from '../types';

interface ImageViewerProps {
  file: MediaFile;
  viewerState: ViewerState;
  setViewerState: React.Dispatch<React.SetStateAction<ViewerState>>;
}

export function ImageViewer({ file, viewerState, setViewerState }: ImageViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Reset state on file change
    setViewerState({
      zoom: 1,
      panX: 0,
      panY: 0,
      rotation: 0,
      flipHorizontal: false,
      flipVertical: false,
    });
  }, [file.id, setViewerState]);

  const handleWheel = (e: React.WheelEvent) => {
    // Only zoom if ctrl/cmd is pressed or just scroll? 
    // IrfanView style: scroll up/down actually goes to next/prev image by default, 
    // but many modern viewers zoom on scroll. Let's zoom on scroll.
    const zoomSensitivity = Math.abs(e.deltaY) > 50 ? 0.05 : 0.01;
    const delta = -Math.sign(e.deltaY) * zoomSensitivity * viewerState.zoom;
    
    setViewerState(prev => ({
      ...prev,
      zoom: Math.max(0.05, Math.min(prev.zoom + delta, 50))
    }));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - viewerState.panX, y: e.clientY - viewerState.panY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setViewerState(prev => ({
      ...prev,
      panX: e.clientX - dragStart.x,
      panY: e.clientY - dragStart.y
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const transform = `translate(${viewerState.panX}px, ${viewerState.panY}px) scale(${viewerState.zoom}) rotate(${viewerState.rotation}deg) scaleX(${viewerState.flipHorizontal ? -1 : 1}) scaleY(${viewerState.flipVertical ? -1 : 1})`;

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center cursor-move touch-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <img
        src={file.url}
        alt={file.name}
        className="max-w-full max-h-full object-contain pointer-events-none"
        style={{ 
          transform, 
          transition: isDragging ? 'none' : 'transform 0.1s cubic-bezier(0.2, 0, 0, 1)' 
        }}
      />
    </div>
  );
}
