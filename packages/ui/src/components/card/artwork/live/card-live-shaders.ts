import type { LiveArtwork } from '../../../../types.js';

export type CardPalette = readonly [string, string, string, string, string];

/** Ported from docs/designs/new-effects/Card Effects.dc.html — helpers:'card' added when registered. */
export type CardLiveShaderDef = {
  readonly id: LiveArtwork;
  readonly name: string;
  readonly hint: string;
  readonly palette: CardPalette;
  readonly palettes: readonly { readonly name: string; readonly colors: CardPalette }[];
  readonly renderMode?: 'shader' | 'particles' | 'tree';
  readonly frag: string;
  readonly params: readonly {
    readonly key: string;
    readonly uniform?: string;
    readonly label: string;
    readonly min: number;
    readonly max: number;
    readonly step: number;
    readonly def: number;
  }[];
};

const FIRE_FRAG = `
uniform float u_flameH; uniform float u_turb;
void main(){
 vec2 uv=gl_FragCoord.xy/r;vec2 q=vec2(uv.x*r.x/r.y,uv.y);
 vec2 w=vec2(ce_fbm(q*3.+vec2(0.,-t*1.2)),ce_fbm(q*3.+vec2(5.2,-t*1.5)));
 float f=ce_fbm(q*vec2(3.,2.)+u_turb*w*1.6-vec2(0.,t*2.));
 float s=f-uv.y/u_flameH+.35; s+=.08*sin(uv.x*14.+t*2.)*(1.-uv.y);
 float v=smoothstep(0.,.9,s*1.6); float g=exp(-uv.y*3./u_flameH)*.18;
 vec3 col=ce_ramp(v+g);
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const WHEAT_FRAG = `
uniform float u_wind; uniform float u_gusts; uniform float u_horH;
uniform float u_horCurve; uniform float u_horOff; uniform float u_cloud; uniform float u_cloudSpd;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 col=mix(ce1(),ce0(),smoothstep(.4,1.,uv.y));
 float hor=u_horH+u_horCurve*.3*(.5-2.*pow(uv.x-.5-u_horOff*.5,2.))+.02*ce_fbm(vec2(q.x*1.5,3.));
 vec2 sp=vec2(asp*.78,u_horH+.06+max(u_horCurve,0.)*.15);
 col+=ce4()*exp(-length(q-sp)*5.)*.6; col=mix(col,ce4(),smoothstep(.055,.05,length(q-sp))*.9);
 col=ce_clouds(col,q,hor,u_cloud,u_cloudSpd,ce1(),ce4()*exp(-length(q-sp)*3.));
 if(uv.y<hor){
  float d=(hor-uv.y)/hor;
  float g=ce_fbm(vec2(q.x*1.2-t*.5*u_wind,uv.y*2.))*u_gusts;
  float wave=sin(q.x*5.-t*2.*u_wind+d*6.+g*5.);
  float px=q.x+wave*.006*u_wind*d;
  float tex=.5*ce_n(vec2(px*mix(250.,60.,d),uv.y*30.))+.5*ce_fbm(vec2(px*8.,uv.y*20.));
  vec3 fc=mix(ce2(),ce3(),clamp(.3+.25*wave*u_wind+tex*.55-d*.2,0.,1.));
  fc+=ce4()*.15*exp(-abs(q.x-sp.x)*3.)*(1.-d);
  col=mix(fc,ce1(),exp(-d*7.)*.55);
 }
 for(float k=0.;k<18.;k++){
  float z=pow(14.,1.-k/17.); float sc=1./z;
  float base=hor-(hor+.03)*sc;
  float H=.27*sc; float y=uv.y-base;
  if(y>0.&&y<H*1.1){
   float ht=clamp(y/H,0.,1.);
   float g=ce_fbm(vec2(q.x*1.5-t*.6*u_wind,k*3.))*u_gusts;
   float bend=u_wind*.05*sc*ht*ht*(sin(t*1.7+q.x*2.+k)*.5+g*1.2);
   float cw=.017*sc;
   float xs=q.x-bend+k*.37;
   float id=floor(xs/cw); float hr=ce_h(vec2(id,k*17.));
   float top=H*(.72+.28*hr);
   float dx=(fract(xs/cw)-.5-(hr-.5)*.4)*cw;
   float px=1./r.y; float sw=max(.0011*sc,px*.6);
   float stem=smoothstep(sw+px,sw,abs(dx))*step(y,top-.015*sc);
   vec2 hd=vec2(dx/max(.005*sc,px*1.2),(y-(top-.016*sc))/max(.025*sc,px*2.));
   float head=smoothstep(1.,.75,length(hd));
   float grain=.75+.25*sin(hd.y*10.);
   vec3 scol=mix(ce2()*(.85-.5*sc),ce3()*(1.05-.5*sc),ht)*mix(1.,grain,head)+ce4()*.2*head*hr;
   scol=mix(scol,ce1(),exp(-(hor-base)/hor*7.)*.55);
   col=mix(col,scol,max(stem,head));
  }
 }
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const TREE_FRAG = `
uniform float u_offset; uniform float u_cloud; uniform float u_cloudSpd;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 col=mix(ce1(),ce0(),smoothstep(.1,1.,uv.y));
 col=ce_clouds(col,q,.3,u_cloud,u_cloudSpd,ce1(),vec3(0.));
 float bx=asp*u_offset;
 float gy=.14+.05*cos((q.x-bx)*1.6);
 float g=smoothstep(gy+.003,gy-.003,uv.y);
 vec3 gc=ce2()*(.75+.2*ce_n(vec2(q.x*200.,uv.y*30.))+.25*uv.y/gy);
 gc*=1.-.3*exp(-pow((q.x-bx-.04)/.25,2.)-pow((uv.y-gy+.02)/.04,2.));
 col=mix(col,gc,g);
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const LEAVES_FRAG = `
uniform float u_density; uniform float u_spin; uniform float u_fall;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 bg=mix(ce1(),ce0(),uv.y)*(.85+.3*ce_fbm(q*2.+t*.05)); vec3 col=bg;
 for(float L=0.;L<4.;L++){
  float s=4.6-L*.9;
  vec2 p=q*s+vec2(L*13.7,L*5.1);
  p.y+=t*u_fall*(.35+.12*L); p.x-=t*.12*(1.+L*.3);
  vec2 id=floor(p); vec2 hr=ce_h2(id+L*7.3);
  float on=step(ce_h(id+5.5+L),u_density);
  vec2 lp=fract(p)-.5;
  float sway=sin(t*1.3*u_fall+hr.y*6.28);
  vec2 d=lp-((hr-.5)*.28+vec2(sway*.12,0.));
  float ang=t*u_spin*(hr.x-.5)*3.+hr.y*6.28+sway*.6;
  d=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*d;
  float fl=cos(t*u_spin*1.7*(.5+hr.x)+hr.y*9.);
  d.x/=max(abs(fl),.12);
  float yy=d.y/.16;
  float edge=max(.075*(1.-yy*yy)*(1.+.3*yy),0.);
  float aa=1.5*s/r.y;
  float leaf=smoothstep(aa,-aa,abs(d.x)-edge)*step(abs(yy),1.);
  float vein=smoothstep(.008,0.,abs(d.x))*step(abs(yy),.9);
  vec3 lc=mix(ce2(),ce3(),ce_h(id+3.1)); lc=mix(lc,ce4(),step(.72,ce_h(id+9.2)));
  lc*=(.55+.45*abs(fl))*(1.-.25*vein);
  lc=mix(bg,lc,.45+.18*L);
  col=mix(col,lc,leaf*on);
 }
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const STORM_FRAG = `
uniform float u_rain; uniform float u_lightning; uniform float u_wind;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 float tt=t*u_lightning*.6; float id=floor(tt); float fr=fract(tt); float hr=ce_h(vec2(id,4.1));
 float fl=u_lightning>0.01?step(.3,hr)*(exp(-fr*14.)+.7*exp(-abs(fr-.07)*60.)):0.;
 float fx=(.2+.7*ce_h(vec2(id,8.3)))*asp;
 vec2 cp=q*vec2(1.2,2.2)+vec2(-t*.08*(1.+u_wind),0.);
 float f=ce_fbm(cp+ce_fbm(cp*1.5+t*.05)*1.2);
 float cov=smoothstep(.25,.75,f+uv.y*.35);
 vec3 col=mix(ce2(),mix(ce0(),ce1(),smoothstep(.3,.9,f)),cov);
 col=mix(col,ce2()*.8,smoothstep(.4,0.,uv.y)*.5);
 col+=ce4()*fl*(.12+.8*cov*f*exp(-abs(q.x-fx)*2.5));
 float path=fx+(ce_fbm(vec2(uv.y*3.,id))-.5)*.35+(ce_n(vec2(uv.y*25.,id*3.))-.5)*.04;
 float bd=abs(q.x-path);
 float bolt=(smoothstep(.004,0.,bd)+.006/(bd+.006)*.35)*step(.55,hr)*smoothstep(0.,.15,uv.y);
 col+=ce4()*bolt*fl*1.5;
 for(float i=0.;i<3.;i++){
  vec2 rp=q; rp.x+=rp.y*u_wind*.35+i*.31;
  rp*=vec2(70.+i*40.,6.+i*2.);
  rp.y+=t*(14.+5.*i);
  vec2 id2=floor(rp); float rh=ce_h(id2+i*11.);
  vec2 lp=fract(rp);
  float m=step(rh,u_rain*.45);
  float s=(1.-lp.y)*smoothstep(0.,.05,lp.y)*smoothstep(.14,.03,abs(lp.x-.5));
  col+=ce3()*m*s*(.14+.09*i)*(1.+fl*2.);
 }
 col*=1.-.3*length(uv-.5);
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const OCEAN_FRAG = `
uniform float u_waveH; uniform float u_chop; uniform float u_horH;
uniform float u_waveSpd; uniform float u_sunSpd; uniform float u_sunPos;
uniform float u_sunArc; uniform float u_replayPause;
float oct(vec2 uv,float ch){uv+=ce_n(uv)*2.-1.;vec2 wv=1.-abs(sin(uv));vec2 sw=abs(cos(uv));wv=mix(wv,sw,wv);return pow(1.-pow(wv.x*wv.y,.65),ch);}
float sea(vec2 p){float f=.16,a=.6,ch=1.+4.*u_chop,hh=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);float tt=t*.8*u_waveSpd;
 for(int i=0;i<4;i++){float d=oct((p+tt)*f,ch)+oct((p-tt)*f,ch);hh+=d*a;p=m*p;f*=1.9;a*=.22;ch=mix(ch,1.,.2);}return hh*u_waveH;}
vec3 osky(vec3 d){return mix(ce1(),ce0(),pow(max(d.y,0.),.5));}
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;
 vec3 dir=normalize(vec3((uv.x-.5)*asp,uv.y-u_horH,1.5));
 float sx=u_sunPos,sy=.09,day=1.;
 if(u_sunSpd>0.){float tr=20./u_sunSpd;float ph=mod(t,tr+u_replayPause);float s=clamp(ph/tr,0.,1.);float el=sin(s*3.14159);
  sx=mix(-.05,1.05,s);sy=-.08+(.12+u_sunArc*.4)*el;day=smoothstep(-.08,.12,sy);}
 vec3 sd=normalize(vec3((sx-.5)*asp,sy,1.5));
 vec3 col=osky(dir);
 float sdt=max(dot(dir,sd),0.);
 col+=ce4()*(smoothstep(.9993,.9996,sdt)*1.5+pow(sdt,30.)*.3);
 if(dir.y<0.){
  float dist=3./-dir.y; vec2 p=dir.xz*dist;
  float e=max(.02,dist*.004);
  float h0=sea(p);
  vec3 N=normalize(vec3(h0-sea(p+vec2(e,0.)),e,h0-sea(p+vec2(0.,e))));
  vec3 Rf=reflect(dir,N); Rf.y=abs(Rf.y);
  float fr=pow(clamp(1.-dot(N,-dir),0.,1.),3.)*.7;
  vec3 sc=mix(ce2()+ce3()*.22*h0,osky(Rf),fr);
  sc+=ce4()*pow(max(dot(Rf,sd),0.),120.)*1.3;
  col=mix(sc,ce1(),smoothstep(0.,1.,pow(dist/220.,.6)));
 }
 col*=mix(.18,1.,day);
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const GALAXY_FRAG = `
uniform float u_twist; uniform float u_bright; uniform float u_tilt; uniform float u_arms;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 col=ce0()+ce1()*.4*pow(ce_fbm(q*2.+t*.01),3.);
 col+=vec3(ce_stars(q,140.)*.7+ce_stars(q+3.,260.)*.4);
 vec2 p=q-vec2(asp*.68,.5);
 float ca=cos(.45),sa=sin(.45); p=mat2(ca,-sa,sa,ca)*p; p.y/=mix(1.,.3,u_tilt);
 float rr=length(p)+.001; float a=atan(p.y,p.x);
 float ph=u_twist*2.1*log(rr)-t*.12; float sp=a+ph;
 float arms=pow(.5+.5*cos(sp*u_arms),2.5);
 vec2 ru=mat2(cos(ph),-sin(ph),sin(ph),cos(ph))*p;
 float cl=ce_fbm(ru*5.);
 float disk=exp(-rr*5.);
 float dens=disk*(.25+arms*1.6)*(.4+cl)*u_bright;
 float lane=smoothstep(.5,.7,ce_fbm(ru*11.+5.))*arms;
 vec3 g=mix(ce3(),ce2(),smoothstep(.05,.35,rr))*dens*(1.-.6*lane);
 g+=ce4()*(exp(-rr*rr*400.)*1.5+exp(-rr*14.)*.5)*u_bright;
 g+=vec3(ce_stars(ru,90.))*arms*disk*3.;
 col+=g;
 col=1.-exp(-col*1.3);
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

const PLANET_FRAG = `
uniform float u_size; uniform float u_bands; uniform float u_rings; uniform float u_clouds;
void main(){
 vec2 uv=gl_FragCoord.xy/r;float asp=r.x/r.y;vec2 q=vec2(uv.x*asp,uv.y);
 vec3 col=ce0()*(.6+.8*ce_fbm(q*1.5+7.))+vec3(ce_stars(q,150.)*.8+ce_stars(q+5.,280.)*.4);
 vec2 cen=vec2(asp*.74,.42); vec2 p=(q-cen)/u_size; float d=length(p);
 vec3 L=normalize(vec3(-.7,.45,.55));
 float rt=-.35; vec2 rp=mat2(cos(rt),-sin(rt),sin(rt),cos(rt))*p; float rr=length(vec2(rp.x,rp.y/.22));
 float ring=smoothstep(1.35,1.4,rr)*smoothstep(2.25,2.15,rr)*(.55+.45*sin(rr*38.+ce_n(vec2(rr*20.,0.))*3.))*u_rings;
 vec3 rc=ce3()*(.4+.6*clamp(.5-rp.x*.3,0.,1.));
 col+=ce4()*exp(-max(d-1.,0.)*7.)*.5*smoothstep(-.5,.6,dot(normalize(p),L.xy))*step(1.,d);
 if(d>1.) col=mix(col,rc,ring);
 if(d<1.){
  float z=sqrt(1.-d*d); vec3 N=vec3(p,z);
  float ct=cos(t*.08),st=sin(t*.08); vec3 rN=vec3(ct*N.x+st*N.z,N.y,-st*N.x+ct*N.z);
  float tex=ce_fbm(vec2(rN.x+rN.y*.7,rN.z-rN.y*.5)*2.5);
  float band=sin(rN.y*14.+(ce_fbm(rN.xz*3.)-.5)*5.);
  float m=mix(smoothstep(.47,.53,tex),.5+.4*band+(tex-.5),u_bands);
  vec3 surf=mix(ce1(),ce2(),clamp(m,0.,1.));
  float cl=smoothstep(.55,.75,ce_fbm(vec2(rN.x*3.+t*.02,rN.z*3.+rN.y*4.)))*u_clouds;
  surf=mix(surf,vec3(.95),cl);
  float dif=max(dot(N,L),0.);
  vec3 pc=surf*(dif*1.15+.02)+ce4()*pow(1.-z,2.5)*(.2+dif)*.9;
  col=mix(col,pc,smoothstep(1.,.99,d));
  if(rp.y<0.) col=mix(col,rc,ring);
 }
 col=applyGrain(col,uv);
 gl_FragColor=vec4(col,u_opacity);
}`;

export const CARD_LIVE_SHADERS: readonly CardLiveShaderDef[] = [
  {
    id: 'fire',
    name: 'Fire',
    hint: 'Animated flame field',
    palette: ['#0A0300', '#991400', '#FF730D', '#FFD966', '#FFFFE6'],
    palettes: [
      { name: 'Classic', colors: ['#0A0300', '#991400', '#FF730D', '#FFD966', '#FFFFE6'] },
      { name: 'Blue', colors: ['#00030D', '#0D1A99', '#1A80FF', '#80D9FF', '#F2FFFF'] },
      { name: 'Toxic', colors: ['#000800', '#0D590D', '#4DD91A', '#BFFF66', '#FFFFE6'] },
      { name: 'Violet', colors: ['#08000D', '#660580', '#E633CC', '#FF99E6', '#FFF2FF'] },
    ],
    frag: FIRE_FRAG,
    params: [
      { key: 'flameH', uniform: 'u_flameH', label: 'Flame height', min: 0.3, max: 1.5, step: 0.05, def: 0.7 },
      { key: 'turb', uniform: 'u_turb', label: 'Turbulence', min: 0, max: 3, step: 0.05, def: 1 },
    ],
  },
  {
    id: 'wheat',
    name: 'Wheat',
    hint: 'Wind-swept golden field',
    palette: ['#4D66A6', '#FFB86B', '#6B3D0F', '#FAC254', '#FFDB8C'],
    palettes: [
      { name: 'Golden hour', colors: ['#4D66A6', '#FFB86B', '#6B3D0F', '#FAC254', '#FFDB8C'] },
      { name: 'Midday', colors: ['#3873D9', '#B8D9FA', '#80661F', '#EDD173', '#FFFFE6'] },
      { name: 'Dusk', colors: ['#1A143F', '#D1616B', '#381A1A', '#B86B47', '#FF9966'] },
      { name: 'Moonlit', colors: ['#050814', '#1F294D', '#0D0F1A', '#596173', '#D9E6FF'] },
    ],
    frag: WHEAT_FRAG,
    params: [
      { key: 'wind', uniform: 'u_wind', label: 'Wind', min: 0, max: 2, step: 0.05, def: 1 },
      { key: 'gusts', uniform: 'u_gusts', label: 'Gusts', min: 0, max: 2, step: 0.05, def: 1 },
      { key: 'horH', uniform: 'u_horH', label: 'Horizon height', min: 0.15, max: 0.75, step: 0.01, def: 0.44 },
      { key: 'horCurve', uniform: 'u_horCurve', label: 'Horizon curve', min: -1, max: 1, step: 0.05, def: 0 },
      { key: 'horOff', uniform: 'u_horOff', label: 'Horizon offset', min: -1, max: 1, step: 0.05, def: 0 },
      { key: 'cloud', uniform: 'u_cloud', label: 'Clouds', min: 0, max: 1, step: 0.05, def: 0.6 },
      { key: 'cloudSpd', uniform: 'u_cloudSpd', label: 'Cloud speed', min: 0, max: 3, step: 0.05, def: 0.6 },
    ],
  },
  {
    id: 'tree',
    name: 'Tree',
    hint: 'Procedural trees in the wind',
    renderMode: 'tree',
    palette: ['#5284D9', '#C7E0FA', '#47732E', '#1A4D1A', '#80C747'],
    palettes: [
      { name: 'Spring', colors: ['#5284D9', '#C7E0FA', '#47732E', '#1A4D1A', '#80C747'] },
      { name: 'Autumn', colors: ['#7380AD', '#FAD1A8', '#6B521E', '#80210A', '#FF9424'] },
      { name: 'Dusk', colors: ['#1A143F', '#F28066', '#120D17', '#0D0A14', '#382138'] },
      { name: 'Winter', colors: ['#738CAD', '#D9E0EB', '#D1D9E6', '#33474D', '#BFD9E0'] },
    ],
    frag: TREE_FRAG,
    params: [
      { key: 'wind', label: 'Wind', min: 0, max: 2, step: 0.05, def: 0.8 },
      { key: 'gusts', label: 'Gusts', min: 0, max: 2, step: 0.05, def: 1 },
      { key: 'foliage', label: 'Foliage', min: 0.1, max: 1, step: 0.05, def: 0.8 },
      { key: 'branches', label: 'Branches', min: 3, max: 7, step: 1, def: 6 },
      { key: 'offset', uniform: 'u_offset', label: 'Offset', min: 0.1, max: 0.9, step: 0.01, def: 0.74 },
      { key: 'trees', label: 'Trees', min: 1, max: 5, step: 1, def: 1 },
      { key: 'cloud', uniform: 'u_cloud', label: 'Clouds', min: 0, max: 1, step: 0.05, def: 0.6 },
      { key: 'cloudSpd', uniform: 'u_cloudSpd', label: 'Cloud speed', min: 0, max: 3, step: 0.05, def: 0.6 },
    ],
  },
  {
    id: 'leaves',
    name: 'Leaves',
    hint: 'Falling leaves in the breeze',
    palette: ['#1F120D', '#4D2B17', '#D94D0D', '#F2991A', '#991A0D'],
    palettes: [
      { name: 'Autumn', colors: ['#1F120D', '#4D2B17', '#D94D0D', '#F2991A', '#991A0D'] },
      { name: 'Spring', colors: ['#0A1A0F', '#1F3D24', '#4D9933', '#8CCC4D', '#266626'] },
      { name: 'Sakura', colors: ['#381A2E', '#6B3852', '#FFB3CC', '#FFDBE6', '#E680A6'] },
      { name: 'Gold', colors: ['#0D0D12', '#241F1F', '#D9A640', '#FFD973', '#997326'] },
    ],
    frag: LEAVES_FRAG,
    params: [
      { key: 'density', uniform: 'u_density', label: 'Density', min: 0.05, max: 1, step: 0.05, def: 0.45 },
      { key: 'spin', uniform: 'u_spin', label: 'Spin', min: 0, max: 2, step: 0.05, def: 1 },
      { key: 'fall', uniform: 'u_fall', label: 'Fall speed', min: 0.1, max: 2, step: 0.05, def: 1 },
    ],
  },
  {
    id: 'storm',
    name: 'Storm',
    hint: 'Rain and lightning',
    palette: ['#14171F', '#596173', '#0A0D12', '#B3BFD9', '#D9E6FF'],
    palettes: [
      { name: 'Slate', colors: ['#14171F', '#596173', '#0A0D12', '#B3BFD9', '#D9E6FF'] },
      { name: 'Night', colors: ['#05050F', '#26264D', '#030308', '#808CCC', '#B399FF'] },
      { name: 'Supercell', colors: ['#0F1A12', '#4D664D', '#080D0A', '#A6BFA6', '#E6FFE0'] },
      { name: 'Sunset', colors: ['#260F14', '#8C4D4D', '#0F050A', '#E6B399', '#FFD9B3'] },
    ],
    frag: STORM_FRAG,
    params: [
      { key: 'rain', uniform: 'u_rain', label: 'Rain', min: 0, max: 1, step: 0.05, def: 0.7 },
      { key: 'lightning', uniform: 'u_lightning', label: 'Lightning', min: 0, max: 2, step: 0.05, def: 0.6 },
      { key: 'wind', uniform: 'u_wind', label: 'Wind', min: -1.5, max: 1.5, step: 0.05, def: 0.5 },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    hint: 'Rolling sea with a moving sun',
    palette: ['#3373CC', '#BFD9F2', '#051A33', '#1A7380', '#FFF2D9'],
    palettes: [
      { name: 'Day', colors: ['#3373CC', '#BFD9F2', '#051A33', '#1A7380', '#FFF2D9'] },
      { name: 'Sunset', colors: ['#333373', '#FF9966', '#0D0D1F', '#663333', '#FFBF73'] },
      { name: 'Night', colors: ['#03050F', '#141F40', '#000308', '#0D1A33', '#D9E6FF'] },
      { name: 'Tropical', colors: ['#4099E6', '#D9F2FF', '#004059', '#1ACCBF', '#FFFFE6'] },
    ],
    frag: OCEAN_FRAG,
    params: [
      { key: 'waveH', uniform: 'u_waveH', label: 'Wave height', min: 0.2, max: 2, step: 0.05, def: 1 },
      { key: 'chop', uniform: 'u_chop', label: 'Choppiness', min: 0, max: 1, step: 0.05, def: 0.6 },
      { key: 'horH', uniform: 'u_horH', label: 'Horizon height', min: 0.3, max: 0.8, step: 0.01, def: 0.55 },
      { key: 'waveSpd', uniform: 'u_waveSpd', label: 'Wave speed', min: 0, max: 3, step: 0.05, def: 1 },
      { key: 'sunSpd', uniform: 'u_sunSpd', label: 'Sun speed', min: 0, max: 2, step: 0.05, def: 0.5 },
      { key: 'sunPos', uniform: 'u_sunPos', label: 'Sun position', min: 0.05, max: 0.95, step: 0.01, def: 0.75 },
      { key: 'sunArc', uniform: 'u_sunArc', label: 'Sun arc', min: 0, max: 1, step: 0.05, def: 0.5 },
      { key: 'replayPause', uniform: 'u_replayPause', label: 'Replay pause (s)', min: 0, max: 20, step: 0.5, def: 3 },
    ],
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    hint: 'Spiral arms and starfield',
    palette: ['#010105', '#1A1A33', '#7399FF', '#FFCC8C', '#FFF2D9'],
    palettes: [
      { name: 'Milky Way', colors: ['#010105', '#1A1A33', '#7399FF', '#FFCC8C', '#FFF2D9'] },
      { name: 'Nebula', colors: ['#050008', '#400D40', '#6666FF', '#FF66B3', '#FFE6F2'] },
      { name: 'Andromeda', colors: ['#000305', '#1A140D', '#99BFFF', '#FFB359', '#FFE6B3'] },
      { name: 'Emerald', colors: ['#000505', '#08261F', '#33E6B3', '#B3FF99', '#F2FFE6'] },
    ],
    frag: GALAXY_FRAG,
    params: [
      { key: 'twist', uniform: 'u_twist', label: 'Twist', min: 0.2, max: 2, step: 0.05, def: 1 },
      { key: 'bright', uniform: 'u_bright', label: 'Brightness', min: 0.3, max: 2, step: 0.05, def: 1 },
      { key: 'tilt', uniform: 'u_tilt', label: 'Tilt', min: 0, max: 0.9, step: 0.05, def: 0.5 },
      { key: 'arms', uniform: 'u_arms', label: 'Arms', min: 1, max: 5, step: 1, def: 2 },
    ],
  },
  {
    id: 'planet',
    name: 'Planet',
    hint: 'Lit world with optional rings',
    palette: ['#030308', '#0D3373', '#408033', '#B3A68C', '#66A6FF'],
    palettes: [
      { name: 'Earthlike', colors: ['#030308', '#0D3373', '#408033', '#B3A68C', '#66A6FF'] },
      { name: 'Gas giant', colors: ['#030305', '#BF8C59', '#F2D9B3', '#CCB38C', '#FFCC99'] },
      { name: 'Mars', colors: ['#050303', '#732612', '#CC6B38', '#99664D', '#FF9973'] },
      { name: 'Ice', colors: ['#000308', '#8CB3D9', '#EBF7FF', '#B3CCE6', '#99D9FF'] },
    ],
    frag: PLANET_FRAG,
    params: [
      { key: 'size', uniform: 'u_size', label: 'Size', min: 0.2, max: 0.9, step: 0.01, def: 0.45 },
      { key: 'bands', uniform: 'u_bands', label: 'Bands', min: 0, max: 1, step: 0.05, def: 0.2 },
      { key: 'rings', uniform: 'u_rings', label: 'Rings', min: 0, max: 1, step: 0.05, def: 0.7 },
      { key: 'clouds', uniform: 'u_clouds', label: 'Clouds', min: 0, max: 1, step: 0.05, def: 0.4 },
    ],
  },
];
