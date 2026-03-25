'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import StatsOverlay from '@/components/StatsOverlay';
import SplashScreen from '@/components/SplashScreen';

const NovaCanvas   = dynamic(() => import('@/components/NovaCanvas'),   { ssr: false });
const ControlPanel = dynamic(() => import('@/components/ControlPanel'), { ssr: false });

export default function Page() {
  const [showSplash, setShowSplash] = useState(false);

  useEffect(() => {
    if (!sessionStorage.getItem('nova_splash_seen')) {
      setShowSplash(true);
    }
  }, []);

  const handleSplashDone = () => {
    sessionStorage.setItem('nova_splash_seen', '1');
    setShowSplash(false);
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#050508]">
      <NovaCanvas />
      <StatsOverlay />
      <ControlPanel />

      <p className="fixed bottom-4 left-4 text-[10px] text-white/15 pointer-events-none select-none font-mono tracking-wider">
        move mouse to interact · space = pause · r = randomize
      </p>

      {showSplash && <SplashScreen onDone={handleSplashDone} />}
    </main>
  );
}
