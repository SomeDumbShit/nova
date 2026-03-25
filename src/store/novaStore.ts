import { create } from 'zustand';
import type { SimParams, StatsState } from '@/types';

interface NovaStore {
  params: SimParams;
  stats: StatsState;
  setParam: <K extends keyof SimParams>(key: K, value: SimParams[K]) => void;
  setStats: (stats: Partial<StatsState>) => void;
  resetParams: () => void;
}

export const DEFAULT_PARAMS: SimParams = {
  mode: 'noise',
  visualMode: 'glow',
  colorMode: 'velocity',
  particleCount: 15_000,
  speed: 1.0,
  forceStrength: 1.5,
  mouseRadius: 150,
  particleSize: 3,
  trailLength: 0.15,
  baseColor: [0.4, 0.7, 1.0],
  damping: 0.96,
  gravity: 0,
  wrapEdges: true,
  paused: false,
};

export const useNovaStore = create<NovaStore>((set) => ({
  params: { ...DEFAULT_PARAMS },
  stats: { fps: 0, particleCount: 0, gpuTime: 0 },

  setParam: (key, value) =>
    set((s) => ({ params: { ...s.params, [key]: value } })),

  setStats: (stats) =>
    set((s) => ({ stats: { ...s.stats, ...stats } })),

  resetParams: () => set({ params: { ...DEFAULT_PARAMS } }),
}));
