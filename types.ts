export interface MotionStats {
  score: number; // 0 to 1, intensity of motion
  x: number; // 0 to width
  y: number; // 0 to height
}

export interface AudioState {
  isReady: boolean;
  isPlaying: boolean;
}

// Tone.js specific types (simplified for this context)
export interface AudioEngineRef {
  start: () => Promise<void>;
  update: (intensity: number) => void;
  stop: () => void;
}