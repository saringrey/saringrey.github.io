import{i as e,n as t}from"./rolldown-runtime-BgaNhQyE.js";import{T as n,b as r,f as i,g as a,m as o,p as s,x as c,y as l}from"./r3f-CBllMns1.js";import{$a as u,$i as d,A as f,Ar as p,Cr as m,Ha as h,U as g,Ur as _,ar as v,da as y,eo as b,er as x,ft as S,pr as C,rr as w,zt as T}from"./three-C3jTEUwq.js";import{r as E}from"./three-syohDgz1.js";import{a as D,n as O,r as k,t as A}from"./systems-BAXOdgfD.js";import{n as j,t as M}from"./systems-CtPjNgsq.js";import{A as N,C as ee,I as P,L as F,O as I,S as L,_ as R,g as z,w as B,x as V,y as te}from"./systems-DStQIBi0.js";import{ct as H,ft as U,lt as W,st as ne}from"./systems-jbGnhRsX.js";function re(e){let t=L(e,0,1);return t*t*(3-2*t)}function ie({brightness:e,contrast:t}){let n=(0,G.useMemo)(()=>new se,[]),i=r(e=>e.camera),a=(0,G.useRef)(new b),o=(0,G.useRef)(new b(0,0,-1)),s=(0,G.useRef)(new b(0,0,-1)),c=(0,G.useRef)(new b(1,0,0)),d=(0,G.useRef)(new b(0,1,0)),f=(0,G.useRef)(new b),p=(0,G.useRef)(new b(.4,.35,-.6).normalize()),m=(0,G.useRef)(new b),h=(0,G.useRef)(new u),g=(0,G.useRef)(0),_=(0,G.useRef)(!1);return(0,G.useLayoutEffect)(()=>{n.setGrade(e,t)},[e,t,n]),l((e,t)=>{let r=Math.min(t,.05),l=j.getState(),u=l.settings.reduceMotion;i.getWorldDirection(s.current),D.keySunDir.lengthSq()>1e-6?p.current.copy(D.keySunDir).normalize():p.current.set(0,1,0);let v=re((s.current.dot(p.current)-.02)/.62),y=.5,b=.5,x=0;if(v>.001){m.current.copy(i.position).addScaledVector(p.current,120).project(i),y=m.current.x*.5+.5,b=m.current.y*.5+.5;let e=1-re((Math.hypot(y-.5,b-.5)-.65)/.85);y=L(y,-.45,1.45),b=L(b,-.45,1.45),x=v*e*L(D.godRayStrength,0,1)}if(n.setAtmosphere(y,b,x,D.keySunColor,u?D.memoryGlitch*.35:D.memoryGlitch,D.memoryFlashback,L(D.whiteLoveLight,0,1)),!_.current||t>.12||a.current.distanceToSquared(i.position)>16){a.current.copy(i.position),o.current.copy(s.current),h.current.set(0,0),g.current=0,_.current=!0,n.setOptics(0,0,0,u?0:D.numbness);return}if(u||l.phase!==`playing`){h.current.set(0,0),g.current=0,a.current.copy(i.position),o.current.copy(s.current),n.setOptics(0,0,0,u?0:D.numbness);return}c.current.crossVectors(s.current,i.up).normalize(),d.current.crossVectors(c.current,s.current).normalize(),f.current.subVectors(i.position,a.current);let S=1/Math.max(r,.008),C=f.current.dot(c.current)*S,w=f.current.dot(s.current)*S,T=s.current.dot(c.current)-o.current.dot(c.current),E=s.current.dot(d.current)-o.current.dot(d.current),O=L(T*S*.0011+C*32e-5,-.0042,.0042),k=L(-E*S*.0011,-.0032,.0032),A=L(w*38e-5,-.0028,.0028);h.current.x=B(h.current.x,O,14,r),h.current.y=B(h.current.y,k,14,r),g.current=B(g.current,A,14,r),a.current.copy(i.position),o.current.copy(s.current),n.setOptics(h.current.x,h.current.y,g.current,D.numbness)}),(0,G.useEffect)(()=>()=>n.dispose(),[n]),(0,ae.jsx)(`primitive`,{object:n,dispose:null})}var G,ae,oe,se,ce=t((()=>{G=e(n(),1),E(),a(),o(),k(),M(),I(),ae=c(),oe=`
  uniform float uBrightness;
  uniform float uContrast;
  uniform vec2 uMotionVec;
  uniform float uMotionRadial;
  uniform float uNumbness;
  uniform vec2 uSunScreen;
  uniform float uGodRayWeight;
  uniform vec3 uGodRayColor;
  uniform float uMemoryGlitch;
  uniform float uMemoryFlashback;
  uniform float uWhiteLoveLight;

  void mainImage(
    const in vec4 inputColor,
    const in vec2 uv,
    out vec4 outputColor
  ) {
    float memGlitch = clamp(uMemoryGlitch, 0.0, 1.0);
    float flash = clamp(uMemoryFlashback, 0.0, 1.0);
    float love = clamp(uWhiteLoveLight, 0.0, 1.0);
    float loveBloom = smoothstep(0.0, 0.65, love);
    float lovePure = smoothstep(0.42, 0.98, love);

    // Horizontal RGB chromatic glitch tear during memory flashback transitions.
    vec2 sampleUv = uv;
    float tearBand = 0.0;
    if (memGlitch > 0.005) {
      float band = floor(uv.y * 44.0 + floor(time * 28.0) * 3.17);
      float bandRand = fract(sin(band * 91.345) * 43758.5453);
      tearBand = step(0.56, bandRand);
      float tearOffset = (bandRand - 0.5) * 0.062 * memGlitch * tearBand;
      sampleUv.x = clamp(sampleUv.x + tearOffset, 0.001, 0.999);
    }

    // Subtle Unreal-style 180-shutter directional + radial velocity motion blur.
    vec2 dirBlur = uMotionVec + (sampleUv - 0.5) * uMotionRadial;
    float blurLen = length(dirBlur);
    vec3 source = memGlitch > 0.005
      ? max(texture2D(inputBuffer, sampleUv).rgb, vec3(0.0))
      : max(inputColor.rgb, vec3(0.0));
    if (blurLen > 0.00018) {
      vec3 accum = source * 0.36;
      accum += max(texture2D(inputBuffer, clamp(sampleUv - dirBlur * 0.45, vec2(0.001), vec2(0.999))).rgb, vec3(0.0)) * 0.24;
      accum += max(texture2D(inputBuffer, clamp(sampleUv + dirBlur * 0.45, vec2(0.001), vec2(0.999))).rgb, vec3(0.0)) * 0.24;
      accum += max(texture2D(inputBuffer, clamp(sampleUv - dirBlur * 0.95, vec2(0.001), vec2(0.999))).rgb, vec3(0.0)) * 0.08;
      accum += max(texture2D(inputBuffer, clamp(sampleUv + dirBlur * 0.95, vec2(0.001), vec2(0.999))).rgb, vec3(0.0)) * 0.08;
      source = accum;
    }

    if (memGlitch > 0.005) {
      float rgbShift = (0.0045 + 0.0115 * abs(uv.y - 0.5) + 0.008 * tearBand) * memGlitch;
      float rCh = max(texture2D(inputBuffer, clamp(sampleUv + vec2(rgbShift, 0.0), vec2(0.001), vec2(0.999))).r, 0.0);
      float bCh = max(texture2D(inputBuffer, clamp(sampleUv - vec2(rgbShift, 0.0), vec2(0.001), vec2(0.999))).b, 0.0);
      float scan = 0.92 + 0.08 * sin(uv.y * 420.0 + time * 64.0);
      source = mix(source, vec3(rCh, source.g, bCh) * scan, clamp(memGlitch * 0.92, 0.0, 1.0));
      source += vec3(0.16, 0.14, 0.12) * tearBand * memGlitch * 0.24;
    }

    // Subtle tear-blur / chemical dissociation ghosting along peripheral edges when numb.
    float numb = clamp(uNumbness, 0.0, 1.0);
    if (numb > 0.01) {
      float edgeDist = smoothstep(0.18, 0.78, length(uv - 0.5));
      float ghostShift = numb * (0.0022 + 0.0042 * edgeDist) * (0.65 + 0.35 * sin(time * 1.4));
      vec2 radialDir = normalize(uv - 0.5 + vec2(0.0001));
      vec3 ghostA = max(texture2D(inputBuffer, clamp(sampleUv + radialDir * ghostShift, vec2(0.001), vec2(0.999))).rgb, vec3(0.0));
      vec3 ghostB = max(texture2D(inputBuffer, clamp(sampleUv - radialDir * ghostShift * 0.8, vec2(0.001), vec2(0.999))).rgb, vec3(0.0));
      source = mix(source, (source + ghostA + ghostB) / 3.0, numb * (0.28 + 0.36 * edgeDist));
    }

    // Distinguish sunlit golden-hour chapters and memory flashbacks from deep moonlit chapters.
    float dayWarmth = max(smoothstep(-0.045, -0.015, uBrightness), max(flash * 0.95, loveBloom * 0.9));

    // A restrained film S-curve. Keeps a tiny shadow toe while giving darks
    // and highlights rich painterly separation without clipping either end.
    float gamma = 0.97;
    float gain = clamp(0.935 + uBrightness + flash * 0.08 + loveBloom * 0.12, 0.79, 1.12);
    vec3 base = clamp(pow(source, vec3(gamma)) * gain, 0.0, 1.0);
    vec3 sCurve = base * base * (3.0 - 2.0 * base);
    float contrastMix = clamp(uContrast * 0.82, 0.0, 0.34);
    vec3 graded = mix(base, sCurve, contrastMix);

    // A soft shoulder + ACES-inspired highlight roll-off contains sunset peaks and fog highlights.
    graded /= 1.0 + graded * (0.04 + uContrast * 0.075);
    float prePeak = max(graded.r, max(graded.g, graded.b));
    vec3 acesRoll = (graded * (2.51 * graded + 0.03)) / (graded * (2.43 * graded + 0.59) + 0.14);
    graded = mix(graded, clamp(acesRoll, 0.0, 1.0), smoothstep(0.56, 1.05, prePeak) * 0.36 * (1.0 - loveBloom * 0.55));

    // Adaptive split-tone: velvety sapphire-indigo shadows against warm golden
    // practicals at night; cool slate shadows against sunlit honey-amber in autumn;
    // warm golden nostalgia split-tone during memory flashbacks.
    float luminance = dot(graded, vec3(0.2126, 0.7152, 0.0722));
    float shadowMask = 1.0 - smoothstep(0.07, 0.5, luminance);
    vec3 hiTone = mix(vec3(1.04, 1.002, 0.962), vec3(1.055, 1.012, 0.945), dayWarmth);
    vec3 shTone = mix(vec3(0.925, 0.985, 1.075), vec3(0.955, 0.972, 1.042), dayWarmth);
    if (flash > 0.005) {
      hiTone = mix(hiTone, vec3(1.16, 1.03, 0.80), flash * 0.72);
      shTone = mix(shTone, vec3(1.07, 0.93, 0.76), flash * 0.65);
    }
    if (loveBloom > 0.001) {
      hiTone = mix(hiTone, vec3(1.08, 1.045, 0.985), loveBloom * 0.75);
      shTone = mix(shTone, vec3(1.06, 1.015, 0.955), loveBloom * 0.72);
    }
    vec3 splitTone = mix(hiTone, shTone, shadowMask);
    graded = max(graded * splitTone, vec3(0.0));
    if (flash > 0.005) {
      float edgeWarm = smoothstep(0.18, 0.85, length(uv - 0.5));
      graded += vec3(0.055, 0.034, 0.011) * flash * shadowMask;
      graded += vec3(0.075, 0.045, 0.014) * flash * (1.0 - edgeWarm * 0.45);
    }
    if (loveBloom > 0.001) {
      graded += vec3(0.085, 0.076, 0.064) * loveBloom * (0.45 + 0.55 * shadowMask);
      graded *= 1.0 + loveBloom * 0.24;
    }

    // 8-tap radial screen-space crepuscular god-ray scattering toward uSunScreen.
    float rayWeight = clamp(uGodRayWeight, 0.0, 1.0);
    if (rayWeight > 0.004) {
      vec2 toSun = uSunScreen - sampleUv;
      float sunDist = length(toSun);
      vec2 rayStep = (toSun / max(sunDist, 0.001)) * min(sunDist, 0.58) / 8.0;
      vec2 rayUv = sampleUv;
      float decay = 1.0;
      vec3 rayAccum = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        rayUv += rayStep;
        vec3 tap = max(texture2D(inputBuffer, clamp(rayUv, vec2(0.001), vec2(0.999))).rgb, vec3(0.0));
        float tapLuma = dot(tap, vec3(0.2126, 0.7152, 0.0722));
        float skyMask = smoothstep(0.24, 0.74, tapLuma);
        rayAccum += tap * skyMask * decay;
        decay *= 0.84;
      }
      float angularFalloff = exp(-sunDist * 1.38);
      vec3 crepuscular = (rayAccum / 8.0) * uGodRayColor * rayWeight * (0.42 + 0.92 * angularFalloff);
      graded += crepuscular * 0.78;
    }

    // Dual-radius optical halation + specular glint bloom on spotlights, rain droplets,
    // lantern cores, and sunlit flower petals.
    vec2 haloStep = texelSize * 2.6;
    vec2 wideStep = texelSize * 6.4;
    vec3 h0 = max(texture2D(inputBuffer, clamp(sampleUv + vec2( haloStep.x,  haloStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 h1 = max(texture2D(inputBuffer, clamp(sampleUv + vec2(-haloStep.x,  haloStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 h2 = max(texture2D(inputBuffer, clamp(sampleUv + vec2( haloStep.x, -haloStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 h3 = max(texture2D(inputBuffer, clamp(sampleUv + vec2(-haloStep.x, -haloStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 w0 = max(texture2D(inputBuffer, clamp(sampleUv + vec2( wideStep.x,  0.0), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 w1 = max(texture2D(inputBuffer, clamp(sampleUv + vec2(-wideStep.x,  0.0), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 w2 = max(texture2D(inputBuffer, clamp(sampleUv + vec2( 0.0,  wideStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 w3 = max(texture2D(inputBuffer, clamp(sampleUv + vec2( 0.0, -wideStep.y), vec2(0.0), vec2(1.0))).rgb, vec3(0.0));
    vec3 haloAvg = (h0 + h1 + h2 + h3) * 0.25;
    vec3 wideAvg = (w0 + w1 + w2 + w3) * 0.25;
    float haloPeak = max(haloAvg.r, max(haloAvg.g, haloAvg.b));
    float widePeak = max(wideAvg.r, max(wideAvg.g, wideAvg.b));
    float haloThresh = max(0.18, 0.60 - flash * 0.14 - loveBloom * 0.40);
    float wideThresh = max(0.22, 0.66 - flash * 0.16 - loveBloom * 0.42);
    float haloMask = smoothstep(haloThresh, 1.05 - loveBloom * 0.22, haloPeak);
    float wideMask = smoothstep(wideThresh, 1.10 - loveBloom * 0.22, widePeak);
    vec3 glintTint = mix(vec3(1.05, 0.97, 0.89), vec3(1.09, 1.00, 0.84), dayWarmth);
    vec3 loveHaloTint = mix(glintTint, vec3(1.05, 1.01, 0.93), loveBloom);
    float haloBoost = 1.0 + flash * 0.55 + loveBloom * 1.95;
    graded += (haloAvg * loveHaloTint * haloMask * 0.115 + wideAvg * loveHaloTint * wideMask * 0.075) * haloBoost;
    if (loveBloom > 0.001) {
      vec3 midBloom = (haloAvg + wideAvg) * 0.5;
      graded += midBloom * vec3(1.04, 1.005, 0.935) * loveBloom * 0.34;
    }

    float pixelPeak = max(graded.r, max(graded.g, graded.b));
    graded += graded * loveHaloTint * (smoothstep(0.68 - loveBloom * 0.28, 0.98, pixelPeak) * (0.055 + loveBloom * 0.12));
    // Gentle post-bloom shoulder to keep god-rays and sunset coronas silky.
    graded = graded / (1.0 + max(graded - vec3(0.84), vec3(0.0)) * (0.42 * (1.0 - lovePure)));

    // Preserve a sliver of luminous atmospheric depth in the deepest shadows so
    // silhouettes remain sculptural rather than crushing to flat black.
    float deepToe = 1.0 - smoothstep(0.0, 0.075, luminance);
    graded += mix(vec3(0.004, 0.006, 0.011), vec3(0.008, 0.005, 0.004), dayWarmth) * deepToe;

    // Vibrance, not saturation: only muted values are nudged toward their own
    // hue, keeping foliage, sapphire skies, and lantern pools rich without clipping.
    float postLuma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
    float chroma = max(graded.r, max(graded.g, graded.b)) - min(graded.r, min(graded.g, graded.b));
    float vib = mix(0.18, 0.25, dayWarmth) * (1.0 - smoothstep(0.0, 0.46, chroma)) * (1.0 - lovePure * 0.7);
    graded = clamp(mix(vec3(postLuma), graded, 1.0 + vib), 0.0, 1.0);

    // Apply subtle sickly cold numbness desaturation at the vignette ring when active.
    if (numb > 0.01 && flash < 0.25 && love < 0.15) {
      float lumN = dot(graded, vec3(0.2126, 0.7152, 0.0722));
      float outerMask = smoothstep(0.28, 0.82, length(uv - 0.5));
      graded = mix(graded, vec3(lumN * 0.86, lumN * 0.92, lumN * 1.04), numb * outerMask * 0.45 * (1.0 - flash * 4.0));
    }

    // Fine, luma-weighted film grain. Night fog is a field of near-flat dark
    // gradients, which 8-bit panels band visibly; a whisper of animated grain
    // dissolves the banding and gives the air a film texture.
    float grain = fract(sin(dot(uv, vec2(12.9898, 78.233)) * 4375.85 + time * 57.0) * 43758.5453);
    graded += (grain - 0.5) * 0.014 * (1.0 - smoothstep(0.0, 0.6, postLuma)) * (1.0 - lovePure);

    if (love > 0.001) {
      float radialLove = 1.0 - smoothstep(0.14, 0.96, length(uv - 0.5)) * 0.24;
      float pureMix = clamp(lovePure * (0.86 + 0.14 * radialLove) + smoothstep(0.88, 0.985, love) * 0.14, 0.0, 1.0);
      graded = mix(graded, vec3(1.0, 0.994, 0.985), pureMix);
    }

    outputColor = vec4(max(graded, vec3(0.0)), inputColor.a);
  }
`,se=class extends s{constructor(){super(`MoonlitGradeEffect`,oe,{blendFunction:i.NORMAL,uniforms:new Map([[`uBrightness`,new h(-.05)],[`uContrast`,new h(.2)],[`uMotionVec`,new h(new u(0,0))],[`uMotionRadial`,new h(0)],[`uNumbness`,new h(0)],[`uSunScreen`,new h(new u(.5,.5))],[`uGodRayWeight`,new h(0)],[`uGodRayColor`,new h(new g(`#ffd39b`))],[`uMemoryGlitch`,new h(0)],[`uMemoryFlashback`,new h(0)],[`uWhiteLoveLight`,new h(0)]])})}setGrade(e,t){this.uniforms.get(`uBrightness`).value=e,this.uniforms.get(`uContrast`).value=t}setOptics(e,t,n,r){this.uniforms.get(`uMotionVec`).value.set(e,t),this.uniforms.get(`uMotionRadial`).value=n,this.uniforms.get(`uNumbness`).value=r}setAtmosphere(e,t,n,r,i,a,o){this.uniforms.get(`uSunScreen`).value.set(e,t),this.uniforms.get(`uGodRayWeight`).value=n,this.uniforms.get(`uGodRayColor`).value.copy(r),this.uniforms.get(`uMemoryGlitch`).value=i,this.uniforms.get(`uMemoryFlashback`).value=a,this.uniforms.get(`uWhiteLoveLight`).value=o}}}));function le({palette:e,shadowRadius:t=34,fogLayer:n=11,fogGround:i=.6}){let{profile:a}=F(),o=(0,K.useRef)(null),s=(0,K.useRef)(null),c=(0,K.useRef)(null),u=(0,K.useRef)(null),{scene:d,gl:f}=r(),p=a.shadows!==`off`,m=a.shadows===`high`?2048:1024;(0,K.useLayoutEffect)(()=>{p&&(f.shadowMap.needsUpdate=!0)},[f,p,m]);let h=(0,K.useMemo)(()=>new g(e.fog),[e.fog]),_=(0,K.useMemo)(()=>new g(e.skyHorizon),[e.skyHorizon]),v=(0,K.useMemo)(()=>new g(e.sun),[e.sun]),y=(0,K.useMemo)(()=>new g(e.ambientSky),[e.ambientSky]),S=(0,K.useMemo)(()=>new g(e.ambientGround),[e.ambientGround]),C=(0,K.useMemo)(()=>new b(...e.sunDir).normalize().multiplyScalar(48),[e.sunDir]),w=(0,K.useMemo)(()=>Y.clone().multiplyScalar(48),[]),E=(0,K.useRef)(null),O=(0,K.useRef)(null),k=(0,K.useRef)(null),A=(0,K.useRef)(null),j=(0,K.useRef)(null),M=(0,K.useRef)(e.fogNear),N=(0,K.useRef)(e.fogFar),P=(0,K.useRef)(e.sunIntensity),I=(0,K.useRef)(e.ambientIntensity),L=(0,K.useRef)(0),R=(0,K.useMemo)(()=>new b,[]);return(0,K.useLayoutEffect)(()=>{R.copy(C).normalize(),D.keySunDir.copy(R),D.keySunColor.copy(v);let t=x.clamp((_.r-_.b)*2.1,0,1);D.godRayStrength=x.clamp(.02+e.sunIntensity*.21+t*.12,.02,.46),z.uKeySunDir.value.copy(R),z.uKeySunColor.value.copy(v),z.uKeySunStrength.value=x.clamp(.04+e.sunIntensity*.34+t*.1,.04,.66),z.uSkySheenColor.value.copy(y)},[e.sunIntensity,y,_,v,C,R]),l((t,r)=>{let a=Math.min(1,r*3),l=E.current??=h.clone(),u=O.current??=v.clone(),f=k.current??=C.clone(),p=A.current??=y.clone(),m=j.current??=S.clone();l.lerp(h,a),M.current+=(e.fogNear-M.current)*a,N.current+=(e.fogFar-N.current)*a,u.lerp(v,a),P.current+=(e.sunIntensity-P.current)*a,f.lerp(C,a),p.lerp(y,a),m.lerp(S,a),I.current+=(e.ambientIntensity-I.current)*a;let g=x.clamp(D.memoryFlashback,0,1),b=g>L.current?16:12;L.current+=(g-L.current)*Math.min(1,r*b);let F=L.current,B=ee(D.whiteLoveLight);!d.fog||!(d.fog instanceof T)?d.fog=new T(l.clone(),M.current,N.current):(d.fog.color.copy(l),d.fog.near=M.current,d.fog.far=N.current,F>.001&&(d.fog.color.lerp(_e,F*.72),d.fog.near=x.lerp(d.fog.near,Math.max(d.fog.near,14),F),d.fog.far=x.lerp(d.fog.far,Math.max(d.fog.far,68),F)),B>.001&&(d.fog.color.lerp(X,B),d.fog.near=x.lerp(d.fog.near,Math.max(d.fog.near,26),B),d.fog.far=x.lerp(d.fog.far,Math.max(d.fog.far,150),B)));let V=D.sampleHeight(D.playerPos.x,D.playerPos.z),te=Number.isFinite(V)?V:0;z.uFogFloor.value+=(te-z.uFogFloor.value)*Math.min(1,r*1.6),z.uFogLayer.value+=(n-z.uFogLayer.value)*a,z.uFogGround.value+=(i-z.uFogGround.value)*a,B>.001&&(z.uFogLayer.value=x.lerp(z.uFogLayer.value,28,B),z.uFogGround.value=x.lerp(z.uFogGround.value,.22,B));let H=o.current;if(H){if(H.color.copy(u),H.intensity=P.current,H.position.copy(f),F>.001&&(H.color.lerp(he,F),H.intensity=x.lerp(H.intensity,1.9,F),H.position.lerp(w,F*.55)),B>.001){let e=B*B*(3-2*B);H.color.lerp(X,B),H.intensity=x.lerp(H.intensity,4.8,e)}R.copy(H.position).normalize(),D.keySunDir.copy(R),D.keySunColor.copy(H.color),z.uKeySunDir.value.copy(R),z.uKeySunColor.value.copy(H.color)}let U=s.current;U&&(U.color.copy(p),U.groundColor.copy(m),U.intensity=I.current,F>.001&&(U.color.lerp(J,F),U.groundColor.lerp(ge,F),U.intensity=x.lerp(U.intensity,.56,F)),B>.001&&(U.color.lerp(X,B),U.groundColor.lerp(ve,B),U.intensity=x.lerp(U.intensity,2.2,B)));let W=c.current;if(W){W.color.copy(p);let e=Math.min(.16,I.current*.5);W.intensity=x.lerp(e,.22,F),F>.001&&W.color.lerp(J,F),B>.001&&(W.color.lerp(X,B),W.intensity=x.lerp(W.intensity,.95,B))}let ne=x.clamp((_.r-_.b)*2.1,0,1),re=x.clamp(.02+e.sunIntensity*.21+ne*.12,.02,.46);D.godRayStrength=x.lerp(x.lerp(re,.52,F),.72,B);let ie=x.clamp(.04+e.sunIntensity*.34+ne*.1,.04,.66);z.uKeySunStrength.value=x.lerp(x.lerp(ie,.78,F),.92,B),z.uSkySheenColor.value.copy(p).lerp(J,F).lerp(X,B)}),(0,K.useLayoutEffect)(()=>()=>{d.fog=null},[d]),(0,q.jsxs)(q.Fragment,{children:[(0,q.jsx)(`object3D`,{ref:u,position:[0,0,0]}),(0,q.jsx)(`directionalLight`,{ref:o,castShadow:p,color:e.sun,intensity:e.sunIntensity,position:[e.sunDir[0]*48,e.sunDir[1]*48,e.sunDir[2]*48],"shadow-mapSize-width":m,"shadow-mapSize-height":m,"shadow-camera-near":1,"shadow-camera-far":140,"shadow-camera-left":-t,"shadow-camera-right":t,"shadow-camera-top":t,"shadow-camera-bottom":-t,"shadow-bias":-9e-4,"shadow-normalBias":.035}),(0,q.jsx)(`hemisphereLight`,{ref:s,color:e.ambientSky,groundColor:e.ambientGround,intensity:e.ambientIntensity}),(0,q.jsx)(`directionalLight`,{ref:c,color:e.ambientSky,intensity:Math.min(.16,e.ambientIntensity*.5),position:[-e.sunDir[0]*30,14,-e.sunDir[2]*30]})]})}var K,q,ue,de,fe,pe,me,he,J,ge,_e,Y,X,ve,ye,be,xe,Se,Ce,we,Z,Te,Ee,De,Oe,ke=t((()=>{K=e(n(),1),E(),a(),M(),I(),k(),te(),O(),P(),q=c(),ue=`
  varying vec3 vDir;
  void main() {
    vDir = normalize( position );
    vec4 mv = modelViewMatrix * vec4( position, 1.0 );
    gl_Position = projectionMatrix * mv;
  }
`,de=`
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uGlow;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uStars;
  uniform float uTime;
  varying vec3 vDir;

  // Hash for the star field and soft sky haze.
  float hash31( vec3 p ) {
    p = fract( p * 0.3183099 + vec3( 0.1, 0.2, 0.3 ) );
    p *= 17.0;
    return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
  }

  float hash21( vec2 p ) {
    p = fract( p * vec2( 123.34, 456.21 ) );
    p += dot( p, p + 45.32 );
    return fract( p.x * p.y );
  }

  float vnoise2( vec2 p ) {
    vec2 i = floor( p );
    vec2 f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix(
      mix( hash21( i ), hash21( i + vec2( 1.0, 0.0 ) ), f.x ),
      mix( hash21( i + vec2( 0.0, 1.0 ) ), hash21( i + vec2( 1.0, 1.0 ) ), f.x ),
      f.y
    );
  }

  float fbmSky( vec2 p ) {
    float v = vnoise2( p ) * 0.56;
    v += vnoise2( p * 2.17 + vec2( 7.3, -4.1 ) ) * 0.29;
    v += vnoise2( p * 4.43 + vec2( -11.7, 9.2 ) ) * 0.15;
    return v;
  }

  void main() {
    vec3 dir = normalize( vDir );
    vec3 sunN = normalize( uSunDir );

    // Warm autumn daylight / dusk sunset vs cool moonlit night, derived smoothly from the palette.
    float warmSky = clamp( ( uHorizon.r - uHorizon.b ) * 2.1, 0.0, 1.0 );
    float duskBand = warmSky * smoothstep( 0.56, 0.14, sunN.y );
    float sunAmount = max( dot( dir, sunN ), 0.0 );

    // Bias the gradient toward the horizon so the warm/misty band is generous,
    // with a deeper twilight transition into the zenith.
    float t = pow( clamp( dir.y, 0.0, 1.0 ), mix( 0.52, 0.43, duskBand ) );
    vec3 col = mix( uHorizon, uZenith, t );

    // Multi-band atmospheric dusk scattering:
    // 1) Molten coral-amber horizon scatter peaking toward the setting sun azimuth.
    float horizonBand = exp( -abs( dir.y - 0.014 ) * mix( 7.5, 9.2, duskBand ) );
    vec3 moltenHorizon = mix( uHorizon, uGlow, 0.38 + 0.56 * pow( sunAmount, 1.5 ) );
    col = mix( col, moltenHorizon * ( 1.06 + 0.22 * warmSky ), horizonBand * mix( 0.34, 0.64, duskBand ) );

    // 2) Dusty rose-violet mid-band bridging coral horizon into deep twilight zenith.
    float midBand = exp( -pow( ( dir.y - 0.165 ) / 0.135, 2.0 ) ) * duskBand;
    vec3 roseViolet = mix(
      uHorizon * vec3( 0.84, 0.46, 0.62 ) + vec3( 0.18, 0.06, 0.16 ),
      uZenith * 1.48 + vec3( 0.24, 0.11, 0.24 ),
      0.46
    );
    col = mix( col, roseViolet, midBand * 0.44 );

    // 3) Subtle anti-solar Belt of Venus blush opposite the setting sun.
    float antiSun = pow( max( -dot( dir.xz, sunN.xz ), 0.0 ), 1.6 );
    float antiBand = exp( -pow( ( dir.y - 0.075 ) / 0.075, 2.0 ) ) * duskBand;
    col += mix( uHorizon, vec3( 0.68, 0.38, 0.56 ), 0.58 ) * antiSun * antiBand * 0.16;

    // Below the horizon, settle to a slightly darker version of the horizon color.
    col = mix( uHorizon * 0.68, col, smoothstep( -0.12, 0.06, dir.y ) );

    // Drifting sunlit cloud wisps & high-altitude atmospheric haze veil.
    float veilMask = smoothstep( -0.01, 0.12, dir.y ) * ( 1.0 - smoothstep( 0.22, 0.68, dir.y ) );
    if ( veilMask > 0.001 ) {
      vec2 skyUv = dir.xz / ( max( dir.y, 0.05 ) + 0.25 );
      vec2 driftA = vec2( uTime * 0.012, -uTime * 0.007 );
      vec2 driftB = vec2( -uTime * 0.018, uTime * 0.010 );
      float warp = fbmSky( skyUv * 0.9 + driftA );
      float wisp = fbmSky( skyUv * 1.65 + vec2( warp * 0.55 ) + driftB );
      float cloudShape = smoothstep( 0.42, 0.78, wisp ) * veilMask;
      float sunEdge = smoothstep( 0.36, 0.64, wisp ) * ( 1.0 - smoothstep( 0.66, 0.88, wisp ) ) * veilMask;
      vec3 litRimCol = mix( uGlow, uSunColor, 0.35 + 0.55 * pow( sunAmount, 2.0 ) );
      vec3 shadowCloudCol = mix( uZenith * 1.32, uHorizon * 0.55, 0.42 );
      vec3 veilCol = mix( shadowCloudCol, litRimCol, 0.28 + 0.72 * pow( sunAmount, 1.45 ) );
      col = mix( col, veilCol, cloudShape * mix( 0.22, 0.46, warmSky ) );
      col += litRimCol * sunEdge * ( 0.12 + 0.32 * pow( sunAmount, 2.4 ) ) * mix( 0.25, 0.68, warmSky );
    }

    // Multi-stage atmospheric Mie lobe & radiant solar corona around sun/moon direction.
    col += uGlow * pow( sunAmount, 3.6 ) * mix( 0.48, 0.58, warmSky );
    col += mix( uGlow, uSunColor, 0.5 ) * pow( sunAmount, 15.0 ) * mix( 0.22, 0.46, warmSky );
    col += uSunColor * pow( sunAmount, 58.0 ) * mix( 0.35, 0.68, warmSky );

    // Subtle animated crepuscular sky shafts fanning softly from the key light.
    vec3 refAxis = abs( sunN.y ) < 0.92 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
    vec3 rayU = normalize( cross( refAxis, sunN ) );
    vec3 rayV = cross( sunN, rayU );
    vec2 sunPlane = vec2( dot( dir, rayU ), dot( dir, rayV ) );
    float rayAngle = atan( sunPlane.y, sunPlane.x );
    float rayWave = 0.5 + 0.5 * sin( rayAngle * 7.0 + uTime * 0.11 );
    float rayWave2 = 0.5 + 0.5 * sin( rayAngle * 13.0 - uTime * 0.08 + 1.7 );
    float skyRays = pow( rayWave * 0.6 + rayWave2 * 0.4, 2.1 )
      * pow( sunAmount, 2.6 ) * ( 1.0 - smoothstep( 0.985, 0.999, sunAmount ) )
      * smoothstep( -0.04, 0.20, dir.y );
    col += mix( uGlow, uSunColor, 0.45 ) * skyRays * mix( 0.085, 0.19, warmSky );

    // A visible source makes the directional key read as genuine sun or moonlight
    // rather than unexplained fill. Tight disk and soft corona are purely analytic.
    float moonHalo = pow( sunAmount, mix( 92.0, 48.0, warmSky ) );
    float moonDisk = smoothstep( 0.9991, 0.99978, sunAmount );
    vec3 moonColor = mix( vec3( 0.72, 0.84, 1.0 ), mix( uSunColor, vec3( 1.0, 0.93, 0.76 ), 0.55 ), warmSky );
    float moonStrength = mix( 0.46 + uStars * 0.54, 1.05, warmSky );
    col += moonColor * ( moonHalo * mix( 0.18, 0.42, warmSky ) + moonDisk * mix( 1.12, 1.45, warmSky ) ) * moonStrength;

    // A faint 22-degree ice halo in cool/moonlit air, fading away in warm sunlit skies.
    float haloRing = exp( -pow( ( sunAmount - 0.927 ) * 46.0, 2.0 ) );
    col += moonColor * haloRing * 0.055 * moonStrength * ( 1.0 - warmSky * 0.75 );

    // Stars: sparse, shimmering, only above the horizon, only when uStars > 0.
    if ( uStars > 0.001 ) {
      float starHorizon = smoothstep( 0.0, 0.22, dir.y );
      vec3 sp = dir * 140.0;
      vec3 cell = floor( sp );
      float r = hash31( cell );
      float star = step( 0.9952, r );
      if ( star > 0.0 ) {
        vec3 offs = fract( sp ) - 0.5;
        float d = length( offs );
        float tw = 0.6 + 0.4 * sin( uTime * ( 1.5 + fract( r * 41.0 ) * 1.4 ) + r * 63.0 );
        float core = smoothstep( 0.34, 0.0, d );
        // Subtle diffraction cross-glint on the brightest upper-sky stars.
        float crossGlint = r > 0.9986
          ? ( exp( -abs( offs.x ) * 22.0 ) * exp( -abs( offs.y ) * 6.5 )
            + exp( -abs( offs.y ) * 22.0 ) * exp( -abs( offs.x ) * 6.5 ) ) * 0.32 * tw
          : 0.0;
        float bright = ( core * tw + crossGlint );
        // Warm peach-tinted and sapphire starlight.
        vec3 starCol = mix( vec3( 1.0, 0.93, 0.87 ), vec3( 1.0, 0.79, 0.66 ), hash31( cell + 7.0 ) );
        col += starCol * bright * uStars * starHorizon;
      }

      // A second, finer layer of dim stars gives the sky depth without
      // brightening it: the thousands behind the hundreds.
      vec3 sp2 = dir * 262.0;
      vec3 cell2 = floor( sp2 );
      float r2 = hash31( cell2 );
      if ( r2 > 0.997 ) {
        vec3 offs2 = fract( sp2 ) - 0.5;
        float bright2 = smoothstep( 0.3, 0.0, length( offs2 ) )
          * ( 0.52 + 0.48 * sin( uTime * 1.15 + r2 * 91.0 ) );
        col += vec3( 0.84, 0.9, 1.0 ) * bright2 * 0.38 * uStars * starHorizon;
      }

      // A shooting star every so often: one analytic streak, no geometry, no
      // extra draw call. Most windows stay empty so it remains a small event
      // the player feels lucky to catch.
      float meteorEpoch = floor( uTime / 19.0 );
      float meteorPhase = fract( uTime / 19.0 );
      float meteorRand = hash31( vec3( meteorEpoch, 3.7, 9.1 ) );
      if ( meteorPhase < 0.09 && meteorRand > 0.36 ) {
        float az = meteorRand * 6.2831;
        float el = 0.62 + hash31( vec3( meteorEpoch, 1.3, 4.4 ) ) * 0.55;
        vec3 mStart = vec3( cos( el ) * cos( az ), sin( el ), cos( el ) * sin( az ) );
        vec3 mTravel = normalize( cross( mStart, vec3( 0.0, 1.0, 0.0 ) ) - vec3( 0.0, 0.62, 0.0 ) );
        float prog = meteorPhase / 0.09;
        vec3 mHead = normalize( mStart + mTravel * prog * 0.42 );
        vec3 mTail = normalize( mStart + mTravel * max( prog - 0.22, 0.0 ) * 0.42 );
        vec3 pa = dir - mTail;
        vec3 ba = mHead - mTail;
        float seg = clamp( dot( pa, ba ) / max( dot( ba, ba ), 1e-5 ), 0.0, 1.0 );
        float distToStreak = length( pa - ba * seg );
        float streak = exp( -distToStreak * 620.0 ) * sin( prog * 3.14159 );
        col += vec3( 0.94, 0.97, 1.0 ) * streak * mix( 0.2, 1.0, seg ) * uStars * 0.95;
      }
    }

    gl_FragColor = vec4( col, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,fe=new g(`#e88b45`),pe=new g(`#2d4772`),me=new g(`#ffd07a`),he=new g(`#ffb868`),J=new g(`#d48b5c`),ge=new g(`#4a351e`),_e=new g(`#6a4530`),Y=new b(.42,.34,-.84).normalize(),X=new g(`#fffcf6`),ve=new g(`#f7eee2`),ye=(0,K.memo)(function({palette:e,stars:t=0}){let n=(0,K.useMemo)(()=>new d({vertexShader:ue,fragmentShader:de,side:1,depthWrite:!1,fog:!1,uniforms:{uHorizon:{value:new g(e.skyHorizon)},uZenith:{value:new g(e.skyZenith)},uGlow:{value:new g(e.skyGlow)},uSunColor:{value:new g(e.sun)},uSunDir:{value:new b(...e.sunDir).normalize()},uStars:{value:t},uTime:{value:0}}}),[]);(0,K.useLayoutEffect)(()=>()=>n.dispose(),[n]);let r=(0,K.useMemo)(()=>new y(1,32,20),[]);(0,K.useLayoutEffect)(()=>()=>r.dispose(),[r]);let i=(0,K.useRef)(null),a=(0,K.useMemo)(()=>new g(e.skyHorizon),[e.skyHorizon]),o=(0,K.useMemo)(()=>new g(e.skyZenith),[e.skyZenith]),s=(0,K.useMemo)(()=>new g(e.skyGlow),[e.skyGlow]),c=(0,K.useMemo)(()=>new g(e.sun),[e.sun]),u=(0,K.useMemo)(()=>new b(...e.sunDir).normalize(),[e.sunDir]),f=(0,K.useRef)(null),p=(0,K.useRef)(null),m=(0,K.useRef)(null),h=(0,K.useRef)(null),_=(0,K.useRef)(null),v=(0,K.useRef)(0);return l((e,r)=>{let l=n.uniforms,d=Math.min(1,r*3),g=f.current??=a.clone(),y=p.current??=o.clone(),b=m.current??=s.clone(),S=h.current??=c.clone(),C=_.current??=u.clone();g.lerp(a,d),y.lerp(o,d),b.lerp(s,d),S.lerp(c,d),C.lerp(u,d),C.lengthSq()>1e-6?C.normalize():C.copy(u);let w=x.clamp(D.memoryFlashback,0,1),T=w>v.current?16:12;v.current+=(w-v.current)*Math.min(1,r*T);let E=v.current,O=l.uHorizon.value,k=l.uZenith.value,A=l.uGlow.value,j=l.uSunColor.value,M=l.uSunDir.value;O.copy(g),k.copy(y),A.copy(b),j.copy(S),M.copy(C),E>.001&&(O.lerp(fe,E),k.lerp(pe,E),A.lerp(me,E),j.lerp(he,E),M.lerp(Y,E*.65),M.lengthSq()>1e-6?M.normalize():M.copy(Y));let N=ee(D.whiteLoveLight);if(N>.001){let e=Math.min(1,N*1.12);O.lerp(X,e),k.lerp(X,N),A.lerp(X,e),j.lerp(X,e)}l.uStars.value+=(t*(1-Math.max(E*.9,N))-l.uStars.value)*Math.min(1,r*2.5),l.uTime.value=e.clock.elapsedTime,i.current&&i.current.position.copy(e.camera.position)}),(0,q.jsx)(`mesh`,{ref:i,geometry:r,material:n,scale:600,renderOrder:-1e3,frustumCulled:!1})}),be=(0,K.memo)(function({count:e=14,color:t=`#fff6ea`,height:n=60,spread:r=340,opacity:i=.75,speed:a=.35}){let o=(0,K.useRef)(null),s=(0,K.useMemo)(()=>{let t=N(9182),i=[];for(let a=0;a<e;a++){let e=(t()-.5)*r,a=(t()-.5)*r,o=n+14+(t()-.5)*14,s=4+Math.floor(t()*3);for(let n=0;n<s;n++){let n=14+t()*16;i.push({x:e+(t()-.5)*20,y:o+(t()-.5)*4.5,z:a+(t()-.5)*16,sx:n,sy:n*(.48+t()*.18),sz:n*(.78+t()*.28),drift:t()})}}return i},[e,r,n]),c=(0,K.useMemo)(()=>{let e=new g(t),n=e.r>e.b*1.05,r=e.clone().lerp(new g(n?`#e2aa86`:`#7382a6`),.3),a=.2126*e.r+.7152*e.g+.0722*e.b,o=`#`+e.clone().lerp(new g(`#fff6e8`),.55).getHexString();return V({color:t,roughness:1,emissive:t,emissiveIntensity:x.clamp(a*.3,.02,.24),transparent:!0,opacity:i*.62,rim:.42,rimColor:o,gradient:.13,gradientColor:`#`+r.getHexString(),depthWrite:!1})},[t,i]);return(0,K.useLayoutEffect)(()=>{let e=o.current;if(!e)return;let t=new w,n=new _;s.forEach((r,i)=>{t.compose(new b(r.x,r.y,r.z),n,new b(r.sx,r.sy,r.sz)),e.setMatrixAt(i,t)}),e.instanceMatrix.needsUpdate=!0},[s]),l(e=>{let t=o.current;if(!t)return;let n=e.clock.elapsedTime;t.position.x=n*a%r-r/2,t.position.y=Math.sin(n*.14)*.45}),(0,q.jsx)(`instancedMesh`,{ref:o,args:[R.blob(),c,s.length],frustumCulled:!1,renderOrder:-900})}),xe=(0,K.memo)(function({position:e=[0,48,-185],scale:t=1,seed:n=2907,thunder:r=!0}){let i=(0,K.useRef)(null),a=(0,K.useRef)(null),o=(0,K.useRef)(null),s=(0,K.useRef)(null),c=(0,K.useRef)(null),u=(0,K.useRef)(null),d=(0,K.useMemo)(()=>{let e=N(n),t=[],r=[],i=[];for(let n=0;n<58;n++){let n=(e()-.5)*150,r=Math.abs(n)/75;t.push({x:n,y:(e()-.5)*10-r*4,z:(e()-.5)*28,sx:13+e()*19,sy:5+e()*7,sz:12+e()*18})}for(let t=0;t<38;t++){let t=e(),n=34*(1-t*.42),i=e()*Math.PI*2,a=t>.72?1.8:1;r.push({x:Math.cos(i)*n*e()*a+10,y:4+t*64,z:Math.sin(i)*n*e(),sx:(11+e()*17)*a,sy:7+e()*12,sz:(10+e()*15)*a})}for(let t=0;t<18;t++)r.push({x:(e()-.5)*116+8,y:54+(e()-.5)*13,z:(e()-.5)*30,sx:20+e()*31,sy:5+e()*7,sz:14+e()*18});for(let t=0;t<24;t++){let t=e();i.push({x:(e()-.5)*(72-t*28)+9,y:2+t*48,z:(e()-.5)*24,sx:7+e()*12,sy:4+e()*8,sz:7+e()*11})}return{shelf:t,tower:r,heat:i}},[n]),f=(0,K.useMemo)(()=>({shell:new C({color:new g(`#1a233c`),emissive:new g(`#647aa5`),emissiveIntensity:.06,roughness:1,transparent:!0,opacity:.96,depthWrite:!1,fog:!1}),middle:new C({color:new g(`#293657`),emissive:new g(`#7185ae`),emissiveIntensity:.08,roughness:1,transparent:!0,opacity:.72,depthWrite:!1,fog:!1}),core:new v({color:new g(`#93aad2`),transparent:!0,opacity:.018,depthWrite:!1,blending:2,toneMapped:!0,fog:!1})}),[]);(0,K.useLayoutEffect)(()=>()=>{f.shell.dispose(),f.middle.dispose(),f.core.dispose()},[f]),(0,K.useLayoutEffect)(()=>{let e=(e,t)=>{if(!e)return;let n=new w,r=new _;for(let i=0;i<t.length;i++){let a=t[i];n.compose(new b(a.x,a.y,a.z),r,new b(a.sx,a.sy,a.sz)),e.setMatrixAt(i,n)}e.instanceMatrix.needsUpdate=!0,e.computeBoundingBox(),e.computeBoundingSphere()};e(a.current,d.shelf),e(o.current,d.tower),e(s.current,d.heat)},[d]),(0,K.useLayoutEffect)(()=>{!c.current||!u.current||(c.current.target=u.current,u.current.updateMatrixWorld())},[]);let p=(0,K.useRef)({nextFlash:1.15,flashAge:99,thunderDelay:-1,sequence:0});return l((t,a)=>{let o=Math.min(a,.05),s=p.current;s.nextFlash-=o,s.flashAge+=o,s.nextFlash<=0&&(s.sequence+=1,s.flashAge=0,s.nextFlash=12+s.sequence*7.3%11+Math.random()*8,s.thunderDelay=r&&s.sequence%3!=0?3.2+s.sequence*1.17%2.8:-1),s.thunderDelay>0&&(s.thunderDelay-=o,s.thunderDelay<=0&&A.distantThunder(.72+s.sequence%3*.07));let l=Math.max(0,1-Math.abs(s.flashAge-.1)/.1),u=Math.max(0,1-Math.abs(s.flashAge-.31)/.14)*.68,d=Math.max(l,u);f.shell.emissiveIntensity=.06+d*.28,f.middle.emissiveIntensity=.08+d*.72,f.core.opacity=.018+d*.28,c.current&&(c.current.intensity=d*1.65);let m=i.current;if(m){let r=t.clock.elapsedTime;m.position.x=e[0]+Math.sin(r*.012+n)*2.8,m.position.y=e[1]+Math.sin(r*.019+n*.1)*.8}}),(0,q.jsxs)(`group`,{ref:i,position:e,scale:t,children:[(0,q.jsx)(`instancedMesh`,{ref:a,args:[R.blob(),f.shell,d.shelf.length],renderOrder:-880}),(0,q.jsx)(`instancedMesh`,{ref:o,args:[R.blob(),f.middle,d.tower.length],renderOrder:-879}),(0,q.jsx)(`instancedMesh`,{ref:s,args:[R.blob(),f.core,d.heat.length],renderOrder:-878}),(0,q.jsx)(`object3D`,{ref:u,position:[0,0,40]}),(0,q.jsx)(`directionalLight`,{ref:c,color:`#a9c4ff`,intensity:0,position:[18,42,-24]})]})}),Se=`
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vSeed;
  varying float vLocalFloor;

  void main() {
    vUv = uv;
    // Billboard: take the instance's ground anchor, lift softly above the floor,
    // and orient in camera space so it never shows an edge-on sliver.
    vec4 origin = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
    float sx = length( instanceMatrix[0].xyz );
    float sy = length( instanceMatrix[1].xyz );
    vSeed = fract( sx * 0.317 + origin.x * 0.019 + origin.z * 0.023 );
    vLocalFloor = origin.y;

    float lift = 0.28 + vSeed * 0.62;
    vec3 centerWorld = origin.xyz + vec3( 0.0, lift, 0.0 );
    vec3 camRight = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
    vec3 camUp = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );

    vec4 viewOrigin = viewMatrix * vec4( centerWorld, 1.0 );
    vec3 viewPos = viewOrigin.xyz + vec3( position.x * sx, position.y * sy, 0.0 );
    // Exact world position of this billboard fragment for noise & terrain fade.
    vWorld = centerWorld + camRight * ( position.x * sx ) + camUp * ( position.y * sy );

    vFogDepth = - viewPos.z;
    gl_Position = projectionMatrix * vec4( viewPos, 1.0 );
  }
`,Ce=`
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uFloor;
  uniform float uThickness;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonColor;
  varying vec2 vUv;
  varying vec3 vWorld;
  varying float vSeed;
  varying float vLocalFloor;

  // Cheap 3D value noise. Hash → trilinear blend; two octaves is plenty at
  // this scale and keeps the shader affordable on integrated GPUs.
  float hash13( vec3 p ) {
    p = fract( p * 0.1031 );
    p += dot( p, p.yzx + 33.33 );
    return fract( ( p.x + p.y ) * p.z );
  }

  float noise3( vec3 p ) {
    vec3 i = floor( p );
    vec3 f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    float n000 = hash13( i );
    float n100 = hash13( i + vec3( 1.0, 0.0, 0.0 ) );
    float n010 = hash13( i + vec3( 0.0, 1.0, 0.0 ) );
    float n110 = hash13( i + vec3( 1.0, 1.0, 0.0 ) );
    float n001 = hash13( i + vec3( 0.0, 0.0, 1.0 ) );
    float n101 = hash13( i + vec3( 1.0, 0.0, 1.0 ) );
    float n011 = hash13( i + vec3( 0.0, 1.0, 1.0 ) );
    float n111 = hash13( i + vec3( 1.0, 1.0, 1.0 ) );
    return mix(
      mix( mix( n000, n100, f.x ), mix( n010, n110, f.x ), f.y ),
      mix( mix( n001, n101, f.x ), mix( n011, n111, f.x ), f.y ),
      f.z
    );
  }

  float fbm3( vec3 p ) {
    return noise3( p ) * 0.62 + noise3( p * 2.13 + 19.7 ) * 0.28;
  }

  void main() {
    // Radial falloff erases the quad. Nothing here has a straight edge.
    vec2 d = vUv * 2.0 - 1.0;
    float r = length( d );
    float shape = 1.0 - smoothstep( 0.22, 1.0, r );
    if ( shape <= 0.001 ) discard;

    // Fade smoothly near the local terrain floor so billboards never leave a
    // sharp horizontal clipping seam across flat or gently sloped ground.
    float floorY = mix( vLocalFloor, uFloor, 0.12 );
    float hAbove = vWorld.y - floorY;
    float groundFade = smoothstep( 0.05, 0.72, hAbove );
    if ( groundFade <= 0.001 ) discard;

    // Fade gently when the camera walks right into a mist puff.
    float camDist = length( vWorld - cameraPosition );
    float nearFade = smoothstep( 1.8, 5.4, camDist );

    // Three steps along +Y through the puff. Marching vertically rather than
    // along the view ray costs nothing and reads correctly for a ground layer:
    // looking down into it you see through more of it than looking across it.
    float drift = uTime * 0.038;
    vec3 p = vWorld * 0.072 + vec3( drift, vSeed * 10.0, drift * 0.55 );
    float density = 0.0;
    for ( int i = 0; i < 3; i++ ) {
      float k = float( i ) * 0.3333;
      density += fbm3( p + vec3( 0.0, k * 1.4, 0.0 ) ) * ( 1.0 - k * 0.45 );
    }
    // Compensates for the removed sample, preserving the authored opacity.
    density *= 0.44;

    // Height falloff: softens smoothly into the ground skirt below and thins aloft.
    float alt = clamp( hAbove / max( uThickness, 0.001 ), 0.0, 1.0 );
    float layer = exp( -alt * 1.95 ) * groundFade;

    float a = min( shape * layer * nearFade * smoothstep( 0.17, 0.62, density ) * uOpacity, 0.48 );
    if ( a <= 0.002 ) discard;

    // Forward scattering + soft upper-crest illumination: mist looked at toward
    // the sun or moon catches a luminous silver/golden veil.
    vec3 viewDir = normalize( vWorld - cameraPosition );
    float scatter = pow( max( dot( viewDir, normalize( uMoonDir ) ), 0.0 ), 3.0 );
    float crest = smoothstep( 0.18, 0.85, alt );
    vec3 lit = mix( uColor * 0.92, uColor * 1.08 + uMoonColor * 0.12, crest )
             + uMoonColor * scatter * ( 0.38 + 0.14 * density );

    gl_FragColor = vec4( lit, a );
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,we=(0,K.memo)(function({count:e=26,color:t=`#9fb0d0`,opacity:n=.075,height:r=1.1,spread:i=130,scale:a=26,speed:o=.5,seed:s=5150,moonDir:c,moonColor:u}){let{particles:f}=F().profile,h=j(e=>e.settings.reduceMotion),_=Math.max(0,Math.round(e*f)),v=(0,K.useRef)(null),y=(0,K.useMemo)(()=>new m,[]),x=(0,K.useRef)(-1/0),S=(0,K.useMemo)(()=>new p(1,1),[]);(0,K.useLayoutEffect)(()=>()=>S.dispose(),[S]);let C=(0,K.useMemo)(()=>new d({vertexShader:`varying float vFogDepth;\n${Se}`,fragmentShader:`#include <fog_pars_fragment>\n${Ce}`,transparent:!0,depthWrite:!1,side:2,fog:!0,uniforms:{uColor:{value:new g(t)},uOpacity:{value:Math.min(.42,n*2.6)},uTime:{value:0},uFloor:{value:0},uThickness:{value:Math.max(1.4,r*2.6)},uMoonDir:{value:new b(.5,.7,.4)},uMoonColor:{value:new g(`#9db6e4`)},fogColor:{value:new g(`#000000`)},fogNear:{value:1},fogFar:{value:100}}}),[t,n,r]);(0,K.useLayoutEffect)(()=>()=>C.dispose(),[C]),(0,K.useLayoutEffect)(()=>{c&&C.uniforms.uMoonDir.value.set(...c).normalize(),u&&C.uniforms.uMoonColor.value.set(u)},[C,c,u]);let w=(0,K.useMemo)(()=>{let e=N(s);return Array.from({length:_},()=>({x:(e()-.5)*i,z:(e()-.5)*i,s:a*(.5+e()*.8),sy:.5+e()*.55,phase:e()*Math.PI*2,drift:.4+e()*.9}))},[_,i,a,s]);return(0,K.useLayoutEffect)(()=>{x.current=-1/0},[w]),l(e=>{let t=v.current;if(!t||_===0)return;let n=e.clock.elapsedTime*(h?.3:1);C.uniforms.uTime.value=n;let r=D.playerPos.x,a=D.playerPos.z,s=D.sampleHeight(r,a);if(C.uniforms.uFloor.value=Number.isFinite(s)?s:0,e.clock.elapsedTime-x.current<1/20)return;x.current=e.clock.elapsedTime;let c=i/2;w.forEach((e,s)=>{let l=e.x+Math.sin(n*.05*e.drift+e.phase)*8+n*o*e.drift,u=e.z+Math.cos(n*.04*e.drift+e.phase)*6;l=((l-r+c)%i+i)%i-c+r,u=((u-a+c)%i+i)%i-c+a;let d=D.sampleHeight(l,u);y.position.set(l,Number.isFinite(d)?d:0,u),y.rotation.set(0,0,0),y.scale.set(e.s,e.s*e.sy,1),y.updateMatrix(),t.setMatrixAt(s,y.matrix)}),t.instanceMatrix.needsUpdate=!0}),_===0?null:(0,q.jsx)(`instancedMesh`,{ref:v,args:[void 0,void 0,_],geometry:S,material:C,frustumCulled:!1,renderOrder:6})}),Z=44,Te=Z*.5,Ee=`
  uniform float uSlant;
  uniform vec3 uKeySunDir;
  uniform vec2 uWrapCenter;
  uniform float uWrapHalf;
  varying vec2 vUv;
  varying float vSeed;
  varying float vViewFade;
  varying vec3 vBeamWorld;

  void main() {
    vUv = uv;
    vec4 origin = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
    float sx = length( instanceMatrix[0].xyz );
    float sy = length( instanceMatrix[1].xyz );
    vSeed = fract( origin.x * 0.071 + origin.z * 0.053 + sx * 0.17 );

    vec3 toCam = cameraPosition - origin.xyz;
    float camDist = length( toCam );
    vec3 toCamDir = toCam / max( camDist, 0.001 );
    // Soft Fresnel-style fade when viewed near-vertically, edge-on, or walked straight through,
    // plus smooth radial fade to zero before reaching the per-beam wrap boundary.
    float distFade = smoothstep( 2.6, 8.2, camDist );
    float angleFade = 1.0 - smoothstep( 0.64, 0.94, abs( toCamDir.y ) );
    float horizonFresnel = smoothstep( 0.04, 0.34, length( toCamDir.xz ) );
    float wrapDist = length( origin.xz - uWrapCenter );
    float wrapFade = 1.0 - smoothstep( uWrapHalf * 0.55, uWrapHalf * 0.95, wrapDist );
    vViewFade = distFade * angleFade * horizonFresnel * wrapFade;

    // Combine palette lean with view-projected key-sun slant so beams track the sun.
    vec3 sunDirN = dot( uKeySunDir, uKeySunDir ) > 1e-6 ? normalize( uKeySunDir ) : vec3( 0.0, 1.0, 0.0 );
    vec3 sunView = mat3( viewMatrix ) * sunDirN;
    float keySlant = clamp( sunView.x / max( abs( sunView.y ) + 0.42, 0.55 ), -0.78, 0.78 );
    float beamLean = clamp( mix( uSlant, keySlant, 0.78 ), -0.85, 0.85 );

    float dx = position.x * sx + ( position.y + 0.5 ) * sy * beamLean;
    float dy = position.y * sy;
    vec4 viewOrigin = viewMatrix * origin;
    vec3 viewPos = viewOrigin.xyz + vec3( dx, dy, 0.0 );
    vec3 camRight = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
    vec3 camUp = vec3( viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1] );
    vBeamWorld = origin.xyz + camRight * dx + camUp * dy;
    gl_Position = projectionMatrix * vec4( viewPos, 1.0 );
  }
`,De=`
  uniform vec3 uColor;
  uniform vec3 uKeySunColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  varying float vViewFade;
  varying vec3 vBeamWorld;

  float beamHash21( vec2 p ) {
    p = fract( p * vec2( 127.1, 311.7 ) );
    p += dot( p, p + 34.23 );
    return fract( p.x * p.y );
  }

  float beamNoise2( vec2 p ) {
    vec2 i = floor( p );
    vec2 f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix(
      mix( beamHash21( i ), beamHash21( i + vec2( 1.0, 0.0 ) ), f.x ),
      mix( beamHash21( i + vec2( 0.0, 1.0 ) ), beamHash21( i + vec2( 1.0, 1.0 ) ), f.x ),
      f.y
    );
  }

  float beamFbm( vec2 p ) {
    return beamNoise2( p ) * 0.64 + beamNoise2( p * 2.15 + vec2( 11.3, -7.7 ) ) * 0.36;
  }

  void main() {
    float x = abs( vUv.x - 0.5 ) * 2.0;
    // Soft cylindrical Fresnel edge taper so beams never show flat polygon sides.
    float side = pow( max( 1.0 - smoothstep( 0.0, 1.0, x ), 1e-4 ), 2.25 );
    float coreProfile = 1.0 - smoothstep( 0.0, 0.52, x );

    // Volumetric 2D noise dust striations & sunlit canopy filaments along the shaft.
    vec2 striationUv = vec2( vUv.x * 5.2 + vSeed * 19.0 + uTime * 0.028, vUv.y * 1.15 - uTime * 0.06 );
    float striation = 0.62 + 0.58 * beamFbm( striationUv );
    float filament = 0.8 + 0.2 * sin( ( vUv.x * 11.0 + vSeed * 23.0 ) + uTime * 0.16 );
    float core = ( 1.0 + 0.48 * coreProfile ) * striation * filament;

    // Gentle bottom fade avoids hard terrain cuts; long upper taper dissolves
    // smoothly before the skyline.
    float ends = smoothstep( 0.0, 0.22, vUv.y ) * ( 1.0 - smoothstep( 0.16, 0.88, vUv.y ) );

    // Drifting sunlit mist & airborne dust motes inside the shaft.
    vec2 dustUv = vec2( vUv.x * 11.5 - uTime * 0.09 + vSeed * 29.0, vUv.y * 6.5 - uTime * 0.24 + vBeamWorld.x * 0.08 );
    float dustNoise = beamFbm( dustUv );
    float dustMotes = 0.78 + 0.36 * smoothstep( 0.34, 0.82, dustNoise );

    float alpha = side * core * ends * dustMotes * vViewFade * uOpacity;
    if ( alpha <= 0.002 ) discard;
    vec3 beamBase = mix( uColor, uKeySunColor, 0.35 );
    vec3 col = mix( beamBase, vec3( 1.0, 0.96, 0.88 ), coreProfile * 0.26 );
    gl_FragColor = vec4( col, alpha );
  }
`,Oe=(0,K.memo)(function({color:e,opacity:t=.06,count:n=5,seed:r=90210,slant:i=0}){let{particles:a}=F().profile,o=j(e=>e.settings.reduceMotion),s=Math.max(0,Math.round(n*a)),c=(0,K.useRef)(null),f=(0,K.useRef)([]),h=(0,K.useMemo)(()=>new m,[]),_=(0,K.useMemo)(()=>new p(1,1),[]);(0,K.useLayoutEffect)(()=>()=>_.dispose(),[_]);let v=(0,K.useMemo)(()=>new d({vertexShader:Ee,fragmentShader:De,uniforms:{uColor:{value:new g(`#ffffff`)},uKeySunDir:z.uKeySunDir,uKeySunColor:z.uKeySunColor,uOpacity:{value:0},uTime:{value:0},uSlant:{value:0},uWrapCenter:{value:new u(0,0)},uWrapHalf:{value:Te}},transparent:!0,depthWrite:!1,depthTest:!0,side:2,blending:2,toneMapped:!1}),[]);(0,K.useLayoutEffect)(()=>()=>v.dispose(),[v]),(0,K.useLayoutEffect)(()=>{v.uniforms.uColor.value.set(e),v.uniforms.uOpacity.value=t,v.uniforms.uSlant.value=i},[v,e,t,i]);let y=(0,K.useMemo)(()=>{let e=N(r);return Array.from({length:s},()=>({x:(e()-.5)*Z,z:(e()-.5)*Z,width:2.2+e()*3.8,height:7+e()*6}))},[s,r]);return(0,K.useLayoutEffect)(()=>{f.current=[]},[y]),l(e=>{v.uniforms.uTime.value=o?0:e.clock.elapsedTime;let t=c.current;if(!t||s===0)return;let n=D.playerPos.x,r=D.playerPos.z;v.uniforms.uWrapCenter.value.set(n,r);let i=f.current.length!==y.length;y.forEach((e,a)=>{let o=Math.floor((n-e.x+Te)/Z),s=Math.floor((r-e.z+Te)/Z),c=f.current[a];if(!c||c.kx!==o||c.kz!==s){f.current[a]={kx:o,kz:s};let n=e.x+o*Z,r=e.z+s*Z,c=D.sampleHeight(n,r),l=Number.isFinite(c)?c:0;h.position.set(n,l+e.height*.5,r),h.rotation.set(0,0,0),h.scale.set(e.width,e.height,1),h.updateMatrix(),t.setMatrixAt(a,h.matrix),i=!0}}),i&&(t.instanceMatrix.needsUpdate=!0,t.computeBoundingSphere())}),s===0||t<=0?null:(0,q.jsx)(`instancedMesh`,{ref:c,args:[void 0,void 0,s],geometry:_,material:v,frustumCulled:!1,renderOrder:7})})})),Q,Ae,$,je,Me=t((()=>{Q=e(n(),1),E(),a(),te(),k(),W(),Ae=c(),$=(()=>{let e=new S(new Uint8Array([128,128,255,255]),1,1);return e.needsUpdate=!0,e})(),je=(0,Q.memo)(function({height:e,width:t,depth:n,center:r=[0,0],step:i=2,palette:a,tint:o,rockAt:s=.9,rockColor:c,receiveShadow:u=!0,season:d=`default`}){let m=U(),h=(0,Q.useMemo)(()=>{let l=new p(t,n,Math.max(2,Math.round(t/i)),Math.max(2,Math.round(n/i)));l.rotateX(-Math.PI/2),l.translate(r[0],0,r[1]);let u=l.attributes.position,d=new Float32Array(u.count*3),m=new Float32Array(u.count),h=new g(a.groundB),_=new g(a.groundA),v=new g(c??a.path),y=new g;for(let t=0;t<u.count;t++){let n=e(u.getX(t),u.getZ(t));u.setY(t,Number.isFinite(n)?n:0)}let b=i;for(let t=0;t<u.count;t++){let n=u.getX(t),r=u.getY(t),i=u.getZ(t),a=e(n+b,i)-e(n-b,i),c=e(n,i+b)-e(n,i-b),l=Math.hypot(a,c)/(2*b),f=x.clamp(r/14+.35,0,1);y.copy(h).lerp(_,f);let p=x.clamp((l-s)/.7,0,1);p>0&&y.lerp(v,p*.85);let g=0;if(o){let e=o(n,i,r);e&&(y.lerp(e,1),g=1)}m[t]=g;let S=(Math.sin(n*.7)*Math.cos(i*.63)+Math.sin(n*.21+i*.17))*.018,C=Math.sin(n*.065+i*.052)*.022,w=Math.cos(n*.09-i*.078)*.014;d[t*3]=x.clamp(y.r+S+C,0,1),d[t*3+1]=x.clamp(y.g+S+C*.45+w*.4,0,1),d[t*3+2]=x.clamp(y.b+S-C*.35+w,0,1)}return l.setAttribute(`color`,new f(d,3)),l.setAttribute(`aTrail`,new f(m,1)),l.computeVertexNormals(),l},[e,t,n,r[0],r[1],i,a,s,c,o]);(0,Q.useLayoutEffect)(()=>()=>h.dispose(),[h]);let _=(0,Q.useMemo)(()=>({uHasHollowTex:{value:0},uDirtMap:{value:$},uDirtNormal:{value:$},uMudMap:{value:$},uMudNormal:{value:$},uReliefMap:{value:$},uCloudMap:{value:ne()},uGroundAO:{value:H()},uGroundAOSpan:{value:480},uWalker:{value:new b(0,-100,0)},uAutumn:{value:+(d===`autumn`)},uTerrainTime:{value:0},uTerrainSunDir:{value:new b(...a.sunDir).normalize()},uTerrainGlint:{value:new g(a.accentWarm).lerp(new g(a.sun),.45)}}),[]);(0,Q.useLayoutEffect)(()=>{_.uAutumn.value=+(d===`autumn`),_.uTerrainSunDir.value.set(...a.sunDir).normalize(),_.uTerrainGlint.value.set(a.accentWarm).lerp(new g(a.sun),.45),m&&(_.uDirtMap.value=m.textures.dirt,_.uDirtNormal.value=m.textures.dirtN,_.uMudMap.value=m.textures.mud,_.uMudNormal.value=m.textures.mudN,_.uReliefMap.value=m.textures.height,_.uHasHollowTex.value=1)},[m,d,a.sunDir,a.accentWarm,a.sun,_]),l(e=>{_.uWalker.value.copy(D.playerPos),_.uTerrainTime.value=e.clock.elapsedTime});let v=(0,Q.useMemo)(()=>{let e=V({color:`#ffffff`,roughness:.94,rim:.08,gradient:.1,gradientColor:a.ambientGround,vertexColors:!0}),t=e.clone(),n=e.onBeforeCompile;return t.onBeforeCompile=(e,t)=>{n(e,t),Object.assign(e.uniforms,_),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
           attribute float aTrail;
           varying float vTrail;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
           vTrail = aTrail;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
           uniform float uHasHollowTex;
           uniform sampler2D uDirtMap;
           uniform sampler2D uDirtNormal;
           uniform sampler2D uMudMap;
           uniform sampler2D uMudNormal;
           uniform sampler2D uReliefMap;
           uniform sampler2D uCloudMap;
           uniform sampler2D uGroundAO;
           uniform float uGroundAOSpan;
           uniform vec3 uWalker;
           uniform float uAutumn;
           uniform float uTerrainTime;
           uniform vec3 uTerrainSunDir;
           uniform vec3 uTerrainGlint;
           varying float vTrail;

           vec3 hollowDetailNormal( vec3 n, vec3 b, vec3 viewPos, vec2 uv ) {
             vec3 dx = dFdx( viewPos );
             vec3 dy = dFdy( viewPos );
             vec2 u = dFdx( uv );
             vec2 v = dFdy( uv );
             vec3 c = cross( dy, n );
             vec3 d = cross( n, dx );
             vec3 t = c * u.x + d * v.x;
             vec3 q = c * u.y + d * v.y;
             float f = inversesqrt( max( max( dot( t, t ), dot( q, q ) ), 1e-9 ) );
             return normalize( n * b.z + ( t * b.x + q * b.y ) * f );
           }`).replace(`#include <color_fragment>`,`#include <color_fragment>
           {
             float macro = texture2D( uCloudMap, vSbWorld.xz * 0.045 ).r;
             float patches = texture2D( uCloudMap, vSbWorld.xz * 0.19 ).r;
             float biomeDrift = texture2D( uCloudMap, vSbWorld.xz * 0.017 + vec2( 0.42, 0.19 ) ).r;
             float trail = clamp( vTrail + ( patches - 0.5 ) * 0.55 * smoothstep( 0.02, 0.85, vTrail * ( 1.0 - vTrail ) * 4.0 ), 0.0, 1.0 );

             if ( uHasHollowTex > 0.5 ) {
               vec3 dirtCol = texture2D( uDirtMap, vSbWorld.xz * 0.28 ).rgb;
               vec3 mudCol = texture2D( uMudMap, vSbWorld.xz * 0.33 ).rgb * 1.32;
               vec3 detail = mix( dirtCol, mudCol, trail );
               float detailLuma = dot( detail, vec3( 0.3, 0.55, 0.15 ) );
               // Imprint high-frequency soil, root and pebble relief without shifting the chapter's authored palette hue.
               diffuseColor.rgb *= clamp( 0.68 + detailLuma * 0.92, 0.52, 1.42 );
               diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * ( detail / max( detailLuma, 0.08 ) ), 0.24 );
             }

             // Subtle macro warm/cool tonal richness across hillsides and wooded glades.
             vec3 tonalShift = mix( vec3( 0.93, 0.97, 1.04 ), vec3( 1.06, 1.01, 0.93 ), smoothstep( 0.24, 0.78, biomeDrift ) );
             diffuseColor.rgb *= ( 0.85 + macro * 0.32 ) * tonalShift;

             if ( uAutumn > 0.01 ) {
               float offTrail = 1.0 - smoothstep( 0.35, 0.88, trail );
               float leafDrift = texture2D( uCloudMap, vSbWorld.xz * 0.14 + vec2( 0.31, 0.17 ) ).r;
               float leafFlecks = texture2D( uCloudMap, vSbWorld.xz * 0.95 ).r;
               float leafFine = texture2D( uCloudMap, vSbWorld.xz * 1.85 + vec2( 0.13, 0.61 ) ).r;
               float carpet = smoothstep( 0.42, 0.76, leafDrift * 0.65 + leafFlecks * 0.52 ) * offTrail * uAutumn;
               vec3 russet = vec3( 0.74, 0.31, 0.13 );
               vec3 gold = vec3( 0.9, 0.62, 0.18 );
               vec3 crimson = vec3( 0.66, 0.17, 0.14 );
               vec3 copper = vec3( 0.82, 0.44, 0.16 );
               vec3 leafHue = mix( russet, gold, smoothstep( 0.32, 0.72, leafFlecks ) );
               leafHue = mix( leafHue, crimson, smoothstep( 0.64, 0.88, leafDrift ) );
               leafHue = mix( leafHue, copper, smoothstep( 0.58, 0.85, leafFine ) * 0.45 );
               diffuseColor.rgb = mix( diffuseColor.rgb, leafHue * ( 0.74 + 0.46 * macro ), carpet * 0.66 );
             }
           }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
           if ( uHasHollowTex > 0.5 ) {
             float patchesN = texture2D( uCloudMap, vSbWorld.xz * 0.19 ).r;
             float trailN = clamp( vTrail + ( patchesN - 0.5 ) * 0.4, 0.0, 1.0 );
             vec2 uvGround = vSbWorld.xz * 0.3;
             vec3 bDirt = texture2D( uDirtNormal, vSbWorld.xz * 0.28 ).xyz * 2.0 - 1.0;
             vec3 bMud = texture2D( uMudNormal, vSbWorld.xz * 0.33 ).xyz * 2.0 - 1.0;
             vec3 bump = mix( bDirt, bMud, trailN );
             float relief = texture2D( uReliefMap, vSbWorld.xz * 0.33 ).r;
             float dampPatch = ( 1.0 - smoothstep( 0.48, 0.56, relief + ( patchesN - 0.5 ) * 0.25 ) ) * trailN;
             bump.xy *= mix( 0.82, 0.15, dampPatch );
             normal = hollowDetailNormal( normal, bump, -vViewPosition, uvGround );
           }`).replace(`#include <opaque_fragment>`,`{
             vec2 aoUv = vSbWorld.xz / uGroundAOSpan + 0.5;
             float gAoVal = 1.0;
             if ( aoUv.x > 0.0 && aoUv.x < 1.0 && aoUv.y > 0.0 && aoUv.y < 1.0 ) {
               gAoVal = texture2D( uGroundAO, aoUv ).r;
               outgoingLight *= mix( 0.42, 1.0, gAoVal );
             }
             vec2 walkerOff = vSbWorld.xz - uWalker.xz;
             float footShade = 1.0 - 0.42 * exp( -dot( walkerOff, walkerOff ) * 5.8 ) * smoothstep( 1.2, 0.0, abs( vSbWorld.y - uWalker.y ) );
             outgoingLight *= footShade;

             // Subtle dew/frost/sun-glint specular sheen + jittered radial pinpoint glints (no grid squares).
             vec3 tN = normalize( transformNormalByInverseViewMatrix( normal, viewMatrix ) );
             vec3 tV = normalize( cameraPosition - vSbWorld );
             vec3 tL = normalize( uTerrainSunDir );
             vec3 tH = normalize( tL + tV );
             float tDist = length( cameraPosition - vSbWorld );
             float tSheenFade = 1.0 - smoothstep( 12.0, 52.0, tDist );
             float tPinFade = 1.0 - smoothstep( 5.0, 26.0, tDist );
             float tSpec = pow( max( dot( tN, tH ), 0.0 ), 28.0 );
             float tFres = pow( 1.0 - max( dot( tN, tV ), 0.0 ), 3.4 ) * max( tN.y, 0.0 );
             vec2 gPos = vSbWorld.xz * 14.5;
             vec2 gCell = floor( gPos );
             vec2 gFrac = fract( gPos ) - 0.5;
             vec2 gHash = fract( sin( vec2(
               dot( gCell, vec2( 127.1, 311.7 ) ),
               dot( gCell, vec2( 269.5, 183.3 ) )
             ) ) * 43758.5453 );
             float gPick = fract( sin( dot( gCell, vec2( 419.2, 371.9 ) ) ) * 43758.5453 );
             vec2 gJitter = ( gHash - 0.5 ) * 0.68;
             float gSpot = smoothstep( 0.13, 0.0, length( gFrac - gJitter ) );
             float gFlash = pow( 0.5 + 0.5 * sin( gPick * 52.0 + uTerrainTime * 0.9 ), 12.0 );
             float dewPinpoint = step( 0.86, gPick ) * gSpot * gFlash;
             float sheenScale = mix( 0.13, 0.22, uAutumn );
             float litMask = ( 0.35 + 0.65 * max( dot( tN, tL ), 0.0 ) ) * mix( 0.45, 1.0, gAoVal ) * footShade;
             outgoingLight += uTerrainGlint * ( ( tSpec * sheenScale + tFres * 0.05 ) * tSheenFade + dewPinpoint * 0.58 * tPinFade ) * litMask;
           }
           #include <opaque_fragment>`)},t.customProgramCacheKey=()=>`hollow-terrain-surface-v2`,t},[a.ambientGround,_]);return(0,Q.useLayoutEffect)(()=>()=>v.dispose(),[v]),(0,Ae.jsx)(`mesh`,{geometry:h,material:v,receiveShadow:u})})}));export{le as a,xe as c,ce as d,be as i,ke as l,Me as n,we as o,Oe as r,ye as s,je as t,ie as u};