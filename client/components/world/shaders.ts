/**
 * Every surface in the world is one of these shaders on a flat plane.
 *
 * The look is a relief print: posterised tones, engraved hatching whose line
 * weight carries the shading, speckle where the ink missed. `uReveal` prints a
 * layer in: first its line work, then its ink, spreading through noise.
 */

const COMMON = /* glsl */ `
precision highp float;
float hash1(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash1(i), hash1(i+1.), f); }
float vnoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x), mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x), f.y);
}
float fbm1(float x){ return .52*vnoise1(x)+.26*vnoise1(x*2.03+7.)+.14*vnoise1(x*4.1+3.)+.08*vnoise1(x*8.3+1.); }
float fbm(vec2 p){ return .55*vnoise(p)+.28*vnoise(p*2.03+7.1)+.17*vnoise(p*4.07+3.3); }

/* Engraved line: 1 where ink sits. weight 0..1 is how much of the pitch is
   covered. Lines finer than a pixel settle to their average tone. */
float engrave(float c, float weight){
  if (weight < .015) return 0.;
  float w = fwidth(c);
  float d = abs(fract(c)-.5)*2.;
  float ink = smoothstep(1.-weight-w*1.6, 1.-weight+w*1.6, d);
  return mix(ink, weight, smoothstep(.3, .65, w));
}
/* 0: nothing printed here yet. 1: line work only. 2: fully inked. */
float printStage(vec2 p, float reveal){
  if (reveal >= .999) return 2.;
  float n = fbm(p*.32)*.8 + vnoise(p*5.)*.2;
  float r = mix(-.35, 1.05, reveal);
  if (n < r) return 2.;
  return n < r+.3 ? 1. : 0.;
}
`;

export const planeVertex = /* glsl */ `
varying vec2 vP;
varying vec2 vUv2;
void main(){
  vUv2 = uv;
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

const PRINT_UNIFORMS = /* glsl */ `
varying vec2 vP; varying vec2 vUv2;
uniform vec3 uBody, uLine, uLight, uPaper;
uniform float uReveal, uFog, uHatch, uSeed, uTime;
`;

const PRINT_OUT = /* glsl */ `
void printOut(vec3 col, float cover, float stage, float lineMask){
  if (stage < .5) discard;
  if (stage < 1.5 && lineMask < .5) discard;
  col = mix(col, uPaper, step(.972, hash2(floor(gl_FragCoord.xy/1.6)+uSeed))*.28);
  col = mix(col, uPaper, uFog);
  gl_FragColor = vec4(col, cover);
  if (cover < .02) discard;
  #include <colorspace_fragment>
}`;

/** Hills, peaks and treelines; with USE_TEXT, hills ruled with sentences;
 *  with USE_DATA, a ridge whose height is an emotion score. */
export const ridgeFragment = /* glsl */ `
${COMMON}
${PRINT_UNIFORMS}
uniform float uBase, uAmp, uFreq, uRough, uSnow, uTreeF, uTreeH, uRound, uQuiet, uTreeLine;
#ifdef USE_TEXT
uniform sampler2D uText; uniform vec3 uAccent; uniform float uGlow, uRows, uRowScale;
#endif
#ifdef USE_DATA
uniform float uData[12]; uniform float uCount, uWidth, uFocus; uniform vec3 uAccent;
float dataAt(float s){
  float h = uData[0];
  for (int i=1;i<12;i++){ float fi=float(i); if (fi>uCount-.5) break; h = mix(h, uData[i], smoothstep(0.,1.,clamp(s-fi+1.,0.,1.))); }
  return h;
}
#endif
${PRINT_OUT}
float ridge(float x){
  #ifdef USE_DATA
    float s = clamp((x/uWidth+.5)*(uCount-1.), 0., uCount-1.);
    return uBase + uAmp*dataAt(s) + (fbm1(x*uFreq+uSeed)-.5)*.45;
  #else
    float a = fbm1(x*uFreq+uSeed);
    float j = 1.-abs(2.*vnoise1(x*uFreq*1.3+uSeed*1.7)-1.);
    j = j*.72 + .2*(1.-abs(2.*vnoise1(x*uFreq*3.7+uSeed)-1.)) + .08*vnoise1(x*uFreq*11.);
    return uBase + uAmp*mix(a, j, uRough);
  #endif
}
/* Pines: a few overlapping cells, each a stack of serrated skirts. */
float pines(vec2 p){
  float best = -10.;
  for (int k=0;k<3;k++){
    float fx = p.x*uTreeF + float(k)*.37;
    float id = floor(fx); float c = (id+.5 - float(k)*.37)/uTreeF + (hash1(id+uSeed+float(k)*9.)-.5)*.5/uTreeF;
    float r = hash1(id*3.1+uSeed+float(k));
    if (r < .22) continue;
    float th = uTreeH*(.45+.75*r);
    float y0 = ridge(c)-.12*th;
    float t = (p.y-y0)/th;
    if (t<0.||t>1.) continue;
    if (uRound > .5) {
      /* A parkland oak: a lumpy crown on a short trunk. */
      vec2 o = (p-vec2(c, y0+th*.6))/th; float crown = .4 + .1*vnoise(o*7.+id) - length(o*vec2(.82,1.));
      best = max(best, max(crown*th, step(t,.35)*(.035*th - abs(p.x-c))));
      continue;
    }
    float skirt = (1.-t)*(.62+.38*fract(t*7.+r));
    best = max(best, th*.2*skirt*(1.-.15*t) - abs(p.x-c));
  }
  return best;
}
void main(){
  float h = ridge(vP.x);
  float d = h - vP.y;
  float aa = fwidth(d);
  float cover = clamp(d/max(aa,1e-4)+.5, 0., 1.);
  float tree = -10.;
  if (uTreeH > 0. && d > -uTreeH*1.3) {
    tree = pines(vP);
    cover = max(cover, clamp(tree/max(fwidth(vP.x),1e-4)+.5, 0., 1.));
  }
  if (cover < .02) discard;
  float stage = printStage(vP + uSeed, uReveal);
  if (stage < .5) discard;

  /* Light from upper left across a folded surface. */
  vec2 q = vec2(vP.x*1.15 + d*.22, d*.62)*uFreq*2.4 + uSeed;
  float n0 = fbm(q); float n1 = fbm(q + vec2(-.22, -.12));
  float tone = clamp(.5 + (n0-n1)*3.2*(.5+uRough) - d*.018, 0., 1.);
  float snow = uSnow > 0. ? smoothstep(uSnow, 0., d + (n0-.5)*uSnow*1.1)*step(.4, tone) : 0.;

  float weight = clamp(1.02 - tone*1.15, .0, .8);
  float c = (vP.y*.82 + vP.x*.34*(tone>.5?1.:-.6) + n0*1.5)*uHatch;
  float ink = engrave(c, weight);
  vec3 col = mix(uBody, uLine, ink*(1.-uQuiet));
  col = mix(col, mix(uLight, uLine, engrave(c*.8, weight*.55)), step(.45, snow));
  float edge = 1.-smoothstep(aa*1.2, aa*2.6, d);
  float lineMask = max(ink*step(.2,weight), edge);

  #ifdef USE_TEXT
    float rows = d*uRows + (n0-.5)*.5;
    float row = floor(rows);
    vec2 tuv = vec2((vP.x + hash1(row+uSeed)*40.)*uRowScale, 1.-(mod(row,8.)+fract(rows))/8.);
    vec4 tx = texture2D(uText, tuv, -.6);
    float faded = smoothstep(.02, .3, d);
    col = mix(uBody, uLine, engrave(c, weight*.5)*.35);
    /* Words light one after another, never all at half strength. */
    float lit = smoothstep(0., .06, uGlow*1.3 - fract(tuv.x)*.55 - hash1(row*3.7+uSeed)*.6);
    vec3 dark = dot(uBody,vec3(1.)) < dot(uLine,vec3(1.)) ? uBody : uLine;
    col = mix(col, uAccent, tx.b*lit*faded);
    col = mix(col, uLight, tx.r*.9*faded);
    col = mix(col, mix(uLight, dark, lit), tx.g*faded);
    lineMask = max(tx.r, edge);
  #endif
  #ifdef USE_DATA
    float s = (vP.x/uWidth+.5)*(uCount-1.);
    float near = 1.-smoothstep(.0,.4,abs(s-uFocus));
    float v = engrave(vP.x*2.2 + n0*.7, clamp(.55-d*.05,.08,.6));
    col = mix(uBody, uLine, v);
    col = mix(col, uAccent, step(.5,near)*engrave(vP.x*2.2+n0*.7, .42)*step(d, uAmp));
    float rim = 1.-smoothstep(.06, .06+aa*1.5, d);
    col = mix(col, uAccent, rim);
    lineMask = max(v*.0+rim, step(.5,near));
  #endif
  if (tree > 0. && d < 0.) { col = mix(mix(uBody,uLine,uTreeLine), mix(uLine,uBody,uTreeLine), engrave(vP.y*uHatch*2., .22)*.3); lineMask = 1.; }
  printOut(col, cover, stage, lineMask);
}`;

/** Flat cut-outs (houses, boats, a walker) with the same ink. */
export const cutoutFragment = /* glsl */ `
${COMMON}
${PRINT_UNIFORMS}
${PRINT_OUT}
void main(){
  float stage = printStage(vP*1.5 + uSeed, uReveal);
  float ink = engrave((vP.y + vP.x*.3)*uHatch, .3);
  printOut(mix(uBody, uLine, ink), 1., stage, ink);
}`;

/** The word Semantica, standing in the landscape. */
export const wordFragment = /* glsl */ `
${COMMON}
${PRINT_UNIFORMS}
uniform sampler2D uText;
${PRINT_OUT}
void main(){
  /* Red is the letter, green a wider cut around it that keeps it clear of the
     hatching behind, as a block-cutter would. */
  vec4 t = texture2D(uText, vUv2, -.5);
  float w = max(fwidth(t.g), .02);
  float cover = smoothstep(.5-w, .5+w, t.g);
  float v = max(fwidth(t.r), .02);
  float face = smoothstep(.5-v, .5+v, t.r);
  float stage = printStage(vP*6. + uSeed, uReveal);
  printOut(mix(uLine, uBody, face), cover, stage, face);
}`;

/** A lit façade. Six tall windows hold the speakers; the rest just glow. */
export const facadeFragment = /* glsl */ `
${COMMON}
${PRINT_UNIFORMS}
uniform vec3 uAccent; uniform float uActive, uTop, uSpeak, uLeft;
${PRINT_OUT}
float box(vec2 p, vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }
void main(){
  float roof = uTop + .5*step(.5, fract(vP.x*.09+.2)) ;
  float d = roof - vP.y;
  float cover = clamp(d/fwidth(vP.y)+.5,0.,1.)*clamp((vP.x-uLeft)/fwidth(vP.x)+.5,0.,1.);
  if (cover<.02) discard;
  float stage = printStage(vP + uSeed, uReveal);
  vec2 cell = vec2(3.1, 4.4);
  vec2 g = vec2((vP.x-uLeft-.55)/cell.x, (uTop-1.1-vP.y)/cell.y);
  vec2 id = floor(g); vec2 f = (fract(g)-.5)*cell; f.y = -f.y;
  float inside = step(0., g.y)*step(0., g.x);
  float win = box(f, vec2(.85,1.45));
  float frame = box(f, vec2(1.08,1.72));
  bool voice = id.y > -.5 && id.y < 1.5 && id.x > -.5 && id.x < 2.5;
  float vi = voice ? id.x + id.y*3. : -1.;
  float on = abs(vi-uActive) < .5 ? 1. : 0.;
  float lit = voice ? max(on, .0) : step(.8, hash2(id+uSeed+floor(uTime*.05)));

  float brick = engrave(vP.y*2.6, .16);
  brick = max(brick, engrave(vP.x*1.1 + .5*floor(vP.y*2.6), .06)*.7);
  vec3 col = mix(uBody, uLine, brick);
  float line = brick;
  if (inside > .5 && frame < 0.) { col = mix(uLine, uBody, .15); line = 1.; }
  if (inside > .5 && win < 0.) {
    vec3 glass = mix(uBody, uLine, engrave((f.x+f.y)*2.4, .5));
    vec3 lamp = mix(uAccent, uLine, engrave(f.y*4., .1+.06*sin(uTime*9.)*uSpeak*on)*.5);
    col = mix(glass, lamp, lit);
    if (voice) {
      /* The speaker: head, shoulders, and for some a hat or a bonnet. */
      float r = hash1(vi*5.3+2.);
      vec2 h = f - vec2((r-.5)*.36, -.18 + on*uSpeak*.02*sin(uTime*11.));
      float head = length(h*vec2(1.12,.92)) - .36;
      float body = length((h - vec2(0.,-1.32))*vec2(.82,1.)) - .8;
      float hat = 10.;
      if (r > .62) hat = min(box(h-vec2(0.,.52),vec2(.27,.3)), box(h-vec2(0.,.27),vec2(.47,.045)));
      else if (r < .3) hat = length((h-vec2(-.1,.1))*vec2(1.,.95)) - .46;
      float who = min(min(head,body),hat);
      if (who < 0.) col = mix(uLine, uBody, on > .5 ? .0 : .55);
    }
    float bar = min(abs(f.x), abs(f.y-.35));
    if (bar < .045) col = uLine;
    line = 1.;
  }
  printOut(col, cover, stage, line);
}`;

/** Water as engraved lines. uLevel is loudness; uLevels the four voices. */
export const waterFragment = /* glsl */ `
${COMMON}
${PRINT_UNIFORMS}
uniform vec3 uAccent; uniform vec4 uLevels; uniform float uLampX, uGlint, uCalm;
${PRINT_OUT}
void main(){
  /* vP.y runs from the viewer (0) out to the horizon. */
  float far = vP.y;
  float t = uTime;
  float x = vP.x;
  float wave =
      uLevels.x*.55*sin(x*.22 + t*.5 + far*.13)
    + uLevels.y*.34*sin(x*1.25 - t*2.1 + far*.4)
    + uLevels.z*.6*sin(x*.4 + t*.32 - far*.21)
    + uLevels.w*.3*sin(x*2.6 + t*5.5 + sin(far*.9)*2.);
  float n = fbm(vec2(x*.16 + t*.05, far*.42));
  float c = far*uHatch + wave*1.1 + n*2.2*uCalm;
  float weight = clamp(.16 + n*.62, .1, .75);
  float ink = engrave(c, weight);
  vec3 col = mix(uBody, uLine, ink);
  float spread = .35 + far*.02 + .5*fbm(vec2(far*1.4 - t*.7, 3.));
  float lamp = smoothstep(spread, spread*.4, abs(x-uLampX*far/68.)+(vnoise(vec2(far*3.,t*.8))-.5)*.8);
  col = mix(col, uAccent, lamp*engrave(c+.5, .5)*uGlint);
  col = mix(col, uLight, step(.84, n)*(1.-ink)*.55);
  float stage = printStage(vP*.6+uSeed, uReveal);
  printOut(col, 1., stage, ink);
}`;

export const skyVertex = /* glsl */ `
varying vec2 vUv2;
void main(){ vUv2 = uv; gl_Position = vec4(position.xy, 1., 1.); }`;

/** Two skies at once, so one can bleed into the other like wet ink. */
export const skyFragment = /* glsl */ `
${COMMON}
varying vec2 vUv2;
struct Sky { vec3 top; vec3 low; vec3 light; vec3 accent; vec4 disc; float stars; float clouds; float rain; float fall; float horizon; };
uniform Sky uA, uB; uniform float uMix, uTime, uAspect; uniform vec2 uShift;
vec3 paint(Sky s){
  vec2 p = (vUv2-.5)*vec2(uAspect,1.) + uShift*.06;
  float y = clamp((p.y+.5-s.horizon)/(1.-s.horizon), 0., 1.);
  /* Two inks, blended by line weight instead of a gradient. */
  float blend = 1.-smoothstep(.0,.85,y);
  float c = p.y*74. + fbm(p*vec2(2.2,7.))*3.4;
  vec3 col = mix(s.top, s.low, clamp(blend*.55 + engrave(c, clamp(blend,.0,.92))*.45, 0., 1.));
  if (s.stars > 0.) {
    vec2 g = p*46.; vec2 id = floor(g); float r = hash2(id);
    float st = step(1.-.05*s.stars, r)*smoothstep(.16,.05,length(fract(g)-.5-(vec2(hash2(id+3.),hash2(id+9.))-.5)*.5));
    col = mix(col, s.light, st*smoothstep(.1,.5,y)*(.6+.4*sin(uTime*1.3+r*90.)));
  }
  if (s.disc.z > 0.) {
    vec2 q = p - vec2(s.disc.x*uAspect, s.disc.y);
    float l = length(q); float aa = fwidth(l);
    float halo = engrave(l*46., clamp(.5-(l-s.disc.z)*2.4,.0,.4))*step(s.disc.z, l);
    col = mix(col, s.accent, halo*.55);
    float craters = smoothstep(.56,.6,fbm(q/s.disc.z*1.5+4.));
    vec3 face = mix(s.accent, mix(s.accent,s.top,.35), craters*engrave((q.x+q.y)*90., .5)*s.disc.w);
    col = mix(col, face, smoothstep(aa,-aa,l-s.disc.z));
  }
  if (s.clouds > 0.) {
    float cl = fbm(vec2(p.x*1.5 + uTime*.006, p.y*8.)+2.) - .56 + s.clouds*.12;
    float m = smoothstep(.0,.006,cl)*smoothstep(.1,.35,y);
    col = mix(col, mix(s.light, s.low, engrave(p.y*110.+cl*9., .34)*.7), m);
  }
  if (s.fall > 0.) {
    for (int i=0;i<3;i++){
      float k=float(i); float t = fract(uTime*.045 + k*.37); vec2 a = vec2(-.62+k*.42, .56) + vec2(.55,-.62)*t*1.5;
      vec2 dir = normalize(vec2(.55,-.62)); vec2 v = p-a; float along = dot(v,-dir); float off = abs(dot(v, vec2(dir.y,-dir.x)));
      float tail = step(0.,along)*step(along,.34)*step(off, .0055*(1.-along/.34));
      col = mix(col, s.accent, max(tail, smoothstep(.013,.009,length(v)))*step(t,.8)*step(.1,y));
    }
  }
  if (s.rain > 0.) {
    vec2 g = vec2(p.x*58. + p.y*7., p.y*4.5 + uTime*2.6 + hash1(floor(p.x*58.+p.y*7.))*9.);
    float r = hash2(floor(g));
    float dr = step(.82,r)*smoothstep(.14,.04,abs(fract(g.x)-.5))*step(fract(g.y),.45);
    col = mix(col, s.top*.25, dr*s.rain*.5);
  }
  return mix(col, s.low, step(.985, hash2(floor(p*420.)))*.18);
}
void main(){
  float n = fbm(vUv2*vec2(uAspect,1.)*3.2)*.8 + vnoise(vUv2*60.)*.2;
  bool b = n < mix(-.05, 1.05, uMix);
  gl_FragColor = vec4(b ? paint(uB) : paint(uA), 1.);
  #include <colorspace_fragment>
}`;

/** Butterflies folded from printed pages. All motion is on the GPU. */
export const butterflyVertex = /* glsl */ `
attribute vec4 aSeed; attribute float aSide;
uniform float uTime, uTravel, uBurst, uRange;
varying vec2 vW; varying float vShade; varying float vSeed;
void main(){
  vec4 s = aSeed; float t = uTime*(.35+.5*s.w);
  float flap = sin(uTime*(5.+6.*s.z)+s.x*40.)*.62+.55;
  vec3 p = position; vW = p.xy; vSeed = s.w;
  float a = flap*aSide; p = vec3(p.x*cos(a), p.y, abs(p.x)*sin(flap));
  float yaw = s.y*6.28 + sin(t+s.x*9.)*1.2; float pit = -.7+.4*sin(t*1.3+s.z*8.);
  mat3 ry = mat3(cos(yaw),0.,-sin(yaw), 0.,1.,0., sin(yaw),0.,cos(yaw));
  mat3 rx = mat3(1.,0.,0., 0.,cos(pit),sin(pit), 0.,-sin(pit),cos(pit));
  float z = -uRange + mod(s.y*uRange + uTime*.35 + uTravel, uRange);
  /* A few while someone is reading, a crowd while they travel; none so close
     that they cover the words. */
  p = ry*rx*p*(.16+.2*s.z)*smoothstep(0., .04, .14+.86*uBurst-s.w)*smoothstep(-2.-4.*(1.-uBurst), -7., z);
  float reach = 1.5 - z*.36;
  vec3 c = vec3((s.x-.5)*2.4*reach + sin(t*1.7+s.y*12.)*.9, (s.z-.42)*1.35*reach + sin(t*2.3+s.x*7.)*.5, z);
  vShade = .55+.45*abs(cos(a+yaw));
  gl_Position = projectionMatrix * vec4(p + c, 1.);
}`;

export const butterflyFragment = /* glsl */ `
${COMMON}
varying vec2 vW; varying float vShade; varying float vSeed;
uniform vec3 uPaper, uInk;
void main(){
  float words = step(.32, vnoise(vec2(vW.x*26.+vSeed*90., floor(vW.y*13.))));
  float line = engrave(vW.y*13., .42)*words*step(.12, abs(vW.x));
  vec3 col = mix(uPaper, uInk, line*.75);
  col = mix(col, uInk, step(abs(vW.x), .05));
  gl_FragColor = vec4(mix(uInk, col, vShade), 1.);
  #include <colorspace_fragment>
}`;
