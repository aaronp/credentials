/**
 * Shared helpers for Card Effects studio shaders.
 * Uses 2D fbm (ce_fbm) — distinct from NOISE_GLSL's 3D fbm(vec3).
 * Palette: five stops via u_ce0..u_ce4 (uploaded by ShaderSurface).
 */
export const CARD_EFFECT_GLSL = `
#define r u_res
#define t (u_time*u_speed)
vec3 ce0(){return u_ce0;}
vec3 ce1(){return u_ce1;}
vec3 ce2(){return u_ce2;}
vec3 ce3(){return u_ce3;}
vec3 ce4(){return u_ce4;}
float ce_h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 ce_h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float ce_n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(ce_h(i),ce_h(i+vec2(1,0)),f.x),mix(ce_h(i+vec2(0,1)),ce_h(i+vec2(1,1)),f.x),f.y);}
float ce_fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*ce_n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
vec3 ce_ramp(float x){x=clamp(x,0.,1.)*4.;
 if(x<1.)return mix(ce0(),ce1(),x);if(x<2.)return mix(ce1(),ce2(),x-1.);if(x<3.)return mix(ce2(),ce3(),x-2.);return mix(ce3(),ce4(),x-3.);}
vec3 ce_clouds(vec3 col,vec2 q,float y0,float cov,float spd,vec3 sky,vec3 lt){
 vec2 p=q*vec2(1.1,3.2)+vec2(-t*.06*spd,0.);
 float f=ce_fbm(p+ce_fbm(p*.6+3.)*.6);
 float a=smoothstep(.66-cov*.3,.78-cov*.3,f)*smoothstep(y0,y0+.18,q.y)*step(.001,cov);
 float sh=ce_fbm(p*2.+vec2(-t*.02*spd,.4));
 vec3 cc=mix(sky,vec3(1.),.45+.4*dot(sky,vec3(.33)));
 cc=mix(cc,cc*.72,smoothstep(.4,.7,sh))+lt*.18;
 return mix(col,cc,a*.92);}
float ce_stars(vec2 q,float s){vec2 g=q*s;vec2 id=floor(g);float hs=ce_h(id);vec2 o=ce_h2(id)-.5;
 return smoothstep(.15,0.,length(fract(g)-.5-o*.6))*step(.982,hs)*(.6+.4*sin(t*2.+hs*80.));}
`;

/** Declared before NOISE_GLSL so GLSL ES 1.0 uniform-order rules are satisfied. */
export const CARD_EFFECT_UNIFORMS = `
uniform vec3 u_ce0; uniform vec3 u_ce1; uniform vec3 u_ce2; uniform vec3 u_ce3; uniform vec3 u_ce4;
`;
