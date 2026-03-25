'use client';

import { useNovaStore } from '@/store/novaStore';

export default function StatsOverlay() {
  const { fps, particleCount } = useNovaStore((s) => s.stats);

  return (
    <div className="fixed top-3 left-3 flex gap-3 text-[11px] font-mono text-white/40 pointer-events-none select-none">
      <span>{fps} fps</span>
      <span>{particleCount.toLocaleString()} particles</span>
    </div>
  );
}
