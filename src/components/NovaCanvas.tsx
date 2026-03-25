'use client';

import { useEffect, useRef, useCallback } from 'react';
import { NovaRenderer } from '@/lib/renderer';
import { ParticleSimulation } from '@/lib/simulation';
import { useNovaStore } from '@/store/novaStore';
import type { MouseState } from '@/types';

export default function NovaCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<NovaRenderer | null>(null);
  const simRef = useRef<ParticleSimulation | null>(null);
  const mouseRef = useRef<MouseState>({ x: 0, y: 0, down: false, inside: false });
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const fpsCounterRef = useRef({ frames: 0, last: 0 });

  const paramsRef = useRef(useNovaStore.getState().params);
  const setStats = useNovaStore((s) => s.setStats);

  // Keep paramsRef in sync without re-mounting the loop
  useEffect(() => {
    return useNovaStore.subscribe((state) => {
      paramsRef.current = state.params;
    });
  }, []);

  const loop = useCallback((now: number) => {
    rafRef.current = requestAnimationFrame(loop);
    const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
    lastTimeRef.current = now;

    const sim = simRef.current;
    const renderer = rendererRef.current;
    const params = paramsRef.current;
    if (!sim || !renderer) return;

    // Sync count if changed
    if (sim.count !== params.particleCount) {
      sim.setCount(params.particleCount, params);
    }

    sim.update(dt, params, mouseRef.current);

    // Update velocity colors every frame if needed
    if (params.colorMode === 'velocity') {
      sim.updateColors(params);
    }

    renderer.render(sim, params.visualMode, params.trailLength);

    // FPS
    const fc = fpsCounterRef.current;
    fc.frames++;
    if (now - fc.last >= 500) {
      const fps = Math.round(fc.frames / ((now - fc.last) / 1000));
      setStats({ fps, particleCount: sim.count });
      fc.frames = 0;
      fc.last = now;
    }
  }, [setStats]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new NovaRenderer(canvas);
    const sim = new ParticleSimulation();

    rendererRef.current = renderer;
    simRef.current = sim;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.resize(w, h);
      sim.resize(w, h);
    };

    resize();
    const params = paramsRef.current;
    sim.spawn(params.particleCount, params.baseColor, params.particleSize);

    lastTimeRef.current = performance.now();
    fpsCounterRef.current = { frames: 0, last: performance.now() };
    rafRef.current = requestAnimationFrame(loop);

    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [loop]);

  // Mouse/touch events
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    mouseRef.current.x = e.clientX;
    mouseRef.current.y = e.clientY;
  }, []);

  const handleMouseDown = useCallback(() => {
    mouseRef.current.down = true;
  }, []);

  const handleMouseUp = useCallback(() => {
    mouseRef.current.down = false;
  }, []);

  const handleMouseEnter = useCallback(() => {
    mouseRef.current.inside = true;
  }, []);

  const handleMouseLeave = useCallback(() => {
    mouseRef.current.inside = false;
    mouseRef.current.down = false;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const t = e.touches[0];
    mouseRef.current.x = t.clientX;
    mouseRef.current.y = t.clientY;
    mouseRef.current.inside = true;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    mouseRef.current.x = t.clientX;
    mouseRef.current.y = t.clientY;
    mouseRef.current.inside = true;
    mouseRef.current.down = true;
  }, []);

  const handleTouchEnd = useCallback(() => {
    mouseRef.current.inside = false;
    mouseRef.current.down = false;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full touch-none"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    />
  );
}
