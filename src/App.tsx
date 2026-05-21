import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Image as ImageIcon, Film, FolderOpen, FileImage } from 'lucide-react';
import { MediaFile, ViewerState } from './types';
import { ImageViewer } from './components/ImageViewer';
import { VideoPlayer } from './components/VideoPlayer';
import { Toolbar } from './components/Toolbar';

export default function App() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  
  // Video State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Image State
  const [viewerState, setViewerState] = useState<ViewerState>({
    zoom: 1, panX: 0, panY: 0, rotation: 0, flipHorizontal: false, flipVertical: false
  });

  // Fullscreen State
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeFile = files[currentIndex] || null;

  // File Handling
  const processFiles = (uploadedFiles: File[]) => {
    const newMediaFiles: MediaFile[] = [];
    
    uploadedFiles.forEach(file => {
      if (file.type.startsWith('image/')) {
        newMediaFiles.push({
          id: Math.random().toString(36).substr(2, 9),
          file, url: URL.createObjectURL(file), type: 'image',
          name: file.name, size: file.size
        });
      } else if (file.type.startsWith('video/')) {
        newMediaFiles.push({
          id: Math.random().toString(36).substr(2, 9),
          file, url: URL.createObjectURL(file), type: 'video',
          name: file.name, size: file.size
        });
      }
    });

    if (newMediaFiles.length > 0) {
      setFiles(prev => [...prev, ...newMediaFiles]);
      if (files.length === 0) {
        setCurrentIndex(0);
      }
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const getFilesFromEntry = (entry: any): Promise<File[]> => {
    return new Promise((resolve) => {
      if (entry.isFile) {
        entry.file((file: File) => resolve([file]));
      } else if (entry.isDirectory) {
        const dirReader = entry.createReader();
        const allFiles: File[] = [];

        const readEntries = () => {
          dirReader.readEntries(async (entries: any[]) => {
            if (entries.length === 0) {
              resolve(allFiles);
            } else {
              const nestedFiles = await Promise.all(entries.map(getFilesFromEntry));
              allFiles.push(...nestedFiles.flat());
              readEntries();
            }
          });
        };
        readEntries();
      } else {
        resolve([]);
      }
    });
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.items) {
      const filePromises: Promise<File[]>[] = [];
      const items = Array.from(e.dataTransfer.items);

      for (const item of items) {
        if (item.kind === 'file') {
          const entry = item.webkitGetAsEntry?.() || (item as any).getAsEntry?.();
          if (entry) {
            filePromises.push(getFilesFromEntry(entry));
          } else {
            // Fallback for browsers that don't support file entries
            const file = item.getAsFile();
            if (file) filePromises.push(Promise.resolve([file]));
          }
        }
      }
      
      const filesArrays = await Promise.all(filePromises);
      const allFiles = filesArrays.flat().filter(f => !!f);
      processFiles(allFiles);
    } else {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  // Nav actions
  const goNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % files.length);
  }, [files.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + files.length) % files.length);
  }, [files.length]);

  const handleRemove = useCallback(() => {
    if (!activeFile) return;
    
    // revoked object url memory management
    URL.revokeObjectURL(activeFile.url);

    setFiles(prev => {
      const updated = prev.filter((_, i) => i !== currentIndex);
      if (updated.length === 0) {
        setCurrentIndex(0);
        return [];
      }
      
      setCurrentIndex(prevIndex => prevIndex >= updated.length ? updated.length - 1 : prevIndex);
      return updated;
    });
  }, [activeFile, currentIndex]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(err => console.error(err));
    } else {
      await document.exitFullscreen().catch(err => console.error(err));
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Keyboard Shortcuts (IrfanView style)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!files.length) return;
      
      switch(e.key) {
        case 'ArrowRight':
          goNext();
          break;
        case 'ArrowLeft':
          goPrev();
          break;
        case ' ': // Space
          if (activeFile?.type === 'video') {
            if (videoRef.current) {
               videoRef.current.paused ? videoRef.current.play() : videoRef.current.pause();
            }
          } else {
            goNext();
          }
          e.preventDefault();
          break;
        case 'Backspace':
          goPrev();
          break;
        case 'f':
        case 'F':
        case 'Enter':
          toggleFullscreen();
          break;
        case 'Delete':
          handleRemove();
          break;
        case '+':
        case '=':
          if (activeFile?.type === 'image') setViewerState(p => ({ ...p, zoom: p.zoom * 1.2 }));
          break;
        case '-':
        case '_':
          if (activeFile?.type === 'image') setViewerState(p => ({ ...p, zoom: p.zoom / 1.2 }));
          break;
        case 'r':
        case 'R':
          if (activeFile?.type === 'image') setViewerState(p => ({ ...p, rotation: (p.rotation + 90) % 360 }));
          break;
        case 'h':
        case 'H':
          if (activeFile?.type === 'image') setViewerState(p => ({ ...p, flipHorizontal: !p.flipHorizontal }));
          break;
        case 'v':
        case 'V':
          if (activeFile?.type === 'image') setViewerState(p => ({ ...p, flipVertical: !p.flipVertical }));
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [files.length, activeFile, goNext, goPrev, handleRemove]);


  return (
    <div 
      className="fixed inset-0 bg-[#0f0f0f] text-white flex flex-col overflow-hidden"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Drop overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-blue-500/20 backdrop-blur-sm border-4 border-blue-500 border-dashed flex items-center justify-center pointer-events-none">
          <div className="text-4xl font-bold font-sans tracking-tight drop-shadow-lg text-white">
            Drop Media Files Here
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {!activeFile ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
          <div className="flex justify-center gap-4 mb-6 text-white/40">
            <ImageIcon className="w-16 h-16" />
            <Film className="w-16 h-16" />
          </div>
          <h2 className="text-3xl font-semibold mb-4 tracking-tight">OmniView Media</h2>
          <p className="text-white/40 text-lg mb-12">
            Drag & Drop files or folders, or choose an option below
          </p>

          <div className="flex gap-6 w-full max-w-xl justify-center">
            <label className="flex-1 flex flex-col items-center p-8 border-2 border-white/10 hover:border-blue-500/50 hover:bg-blue-500/10 border-dashed rounded-3xl cursor-pointer transition-all active:scale-95 group">
              <input 
                type="file" 
                multiple 
                accept="image/*,video/*" 
                onChange={onFileInput} 
                className="hidden" 
              />
              <FileImage className="w-10 h-10 mb-4 text-white/50 group-hover:text-blue-400 transition-colors" />
              <h3 className="text-xl font-medium mb-1">Files</h3>
              <span className="text-sm text-white/40">Open media files</span>
            </label>

            <label className="flex-1 flex flex-col items-center p-8 border-2 border-white/10 hover:border-purple-500/50 hover:bg-purple-500/10 border-dashed rounded-3xl cursor-pointer transition-all active:scale-95 group">
              <input 
                type="file" 
                {...{ webkitdirectory: "", directory: "" } as any}
                multiple 
                onChange={onFileInput} 
                className="hidden" 
              />
              <FolderOpen className="w-10 h-10 mb-4 text-white/50 group-hover:text-purple-400 transition-colors" />
              <h3 className="text-xl font-medium mb-1">Folder</h3>
              <span className="text-sm text-white/40">Load entire folder</span>
            </label>
          </div>
        </div>
      ) : (
        <div className="flex-1 relative bg-black/90 group/viewer">
          {activeFile.type === 'image' ? (
             <ImageViewer 
               file={activeFile} 
               viewerState={viewerState} 
               setViewerState={setViewerState} 
             />
          ) : (
             <VideoPlayer 
               file={activeFile}
               videoRef={videoRef}
               onTimeUpdate={setCurrentTime}
               onDurationChange={setDuration}
               onPlay={() => setIsPlaying(true)}
               onPause={() => setIsPlaying(false)}
               onVolumeChange={(vol, muted) => { setVolume(vol); setIsMuted(muted); }}
             />
          )}

          {/* Controls */}
          <Toolbar 
            file={activeFile}
            filesLength={files.length}
            currentIndex={currentIndex}
            onNext={goNext}
            onPrev={goPrev}
            onRemove={handleRemove}
            
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            onTogglePlay={() => {
              if (videoRef.current) videoRef.current.paused ? videoRef.current.play() : videoRef.current.pause();
            }}
            onSeek={(time) => {
              if (videoRef.current) videoRef.current.currentTime = time;
            }}
            onVolumeChange={(vol) => {
              if (videoRef.current) videoRef.current.volume = vol;
            }}
            onToggleMute={() => {
              if (videoRef.current) videoRef.current.muted = !videoRef.current.muted;
            }}

            viewerState={viewerState}
            setViewerState={setViewerState}

            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
          />

          {/* Top subtle filename bar (IrfanView style title) */}
           <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent opacity-0 group-hover/viewer:opacity-100 transition-opacity flex justify-between items-center z-10 pointer-events-none">
              <span className="text-sm font-medium drop-shadow-md px-2">{activeFile.name}</span>
              {activeFile.type === 'image' && (
                <span className="text-xs text-white/60 drop-shadow-md font-mono">{Math.round(viewerState.zoom * 100)}%</span>
              )}
           </div>
        </div>
      )}
    </div>
  );
}
