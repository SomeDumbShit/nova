import type { SimParams, MouseState } from '@/types';
import type { ParticleSimulation } from './simulation';

// ── GLSL Sources ──────────────────────────────────────────────────────────────

const PARTICLE_VERT = `
  precision mediump float;
  attribute vec2  a_pos;
  attribute vec4  a_color;
  attribute float a_size;
  uniform vec2    u_res;
  varying vec4    v_color;

  void main() {
    vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
    gl_Position  = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = a_size;
    v_color      = a_color;
  }
`;

const PARTICLE_FRAG = `
  precision mediump float;
  varying vec4 v_color;

  void main() {
    vec2  coord = gl_PointCoord - vec2(0.5);
    float dist  = length(coord);
    if (dist > 0.5) discard;
    float alpha = v_color.a * (1.0 - smoothstep(0.2, 0.5, dist));
    gl_FragColor = vec4(v_color.rgb, alpha);
  }
`;

// Full-screen quad for fade/trail effect
const QUAD_VERT = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const QUAD_FRAG = `
  precision mediump float;
  uniform vec4 u_color;
  void main() { gl_FragColor = u_color; }
`;

// Lines (connections + mouse circle)
const LINE_VERT = `
  precision mediump float;
  attribute vec2  a_pos;
  attribute float a_alpha;
  uniform vec2    u_res;
  varying float   v_alpha;

  void main() {
    vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    v_alpha = a_alpha;
  }
`;

const LINE_FRAG = `
  precision mediump float;
  varying float v_alpha;
  uniform vec3  u_color;
  void main() { gl_FragColor = vec4(u_color, v_alpha); }
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error('Shader: ' + gl.getShaderInfoLog(s));
  return s;
}

function linkProgram(gl: WebGLRenderingContext, vert: string, frag: string): WebGLProgram {
  const p = gl.createProgram()!;
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vert));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error('Program: ' + gl.getProgramInfoLog(p));
  return p;
}

function createBuffer(gl: WebGLRenderingContext, data: Float32Array, usage: number): WebGLBuffer {
  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  return buf;
}

// ── Renderer ─────────────────────────────────────────────────────────────────

export class NovaRenderer {
  readonly gl: WebGLRenderingContext;
  private dpr: number;
  private W = 0;
  private H = 0;

  private partProg: WebGLProgram;
  private quadProg: WebGLProgram;
  private lineProg: WebGLProgram;

  private posBuf:  WebGLBuffer;
  private colBuf:  WebGLBuffer;
  private sizeBuf: WebGLBuffer;
  private quadBuf: WebGLBuffer;

  private linePosArr   = new Float32Array(0);
  private lineAlphaArr = new Float32Array(0);
  private lineBuf:      WebGLBuffer;
  private lineAlphaBuf: WebGLBuffer;

  // Circle overlay buffers (mouse radius indicator)
  private readonly CIRCLE_SEGS = 64;
  private circlePosArr   = new Float32Array(this.CIRCLE_SEGS * 2);
  private circleAlphaArr = new Float32Array(this.CIRCLE_SEGS);

  private readonly MAX_CONNECTIONS = 15_000;

  constructor(canvas: HTMLCanvasElement) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    })!;
    if (!gl) throw new Error('WebGL not supported');
    this.gl = gl;

    this.partProg = linkProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
    this.quadProg = linkProgram(gl, QUAD_VERT,     QUAD_FRAG);
    this.lineProg = linkProgram(gl, LINE_VERT,     LINE_FRAG);

    this.posBuf  = createBuffer(gl, new Float32Array(1), gl.STREAM_DRAW);
    this.colBuf  = createBuffer(gl, new Float32Array(1), gl.STREAM_DRAW);
    this.sizeBuf = createBuffer(gl, new Float32Array(1), gl.STREAM_DRAW);
    this.lineBuf       = createBuffer(gl, new Float32Array(1), gl.STREAM_DRAW);
    this.lineAlphaBuf  = createBuffer(gl, new Float32Array(1), gl.STREAM_DRAW);

    // Full-screen quad
    const q = new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]);
    this.quadBuf = createBuffer(gl, q, gl.STATIC_DRAW);

    // Pre-fill circle alpha (constant dim ring)
    this.circleAlphaArr.fill(0.18);

    gl.enable(gl.BLEND);
  }

  resize(cssW: number, cssH: number) {
    const { gl } = this;
    this.W = cssW;
    this.H = cssH;
    gl.canvas.width  = cssW * this.dpr;
    gl.canvas.height = cssH * this.dpr;
    (gl.canvas as HTMLCanvasElement).style.width  = `${cssW}px`;
    (gl.canvas as HTMLCanvasElement).style.height = `${cssH}px`;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
  }

  // ── Main render ────────────────────────────────────────────────────────────

  render(sim: ParticleSimulation, params: SimParams, mouse: MouseState) {
    const { gl } = this;
    const n = sim.count;
    if (n === 0) return;

    const { visualMode, trailLength, bgBrightness } = params;
    const [br, bg, bb] = [bgBrightness * 0.2, bgBrightness * 0.2, bgBrightness * 0.5];

    if (visualMode === 'trails') {
      this.drawFadeQuad(1 - trailLength, br, bg, bb);
    } else {
      gl.clearColor(br, bg, bb, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    // Connections drawn underneath particles
    if (visualMode === 'connections') {
      this.drawConnections(sim, params.connectionRadius);
    }

    // Blend mode
    if (visualMode === 'glow') {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    // Upload particle data
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sim.positions.subarray(0, n * 2), gl.STREAM_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sim.colors.subarray(0, n * 4), gl.STREAM_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.sizeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sim.sizes.subarray(0, n), gl.STREAM_DRAW);

    // Draw particles
    const prog = this.partProg;
    gl.useProgram(prog);
    gl.uniform2f(gl.getUniformLocation(prog, 'u_res'), this.W, this.H);

    this.bindAttr(prog, 'a_pos',   this.posBuf,  2);
    this.bindAttr(prog, 'a_color', this.colBuf,  4);
    this.bindAttr(prog, 'a_size',  this.sizeBuf, 1);

    gl.drawArrays(gl.POINTS, 0, n);

    // Restore normal blend after glow
    if (visualMode === 'glow') {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    // Mouse radius indicator
    if (params.showMouseCircle && mouse.inside) {
      this.drawMouseCircle(mouse.x, mouse.y, params.mouseRadius);
    }
  }

  // ── Private draw calls ────────────────────────────────────────────────────

  private drawFadeQuad(alpha: number, r: number, g: number, b: number) {
    const { gl } = this;
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.quadProg);
    gl.uniform4f(gl.getUniformLocation(this.quadProg, 'u_color'), r, g, b, alpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    const loc = gl.getAttribLocation(this.quadProg, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private drawConnections(sim: ParticleSimulation, radius: number) {
    const { gl } = this;
    const n = sim.count;
    const R2 = radius * radius;

    const maxLines = this.MAX_CONNECTIONS;
    if (this.linePosArr.length < maxLines * 4) {
      this.linePosArr   = new Float32Array(maxLines * 4);
      this.lineAlphaArr = new Float32Array(maxLines * 2);
    }

    let lineCount = 0;
    const step = n > 2000 ? Math.ceil(n / 2000) : 1;

    outer: for (let i = 0; i < n; i += step) {
      const px = sim.positions[i * 2], py = sim.positions[i * 2 + 1];
      for (let j = i + step; j < n; j += step) {
        if (lineCount >= maxLines) break outer;
        const dx = sim.positions[j * 2] - px;
        const dy = sim.positions[j * 2 + 1] - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const alpha = (1 - d2 / R2) * 0.4;
          const li = lineCount * 4;
          this.linePosArr[li]     = px;
          this.linePosArr[li + 1] = py;
          this.linePosArr[li + 2] = sim.positions[j * 2];
          this.linePosArr[li + 3] = sim.positions[j * 2 + 1];
          const ai = lineCount * 2;
          this.lineAlphaArr[ai] = this.lineAlphaArr[ai + 1] = alpha;
          lineCount++;
        }
      }
    }

    if (lineCount === 0) return;

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.lineProg);
    gl.uniform2f(gl.getUniformLocation(this.lineProg, 'u_res'), this.W, this.H);

    const cr = sim.colors[0], cg = sim.colors[1], cb = sim.colors[2];
    gl.uniform3f(gl.getUniformLocation(this.lineProg, 'u_color'), cr, cg, cb);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.linePosArr.subarray(0, lineCount * 4), gl.STREAM_DRAW);
    this.bindAttr(this.lineProg, 'a_pos', this.lineBuf, 2);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineAlphaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.lineAlphaArr.subarray(0, lineCount * 2), gl.STREAM_DRAW);
    this.bindAttr(this.lineProg, 'a_alpha', this.lineAlphaBuf, 1);

    gl.drawArrays(gl.LINES, 0, lineCount * 2);
  }

  private drawMouseCircle(x: number, y: number, radius: number) {
    const { gl } = this;
    const segs = this.CIRCLE_SEGS;

    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      this.circlePosArr[i * 2]     = x + Math.cos(a) * radius;
      this.circlePosArr[i * 2 + 1] = y + Math.sin(a) * radius;
    }

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.lineProg);
    gl.uniform2f(gl.getUniformLocation(this.lineProg, 'u_res'), this.W, this.H);
    gl.uniform3f(gl.getUniformLocation(this.lineProg, 'u_color'), 1, 1, 1);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.circlePosArr, gl.STREAM_DRAW);
    this.bindAttr(this.lineProg, 'a_pos', this.lineBuf, 2);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineAlphaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.circleAlphaArr, gl.STREAM_DRAW);
    this.bindAttr(this.lineProg, 'a_alpha', this.lineAlphaBuf, 1);

    gl.drawArrays(gl.LINE_LOOP, 0, segs);
  }

  private bindAttr(prog: WebGLProgram, name: string, buf: WebGLBuffer, size: number) {
    const { gl } = this;
    const loc = gl.getAttribLocation(prog, name);
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  exportPNG(): string {
    return (this.gl.canvas as HTMLCanvasElement).toDataURL('image/png');
  }
}
