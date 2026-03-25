import { noise2D } from './noise';
import type { SimParams, MouseState } from '@/types';

export const MAX_PARTICLES = 60_000;

// Structure of Arrays — CPU cache-friendly, minimal GC pressure
export class ParticleSimulation {
  readonly positions  = new Float32Array(MAX_PARTICLES * 2);
  readonly velocities = new Float32Array(MAX_PARTICLES * 2);
  readonly colors     = new Float32Array(MAX_PARTICLES * 4); // RGBA
  readonly sizes      = new Float32Array(MAX_PARTICLES);

  count = 0;
  private time = 0;
  private canvasW = 1;
  private canvasH = 1;

  // ── Lifecycle ───────────────────────────────────────────────────────────────

  resize(w: number, h: number) {
    this.canvasW = w;
    this.canvasH = h;
  }

  spawn(count: number, params: SimParams) {
    const n = Math.min(count, MAX_PARTICLES);
    const W = this.canvasW, H = this.canvasH;

    for (let i = 0; i < n; i++) {
      this.positions[i * 2]     = Math.random() * W;
      this.positions[i * 2 + 1] = Math.random() * H;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 0.5;
      this.velocities[i * 2]     = Math.cos(angle) * speed;
      this.velocities[i * 2 + 1] = Math.sin(angle) * speed;
      this.sizes[i] = params.particleSize * (1 + (Math.random() - 0.5) * params.sizeVariance);
    }
    this.count = n;
    this.updateColors(params);
  }

  // ── Physics update ──────────────────────────────────────────────────────────

  update(dt: number, params: SimParams, mouse: MouseState) {
    if (params.paused) return;
    this.time += dt;

    const {
      mode, speed, forceStrength, mouseRadius,
      damping, gravity, wrapEdges, turbulence,
    } = params;

    const W = this.canvasW, H = this.canvasH;
    const ms = forceStrength * speed;
    const mx = mouse.x, my = mouse.y;
    const hasMouseForce = mouse.inside;
    const mr2 = mouseRadius * mouseRadius;
    const maxV = speed * 6;
    const dtS = dt * 60; // normalise to 60 fps

    for (let i = 0; i < this.count; i++) {
      const pi = i * 2;
      let px = this.positions[pi], py = this.positions[pi + 1];
      let vx = this.velocities[pi], vy = this.velocities[pi + 1];
      let fx = 0, fy = 0;

      // ── Mode-based forces ──────────────────────────────────────────────────
      switch (mode) {
        case 'gravity': {
          if (!hasMouseForce) break;
          const dx = mx - px, dy = my - py;
          const d2 = dx * dx + dy * dy;
          const inv = ms / (d2 + 500);
          fx = dx * inv; fy = dy * inv;
          break;
        }
        case 'repulsion': {
          if (!hasMouseForce) break;
          const dx = mx - px, dy = my - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < mr2) {
            const inv = ms * mouseRadius / (d2 + 100);
            fx = -dx * inv; fy = -dy * inv;
          }
          break;
        }
        case 'vortex': {
          if (!hasMouseForce) break;
          const dx = mx - px, dy = my - py;
          const d2 = dx * dx + dy * dy;
          const inv = ms / (Math.sqrt(d2) + 50);
          fx = -dy * inv; fy = dx * inv;
          break;
        }
        case 'orbit': {
          // Particles orbit around cursor — always active
          const dx = mx - px, dy = my - py;
          const d = Math.sqrt(dx * dx + dy * dy) + 1;
          const targetR = mouseRadius * 0.5;
          const tang = ms * 1.2 / d;
          fx = (-dy / d) * tang;
          fy = ( dx / d) * tang;
          // Radial correction — pull toward/push from target orbit radius
          const radErr = (d - targetR) / (targetR + 1);
          fx += (dx / d) * radErr * ms * 0.4;
          fy += (dy / d) * radErr * ms * 0.4;
          break;
        }
        case 'blackhole': {
          // Extreme gravity toward cursor — always active
          const dx = mx - px, dy = my - py;
          const d2 = dx * dx + dy * dy;
          const inv = ms * 4 / (d2 + 200);
          fx = dx * inv; fy = dy * inv;
          break;
        }
        case 'noise': {
          const angle = noise2D(px * 0.003, py * 0.003 + this.time * 0.08) * Math.PI * 4;
          fx = Math.cos(angle) * ms * 0.3;
          fy = Math.sin(angle) * ms * 0.3;
          break;
        }
        case 'flock': {
          // Steer toward canvas centre + noise perturbation
          const cx = W / 2, cy = H / 2;
          const ddx = cx - px, ddy = cy - py;
          const d = Math.sqrt(ddx * ddx + ddy * ddy) + 1;
          fx = (ddx / d) * ms * 0.05;
          fy = (ddy / d) * ms * 0.05;
          const angle = noise2D(px * 0.005 + i * 0.001, py * 0.005 + this.time * 0.05) * Math.PI * 2;
          fx += Math.cos(angle) * ms * 0.2;
          fy += Math.sin(angle) * ms * 0.2;
          break;
        }
        case 'waveform': {
          // Particles flow into a sine-wave shape
          const nx = px / W;
          const targetY = H * 0.5 + Math.sin(nx * Math.PI * 6 + this.time * speed * 1.5) * H * 0.28;
          fy = (targetY - py) * 0.08 * ms;
          fx = noise2D(px * 0.002, this.time * 0.1) * ms * 0.15;
          break;
        }
      }

      // Turbulence — random jitter
      if (turbulence > 0) {
        fx += (Math.random() - 0.5) * turbulence * ms * 0.4;
        fy += (Math.random() - 0.5) * turbulence * ms * 0.4;
      }

      // Global gravity
      if (gravity > 0) fy += gravity * 0.1 * speed;

      // Integrate
      vx = vx * damping + fx * dtS;
      vy = vy * damping + fy * dtS;

      // Clamp speed
      const spd = Math.sqrt(vx * vx + vy * vy);
      if (spd > maxV) {
        const inv = maxV / spd;
        vx *= inv; vy *= inv;
      }

      px += vx * dtS;
      py += vy * dtS;

      // Boundary
      if (wrapEdges) {
        if (px < 0) px += W; else if (px > W) px -= W;
        if (py < 0) py += H; else if (py > H) py -= H;
      } else {
        if (px < 0)  { px = 0; vx *= -0.5; }
        else if (px > W) { px = W; vx *= -0.5; }
        if (py < 0)  { py = 0; vy *= -0.5; }
        else if (py > H) { py = H; vy *= -0.5; }
      }

      this.positions[pi]     = px;
      this.positions[pi + 1] = py;
      this.velocities[pi]     = vx;
      this.velocities[pi + 1] = vy;
    }
  }

  // ── Color computation ───────────────────────────────────────────────────────

  updateColors(params: SimParams) {
    const { colorMode, baseColor, particleOpacity } = params;
    const W = this.canvasW, H = this.canvasH;

    for (let i = 0; i < this.count; i++) {
      const ci = i * 4;
      const p2 = i * 2;
      let r = baseColor[0], g = baseColor[1], b = baseColor[2];
      const a = particleOpacity;

      switch (colorMode) {
        case 'solid': break; // r/g/b already set from baseColor

        case 'velocity': {
          const vx = this.velocities[p2], vy = this.velocities[p2 + 1];
          const t = Math.min(Math.sqrt(vx * vx + vy * vy) / 4, 1);
          r = t; g = 0.1 * (1 - t); b = 1 - t * 0.7;
          break;
        }
        case 'rainbow': {
          [r, g, b] = hslToRgb((i / this.count) * 360, 1, 0.6);
          break;
        }
        case 'fire': {
          const t = i / this.count;
          r = 1; g = t * 0.5; b = 0;
          break;
        }
        case 'ice': {
          const t = i / this.count;
          r = t * 0.3; g = 0.6 + t * 0.4; b = 1;
          break;
        }
        case 'aurora': {
          const tx = this.positions[p2] / (W || 1);
          const ty = this.positions[p2 + 1] / (H || 1);
          r = 0.05 + ty * 0.55;
          g = 0.55 + (1 - tx) * 0.35;
          b = 0.45 + tx * 0.45;
          break;
        }
        case 'ocean': {
          const t = i / this.count;
          r = t * 0.15; g = 0.25 + t * 0.45; b = 0.7 + t * 0.3;
          break;
        }
        case 'lava': {
          const t = i / this.count;
          r = 1; g = t * 0.38; b = t * 0.04;
          break;
        }
        case 'matrix': {
          // Deterministic per-index green shades
          const t = (i * 0.618033988749895) % 1;
          r = 0; g = 0.18 + t * 0.82; b = t * 0.08;
          break;
        }
        case 'neon': {
          // Electric pink → cyan range
          [r, g, b] = hslToRgb((270 + (i / this.count) * 90) % 360, 1, 0.65);
          break;
        }
      }

      this.colors[ci]     = r;
      this.colors[ci + 1] = g;
      this.colors[ci + 2] = b;
      this.colors[ci + 3] = a;
    }
  }

  // ── Utilities ───────────────────────────────────────────────────────────────

  updateSizes(params: SimParams) {
    for (let i = 0; i < this.count; i++) {
      this.sizes[i] = params.particleSize * (1 + (Math.random() - 0.5) * params.sizeVariance);
    }
  }

  setCount(n: number, params: SimParams) {
    const clamped = Math.min(n, MAX_PARTICLES);
    if (clamped > this.count) {
      const W = this.canvasW, H = this.canvasH;
      for (let i = this.count; i < clamped; i++) {
        this.positions[i * 2]     = Math.random() * W;
        this.positions[i * 2 + 1] = Math.random() * H;
        this.velocities[i * 2]     = (Math.random() - 0.5) * 0.5;
        this.velocities[i * 2 + 1] = (Math.random() - 0.5) * 0.5;
        this.sizes[i] = params.particleSize * (1 + (Math.random() - 0.5) * params.sizeVariance);
      }
    }
    this.count = clamped;
    this.updateColors(params);
  }

  /** Scatter all particles outward from a point */
  explode(cx: number, cy: number, params: SimParams) {
    const r = params.mouseRadius * 2.5;
    const r2 = r * r;
    const force = params.speed * 18;
    for (let i = 0; i < this.count; i++) {
      const pi = i * 2;
      const dx = this.positions[pi] - cx;
      const dy = this.positions[pi + 1] - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2 && d2 > 0) {
        const d = Math.sqrt(d2);
        const f = (1 - d2 / r2) * force;
        this.velocities[pi]     += (dx / d) * f;
        this.velocities[pi + 1] += (dy / d) * f;
      }
    }
  }

  /** Randomize positions + velocities */
  randomize(params: SimParams) {
    const W = this.canvasW, H = this.canvasH;
    for (let i = 0; i < this.count; i++) {
      this.positions[i * 2]     = Math.random() * W;
      this.positions[i * 2 + 1] = Math.random() * H;
      this.velocities[i * 2]     = (Math.random() - 0.5) * 2;
      this.velocities[i * 2 + 1] = (Math.random() - 0.5) * 2;
    }
    this.updateColors(params);
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60)       { r=c; g=x; b=0; }
  else if (h < 120) { r=x; g=c; b=0; }
  else if (h < 180) { r=0; g=c; b=x; }
  else if (h < 240) { r=0; g=x; b=c; }
  else if (h < 300) { r=x; g=0; b=c; }
  else              { r=c; g=0; b=x; }
  return [r + m, g + m, b + m];
}
