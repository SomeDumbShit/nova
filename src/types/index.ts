export type SimMode = 'gravity' | 'vortex' | 'noise' | 'repulsion' | 'flock';
export type VisualMode = 'glow' | 'trails' | 'connections' | 'dots';
export type ColorMode = 'solid' | 'velocity' | 'rainbow' | 'fire' | 'ice';

export interface SimParams {
  mode: SimMode;
  visualMode: VisualMode;
  colorMode: ColorMode;
  particleCount: number;
  speed: number;           // 0.1 – 5.0
  forceStrength: number;   // 0 – 3.0
  mouseRadius: number;     // 50 – 400 px
  particleSize: number;    // 1 – 8
  trailLength: number;     // 0 – 1 (fade alpha per frame)
  baseColor: [number, number, number]; // RGB 0-1
  damping: number;         // 0.90 – 0.99
  gravity: number;         // global downward force 0 – 1
  wrapEdges: boolean;
  paused: boolean;
}

export interface MouseState {
  x: number;
  y: number;
  down: boolean;
  inside: boolean;
}

export interface StatsState {
  fps: number;
  particleCount: number;
  gpuTime: number;
}
