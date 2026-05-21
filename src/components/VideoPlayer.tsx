import React, { useEffect, useRef, useState } from 'react';
import { MediaFile } from '../types';

interface VideoPlayerProps {
  file: MediaFile;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onTimeUpdate: (currentTime: number) => void;
  onDurationChange: (duration: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onVolumeChange: (volume: number, muted: boolean) => void;
}

export function VideoPlayer({ 
  file, 
  videoRef, 
  onTimeUpdate, 
  onDurationChange,
  onPlay,
  onPause,
  onVolumeChange
}: VideoPlayerProps) {

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => onTimeUpdate(video.currentTime);
    const handleDurationChange = () => onDurationChange(video.duration);
    const handlePlay = () => onPlay();
    const handlePause = () => onPause();
    const handleVolume = () => onVolumeChange(video.volume, video.muted);

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('volumechange', handleVolume);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('volumechange', handleVolume);
    };
  }, [videoRef, onTimeUpdate, onDurationChange, onPlay, onPause, onVolumeChange]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black">
      <video
        ref={videoRef}
        src={file.url}
        className="max-w-full max-h-full cursor-pointer"
        onClick={togglePlay}
        autoPlay
      />
    </div>
  );
}
