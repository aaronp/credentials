import { CARD_EFFECT_GLSL, CARD_EFFECT_UNIFORMS } from './card-effect-glsl.js';
import type { LiveArtworkSettings } from './live-artwork-defaults.js';
import { liveArtworkColors5 } from './live-artwork-defaults.js';
import type { LiveArtworkShaderDef } from './live-artwork-shaders.js';
import { NOISE_GLSL } from './noise-glsl.js';
import { ParticleRenderer } from './particle-renderer.js';
import { TreeRenderer } from './tree-renderer.js';

const VERT = `attribute vec2 a_pos; void main(){ gl_Position=vec4(a_pos,0.0,1.0); }`;

/** Shared uniforms only — per-effect uniforms are prepended before NOISE_GLSL. */
const FRAG_PREAMBLE = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_inside;
uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3;
uniform float u_opacity;
uniform float u_speed;
uniform float u_grain;
uniform vec4 u_ripples[4];
`;

/** GLSL ES 1.0 requires all uniforms before any function body. */
function buildFragmentSource(effect: LiveArtworkShaderDef): string {
  if (!effect.frag) throw new Error(`shader artwork ${effect.id} missing frag`);
  const effectUniforms = effect.params
    .filter((param) => param.uniform)
    .map((param) => `uniform float ${param.uniform};`)
    .join('\n');
  const body = effect.frag.replace(/^(?:uniform\s+\w+\s+\w+(?:\[[^\]]+\])?\s*;\s*)+/m, '').trim();
  const cardUniforms = effect.helpers === 'card' ? CARD_EFFECT_UNIFORMS : '';
  const helpers = effect.helpers === 'card' ? CARD_EFFECT_GLSL : '';
  return `${FRAG_PREAMBLE}\n${effectUniforms}\n${cardUniforms}\n${NOISE_GLSL}\n${helpers}\n${body}`;
}

function hexToRgb(hex: string): [number, number, number] {
  let normalized = hex.replace('#', '');
  if (normalized.length === 3)
    normalized = normalized
      .split('')
      .map((c) => c + c)
      .join('');
  const n = Number.parseInt(normalized, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    const label = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
    console.error(
      `Live artwork ${label} shader compile error:`,
      log ?? `(gl error ${gl.getError()})`,
      src.slice(0, 240),
    );
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeProgram(gl: WebGLRenderingContext, effect: LiveArtworkShaderDef): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, buildFragmentSource(effect));
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Shader link error:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

type UniformCache = Record<string, WebGLUniformLocation | null>;

/** Reuse compiled programs per canvas context — avoids recompile and context churn. */
const programCache = new WeakMap<WebGLRenderingContext, Map<string, WebGLProgram>>();

function cacheKey(effect: LiveArtworkShaderDef): string {
  // Include helpers so HMR/palette-uniform changes don't reuse a stale program.
  return `${effect.id}:${effect.helpers ?? 'std'}:v2`;
}

function cachedProgram(gl: WebGLRenderingContext, effect: LiveArtworkShaderDef): WebGLProgram | null {
  let byEffect = programCache.get(gl);
  if (!byEffect) {
    byEffect = new Map();
    programCache.set(gl, byEffect);
  }
  const key = cacheKey(effect);
  const hit = byEffect.get(key);
  if (hit && gl.isProgram(hit)) return hit;
  const prog = makeProgram(gl, effect);
  if (prog) byEffect.set(key, prog);
  return prog;
}

function releasePrograms(gl: WebGLRenderingContext): void {
  const byEffect = programCache.get(gl);
  if (!byEffect) return;
  for (const prog of byEffect.values()) gl.deleteProgram(prog);
  programCache.delete(gl);
}

class FragRenderer {
  readonly prog: WebGLProgram;
  private readonly u: UniformCache;
  private readonly quadBuf: WebGLBuffer;
  private readonly aPos: number;

  static create(gl: WebGLRenderingContext, effect: LiveArtworkShaderDef): FragRenderer | null {
    const prog = cachedProgram(gl, effect);
    if (!prog) return null;
    return new FragRenderer(gl, effect, prog);
  }

  private constructor(
    private readonly gl: WebGLRenderingContext,
    private readonly effect: LiveArtworkShaderDef,
    prog: WebGLProgram,
  ) {
    this.prog = prog;
    const buf = gl.createBuffer();
    if (!buf) throw new Error('failed to allocate quad buffer');
    this.quadBuf = buf;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.aPos = gl.getAttribLocation(prog, 'a_pos');
    const names = [
      'u_res',
      'u_time',
      'u_mouse',
      'u_inside',
      'u_c1',
      'u_c2',
      'u_c3',
      'u_ce0',
      'u_ce1',
      'u_ce2',
      'u_ce3',
      'u_ce4',
      'u_opacity',
      'u_speed',
      'u_grain',
      'u_ripples[0]',
      ...effect.params.filter((param) => param.uniform).map((param) => param.uniform!),
    ];
    this.u = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(prog, name)]));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  render(surface: ShaderSurface): void {
    const gl = this.gl;
    const u = this.u;
    const settings = surface.settings;
    gl.viewport(0, 0, surface.w, surface.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Bound alias — biome otherwise treats gl.useProgram as a React hook.
    const activateProgram = gl.useProgram.bind(gl);
    activateProgram(this.prog);
    // Rebind every frame — tree/particle overlays steal ARRAY_BUFFER + attrib pointers.
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    if (this.aPos >= 0) {
      gl.enableVertexAttribArray(this.aPos);
      gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    }
    gl.uniform2f(u.u_res, surface.w, surface.h);
    gl.uniform1f(u.u_time, surface.time);
    gl.uniform2f(u.u_mouse, surface.mx, surface.my);
    gl.uniform1f(u.u_inside, surface.inside);
    gl.uniform3fv(u.u_c1, hexToRgb(settings.colors[0]!));
    gl.uniform3fv(u.u_c2, hexToRgb(settings.colors[1]!));
    gl.uniform3fv(u.u_c3, hexToRgb(settings.colors[2]!));
    if (u.u_ce0) {
      const ce = liveArtworkColors5(settings.colors);
      gl.uniform3fv(u.u_ce0, hexToRgb(ce[0]));
      gl.uniform3fv(u.u_ce1, hexToRgb(ce[1]));
      gl.uniform3fv(u.u_ce2, hexToRgb(ce[2]));
      gl.uniform3fv(u.u_ce3, hexToRgb(ce[3]));
      gl.uniform3fv(u.u_ce4, hexToRgb(ce[4]));
    }
    gl.uniform1f(u.u_opacity, settings.opacity);
    gl.uniform1f(u.u_speed, settings.speed);
    gl.uniform1f(u.u_grain, settings.grain);
    gl.uniform4fv(u['u_ripples[0]'], surface.rippleData());
    for (const param of this.effect.params) {
      if (!param.uniform) continue;
      const loc = u[param.uniform];
      if (loc) gl.uniform1f(loc, settings.params[param.key] ?? param.def);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy(): void {
    this.gl.deleteBuffer(this.quadBuf);
  }
}

type Ripple = { readonly x: number; readonly y: number; readonly t0: number };

const surfaces = new Set<ShaderSurface>();
let loopStarted = false;

function ensureLoop(): void {
  if (loopStarted) return;
  loopStarted = true;
  const loop = (now: number) => {
    for (const surface of surfaces) {
      if (!surface.visible()) continue;
      try {
        surface.render(now);
      } catch (error) {
        console.error(error);
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export class ShaderSurface {
  readonly canvas: HTMLCanvasElement;
  settings: LiveArtworkSettings;
  readonly dprCap: number;
  private readonly gl: WebGLRenderingContext;
  private fragRenderer: FragRenderer | null;
  private particleRenderer: ParticleRenderer | null;
  private treeRenderer: TreeRenderer | null;
  private renderMode: 'shader' | 'particles' | 'tree';
  private readonly interactive: boolean;
  private readonly _rd = new Float32Array(16);
  private readonly _ro: ResizeObserver;
  private readonly start: number;
  private paused = false;

  time = 0;
  w = 1;
  h = 1;
  tmx = 0.5;
  tmy = 0.5;
  mx = 0.5;
  my = 0.5;
  tInside = 0;
  inside = 0;
  ripples: Ripple[] = [];

  private _onMove?: (e: PointerEvent) => void;
  private _onEnter?: () => void;
  private _onLeave?: () => void;
  private _onDown?: (e: PointerEvent) => void;

  constructor(
    canvas: HTMLCanvasElement,
    effect: LiveArtworkShaderDef,
    settings: LiveArtworkSettings,
    opts?: { readonly dprCap?: number; readonly interactive?: boolean },
  ) {
    this.canvas = canvas;
    this.settings = settings;
    this.dprCap = opts?.dprCap ?? 1.5;
    this.interactive = opts?.interactive !== false;
    this.start = performance.now();

    const gl =
      canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      }) ??
      canvas.getContext('experimental-webgl', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        preserveDrawingBuffer: false,
      });
    if (!(gl instanceof WebGLRenderingContext)) throw new Error('WebGL unavailable');
    this.gl = gl;
    this.fragRenderer = null;
    this.particleRenderer = null;
    this.treeRenderer = null;
    this.renderMode = effect.renderMode ?? 'shader';
    if (!this.mountRenderer(effect)) throw new Error('Live artwork renderer init failed');
    this.resize();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    if (this.interactive) this.bindInput();
    surfaces.add(this);
    ensureLoop();
  }

  private mountRenderer(effect: LiveArtworkShaderDef): boolean {
    this.fragRenderer?.destroy();
    this.particleRenderer?.destroy();
    this.treeRenderer?.destroy();
    this.fragRenderer = null;
    this.particleRenderer = null;
    this.treeRenderer = null;
    this.renderMode = effect.renderMode ?? 'shader';
    if (this.renderMode === 'particles') {
      this.particleRenderer = ParticleRenderer.create(this.gl);
      return this.particleRenderer !== null;
    }
    this.fragRenderer = FragRenderer.create(this.gl, effect);
    if (!this.fragRenderer) return false;
    if (this.renderMode === 'tree') {
      this.treeRenderer = TreeRenderer.create(this.gl);
      return this.treeRenderer !== null;
    }
    return true;
  }

  private bindInput(): void {
    const c = this.canvas;
    const toLocal = (e: PointerEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      return [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
    };
    this._onMove = (e) => {
      const [x, y] = toLocal(e);
      this.tmx = x;
      this.tmy = y;
      this.tInside = 1;
    };
    this._onEnter = () => {
      this.tInside = 1;
    };
    this._onLeave = () => {
      this.tInside = 0;
    };
    this._onDown = (e) => {
      const [x, y] = toLocal(e);
      this.addRipple(x, y);
    };
    c.addEventListener('pointermove', this._onMove);
    c.addEventListener('pointerenter', this._onEnter);
    c.addEventListener('pointerleave', this._onLeave);
    c.addEventListener('pointerdown', this._onDown);
  }

  addRipple(x: number, y: number): void {
    if (this.renderMode === 'particles') {
      this.particleRenderer?.burst(x, y);
      return;
    }
    this.ripples.push({ x, y, t0: this.time });
    if (this.ripples.length > 4) this.ripples.shift();
  }

  rippleData(): Float32Array {
    const rd = this._rd;
    const asp = this.w / this.h;
    for (let i = 0; i < 4; i++) {
      const r = this.ripples[this.ripples.length - 4 + i];
      const o = i * 4;
      if (r) {
        const age = this.time - r.t0;
        rd[o] = (r.x - 0.5) * asp;
        rd[o + 1] = r.y - 0.5;
        rd[o + 2] = age > 3 ? -1 : age;
        rd[o + 3] = 1;
      } else {
        rd[o] = 0;
        rd[o + 1] = 0;
        rd[o + 2] = -1;
        rd[o + 3] = 0;
      }
    }
    return rd;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.particleRenderer?.resize(w, h);
  }

  get ready(): boolean {
    if (this.renderMode === 'tree') return this.fragRenderer !== null && this.treeRenderer !== null;
    return this.fragRenderer !== null || this.particleRenderer !== null;
  }

  visible(): boolean {
    return !this.paused && this.canvas.offsetParent !== null;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  updateSettings(settings: LiveArtworkSettings): void {
    this.settings = settings;
  }

  /** Swap shader or particle effect without tearing down the WebGL context. */
  setEffect(effect: LiveArtworkShaderDef): boolean {
    const ok = this.mountRenderer(effect);
    if (ok && this.renderMode === 'particles') this.particleRenderer?.resize(this.w, this.h);
    return ok;
  }

  private tick(now: number): void {
    this.time = (now - this.start) / 1000;
    const k = 0.12;
    this.mx += (this.tmx - this.mx) * k;
    this.my += (this.tmy - this.my) * k;
    this.inside += (this.tInside - this.inside) * 0.08;
    while (this.ripples.length > 0 && this.time - this.ripples[0]!.t0 > 3.2) this.ripples.shift();
  }

  render(now: number): void {
    this.tick(now);
    if (this.fragRenderer) this.fragRenderer.render(this);
    else if (this.particleRenderer) this.particleRenderer.render(this);
    this.treeRenderer?.render(this);
  }

  destroy(): void {
    surfaces.delete(this);
    this._ro.disconnect();
    if (this.interactive) {
      const c = this.canvas;
      if (this._onMove) c.removeEventListener('pointermove', this._onMove);
      if (this._onEnter) c.removeEventListener('pointerenter', this._onEnter);
      if (this._onLeave) c.removeEventListener('pointerleave', this._onLeave);
      if (this._onDown) c.removeEventListener('pointerdown', this._onDown);
    }
    this.fragRenderer?.destroy();
    this.particleRenderer?.destroy();
    this.treeRenderer?.destroy();
    releasePrograms(this.gl);
    // Don't call WEBGL_lose_context here — it poisons the canvas for reuse and
    // can cascade-lose other contexts when many live artworks are on screen.
  }
}
