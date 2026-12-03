import type { LiveArtworkSettings } from './live-artwork-defaults.js';

export type ParticleSurfaceState = {
  readonly settings: LiveArtworkSettings;
  readonly time: number;
  readonly mx: number;
  readonly my: number;
  readonly inside: number;
  readonly w: number;
  readonly h: number;
  readonly dprCap: number;
};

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

const grad: readonly (readonly [number, number])[] = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const perm = new Uint8Array(512);
(function seedPerm() {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = 1337;
  for (let i = 255; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    const t = p[i]!;
    p[i] = p[j]!;
    p[j] = t;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]!;
})();

const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;

function snoise2(xin: number, yin: number): number {
  let n0 = 0;
  let n1 = 0;
  let n2 = 0;
  const s = (xin + yin) * F2;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const t = (i + j) * G2;
  const x0 = xin - (i - t);
  const y0 = yin - (j - t);
  let i1: number;
  let j1: number;
  if (x0 > y0) {
    i1 = 1;
    j1 = 0;
  } else {
    i1 = 0;
    j1 = 1;
  }
  const x1 = x0 - i1 + G2;
  const y1 = y0 - j1 + G2;
  const x2 = x0 - 1 + 2 * G2;
  const y2 = y0 - 1 + 2 * G2;
  const ii = i & 255;
  const jj = j & 255;
  let t0 = 0.5 - x0 * x0 - y0 * y0;
  if (t0 >= 0) {
    const g = grad[perm[ii + perm[jj]]! & 7]!;
    t0 *= t0;
    n0 = t0 * t0 * (g[0] * x0 + g[1] * y0);
  }
  let t1 = 0.5 - x1 * x1 - y1 * y1;
  if (t1 >= 0) {
    const g = grad[perm[ii + i1 + perm[jj + j1]]! & 7]!;
    t1 *= t1;
    n1 = t1 * t1 * (g[0] * x1 + g[1] * y1);
  }
  let t2 = 0.5 - x2 * x2 - y2 * y2;
  if (t2 >= 0) {
    const g = grad[perm[ii + 1 + perm[jj + 1]]! & 7]!;
    t2 *= t2;
    n2 = t2 * t2 * (g[0] * x2 + g[1] * y2);
  }
  return 70 * (n0 + n1 + n2);
}

const QUAD_VS = `attribute vec2 a_pos; varying vec2 v_uv;
    void main(){ v_uv=a_pos*0.5+0.5; gl_Position=vec4(a_pos,0.0,1.0); }`;
const FADE_FS = `precision highp float; varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_fade;
    void main(){ gl_FragColor=texture2D(u_tex,v_uv)*u_fade; }`;
const PRESENT_FS = `precision highp float; varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_opacity;
    void main(){ vec3 c=texture2D(u_tex,v_uv).rgb;
      float a=clamp(max(c.r,max(c.g,c.b))*1.7,0.0,1.0)*u_opacity;
      gl_FragColor=vec4(c*u_opacity,a); }`;
const POINT_VS = `attribute vec2 a_pos; attribute float a_spd; uniform float u_size; uniform float u_dpr;
    varying float v_spd;
    void main(){ gl_Position=vec4(a_pos*2.0-1.0,0.0,1.0);
      gl_PointSize=u_size*u_dpr*(0.55+0.9*a_spd); v_spd=a_spd; }`;
const POINT_FS = `precision highp float; varying float v_spd;
    uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3;
    void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d);
      float a=smoothstep(0.5,0.0,r);
      vec3 col=mix(u_c2,u_c3,clamp(v_spd*1.6,0.0,1.0));
      col=mix(col, mix(u_c3,vec3(1.0),0.5), smoothstep(0.55,1.0,v_spd));
      gl_FragColor=vec4(col, a*0.55); }`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Flux particle shader compile error:', gl.getShaderInfoLog(shader), src.slice(0, 200));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl: WebGLRenderingContext, vs: WebGLShader, fs: WebGLShader): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Flux particle program link error:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function makeProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  return linkProgram(gl, vs, fs);
}

type Burst = { readonly x: number; readonly y: number; readonly t0: number };

export class ParticleRenderer {
  private readonly fadeP: WebGLProgram;
  private readonly presentP: WebGLProgram;
  private readonly pointP: WebGLProgram;
  private readonly quad: WebGLBuffer;
  private readonly posBuf: WebGLBuffer;
  private readonly spdBuf: WebGLBuffer;
  private readonly fbos: (WebGLFramebuffer | null)[] = [null, null];
  private readonly texs: (WebGLTexture | null)[] = [null, null];
  private w = 1;
  private h = 1;
  private N = 0;
  private px: Float32Array = new Float32Array(0);
  private py: Float32Array = new Float32Array(0);
  private spd: Float32Array = new Float32Array(0);
  private posData: Float32Array = new Float32Array(0);
  private bursts: Burst[] = [];
  private lastTime = 0;
  private curTime = 0;

  static create(gl: WebGLRenderingContext): ParticleRenderer | null {
    const fadeP = makeProgram(gl, QUAD_VS, FADE_FS);
    const presentP = makeProgram(gl, QUAD_VS, PRESENT_FS);
    const pointP = makeProgram(gl, POINT_VS, POINT_FS);
    if (!fadeP || !presentP || !pointP) return null;
    return new ParticleRenderer(gl, fadeP, presentP, pointP);
  }

  private constructor(
    private readonly gl: WebGLRenderingContext,
    fadeP: WebGLProgram,
    presentP: WebGLProgram,
    pointP: WebGLProgram,
  ) {
    this.fadeP = fadeP;
    this.presentP = presentP;
    this.pointP = pointP;
    const quad = gl.createBuffer();
    const posBuf = gl.createBuffer();
    const spdBuf = gl.createBuffer();
    if (!quad || !posBuf || !spdBuf) throw new Error('failed to allocate particle buffers');
    this.quad = quad;
    this.posBuf = posBuf;
    this.spdBuf = spdBuf;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  private makeTarget(w: number, h: number): { tex: WebGLTexture; fbo: WebGLFramebuffer } | null {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    if (!fbo) return null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fbo };
  }

  resize(w: number, h: number): void {
    const gl = this.gl;
    this.w = w;
    this.h = h;
    for (let i = 0; i < 2; i++) {
      if (this.texs[i]) gl.deleteTexture(this.texs[i]);
      if (this.fbos[i]) gl.deleteFramebuffer(this.fbos[i]);
      const target = this.makeTarget(w, h);
      if (!target) return;
      this.texs[i] = target.tex;
      this.fbos[i] = target.fbo;
    }
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbos[i]);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  burst(x: number, y: number): void {
    this.bursts.push({ x, y, t0: this.curTime || 0 });
    if (this.bursts.length > 6) this.bursts.shift();
  }

  private alloc(n: number): void {
    this.N = n;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.spd = new Float32Array(n);
    this.posData = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      this.px[i] = Math.random();
      this.py[i] = Math.random();
    }
  }

  private sim(surface: ParticleSurfaceState): void {
    const st = surface.settings;
    const P = st.params;
    const time = surface.time;
    this.curTime = time;
    let dt = time - this.lastTime;
    this.lastTime = time;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    const dtn = dt * 60;
    const sp = st.speed;
    const flowScale = 2.6;
    const ft = time * 0.18 * sp;
    const e = 0.0015;
    const attract = P.attract ?? 1.3;
    const inside = surface.inside;
    const mx = surface.mx;
    const my = surface.my;
    this.bursts = this.bursts.filter((b) => time - b.t0 < 0.9);
    const step = 0.011 * sp;
    for (let i = 0; i < this.N; i++) {
      let x = this.px[i]!;
      let y = this.py[i]!;
      const p1 = snoise2(x * flowScale, (y + e) * flowScale + ft);
      const p2 = snoise2(x * flowScale, (y - e) * flowScale + ft);
      const p3 = snoise2((x + e) * flowScale, y * flowScale + ft);
      const p4 = snoise2((x - e) * flowScale, y * flowScale + ft);
      let fx = (p1 - p2) / (2 * e);
      let fy = -(p3 - p4) / (2 * e);
      const fl = Math.hypot(fx, fy) || 1;
      fx /= fl;
      fy /= fl;
      if (inside > 0.01) {
        const dx = mx - x;
        const dy = my - y;
        fx += dx * attract * 2.2 * inside - dy * attract * 1.3 * inside;
        fy += dy * attract * 2.2 * inside + dx * attract * 1.3 * inside;
      }
      for (let b = 0; b < this.bursts.length; b++) {
        const bu = this.bursts[b]!;
        const age = time - bu.t0;
        const f = Math.exp(-age * 5);
        const dx = x - bu.x;
        const dy = y - bu.y;
        const dl = Math.hypot(dx, dy) + 1e-4;
        const push = f * 9 * Math.exp(-dl * 4);
        fx += (dx / dl) * push;
        fy += (dy / dl) * push;
      }
      x += fx * step * dtn;
      y += fy * step * dtn;
      if (x < 0) x += 1;
      else if (x > 1) x -= 1;
      if (y < 0) y += 1;
      else if (y > 1) y -= 1;
      this.px[i] = x;
      this.py[i] = y;
      this.spd[i] = Math.min(Math.hypot(fx, fy) * 0.18, 1);
      this.posData[i * 2] = x;
      this.posData[i * 2 + 1] = y;
    }
  }

  render(surface: ParticleSurfaceState): void {
    const gl = this.gl;
    const st = surface.settings;
    const P = st.params;
    const count = P.count ?? 1.0;
    const persist = P.persist ?? 0.93;
    const size = P.size ?? 2.6;
    const targetN = Math.min(4000, Math.max(40, Math.round(((surface.w * surface.h) / 1500) * count)));
    if (!this.N || Math.abs(targetN - this.N) > this.N * 0.12) this.alloc(targetN);
    if (!this.texs[0]) this.resize(surface.w, surface.h);
    this.sim(surface);

    const src = this.texs[0]!;
    const dstFbo = this.fbos[1]!;
    const dpr = Math.min(window.devicePixelRatio || 1, surface.dprCap);
    const activateProgram = gl.useProgram.bind(gl);

    gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo);
    gl.viewport(0, 0, this.w, this.h);
    gl.disable(gl.BLEND);
    activateProgram(this.fadeP);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    let loc = gl.getAttribLocation(this.fadeP, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform1i(gl.getUniformLocation(this.fadeP, 'u_tex'), 0);
    gl.uniform1f(gl.getUniformLocation(this.fadeP, 'u_fade'), persist);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    activateProgram(this.pointP);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.posData, gl.DYNAMIC_DRAW);
    const pl = gl.getAttribLocation(this.pointP, 'a_pos');
    gl.enableVertexAttribArray(pl);
    gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.spdBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.spd, gl.DYNAMIC_DRAW);
    const sl = gl.getAttribLocation(this.pointP, 'a_spd');
    gl.enableVertexAttribArray(sl);
    gl.vertexAttribPointer(sl, 1, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(this.pointP, 'u_size'), size);
    gl.uniform1f(gl.getUniformLocation(this.pointP, 'u_dpr'), dpr);
    gl.uniform3fv(gl.getUniformLocation(this.pointP, 'u_c1'), hexToRgb(st.colors[0]));
    gl.uniform3fv(gl.getUniformLocation(this.pointP, 'u_c2'), hexToRgb(st.colors[1]));
    gl.uniform3fv(gl.getUniformLocation(this.pointP, 'u_c3'), hexToRgb(st.colors[2]));
    gl.drawArrays(gl.POINTS, 0, this.N);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    activateProgram(this.presentP);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    loc = gl.getAttribLocation(this.presentP, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texs[1]!);
    gl.uniform1i(gl.getUniformLocation(this.presentP, 'u_tex'), 0);
    gl.uniform1f(gl.getUniformLocation(this.presentP, 'u_opacity'), st.opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.texs.reverse();
    this.fbos.reverse();
  }

  destroy(): void {
    const gl = this.gl;
    for (const tex of this.texs) {
      if (tex) gl.deleteTexture(tex);
    }
    for (const fbo of this.fbos) {
      if (fbo) gl.deleteFramebuffer(fbo);
    }
    gl.deleteBuffer(this.quad);
    gl.deleteBuffer(this.posBuf);
    gl.deleteBuffer(this.spdBuf);
    gl.deleteProgram(this.fadeP);
    gl.deleteProgram(this.presentP);
    gl.deleteProgram(this.pointP);
  }
}
