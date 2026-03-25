export type SimMode =
  | 'gravity' | 'vortex' | 'noise' | 'repulsion' | 'flock'
  | 'orbit' | 'blackhole' | 'waveform';

export type VisualMode = 'glow' | 'trails' | 'connections' | 'dots';

export type ColorMode =
  | 'solid' | 'velocity' | 'rainbow' | 'fire' | 'ice'
  | 'aurora' | 'ocean' | 'lava' | 'matrix' | 'neon';

export interface SimParams {
  mode: SimMode;
  visualMode: VisualMode;
  colorMode: ColorMode;
  particleCount: number;
  speed: number;           // 0.1 – 5.0
  forceStrength: number;   // 0 – 3.0
  mouseRadius: number;     // 50 – 400 px
  particleSize: number;    // 1 – 8
  sizeVariance: number;    // 0 – 1  (spread in particle sizes)
  particleOpacity: number; // 0.1 – 1.0
  trailLength: number;     // 0.02 – 0.5 (fade alpha)
  baseColor: [number, number, number]; // RGB 0-1, used in solid mode
  bgBrightness: number;    // 0 – 0.2  (0 = pure black)
  damping: number;         // 0.90 – 0.99
  gravity: number;         // 0 – 1
  turbulence: number;      // 0 – 2  (random jitter per frame)
  connectionRadius: number;// 50 – 250 px (mesh mode)
  wrapEdges: boolean;
  paused: boolean;
  showMouseCircle: boolean;
  clickExplode: boolean;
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

export interface Preset {
  name: string;
  emoji: string;
  params: Partial<SimParams>;
}
