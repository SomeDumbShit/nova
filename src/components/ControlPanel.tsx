'use client';

import { useState } from 'react';
import { useNovaStore, PRESETS } from '@/store/novaStore';
import type { SimMode, VisualMode, ColorMode } from '@/types';

// ── Mode definitions ──────────────────────────────────────────────────────────

const SIM_MODES: { key: SimMode; label: string; icon: string; tip: string }[] = [
  { key: 'noise',     label: 'Flow',      icon: '🌊', tip: 'Perlin flow field' },
  { key: 'gravity',   label: 'Gravity',   icon: '🌍', tip: 'Mouse attracts particles' },
  { key: 'vortex',    label: 'Vortex',    icon: '🌀', tip: 'Swirling tornado around cursor' },
  { key: 'repulsion', label: 'Repulse',   icon: '💥', tip: 'Push particles away' },
  { key: 'flock',     label: 'Flock',     icon: '🐦', tip: 'Boids-style swarming' },
  { key: 'orbit',     label: 'Orbit',     icon: '🪐', tip: 'Particles orbit cursor' },
  { key: 'blackhole', label: 'Black Hole',icon: '🕳️', tip: 'Extreme gravity sink' },
  { key: 'waveform',  label: 'Wave',      icon: '〰️', tip: 'Sine wave formation' },
];

const VISUAL_MODES: { key: VisualMode; label: string; icon: string }[] = [
  { key: 'glow',        label: 'Glow',     icon: '✨' },
  { key: 'trails',      label: 'Trails',   icon: '🌠' },
  { key: 'connections', label: 'Mesh',     icon: '🕸️' },
  { key: 'dots',        label: 'Dots',     icon: '⚪' },
];

const COLOR_MODES: { key: ColorMode; label: string; swatch: string }[] = [
  { key: 'velocity', label: 'Velocity', swatch: 'from-blue-500 to-red-500' },
  { key: 'rainbow',  label: 'Rainbow',  swatch: 'from-red-500 via-green-400 to-blue-500' },
  { key: 'aurora',   label: 'Aurora',   swatch: 'from-green-400 to-purple-500' },
  { key: 'fire',     label: 'Fire',     swatch: 'from-yellow-400 to-red-600' },
  { key: 'ice',      label: 'Ice',      swatch: 'from-cyan-300 to-blue-600' },
  { key: 'ocean',    label: 'Ocean',    swatch: 'from-cyan-400 to-blue-800' },
  { key: 'lava',     label: 'Lava',     swatch: 'from-orange-400 to-red-900' },
  { key: 'matrix',   label: 'Matrix',   swatch: 'from-green-900 to-green-400' },
  { key: 'neon',     label: 'Neon',     swatch: 'from-pink-500 to-cyan-400' },
  { key: 'solid',    label: 'Solid',    swatch: 'from-white to-gray-400' },
];

type Tab = 'physics' | 'visual' | 'presets' | 'help';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'physics', icon: '⚡', label: 'Physics' },
  { id: 'visual',  icon: '✨', label: 'Visual'  },
  { id: 'presets', icon: '🎭', label: 'Presets' },
  { id: 'help',    icon: '?',  label: 'Help'    },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function Chip({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
        active
          ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
          : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80'
      }`}
    >
      {children}
    </button>
  );
}

function Slider({
  label, value, min, max, step, onChange, format,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-[11px]">
        <span className="text-white/40">{label}</span>
        <span className="text-white/70 font-mono tabular-nums">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nova-slider w-full"
      />
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-white/40">{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 ${value ? 'bg-indigo-500' : 'bg-white/10'}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] text-white/30 uppercase tracking-widest font-medium">{title}</p>
      {children}
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

function PhysicsTab() {
  const { params, setParam } = useNovaStore();
  return (
    <div className="space-y-5">
      <Section title="Simulation Mode">
        <div className="grid grid-cols-2 gap-1.5">
          {SIM_MODES.map(({ key, label, icon, tip }) => (
            <button
              key={key}
              title={tip}
              onClick={() => setParam('mode', key)}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium transition-all text-left ${
                params.mode === key
                  ? 'bg-indigo-500 text-white'
                  : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80'
              }`}
            >
              <span>{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Dynamics">
        <Slider label="Speed" value={params.speed} min={0.1} max={5} step={0.1}
          onChange={(v) => setParam('speed', v)} format={(v) => v.toFixed(1)} />
        <Slider label="Force Strength" value={params.forceStrength} min={0} max={3} step={0.1}
          onChange={(v) => setParam('forceStrength', v)} format={(v) => v.toFixed(1)} />
        <Slider label="Mouse Radius" value={params.mouseRadius} min={50} max={400} step={10}
          onChange={(v) => setParam('mouseRadius', v)} format={(v) => `${v}px`} />
        <Slider label="Turbulence" value={params.turbulence} min={0} max={2} step={0.05}
          onChange={(v) => setParam('turbulence', v)} format={(v) => v.toFixed(2)} />
        <Slider label="Damping" value={params.damping} min={0.9} max={0.99} step={0.005}
          onChange={(v) => setParam('damping', v)} format={(v) => v.toFixed(3)} />
        <Slider label="Gravity" value={params.gravity} min={0} max={1} step={0.05}
          onChange={(v) => setParam('gravity', v)} format={(v) => v.toFixed(2)} />
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Boundary">
        <Toggle label="Wrap Edges" value={params.wrapEdges} onChange={(v) => setParam('wrapEdges', v)} />
        <Toggle label="Paused" value={params.paused} onChange={(v) => setParam('paused', v)} />
      </Section>
    </div>
  );
}

function VisualTab() {
  const { params, setParam } = useNovaStore();
  return (
    <div className="space-y-5">
      <Section title="Visual Mode">
        <div className="grid grid-cols-2 gap-1.5">
          {VISUAL_MODES.map(({ key, label, icon }) => (
            <Chip key={key} active={params.visualMode === key} onClick={() => setParam('visualMode', key)}>
              {icon} {label}
            </Chip>
          ))}
        </div>
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Color">
        <div className="grid grid-cols-2 gap-1.5">
          {COLOR_MODES.map(({ key, label, swatch }) => (
            <button
              key={key}
              onClick={() => setParam('colorMode', key)}
              className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition-all ${
                params.colorMode === key
                  ? 'bg-white/15 text-white ring-1 ring-white/20'
                  : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80'
              }`}
            >
              <span className={`w-5 h-2.5 rounded-sm bg-gradient-to-r ${swatch} flex-shrink-0`} />
              {label}
            </button>
          ))}
        </div>

        {params.colorMode === 'solid' && (
          <div className="mt-2">
            <p className="text-[11px] text-white/40 mb-1.5">Base Color</p>
            <input
              type="color"
              value={rgbToHex(params.baseColor)}
              onChange={(e) => setParam('baseColor', hexToRgb(e.target.value))}
              className="w-full h-8 rounded cursor-pointer bg-transparent border border-white/10"
            />
          </div>
        )}
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Particles">
        <Slider label="Count" value={params.particleCount} min={1000} max={60000} step={1000}
          onChange={(v) => setParam('particleCount', v)} format={(v) => v.toLocaleString()} />
        <Slider label="Size" value={params.particleSize} min={1} max={8} step={0.5}
          onChange={(v) => setParam('particleSize', v)} format={(v) => v.toFixed(1)} />
        <Slider label="Size Variance" value={params.sizeVariance} min={0} max={1} step={0.05}
          onChange={(v) => setParam('sizeVariance', v)} format={(v) => v.toFixed(2)} />
        <Slider label="Opacity" value={params.particleOpacity} min={0.1} max={1} step={0.05}
          onChange={(v) => setParam('particleOpacity', v)} format={(v) => v.toFixed(2)} />
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Rendering">
        <Slider label="Background" value={params.bgBrightness} min={0} max={0.2} step={0.005}
          onChange={(v) => setParam('bgBrightness', v)} format={(v) => v.toFixed(3)} />
        {params.visualMode === 'trails' && (
          <Slider label="Trail Fade" value={params.trailLength} min={0.02} max={0.5} step={0.01}
            onChange={(v) => setParam('trailLength', v)} format={(v) => v.toFixed(2)} />
        )}
        {params.visualMode === 'connections' && (
          <Slider label="Connect Radius" value={params.connectionRadius} min={40} max={250} step={5}
            onChange={(v) => setParam('connectionRadius', v)} format={(v) => `${v}px`} />
        )}
        <Toggle label="Mouse Circle" value={params.showMouseCircle} onChange={(v) => setParam('showMouseCircle', v)} />
        <Toggle label="Click to Explode" value={params.clickExplode} onChange={(v) => setParam('clickExplode', v)} />
      </Section>
    </div>
  );
}

function PresetsTab() {
  const { applyPreset } = useNovaStore();
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-white/30 mb-3">Tap a preset to apply instantly</p>
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => applyPreset(preset)}
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all hover:scale-105 active:scale-95"
          >
            <span className="text-2xl">{preset.emoji}</span>
            <span className="text-[11px] text-white/70 font-medium">{preset.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function HelpTab() {
  const handleExport = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'nova-export.png';
    a.click();
  };

  const shortcuts = [
    { key: 'Space',     action: 'Pause / Resume'       },
    { key: 'R',         action: 'Randomize positions'  },
    { key: 'E',         action: 'Explode at cursor'    },
    { key: '1 – 8',     action: 'Switch sim mode'      },
    { key: 'G',         action: 'Glow visual'          },
    { key: 'T',         action: 'Trails visual'        },
    { key: 'M',         action: 'Mesh visual'          },
    { key: 'D',         action: 'Dots visual'          },
    { key: '↑ / ↓',    action: 'Speed up / down'      },
  ];

  return (
    <div className="space-y-5">
      <Section title="Keyboard Shortcuts">
        <div className="space-y-1.5">
          {shortcuts.map(({ key, action }) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-white/80 font-mono text-[10px]">
                {key}
              </code>
              <span className="text-white/40">{action}</span>
            </div>
          ))}
        </div>
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Interaction">
        <p className="text-[11px] text-white/40 leading-relaxed">
          Move your mouse over the canvas to interact with particles.
          The effect depends on the active simulation mode.
          Click anywhere to trigger an explosion (if enabled).
        </p>
      </Section>

      <div className="border-t border-white/[0.06]" />

      <Section title="Export">
        <button
          onClick={handleExport}
          className="w-full py-2 rounded-lg text-xs text-white bg-indigo-600 hover:bg-indigo-500 transition-colors font-medium"
        >
          📸 Export PNG Snapshot
        </button>
      </Section>

      <div className="border-t border-white/[0.06]" />

      <p className="text-[10px] text-white/20 text-center">
        NOVA · WebGL Particle Universe<br />
        <span className="text-white/15">by sdsoff</span>
      </p>
    </div>
  );
}

// ── Main panel ────────────────────────────────────────────────────────────────

export default function ControlPanel() {
  const [open, setOpen] = useState(false);
  const [tab,  setTab]  = useState<Tab>('physics');
  const { resetParams } = useNovaStore();

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-4 right-4 z-50 w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/50 flex items-center justify-center transition-all hover:scale-110 active:scale-95"
        title="Toggle controls"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {open
            ? <path d="M6 18L18 6M6 6l12 12" />
            : <><path d="M12 5v14M5 12h14" /></>
          }
        </svg>
      </button>

      {/* Backdrop (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Panel */}
      <aside
        className={`fixed right-0 top-0 h-full w-72 bg-[#0a0a0f]/90 backdrop-blur-lg border-l border-white/[0.08] z-40 flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <span className="text-white font-bold tracking-[0.2em] text-sm">NOVA</span>
            <span className="text-[9px] text-white/20 font-mono uppercase tracking-wider">controls</span>
          </div>
          <button
            onClick={resetParams}
            className="text-[10px] text-white/30 hover:text-white/60 transition-colors px-2 py-1 rounded bg-white/5 hover:bg-white/10"
          >
            Reset
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/[0.08]">
          {TABS.map(({ id, icon, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 py-2.5 text-center transition-all ${
                tab === id
                  ? 'text-white border-b-2 border-indigo-400'
                  : 'text-white/30 hover:text-white/60'
              }`}
            >
              <div className="text-sm">{icon}</div>
              <div className="text-[9px] font-medium tracking-wide mt-0.5 hidden sm:block">{label}</div>
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {tab === 'physics' && <PhysicsTab />}
          {tab === 'visual'  && <VisualTab />}
          {tab === 'presets' && <PresetsTab />}
          {tab === 'help'    && <HelpTab />}
        </div>
      </aside>
    </>
  );
}

// ── Color utils ───────────────────────────────────────────────────────────────

function rgbToHex([r, g, b]: [number, number, number]): string {
  const h = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255];
}
