import dynamic from 'next/dynamic';
import StatsOverlay from '@/components/StatsOverlay';

// NovaCanvas and ControlPanel use WebGL/browser APIs — must be client-only
const NovaCanvas = dynamic(() => import('@/components/NovaCanvas'), { ssr: false });
const ControlPanel = dynamic(() => import('@/components/ControlPanel'), { ssr: false });

export default function Page() {
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#050508]">
      <NovaCanvas />
      <StatsOverlay />
      <ControlPanel />

      {/* Hint */}
      <p className="fixed bottom-4 left-4 text-[11px] text-white/20 pointer-events-none select-none font-mono">
        move mouse to interact
      </p>
    </main>
  );
}
