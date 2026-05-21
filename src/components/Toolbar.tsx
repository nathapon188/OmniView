import React, { useState, useEffect } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, 
  Maximize, Minimize, ZoomIn, ZoomOut, RotateCw, 
  FlipHorizontal, FlipVertical, Trash2 
} from 'lucide-react';
import { MediaFile, ViewerState } from '../types';
import { formatTime } from '../utils';

interface ToolbarProps {
  file: MediaFile | null;
  filesLength: number;
  currentIndex: number;
  
  // Navigation
  onNext: () => void;
  onPrev: () => void;
  onRemove: () => void;

  // Video State
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;

  // Image State
  viewerState: ViewerState;
  setViewerState: React.Dispatch<React.SetStateAction<ViewerState>>;

  // Fullscreen
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function Toolbar({
  file, filesLength, currentIndex,
  onNext, onPrev, onRemove,
  isPlaying, currentTime, duration, volume, isMuted,
  onTogglePlay, onSeek, onVolumeChange, onToggleMute,
  viewerState, setViewerState,
  isFullscreen, onToggleFullscreen
}: ToolbarProps) {
  const [isVisible, setIsVisible] = useState(true);

  // Auto-hide toolbar when mouse is idle
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const handleMouseMove = () => {
      setIsVisible(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setIsVisible(false), 3000);
    };

    window.addEventListener('mousemove', handleMouseMove);
    timeout = setTimeout(() => setIsVisible(false), 3000);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, []);

  if (!file) return null;

  const isVideo = file.type === 'video';

  const handleZoomIn = () => setViewerState(p => ({ ...p, zoom: p.zoom * 1.2 }));
  const handleZoomOut = () => setViewerState(p => ({ ...p, zoom: p.zoom / 1.2 }));
  const handleRotate = () => setViewerState(p => ({ ...p, rotation: (p.rotation + 90) % 360 }));
  const handleFlipH = () => setViewerState(p => ({ ...p, flipHorizontal: !p.flipHorizontal }));
  const handleFlipV = () => setViewerState(p => ({ ...p, flipVertical: !p.flipVertical }));
  const handleReset = () => setViewerState(p => ({ ...p, zoom: 1, panX: 0, panY: 0, rotation: 0, flipHorizontal: false, flipVertical: false }));

  return (
    <div 
      className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
      onMouseEnter={() => setIsVisible(true)}
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-2">
        {/* Timeline for video */}
        {isVideo && (
          <div className="flex items-center gap-4 text-white text-xs font-mono">
            <span>{formatTime(currentTime)}</span>
            <input 
              type="range" 
              min={0} 
              max={duration || 1} 
              value={currentTime}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="flex-1 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
            />
            <span>{formatTime(duration)}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-white">
          {/* File Info */}
          <div className="flex items-center gap-4 w-1/3 truncate">
            <span className="truncate font-medium text-sm drop-shadow-md">
              {file.name}
            </span>
            <span className="text-xs text-white/50 bg-white/10 px-2 py-0.5 rounded-full shrink-0">
              {currentIndex + 1} / {filesLength}
            </span>
          </div>

          {/* Core Controls */}
          <div className="flex items-center justify-center gap-6 w-1/3">
            <button onClick={onPrev} className="hover:text-blue-400 transition-colors" title="Previous (Left Arrow)">
              <SkipBack className="w-6 h-6" />
            </button>

            {isVideo ? (
              <button 
                onClick={onTogglePlay} 
                className="w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full transition-colors"
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
              </button>
            ) : (
              <div className="flex items-center gap-4">
                <button onClick={handleZoomOut} className="hover:text-blue-400" title="Zoom Out (-)">
                  <ZoomOut className="w-5 h-5" />
                </button>
                <button onClick={handleReset} className="text-xs font-mono hover:text-blue-400" title="Reset Zoom">
                  {Math.round(viewerState.zoom * 100)}%
                </button>
                <button onClick={handleZoomIn} className="hover:text-blue-400" title="Zoom In (+)">
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>
            )}

            <button onClick={onNext} className="hover:text-blue-400 transition-colors" title="Next (Right Arrow)">
              <SkipForward className="w-6 h-6" />
            </button>
          </div>

          {/* Extra Controls */}
          <div className="flex items-center justify-end w-1/3 gap-4">
             {!isVideo && (
               <>
                 <button onClick={handleRotate} className="hover:text-blue-400" title="Rotate (R)">
                   <RotateCw className="w-5 h-5" />
                 </button>
                 <button onClick={handleFlipH} className="hover:text-blue-400" title="Flip Horizontal (H)">
                   <FlipHorizontal className="w-5 h-5" />
                 </button>
                 <button onClick={handleFlipV} className="hover:text-blue-400" title="Flip Vertical (V)">
                   <FlipVertical className="w-5 h-5" />
                 </button>
               </>
             )}

            {isVideo && (
              <div className="flex items-center gap-2 group">
                <button onClick={onToggleMute} className="hover:text-blue-400">
                  {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input 
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-0 group-hover:w-20 transition-all duration-300 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
                />
              </div>
            )}

            <div className="w-px h-6 bg-white/20 mx-2"></div>
            
            <button onClick={onRemove} className="hover:text-red-400 transition-colors" title="Remove File (Delete)">
              <Trash2 className="w-5 h-5" />
            </button>

            <button onClick={onToggleFullscreen} className="hover:text-blue-400 transition-colors" title="Fullscreen (F)">
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
