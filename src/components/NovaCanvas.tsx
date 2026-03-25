'use client';

import { useEffect, useRef, useCallback } from 'react';
import { NovaRenderer } from '@/lib/renderer';
import { ParticleSimulation } from '@/lib/simulation';
import { useNovaStore } from '@/store/novaStore';
import type { MouseState } from '@/types';

export default function NovaCanvas() {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const rendererRef  = useRef<NovaRenderer | null>(null);
  const simRef       = useRef<ParticleSimulation | null>(null);
  const mouseRef     = useRef<MouseState>({ x: 0, y: 0, down: false, inside: false });
  const rafRef       = useRef<number>(0);
  const lastTimeRef  = useRef<number>(0);
  const fpsRef       = useRef({ frames: 0, last: 0 });
  const paramsRef    = useRef(useNovaStore.getState().params);
  const setStats     = useNovaStore((s) => s.setStats);

  // ── Sync paramsRef + apply immediate sim-level side-effects on change ───────
  useEffect(() => {
    let prev = paramsRef.current;
    return useNovaStore.subscribe((state) => {
      const cur = state.params;
      const sim = simRef.current;

      if (sim) {
        // Color mode or base color changed → recompute all colors
        if (cur.colorMode !== prev.colorMode || cur.baseColor !== prev.baseColor || cur.particleOpacity !== prev.particleOpacity) {
          sim.updateColors(cur);
        }
        // Size changed → recompute all sizes
        if (cur.particleSize !== prev.particleSize || cur.sizeVariance !== prev.sizeVariance) {
          sim.updateSizes(cur);
        }
      }

      paramsRef.current = cur;
      prev = cur;
    });
  }, []);

  // ── RAF loop ─────────────────────────────────────────────────────────────────
  const loop = useCallback((now: number) => {
    rafRef.current = requestAnimationFrame(loop);
    const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = now;

    const sim = simRef.current;
    const renderer = rendererRef.current;
    const params = paramsRef.current;
    if (!sim || !renderer) return;

    // Sync count
    if (sim.count !== params.particleCount) {
      sim.setCount(params.particleCount, params);
    }

    sim.update(dt, params, mouseRef.current);

    // Velocity color requires per-frame update
    if (params.colorMode === 'velocity') {
      sim.updateColors(params);
    }

    renderer.render(sim, params, mouseRef.current);

    // FPS
    const fc = fpsRef.current;
    fc.frames++;
    if (now - fc.last >= 500) {
      setStats({ fps: Math.round(fc.frames / ((now - fc.last) / 1000)), particleCount: sim.count });
      fc.frames = 0;
      fc.last = now;
    }
  }, [setStats]);

  // ── Mount ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new NovaRenderer(canvas);
    const sim      = new ParticleSimulation();
    rendererRef.current = renderer;
    simRef.current      = sim;

    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.resize(w, h);
      sim.resize(w, h);
    };
    resize();

    // On mobile, reduce default particle count to keep 60fps
    const store = useNovaStore.getState();
    const isMobile = window.innerWidth < 768;
    if (isMobile && store.params.particleCount > 8000) {
      store.setParam('particleCount', 8000);
    }

    const params = paramsRef.current;
    sim.spawn(params.particleCount, params);

    lastTimeRef.current = performance.now();
    fpsRef.current = { frames: 0, last: performance.now() };
    rafRef.current = requestAnimationFrame(loop);

    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [loop]);

  // ── Keyboard shortcuts ───────────────────────────────────────────────────────
  useEffect(() => {
    const SIM_MODES = ['noise', 'gravity', 'vortex', 'repulsion', 'flock', 'orbit', 'blackhole', 'waveform'] as const;
    const VISUAL_MODES = ['glow', 'trails', 'connections', 'dots'] as const;

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return; // don't intercept slider input
      const { setParam, params } = useNovaStore.getState();

      switch (e.key) {
        case ' ':
          e.preventDefault();
          setParam('paused', !params.paused);
          break;
        case 'r': case 'R':
          simRef.current?.randomize(params);
          break;
        case 'e': case 'E':
          simRef.current?.explode(mouseRef.current.x, mouseRef.current.y, params);
          break;
        case 'g': case 'G': setParam('visualMode', 'glow'); break;
        case 't': case 'T': setParam('visualMode', 'trails'); break;
        case 'm': case 'M': setParam('visualMode', 'connections'); break;
        case 'd': case 'D': setParam('visualMode', 'dots'); break;
        case 'ArrowUp':
          e.preventDefault();
          setParam('speed', Math.min(params.speed + 0.2, 5));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setParam('speed', Math.max(params.speed - 0.2, 0.1));
          break;
        default: {
          const n = parseInt(e.key, 10);
          if (n >= 1 && n <= SIM_MODES.length) setParam('mode', SIM_MODES[n - 1]);
          break;
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── Mouse / Touch ─────────────────────────────────────────────────────────────
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    mouseRef.current.x = e.clientX;
    mouseRef.current.y = e.clientY;
  }, []);
  const handleMouseDown = useCallback(() => { mouseRef.current.down = true; }, []);
  const handleMouseUp   = useCallback(() => { mouseRef.current.down = false; }, []);
  const handleEnter     = useCallback(() => { mouseRef.current.inside = true; }, []);
  const handleLeave     = useCallback(() => {
    mouseRef.current.inside = false;
    mouseRef.current.down   = false;
  }, []);

  const handleClick = useCallback((e: React.MouseEvent) => {
    const { params } = useNovaStore.getState();
    if (params.clickExplode) {
      simRef.current?.explode(e.clientX, e.clientY, params);
    }
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    mouseRef.current.x = t.clientX;
    mouseRef.current.y = t.clientY;
    mouseRef.current.inside = true;
    mouseRef.current.down   = true;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const t = e.touches[0];
    mouseRef.current.x = t.clientX;
    mouseRef.current.y = t.clientY;
  }, []);

  const handleTouchEnd = useCallback(() => {
    mouseRef.current.inside = false;
    mouseRef.current.down   = false;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full touch-none"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    />
  );
}
