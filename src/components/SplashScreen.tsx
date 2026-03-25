'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface Props {
  onDone: () => void;
}

const LETTERS = ['N', 'O', 'V', 'A'];

export default function SplashScreen({ onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  // Particle background
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    interface Dot {
      x: number; y: number;
      vx: number; vy: number;
      r: number; a: number;
    }

    const dots: Dot[] = Array.from({ length: 140 }, () => ({
      x:  Math.random() * canvas.width,
      y:  Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r:  Math.random() * 1.5 + 0.4,
      a:  Math.random() * 0.35 + 0.07,
    }));

    // Clear once with solid background
    ctx.fillStyle = '#050508';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let raf: number;
    const draw = () => {
      const W = canvas.width, H = canvas.height;
      ctx.fillStyle = 'rgba(5,5,8,0.18)';
      ctx.fillRect(0, 0, W, H);

      for (const d of dots) {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0) d.x += W; if (d.x > W) d.x -= W;
        if (d.y < 0) d.y += H; if (d.y > H) d.y -= H;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(130,120,255,${d.a})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Auto-progress + dismiss
  const dismiss = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    setTimeout(onDone, 550);
  }, [onDone]);

  useEffect(() => {
    let raf: number;
    let start: number | null = null;
    const DURATION = 3200;

    const tick = (now: number) => {
      if (start === null) start = now;
      const p = Math.min((now - start) / DURATION, 1);
      setProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(dismiss, 150);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dismiss]);

  // Skip on click / keypress
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dismiss]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center cursor-pointer select-none transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={dismiss}
    >
      {/* Particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-7 px-8">
        {/* Logo */}
        <div className="flex gap-2 sm:gap-4">
          {LETTERS.map((letter, i) => (
            <span
              key={letter}
              className="nova-splash-letter text-[64px] sm:text-[100px] font-black text-white leading-none"
              style={{ animationDelay: `${i * 0.14}s` }}
            >
              {letter}
            </span>
          ))}
        </div>

        {/* Subtitle */}
        <div className="nova-splash-sub flex flex-col items-center gap-1.5">
          <p className="text-white/55 text-sm sm:text-base tracking-[0.3em] uppercase font-light">
            Interactive Particle Universe
          </p>
          <div className="flex items-center gap-2 text-[11px] text-white/25 font-mono">
            <span>WebGL</span>
            <span className="text-white/15">·</span>
            <span>60 000 particles</span>
            <span className="text-white/15">·</span>
            <span>by sdsoff</span>
          </div>
        </div>

        {/* Progress */}
        <div className="nova-splash-bar flex flex-col items-center gap-2">
          <div className="w-40 sm:w-56 h-px bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-400 to-violet-400 rounded-full"
              style={{ width: `${progress * 100}%`, transition: 'width 100ms linear' }}
            />
          </div>
          <p className="text-white/18 text-[10px] font-mono tracking-wider">
            {progress < 1 ? 'click to skip' : 'entering…'}
          </p>
        </div>
      </div>
    </div>
  );
}
