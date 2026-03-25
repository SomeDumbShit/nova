'use client';

import { useState } from 'react';
import { useNovaStore } from '@/store/novaStore';
import type { SimMode, VisualMode, ColorMode } from '@/types';

const SIM_MODES: { key: SimMode; label: string }[] = [
  { key: 'noise',     label: 'Flow'      },
  { key: 'gravity',   label: 'Gravity'   },
  { key: 'vortex',    label: 'Vortex'    },
  { key: 'repulsion', label: 'Repulse'   },
  { key: 'flock',     label: 'Flock'     },
];

const VISUAL_MODES: { key: VisualMode; label: string }[] = [
  { key: 'glow',        label: 'Glow'     },
  { key: 'trails',      label: 'Trails'   },
  { key: 'connections', label: 'Mesh'     },
  { key: 'dots',        label: 'Dots'     },
];

const COLOR_MODES: { key: ColorMode; label: string }[] = [
  { key: 'velocity', label: 'Velocity' },
  { key: 'rainbow',  label: 'Rainbow'  },
  { key: 'fire',     label: 'Fire'     },
  { key: 'ice',      label: 'Ice'      },
  { key: 'solid',    label: 'Solid'    },
];

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
        active
          ? 'bg-indigo-500 text-white'
          : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80'
      }`}
    >
      {children}
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-white/50">{label}</span>
        <span className="text-white/70 font-mono">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="nova-slider w-full"
      />
    </div>
  );
}

export default function ControlPanel() {
  const [open, setOpen] = useState(false);
  const { params, setParam, resetParams } = useNovaStore();

  const handleExport = () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'nova-export.png';
    a.click();
  };

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-4 right-4 z-50 w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex items-center justify-center transition-all"
        title="Toggle controls"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {open
            ? <path d="M6 18L18 6M6 6l12 12" />
            : <path d="M4 6h16M4 12h16M4 18h16" />
          }
        </svg>
      </button>

      {/* Panel */}
      <div
        className={`fixed right-0 top-0 h-full w-72 bg-black/80 backdrop-blur-md border-l border-white/10 z-40 flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <span className="text-white font-semibold tracking-widest text-sm">NOVA</span>
          <span className="text-white/30 text-xs">controls</span>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Simulation Mode */}
          <div>
            <p className="text-[11px] text-white/40 uppercase tracking-widest mb-2">Mode</p>
            <div className="flex flex-wrap gap-1.5">
              {SIM_MODES.map(({ key, label }) => (
                <ModeButton
                  key={key}
                  active={params.mode === key}
                  onClick={() => setParam('mode', key)}
                >
                  {label}
                </ModeButton>
              ))}
            </div>
          </div>

          {/* Visual Mode */}
          <div>
            <p className="text-[11px] text-white/40 uppercase tracking-widest mb-2">Visual</p>
            <div className="flex flex-wrap gap-1.5">
              {VISUAL_MODES.map(({ key, label }) => (
                <ModeButton
                  key={key}
                  active={params.visualMode === key}
                  onClick={() => setParam('visualMode', key)}
                >
                  {label}
                </ModeButton>
              ))}
            </div>
          </div>

          {/* Color Mode */}
          <div>
            <p className="text-[11px] text-white/40 uppercase tracking-widest mb-2">Color</p>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_MODES.map(({ key, label }) => (
                <ModeButton
                  key={key}
                  active={params.colorMode === key}
                  onClick={() => setParam('colorMode', key)}
                >
                  {label}
                </ModeButton>
              ))}
            </div>
          </div>

          {/* Base color (only for solid) */}
          {params.colorMode === 'solid' && (
            <div>
              <p className="text-[11px] text-white/40 uppercase tracking-widest mb-2">Base Color</p>
              <input
                type="color"
                value={rgbToHex(params.baseColor)}
                onChange={(e) => setParam('baseColor', hexToRgb(e.target.value))}
                className="w-full h-8 rounded cursor-pointer bg-transparent border border-white/10"
              />
            </div>
          )}

          <div className="border-t border-white/10" />

          {/* Sliders */}
          <Slider
            label="Particles"
            value={params.particleCount}
            min={1000}
            max={60000}
            step={1000}
            onChange={(v) => setParam('particleCount', v)}
            format={(v) => v.toLocaleString()}
          />

          <Slider
            label="Speed"
            value={params.speed}
            min={0.1}
            max={5}
            step={0.1}
            onChange={(v) => setParam('speed', v)}
            format={(v) => v.toFixed(1)}
          />

          <Slider
            label="Force"
            value={params.forceStrength}
            min={0}
            max={3}
            step={0.1}
            onChange={(v) => setParam('forceStrength', v)}
            format={(v) => v.toFixed(1)}
          />

          <Slider
            label="Mouse Radius"
            value={params.mouseRadius}
            min={50}
            max={400}
            step={10}
            onChange={(v) => setParam('mouseRadius', v)}
            format={(v) => `${v}px`}
          />

          <Slider
            label="Particle Size"
            value={params.particleSize}
            min={1}
            max={8}
            step={0.5}
            onChange={(v) => setParam('particleSize', v)}
            format={(v) => v.toFixed(1)}
          />

          <Slider
            label="Damping"
            value={params.damping}
            min={0.9}
            max={0.99}
            step={0.01}
            onChange={(v) => setParam('damping', v)}
            format={(v) => v.toFixed(2)}
          />

          <Slider
            label="Gravity"
            value={params.gravity}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => setParam('gravity', v)}
            format={(v) => v.toFixed(2)}
          />

          {params.visualMode === 'trails' && (
            <Slider
              label="Trail Fade"
              value={params.trailLength}
              min={0.01}
              max={0.5}
              step={0.01}
              onChange={(v) => setParam('trailLength', v)}
              format={(v) => v.toFixed(2)}
            />
          )}

          <div className="border-t border-white/10" />

          {/* Toggles */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-white/50">Wrap Edges</span>
            <button
              onClick={() => setParam('wrapEdges', !params.wrapEdges)}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                params.wrapEdges ? 'bg-indigo-500' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  params.wrapEdges ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-white/50">Paused</span>
            <button
              onClick={() => setParam('paused', !params.paused)}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                params.paused ? 'bg-amber-500' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  params.paused ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t border-white/10 px-4 py-3 flex gap-2">
          <button
            onClick={resetParams}
            className="flex-1 py-1.5 rounded text-xs text-white/50 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={handleExport}
            className="flex-1 py-1.5 rounded text-xs text-white bg-indigo-600 hover:bg-indigo-500 transition-colors"
          >
            Export PNG
          </button>
        </div>
      </div>
    </>
  );
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255];
}
