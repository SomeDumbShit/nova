import { create } from 'zustand';
import type { SimParams, StatsState, Preset } from '@/types';

// ── Presets ───────────────────────────────────────────────────────────────────

export const PRESETS: Preset[] = [
  {
    name: 'Nebula',
    emoji: '🌌',
    params: {
      mode: 'noise', visualMode: 'glow', colorMode: 'aurora',
      particleCount: 22000, speed: 0.9, turbulence: 0.2,
      bgBrightness: 0.04, particleOpacity: 0.8, particleSize: 2.5,
    },
  },
  {
    name: 'Solar Wind',
    emoji: '☀️',
    params: {
      mode: 'vortex', visualMode: 'trails', colorMode: 'fire',
      speed: 2.5, trailLength: 0.12, bgBrightness: 0.03,
      forceStrength: 2, particleOpacity: 0.9,
    },
  },
  {
    name: 'Matrix',
    emoji: '💚',
    params: {
      mode: 'noise', visualMode: 'connections', colorMode: 'matrix',
      particleCount: 7000, connectionRadius: 80, bgBrightness: 0,
      speed: 0.7, particleOpacity: 0.85,
    },
  },
  {
    name: 'Supernova',
    emoji: '💥',
    params: {
      mode: 'blackhole', visualMode: 'glow', colorMode: 'rainbow',
      particleCount: 30000, speed: 3, forceStrength: 2.5,
      particleSize: 2, bgBrightness: 0.02,
    },
  },
  {
    name: 'Deep Sea',
    emoji: '🌊',
    params: {
      mode: 'flock', visualMode: 'glow', colorMode: 'ocean',
      speed: 0.6, damping: 0.97, turbulence: 0.1,
      particleSize: 3, bgBrightness: 0.03,
    },
  },
  {
    name: 'Fireflies',
    emoji: '✨',
    params: {
      mode: 'repulsion', visualMode: 'dots', colorMode: 'neon',
      particleCount: 4000, particleSize: 2.5, speed: 0.8,
      bgBrightness: 0, sizeVariance: 0.8,
    },
  },
  {
    name: 'Galaxy',
    emoji: '🌀',
    params: {
      mode: 'orbit', visualMode: 'trails', colorMode: 'rainbow',
      trailLength: 0.08, speed: 1.5, forceStrength: 2,
      bgBrightness: 0.02, particleOpacity: 0.9,
    },
  },
  {
    name: 'Blizzard',
    emoji: '❄️',
    params: {
      mode: 'noise', visualMode: 'trails', colorMode: 'ice',
      turbulence: 1.5, speed: 2, gravity: 0.4,
      trailLength: 0.18, bgBrightness: 0.03,
    },
  },
  {
    name: 'Waveform',
    emoji: '〰️',
    params: {
      mode: 'waveform', visualMode: 'glow', colorMode: 'neon',
      particleCount: 18000, speed: 1.2, damping: 0.92,
      particleSize: 2, bgBrightness: 0,
    },
  },
  {
    name: 'Dark Matter',
    emoji: '🕳️',
    params: {
      mode: 'gravity', visualMode: 'trails', colorMode: 'velocity',
      particleCount: 25000, speed: 1.5, trailLength: 0.06,
      bgBrightness: 0, damping: 0.99, particleOpacity: 0.7,
    },
  },
];

// ── Default params ────────────────────────────────────────────────────────────

export const DEFAULT_PARAMS: SimParams = {
  mode: 'noise',
  visualMode: 'glow',
  colorMode: 'velocity',
  particleCount: 15_000,
  speed: 1.0,
  forceStrength: 1.5,
  mouseRadius: 150,
  particleSize: 3,
  sizeVariance: 0.5,
  particleOpacity: 0.9,
  trailLength: 0.15,
  baseColor: [0.4, 0.7, 1.0],
  bgBrightness: 0.1,
  damping: 0.96,
  gravity: 0,
  turbulence: 0,
  connectionRadius: 80,
  wrapEdges: true,
  paused: false,
  showMouseCircle: true,
  clickExplode: true,
};

// ── Store ─────────────────────────────────────────────────────────────────────

interface NovaStore {
  params: SimParams;
  stats: StatsState;
  setParam: <K extends keyof SimParams>(key: K, value: SimParams[K]) => void;
  setStats: (stats: Partial<StatsState>) => void;
  applyPreset: (preset: Preset) => void;
  resetParams: () => void;
}

export const useNovaStore = create<NovaStore>((set) => ({
  params: { ...DEFAULT_PARAMS },
  stats:  { fps: 0, particleCount: 0, gpuTime: 0 },

  setParam: (key, value) =>
    set((s) => ({ params: { ...s.params, [key]: value } })),

  setStats: (stats) =>
    set((s) => ({ stats: { ...s.stats, ...stats } })),

  applyPreset: (preset) =>
    set((s) => ({ params: { ...s.params, ...preset.params } })),

  resetParams: () => set({ params: { ...DEFAULT_PARAMS } }),
}));
