import type { LiveArtwork } from '../../../../types.js';
import { CARD_LIVE_SHADERS } from './card-live-shaders.js';

export type LiveArtworkParamDef = {
  readonly key: string;
  readonly uniform?: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly def: number;
};

export type LiveArtworkPalette = readonly [string, string, string] | readonly [string, string, string, string, string];

export type LiveArtworkShaderDef = {
  readonly id: LiveArtwork;
  readonly name: string;
  readonly hint: string;
  readonly palette: LiveArtworkPalette;
  readonly palettes?: readonly { readonly name: string; readonly colors: LiveArtworkPalette }[];
  readonly renderMode?: 'shader' | 'particles' | 'tree';
  /** Extra GLSL helpers prepended after NOISE_GLSL (card-effect studio shaders). */
  readonly helpers?: 'card';
  readonly frag?: string;
  readonly params: readonly LiveArtworkParamDef[];
};

const NEBULA_FRAG = `
uniform float u_density; uniform float u_warp; uniform float u_stars; uniform float u_glow;
void main(){
  vec2 uv=gl_FragCoord.xy/u_res;
  float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp, uv.y-0.5);
  float t=u_time*0.05*u_speed;
  vec3 q=vec3(p*2.2, t);
  vec3 w=vec3(fbm(q), fbm(q+vec3(3.1,1.7,2.0)), fbm(q+vec3(-2.3,4.1,1.0)));
  float d=fbm(q + u_warp*w);
  d=d*0.5+0.5;
  float dens=pow(smoothstep(0.25,0.95,d),1.6)*u_density;
  vec3 col=mix(u_c1,u_c2,smoothstep(0.0,0.55,d));
  col=mix(col,u_c3,smoothstep(0.5,1.0,d));
  col*=0.75+0.5*vec3(0.5+0.5*p.x,0.55,0.6-0.4*p.x);
  vec3 res=col*dens*1.5;
  res+=u_c1*0.18;
  vec2 mp=vec2((u_mouse.x-0.5)*asp, u_mouse.y-0.5);
  float md=length(p-mp);
  float glow=u_inside*exp(-md*md/max(u_glow*u_glow,0.001));
  res+=glow*mix(u_c3,vec3(1.0),0.5)*(0.5+1.3*dens);
  vec2 sg=uv*u_res/2.5;
  vec2 cell=floor(sg);
  float hh=hash21(cell);
  float star=step(0.985,hh);
  float tw=0.5+0.5*sin(u_time*3.0+hh*40.0);
  float sp=star*smoothstep(0.45,0.0,length(fract(sg)-0.5))*tw*u_stars;
  res+=sp*mix(vec3(0.85,0.9,1.0),u_c3,0.3);
  vec3 rip=rippleAt(p);
  res+=rip.z*mix(u_c3,vec3(1.0),0.6)*1.6;
  res=applyGrain(res,uv);
  gl_FragColor=vec4(res,u_opacity);
}`;

const PLASMA_FRAG = `
uniform float u_pscale; uniform float u_pull; uniform float u_irid;
vec3 pal(float t){
  float x=fract(t);
  vec3 a=mix(u_c1,u_c2,smoothstep(0.0,0.5,x));
  vec3 b=mix(u_c2,u_c3,smoothstep(0.5,1.0,x));
  return mix(a,b,step(0.5,x));
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp,uv.y-0.5);
  vec2 mp=vec2((u_mouse.x-0.5)*asp,u_mouse.y-0.5);
  float t=u_time*0.1*u_speed;
  vec2 toM=p-mp; float md=length(toM);
  vec2 pull=-normalize(toM+1e-5)*u_pull*u_inside*exp(-md*1.8);
  vec2 perp=vec2(-toM.y,toM.x);
  pull+=perp*u_pull*0.7*u_inside*exp(-md*1.8);
  vec2 pp=p+pull;
  vec3 q=vec3(pp*u_pscale,t);
  float n1=snoise(q);
  float n2=snoise(q*1.7+n1+vec3(10.0));
  float n3=snoise(q*0.6-n2+vec3(-5.0));
  float v=n1+0.6*n2+0.45*n3;
  float ph=v*0.6 + md*u_irid*0.3 + t*0.5;
  vec3 col=pal(ph);
  float band=0.5+0.5*sin(v*3.1416*1.5);
  col*=0.5+0.75*band;
  float ridge=smoothstep(0.7,1.0,band);
  col+=ridge*mix(u_c3,vec3(1.0),0.4)*0.55;
  col+=u_inside*exp(-md*md*3.0)*mix(u_c3,vec3(1.0),0.5)*0.55;
  vec3 rip=rippleAt(p);
  col+=rip.z*1.2*mix(u_c3,vec3(1.0),0.5);
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

const AURORA_FRAG = `
uniform float u_bands; uniform float u_height; uniform float u_heat; uniform float u_shimmer;
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp,uv.y-0.5);
  float t=u_time*0.12*u_speed;
  float mxd=abs(uv.x-u_mouse.x);
  float myd=abs(uv.y-u_mouse.y);
  float heat=u_inside*exp(-mxd*mxd*8.0)*(0.6+0.4*exp(-myd*myd*4.0));
  vec3 col=vec3(0.0);
  for(int i=0;i<5;i++){
    float fi=float(i);
    float base=0.26+0.13*fi;
    float wob=snoise2(vec2(uv.x*u_bands + fi*3.0, t + fi))*0.5;
    float wob2=snoise2(vec2(uv.x*u_bands*2.3 - fi, t*1.5))*0.25;
    float yc=base + (wob+wob2)*u_height + heat*u_heat;
    float thick=0.035+0.02*sin(fi+t);
    float band=exp(-pow((uv.y-yc)/thick,2.0));
    float shim=0.7+0.3*sin(uv.x*40.0 - t*6.0 + fi*2.0)*u_shimmer;
    vec3 bc=mix(u_c2,u_c3, fract(fi*0.27+0.3*sin(t*0.3)));
    bc=mix(bc,u_c1,0.12);
    col+=band*bc*shim*(1.0+heat*1.6);
  }
  col+=mix(u_c1*0.45, u_c1*0.04, uv.y);
  vec2 sg=uv*u_res/3.0; vec2 cell=floor(sg);
  float hh=hash21(cell); float star=step(0.99,hh)*smoothstep(0.3,0.55,uv.y);
  col+=star*smoothstep(0.45,0.0,length(fract(sg)-0.5))*0.8;
  vec3 rip=rippleAt(p);
  col+=rip.z*mix(u_c3,vec3(1.0),0.5)*1.2;
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

const WARP_FRAG = `
uniform float u_lens; uniform float u_density2; uniform float u_chroma; uniform float u_grid;
float starLayer(vec2 sp, float scale, float thr){
  vec2 g=sp*scale; vec2 c=floor(g); float h=hash21(c);
  float s=step(thr,h);
  float tw=0.6+0.4*sin(u_time*2.0+h*30.0);
  return s*smoothstep(0.5,0.0,length(fract(g)-0.5))*tw;
}
vec3 scene(vec2 sp){
  vec3 col=vec3(0.0);
  float st=starLayer(sp,18.0*u_density2,0.93)+starLayer(sp*1.7+5.0,30.0*u_density2,0.95)*0.6;
  col+=st*mix(vec3(0.75,0.82,1.0),u_c3,0.4);
  float n=fbm(vec3(sp*3.0, u_time*0.03));
  col+=mix(u_c1,u_c2,n*0.5+0.5)*0.28;
  vec2 gg=abs(fract(sp*8.0)-0.5);
  float grid=smoothstep(0.02,0.0,min(gg.x,gg.y))*u_grid;
  col+=grid*u_c2*0.6;
  return col;
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp,uv.y-0.5);
  vec2 mp=vec2((u_mouse.x-0.5)*asp,u_mouse.y-0.5);
  vec2 toM=p-mp; float md=length(toM);
  float well=u_lens*u_inside/(md*md*6.0+0.25);
  vec2 dir=normalize(toM+1e-5);
  vec2 disp=dir*well;
  vec3 rip=rippleAt(p);
  disp+=rip.xy*0.16;
  vec2 sp=p+disp;
  float ca=(well+rip.z*0.4)*u_chroma*0.04;
  vec3 col;
  col.r=scene(sp+dir*ca).r;
  col.g=scene(sp).g;
  col.b=scene(sp-dir*ca).b;
  col+=u_inside*exp(-md*md*5.0)*mix(u_c3,vec3(1.0),0.4)*0.65;
  col+=rip.z*1.0*u_c3;
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

const TIDE_FRAG = `
uniform float u_waveScale; uniform float u_swell; uniform float u_sheenBands; uniform float u_sheen;
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp, uv.y-0.5);
  vec2 mp=vec2((u_mouse.x-0.5)*asp, u_mouse.y-0.5);
  float t=u_time*0.05*u_speed;
  float md=length(p-mp);
  float swell=u_inside*u_swell*exp(-md*md*3.0);
  float field=0.0, amp=0.6;
  vec2 q=p*u_waveScale;
  for(int i=0;i<4;i++){
    field += amp*snoise2(q + vec2(t*(1.0+float(i)*0.25), -t*0.5));
    q*=1.7; amp*=0.55;
  }
  field += swell*0.8;
  vec3 rip=rippleAt(p);
  field += rip.z*0.5;
  float v=clamp(field*0.5+0.5, 0.0, 1.0);
  float band=0.5+0.5*sin(v*6.2831*u_sheenBands + t*1.6);
  vec3 col=mix(u_c1, u_c2, smoothstep(0.18,0.88,v));
  col=mix(col, u_c3, pow(band,2.0)*u_sheen);
  col*=0.82+0.26*(1.0-uv.y);
  col+=u_inside*exp(-md*md*4.0)*u_c3*0.16;
  col+=rip.z*u_c3*0.5;
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

const VERDANT_FRAG = `
uniform float u_cell; uniform float u_sway; uniform float u_sun; uniform float u_dapple;
vec2 cellHash(vec2 p){
  p=vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)));
  return fract(sin(p)*43758.5453);
}
vec2 voro(vec2 x, float t){
  vec2 n=floor(x), f=fract(x);
  float f1=2.0, cr=0.0;
  for(int j=-1;j<=1;j++){
    for(int i=-1;i<=1;i++){
      vec2 g=vec2(float(i),float(j));
      vec2 o=cellHash(n+g);
      o=0.5+0.45*sin(t + 6.2831*o);
      vec2 r=g+o-f;
      float d=dot(r,r);
      if(d<f1){ f1=d; cr=hash21(n+g); }
    }
  }
  return vec2(sqrt(f1), cr);
}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp, uv.y-0.5);
  vec2 mp=vec2((u_mouse.x-0.5)*asp, u_mouse.y-0.5);
  float t=u_time*0.18*u_speed;
  vec2 sway=vec2(snoise2(p*0.6+t*0.3), snoise2(p*0.6-t*0.3))*u_sway*0.14;
  vec2 q=(p+sway)*u_cell + 12.0;
  vec2 vc=voro(q, t);
  float body=smoothstep(0.55,0.06, vc.x);
  vec3 leaf=mix(u_c2, u_c3, 0.25+0.7*vc.y);
  leaf=mix(u_c1, leaf, 0.88);
  vec3 col=mix(u_c1*0.45, leaf, body);
  float dap=fbm(vec3(p*2.1, t*0.5));
  col+=smoothstep(0.55,0.92,dap)*u_dapple*u_c3*0.45;
  float md=length(p-mp);
  float pool=u_inside*exp(-md*md/max(u_sun*u_sun,0.001));
  col+=pool*mix(u_c3,vec3(1.0),0.4)*0.6*(0.4+body);
  vec3 rip=rippleAt(p);
  col+=rip.z*u_c3*0.8;
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

const OUTRUN_FRAG = `
uniform float u_gridDensity; uniform float u_sunSize; uniform float u_scan; uniform float u_steer;
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y;
  vec2 p=vec2((uv.x-0.5)*asp, uv.y-0.5);
  float t=u_time*u_speed;
  float steer=(u_mouse.x-0.5)*u_steer*u_inside;
  float hy=0.5 + (u_mouse.y-0.5)*0.12*u_inside;
  vec3 col;
  if(uv.y>hy){
    float sy=(uv.y-hy)/max(1.0-hy,0.001);
    col=mix(u_c2*0.45, u_c1, sy);
    col=mix(col, u_c1*0.25, sy*sy);
    vec2 sunc=vec2(0.5+steer*0.5, hy+0.015);
    float sd=length((uv-sunc)*vec2(asp,1.0))/u_sunSize;
    float sun=smoothstep(1.0,0.62,sd);
    float bands=smoothstep(0.0,0.025, sin((uv.y-hy)*120.0));
    float bandMask=mix(1.0, bands, smoothstep(hy+u_sunSize*0.55, hy, uv.y));
    vec3 sunCol=mix(u_c2, vec3(1.0,0.85,0.35), smoothstep(0.0,1.0,(uv.y-hy)/u_sunSize));
    col=mix(col, sunCol, sun*bandMask);
    col+=sun*0.25*u_c2;
    vec2 sg=uv*u_res/4.0; float hh=hash21(floor(sg));
    col+=step(0.99,hh)*smoothstep(0.4,0.0,length(fract(sg)-0.5))*0.7*sy;
  } else {
    float d=hy-uv.y;
    float z=1.0/(d+0.012);
    float zz=z*0.55 - t*2.0;
    float xx=(uv.x-0.5+steer*0.25)*z*u_gridDensity*0.3;
    float gz=smoothstep(0.06,0.0, abs(fract(zz)-0.5));
    float gx=smoothstep(0.06,0.0, abs(fract(xx)-0.5));
    float grid=max(gz,gx)*smoothstep(0.0,0.04,d);
    col=u_c1*0.22;
    col+=grid*mix(u_c3,u_c2,0.4)*1.1;
    col+=u_c2*exp(-d*14.0)*0.55;
  }
  vec3 rip=rippleAt(p);
  col+=rip.z*u_c3*1.2;
  float scan=0.5+0.5*sin(uv.y*u_res.y*0.7);
  col*=1.0-u_scan*0.4*scan;
  col=applyGrain(col,uv);
  gl_FragColor=vec4(col,u_opacity);
}`;

export const LIVE_ARTWORK_SHADERS: readonly LiveArtworkShaderDef[] = [
  {
    id: 'nebula',
    name: 'Nebula',
    hint: 'Cosmic gas lit by your cursor',
    palette: ['#0a0823', '#6d28d9', '#3b82f6'],
    frag: NEBULA_FRAG,
    params: [
      { key: 'density', uniform: 'u_density', label: 'Gas density', min: 0.3, max: 2.0, step: 0.01, def: 1.05 },
      { key: 'warp', uniform: 'u_warp', label: 'Turbulence', min: 0.0, max: 2.5, step: 0.01, def: 1.15 },
      { key: 'stars', uniform: 'u_stars', label: 'Starfield', min: 0.0, max: 1.5, step: 0.01, def: 0.85 },
      { key: 'glow', uniform: 'u_glow', label: 'Light radius', min: 0.1, max: 1.2, step: 0.01, def: 0.45 },
    ],
  },
  {
    id: 'plasma',
    name: 'Plasma',
    hint: 'Liquid metal swirling toward the cursor',
    palette: ['#1a0530', '#c026d3', '#f59e0b'],
    frag: PLASMA_FRAG,
    params: [
      { key: 'pscale', uniform: 'u_pscale', label: 'Flow scale', min: 0.8, max: 4.0, step: 0.01, def: 2.0 },
      { key: 'pull', uniform: 'u_pull', label: 'Cursor pull', min: 0.0, max: 0.6, step: 0.005, def: 0.26 },
      { key: 'irid', uniform: 'u_irid', label: 'Iridescence', min: 0.0, max: 3.0, step: 0.01, def: 1.2 },
    ],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    hint: 'Heat from your cursor lifts the ribbons',
    palette: ['#02101a', '#10b981', '#22d3ee'],
    frag: AURORA_FRAG,
    params: [
      { key: 'bands', uniform: 'u_bands', label: 'Wave detail', min: 1.0, max: 8.0, step: 0.1, def: 3.2 },
      { key: 'height', uniform: 'u_height', label: 'Wave height', min: 0.0, max: 0.4, step: 0.005, def: 0.17 },
      { key: 'heat', uniform: 'u_heat', label: 'Heat lift', min: 0.0, max: 0.5, step: 0.005, def: 0.24 },
      { key: 'shimmer', uniform: 'u_shimmer', label: 'Shimmer', min: 0.0, max: 1.5, step: 0.01, def: 0.85 },
    ],
  },
  {
    id: 'flux',
    name: 'Flux',
    hint: 'Particles flow and chase your cursor',
    renderMode: 'particles',
    palette: ['#040a14', '#3b82f6', '#a5f3fc'],
    params: [
      { key: 'count', label: 'Particle count', min: 0.2, max: 2.5, step: 0.05, def: 1.0 },
      { key: 'persist', label: 'Trail length', min: 0.8, max: 0.985, step: 0.005, def: 0.93 },
      { key: 'attract', label: 'Cursor pull', min: 0.0, max: 3.0, step: 0.05, def: 1.3 },
      { key: 'size', label: 'Particle size', min: 1.0, max: 6.0, step: 0.1, def: 2.6 },
    ],
  },
  {
    id: 'warp',
    name: 'Warp',
    hint: 'Gravity well bending a starfield',
    palette: ['#070617', '#7c3aed', '#60a5fa'],
    frag: WARP_FRAG,
    params: [
      { key: 'lens', uniform: 'u_lens', label: 'Lens strength', min: 0.0, max: 0.5, step: 0.005, def: 0.18 },
      { key: 'density2', uniform: 'u_density2', label: 'Star density', min: 0.3, max: 2.0, step: 0.01, def: 1.0 },
      { key: 'chroma', uniform: 'u_chroma', label: 'Chromatic', min: 0.0, max: 2.0, step: 0.01, def: 1.0 },
      { key: 'grid', uniform: 'u_grid', label: 'Grid overlay', min: 0.0, max: 1.0, step: 0.01, def: 0.0 },
    ],
  },
  {
    id: 'tide',
    name: 'Tide',
    hint: 'Calm water that breathes under your touch',
    palette: ['#0c1a24', '#3f7d9c', '#bfe3d8'],
    frag: TIDE_FRAG,
    params: [
      { key: 'waveScale', uniform: 'u_waveScale', label: 'Wave scale', min: 0.5, max: 3.0, step: 0.01, def: 1.4 },
      { key: 'swell', uniform: 'u_swell', label: 'Cursor swell', min: 0.0, max: 1.5, step: 0.01, def: 0.55 },
      { key: 'sheenBands', uniform: 'u_sheenBands', label: 'Sheen bands', min: 0.5, max: 4.0, step: 0.05, def: 1.6 },
      { key: 'sheen', uniform: 'u_sheen', label: 'Sheen', min: 0.0, max: 1.0, step: 0.01, def: 0.55 },
    ],
  },
  {
    id: 'verdant',
    name: 'Verdant',
    hint: 'Dappled light through a living canopy',
    palette: ['#06160c', '#2f9e44', '#bef264'],
    frag: VERDANT_FRAG,
    params: [
      { key: 'cell', uniform: 'u_cell', label: 'Leaf size', min: 1.5, max: 8.0, step: 0.05, def: 4.0 },
      { key: 'sway', uniform: 'u_sway', label: 'Sway', min: 0.0, max: 2.0, step: 0.02, def: 0.8 },
      { key: 'sun', uniform: 'u_sun', label: 'Light pool', min: 0.1, max: 1.0, step: 0.01, def: 0.4 },
      { key: 'dapple', uniform: 'u_dapple', label: 'Dapple', min: 0.0, max: 1.5, step: 0.01, def: 0.7 },
    ],
  },
  {
    id: 'outrun',
    name: 'Outrun',
    hint: 'Neon synthwave horizon you can steer',
    palette: ['#190a2e', '#ff2d6b', '#21d4fd'],
    frag: OUTRUN_FRAG,
    params: [
      { key: 'gridDensity', uniform: 'u_gridDensity', label: 'Grid density', min: 2.0, max: 20.0, step: 0.1, def: 8.0 },
      { key: 'sunSize', uniform: 'u_sunSize', label: 'Sun size', min: 0.1, max: 0.6, step: 0.01, def: 0.32 },
      { key: 'scan', uniform: 'u_scan', label: 'Scanlines', min: 0.0, max: 1.0, step: 0.01, def: 0.45 },
      { key: 'steer', uniform: 'u_steer', label: 'Steer', min: 0.0, max: 1.5, step: 0.01, def: 0.7 },
    ],
  },
  ...CARD_LIVE_SHADERS.map((entry) => ({ ...entry, helpers: 'card' as const })),
];

const SHADER_BY_ID = new Map(LIVE_ARTWORK_SHADERS.map((entry) => [entry.id, entry]));

export function liveArtworkShader(id: LiveArtwork): LiveArtworkShaderDef {
  const entry = SHADER_BY_ID.get(id);
  if (!entry) throw new Error(`unknown live artwork: ${id}`);
  return entry;
}
