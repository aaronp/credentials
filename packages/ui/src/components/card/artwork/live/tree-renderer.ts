import { type LiveArtworkSettings, liveArtworkColors5 } from './live-artwork-defaults.js';

export type TreeSurfaceState = {
  readonly settings: LiveArtworkSettings;
  readonly time: number;
  readonly w: number;
  readonly h: number;
};

type Rgb = [number, number, number];

type Leaf = { t: number; side: number; size: number; ph: number; c: number; k: number };
type Node = { len: number; ang: number; w: number; depth: number; ph: number; kids: Node[]; leaves: Leaf[] };

function hexToRgb(hex: string): Rgb {
  let normalized = hex.replace('#', '');
  if (normalized.length === 3)
    normalized = normalized
      .split('')
      .map((c) => c + c)
      .join('');
  const n = Number.parseInt(normalized, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function palette5(colors: readonly string[]): Rgb[] {
  return liveArtworkColors5(colors).map(hexToRgb);
}

const TREE_CACHE: Record<string, Node> = {};

function buildTree(md: number, seed = 0): Node {
  const key = `${md}_${seed}`;
  const hit = TREE_CACHE[key];
  if (hit) return hit;
  let sd = 11 + seed * 7919;
  const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const mk = (depth: number, len: number, ang: number, w: number): Node => {
    const node: Node = { len, ang, w, depth, ph: rnd() * 6.28, kids: [], leaves: [] };
    if (depth < md) {
      const k = depth === 1 || rnd() < 0.25 ? 3 : 2;
      for (let i = 0; i < k; i++) {
        const spread = k === 3 ? (i - 1) * 0.6 : i ? 0.5 : -0.5;
        node.kids.push(
          mk(depth + 1, len * (0.7 + rnd() * 0.14), spread * (depth === 0 ? 0.6 : 1) + (rnd() - 0.5) * 0.4, w * 0.66),
        );
      }
    }
    if (depth >= md - 3) {
      const nl = depth === md ? 9 : depth === md - 3 ? 3 : 5;
      for (let i = 0; i < nl; i++) {
        node.leaves.push({
          t: 0.25 + rnd() * 0.9,
          side: (rnd() - 0.5) * 2.8,
          size: 0.7 + rnd() * 0.6,
          ph: rnd() * 6.28,
          c: rnd(),
          k: rnd(),
        });
      }
    }
    return node;
  };
  const root = mk(0, (0.83 * 0.23) / (1 - 0.77 ** (md + 1)), 0, 0.03);
  TREE_CACHE[key] = root;
  return root;
}

function treeGeo(t: number, params: Record<string, number>, pal: Rgb[], asp: number): Float32Array {
  const W = params.wind ?? 0.8;
  const G = params.gusts ?? 1;
  const F = params.foliage ?? 0.8;
  const out: number[] = [];
  const bark = pal[2]!.map((x) => x * 0.32 + 0.02) as Rgb;
  const X = (x: number) => (x / asp) * 2 - 1;
  const Y = (y: number) => y * 2 - 1;
  const gust = G * (0.5 * Math.sin(t * 0.37) + 0.3 * Math.sin(t * 0.91 + 1) + 0.2 * Math.sin(t * 2.1 + 2));
  const tri = (a: number[], b: number[], c: number[], col: Rgb) => {
    for (const P of [a, b, c]) {
      out.push(X(P[0]!), Y(P[1]!), col[0], col[1], col[2]);
    }
  };
  let S = 1;
  let T = 0;
  let barkT = bark;
  const tint = (c: Rgb): Rgb => c.map((x, i) => x + (pal[1]![i]! - x) * T) as Rgb;
  type LeafDraw = { x: number; y: number; a: number; L: Leaf };
  const leaves: LeafDraw[] = [];

  const walk = (nd: Node, x: number, y: number, pa: number) => {
    const sway =
      W * (0.015 + 0.02 * nd.depth) * (0.35 + 0.6 * Math.sin(t * 1.3 + nd.ph + nd.depth * 0.5) * 0.5 + gust * 0.6);
    const a = pa + nd.ang + sway;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    const x2 = x + dx * nd.len * S;
    const y2 = y + dy * nd.len * S;
    const w1 = (nd.w * S) / 2;
    const w2 = (nd.w * S * 0.66) / 2;
    const p1 = [x - dy * w1, y + dx * w1];
    const p2 = [x + dy * w1, y - dx * w1];
    const p3 = [x2 + dy * w2, y2 - dx * w2];
    const p4 = [x2 - dy * w2, y2 + dx * w2];
    tri(p1, p2, p3, barkT);
    tri(p1, p3, p4, barkT);
    for (const L of nd.leaves) {
      if (L.k < F) {
        const lt = Math.min(L.t, 1.1);
        leaves.push({
          x: x + dx * nd.len * S * lt,
          y: y + dy * nd.len * S * lt,
          a: a + L.side + Math.sin(t * (4 + L.ph) + L.ph) * 0.3 * W,
          L,
        });
      }
    }
    for (const k of nd.kids) walk(k, x2, y2, a);
  };

  const MD = Math.round(params.branches ?? 6);
  const cx = params.offset ?? 0.74;
  const N = Math.round(params.trees ?? 1);
  const slots = (
    [
      [0, 1, 0],
      [-0.3, 0.72, 1],
      [0.27, 0.66, 2],
      [-0.55, 0.55, 3],
      [0.5, 0.5, 4],
    ] as const
  )
    .slice(0, N)
    .sort((p, q) => p[1] - q[1]);

  for (const [o, sc, seed] of slots) {
    S = sc;
    T = (1 - sc) * 0.5;
    barkT = tint(bark);
    leaves.length = 0;
    const fx = (((cx + o * 0.6) % 1) + 1) % 1;
    const bx = asp * fx;
    const by = 0.14 + 0.05 * Math.cos((bx - asp * cx) * 1.6) - 0.02 + (1 - sc) * 0.07;
    walk(buildTree(MD, seed), bx, by, 0);
    for (const { x, y, a, L } of leaves) {
      const flip = Math.cos(t * (1.5 + L.c) * (0.4 + W) + L.ph);
      const fxLeaf = 0.25 + 0.75 * Math.abs(flip);
      const len = 0.03 * L.size * S;
      const wid = 0.012 * L.size * fxLeaf * S;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const P = (u: number, w: number): number[] => [x + sa * u * len + ca * w * wid, y + ca * u * len - sa * w * wid];
      const m = Math.min(1, L.c * 0.75 + Math.max(0, y - 0.45) * 0.9);
      const sh = (0.6 + 0.4 * fxLeaf) * (flip < 0 ? 0.82 : 1);
      const col = tint(pal[3]!.map((c, i) => (c + (pal[4]![i]! - c) * m) * sh) as Rgb);
      const b = P(0, 0);
      const pts = [P(0.25, 0.8), P(0.55, 1), P(1, 0), P(0.55, -1), P(0.25, -0.8)];
      for (let i = 0; i < pts.length - 1; i++) tri(b, pts[i]!, pts[i + 1]!, col);
    }
  }
  return new Float32Array(out);
}

const GVS = `attribute vec2 p;attribute vec3 col;varying vec3 vc;void main(){gl_Position=vec4(p,0.,1.);vc=col;}`;
const GFS = `precision mediump float;varying vec3 vc;uniform float u_opacity;void main(){gl_FragColor=vec4(vc,u_opacity);}`;

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Tree renderer shader error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export class TreeRenderer {
  private readonly prog: WebGLProgram;
  private readonly buf: WebGLBuffer;
  private readonly locP: number;
  private readonly locCol: number;
  private readonly uOpacity: WebGLUniformLocation | null;

  static create(gl: WebGLRenderingContext): TreeRenderer | null {
    const vs = compile(gl, gl.VERTEX_SHADER, GVS);
    const fs = compile(gl, gl.FRAGMENT_SHADER, GFS);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Tree renderer link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(prog);
      return null;
    }
    return new TreeRenderer(gl, prog, buf);
  }

  private constructor(
    private readonly gl: WebGLRenderingContext,
    prog: WebGLProgram,
    buf: WebGLBuffer,
  ) {
    this.prog = prog;
    this.buf = buf;
    this.locP = gl.getAttribLocation(prog, 'p');
    this.locCol = gl.getAttribLocation(prog, 'col');
    this.uOpacity = gl.getUniformLocation(prog, 'u_opacity');
  }

  render(surface: TreeSurfaceState): void {
    const gl = this.gl;
    const asp = surface.w / Math.max(1, surface.h);
    const pal = palette5(surface.settings.colors);
    const t = surface.time * surface.settings.speed;
    const data = treeGeo(t, surface.settings.params, pal, asp);
    if (data.length === 0) return;
    // Bound alias — biome otherwise treats gl.useProgram as a React hook.
    const activateProgram = gl.useProgram.bind(gl);
    activateProgram(this.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const stride = 5 * 4;
    if (this.locP >= 0) {
      gl.enableVertexAttribArray(this.locP);
      gl.vertexAttribPointer(this.locP, 2, gl.FLOAT, false, stride, 0);
    }
    if (this.locCol >= 0) {
      gl.enableVertexAttribArray(this.locCol);
      gl.vertexAttribPointer(this.locCol, 3, gl.FLOAT, false, stride, 8);
    }
    if (this.uOpacity) gl.uniform1f(this.uOpacity, surface.settings.opacity);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 5);
    // Don't leave the color attrib enabled — it breaks the fullscreen quad pass.
    if (this.locCol >= 0) gl.disableVertexAttribArray(this.locCol);
  }

  destroy(): void {
    this.gl.deleteBuffer(this.buf);
    this.gl.deleteProgram(this.prog);
  }
}
