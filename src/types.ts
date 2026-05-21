export interface MediaFile {
  id: string;
  file: File;
  url: string;
  type: 'image' | 'video';
  name: string;
  size: number;
}

export interface ViewerState {
  zoom: number;
  panX: number;
  panY: number;
  rotation: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
}
