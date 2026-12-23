import{i as e,n as t}from"./rolldown-runtime-BgaNhQyE.js";import{T as n,b as r,g as i,x as a,y as o}from"./r3f-CBllMns1.js";import{$a as s,$i as c,A as l,Aa as u,Ar as d,B as f,Cr as p,Er as m,Hi as h,L as g,La as _,Ln as v,Lt as y,Pr as b,Qi as x,U as S,Ur as C,V as ee,Vn as te,Wa as ne,Xi as w,_a as re,ar as T,ba as ie,bt as ae,co as oe,ct as se,da as ce,eo as E,er as D,ir as le,j as ue,jt as de,pr as fe,qt as pe,va as me,z as O,zt as he}from"./three-C3jTEUwq.js";import{r as ge,t as _e}from"./three-syohDgz1.js";import{B as ve,C as ye,E as be,O as xe,R as Se,U as Ce,Y as we,a as Te,b as Ee,i as De,k as Oe,n as ke,r as Ae,t as je,z as Me}from"./systems-tu9lYYSD.js";import{a as k,n as Ne,r as Pe,t as Fe}from"./systems-D0Zp3y1-.js";import{n as A,t as Ie}from"./systems-BPub2HVr.js";import{A as Le,C as j,D as Re,I as ze,L as Be,M as Ve,N as He,O as Ue,S as We,T as Ge,_ as M,c as Ke,g as qe,k as N,o as Je,s as Ye,v as Xe,w as P,x as F,y as Ze}from"./systems-DsE4TrPw.js";import{$ as Qe,A as $e,D as et,G as tt,I as nt,J as rt,K as it,L as at,N as ot,O as st,P as ct,Q as lt,T as ut,U as dt,V as ft,W as pt,X as mt,Y as ht,at as gt,b as _t,c as vt,dt as yt,f as bt,i as xt,it as St,j as Ct,lt as wt,mt as Tt,n as Et,nt as Dt,o as Ot,pt as kt,q as At,r as jt,rt as Mt,s as Nt,t as Pt,tt as Ft,u as It,ut as Lt,x as Rt}from"./systems-Dt51H034.js";import{a as zt,i as Bt,l as Vt,n as Ht,o as Ut,r as Wt,s as Gt,t as Kt}from"./systems-DRXK-H2c.js";import{i as qt,n as Jt,r as Yt,t as Xt}from"./three-BIeUvw06.js";function Zt(e,t,n,r,i,a){let o=[];for(let s=0;s<=12;s++){let c=n+r*s/12;o.push({pos:[e[0]+Math.sin(c)*t,e[1]+i,e[2]+Math.cos(c)*t],look:e,duration:s===0?0:a/12,ease:`linear`})}return o}var Qt,$t,en,tn=t((()=>{ge(),Ie(),Pe(),Ue(),Qt=new E,$t=class{active=null;blend=0;pos=new E;look=new E;fov=null;held=null;releaseLinear=0;hold(e){this.held=e}isActive(){return this.active!==null||this.held!==null||this.blend>.001}play(e,t={}){if(e.length===0)return Promise.resolve(`completed`);this.active?.resolve(`cancelled`);let n=e.reduce((e,t)=>e+Math.max(0,t.duration),0);return new Promise(r=>{this.active={frames:e,elapsed:0,total:n,opts:t,resolve:r,skipped:!1},A.getState().setCinematic(!0),A.getState().setCinematicSkippable(!1),k.holdControl(`cinematic`,!0),t.skipAfter===0&&!t.unskippable&&A.getState().setCinematicSkippable(!0)}).then(e=>(e===`completed`&&t.onEnd?.(),e))}skip(){let e=this.active;!e||e.opts.unskippable||(e.skipped=!0,e.elapsed=e.total)}cancel(){let e=this.active;this.active=null,this.held=null,this.blend=0,this.releaseLinear=0,this.fov=null,k.holdControl(`cinematic`,!1),A.getState().setCinematic(!1),A.getState().setCinematicSkippable(!1),e?.resolve(`cancelled`)}update(e){let t=this.active;if(!t&&this.held){let{pos:t,look:n,fov:r=55,duration:i}=this.held,a=1-Math.exp(-3/Math.max(.1,i)*e);this.blend<.001&&(this.pos.set(...t),this.look.set(...n),this.fov=r),this.pos.lerp(Qt.set(...t),a),this.look.lerp(Qt.set(...n),a),this.fov=(this.fov??r)+(r-(this.fov??r))*a,this.blend+=(1-this.blend)*a,this.releaseLinear=this.blend;return}if(!t){(this.blend>0||this.releaseLinear>0)&&(this.releaseLinear=Math.max(0,this.releaseLinear-e/.9),this.blend=He(this.releaseLinear),this.blend<=1e-4&&(this.blend=0,this.releaseLinear=0,this.fov=null));return}if(t.elapsed+=e,!t.opts.unskippable&&t.opts.skipAfter!==0){let e=t.opts.skipAfter??1.2;t.elapsed>=e&&!A.getState().cinematicSkippable&&A.getState().setCinematicSkippable(!0)}let n=j(t.elapsed/.55),r=j((t.total-t.elapsed)/(t.opts.returnTime??.9));this.blend=Math.min(He(n),t.skipped?Math.min(He(r),this.blend):He(r));let i=Math.min(t.elapsed,t.total),a=0;for(;a<t.frames.length-1&&i>t.frames[a+1].duration;)i-=t.frames[a+1].duration,a++;let o=t.frames[a],s=t.frames[Math.min(a+1,t.frames.length-1)],c=Math.max(1e-4,s.duration),l=o===s?1:j(i/c),u=s.ease??`smoother`,d=u===`linear`?l:u===`smooth`?He(l):Ve(l);if(this.pos.set(o.pos[0]+(s.pos[0]-o.pos[0])*d,o.pos[1]+(s.pos[1]-o.pos[1])*d,o.pos[2]+(s.pos[2]-o.pos[2])*d),this.look.set(o.look[0]+(s.look[0]-o.look[0])*d,o.look[1]+(s.look[1]-o.look[1])*d,o.look[2]+(s.look[2]-o.look[2])*d),o.fov!=null||s.fov!=null){let e=o.fov??s.fov??55,t=s.fov??o.fov??55;this.fov=e+(t-e)*d}else this.fov=null;t.elapsed>=t.total&&(this.active=null,this.releaseLinear=this.blend,k.holdControl(`cinematic`,!1),A.getState().setCinematic(!1),A.getState().setCinematicSkippable(!1),t.resolve(`completed`))}},en=new $t}));function nn(e,t,n){let r=821,i=()=>(r=1664525*r+1013904223>>>0)/4294967296,a=new ue;a.setAttribute(`position`,new y(Float32Array.from({length:46e3*3},i),3));let o=new b(a,new c({depthTest:!1,depthWrite:!1,transparent:!0,uniforms:{...t,depth:{value:e},resolution:{value:n}},vertexShader:`
      uniform vec2 resolution;
      uniform vec3 lamps[${rn}];
      uniform float power[${rn}];
      uniform float time,dusk,storm,white,snowBoost;
      uniform vec3 wind,blown;
      varying vec4 snow;
      varying vec3 streak;
      varying float softness;
      void main(){
        vec3 box=vec3(24.,14.,24.);
        float seed=position.x*358.5+position.y*251.;
        float weight=fract(seed);
        vec3 world=position*box;
        world.x+=.175*time+.37*sin(time*.79+seed)+.12*sin(time*1.72+position.z*70.);
        world.z+=.23*cos(seed*.37+time*.83)+.065*time;
        world.y-=time*(.34+weight*.52)+.1*cos(seed+time);
        float carried=.7+.6*weight;
        world+=blown*carried;
        // Gusts curl as they go.
        world.x+=storm*.3*sin(time*2.1+world.z*.9+seed*.02);
        world.y+=storm*.22*sin(time*1.7+world.x*.8+seed*.03);
        vec3 delta=mod(world-cameraPosition+box*.5,box)-box*.5;
        vec3 p=delta+cameraPosition;
        float radius=length(delta);
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float magnification=resolution.y*projectionMatrix[1][1]*.5;
        float diameter=(.01+.019*weight*weight)*(1.+.52*snowBoost);
        softness=1.-smoothstep(.3,1.95,radius);
        float projected=diameter*magnification/max(.24,-eye.z);
        gl_PointSize=clamp(projected*(1.+softness*.85),1.55,resolution.y*mix(.038+.012*snowBoost,.022,storm));
        // What the eye would smear together in a fortieth of a second.
        vec3 going=vec3(.175,-.34-weight*.52,.065)+wind*carried;
        vec4 tail=projectionMatrix*viewMatrix*vec4(p-going*mix(.008,.026,storm),1.);
        vec2 smear=(gl_Position.xy/gl_Position.w-tail.xy/max(.05,tail.w))*resolution*.5;
        float thick=gl_PointSize;
        float span=clamp(length(smear),0.,resolution.y*.075);
        gl_PointSize=thick+span;
        streak=vec3(normalize(smear+vec2(.0001,0.)),thick/gl_PointSize);
        float a=(1.-smoothstep(4.+3.*snowBoost,11.8+4.*snowBoost,radius))*(1.-smoothstep(5.,6.95,abs(delta.y)));
        a*=(.91+.22*snowBoost)*smoothstep(.12,.64,radius)*clamp(projected*.72,.28,1.);
        a*=1.-white;
        a*=mix(.68+.28*storm+.2*snowBoost,1.,streak.z);
        vec3 color=vec3(.92,.96,1.)*mix(vec3(1.),vec3(.7,.8,.99),dusk);
        float lampWarm=0.;
        for(int i=0;i<${rn};i++){
          float glow=1.-smoothstep(.25,2.4+snowBoost*.9,distance(p,lamps[i]));
          color+=power[i]*glow*vec3(.68,.22,-.12);
          lampWarm+=power[i]*glow;
        }
        // Crystalline tumbling glint as individual flakes catch lantern & hearth light.
        float tumble=pow(max(0.,sin(time*(3.6+weight*5.4)+seed*11.7)),14.);
        float crystalGlint=tumble*(.24+.52*snowBoost+lampWarm*.65);
        color+=mix(vec3(.88,.96,1.),vec3(1.,.86,.56),clamp(lampWarm,0.,1.))*crystalGlint;
        snow=vec4(color,min(1.,a*(1.+crystalGlint*.35)));
      }`,fragmentShader:`
      varying vec4 snow;
      varying float softness;
      varying vec3 streak;
      uniform sampler2D depth;
      uniform vec2 resolution;
      void main(){
        if(gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/resolution).r) discard;
        vec2 q=(gl_PointCoord-.5)*vec2(2.,-2.);
        float along=dot(q,streak.xy), across=dot(q,vec2(-streak.y,streak.x));
        vec2 d=vec2(max(abs(along)-(1.-streak.z),0.),across)/streak.z;
        // Thin out behind, like a real flake caught mid-flight.
        d.y*=1.+(1.-streak.z)*.9*(.5-.5*along);
        float a=1.-smoothstep(0.,.95,dot(d,d));
        a*=mix(1.,smoothstep(-1.,.7,along),1.-streak.z);
        gl_FragColor=vec4(snow.rgb,snow.a*a*(1.-.68*softness));
      }`}));return o.frustumCulled=!1,o}var rn,an=t((()=>{ge(),rn=7}));function on(e,t,n,r=[1,1,1],i={}){return new c({defines:{[e]:1},vertexShader:ln,fragmentShader:dn,side:2,uniforms:{...cn,albedo:{value:t},bumps:{value:n},tint:{value:new E(...r)},...i}})}function sn(e,t){let n=new oe(1,1,{depthTexture:new ae(1,1),samples:4}),r=new x,i=new m(-1,1,1,-1,0,1),a=new c({uniforms:{...cn,frame:{value:n.texture},depth:{value:n.depthTexture},viewWorld:{value:t.matrixWorld},projectionInv:{value:t.projectionMatrixInverse}},vertexShader:`
      varying vec2 uvScreen;
      varying vec3 viewRay;
      uniform mat4 projectionInv,viewWorld;
      void main(){
        uvScreen=uv;
        viewRay=mat3(viewWorld)*(projectionInv*vec4(position.xy,1.,1.)).xyz;
        gl_Position=vec4(position.xy,0.,1.);
      }`,fragmentShader:`
      varying vec2 uvScreen;
      varying vec3 viewRay;
      uniform mat4 viewWorld,projectionInv;
      uniform sampler2D frame,depth,cloud;
      uniform vec3 lamps[7];
      uniform float power[7];
      uniform float time,focus,dusk,mist,aurora,swell,white,storm;
      #define cameraPosition viewWorld[3].xyz
${un}
float visibility(vec3 ray,float d){
  // Integrate drifting, ground-hugging fog banks at three depths.
  float haze=0.;
  for(int i=0;i<3;i++){
    vec3 p=cameraPosition+ray*d*(float(i)+.5)/3.;
    float billow=noiseAt(vec2(p.x*.077+p.z*.024,p.y*.184+p.z*.061+p.x*.016)+vec2(-time*.009,time*.002));
    haze+=smoothstep(.32,.86,billow)*exp(-abs(p.y-.32)*.69);
  }
  float depth=max(0.,d-1.8);
  vec3 q=cameraPosition+ray*min(d*.76,11.);
  float strand=noiseAt(q.xz*.063+vec2(time*.006,q.y*.46));
  haze+=1.6*smoothstep(.43,.74,strand)*exp(-abs(q.y-.45)*1.38);
  float optical=mist*depth*(.023+.00295*depth+.035*haze);
  return exp(-optical)*(1.-smoothstep(19.,${29 .toFixed(1)},d));
}

// Curtains of northern light over the cabin, at dusk only.
vec3 northernLights(vec3 ray){
  if(aurora*dusk<=0. || ray.z<.02 || ray.y<.02)return vec3(0.);
  vec2 q=ray.xz/(ray.y+.3);
  vec3 sum=vec3(0.);
  for(int i=0;i<2;i++){
    float k=float(i);
    float fold=noiseAt(vec2(q.x*.052+time*.0035+k*.37,.21+k*.3+time*.0012))-.5;
    float g=(1.75-.72*k)+2.3*fold-q.y;
    float silk=.45+1.1*noiseAt(vec2(q.x*.43+fold*.8+time*.006,k*.5+.1));
    float curtain=smoothstep(0.,.1,g)*exp(-g*1.75)*silk*silk;
    sum+=curtain*mix(vec3(.1,.78,.56),vec3(.62,.3,.86),smoothstep(.05,1.15,g))*(1.-.35*k);
  }
  return sum*aurora*dusk*smoothstep(.02,.2,ray.y)*smoothstep(.02,.3,ray.z);
}
float viewZ(vec2 p){
  float d=texture2D(depth,p).r;
  return .035*38./(38.-d*(38.-.035));
}
void main(){
  vec3 ray=normalize(viewRay);
  float zEye=viewZ(uvScreen);
  float dist=length(viewRay)*zEye;
  float trans=visibility(ray,dist);
  vec3 color=texture2D(frame,uvScreen).rgb;
  // Depth-dependent soft backdrop for the close shot. Reject foreground
  // samples so the girl and the bird stay in focus at their silhouettes.
  if(focus>0. && zEye>focus+.22){
    float radius=.011*smoothstep(.22,2.4,zEye-focus);
    vec2 dir=vec2(.92,.4);
    float weight=1.;
    for(int i=0;i<18;i++){
      vec2 offset=dir*sqrt((float(i)+.5)/18.)*radius;
      vec2 uv=uvScreen+offset*vec2(projectionInv[1][1]/projectionInv[0][0],1.);
      float w=smoothstep(focus+.06,focus+.22,viewZ(uv));
      color+=texture2D(frame,uv).rgb*w;
      weight+=w;
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }
    color/=weight;
  }
  // Short-range contact shading in crevices and under foliage.
  if(dist<16.){
    float shade=0.;
    vec2 stepDir=vec2(.032,.017);
    for(int i=0;i<10;i++){
      vec2 offset=stepDir*(float(i)+1.)*.6/zEye;
      float dz=zEye-viewZ(uvScreen+offset);
      shade+=smoothstep(.013,.079,dz)*(1.-smoothstep(.12,.54,dz));
      stepDir=mat2(-.737,.676,-.676,-.737)*stepDir;
    }
    color*=1.-.063*max(0.,shade-1.45)*(1.-smoothstep(10.,16.,dist));
  }
  color=mix(sky(ray)+northernLights(ray),color,trans);
  // Forward scatter around the flames, clipped by the first visible surface.
  for(int i=0;i<7;i++){
    vec3 l=lamps[i]-cameraPosition;
    float z=dot(l,ray);
    if(z>0. && z<dist+1. && z<${29 .toFixed(1)}){
      float h=length(l-z*ray);
      float veil=(1.-smoothstep(5.,${29 .toFixed(1)},z))*(1.-smoothstep(.08,1.,z-dist));
      // The windows glow softly; only a lantern has a bright flame at its heart.
      float flame=i<5?1.:0.;
      color+=power[i]*amber*veil*mix(.16,1.,flame)*(.44*exp(-h*4.1)+.105*exp(-h*1.32)+.63*flame*exp(-h*14.));
    }
  }
  // The last steps to the door: warm light floods the picture.
  // Screened, so it blooms without burning out to flat yellow.
  vec3 bloom=vec3(1.,.62,.3)*(.2*dot(color,vec3(.3,.6,.1))+.5*exp(-3.4*length((uvScreen-vec2(.5,.52))*vec2(1.35,1.))));
  color+=swell*bloom*max(vec3(0.),1.-color);
  // A gust that swallows everything: sheets of snow torn across the lens.
  if(white>0.){
    vec2 torn=uvScreen*vec2(.5,1.1)+vec2(time*1.15,time*.34);
    float sheet=.6*noiseAt(torn)+.4*noiseAt(torn*2.3+vec2(time*.8,0.));
    float w=smoothstep(sheet*.62,sheet*.62+.42,white*1.06);
    color=mix(color,vec3(.79,.86,.95)*(.8+.4*sheet),w);
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color = (color-vec3(.23)) * vec3(1.07,1.08,1.08) + vec3(.224,.234,.24);
  gl_FragColor=vec4(color+(grain-.5)*.018,1.);
}`});r.add(new le(new d(2,2),a));let o=new s,l=new x;return l.add(nn(n.depthTexture,cn,o)),Object.assign(a=>{e.getDrawingBufferSize(o),n.setSize(o.x,o.y),e.setRenderTarget(n),e.render(a,t),e.setRenderTarget(null),e.render(r,i),e.autoClear=!1,e.render(l,t),e.autoClear=!0},{overlay:l,depth:n.depthTexture,size:o})}var cn,ln,un,dn,fn=t((()=>{ge(),an(),cn={focus:{value:0},follow:{value:0},walker:{value:new E},footprints:{value:[new E,new E]},time:{value:0},cloud:{value:null},shadow:{value:null},lamps:{value:Array.from({length:7},()=>new E(0,-90,0))},power:{value:Array(7).fill(1)},dusk:{value:0},aurora:{value:0},swell:{value:0},mist:{value:1},storm:{value:0},wind:{value:new E},blown:{value:new E},white:{value:0},snowBoost:{value:0}},ln=`
varying vec3 P, N;
varying vec2 UV;
varying float shade;
uniform float time,storm;
#ifdef SNOWPACK
  uniform sampler2D lie,trod;
  uniform vec4 area;
  // Never quite reaches the ground under the edges, where it must not show.
  float snowTop(vec2 p,float edge){
    vec2 uv=(p-area.xy)*area.zw;
    vec2 land=texture2D(lie,uv).rg, foot=texture2D(trod,uv).rg;
    float deep=land.g*(1.-edge);
    return land.r+deep*(1.-.86*foot.r)+.034*(1.-edge)*smoothstep(.05,.12,land.g)*foot.g*(1.-foot.r)-.05*edge;
  }
#endif
#ifdef BARK
  float rise(vec2 p){
    return sin(p.x*.32+p.y*.11)+sin(p.x*.143-p.y*.27)+.32*sin(.89*p.x+p.y*.28)+.21*sin(.7*p.y+.6*p.x);
  }
  float floorY(vec2 p){
    float z=p.y, x=p.x;
    float path=1.57*sin(.256*z)+.38*sin(.49*z)-.13*z;
    float bank=smoothstep(1.06,8.5,abs(x-path));
    return .21*sin(z*.36)+.21*sin(z*.16)+.036*cos(1.42*x+z*.93)
      +bank*(1.68+.98*rise(p)) + (.018+.068*bank)*rise(p*3.);
  }
#endif
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position,1.);
  #if defined(BARK) && defined(USE_INSTANCING)
    if(position.y<.7){
      float r=length(position.xz);
      float follow=smoothstep(.29,.86,r)*(1.-smoothstep(.15,.7,position.y));
      w.y+=follow*(floorY(w.xz)-m[3].y-.09);
    }
  #endif
  N = normalize(mat3(m)*normal);
  UV = uv;
  #ifdef SNOWPACK
    vec2 away=abs(position.xz)/7.68;
    float edge=smoothstep(.8,.99,max(away.x,away.y));
    w.y=snowTop(w.xz,edge);
    UV=vec2(edge,0.);
  #endif
  shade = 1.;
  #ifdef GRASS
    shade = uv.y;
  #endif
  #if defined(GRASS) || defined(FIR) || defined(FERN)
    float breeze = sin(time*1.35+w.x*.77+w.z*.53) + .4*sin(time*2.8+w.z*1.8);
    w.x += (.019+.05*storm) * breeze * shade + .05*storm*shade*sin(time*5.3+w.z*2.1+w.y*3.);
  #endif
  P=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`,un=`const vec3 lightDir=vec3(-.303,.255,-.918);
const vec3 amber=vec3(1.,.514,.18);
float noiseAt(vec2 p){ return texture2D(cloud,p).r; }
vec3 sky(vec3 ray){
  float a=max(dot(ray,lightDir),0.);
  float upper=smoothstep(0.,.85,ray.y);
  float cloudiness=noiseAt(ray.xz/(max(.0,ray.y)+.24)*.15+time*.001);
  vec3 skyCol=mix(vec3(.534,.646,.663),vec3(.19,.284,.34),upper);
  skyCol+=vec3(.29,.25,.19)*pow(a,9.)+vec3(.222,.203,.17)*pow(a,135.);
  skyCol+=(cloudiness-.5)*.22;
  return skyCol*mix(vec3(1.),vec3(.25,.33,.56),dusk);
}
`,dn=`
varying vec3 P, N;
varying vec2 UV;
varying float shade;
uniform sampler2D powder,powderN,albedo, bumps, silt, siltN, relief, cloud, shadow;
uniform float follow;
uniform vec3 lamps[7], tint,walker,footprints[2];
uniform float power[7];
uniform float time,dusk,storm;
#ifdef SNOWPACK
  uniform sampler2D lie,trod;
  uniform vec4 area;
  float snowTop(vec2 p){
    vec2 uv=(p-area.xy)*area.zw;
    vec2 land=texture2D(lie,uv).rg, foot=texture2D(trod,uv).rg;
    return land.r+land.g*(1.-.86*foot.r)+.034*smoothstep(.05,.12,land.g)*foot.g*(1.-foot.r);
  }
#endif
${un}
vec3 detailNormal(vec3 n, vec3 b, vec2 uv){
  vec3 dx=dFdx(P),dy=dFdy(P);
  vec2 u=dFdx(uv),v=dFdy(uv);
  vec3 c=cross(dy,n),d=cross(n,dx);
  vec3 t=c*u.x+d*v.x, q=c*u.y+d*v.y;
  float f=inversesqrt(max(max(dot(t,t),dot(q,q)),.0000000001));
  return normalize(n*b.z + (t*b.x+q*b.y)*f);
}
void main(){
  vec3 delta=P-cameraPosition;
  float dist=length(delta);
  vec3 ray=delta/dist;
  vec3 color=vec3(0.);


    #if defined(FIR) || defined(BARK)
      // Thin branches between the follow camera and her.
      if(follow>.5 && dist<2.9){
        vec3 axis=walker+vec3(0.,.87,0.)-cameraPosition;
        float t=dot(delta,axis)/dot(axis,axis);
        if(t>0. && t<.96 && length(delta-t*axis)<.13+.34*t)discard;
      }
    #endif
    vec3 n=normalize(N);
    if(!gl_FrontFacing)n=-n;
    vec3 geometric=n;
    vec4 base=texture2D(albedo,UV);
    #if defined(FIR) || defined(FERN)
      if(base.a<.355) discard;
    #endif
    float ao=1.,shine=.05,wet=0.;
    vec3 b=texture2D(bumps,UV).xyz*2.-1.;
    #ifdef GROUND
      vec2 s=P.xz*.32;
      float path=UV.x;
      float patches=noiseAt(P.xz*.22);
      float trail=1.-smoothstep(.63,1.6,path+(patches-.5)*1.26);
      vec2 forest=P.xz*.284;
      base=mix(texture2D(albedo,forest),texture2D(silt,s)*1.59,trail);
      b=mix(texture2D(bumps,forest),texture2D(siltN,s),trail).xyz*2.-1.;
      float basin=texture2D(relief,s).r+.33*(patches-.5)+.17*(noiseAt(P.xz*.07)-.5);
      wet=(1.-smoothstep(.51,.572,basin))*trail;
      b.xy*=mix(.86,.035,wet);
      n=detailNormal(n,b,s);
      n=normalize(mix(n,vec3(0,1,0),wet*.8));
      ao=texture2D(shadow,P.xz/160.+.5).r;
      base.rgb*=mix(.74,1.1,trail)*(.52+patches*.82);
      shine=.23+.21*trail;
    #elif defined(SNOWPACK)
      float e=.02+.004*dist;
      n=normalize(vec3(snowTop(P.xz-vec2(e,0.))-snowTop(P.xz+vec2(e,0.)),2.*e,snowTop(P.xz-vec2(0.,e))-snowTop(P.xz+vec2(0.,e))));
      geometric=n;
      float hollow=texture2D(trod,(P.xz-area.xy)*area.zw).r*(1.-UV.x);
      ao=texture2D(shadow,P.xz/160.+.5).r;
      ao=mix(ao,sqrt(ao),.84)*(1.-.42*hollow);
    #elif defined(GRASS)
      base.rgb=mix(vec3(.076,.085,.055),tint,.13+.87*shade);
      ao=.3+.7*shade;
      shine=.13;
    #elif defined(FIR)
      base.rgb*=tint;
      ao=.72;
    #elif defined(METAL) || defined(GLOW)
      base.rgb=tint*(.73+noiseAt(UV*7.)*.48);
      shine=.76;
    #elif defined(PAINT)
      base.rgb=tint*(.82+noiseAt(P.xy*.9+P.z*.37)*.36);
      shine=.07;
    #elif defined(DRIFT)
      base.rgb=vec3(.83,.897,.96);
      shine=.1;
    #else
      n=detailNormal(n,b,UV);
      base.rgb*=tint;
      #ifdef BARK
        float moss=noiseAt(P.xz*.38+P.y*.19);
        base.rgb*=mix(vec3(.50,.64,.47),vec3(1),smoothstep(.49,.76,moss+P.y*.12));
      #endif
      #ifdef ROCK
        shine=.34;
        ao=.65+.35*n.y;
      #endif
    #endif
    // Let powder collect on exposed ledges and leave a slushy, uneven
    // channel down the middle of the trail. Shadows still show through.
    float cover=0.;
    #ifndef GLOW
      vec2 field=P.xz+P.y*vec2(.27,.79);
      float drift=noiseAt(field*.123);
      float crust=noiseAt(field*.81);
      float frost=drift*.61+crust*.39-.5;
      #ifdef GROUND
        // Everything lies under fresh snow; she wades through the real thing.
        cover=.96;
        vec2 ice=P.xz*.405;
        vec3 ripple=texture2D(powderN,ice).rgb*2.-1.;
        vec3 softNormal=detailNormal(geometric,ripple,ice);
        n=normalize(mix(n,softNormal,cover));
        vec3 snow=texture2D(powder,ice).rgb*vec3(1.11,1.17,1.23);
        base.rgb=mix(base.rgb,snow*(.98+.55*frost),cover);
        ao=mix(ao,sqrt(ao),cover*.84);
        wet*=1.-cover;
      #elif defined(SNOWPACK)
        cover=.96;
        vec2 ice=P.xz*.405;
        vec3 ripple=texture2D(powderN,ice).rgb*2.-1.;
        n=normalize(mix(n,detailNormal(geometric,ripple,ice),.8));
        base.rgb=texture2D(powder,ice).rgb*vec3(1.11,1.17,1.23)*(.98+.55*frost);
        base.rgb*=mix(vec3(1.),vec3(.66,.79,1.),hollow);
      #elif defined(ROCK) || defined(WOOD) || defined(BARK) || defined(METAL) || defined(PAINT)
        float slope=geometric.y*.8+.2*n.y;
        cover=smoothstep(.38,.69,slope+frost*1.45);
        n=normalize(mix(n,geometric,cover*.65));
        #ifdef ROCK
          ao=mix(ao,.95,cover);
        #endif
      #elif defined(FIR) || defined(FERN)
        cover=smoothstep(.36,.82,abs(geometric.y)*.53+.27+frost*1.65)*.89;
        n=normalize(mix(n,vec3(0.,1.,0.),cover*.84));
      #elif defined(GRASS)
        cover=smoothstep(.59,.98,shade+frost*1.85)*.86;
      #endif
      #if !defined(GROUND) && !defined(SNOWPACK)
        base.rgb=mix(base.rgb,vec3(.83,.897,.96)*(.95+.44*frost),cover);
      #endif
      shine=mix(shine,.11,cover);
    #endif
    vec3 L=normalize(vec3(-.41,.62,-.72));
    float diffuse=max(0.,dot(n,L));
    float skyLight=.23+.24*(.5+.5*n.y);
    float luma=dot(base.rgb,vec3(.3,.53,.17));
    vec3 pigment=mix(vec3(luma),base.rgb,.68);
    color=pigment*(vec3(.66,.83,.97)*skyLight + vec3(.43,.465,.48)*diffuse);
    vec3 R=reflect(ray,n);
    float spec=pow(max(0.,dot(R,L)),9.);
    float fresnel=pow(max(0.,1.-abs(dot(n,ray))),3.);
    color+=vec3(.61,.76,.82)*shine*(spec*.53+fresnel*.34)*(.48+diffuse);
    #ifdef GROUND
      float streak=noiseAt(vec2(R.x*1.8+P.x*.13,R.y*.28+P.z*.023));
      color=mix(color,sky(R)*(.15+.84*smoothstep(.28,.7,streak)),wet*(.37+.63*fresnel));
    #endif
    #ifdef METAL
      color+=vec3(.43,.5,.51)*smoothstep(.67,.93,R.y)*.65;
    #endif
    color+=cover*vec3(.039,.056,.077);
    #if defined(GROUND) || defined(SNOWPACK)
      // A snowfield holds what light there is, most of all with more falling.
      ao=mix(ao,1.,.3+.2*storm);
      color*=1.16+.5*storm;
    #endif
    color*=ao;
    color*=mix(vec3(1.),vec3(.27,.36,.62),dusk);
    for(int i=0;i<7;i++){
      vec3 toLamp=lamps[i]-P;
      float r=length(toLamp);
      if(r<5.){
        float facing=max(0.,dot(n,toLamp/r));
        float energy=(1.-smoothstep(2.,5.,r))/(.26+r*r)*(1.-.47*cover)*(.94+.03*sin(time*5.)+.02*sin(time*9.));
        float glint=pow(max(0.,dot(R,toLamp/r)),18.);
        color+=power[i]*sqrt(ao)*amber*(pigment*(.13+facing)*1.65+shine*glint*.86)*energy;
      }
    }
    #ifdef GLOW
      float lit=0.;
      for(int i=0;i<7;i++)if(distance(P,lamps[i])<.5)lit=max(lit,power[i]);
      color=mix(color*.5,vec3(1.45,1.02,.49)*(.96+.06*sin(time*7.))+vec3(.3,.21,.23)*pow(max(0.,dot(n,-ray)),6.),lit);
    #endif

    #ifdef GROUND
      vec2 offset=P.xz-walker.xz;
      color*=1.-.58*exp(-dot(offset,offset)*6.);
    #endif
    #ifdef SNOWPACK
      // Her shadow, and single crystals that catch the light as you pass.
      vec2 offset=P.xz-walker.xz;
      color*=1.-.4*exp(-dot(offset,offset)*7.);
      if(dist<7.){
        vec2 cell=floor(P.xz*210.);
        vec2 dice=fract(sin(vec2(dot(cell,vec2(12.99,78.23)),dot(cell,vec2(39.35,11.14))))*43758.5);
        float facet=pow(.5+.5*sin(dice.y*40.+dot(cameraPosition,vec3(9.,7.,8.))+time*.6),24.);
        color+=step(.982,dice.x)*facet*(1.-smoothstep(3.,7.,dist))*(.18+1.6*color);
      }
    #endif
  gl_FragColor=vec4(color,1.);
}
`}));function pn(){return new c({uniforms:{...cn,fill:dr},side:2,vertexShader:`
      attribute vec4 pigment;
      varying vec4 dye;
      varying vec3 P,N,local;
      varying vec2 st;
      void main(){
        local=position;
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        st=uv;
        dye=pigment;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:`
      varying vec4 dye;
      varying vec3 P,N,local;
      varying vec2 st;
      uniform sampler2D cloud;
      uniform vec3 lamps[7],walker;
      uniform float power[7];
      uniform float time,dusk,fill;
      void main(){
        vec3 v=normalize(cameraPosition-P);
        vec3 n=normalize(N);
        if(dot(n,v)<0.)n=-n;
        vec3 sun=normalize(vec3(-.41,.62,-.72));
        float up=n.y*.5+.5;
        float rim=pow(max(0.,1.-dot(v,n)),3.);
        float shine=.07;
        float grain=texture2D(cloud,vec2(local.x+local.z*.63,local.y)*2.8).r-.5;
        vec3 base=dye.rgb;
        float fuzz=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        base*=.955+.09*fuzz;
        float kind=dye.a;
        if(kind<.5){
          float weave=sin(local.y*1100.)*sin((local.x+local.z)*900.);
          base*=1.+grain*.56+.032*weave;
        }else if(kind<1.5){
          float fiber=sin(850.*st.y+12.*sin(st.x*5.));
          base*=.93+.14*fiber+grain*.51;
          shine=.16;
        }else if(kind<2.5){
          shine=.21;base*=1.+grain*.52;
        }else if(kind<3.5){
          shine=.66;
        }else if(kind>4.5){
          base*=.97+.35*grain+.28*(fuzz-.5);
          shine=.031;
        }else{
          float blush=length((vec2(abs(local.x),local.y)-vec2(.04,.06))*vec2(48.,62.));
          base=mix(base,vec3(.9,.42,.36),.3*exp(-blush*blush)*step(.045,-local.z));
        }
        float diffuse=max(0.,dot(n,sun));
        vec3 sky=vec3(.6,.70,.81)*(.48+.4*up)+vec3(.46,.43,.38)*diffuse;
        vec3 back=vec3(.09,.047,.034);
        vec3 color=base*(sky+back);
        vec3 refl=reflect(-v,n);
        color+=shine*vec3(.74,.82,.9)*pow(max(0.,dot(refl,sun)),13.);
        color+=vec3(.63,.78,.84)*rim*(.11+.25*up)*(.3+.7*diffuse);
        vec3 evening=mix(vec3(1.),vec3(.3,.38,.62),dusk);
        color*=evening;
        for(int i=0;i<7;i++){
          vec3 l=lamps[i]-P;
          float r=length(l);
          if(r<5.){
            l/=r;
            float k=(1.-smoothstep(2.,5.,r))/(.3+r*r);
            float lambert=max(0.,dot(l,n));
            float gloss=pow(max(dot(refl,l),0.),19.);
            color+=power[i]*vec3(1.,.55,.23)*k*(base*(.1+1.4*lambert)+shine*gloss+rim*.12);
          }
        }
        color+=fill*base*vec3(1.,.8,.64)*(.35+.65*max(0.,dot(n,v)));
        // Cool backlight catches the loose hair and brushed wool.
        float edge=pow(max(0.,1.-dot(v,n)),2.);
        color+=evening*vec3(.49,.63,.73)*edge*(kind<1.5?.27:.09)*up;
        if(kind>4.5)color+=vec3(.18,.16,.13)*rim;
        if(kind<1.5)color+=vec3(.026,.034,.048)*up*up;
        float h=P.y-walker.y;
        gl_FragColor=vec4(color*(.49+.51*smoothstep(.0,.29,h)),1.);
      }`})}function mn(e,t,n=0,r=0,i=0,a){let o=new pe;return o.name=t,o.position.set(n,r,i),o.userData.parts=[],o.userData.fit=a,e&&e.add(o),o}function hn(e,t,n,r,i=0,a=0,o=0,s=0,c=0,u=0){t.rotateX(s).rotateY(c).rotateZ(u).translate(i,a,o);let d=new Float32Array(t.attributes.position.count*4),f=new S(n).convertLinearToSRGB();for(let e=0;e<d.length;e+=4)d[e]=f.r,d[e+1]=f.g,d[e+2]=f.b,d[e+3]=r;t.setAttribute(`pigment`,new l(d,4)),e.userData.parts.push(t.index?t.toNonIndexed():t)}function I(e,t,n,r,i,a,o,s,c,l=0,u=0,d=0){let f=o>.05?28:14;hn(e,new ce(1,f,f*.72|0).scale(o,s,c),t,n,r,i,a,l,u,d)}function gn(e,t,n,r,i,a,o,s,c,l,u=0,d=0,f=0){hn(e,new Xt(o,s,c,2,l),t,n,r,i,a,u,d,f)}function _n(e,t,n,r,i,a=12,o=0){let s=new O(r.map(e=>kn(...e))),c=new _(s,a,i,6,!1);if(o){let e=c.attributes.position;for(let t=0;t<=a;t++){let n=s.getPointAt(t/a);for(let r=0;r<=6;r++){let i=t*7+r,s=kn().fromBufferAttribute(e,i).lerp(n,o*(t/a)**2);e.setXYZ(i,s.x,s.y,s.z)}}c.computeVertexNormals()}hn(e,c,t,n)}function vn(e,t,n,r,i=0,a=0){let o=i?64:32,s=[],c=[],l=[];for(let e=0;e<r.length;e++){let[t,n,u,d=0,f=1]=r[e];for(let p=0;p<o;p++){let m=p*2*On/o,h=1+i*f*(L(9*m+t*2)+.47*L(15*m+t*6)+.46*R(5*m-t*6));s.push(n*h*L(m),t+a*f*L(7*m+.55),d+u*h*R(m)),c.push(p/o,e/(r.length-1));let g=o*e+p,_=o*e+(p+1)%o;e&&l.push(g-o,_-o,_,_,g,g-o)}}let u=new ue;u.setAttribute(`position`,new y(s,3)),u.setAttribute(`uv`,new y(c,2)),u.setIndex(l),u.computeVertexNormals(),hn(e,u,t,n)}function yn(e){vn(e,Qn,Nn,[[0,.008,.018,-.06],[.008,.026,.044,-.048],[.024,.045,.07,-.034],[.045,.064,.088,-.02],[.07,.081,.1,-.011],[.095,.091,.105,-.006],[.12,.094,.108,-.003],[.151,.094,.108],[.192,.077,.083],[.215,.01,.014]]);let t=12541784;_n(e,Qn,Nn,[[0,.102,-.1075],[0,.085,-.1135],[0,.069,-.1185]],.0054,12),I(e,Qn,Nn,0,.0665,-.1185,.0085,.0066,.0078);for(let n of[-1,1])I(e,Qn,Nn,n*.0085,.0645,-.1125,.0056,.0046,.0056),I(e,t,Nn,n*.0078,.0447,-.1068,.0125,.0038,.0048,0,-n*.2,-n*.2),I(e,t,Nn,n*.005,.0375,-.1058,.0125,.0052,.0056,0,-n*.12,n*.1);_n(e,9190716,Nn,[[-.0215,.0432,-.1035],[-.009,.0412,-.1108],[0,.0418,-.1118],[.009,.0412,-.1108],[.0215,.0432,-.1035]],.0012,18);let n=[];for(let t of[-1,1]){I(e,Qn,Nn,t*.093,.076,.005,.012,.022,.014);let r=mn(e,`Eye `+t,t*.0415*ur.head[0],.092*ur.head[1],-.0985*ur.head[2],ur.head);r.rotation.y=-t*.36,r.rotation.z=t*.07,I(r,16774118,Nn,0,0,0,.021,.0096,.005),I(r,4860442,jn,0,4e-4,-.0042,.0098,.0094,.0022),I(r,985866,jn,0,4e-4,-.0058,.0052,.0052,.001),I(r,16777215,Mn,-.0028,.0034,-.0068,.0022,.0019,8e-4),_n(r,592139,An,[[-t*.0215,-.0016,-.0012],[-t*.01,.0078,-.0042],[t*.004,.0102,-.0046],[t*.0165,.0062,-.0026],[t*.0285,.0085,.0016]],.0021,20,.55);for(let e=0;e<5;e++){let n=.004+e*.0048,i=.0098-9e-4*e*e*.45;_n(r,592139,An,[[t*n,i,-.004+e*6e-4],[t*(n+.0022+e*6e-4),i+.003,-.0068+e*8e-4],[t*(n+.005+e*.0012),i+.0054,-.0072+e*.0012]],8e-4,6,.95)}_n(r,7160885,Nn,[[-t*.017,-.0052,-.002],[0,-.0097,-.0032],[t*.0185,-.0035,-.001]],7e-4,12,.6),_n(r,12157283,Nn,[[-t*.017,.0088,2e-4],[0,.0158,-.0022],[t*.02,.0118,.001]],9e-4,14,.8),n.push(r),_n(e,Jn,An,[[t*.0205,.1165,-.1085],[t*.036,.1195,-.1045],[t*.053,.1198,-.0955],[t*.071,.1135,-.081]],.0024,18,.85)}return n}function bn(e){let t=[];I(e,Xn,An,0,.122,.022,.107,.121,.107),I(e,Jn,An,0,.174,.003,.103,.066,.112);let n=(e,t,n,r=1)=>[e*.114*r*L(t)*R(n),.118+.127*r*L(n),.008-.121*r*R(t)*R(n)];for(let r of[-1,1]){for(let t=0;t<34;t++){let i=t/33,a=1+i*2.14,o=-.088+.178*i,s=[r*.003,.118+.129*Math.sqrt(1-((o-.006)/.128)**2),o],c=n(r,a,.95),l=[s,s.map((e,t)=>(e+c[t])/2+(t===1?.007:0)),c,n(r,a,.5),n(r,a,.05),n(r,a,-.42)];_n(e,Zn[t%4],An,l,.0125,18,.8),_n(e,t%3?Yn:Xn,An,l.map(([e,t,n])=>[e*1.07+r*.004,t+.007,(n-.008)*1.07+.008]),.0011,16,.6)}for(let t=0;t<15;t++){let n=t/14,i=L(t*2.4),a=[[r*.003,.243-.034*n,-.045-.048*n],[r*(.026+.004*i),.231-.045*n,-.078-.033*n],[r*(.06+.004*i),.203-.055*n,-.092-.016*n],[r*.092,.16-.046*n,-.078-.004*n],[r*.11,.112-.034*n,-.054],[r*.114,.066-.03*n,-.04]];_n(e,Zn[t%4],An,a,.0115,20,.82),_n(e,t%3?Yn:Xn,An,a.map(([e,t,n])=>[e+r*.003,t+.006,n-.0085]),.001,18,.7)}for(let t=0;t<5;t++)_n(e,Zn[t%2],An,[[r*.008,.205-.004*t,-.1],[r*(.026+.004*t),.168-.003*t,-.117],[r*(.055+.005*t),.139-.004*t,-.11],[r*(.083+.003*t),.12-.005*t,-.088]],.006,16,.97);let i=[r*.02,.1,.02],a=mn(e,`Hair `+r,...i.map((e,t)=>e*ur.head[t]),ur.head);t.push(a);let o=e=>e.map((e,t)=>e-i[t]);for(let e=0;e<30;e++){let t=e/29,n=L(e*2.4),i=1.02+t*2.14+.04*n,s=-.15+.012*L(e*1.7)-.012*t,c=(t,a,s)=>{let c=i+.045*L(s*26+e*1.9);return o([r*t*L(c)+.004*n,s,.016-a*R(c)+.004*R(e*2.4)])},l=[c(.106,.114,.125),c(.111,.12,.06),c(.114,.125,.005),c(.122,.138,-.05),c(.145,.176,-.1),c(.152,.19,s)];_n(a,Zn[e%4],An,l,.0155,22,.62),_n(a,e%2?Yn:Xn,An,l.map(([e,t,n])=>[e+r*.012*L(i),t+.002,n-.012*R(i)]),.0012,18,.7)}for(let e of[.06,.01,-.04,-.09])I(a,Xn,An,...o([r*.04,e,.085+.02*Math.max(0,-e*8)]),.062,.045,.022,0,r*.5)}return t}function xn(e){let t=new O([[-.03,.33,-.02],[-.062,.352,-.07],[-.113,.35,-.029],[-.137,.346,.041],[-.118,.323,.102],[-.075,.297,.146],[0,.282,.156],[.075,.297,.146],[.118,.323,.102],[.137,.346,.041],[.113,.35,-.029],[.062,.352,-.07],[.03,.33,-.02]].map(e=>kn(...e)));hn(e,new _(t,60,.024,16),Bn(be.coatTrim,.6),Pn);let n=715,r=()=>(n=1664525*n+1013904223>>>0)/4294967296,i=[],a=[],o=[],s=[],c=[.6,.86,1,.92,1.08,.8,.66].map(e=>Bn(be.coatTrim,e).convertLinearToSRGB()),l=Array.from({length:220},(e,n)=>{let r=(n+.5)/220,i=t.getTangentAt(r),a=kn(0,1,0).cross(i).normalize();return{o:t.getPointAt(r),tangent:i,side:a,up:i.clone().cross(a).normalize(),dir:r>.5?-1:1}});for(let e=0;e<9e3;e++){let{o:t,tangent:n,side:u,up:d,dir:f}=l[e%220],p=r()*On*2,m=u.clone().multiplyScalar(R(p)).addScaledVector(d,L(p)),h=t.clone().addScaledVector(m,.018+r()*.005),g=h.clone().addScaledVector(m,.009+.012*r()).addScaledVector(n,f*(.004+r()*.014));g.y-=r()*.008;let _=8e-4+.0021*r(),v=c[Math.floor(r()*c.length)];for(let[e,t]of[[-1,0],[1,0],[0,1]]){let r=t?g:h.clone().addScaledVector(n,_*e);i.push(...r.toArray()),a.push(e,t),o.push(...v.clone().multiplyScalar(t?1:.64).toArray(),Pn),s.push(...m.toArray())}}let u=new ue;for(let[e,t,n]of[[`position`,i,3],[`uv`,a,2],[`pigment`,o,4],[`normal`,s,3]])u.setAttribute(e,new y(t,n));e.userData.parts.push(u)}function Sn(e,t){vn(e,Vn,z,[[-.012,.122,.099],[.07,.106,.085],[.12,.1,.08],[.19,.11,.087],[.27,.131,.09],[.321,.143,.083],[.349,.113,.068],[.37,.061,.064]],.014),vn(t,Vn,z,[[-.138,.137,.127],[-.141,.155,.145],[-.132,.16,.15],[-.1,.157,.146],[-.035,.148,.132,0,.8],[.022,.131,.108,0,.6],[.098,.106,.087,0,.08]],.034,.003),vn(t,Hn,z,[[-.133,.162,.152],[-.128,.162,.152]],.034,.003),vn(e,Hn,z,[[.079,.111,.091],[.103,.108,.089]],.01),_n(e,Hn,z,[[-.027,-.006,-.104],[-.023,.127,-.084],[-.027,.224,-.093],[-.026,.33,-.09]],.0026);let n=mn(e,`Buttons`),[r,i,a]=ur.torso;for(let e of[-1,1]){for(let[t,o]of[[.155,-.083],[.215,-.087],[.275,-.087]])I(n,Kn,Mn,e*.045*r,t*i,o*a,.0085,.0085,.0045);_n(t,Hn,z,[[e*.094,.021,-.078],[e*.112,-.012,-.083],[e*.126,-.038,-.084]],.005)}gn(n,Kn,Mn,0,.091*i,-.092*a,.03,.024,.006,.003),gn(n,Hn,z,0,.091*i,-.095*a,.019,.014,.005,.002);let o=mn(e,`Hood`,0,.076,0,ur.hood);for(let e of[-1,1])I(o,Vn,z,.053*e,.333,-.077,.057,.022,.036,.44,e*.2,-e*.3);I(o,Hn,z,0,.302,.085,.137,.078,.065);for(let e=0;e<3;e++){let t=.229+e*.019;_n(o,e===1?Un:Vn,z,[[-.125,.347,.023],[-.111,.317,.09],[-.075,t+.023,.132],[0,t,.149],[.075,t+.022,.132],[.11,.314,.093],[.128,.35,.02]],e===1?.006:.019,36)}xn(o),vn(o,Hn,z,[[.34,.07,.07],[.36,.062,.062],[.372,.056,.058],[.37,.05,.052]]),vn(mn(e,`Neck`),Qn,Nn,[[.4,.046,.044],[.435,.036,.036,.002],[.48,.033,.035,.002],[.53,.034,.038,-.002],[.555,.03,.03,-.002]])}function Cn(e,t){let n=mn(e,`Shoulder `+t,.108*t,.374,0,ur.arm);vn(n,Vn,z,[[-.175,.046,.051],[-.13,.049,.049],[-.08,.05,.056],[-.02,.056,.056],[.012,.051,.052],[.028,.038,.04],[.038,.01,.01]],.026);let r=mn(n,`Elbow `+t,0,-.214,0,ur.arm);I(r,Vn,z,0,0,0,.048,.036,.05),vn(r,Vn,z,[[-.152,.046,.043],[-.114,.045,.043],[-.066,.044,.045],[-.031,.047,.048],[-.015,.048,.049],[.013,.044,.046],[.029,.026,.028]],.03,.002),vn(r,Hn,z,[[-.152,.049,.047],[-.148,.05,.05],[-.125,.049,.048]],.012);let i=mn(r,`Hand `+t,0,-.042,0,ur.hand),a=be.mittens,o=Bn(a,.78);return I(i,a,z,0,-.186,0,.022,.052,.033,-.1),I(i,Bn(a,.9),z,-t*.014,-.18,-.027,.0125,.032,.0145,.48),vn(i,o,z,[[-.17,.027,.036],[-.154,.028,.036],[-.135,.029,.036]]),{shoulder:n,elbow:r,hand:i}}function wn(e,t){let n=mn(e,`Hip `+t,nr*t,0,0,ur.leg);vn(n,qn,z,[[-.272,.042,.042],[-.247,.047,.047],[-.15,.051,.052],[.01,.067,.071]]);let r=mn(n,`Knee `+t,0,-.385,0,ur.shin);vn(r,qn,z,[[-.2,.034,.035],[-.14,.038,.04],[-.11,.044,.047],[-.077,.05,.051],[-.033,.047,.048],[.014,.046,.047]],.03,.002);let i=mn(r,`Boot `+t,0,-.36,0,ur.foot),a=mn(r,`Boot top `+t,0,-.36,0,ur.shaft);vn(a,Gn,jn,[[-.035,.047,.055],[-.015,.046,.053],[.026,.041,.047],[.051,.047,.048],[.088,.048,.049]],.029,.002),vn(a,Wn,jn,[[.077,.05,.051],[.086,.051,.052],[.092,.046,.05]]),I(i,Gn,jn,0,-.034,-.043,.051,.038,.098),I(i,Wn,jn,0,-.064,-.043,.054,.014,.101),gn(i,Wn,jn,0,-.064,.015,.081,.022,.064,.01);for(let e=0;e<5;e++){let t=e*.018-.011,n=-.048-Math.max(0,2-e)*.008;_n(a,Bn(Gn,2.2),jn,[[-.023,t,n+.006],[0,t+.006,n-.005],[.023,t+.013,n+.005]],.0026,5);for(let e of[-1,1])I(a,Kn,Mn,e*.022,t,n+.006,.0035,.0035,.0035)}return{hip:n,knee:r,ankle:i}}function Tn(e,t,n,r,i){let a=pr(n),o=a*t,s=Fn(.34,.12,Math.max(n,.6*r)),c=Fn(.72,.95,n),l=(e,t)=>{let n=o*(e-.45),r=s*(1-Ln(e,0,.17)),i=c*Ln(e,.5,1.06)**1.25;return t.z=n+ar*(1-R(r))+tr*L(r)-or*(1-R(i))-tr*L(i),t.y=tr*R(i+r)+ar*L(r)+or*L(i),t.pitch=r-i,t};if(e<a)return i.air=0,l(e/a,i);let u=(e-a)/(1-a),d=l(1,{}),f=l(0,{}),p=u*u,m=p*u,h=t*(1-a);return i.z=(2*m-3*p+1)*d.z+(m-2*p+u)*h*.5+(3*p-2*m)*f.z+(m-p)*h*.55,i.y=Fn(d.y,f.y,Ln(u,0,1))+(.034+.155*r+.19*n)*L(On*u**.74),i.pitch=d.pitch*(1-Ln(u,.04,.62))+f.pitch*Ln(u,.5,.96),i.air=Ln(u,0,.16)*(1-Ln(u,.86,1)),i}function En(e,t,n,r,i){let a=In(e.length(),.1,(t+n)*.9995),o=Math.acos(In((a*a-t**2-n**2)/(2*t*n),-1,1)),s=Math.atan2(n*L(o),t+n*R(o));return i.setFromAxisAngle(Rn,Math.atan2(-e.z,-e.y)).multiply(mr.setFromAxisAngle(zn,Math.asin(In(e.x/e.length(),-1,1)))).multiply(hr.setFromAxisAngle(Rn,-r*s)),r*o}function Dn(e=pn()){let t=mn(null,`Girl`),n=mn(t,`Pelvis`,0,.8109999999999999,0),r=mn(n,`Torso`,0,0,0,ur.torso),i=mn(n,`Hem`,0,0,0,ur.hem);Sn(r,i);let a=mn(r,`Head`,0,.506,-.004,ur.head),o=yn(a),s=bn(a),c=[-1,1].map(e=>({...Cn(r,e),...wn(n,e),s:e}));t.traverse(t=>{let n=t.userData.parts;if(n){if(n.length){let r=qt(n);t.userData.fit&&r.scale(...t.userData.fit);let i=new le(r,e);i.name=t.name+` detail`,t.add(i)}delete t.userData.parts,delete t.userData.fit}});let l=[kn(),kn()],u=[{},{}],d=[0,0],f=kn(),p=new C,m=new C,h=new de,g=new C;function _(e,t,r,i,a){let{s:o,hip:s,knee:u,ankle:_}=c[e];p.copy(n.quaternion).invert(),f.set(t,r,i).sub(n.position).applyQuaternion(p),f.x-=nr*o,u.rotation.set(En(f,$n,er,-1,s.quaternion),0,0),m.copy(n.quaternion).multiply(s.quaternion).multiply(u.quaternion).invert(),_.quaternion.copy(m.multiply(g.setFromEuler(h.set(a,-o*.095,0)))),l[e].set(t,r,i),d[e]=a}function v(e,t,l,d,f=()=>0,{stride:p=Fn(1.12,2,d),wade:m=0,wind:h=0,turn:g=0}={}){let v=L(e*2.1),y=L(e*.47),b=1+l*.05*L(t*.31+1.3),x=On*pr(d),S=R(t-x),C=R(t),ee=l*(.035+.15*d+.09*m)+.2*h;n.rotation.set(-.3*ee-.015*l,-l*(.105+.05*d)*C,-l*.06*S*(1-.5*d)+.022*y*(1-l)),r.rotation.set(-.028-.7*ee+.009*v+l*.02*R(2*(t-x)),l*(.2+.1*d)*R(t-.12),l*.052*S-.022*y*(1-l)-.07*g*l),n.position.x=-l*.021*S*(1-.6*d)+.016*y*(1-l),n.position.z=0,r.position.y=.003*v;let te=Math.exp(-70*(ir-l*(.012+.04*d+.014*m)));for(let e=0;e<2;e++){let{s:n}=c[e],r=u[e];Tn(((t/(2*On)+e/2)%1+1)%1,p*b,d,m,r);let i=Fn(n*.035+.01,r.z,l),a=nr*n*Fn(1.25,.72,l),o=In(f(a,i),-.14,.14),s=Fn(tr,r.y,l)+o,h=s+Math.sqrt(Math.max(.02,(.99*rr)**2-i*i))+.3*r.air*l*Ln(i,-.3,0);te+=Math.exp(-70*h),Object.assign(r,{x:a,y:s,z:i,pitch:r.pitch*l})}n.position.y=-Math.log(te)/70+l*d*(.02-.034*R(2*(t-x)));for(let e=0;e<2;e++){let t=u[e];_(e,t.x,t.y,t.z,t.pitch)}let ne=r.rotation.y+n.rotation.y,w=r.rotation.z+n.rotation.z;a.rotation.set(.03-.72*(r.rotation.x+n.rotation.x)-.3*ee-.13*h+.013*L(e*1.31),-.9*ne-.13*L(e*.53+.84)*(1-.4*l)+.25*g*l,-.75*w+.03*L(e*.71+.62));let re=p/1.15;i.rotation.x=.04+l*(.03+.03*L(2*t-.7)+.05*d)-.12*h,i.rotation.y=-.5*n.rotation.y+l*.05*L(t-.5),i.rotation.z=-l*.04*L(t-.4)+.009*v+.05*h*L(e*7.3),i.scale.z=1+l*.2*re;for(let t of o)t.scale.y=(1-.35*h)*(1-.95*Math.exp(-((e%4.1-3.7)**2)/.0028));for(let n=0;n<2;n++){let{s:r,shoulder:i,elbow:a}=c[n],o=t+On*n,u=h*(.5*L(e*9.1+n)+.5*L(e*13.7+2*n));s[n].rotation.x=.012*L(e*1.8+r)-l*(.03+.07*d+.045*L(2*t-.9))-h*(.3+.12*u),s[n].rotation.z=r*(.01*L(e*1.39)+l*(.02+.03*L(2*t-.5)))+.05*l*L(t-.6)-.2*h-.08*u;let f=l*Fn(.34,.6,d)*Math.min(1.25,re),p=-R(o-.18),g=-R(o-.62);i.rotation.set(-.03+.03*l+f*p+.16*h+.05*m*l,r*.1*l,r*(.125+.02*v+.02*l+.1*m*l-.03*h)-.5*w),a.rotation.set(.2+l*(.14+.95*d+(.15+.1*d)*g)+.6*h+.22*m*l,0,0)}}function y(e,t){if(!(e<=0)){n.position.y=Fn(n.position.y,t+.085,e),n.rotation.x=Fn(n.rotation.x,.1,e),r.rotation.x=Fn(r.rotation.x,-.02,e),i.rotation.x=Fn(i.rotation.x,1.02,e);for(let t=0;t<2;t++){let{s:n}=c[t],r=l[t];_(t,Fn(r.x,n*.075,e),Fn(r.y,tr,e),Fn(r.z,-.4-.03*n,e),Fn(d[t],0,e))}}}let b=new C;function x(e,n,i){if(i<=0)return;let{shoulder:a,elbow:o}=c[e];t.updateWorldMatrix(!0,!0),f.copy(n),r.worldToLocal(t.localToWorld(f)).sub(a.position);let s=En(f,sr,cr,1,b);a.quaternion.slerp(b,i),o.rotation.set(Fn(o.rotation.x,s-lr,i),0,0)}let S=(e,t)=>c[e].hand.localToWorld(t.set(0,-.2,-.025)),ee=(e,t)=>c[e].hand.getWorldQuaternion(t);function te(e,t,n){let{shoulder:r,elbow:i}=c[1];return r.rotation.x=D.lerp(r.rotation.x,.94+.044*n,e),r.rotation.z=D.lerp(r.rotation.z,.105,e),i.rotation.x=D.lerp(i.rotation.x,1.31,e),a.rotation.y=D.lerp(a.rotation.y,-.39,t),a.rotation.x=D.lerp(a.rotation.x,-.085+.139*n,t),a.rotation.z+=.14*t*n,i.localToWorld(kn(0,-.262,-.018))}function ne(e,t){let{shoulder:n,elbow:r}=c[1];n.rotation.x=D.lerp(n.rotation.x,.12,t),n.rotation.z=D.lerp(n.rotation.z,2.05,t),r.rotation.x=D.lerp(r.rotation.x,.1,t),r.rotation.z=t*(.62+.42*L(e*8.5)),a.rotation.z+=t*.07}return v(0,0,0,0),{root:t,pose:v,feet:l,pitch:d,greet:te,wave:ne,sit:y,reach:x,palm:S,handQuat:ee,head:a,fill:dr}}var L,R,On,kn,z,An,jn,Mn,Nn,Pn,Fn,In,Ln,Rn,zn,Bn,Vn,Hn,Un,Wn,Gn,Kn,qn,Jn,Yn,Xn,Zn,Qn,$n,er,tr,nr,rr,ir,ar,or,sr,cr,lr,ur,dr,fr,pr,mr,hr,gr=t((()=>{ge(),Jt(),Yt(),fn(),Oe(),{sin:L,cos:R,PI:On}=Math,kn=(...e)=>new E(...e),z=0,An=1,jn=2,Mn=3,Nn=4,Pn=5,{lerp:Fn,clamp:In,smoothstep:Ln}=D,Rn=kn(1,0,0),zn=kn(0,0,1),Bn=(e,t)=>new S(e).multiplyScalar(t),Vn=be.coat,Hn=Bn(Vn,.5),Un=Bn(Vn,2.6),Wn=Bn(be.boots,.36),Gn=be.boots,Kn=be.coatButtons,qn=be.pants,Jn=be.hair,Yn=Bn(Jn,4.6),Xn=Bn(Jn,.5),Zn=[Bn(Jn,.8),Bn(Jn,1.3),Jn,Bn(Jn,1.7)],Qn=be.skin,$n=.385,er=.36,tr=.066,nr=.05,rr=.745,ir=.8069999999999999,ar=.048,or=.1,sr=.214,cr=Math.hypot(.242,.025),lr=Math.atan2(.025,.242),ur={torso:[.8,1.22,.82],hem:[.8,1.5,.82],hood:[.84,1,.84],head:[.74,.86,.78],arm:[.72,1.32,.74],hand:[.78,1.04,.78],leg:[.72,1.57,.74],shin:[.72,1.6,.74],shaft:[.78,1.9,.8],foot:[.78,.85,.86]},dr={value:0},fr=e=>Math.min(2.1,.5+.46*e),pr=e=>Fn(.62,.38,e),mr=new C,hr=new C}));function _r(){if(wr)return wr;let e=F({color:`#ffffff`,vertexColors:!0,side:2,roughness:.78,rim:.06,gradient:.1}),t=e.onBeforeCompile;return wr=e.clone(),wr.onBeforeCompile=(e,n)=>{t(e,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
         attribute float aGirlKind;
         varying float vGirlKind;
         varying vec3 vGirlLocal;
         varying vec2 vGirlUv;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
         vGirlKind = aGirlKind;
         vGirlLocal = position;
         vGirlUv = uv;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
         varying float vGirlKind;
         varying vec3 vGirlLocal;
         varying vec2 vGirlUv;`).replace(`#include <color_fragment>`,`#include <color_fragment>
         {
           float fuzz = fract( 52.982 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
           diffuseColor.rgb *= 0.96 + 0.08 * fuzz;
           if ( vGirlKind < 0.5 ) {
             // Brushed wool coat weave
             float weave = sin( vGirlLocal.y * 1050.0 ) * sin( ( vGirlLocal.x + vGirlLocal.z ) * 880.0 );
             diffuseColor.rgb *= 1.0 + 0.035 * weave;
           } else if ( vGirlKind < 1.5 ) {
             // Individual hair strand sheen
             float fiber = sin( 820.0 * vGirlUv.y + 11.0 * sin( vGirlUv.x * 5.0 ) );
             diffuseColor.rgb *= 0.93 + 0.15 * fiber;
           } else if ( vGirlKind > 4.5 ) {
             // Fluffy hood fur trim
             diffuseColor.rgb *= 0.96 + 0.24 * ( fuzz - 0.5 );
           } else if ( vGirlKind > 3.5 ) {
             // Warm cheek blush
             float blush = length( ( vec2( abs( vGirlLocal.x ), vGirlLocal.y ) - vec2( 0.04, 0.06 ) ) * vec2( 48.0, 62.0 ) );
             diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.88, 0.36, 0.31 ), 0.28 * exp( -blush * blush ) * step( 0.045, -vGirlLocal.z ) );
           }
         }`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
         if ( vGirlKind > 2.5 && vGirlKind < 3.5 ) roughnessFactor = 0.28;
         else if ( vGirlKind > 1.5 && vGirlKind < 2.5 ) roughnessFactor = 0.48;
         else if ( vGirlKind > 0.5 && vGirlKind < 1.5 ) roughnessFactor = 0.58;
         else if ( vGirlKind > 4.5 ) roughnessFactor = 0.96;`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
         {
           float edge = pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 2.0 );
           float hairRim = vGirlKind < 1.5 ? 0.048 : ( vGirlKind > 4.5 ? 0.055 : 0.022 );
           totalEmissiveRadiance += diffuseColor.rgb * 0.21 + vec3( 0.55, 0.68, 0.82 ) * edge * hairRim;
         }`)},wr.customProgramCacheKey=()=>`hollow-girl-story-v2`,wr}function vr(e){let t=Dn(_r()),n=new S;return t.root.traverse(t=>{if(!(t instanceof le))return;t.castShadow=e,t.receiveShadow=!0;let r=t.geometry.getAttribute(`pigment`),i=new Float32Array(r.count*3),a=new Float32Array(r.count);for(let e=0;e<r.count;e++)n.setRGB(r.getX(e),r.getY(e),r.getZ(e),w).toArray(i,e*3),a[e]=r.getW(e);t.geometry.setAttribute(`color`,new l(i,3)),t.geometry.setAttribute(`aGirlKind`,new l(a,1)),t.geometry.deleteAttribute(`pigment`)}),t}var yr,br,xr,Sr,Cr,wr,Tr,Er=t((()=>{yr=e(n(),1),ge(),i(),gr(),Pe(),Ze(),Ue(),br=a(),xr=.93,Sr=e=>fr(Math.max(.55,e/xr)),Cr=e=>2*Math.PI*e/(Sr(e)*xr),wr=null,Tr=(0,yr.memo)(function({speedRef:e,poseRef:t,castShadow:n=!0}){let r=(0,yr.useMemo)(()=>vr(n),[n]),i=(0,yr.useRef)(0),a=(0,yr.useRef)(0),s=(0,yr.useRef)(0),c=(0,yr.useRef)(0),l=(0,yr.useRef)(k.playerFacing),u=(0,yr.useRef)(0);return(0,yr.useEffect)(()=>()=>{r.root.traverse(e=>{e instanceof le&&e.geometry.dispose()})},[r]),o((n,o)=>{let d=Math.min(o,.05),f=e.current,p=f>.08;i.current+=Cr(f)*d,!p&&a.current<.01&&(i.current=0),a.current=P(a.current,p?j(f/.45):0,p?9:6,d),s.current=P(s.current,We((f-2.2)/1.5,0,1),6,d);let m=k.playerFacing,h=Math.atan2(Math.sin(m-l.current),Math.cos(m-l.current));l.current=m,u.current=P(u.current,We(h/Math.max(d,.001)/5,-1,1),6,d),c.current=P(c.current,+(t.current===`lookUp`),5,d),r.pose(n.clock.elapsedTime,i.current,a.current,s.current,void 0,{stride:Sr(f),turn:u.current}),r.head.rotation.x+=c.current*.5,k.posing?.(r,d,n.clock.elapsedTime)}),(0,br.jsx)(`group`,{name:`girl`,rotation:[0,Math.PI,0],scale:xr,children:(0,br.jsx)(`primitive`,{object:r.root})})})}));function Dr(e,t,n){let r=Ni[0],i=Ni[Ni.length-1];if(e<=r[0])i=r;else if(e>=i[0])r=i;else for(let t=0;t<Ni.length-1;t++)if(e>=Ni[t][0]&&e<=Ni[t+1][0]){r=Ni[t],i=Ni[t+1];break}let a=i[0]-r[0],o=a>1e-6?j((e-r[0])/a):0,s=N(r[1],i[1],o),c=N(r[2],i[2],o),l=N(r[3],i[3],o),u=1+N(r[4],i[4],o)*(Math.sin(7*t+e*2.5)+.42*Math.sin(13*t+e*5.2)+.38*Math.cos(5*t-e*4.8));return n.set(s*u*Math.sin(t),e,l+c*u*Math.cos(t))}function Or(e,t,n=0,r=0,i=0){let a=new pe;return a.name=t,a.position.set(n,r,i),a.userData.parts=[],e&&e.add(a),a}function kr(e,t,n,r,i=0,a=0,o=0,s=0,c=0,u=0){s&&t.rotateX(s),c&&t.rotateY(c),u&&t.rotateZ(u),(i||a||o)&&t.translate(i,a,o);let d=t.index?t.toNonIndexed():t;d!==t&&t.dispose();let f=d.attributes.position.count,p=new S(n),m=new Float32Array(f*3),h=new Float32Array(f);for(let e=0;e<f;e++)m[e*3]=p.r,m[e*3+1]=p.g,m[e*3+2]=p.b,h[e]=r;d.setAttribute(`color`,new l(m,3)),d.setAttribute(`aRowanKind`,new l(h,1)),d.getAttribute(`uv`)||d.setAttribute(`uv`,new l(new Float32Array(f*2),2)),e.userData.parts?.push(d)}function B(e,t,n,r,i,a,o,s,c,l=0,u=0,d=0){let f=o>.05?24:12;kr(e,new ce(1,f,Math.max(8,Math.floor(f*.7))).scale(o,s,c),t,n,r,i,a,l,u,d)}function Ar(e,t,n,r,i,a,o,s,c,l,u=0,d=0,f=0){kr(e,new Xt(o,s,c,2,l),t,n,r,i,a,u,d,f)}function jr(e,t,n,r,i,a=14,o=0){let s=new O(r.map(([e,t,n])=>new E(e,t,n))),c=new _(s,a,i,7,!1);if(o>0){let e=c.attributes.position,t=new E;for(let n=0;n<=a;n++){let r=n/a,i=s.getPointAt(r),c=o*r*r;for(let r=0;r<=7;r++){let a=n*8+r;t.fromBufferAttribute(e,a).lerp(i,c),e.setXYZ(a,t.x,t.y,t.z)}}c.computeVertexNormals()}kr(e,c,t,n)}function Mr(e,t,n,r,i=0,a=36){let o=[],s=[],c=[];for(let e=0;e<r.length;e++){let[t,n,l,u=0,d=1]=r[e];for(let f=0;f<a;f++){let p=f*2*Math.PI/a,m=1+i*d*(Math.sin(7*p+t*2.5)+.42*Math.sin(13*p+t*5.2)+.38*Math.cos(5*p-t*4.8));o.push(n*m*Math.sin(p),t,u+l*m*Math.cos(p)),s.push(f/a,e/Math.max(1,r.length-1));let h=a*e+f,g=a*e+(f+1)%a;e>0&&c.push(h-a,g-a,g,g,h,h-a)}}let l=new ue;l.setAttribute(`position`,new y(o,3)),l.setAttribute(`uv`,new y(s,2)),l.setIndex(c),l.computeVertexNormals(),kr(e,l,t,n)}function Nr(){let e=[],t=[],n=[],r=[],i=new E,a=new E,o=new E,s=new E,c=new E,l=new E;for(let r=0;r<=26;r++){let u=r/26,d=N(.035,.34,u);for(let r=0;r<=28;r++){let f=r/28,p=N(-.88,.88,f);Dr(d,p,i),Dr(d,p+.015,a),Dr(d+.006,p,o),s.subVectors(a,i),c.subVectors(o,i),l.crossVectors(s,c).normalize(),i.addScaledVector(l,.0034),e.push(i.x,i.y,i.z),t.push(l.x,l.y,l.z),n.push(f,u)}}for(let e=0;e<26;e++)for(let t=0;t<28;t++){let n=e*29+t,i=n+1,a=(e+1)*29+t,o=a+1;r.push(n,i,o,n,o,a)}let u=new ue;return u.setAttribute(`position`,new y(e,3)),u.setAttribute(`normal`,new y(t,3)),u.setAttribute(`uv`,new y(n,2)),u.setIndex(r),u}function Pr(e){let t=F({color:`#ffffff`,vertexColors:!0,side:2,roughness:.82,rim:.08,rimColor:`#a8c3dd`,gradient:.14}),n=t.onBeforeCompile,r=t.clone();return r.onBeforeCompile=(t,r)=>{n(t,r),t.uniforms.uRowanTime=e.uTime,t.uniforms.uRowanDecay=e.uDecay,t.uniforms.uRowanWind=e.uWind,t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
         uniform float uRowanTime;
         uniform float uRowanWind;
         attribute float aRowanKind;
         varying float vRowanKind;
         varying vec3 vRowanLocal;
         varying vec2 vRowanUv;
         varying vec3 vRowanWorldN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
         if ( aRowanKind > 3.5 && aRowanKind < 4.5 ) {
           float hairHang = smoothstep( -0.02, 0.03, position.z ) * smoothstep( 0.175, -0.03, position.y );
           float topTousle = smoothstep( 0.135, 0.225, position.y );
           float hairSwayMask = clamp( hairHang + topTousle * 0.65, 0.0, 1.0 );
           float waveA = sin( uRowanTime * 3.1 + position.x * 28.0 + position.y * 19.0 + position.z * 16.0 );
           float waveB = cos( uRowanTime * 4.7 + position.z * 23.0 - position.y * 14.0 );
           float swayAmp = ( 0.0024 + 0.0078 * uRowanWind ) * hairSwayMask;
           transformed.x += waveA * swayAmp;
           transformed.z += ( waveB * 0.65 + 0.45 * uRowanWind ) * swayAmp;
           transformed.y += abs( waveA ) * swayAmp * 0.25;
         }
         vRowanKind = aRowanKind;
         vRowanLocal = transformed;
         vRowanUv = uv;
         vRowanWorldN = normalize( mat3( modelMatrix ) * normal );`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
         uniform float uRowanTime;
         uniform float uRowanDecay;
         uniform float uRowanWind;
         varying float vRowanKind;
         varying vec3 vRowanLocal;
         varying vec2 vRowanUv;
         varying vec3 vRowanWorldN;`).replace(`#include <color_fragment>`,`#include <color_fragment>
         {
           float fuzz = fract( 52.982 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
           diffuseColor.rgb *= 0.965 + 0.07 * fuzz;
           if ( vRowanKind < 0.5 ) {
             // Matte wet-rain cotton fleece micro-grain
             float fleece = sin( vRowanLocal.y * 860.0 ) * cos( ( vRowanLocal.x + vRowanLocal.z ) * 740.0 );
             float dampPatch = 0.5 + 0.5 * sin( vRowanLocal.x * 24.0 + vRowanLocal.y * 19.0 );
             diffuseColor.rgb *= ( 0.98 + 0.032 * fleece ) * mix( 1.0, 0.88, dampPatch * ( 0.35 + 0.35 * uRowanDecay ) );
           } else if ( vRowanKind < 1.5 ) {
             // Ribbed hoodie hem & wrist cuffs
             float rib = sin( ( vRowanLocal.x * 320.0 + vRowanLocal.z * 320.0 ) );
             diffuseColor.rgb *= 0.94 + 0.09 * rib;
           } else if ( vRowanKind < 2.5 ) {
             // Black straight-leg denim diagonal twill
             float twill = sin( vRowanLocal.y * 540.0 + ( vRowanLocal.x + vRowanLocal.z ) * 440.0 );
             diffuseColor.rgb *= 0.97 + 0.045 * twill;
           } else if ( vRowanKind < 3.5 ) {
             // Low-top suede/canvas & foxing grain
             diffuseColor.rgb *= 0.96 + 0.06 * ( fuzz - 0.5 );
           } else if ( vRowanKind < 4.5 ) {
             // Wet tousled dark hair strands
             float strand = sin( 760.0 * vRowanUv.y + 10.0 * sin( vRowanUv.x * 6.0 ) );
             diffuseColor.rgb *= 0.93 + 0.14 * strand;
           } else if ( vRowanKind < 5.5 ) {
             // Subtle cold-air warmth on cheeks/ears
             float blush = length( ( vec2( abs( vRowanLocal.x ), vRowanLocal.y ) - vec2( 0.042, 0.065 ) ) * vec2( 44.0, 56.0 ) );
             diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.42, 0.36 ), 0.16 * exp( -blush * blush ) * step( 0.04, -vRowanLocal.z ) );
           }
         }`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
         {
           vec3 rowanWorldN = normalize( vRowanWorldN );
           float rainCatch = smoothstep( 0.18, 0.88, rowanWorldN.y );
           if ( vRowanKind < 0.5 ) {
             // Wet-rain cotton fleece: matte in folds, damp sheen over shoulders & hood
             roughnessFactor = mix( 0.86, 0.52, rainCatch * ( 0.55 + 0.3 * uRowanDecay ) );
           } else if ( vRowanKind < 1.5 ) {
             roughnessFactor = 0.88;
           } else if ( vRowanKind < 2.5 ) {
             roughnessFactor = mix( 0.82, 0.62, rainCatch * 0.5 );
           } else if ( vRowanKind < 3.5 ) {
             // Foxing rubber & wet suede glints
             roughnessFactor = mix( 0.68, 0.38, rainCatch * 0.65 );
           } else if ( vRowanKind < 4.5 ) {
             roughnessFactor = 0.44;
           } else if ( vRowanKind < 5.5 ) {
             roughnessFactor = 0.72;
           } else {
             roughnessFactor = 0.24;
           }
         }`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
         {
           vec3 wetWorldN = normalize( vRowanWorldN );
           float rainRimTop = smoothstep( 0.22, 0.9, wetWorldN.y );
           float edge = pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 2.2 );
           float rimLift = vRowanKind < 0.5 ? 0.058 : ( vRowanKind < 3.5 ? 0.044 : ( vRowanKind < 4.5 ? 0.052 : 0.028 ) );
           float stormGlint = vRowanKind < 3.5 ? rainRimTop * ( 0.04 + 0.05 * uRowanWind ) : 0.0;
           totalEmissiveRadiance += diffuseColor.rgb * 0.22 + vec3( 0.52, 0.68, 0.86 ) * ( edge * rimLift + stormGlint );
         }`)},r.customProgramCacheKey=()=>`hollow-rowan-hoodie-v1`,r}function Fr(e,t){return new c({uniforms:{...ne.clone(_e.fog),uMap:{value:e},uTime:t.uTime,uDecay:t.uDecay,uWind:t.uWind,uFogFloor:qe.uFogFloor,uFogLayer:qe.uFogLayer,uFogGround:qe.uFogGround},transparent:!0,depthWrite:!1,side:0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,fog:!0,vertexShader:`
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4( position, 1.0 );
        vWorldPos = worldPos.xyz;
        vNormalW = normalize( mat3( modelMatrix ) * normal );
        vViewDir = normalize( cameraPosition - worldPos.xyz );
        vec4 mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,fragmentShader:`
      #include <fog_pars_fragment>
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uDecay;
      uniform float uWind;
      uniform float uFogFloor;
      uniform float uFogLayer;
      uniform float uFogGround;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vViewDir;

      float hash11( float p ) {
        p = fract( p * 0.1031 );
        p *= p + 33.33;
        p *= p + p;
        return fract( p );
      }

      float hash21( vec2 p ) {
        vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
        p3 += dot( p3, p3.yzx + 33.33 );
        return fract( ( p3.x + p3.y ) * p3.z );
      }

      // Map patch UV (0..1) into the 1024x1024 Nightloop logo preserving exact 1:1
      // aspect ratio while leaving margin for horizontal glitch tears and flaking pixels.
      vec2 toLogoUv( vec2 uv ) {
        return vec2( ( uv.x - 0.5 ) * 0.48 + 0.5, ( uv.y - 0.55 ) * 0.575 + 0.5 );
      }

      float sampleLogoMask( vec2 uv ) {
        vec2 luv = toLogoUv( uv );
        if ( luv.x < 0.02 || luv.x > 0.98 || luv.y < 0.02 || luv.y > 0.98 ) return 0.0;
        vec3 tex = texture2D( uMap, luv ).rgb;
        float luma = dot( tex, vec3( 0.299, 0.587, 0.114 ) );
        return smoothstep( 0.24, 0.64, luma );
      }

      void main() {
        float d = clamp( uDecay, 0.0, 1.0 );
        // Soft edge feather so glitch displacements never clip against a visible quad box.
        float edgeFade = smoothstep( 0.0, 0.07, vUv.x )
          * smoothstep( 1.0, 0.93, vUv.x )
          * smoothstep( 0.0, 0.05, vUv.y )
          * smoothstep( 1.0, 0.95, vUv.y );

        // Sporadic cold glitch pulse — gentle even at 0.0 decay, sharper as decay rises.
        float waveA = sin( uTime * 1.85 + sin( uTime * 3.7 ) * 0.9 ) * 0.5 + 0.5;
        float waveB = sin( uTime * 5.2 + 1.4 ) * 0.5 + 0.5;
        float burst = smoothstep( 0.78 - 0.30 * d, 0.97, waveA * 0.72 + waveB * 0.28 );

        // Horizontal scanline glitch tears (fine bands + wider fracture slabs).
        float tStep = floor( uTime * ( 5.5 + 4.5 * d ) );
        float fineBand = floor( vUv.y * 44.0 );
        float slabBand = floor( vUv.y * 13.0 );
        float fineRand = hash21( vec2( fineBand, tStep ) );
        float slabRand = hash21( vec2( slabBand, floor( uTime * 2.6 ) ) );

        float fineTearGate = step( 0.89 - 0.25 * d - 0.14 * burst, fineRand );
        float slabTearGate = step( 0.94 - 0.18 * d - 0.10 * burst, slabRand );
        float tearShift = fineTearGate * ( hash11( fineBand + tStep * 0.37 ) - 0.5 ) * ( 0.022 + 0.068 * d + 0.045 * burst )
          + slabTearGate * ( hash11( slabBand * 3.1 + floor( uTime * 2.6 ) ) - 0.5 ) * ( 0.018 + 0.048 * d );

        vec2 glitchUv = vec2( vUv.x + tearShift, vUv.y );

        // Pixel-block quantization grid for digital-decay edge breakup & bottom erosion.
        vec2 coarseGrid = vec2( 28.0, 32.0 );
        vec2 fineGrid = vec2( 56.0, 64.0 );
        vec2 coarseCell = floor( glitchUv * coarseGrid );
        vec2 fineCell = floor( glitchUv * fineGrid );
        float driftStep = floor( uTime * 1.35 );
        float nCoarse = hash21( coarseCell + vec2( 17.3, driftStep * 0.09 ) );
        float nFine = hash21( fineCell + vec2( 41.7, driftStep * 0.13 ) );

        // Subtle pixelation along the decaying lower frontier, rising with stormDecay.
        float decayFrontier = 1.0 - smoothstep( 0.14, 0.44 + 0.38 * d, vUv.y );
        vec2 blockUv = mix( glitchUv, ( fineCell + 0.5 ) / fineGrid, smoothstep( 0.18, 0.78, decayFrontier + 0.32 * d ) );

        // Cold RGB / cyan-slate chromatic fray along glitch bands & decay edges.
        float tearMag = min( 1.0, fineTearGate + slabTearGate );
        float chroma = ( 0.0045 + 0.0135 * d + 0.014 * burst ) * ( 0.6 + 0.9 * tearMag );
        float maskR = sampleLogoMask( blockUv + vec2( chroma, 0.0 ) );
        float maskG = sampleLogoMask( blockUv );
        float maskB = sampleLogoMask( blockUv - vec2( chroma, 0.0 ) );

        // Progressive bottom-up pixel-block erosion + sparse internal micro-dropouts.
        // Always retains core readability of the Nightloop mark even at decay = 1.0.
        float bottomErode = smoothstep( 0.0, 1.0, decayFrontier * ( 0.52 + 0.72 * d ) );
        float cellKill = step( 1.0 - bottomErode * 0.78, nCoarse * 0.65 + nFine * 0.35 );
        float innerDropout = step( 0.985 - 0.16 * d - 0.05 * burst, hash21( fineCell + vec2( floor( uTime * 3.0 ) * 0.17, 9.1 ) ) );
        float survive = ( 1.0 - cellKill * 0.92 ) * ( 1.0 - innerDropout * 0.78 );

        maskR *= survive;
        maskG *= survive;
        maskB *= survive;

        // Detached flaking pixels drifting downward off the bottom tip of the hexagon.
        float flakeTick = floor( uTime * ( 2.2 + 1.8 * d ) );
        float flakeSeed = hash21( fineCell + vec2( 73.1, flakeTick * 0.21 ) );
        float flakeDrop = 0.025 + 0.085 * hash21( fineCell + vec2( 12.7, 5.4 ) ) * ( 0.55 + 0.75 * d );
        float flakeDriftX = ( hash21( fineCell + vec2( 29.4, flakeTick * 0.05 ) ) - 0.5 ) * ( 0.02 + 0.035 * uWind );
        float srcBelow = sampleLogoMask( ( fineCell + 0.5 ) / fineGrid + vec2( flakeDriftX, flakeDrop ) );
        float flakeRegion = ( 1.0 - smoothstep( 0.10, 0.42 + 0.24 * d, vUv.y ) ) * ( 1.0 - maskG );
        float flakeKeep = step( 0.78 - 0.28 * d, flakeSeed );
        float flakeAlpha = srcBelow * flakeRegion * flakeKeep * ( 0.58 + 0.35 * hash11( flakeSeed * 19.0 + uTime * 1.7 ) );

        // Gentle scanline modulation & organic screenprint ink flicker.
        float scanline = 0.91 + 0.09 * sin( vUv.y * 210.0 + uTime * 2.4 );
        float flicker = 1.0 - ( 0.05 + 0.14 * d ) * burst * hash11( floor( uTime * 15.0 ) );
        float clothWeave = 0.94 + 0.06 * sin( vUv.y * 280.0 ) * cos( vUv.x * 240.0 );

        // Weathered matte plastisol screenprint ink — subtle, rain-dampened, never glowy.
        vec3 baseWhite = vec3( 0.30, 0.32, 0.36 );
        vec3 cyanFray = vec3( 0.18, 0.29, 0.36 );
        vec3 slateFray = vec3( 0.20, 0.22, 0.30 );
        vec3 flakeTint = mix( vec3( 0.24, 0.30, 0.35 ), vec3( 0.18, 0.28, 0.35 ), d );

        float coreAlpha = maskG;
        float blueFringe = max( 0.0, maskB - maskG );
        float redFringe = max( 0.0, maskR - maskG );
        float totalAlpha = clamp( max( coreAlpha, max( max( blueFringe, redFringe ) * 0.9, flakeAlpha ) ), 0.0, 1.0 );
        totalAlpha *= edgeFade * flicker;

        if ( totalAlpha < 0.025 ) discard;

        float weightSum = max( coreAlpha + blueFringe + redFringe + flakeAlpha, 0.001 );
        vec3 inkColor = (
          baseWhite * coreAlpha
          + cyanFray * blueFringe * ( 1.02 + 0.18 * d )
          + slateFray * redFringe * ( 0.95 + 0.15 * d )
          + flakeTint * flakeAlpha
        ) / weightSum;

        // Wet screenprint sheen & moonlight rim integration without self-emission bloom.
        float ndotv = clamp( dot( normalize( vNormalW ), normalize( vViewDir ) ), 0.0, 1.0 );
        float wetRim = pow( 1.0 - ndotv, 2.6 ) * 0.045;
        vec3 finalRgb = inkColor * scanline * clothWeave * ( 0.76 + 0.24 * ndotv ) + vec3( 0.38, 0.50, 0.62 ) * wetRim;

        #ifdef USE_FOG
          #ifdef FOG_EXP2
            float sbFog = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
          #else
            float sbFog = smoothstep( fogNear, fogFar, vFogDepth );
          #endif
          float sbAlt = clamp( ( vWorldPos.y - uFogFloor ) / max( uFogLayer, 0.001 ), 0.0, 1.0 );
          float sbLayer = exp( -sbAlt * 2.6 );
          sbFog = clamp(
            sbFog * mix( 1.0 - uFogGround * 0.5, 1.0, sbLayer )
              + ( 1.0 - sbFog ) * sbFog * sbLayer * uFogGround * 2.0,
            0.0, 1.0
          );
          finalRgb = mix( finalRgb, fogColor, sbFog );
        #endif

        gl_FragColor = vec4( finalRgb, totalAlpha );
      }
    `})}function Ir(e){Mr(e,mi,ci,Ni,1,44),Mr(e,hi,li,[[-.064,.116,.088,.002,.4],[-.048,.122,.093,.002,.5],[-.023,.125,.095,.002,.4]],.006,36);for(let t of[-1,1])jr(e,hi,ci,[[t*.068,.452,-.002],[t*.118,.432,.002],[t*.156,.396,.005]],.0045,10);Ar(e,mi,ci,0,.06,-.104,.175,.125,.022,.01),Ar(e,hi,ci,0,.118,-.108,.155,.012,.014,.004);for(let t of[-1,1])jr(e,gi,li,[[t*.072,.116,-.106],[t*.094,.066,-.103],[t*.102,.014,-.098]],.0058,10),jr(e,hi,ci,[[t*.068,.118,-.111],[t*.09,.068,-.109],[t*.097,.014,-.103]],.0045,10);for(let t of[-1,1])B(e,vi,pi,t*.028,.415,-.075,.0045,.0045,.0025),jr(e,_i,li,[[t*.028,.414,-.077],[t*.032,.355,-.098],[t*.035,.292,-.105],[t*.031,.235,-.106]],.0032,14),B(e,vi,pi,t*.031,.231,-.106,.0036,.01,.0036);Mr(e,hi,ci,[[.428,.088,.084,.004,.4],[.452,.078,.078,.004,.5],[.468,.064,.066,.002,.3]],.012,28);for(let t of[-1,1])B(e,mi,ci,t*.034,.432,-.066,.048,.026,.026,.35,t*.25,-t*.22);B(e,mi,ci,0,.398,.088,.122,.052,.052,-.22),B(e,gi,ci,0,.418,.076,.086,.032,.042,-.15),jr(e,mi,ci,[[-.108,.438,.012],[-.118,.405,.072],[-.076,.368,.118],[0,.356,.132],[.076,.368,.118],[.118,.405,.072],[.108,.438,.012]],.023,28),jr(e,hi,ci,[[-.095,.448,.025],[-.092,.422,.082],[-.052,.398,.118],[0,.39,.126],[.052,.398,.118],[.092,.422,.082],[.095,.448,.025]],.016,24),Mr(e,Mi,fi,[[.44,.044,.044,-.002],[.478,.04,.041,-.002],[.522,.039,.041,-.003]],0,20)}function Lr(e){Mr(e,Mi,fi,[[0,.014,.02,-.042],[.01,.036,.048,-.034],[.026,.054,.068,-.022],[.048,.068,.082,-.012],[.074,.075,.089,-.006],[.104,.078,.093,-.002],[.136,.078,.093,0],[.168,.066,.078,.002],[.19,.02,.024,.002]],0,28),jr(e,Mi,fi,[[0,.094,-.091],[0,.076,-.098],[0,.062,-.102]],.0052,8),B(e,Mi,fi,0,.06,-.101,.008,.0058,.0072),jr(e,`#7c4c42`,fi,[[-.018,.038,-.088],[-.007,.037,-.092],[.007,.037,-.092],[.018,.038,-.088]],.0018,10);let t=[];for(let n of[-1,1]){B(e,Mi,fi,n*.077,.078,.004,.011,.02,.012);let r=Or(e,`Eye ${n}`,n*.03,.088,-.084);r.rotation.y=-n*.28,B(r,`#f6ebe0`,fi,0,0,0,.013,.0068,.004),B(r,`#2e2018`,pi,0,0,-.0032,.0068,.0066,.002),B(r,`#0d0b0a`,pi,0,0,-.0044,.0036,.0036,.001),B(r,`#ffffff`,pi,-.002,.0022,-.0052,.0015,.0013,6e-4),t.push(r),jr(e,Di,V,[[n*.015,.104,-.09],[n*.03,.107,-.086],[n*.048,.104,-.076]],.003,10,.65)}B(e,Oi,V,0,.132,.02,.108,.098,.12),B(e,Di,V,0,.166,.01,.11,.074,.122),B(e,Di,V,-.058,.156,.014,.072,.064,.092,.08,-.14,.16),B(e,ki,V,.06,.152,.018,.07,.062,.09,.06,.12,-.16),B(e,Oi,V,-.082,.102,.018,.048,.06,.072,.12,.08,.14),B(e,Oi,V,.082,.1,.02,.048,.06,.072,.12,-.08,-.14),B(e,Oi,V,0,.072,.074,.092,.074,.064,.24),B(e,Di,V,0,.022,.078,.078,.052,.054,.3);let n=[Di,Oi,ki,Di],r=(t,r,i,a,o,s,c,l,u,d,f,p=.018)=>{let m=[];for(let e=0;e<=7;e++){let n=e/7,u=Math.sin(n**.66*Math.PI*.86),d=n>.62?(n-.62)/.38*p:0,f=r*(.28+.86*u)+d+Math.sin(n*o+l)*c*n,h=t+Math.sin(n*o*1.18+l)*s*(.32+.68*n),g=N(i,a,n**.9)+Math.cos(n*Math.PI*1.6+l)*.006*n;m.push([Math.sin(h)*f,g,f*1.07*Math.cos(h)+.01])}jr(e,n[f%n.length],V,m,u,16,d)};for(let e=0;e<28;e++){let t=-2.44+e/27*4.88,n=Math.sin(e*3.7+.4)*.11,i=.11+.013*Math.cos(e*2.1),a=-.025+.022*Math.abs(Math.sin(t*.62))+(Math.sin(e*2.9)*.5+.5)*.013;r(t+n,i,.216+Math.sin(e*1.9)*.008,a,Math.PI*(2.35+.55*Math.sin(e*1.7)),.18+.06*Math.cos(e*2.4),.014,e*1.37,.016+.0024*Math.sin(e*2.6),.64,e,.021)}for(let e=0;e<18;e++){let t=-2.26+e/17*4.52,n=.102+.014*Math.sin(e*2.7),i=-.022+.026*(.5+.5*Math.cos(e*2.3));r(t+Math.cos(e*3.1)*.13,n,.21+Math.cos(e*2.3)*.008,i,Math.PI*(2.75+.45*Math.cos(e*1.5)),.22,.015,e*2.15+.8,.0145,.58,e+1,.024)}for(let t=0;t<12;t++){let r=(t-5.5)/5.5,i=r*.068+.006,a=Math.sin(t*2.15+.5)*.015,o=.112-(Math.abs(r)>.6?.038:.014*(.5+.5*Math.cos(t*1.8)))+Math.sin(t*2.9)*.007;jr(e,n[(t+2)%n.length],V,[[i*.42,.214,-.012],[i*.86+.014+a*.5,.194+Math.cos(t)*.006,-.072],[i*1.08+.022-a*.7,.164+Math.sin(t*1.7)*.005,-.106],[i*1.16+.012+a*.8,.136,-.11],[i*1.24+.024-a*.4,o,-.102]],.0135,12,.74)}for(let t of[-1,1])jr(e,Oi,V,[[t*.088,.148,-.024],[t*.104,.108,-.01],[t*.094,.068,-.022],[t*.096,.028,-.004],[t*.09,-.008,.008]],.012,12,.68);return Rr(e),t}function Rr(e){Mr(e,Ai,V,[[-.008,.018,.026,-.044],[.004,.042,.054,-.036],[.02,.058,.072,-.024],[.036,.066,.078,-.016]],0,24);for(let t of[-1,1])jr(e,ji,V,[[t*.073,.072,-.018],[t*.068,.036,-.038],[t*.048,.015,-.07],[t*.018,.004,-.091]],.012,12,.22),jr(e,Ai,V,[[t*.062,.054,-.046],[t*.052,.032,-.068],[t*.03,.014,-.088],[0,.002,-.096]],.0105,10,.25),B(e,ji,V,t*.052,.032,-.062,.016,.02,.024,.25,t*.35,0);B(e,Ai,V,0,.004,-.076,.042,.022,.026,.22),B(e,ji,V,0,.012,-.084,.035,.02,.02,.16),B(e,Ai,V,0,.024,-.092,.016,.012,.01),jr(e,ji,V,[[-.032,.036,-.08],[-.022,.045,-.09],[-.009,.049,-.096],[.009,.049,-.096],[.022,.045,-.09],[.032,.036,-.08]],.0056,14,.3)}function zr(e,t){let n=Or(e,`Shoulder ${t}`,t*.162,.388,.004);Mr(n,mi,ci,[[-.224,.044,.046],[-.16,.048,.05],[-.08,.052,.054],[-.012,.056,.058],[.018,.048,.05],[.036,.022,.022]],.022,24);let r=Or(n,`Elbow ${t}`,0,-.224,0);B(r,mi,ci,0,0,0,.045,.036,.046),Mr(r,mi,ci,[[-.175,.038,.04],[-.13,.041,.043],[-.065,.043,.045],[-.01,.045,.046],[.02,.03,.032]],.024,24),Mr(r,hi,li,[[-.208,.031,.033],[-.192,.033,.035],[-.174,.035,.037]],.008,20);let i=Or(r,`Hand ${t}`,0,-.205,0);return B(i,Mi,fi,0,-.032,-.004,.018,.034,.026,-.08),B(i,Mi,fi,0,-.062,-.008,.015,.024,.021,.14),B(i,Mi,fi,-t*.014,-.03,-.024,.0095,.021,.011,.42),{shoulder:n,elbow:r,hand:i}}function Br(e,t){let n=Or(e,`Hip ${t}`,ei*t,0,0);Mr(n,yi,ui,[[-.41100000000000003,.055,.057],[-.29,.058,.06],[-.17,.062,.065],[-.04,.067,.071],[.03,.068,.072]],.018,26);let r=Or(n,`Knee ${t}`,0,-.395,0);B(r,yi,ui,0,0,0,.054,.044,.056),Mr(r,yi,ui,[[-.309,.049,.051],[-.24,.051,.053],[-.14,.053,.055],[-.04,.054,.056],[.018,.053,.055]],.02,26),Mr(r,bi,ui,[[-.33699999999999997,.047,.049],[-.329,.053,.055],[-.309,.052,.054]],.01,24),Mr(r,xi,li,[[-.369,.034,.036],[-.33299999999999996,.036,.038]],0,16);let i=Or(r,`Boot ${t}`,0,-.365,0);B(i,Si,di,0,-.018,-.036,.044,.025,.088),B(i,Si,di,0,-.022,-.094,.038,.018,.038),Mr(i,Si,di,[[-.014,.041,.045,.006],[.004,.041,.045,.006],[.012,.038,.042,.005]],.006,20),Ar(i,wi,di,0,.005,-.04,.036,.024,.016,.005,-.52);for(let e=0;e<4;e++){let t=-.046-e*.0135,n=.004-e*.0042;jr(i,Ei,li,[[-.019,n-.001,t+.003],[0,n+.004,t-.002],[.019,n-.001,t+.003]],.0022,6)}return Ar(i,Ci,di,0,-.041,-.038,.091,.021,.178,.009),Ar(i,wi,di,0,-.031,-.038,.093,.005,.18,.002),Ar(i,Ti,di,0,-.053,-.038,.089,.006,.176,.003),Ar(i,wi,di,0,-.041,.051,.034,.012,.005,.002),{hip:n,knee:r,ankle:i}}function Vr(){if(typeof document>`u`)return null;let e=document.createElement(`canvas`);e.width=64,e.height=64;let t=e.getContext(`2d`);if(!t)return null;let n=t.createRadialGradient(32,32,2,32,32,30);n.addColorStop(0,`rgba(218, 232, 245, 0.55)`),n.addColorStop(.55,`rgba(182, 204, 224, 0.22)`),n.addColorStop(1,`rgba(160, 184, 206, 0)`),t.fillStyle=n,t.fillRect(0,0,64,64);let r=new g(e);return r.needsUpdate=!0,r}function Hr(e,t,n,r,i){let a=Li(n),o=a*t,s=N(.32,.12,Math.max(n,.6*r)),c=N(.7,.92,n),l=(e,t)=>{let n=o*(e-.45),r=s*(1-Ii(e,0,.17)),i=c*Ii(e,.5,1.06)**1.25;return t.z=n+ri*(1-Math.cos(r))+$r*Math.sin(r)-ii*(1-Math.cos(i))-$r*Math.sin(i),t.y=$r*Math.cos(i+r)+ri*Math.sin(r)+ii*Math.sin(i),t.pitch=r-i,t};if(e<a)return i.air=0,l(e/a,i),i;let u=(e-a)/(1-a),d=l(1,{y:0,z:0,pitch:0}),f=l(0,{y:0,z:0,pitch:0}),p=u*u,m=p*u,h=t*(1-a);return i.z=(2*m-3*p+1)*d.z+(m-2*p+u)*h*.5+(3*p-2*m)*f.z+(m-p)*h*.55,i.y=N(d.y,f.y,Ii(u,0,1))+(.032+.14*r+.18*n)*Math.sin(Math.PI*u**.74),i.pitch=d.pitch*(1-Ii(u,.04,.62))+f.pitch*Ii(u,.5,.96),i.air=Ii(u,0,.16)*(1-Ii(u,.86,1)),i}function Ur(e,t,n,r,i){let a=e.length(),o=We(a,.1,(t+n)*.9995),s=Math.acos(We((o*o-t*t-n*n)/(2*t*n),-1,1)),c=Math.atan2(n*Math.sin(s),t+n*Math.cos(s));return i.setFromAxisAngle(Pi,Math.atan2(-e.z,-e.y)).multiply(Ri.setFromAxisAngle(Fi,Math.asin(We(e.x/Math.max(a,1e-4),-1,1)))).multiply(zi.setFromAxisAngle(Pi,-r*c)),r*s}function Wr(e=!0){let t={uTime:{value:0},uDecay:{value:0},uWind:{value:0}},n=Pr(t),r=new u().load(Jr,e=>{e.anisotropy=4,e.needsUpdate=!0},void 0,()=>{});r.colorSpace=``,r.wrapS=ee,r.wrapT=ee,r.minFilter=te,r.magFilter=v;let i=Fr(r,t),a=Nr(),o=Or(null,`Rowan`),s=Or(o,`Pelvis`,0,ni,0);B(s,yi,ui,0,-.015,.002,.122,.072,.082);let c=Or(s,`Torso`,0,0,0);Ir(c);let l=new le(a,i);l.name=`NightloopBackGraphic`,l.castShadow=!1,l.receiveShadow=!1,c.add(l);let d=Or(c,`Head`,0,.514,-.004),f=Lr(d),p=Vr(),m=p?new me({map:p,transparent:!0,opacity:0,depthWrite:!1}):null,h=m?new re(m):null;h&&(h.name=`ColdBreath`,h.position.set(0,.032,-.135),h.scale.set(.06,.045,1),d.add(h));let g=[-1,1].map(e=>({...zr(c,e),...Br(s,e),s:e})),_=[a];o.traverse(t=>{let r=t.userData?.parts;if(r){if(r.length){let i=qt(r,!1);for(let e of r)e.dispose();if(i){_.push(i);let r=new le(i,n);r.name=`${t.name} detail`,r.castShadow=e,r.receiveShadow=!0,t.add(r)}}delete t.userData.parts}});let y=[new E,new E],b=[{x:0,y:$r,z:0,pitch:0,air:0},{x:0,y:$r,z:0,pitch:0,air:0}],x=[0,0],S=new E,ne=new C,w=new C,T=new de,ie=new C,ae=new C;function oe(e,t,n,r,i){let{s:a,hip:o,knee:c,ankle:l}=g[e];ne.copy(s.quaternion).invert(),S.set(t,n,r).sub(s.position).applyQuaternion(ne),S.x-=ei*a,c.rotation.set(Ur(S,Zr,Qr,-1,o.quaternion),0,0),w.copy(s.quaternion).multiply(o.quaternion).multiply(c.quaternion).invert(),l.quaternion.copy(w.multiply(ie.setFromEuler(T.set(i,-a*.085,0)))),y[e].set(t,n,r),x[e]=i}function se(e,t,n,r,i=()=>0,a={}){let o=a.stride??N(1.12,1.95,r),l=a.wade??0,u=j(a.wind??0),p=We(a.turn??0,-1,1),m=j(a.decay??0),h=Math.sin(e*(1.9-.25*m)),_=Math.sin(e*.43),v=1+n*.045*Math.sin(t*.31+1.1),y=Math.PI*Li(r),x=Math.cos(t-y),S=Math.cos(t),C=.025+.115*m,ee=n*(.04+.14*r+.08*l)+.18*u+C*.72,te=1-.35*m;s.rotation.set(-.28*ee-.015*n,-n*(.085+.04*r)*S,-n*.048*x*(1-.5*r)+.018*_*(1-n)),c.rotation.set(-.02-.72*ee-.055*m+.008*h+n*.016*te*Math.cos(2*(t-y)),n*(.16+.08*r)*(1-.25*m)*Math.cos(t-.12),n*.042*x-.018*_*(1-n)-.065*p*n),s.position.x=-n*.018*x*(1-.55*r)+.013*_*(1-n),s.position.z=0,c.position.y=.003*h-.006*m;let ne=Math.exp(-70*(ni-n*(.014+.038*r+.014*l)-.016*m));for(let e=0;e<2;e++){let{s:a}=g[e],s=b[e];Hr(((t/(2*Math.PI)+e/2)%1+1)%1,o*v,r,l,s);let c=N(a*.032+.01,s.z,n),u=ei*a*N(1.18,.78,n),d=We(i(u,c),-.14,.14),f=N($r,s.y,n)+d,p=f+Math.sqrt(Math.max(.02,(.99*ti)**2-c*c))+.3*s.air*n*Ii(c,-.3,0);ne+=Math.exp(-70*p),s.x=u,s.y=f,s.z=c,s.pitch*=n}s.position.y=-Math.log(ne)/70+n*r*(.018-.03*Math.cos(2*(t-y)))*te;for(let e=0;e<2;e++){let t=b[e];oe(e,t.x,t.y,t.z,t.pitch)}let w=c.rotation.y+s.rotation.y,re=c.rotation.z+s.rotation.z;d.rotation.set(.015-.65*(c.rotation.x+s.rotation.x)-.165*m-.1*u+.011*Math.sin(e*1.18),-.88*w-.1*Math.sin(e*.47+.8)*(1-.45*n)+.24*p*n,-.72*re+.025*Math.sin(e*.65+.5));for(let t of f)t.scale.y=(1-.32*u)*(1-.94*Math.exp(-((e%4.4-3.9)**2)/.0026));let T=o/1.15,ie=j((1-n*.88)*(1-r)+m*.24*(1-r)),ae=N(1,.58,m);for(let e=0;e<2;e++){let{s:i,shoulder:a,elbow:o}=g[e],s=t+Math.PI*e,c=n*N(.3,.56,r)*Math.min(1.22,T)*ae,l=-Math.cos(s-.18),d=-Math.cos(s-.62);a.position.y=.388-.014*m,a.position.z=.004-.012*m;let f=-.02+.02*n+c*l+.12*u,p=i*.08*n,_=i*(.095+.016*h+.015*n-.025*m)-.45*re,v=.24+n*(.14+.88*r+(.14+.1*r)*d)+.42*u,y=-.045+.015*h,b=i*.27,x=i*(.068-.012*m)-.3*re,S=.66+.06*m;a.rotation.set(N(f,y,ie),N(p,b,ie),N(_,x,ie)),o.rotation.set(N(v,S,ie),0,0)}}function ce(e,t){if(!(e<=0)){s.position.y=N(s.position.y,t+.085,e),s.rotation.x=N(s.rotation.x,.1,e),c.rotation.x=N(c.rotation.x,-.02,e);for(let t=0;t<2;t++){let{s:n}=g[t],r=y[t];oe(t,N(r.x,n*.08,e),N(r.y,$r,e),N(r.z,-.4-.03*n,e),N(x[t],0,e))}}}function D(e,t,n){if(n<=0)return;let{shoulder:r,elbow:i}=g[e];o.updateWorldMatrix(!0,!0),S.copy(t),c.worldToLocal(o.localToWorld(S)).sub(r.position);let a=Ur(S,ai,oi,1,ae);r.quaternion.slerp(ae,n),i.rotation.set(N(i.rotation.x,a-si,n),0,0)}let ue=(e,t)=>g[e].hand.localToWorld(t.set(0,-.045,-.015)),fe=(e,t)=>g[e].hand.getWorldQuaternion(t);function pe(e,n,r,i){if(t.uTime.value=e,t.uDecay.value=n,t.uWind.value=r,h&&m){let t=e*(1.9-.25*n)/(2*Math.PI)%1,a=t>.42&&t<.88?(t-.42)/.46:0,o=a>0?Math.sin(a*Math.PI)*(1-a*.4):0,s=1-j(i*.55);m.opacity=o*s*(.18+.1*n),h.position.set(r*a*.04,.032+a*.048,-.132-a*.065);let c=.042+a*.075;h.scale.set(c,c*.82,1)}}function O(){for(let e of _)e.dispose();n.dispose(),i.dispose(),r.dispose(),m?.dispose(),p?.dispose()}return se(0,0,0,0),{root:o,head:d,feet:y,pose:se,sit:ce,reach:D,palm:ue,handQuat:fe,setDecayVisual:pe,dispose:O}}function Gr({speedRef:e,poseRef:t,castShadow:n=!0}){let r=(0,Kr.useMemo)(()=>Wr(n),[n]),i=(0,Kr.useRef)(0),a=(0,Kr.useRef)(0),s=(0,Kr.useRef)(0),c=(0,Kr.useRef)(0),l=(0,Kr.useRef)(k.playerFacing),u=(0,Kr.useRef)(0),d=(0,Kr.useRef)(j(k.stormDecay)),f=(0,Kr.useRef)(j(k.headwind));return(0,Kr.useEffect)(()=>()=>r.dispose(),[r]),o((n,o)=>{let p=Math.min(o,.05),m=e.current,h=m>.08;i.current+=Cr(m)*p,!h&&a.current<.01&&(i.current=0),a.current=P(a.current,h?j(m/.45):0,h?9:6,p),s.current=P(s.current,We((m-2.2)/1.5,0,1),6,p);let g=k.playerFacing,_=Math.atan2(Math.sin(g-l.current),Math.cos(g-l.current));l.current=g,u.current=P(u.current,We(_/Math.max(p,.001)/5,-1,1),6,p),c.current=P(c.current,+(t.current===`lookUp`),5,p),d.current=P(d.current,j(k.stormDecay),3.5,p),f.current=P(f.current,j(k.headwind),4,p);let v=fr(Math.max(.55,m/Xr))*(Xr/Yr);r.pose(n.clock.elapsedTime,i.current,a.current,s.current,void 0,{stride:v,wind:f.current,turn:u.current,decay:d.current}),r.head.rotation.x+=c.current*.5,r.setDecayVisual(n.clock.elapsedTime,d.current,f.current,a.current),k.posing?.(r,p,n.clock.elapsedTime)}),(0,qr.jsx)(`group`,{name:`rowan`,rotation:[0,Math.PI,0],scale:Yr,children:(0,qr.jsx)(`primitive`,{object:r.root})})}var Kr,qr,Jr,Yr,Xr,Zr,Qr,$r,ei,ti,ni,ri,ii,ai,oi,si,ci,li,ui,di,V,fi,pi,mi,hi,gi,_i,vi,yi,bi,xi,Si,Ci,wi,Ti,Ei,Di,Oi,ki,Ai,ji,Mi,Ni,Pi,Fi,Ii,Li,Ri,zi,Bi=t((()=>{Kr=e(n(),1),ge(),Jt(),Yt(),i(),gr(),Oe(),Pe(),Ze(),Ue(),Er(),qr=a(),Jr=`./textures/nightloop-logo.png`,Yr=.98,Xr=.93,Zr=.395,Qr=.365,$r=.056,ei=.064,ti=.76,ni=.812,ri=.046,ii=.098,ai=.224,oi=Math.hypot(.215,.02),si=Math.atan2(.02,.215),ci=0,li=1,ui=2,di=3,V=4,fi=5,pi=6,mi=`#15161a`,hi=`#101115`,gi=`#0c0d10`,_i=`#202229`,vi=`#50555f`,yi=`#18191e`,bi=`#14151a`,xi=`#22242c`,Si=`#141518`,Ci=`#6d7178`,wi=`#26282e`,Ti=`#101114`,Ei=`#60646c`,Di=`#221814`,Oi=`#150f0d`,ki=`#2f231d`,Ai=`#16100d`,ji=`#211713`,Mi=xe.skin,Ni=[[-.062,.114,.086,.002,.005],[-.05,.12,.091,.002,.007],[-.024,.123,.094,.002,.009],[.015,.135,.104,.003,.014],[.085,.136,.102,.004,.013],[.165,.139,.101,.005,.011],[.245,.145,.101,.005,.01],[.325,.152,.098,.004,.01],[.392,.157,.09,.002,.011],[.432,.125,.076,0,.008],[.456,.066,.062,-.002,.004]],Pi=new E(1,0,0),Fi=new E(0,0,1),Ii=D.smoothstep,Li=e=>N(.62,.38,e),Ri=new C,zi=new C}));function Vi(e,t,n,r,i){let a=e,o=t,s=!1;for(let e=0;e<Wi;e++){let e=!1;for(let t=0;t<r.length;t++){let i=r[t];if(i.kind===`circle`){let t=a-i.x,r=o-i.z,c=i.r+n,l=t*t+r*r;if(l<c*c){let n=Math.sqrt(l);if(n<1e-5)a=i.x+c;else{let e=(c-n)/n;a+=t*e,o+=r*e}e=!0,s=!0}}else{let t=Math.cos(-i.rot),r=Math.sin(-i.rot),c=(a-i.x)*t-(o-i.z)*r,l=(a-i.x)*r+(o-i.z)*t,u=i.hw+n,d=i.hd+n;if(c>-u&&c<u&&l>-d&&l<d){let t=u-Math.abs(c),n=d-Math.abs(l),r=c,f=l;t<n?r=c>=0?u:-u:f=l>=0?d:-d;let p=Math.cos(i.rot),m=Math.sin(i.rot);a=i.x+(r*p-f*m),o=i.z+(r*m+f*p),e=!0,s=!0}}}if(!e)break}return a<i.minX+n&&(a=i.minX+n,s=!0),a>i.maxX-n&&(a=i.maxX-n,s=!0),o<i.minZ+n&&(o=i.minZ+n,s=!0),o>i.maxZ-n&&(o=i.maxZ-n,s=!0),{x:a,z:o,hit:s}}function Hi(e,t,n,r){return!(!Number.isFinite(e)||!Number.isFinite(t)||!Number.isFinite(n)||e<r.minX||e>r.maxX||n<r.minZ||n>r.maxZ||Math.abs(t)>400)}function Ui(e,t,n,r=.35){let i=e(t+r,n)-e(t-r,n),a=e(t,n+r)-e(t,n-r),o=-i/(2*r),s=-a/(2*r);return{nx:o,nz:s,steepness:Math.hypot(o,s)}}var Wi,Gi=t((()=>{Wi=3}));function Ki({spawn:e,avatar:t=`girl`,surface:n=`grass`,pose:r,frozen:i,onMove:a}){let c=(0,qi.useRef)(null),l=(0,qi.useRef)(0),u=(0,qi.useRef)(`idle`),d=(0,qi.useRef)(new s(0,0)),f=(0,qi.useRef)(0),p=(0,qi.useRef)(!0),m=(0,qi.useRef)(0),h=(0,qi.useRef)(0),g=(0,qi.useRef)(!1),_=(0,qi.useRef)(0),v=(0,qi.useRef)(k.movementResetEpoch),y=e.position[0],b=e.position[1],x=e.position[2],S=e.facing;return(0,qi.useEffect)(()=>{let e=Hi(y,b,x,k.bounds),t=e?y:0,n=e?x:0,r=k.sampleHeight(t,n);k.playerPos.set(t,Number.isFinite(r)?r:0,n),k.playerFacing=S,k.playerSpeed=0,k.camYaw=S+Math.PI,d.current.set(0,0),f.current=0,p.current=!0,l.current=0,v.current=k.movementResetEpoch,g.current=!0,c.current&&(c.current.position.copy(k.playerPos),c.current.rotation.y=S)},[y,b,x,S]),o((e,o)=>{let s=Math.min(o,.05),y=c.current;if(!y||!g.current)return;if(v.current!==k.movementResetEpoch){v.current=k.movementResetEpoch,d.current.set(0,0),f.current=0,p.current=!0,m.current=0,l.current=0,k.playerSpeed=0,k.playerRunning=!1;let e=k.sampleHeight(k.playerPos.x,k.playerPos.z);Number.isFinite(e)&&(k.playerPos.y=e),y.position.copy(k.playerPos),y.rotation.y=k.playerFacing}if(k.puppet){let e=k.puppet,t=k.playerPos,r=A.getState().phase===`playing`,i=0;for(let n=0,r=t.x,a=t.z;n<e.path.length;n++){let[t,o]=e.path[n];i+=Math.hypot(t-r,o-a),r=t,a=o}let a=r?Math.min(e.pace,.12+i*2.4):0;_.current=i>0?P(_.current,a,7,s):0;let o=_.current*s,c=e.facing;for(;o>0&&e.path.length;){let n=e.path[0][0]-t.x,r=e.path[0][1]-t.z,a=Math.hypot(n,r);if(a<=o){t.x+=n,t.z+=r,o-=a,e.path.shift();continue}t.x+=n/a*o,t.z+=r/a*o,o=0,!e.slide&&i>.14&&(c=Math.atan2(n,r))}t.y=k.sampleHeight(t.x,t.z),k.playerFacing=Ge(k.playerFacing,c,7,s);let f=k.playerFacing-e.facing;e.arrived=!e.path.length&&Math.abs(Math.atan2(Math.sin(f),Math.cos(f)))<.05;let p=e.slide?0:_.current;l.current=k.playerSpeed=p,k.playerRunning=!1,k.idleSeconds=0,d.current.set(0,0),m.current+=Cr(p)*s,m.current>=Math.PI&&(m.current-=Math.PI,Fe.footstep(n,.4)),y.position.copy(t),y.rotation.y=k.playerFacing,u.current=`idle`;return}_.current=0;let b=A.getState().phase,x=A.getState().dialogue,S=b===`playing`&&!x&&k.playerControlEnabled&&!i,C=0,ee=0,te=!1;if(S){let e=Se.moveX,t=Se.moveY;if(te=Se.run,e||t){let n=k.camYaw,r=-Math.sin(n),i=-Math.cos(n),a=-i,o=r;C=r*t+a*e,ee=i*t+o*e;let s=Math.hypot(C,ee);s>1e-4&&(C/=s,ee/=s)}}let ne=Number.isFinite(k.devSpeedMult)?We(k.devSpeedMult,.2,8):1,w=t===`rowan`&&(k.stormDecay>0||k.headwind>0)?Math.max(.62,1-j(k.stormDecay)*.16-j(k.headwind)*.22):1,re=C!==0||ee!==0,T=(te?Xi:Yi)*ne*w,ie=C*T,ae=ee*T,oe=re?Zi:Qi;d.current.x=P(d.current.x,ie,oe,s),d.current.y=P(d.current.y,ae,oe,s),!re&&d.current.lengthSq()<.0016&&d.current.set(0,0);let se=k.playerPos.x+d.current.x*s,ce=k.playerPos.z+d.current.y*s,E=Ui(k.sampleHeight,k.playerPos.x,k.playerPos.z),D=1,le=0,ue=Math.hypot(d.current.x,d.current.y);if(ue>.05&&(le=-(E.nx*(d.current.x/ue)+E.nz*(d.current.y/ue))),!k.devNoclip&&E.steepness>.25&&re){let e=-(E.nx*C+E.nz*ee);e>0&&(D=1-Math.min(.42,e*.5),se=k.playerPos.x+d.current.x*s*D,ce=k.playerPos.z+d.current.y*s*D)}let de=se,fe=ce;if(k.devNoclip)de=We(se,k.bounds.minX-250,k.bounds.maxX+250),fe=We(ce,k.bounds.minZ-250,k.bounds.maxZ+250);else{let e=Vi(se,ce,ea,k.colliders,k.bounds);if(e.hit){let t=e.x-k.playerPos.x,n=e.z-k.playerPos.z,r=Math.hypot(t,n);if(r>1e-5){let e=(d.current.x*t+d.current.y*n)/r;d.current.x=t/r*e,d.current.y=n/r*e}else d.current.multiplyScalar(.3)}de=e.x,fe=e.z}k.playerPos.x=de,k.playerPos.z=fe;let pe=k.sampleHeight(de,fe);if(Number.isFinite(pe)||(pe=k.playerPos.y),S&&p.current&&Se.jumpPressed&&(k.playerPos.y=Math.max(k.playerPos.y,pe),f.current=ta,p.current=!1,Fe.footstep(n,.16)),p.current){let e=pe-k.playerPos.y;k.playerPos.y=Math.abs(e)>1.2?pe:P(k.playerPos.y,pe,18,s)}else{f.current-=na*s;let e=k.playerPos.y+f.current*s;if(e<=pe){let e=j(Math.abs(f.current)/7.5);k.playerPos.y=pe,f.current=0,p.current=!0,m.current=0,Fe.footstep(n,.2+e*.45)}else k.playerPos.y=e}let me=Math.hypot(d.current.x,d.current.y)*D;if(k.playerSpeed=me,k.playerRunning=te&&me>.5,l.current=me,me>.12){let e=Math.atan2(d.current.x,d.current.y);k.playerFacing=Ge(k.playerFacing,e,$i,s)}if(y.position.copy(k.playerPos),y.rotation.y=k.playerFacing,u.current=r??(me>2.6?`run`:me>.12?`walk`:`idle`),me>.3?k.idleSeconds=0:k.idleSeconds+=s,k.chapterSeconds+=s,p.current&&me>.35&&!i){let e=Math.max(0,Math.min(.8,le)),t=Math.max(0,Math.min(.8,-le)),r=1-e*.06+t*.07;if(m.current+=Cr(me)*r*s,m.current>=Math.PI){m.current-=Math.PI,h.current=h.current+1&1;let r=h.current===0?.04:-.03,i=j(me/Xi+e*.22-t*.08+r);Fe.footstep(n,Math.max(.14,i))}}else m.current=0;a?.(k.playerPos)}),(0,Ji.jsx)(`group`,{ref:c,children:t===`rowan`?(0,Ji.jsx)(Gr,{speedRef:l,poseRef:u}):(0,Ji.jsx)(Tr,{speedRef:l,poseRef:u})})}var qi,Ji,Yi,Xi,Zi,Qi,$i,ea,ta,na,ra=t((()=>{qi=e(n(),1),ge(),i(),Er(),Bi(),Pe(),Me(),Ie(),Gi(),Ue(),Ne(),Ji=a(),Yi=2.15,Xi=4.05,Zi=7.5,Qi=10,$i=9,ea=.34,ta=4.7,na=13.5}));function ia(e,t,n,r,i){let a=2/Math.max(1e-4,r),o=a*i,s=1/(1+o+.48*o*o+.235*o*o*o),c=e-t,l=(n+a*c)*i,u=(n-a*l)*s;return[t+(c+l)*s,u]}function aa(e,t,n,r,i,a){[e.x,n.x]=ia(e.x,t.x,n.x,r,a),[e.y,n.y]=ia(e.y,t.y,n.y,i,a),[e.z,n.z]=ia(e.z,t.z,n.z,r,a)}function oa(){let{camera:e}=r(),t=(0,sa.useRef)(new E),n=(0,sa.useRef)(new E),i=(0,sa.useRef)(new E),a=(0,sa.useRef)(new E),s=(0,sa.useRef)(new E),c=(0,sa.useRef)(new E),l=(0,sa.useRef)(new E),u=(0,sa.useRef)(new E),d=(0,sa.useRef)(new E),f=(0,sa.useRef)(k.movementResetEpoch),p=(0,sa.useRef)(!1),m=(0,sa.useRef)(k.camDistance),h=(0,sa.useRef)(0),g=(0,sa.useRef)(0);return o((r,o)=>{let _=Math.min(o,.05),v=A.getState(),y=v.settings,b=e;if(en.update(_),v.phase===`playing`&&!v.dialogue&&!en.isActive()){let e=y.mouseSensitivity*ua;k.camYaw-=Se.lookX*e;let t=Se.lookY*e*(y.invertY?-1:1);k.camPitch=We(k.camPitch+t,ca,la)}let x=y.reduceCameraMotion||y.reduceMotion,S=k.camPitch,C=k.camYaw,ee=k.devCamDistanceOverride!==null&&Number.isFinite(k.devCamDistanceOverride)?We(k.devCamDistanceOverride,1.2,40):null,te=k.playerPos.y,ne=He(((ee??k.camDistanceTarget)-3.6)/1),w=He((te-3.5)/14.5),re=0;if(ne>.01){let e=k.playerPos.x-Math.sin(C)*12,t=k.playerPos.z-Math.cos(C)*12,n=k.sampleHeight(e,t);Number.isFinite(n)&&(re=He((te-n-2)/10))}let T=ne*j(w*.72+re*.45)*(x?.45:1);h.current=P(h.current,T,1.5,_);let ie=x?0:Math.min(.7,k.playerSpeed*.165);ma.set(Math.sin(k.playerFacing)*ie,0,Math.cos(k.playerFacing)*ie),aa(s.current,ma,c.current,.34,.34,_),ga.set(0,0,0);let ae=v.dialogue!==null,oe=v.prompt!==null;if(v.phase===`playing`&&!en.isActive()&&(ae||oe)){let e=k.playerPos.x,t=k.playerPos.z,n=Math.sin(k.playerFacing),r=Math.cos(k.playerFacing),i=1/0,a=0,o=0,s=0,c=!1;for(let l of k.interactables.values()){if(!ae&&l.enabled&&!l.enabled())continue;let u=l.position[0]-e,d=l.position[2]-t,f=Math.hypot(u,d);if(f>(ae?l.radius*1.35+1:l.radius))continue;let p=f*(1.35-j(f>.001?u/f*n+d/f*r:1)*.45)+(l.priority??0);if(p<i){i=p,a=l.position[0];let e=k.sampleHeight(l.position[0],l.position[2]);o=Number.isFinite(e)?Math.max(l.position[1],e+.95):l.position[1]+.95,s=l.position[2],c=!0}}if(c){let n=k.playerPos.y+k.camLookHeight;ga.set(a-e,o-n,s-t);let r=ae?x?.2:.34:x?.08:.14,i=ae?1.15:.5;ga.multiplyScalar(r),ga.lengthSq()>i*i&&ga.setLength(i)}}aa(l.current,ga,u.current,.3,.3,_);let se=h.current*.42;pa.set(k.playerPos.x+s.current.x+l.current.x,k.playerPos.y+k.camLookHeight+se+l.current.y,k.playerPos.z+s.current.z+l.current.z);let ce=k.playerRunning&&!x?.36:0,E=ae&&!x&&ne>.2?.42:0,D=h.current*2.15,le=ee??Math.max(2.2,k.camDistanceTarget+D-ce-E);k.camDistance=P(k.camDistance,le,2.4,_);let ue=Math.cos(S)*k.camDistance,de=.35*Math.min(1,k.camDistance/5);fa.set(pa.x+Math.sin(C)*ue,pa.y+Math.sin(S)*k.camDistance+de,pa.z+Math.cos(C)*ue);let fe=k.camDistance;ha.copy(fa).sub(pa);let pe=ha.length();if(pe>.001){ha.divideScalar(pe);for(let e=1;e<=10;e++){let t=pe*e/10;ma.copy(pa).addScaledVector(ha,t);let n=k.sampleHeight(ma.x,ma.z),r=Number.isFinite(n)&&ma.y<n+.55;if(!r&&!k.devNoclip)for(let e=0;e<k.colliders.length;e++){let t=k.colliders[e];if(!t.noCam)if(t.kind===`circle`){let e=ma.x-t.x,n=ma.z-t.z;if(e*e+n*n<(t.r+.3)*(t.r+.3)){r=!0;break}}else{let e=Math.cos(-t.rot),n=Math.sin(-t.rot),i=(ma.x-t.x)*e-(ma.z-t.z)*n,a=(ma.x-t.x)*n+(ma.z-t.z)*e;if(Math.abs(i)<t.hw+.3&&Math.abs(a)<t.hd+.3){r=!0;break}}}if(r){fe=Math.max(Math.min(2,k.camDistance),t-pe/10);break}}}let me=fe<k.camDistance-.05;fe<k.camDistance&&(m.current=Math.min(m.current,fe)),m.current=P(m.current,Math.min(fe,k.camDistance),4.2,_);let O=Math.cos(S)*m.current,he=.35*Math.min(1,m.current/5);fa.set(pa.x+Math.sin(C)*O,pa.y+Math.sin(S)*m.current+he,pa.z+Math.cos(C)*O);let ge=k.sampleHeight(fa.x,fa.z);Number.isFinite(ge)&&fa.y<ge+.5&&(fa.y=ge+.5);let _e=p.current&&k.playerPos.distanceToSquared(d.current)>9;if(d.current.copy(k.playerPos),f.current!==k.movementResetEpoch&&(f.current=k.movementResetEpoch,n.current.set(0,0,0),a.current.set(0,0,0),c.current.set(0,0,0),u.current.set(0,0,0)),!p.current||_e)t.current.copy(fa),i.current.copy(pa),n.current.set(0,0,0),a.current.set(0,0,0),s.current.set(0,0,0),c.current.set(0,0,0),l.current.set(0,0,0),u.current.set(0,0,0),h.current=T,p.current=!0;else{let e=me?.08:x?.13:.22,r=x?.1:.16;aa(t.current,fa,n.current,e,e*1.18,_),aa(i.current,pa,a.current,r,r,_)}if(_a.copy(t.current),!x&&!en.isActive()){g.current+=_;let e=j(1-k.playerSpeed/2.2),t=g.current,n=(Math.sin(t*1.15)*.02+Math.sin(t*.52+1.1)*.01)*e,r=Math.sin(t*.72+.6)*.015*e;_a.x+=Math.cos(C)*r,_a.z-=Math.sin(C)*r,_a.y+=n;let i=k.sampleHeight(_a.x,_a.z);Number.isFinite(i)&&_a.y<i+.5&&(_a.y=i+.5)}let ve=da+(x?0:h.current*6),ye=We(ve+(Number.isFinite(k.devFovOffset)?We(k.devFovOffset,-25,35):0),25,105),be=en.blend;if(be>.001){b.position.lerpVectors(_a,en.pos,be),ma.lerpVectors(i.current,en.look,be),b.lookAt(ma);let e=en.fov??ve,t=P(b.fov,ye+(e-ye)*be,6,_);Math.abs(b.fov-t)>.005&&(b.fov=t,b.updateProjectionMatrix())}else b.position.copy(_a),b.lookAt(i.current),Math.abs(b.fov-ye)>.01&&(b.fov=P(b.fov,ye,3.2,_),b.updateProjectionMatrix())}),null}var sa,ca,la,ua,da,fa,pa,ma,ha,ga,_a,va=t((()=>{sa=e(n(),1),ge(),i(),Pe(),Me(),Ie(),tn(),Ue(),ca=-.42,la=1.02,ua=.0022,da=55,fa=new E,pa=new E,ma=new E,ha=new E,ga=new E,_a=new E}));function ya({height:e,bounds:t}){let{minX:n,maxX:r,minZ:i,maxZ:a}=t;return(0,ka.useLayoutEffect)(()=>(Lt(),k.resetChapter(),k.sampleHeight=e,k.bounds={minX:n,maxX:r,minZ:i,maxZ:a},k.colliders=[],k.interactables.clear(),()=>{k.resetChapter(),k.colliders=[],k.interactables.clear(),k.sampleHeight=()=>0}),[e,n,r,i,a]),null}function ba(){return o(()=>{!k.playerControlEnabled&&k.controlHolds.size===0&&(k.playerControlEnabled=!0)}),null}function xa({seconds:e=1.4,holdSeconds:t=.35}){let n=(0,ka.useRef)(0),r=(0,ka.useRef)(!1);return(0,ka.useLayoutEffect)(()=>{n.current=0,r.current=!1,A.getState().setFade(1)},[]),o((i,a)=>{if(r.current||(n.current+=Math.min(a,.05),n.current<=t))return;if(e<=0){r.current=!0,A.getState().setFade(0);return}let o=Math.min(1,(n.current-t)/e),s=o*o*(3-2*o);A.getState().setFade(1-s),o>=1&&(r.current=!0)}),null}function Sa({chapter:e}){let t=(0,ka.useRef)(!1),n=(0,ka.useRef)(null),r=(0,ka.useRef)(0);return o(()=>{if(t.current)return;let i=Ee[e];if(!i)return;let a=k.objective;if(!a)return;if(!n.current){if(k.playerSpeed<.4)return;n.current={x:k.playerPos.x,z:k.playerPos.z},r.current=Math.hypot(a.x-k.playerPos.x,a.z-k.playerPos.z),r.current<8&&(n.current=null);return}if(1-Math.hypot(a.x-k.playerPos.x,a.z-k.playerPos.z)/r.current<.5)return;let o=A.getState();o.phase!==`playing`||o.dialogue||o.cinematic||(t.current=!0,o.showWhisper(i,`love`))}),null}function Ca({every:e=12}){let t=(0,ka.useRef)(0),n=(0,ka.useRef)(new E);return o((r,i)=>{let a=A.getState();a.phase!==`playing`||a.cinematic||(t.current+=i,!(t.current<e)&&(t.current=0,!(n.current.distanceTo(k.playerPos)<3)&&(n.current.copy(k.playerPos),a.setCheckpoint([k.playerPos.x,k.playerPos.y,k.playerPos.z],k.playerFacing),a.persist())))}),null}function wa({distance:e=5.2,lookHeight:t=.82}){return o((n,r)=>{k.camDistanceTarget=e,k.camLookHeight=P(k.camLookHeight,t,3,r)}),null}function Ta({chapter:e,palette:t,height:n,bounds:r,spawn:i,ambience:a,music:o,stars:s=0,wind:c=1,surface:l=`grass`,withCharacter:u=!0,avatar:d=`girl`,guideAfter:f=16,guideColor:p,shadowRadius:m=34,mist:h=1,mistColor:g,mistHeight:_=1.1,fogLayer:v=14,fogGround:y=.72,volumetricLight:b=.085,volumetricColor:x,fadeIn:S=1.4,fadeHold:C=.35,children:ee}){let te=(0,ka.useRef)(null);if(!te.current){let t=A.getState().save.checkpoint;te.current=t&&t.chapter===e?{position:t.position,facing:t.facing}:i}let ne=te.current;return(0,ka.useEffect)(()=>{Fe.ambience(a),Fe.music(o)},[a,o]),(0,ka.useEffect)(()=>()=>{en.cancel(),A.getState().setNarration(null),k.puppet=null,k.posing=null;for(let e of[...k.controlHolds])e!==`transition`&&k.holdControl(e,!1)},[e]),(0,Aa.jsxs)(Aa.Fragment,{children:[(0,Aa.jsx)(ya,{height:n,bounds:r}),(0,Aa.jsx)(xa,{seconds:S,holdSeconds:C}),(0,Aa.jsx)(Mt,{strength:c}),(0,Aa.jsx)(Gt,{palette:t,stars:s}),(0,Aa.jsx)(zt,{palette:t,shadowRadius:m,fogLayer:v,fogGround:y}),h>0?(0,Aa.jsx)(Ut,{count:Math.round(32*h),color:g??t.fog,opacity:.14*Math.min(1.5,h),height:_,moonDir:t.sunDir,moonColor:t.sun}):null,b>0?(0,Aa.jsx)(Wt,{color:x??t.sun,opacity:b,count:6,slant:t.sunDir[0]*.22}):null,ee,u?(0,Aa.jsx)(Ki,{spawn:ne,surface:l,avatar:d}):null,(0,Aa.jsx)(oa,{}),(0,Aa.jsx)(ba,{}),(0,Aa.jsx)(ke,{}),f>0?(0,Aa.jsx)(Je,{after:f,color:p??t.accentWarm}):null,(0,Aa.jsx)(Sa,{chapter:e}),(0,Aa.jsx)(Ca,{})]})}function Ea(e,t){(0,ka.useEffect)(()=>(k.objective=e?new E(...e):null,k.objectiveLabel=e?t??null:null,()=>{k.objective=null,k.objectiveLabel=null}),[e?.[0],e?.[1],e?.[2],t])}function Da({position:e,radius:t,onEnter:n,enabled:r=!0,once:i=!0,cooldown:a=2.5}){let s=(0,ka.useRef)(!1),c=(0,ka.useRef)(!0),l=(0,ka.useRef)(0),u=(0,ka.useRef)(n);return u.current=n,o((n,o)=>{if(!r||i&&s.current)return;let d=k.playerPos.x-e[0],f=k.playerPos.z-e[2];if(!(d*d+f*f<=t*t)){l.current>0?l.current-=Math.min(o,.05):c.current=!0;return}if(!c.current)return;let p=A.getState();p.phase!==`playing`||p.cinematic||p.dialogue||(s.current=!0,c.current=!1,l.current=a,u.current())}),null}function Oa(e,t=.4){let n=(0,ka.useRef)(e);n.current=e,(0,ka.useEffect)(()=>{let e=setTimeout(()=>n.current(),t*1e3);return()=>clearTimeout(e)},[t])}var ka,Aa,ja=t((()=>{ka=e(n(),1),ge(),i(),Pe(),Ie(),Ne(),Vt(),St(),wt(),ra(),va(),Ae(),Ke(),tn(),ye(),Ue(),Aa=a()}));function Ma(e,t,n){let r=1/0,i=-1/0,a=1/0,o=-1/0;for(let t of e)for(let e=0;e<t.length;e++){let[n,s]=t[e];n<r&&(r=n),n>i&&(i=n),s<a&&(a=s),s>o&&(o=s)}Number.isFinite(r)?(r=Math.min(r,t.x-t.radius),i=Math.max(i,t.x+t.radius),a=Math.min(a,t.z-t.radius),o=Math.max(o,t.z+t.radius)):(r=-200*n,i=200*n,a=-180*n,o=190*n);let s=(r+i)*.5,c=(a+o)*.5;return{minX:r,maxX:i,minZ:a,maxZ:o,cx:s,cz:c,spanX:Math.max(40,i-r),spanZ:Math.max(40,o-a)}}function Na(e,t){let n=[];for(let r=0;r<e.length;r++){let i=e[r];if(i.length<2)continue;let a=0;for(let e=0;e<i.length-1;e++)a+=Math.hypot(i[e+1][0]-i[e][0],i[e+1][1]-i[e][1]);if(a<1e-4)continue;let o=0;for(let e=0;e<i.length-1;e++){let[s,c]=i[e],[l,u]=i[e+1],d=l-s,f=u-c,p=Math.hypot(d,f);if(p<1e-4)continue;let m=d/p,h=f/p,g=-h,_=m,v=Math.max(1,Math.round(p/t));for(let e=0;e<v;e++){let t=(e+.5)/v;n.push({x:s+d*t,z:c+f*t,tx:m,tz:h,nx:g,nz:_,trailIndex:r,t:(o+p*t)/a})}o+=p}}return n}function Pa(e,t,n){let r=[],i=3.2,a=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];for(let o=e.minX-12;o<=e.maxX+12;o+=i)for(let s=e.minZ-12;s<=e.maxZ+12;s+=i){if(t(o,s))continue;let e=!1;for(let n=0;n<a.length;n++){let[r,i]=a[n];if(t(o+r*3.8,s+i*3.8)||t(o+r*6.8,s+i*6.8)){e=!0;break}}if(!e)continue;let i=n(o,s);Number.isFinite(i)&&r.push({x:o,z:s})}return r}function Fa(e,t,n,r){let i=.85,a=e(t-i,n),o=e(t+i,n),s=e(t,n-i),c=e(t,n+i),l=Number.isFinite(o-a)?(o-a)/(2*i):0,u=Number.isFinite(c-s)?(c-s)/(2*i):0;return r.set(-l,1,-u).normalize()}function Ia(e,t,n,r,i=r){let a=e(t,n);if(!Number.isFinite(a))return 1/0;let o=a,s=a,c=[[-r,-i],[r,-i],[-r,i],[r,i],[-r,0],[r,0],[0,-i],[0,i]];for(let r=0;r<c.length;r++){let[i,a]=c[r],l=e(t+i,n+a);if(!Number.isFinite(l))return 1/0;l<o&&(o=l),l>s&&(s=l)}return s-o}function La(e){let t=new ue,n=[],r=[],i=[],a=[],o=[],s=0;for(let t of e){let e=t.attributes.position,c=t.attributes.normal,l=t.attributes.uv,u=t.attributes.color;n.push(e.array),r.push(c.array),i.push(l.array),a.push(u.array);let d=t.index;if(d)for(let e=0;e<d.count;e++)o.push(d.getX(e)+s);else for(let t=0;t<e.count;t++)o.push(t+s);s+=e.count}let c=e=>{let t=e.reduce((e,t)=>e+t.length,0),n=new Float32Array(t),r=0;for(let t of e)n.set(t,r),r+=t.length;return n};return t.setAttribute(`position`,new l(c(n),3)),t.setAttribute(`normal`,new l(c(r),3)),t.setAttribute(`uv`,new l(c(i),2)),t.setAttribute(`color`,new l(c(a),3)),t.setIndex(o),t.computeBoundingBox(),t.computeBoundingSphere(),t}function Ra(){let e=Le(9417),t=[],n=new S(`#5a6732`),r=new S(`#9fa24c`),i=new S(`#e2c16a`),a=new S(`#cf8e46`),o=new S(`#949048`),s=new S(`#dec06d`),c=new S(`#faf0c8`),u=new S,f=(e,t,n)=>{let r=e.attributes.position,i=new Float32Array(r.count*3);for(let e=0;e<r.count;e++)t(j(r.getY(e)/n),u),i[e*3]=u.r,i[e*3+1]=u.g,i[e*3+2]=u.b;e.setAttribute(`color`,new l(i,3))};for(let o=0;o<10;o++){let s=o>=6,c=s?.62+e()*.2:.8+e()*.22,l=s?.072+e()*.024:.044+e()*.02,u=s?.34+e()*.18:.18+e()*.18,p=o/10*Math.PI*2+(e()-.5)*.42,m=Math.cos(p)*(.04+e()*.075),h=Math.sin(p)*(.04+e()*.075),g=new d(l,c,1,4);g.translate(0,c*.5,0),f(g,(e,t)=>{e<.55?t.copy(n).lerp(r,e/.55):t.copy(r).lerp(s?a:i,(e-.55)/.45)},c);let _=g.attributes.position;for(let e=0;e<_.count;e++){let t=_.getY(e),n=j(t/c),r=Math.max(0,1-n**.86)*(1+(1-n)*.24);_.setX(e,_.getX(e)*r),_.setZ(e,_.getZ(e)+n**1.72*u);let i=Math.max(0,n-.55)/.45;_.setY(e,t-i*i*u*(s?.24:.12))}g.computeVertexNormals(),g.rotateY(p),g.translate(m,0,h),t.push(g)}let p=e()*Math.PI*2;for(let r=0;r<2;r++){let i=r===0?1.03:1.12,a=.21+r*.07,l=p+r*2.55+(e()-.5)*.45,u=Math.cos(l)*.03,m=Math.sin(l)*.03,h=new d(.022,i,1,4);h.translate(0,i*.5,0),f(h,(e,t)=>{t.copy(n).lerp(o,Math.min(1,e*1.35))},i);let g=h.attributes.position;for(let e=0;e<g.count;e++){let t=g.getY(e),n=j(t/i),r=Math.max(0,n-.62)/.38;g.setX(e,g.getX(e)*(1-n*.35)),g.setZ(e,n**1.7*a),g.setY(e,t-r*r*a*.12)}h.computeVertexNormals(),h.rotateY(l),h.translate(u,0,m),t.push(h);let _=.65*i,v=1.05*i-_;for(let e=0;e<2;e++){let n=new d(.105,v,1,4);n.translate(0,_+v*.5,0),f(n,(e,t)=>{let n=j((e*i-_)/v);t.copy(s).lerp(c,n)},i);let r=n.attributes.position;for(let t=0;t<r.count;t++){let n=r.getY(t),o=j((n-_)/v),s=Math.sin(o**.72*Math.PI),c=j(n/i),l=c**1.7*a,u=Math.max(0,c-.62)/.38,d=n-u*u*a*.12,f=r.getX(t)*(.14+.86*s);e===0?r.setXYZ(t,f,d,l):r.setXYZ(t,0,d,l+f)}n.computeVertexNormals(),n.rotateY(l),n.translate(u,0,m),t.push(n)}}let m=La(t);for(let e of t)e.dispose();return m}function za(){let e=new se(.45,.52,1,16,1);e.translate(0,.5,0);let t=e.attributes.position;for(let e=0;e<t.count;e++){let n=t.getX(e),r=t.getY(e),i=t.getZ(e),a=Math.atan2(i,n),o=1+Math.sin(a*3+.7)*.06+Math.cos(a*5-.4)*.04;t.setX(e,n*o),t.setZ(e,i*o),r>.5&&Math.hypot(n,i)<.1&&t.setY(e,1.18)}return e.computeVertexNormals(),e}function Ba(){let e=new f(.5,16);e.rotateX(-Math.PI/2);let t=e.attributes.position,n=new Float32Array(t.count*3),r=new S(`#7f5940`),i=new S(`#c89c78`),a=new S(`#d9b98c`),o=new S;for(let e=0;e<t.count;e++){let s=t.getX(e),c=t.getZ(e),l=Math.hypot(s,c),u=Math.atan2(c,s),d=l>.01?1+Math.sin(u*3+.4)*.12+Math.cos(u*5-1.1)*.08:1;t.setX(e,s*d),t.setZ(e,c*d);let f=.5+.5*Math.sin(u*7+l*9);l<.05?o.copy(r):o.copy(i).lerp(a,f*.65),n[e*3]=o.r,n[e*3+1]=o.g,n[e*3+2]=o.b}return e.setAttribute(`color`,new l(n,3)),e.computeVertexNormals(),e}var H,U,Va,Ha,Ua,Wa,Ga,Ka,qa,Ja,Ya,Xa,Za,Qa,$a,eo,to=t((()=>{H=e(n(),1),ge(),St(),ze(),Pe(),Ze(),Ue(),U=a(),Va=[`#8c9744`,`#9ca34b`,`#cda54f`,`#d8b662`,`#b8743d`,`#c68c44`,`#7e8a40`,`#dfbf6c`],Ha=[`#36261b`,`#3e2c1f`,`#2f2118`,`#433022`],Ua=[`#8f4321`,`#ab6e29`,`#7d3120`,`#9b5825`,`#6e4e2a`],Wa=[`#466b32`,`#567c3b`,`#3d5e2b`,`#658843`],Ga=[`#d93228`,`#f0b234`,`#f6efe4`,`#985cc8`,`#e66c3a`],Ka=[`#e8b338`,`#f2cb46`,`#9b6bc8`,`#c880d8`,`#d46238`],qa=new E(0,1,0),Ja=new E,Ya=new C,Xa=new C,Za=class{cellSize;buckets=new Map;constructor(e){this.cellSize=e}key(e,t){return(e+2048)*4096+(t+2048)}add(e,t){let n=Math.floor(e/this.cellSize),r=Math.floor(t/this.cellSize),i=this.key(n,r),a=this.buckets.get(i);a||(a=[],this.buckets.set(i,a)),a.push({x:e,z:t})}hasWithin(e,t,n){let r=n*n,i=Math.ceil(n/this.cellSize),a=Math.floor(e/this.cellSize),o=Math.floor(t/this.cellSize);for(let n=-i;n<=i;n++)for(let s=-i;s<=i;s++){let i=this.buckets.get(this.key(a+n,o+s));if(i)for(let n=0;n<i.length;n++){let a=i[n],o=a.x-e,s=a.z-t;if(o*o+s*s<=r)return!0}}return!1}},Qa=(0,H.memo)(function({tufts:e,foliage:t}){let n=t<=0?0:j(t)**.42,r=(0,H.useMemo)(()=>{if(n>=.999)return e;let t=Math.round(e.length*n);if(t<=0)return[];let r=e.length/t;return Array.from({length:t},(t,n)=>e[Math.floor(n*r)])},[e,n]),i=(0,H.useRef)(null),a=(0,H.useMemo)(()=>Ra(),[]);(0,H.useLayoutEffect)(()=>()=>a.dispose(),[a]);let o=(0,H.useMemo)(()=>{let e=new fe({color:`#ffffff`,roughness:.88,metalness:0,side:2,vertexColors:!0});return e.onBeforeCompile=e=>{e.uniforms.uTime=gt.uTime,e.uniforms.uWind=gt.uWind,e.uniforms.uFogFloor=qe.uFogFloor,e.uniforms.uFogLayer=qe.uFogLayer,e.uniforms.uFogGround=qe.uFogGround,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
           uniform float uTime;
           uniform float uWind;
           varying vec3 vTgWorld;
           varying float vTgTip;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
           {
             #ifdef USE_INSTANCING
               vec3 tgOrigin = instanceMatrix[3].xyz;
             #else
               vec3 tgOrigin = vec3( modelMatrix[3].xyz );
             #endif
             float tgH = max( transformed.y, 0.0 );
             float tgBend = pow( clamp( tgH / 1.15, 0.0, 1.0 ), 1.6 );
             float tgPhase = tgOrigin.x * 0.31 + tgOrigin.z * 0.27;
             float tgFront = dot( tgOrigin.xz, vec2( 0.105, 0.082 ) ) - uTime * 1.15;
             float tgWave = 0.5 + 0.5 * sin( tgFront );
             tgWave *= tgWave;
             float tgCross = sin( dot( tgOrigin.xz, vec2( -0.072, 0.12 ) ) - uTime * 0.58 );
             float tgFlutter = sin( uTime * 2.45 + tgPhase * 2.1 + tgH * 1.7 ) * 0.24;
             float tgGust = ( 0.34 + 0.92 * tgWave ) * ( 0.72 + 0.28 * tgCross ) + tgFlutter;
             float tgAmp = 0.17 * uWind * tgBend * tgH;
             transformed.x += tgGust * tgAmp * 0.88;
             transformed.z += ( tgGust * 0.52 + cos( uTime * 0.96 + tgPhase * 1.4 ) * 0.26 ) * tgAmp;
             transformed.y -= abs( tgGust * tgAmp ) * 0.14;
             vTgTip = clamp( tgH / 1.1, 0.0, 1.0 );
           }`).replace(`#include <worldpos_vertex>`,`#include <worldpos_vertex>
           vec4 tgW = vec4( transformed, 1.0 );
           #ifdef USE_INSTANCING
             tgW = instanceMatrix * tgW;
           #endif
           tgW = modelMatrix * tgW;
           vTgWorld = tgW.xyz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
           uniform float uFogFloor;
           uniform float uFogLayer;
           uniform float uFogGround;
           varying vec3 vTgWorld;
           varying float vTgTip;`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
           {
             // Subtle warm backlit golden-hour sheen on sunlit plume tips
             vec3 tgV = normalize( cameraPosition - vTgWorld );
             vec3 tgN = normalize( transformNormalByInverseViewMatrix( nonPerturbedNormal, viewMatrix ) );
             float tgFres = pow( 1.0 - clamp( dot( tgN, tgV ), 0.0, 1.0 ), 2.6 );
             float tgFade = 1.0 - smoothstep( 18.0, 68.0, length( cameraPosition - vTgWorld ) );
             gl_FragColor.rgb += vec3( 1.0, 0.86, 0.58 ) * tgFres * ( 0.14 + 0.28 * vTgTip ) * tgFade;
           }`).replace(`#include <fog_fragment>`,`#ifdef USE_FOG
             #ifdef FOG_EXP2
               float sbFog = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
             #else
               float sbFog = smoothstep( fogNear, fogFar, vFogDepth );
             #endif
             float sbAlt = clamp( ( vTgWorld.y - uFogFloor ) / max( uFogLayer, 0.001 ), 0.0, 1.0 );
             float sbLayer = exp( -sbAlt * 2.6 );
             sbFog = clamp(
               sbFog * mix( 1.0 - uFogGround * 0.5, 1.0, sbLayer )
                 + ( 1.0 - sbFog ) * sbFog * sbLayer * uFogGround * 2.0,
               0.0, 1.0
             );
             gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, sbFog );
           #endif`)},e.customProgramCacheKey=()=>`park-trail-tall-grass-v2`,e},[]);return(0,H.useLayoutEffect)(()=>()=>o.dispose(),[o]),(0,H.useLayoutEffect)(()=>{let e=i.current;if(!e||r.length===0)return;let t=new p,n=new S;for(let i=0;i<r.length;i++){let a=r[i];t.position.set(a.x,a.y-.04,a.z),t.rotation.set(a.tiltX,a.rotY,a.tiltZ),t.scale.set(a.scaleW,a.scaleH,a.scaleW),t.updateMatrix(),e.setMatrixAt(i,t.matrix),e.setColorAt(i,n.set(a.color))}e.instanceMatrix.setUsage(ie),e.instanceMatrix.needsUpdate=!0,e.instanceColor&&(e.instanceColor.needsUpdate=!0),e.computeBoundingBox(),e.computeBoundingSphere(),e.boundingSphere&&(e.boundingSphere.radius+=1.6)},[r]),r.length===0?null:(0,U.jsx)(`instancedMesh`,{ref:i,args:[void 0,void 0,r.length],geometry:a,material:o,receiveShadow:!0,castShadow:!1})}),$a=(0,H.memo)(function({mulchBeds:e,leafLitters:t,bollards:n,receptacles:r,ornaments:i,height:a}){let o=(0,H.useRef)(null),s=(0,H.useRef)(null),c=(0,H.useRef)(null),l=(0,H.useRef)(null),u=(0,H.useRef)(null),d=(0,H.useRef)(null),f=(0,H.useRef)(null),m=(0,H.useRef)(null),h=(0,H.useRef)(a);h.current=a;let g=(0,H.useMemo)(()=>za(),[]),_=(0,H.useMemo)(()=>Ba(),[]),v=(0,H.useMemo)(()=>({mulch:F({color:`#ffffff`,roughness:.98,rim:.08,gradient:.22}).clone(),leaf:new fe({color:`#ffffff`,roughness:.96,metalness:0,vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),bollardPost:F({color:`#ffffff`,roughness:.92,rim:.18,gradient:.24}).clone(),bollardBand:F({color:`#ffffff`,roughness:.55,metalness:.15,rim:.35}).clone(),binBody:F({color:`#213b2c`,roughness:.72,metalness:.14,rim:.24}).clone(),binHood:F({color:`#172b20`,roughness:.65,metalness:.18,rim:.26}).clone(),ornFoliage:F({color:`#ffffff`,roughness:.9,rim:.26,gradient:.28}).clone(),ornBloom:F({color:`#ffffff`,roughness:.76,rim:.38,gradient:.16}).clone()}),[]);return(0,H.useLayoutEffect)(()=>()=>{g.dispose(),_.dispose(),Object.values(v).forEach(e=>e.dispose())},[g,_,v]),(0,H.useLayoutEffect)(()=>{let a=h.current,g=new p,_=new S,v=e=>{e&&(e.instanceMatrix.setUsage(ie),e.instanceMatrix.needsUpdate=!0,e.instanceColor&&(e.instanceColor.needsUpdate=!0),e.computeBoundingBox(),e.computeBoundingSphere())};if(o.current&&e.length>0){let t=o.current;for(let n=0;n<e.length;n++){let r=e[n];g.position.set(r.x,r.y-.015,r.z),r.slopeAlign?(Fa(a,r.x,r.z,Ja),Ya.setFromUnitVectors(qa,Ja),Xa.setFromAxisAngle(qa,r.rotY),g.quaternion.copy(Ya).multiply(Xa)):g.rotation.set(0,r.rotY,0),g.scale.set(r.rx*2,r.ry,r.rz*2),g.updateMatrix(),t.setMatrixAt(n,g.matrix),t.setColorAt(n,_.set(r.color))}v(t)}if(s.current&&t.length>0){let e=s.current;for(let n=0;n<t.length;n++){let r=t[n];g.position.set(r.x,r.y+.022,r.z),Fa(a,r.x,r.z,Ja),Ya.setFromUnitVectors(qa,Ja),Xa.setFromAxisAngle(qa,r.rotY),g.quaternion.copy(Ya).multiply(Xa),g.scale.set(r.rx*2,1,r.rz*2),g.updateMatrix(),e.setMatrixAt(n,g.matrix),e.setColorAt(n,_.set(r.color))}v(e)}let y=[];if(c.current&&l.current&&n.length>0){let e=c.current,t=l.current;for(let r=0;r<n.length;r++){let i=n[r];g.position.set(i.x,i.y+.44,i.z),g.rotation.set(0,i.rotY,0),g.scale.set(.15,.92,.15),g.updateMatrix(),e.setMatrixAt(r,g.matrix),_.set(`#5c422d`).multiplyScalar(i.shade),e.setColorAt(r,_),g.position.set(i.x,i.y+.76,i.z),g.rotation.set(0,i.rotY,0),g.scale.set(.165,.1,.165),g.updateMatrix(),t.setMatrixAt(r,g.matrix),t.setColorAt(r,_.set(i.markerColor)),y.push({kind:`circle`,x:i.x,z:i.z,r:.18,noCam:!0})}v(e),v(t)}if(u.current&&d.current&&r.length>0){let e=u.current,t=d.current;for(let n=0;n<r.length;n++){let i=r[n];g.position.set(i.x,i.y+.46,i.z),g.rotation.set(0,i.rotY,0),g.scale.set(.52,.92,.52),g.updateMatrix(),e.setMatrixAt(n,g.matrix),g.position.set(i.x,i.y+.99,i.z),g.rotation.set(.12,i.rotY,0),g.scale.set(.56,.18,.56),g.updateMatrix(),t.setMatrixAt(n,g.matrix),y.push({kind:`circle`,x:i.x,z:i.z,r:.36,noCam:!0})}v(e),v(t)}if(f.current&&m.current&&i.length>0){let e=f.current,t=m.current;for(let n=0;n<i.length;n++){let r=i[n];g.position.set(r.x,r.y+.16*r.scale,r.z),g.rotation.set(0,r.rotY,0),g.scale.set(.62*r.scale,.36*r.scale,.58*r.scale),g.updateMatrix(),e.setMatrixAt(n,g.matrix),e.setColorAt(n,_.set(r.foliageColor)),g.position.set(r.x+Math.sin(r.rotY)*.06*r.scale,r.y+.34*r.scale,r.z+Math.cos(r.rotY)*.06*r.scale),g.rotation.set(.1,r.rotY*1.4,0),g.scale.set(.32*r.scale,.25*r.scale,.3*r.scale),g.updateMatrix(),t.setMatrixAt(n,g.matrix),t.setColorAt(n,_.set(r.bloomColor))}v(e),v(t)}if(y.length>0)return k.colliders.push(...y),()=>{k.colliders=k.colliders.filter(e=>!y.includes(e))}},[e,t,n,r,i]),(0,U.jsxs)(`group`,{children:[e.length>0&&(0,U.jsx)(`instancedMesh`,{ref:o,args:[void 0,void 0,e.length],geometry:g,material:v.mulch,receiveShadow:!0,castShadow:!1}),t.length>0&&(0,U.jsx)(`instancedMesh`,{ref:s,args:[void 0,void 0,t.length],geometry:_,material:v.leaf,receiveShadow:!0,castShadow:!1}),n.length>0&&(0,U.jsxs)(U.Fragment,{children:[(0,U.jsx)(`instancedMesh`,{ref:c,args:[void 0,void 0,n.length],geometry:M.softBox(.14),material:v.bollardPost,castShadow:!0,receiveShadow:!0}),(0,U.jsx)(`instancedMesh`,{ref:l,args:[void 0,void 0,n.length],geometry:M.box(),material:v.bollardBand,castShadow:!1,receiveShadow:!0})]}),r.length>0&&(0,U.jsxs)(U.Fragment,{children:[(0,U.jsx)(`instancedMesh`,{ref:u,args:[void 0,void 0,r.length],geometry:M.softBox(.08),material:v.binBody,castShadow:!0,receiveShadow:!0}),(0,U.jsx)(`instancedMesh`,{ref:d,args:[void 0,void 0,r.length],geometry:M.softBox(.08),material:v.binHood,castShadow:!0,receiveShadow:!0})]}),i.length>0&&(0,U.jsxs)(U.Fragment,{children:[(0,U.jsx)(`instancedMesh`,{ref:f,args:[void 0,void 0,i.length],geometry:M.blob(),material:v.ornFoliage,castShadow:!1,receiveShadow:!0}),(0,U.jsx)(`instancedMesh`,{ref:m,args:[void 0,void 0,i.length],geometry:M.blob(),material:v.ornBloom,castShadow:!1,receiveShadow:!0})]})]})}),eo=(0,H.memo)(function({palette:e,trails:t,height:n,onParkPath:r,inWaterOrShore:i,inHardscapeZone:a,mainGate:o,gateArchX:s,volleyballPos:c,pavilionPos:l,clockPos:u,gazeboPos:d,playgroundPos:f,sprayParkPos:p,hill:m,canopyPalette:h,scale:g=.68}){let{foliage:_}=Be().profile,v=(0,H.useRef)({height:n,onParkPath:r,inWaterOrShore:i,inHardscapeZone:a,trails:t});v.current={height:n,onParkPath:r,inWaterOrShore:i,inHardscapeZone:a,trails:t};let y=(0,H.useMemo)(()=>t.map(e=>{let t=e[0],n=e[e.length-1];return`${e.length}:${t?`${t[0].toFixed(1)},${t[1].toFixed(1)}`:``}:${n?`${n[0].toFixed(1)},${n[1].toFixed(1)}`:``}`}).join(`|`),[t]),b=(0,H.useMemo)(()=>{let e=g,{height:t,onParkPath:n,inWaterOrShore:r,inHardscapeZone:i,trails:a}=v.current,h=Le(4711),_=Ma(a,m,e),y=Na(a,.7),b=Pa(_,r,t),x=new Za(5.5);for(let e=0;e<b.length;e++)x.add(b[e].x,b[e].z);let S=o[0]-8*e,C=Math.max(c[0],l[0])+18*e,ee=Math.min(c[1],o[1])-15*e,te=Math.max(l[1],o[1])+12*e,ne=(e,t)=>e>=S&&e<=C&&t>=ee&&t<=te,w=(t,n)=>{let r=t-m.x,i=n-m.z;return Math.hypot(r,i)<Math.max(9.5,13.5*e)||r>-6*e&&r<m.radius*.96&&i>-6*e&&i<m.radius*.96},re=(t,n)=>t<o[0]+6*e&&Math.abs(n-o[1])<Math.max(15,22*e),T=(e,t)=>{let n=53.25,r=m.x- -51,i=m.z-n,a=r*r+i*i,o=a>1e-6?D.clamp(((e- -51)*r+(t-n)*i)/a,0,1):0,s=-51+r*o,c=n+i*o,l=e-s,u=t-c;return l*l+u*u<289},ie=(e,t,n=4.6)=>Math.hypot(e-u[0],t-u[1])<n||Math.hypot(e-d[0],t-d[1])<n+1.1||Math.hypot(e-f[0],t-f[1])<n+.4||Math.hypot(e-p[0],t-p[1])<n+.4||Math.hypot(e-l[0],t-l[1])<n||Math.hypot(e-c[0],t-c[1])<n,ae=[],oe=[],se=new Za(4),ce=(e,a,o)=>{if(n(e,a,4.35)||r(e,a)||i(e,a)||ie(e,a,4.6)||ne(e,a)||re(e,a)||w(e,a)||T(e,a)||se.hasWithin(e,a,o))return null;let s=t(e,a);return Number.isFinite(s)?s:null},E=(e,t,n,r,i=3.2)=>{if(ae.length>=242)return!1;let a=ce(e,t,i);return a===null?!1:(se.add(e,t),ae.push({x:e,z:t,y:a,scale:D.clamp(n,.95,2.05),rotation:h()*Math.PI*2,style:r}),!0)},le=(e,t,n,r,i=3.1)=>{if(oe.length>=224)return!1;let a=ce(e,t,i);return a===null?!1:(se.add(e,t),oe.push({x:e,z:t,y:a,scale:D.clamp(n,.95,2.05),rotation:h()*Math.PI*2,style:r}),!0)},ue=e=>e<.28?`pine`:e<.5?`roadside`:e<.6?`willow`:`round`,de=C+2.5*e,fe=p[0]-8*e,pe=Math.min(c[1],p[1])-36*e,me=Math.max(l[1],o[1])+22*e,O=0;for(;oe.length<48&&O<700;){O++;let e=de+h()*Math.max(12,fe-de),t=pe+h()*Math.max(20,me-pe),n=h()<.34?`pine`:h()<.58?`round`:`roadside`;le(e,t,1.05+h()*.9,n,3)}let he=oe.length+46;for(O=0;oe.length<he&&O<850;){O++;let e=h()*Math.PI*2,t=h()<.42?m.radius*(.96+h()*.44):m.radius*(.36+h()*.62),n=m.x+Math.cos(e)*t,r=m.z+Math.sin(e)*t,i=h()<.56?`pine`:h()<.8?`round`:`roadside`;le(n,r,1+h()*.95,i,2.9)}let ge=oe.length+34;if(b.length>0)for(O=0;oe.length<ge&&O<550;){O++;let e=b[Math.floor(h()*b.length)],t=e.x+(h()-.5)*4.5,n=e.z+(h()-.5)*4.5,r=h()<.65?`willow`:`roadside`;le(t,n,1+h()*.85,r,3.3)}let _e=oe.length+26,ve=p[0]-4*e,ye=d[0]+18*e,be=Math.min(d[1],f[1])-30*e,xe=Math.max(u[1],p[1])+28*e;for(O=0;oe.length<_e&&O<650;)O++,le(ve+h()*Math.max(16,ye-ve),be+h()*Math.max(20,xe-be),1+h()*.95,ue(h()),3.4);let Se=y.filter(e=>e.trailIndex===0||e.trailIndex===1||e.trailIndex===2||e.trailIndex===4||e.trailIndex===8);for(O=0;oe.length<220&&O<2200&&Se.length>0;){O++;let e=Se[Math.floor(h()*Se.length)],t=h()<.5?-1:1,n=4.6+h()*8;le(e.x+e.nx*t*n+(h()-.5)*1.4,e.z+e.nz*t*n+(h()-.5)*1.4,.95+h()*1.05,ue(h()),3.4)}for(O=0;oe.length<220&&O<1400;)O++,le(_.cx+(h()-.5)*_.spanX*.86,_.cz+(h()-.5)*_.spanZ*.86,.98+h()*.95,ue(h()),3.5);let Ce=_.spanX*.5,we=_.spanZ*.5;for(let e=0;e<2;e++){let t=e===0?84:78;for(let n=0;n<t;n++){let r=n/t*Math.PI*2+(h()-.5)*.045,i=e===0?4.5+h()*8.5:13.5+h()*13,a=_.cx+Math.cos(r)*(Ce+i),o=_.cz+Math.sin(r)*(we+i),s=n%3==0?`pine`:n%5==0?`roadside`:`round`;E(a,o,1.1+h()*.95,s,3.2)}}O=0;let Te=Math.min(240,ae.length+38);for(;ae.length<Te&&O<600;){O++;let e=Math.PI*.72+h()*Math.PI*1.15,t=m.radius*(.62+h()*.85);E(m.x+Math.cos(e)*t,m.z+Math.sin(e)*t,1.15+h()*.9,h()<.55?`pine`:`round`,3.1)}for(O=0;ae.length<240&&O<1400;){O++;let t=_.cx+(h()-.5)*(_.spanX+26),n=_.cz+(h()-.5)*(_.spanZ+26);!(Math.abs(t-_.cx)>Ce*.52||Math.abs(n-_.cz)>we*.52||t>u[0]+18*e)&&h()<.65||E(t,n,1+h()*1.02,ue(h()),3.4)}let Ee=new Za(1.5),De=[],Oe=[],ke=(e,a,o,s)=>{if(n(a,o,2.2)||r(a,o)||i(a,o)||w(a,o)||Ee.hasWithin(a,o,s))return!1;let c=t(a,o);if(!Number.isFinite(c))return!1;Ee.add(a,o);let l=Math.sin(a*.16+o*.14)*.5+.5,u=Math.floor((l*.55+h()*.45)*Va.length)%Va.length;return e.push({x:a,z:o,y:c,rotY:h()*Math.PI*2,tiltX:(h()-.5)*.09,tiltZ:(h()-.5)*.09,scaleH:.78+h()*.74,scaleW:.84+h()*.44,color:Va[u]}),!0},Ae=(e,t,n,r,i)=>{let a=0;for(let o=0;o<i*5&&a<i;o++){let i=o*2.399963+h()*.4,s=n+h()*(r-n);ke(De,e+Math.cos(i)*s,t+Math.sin(i)*s,.52)&&a++}};Ae(s+3*e,o[1],3.8*e,16.5*e,70),Ae(u[0],u[1],2.8*e,10.5*e,60),Ae(d[0],d[1],4.2*e,12*e,64),Ae(l[0],l[1],9*e,21.5*e,68),Ae(p[0],p[1],9.5*e,19.5*e,68),Ae(m.x,m.z,m.radius*.62,m.radius*1.06,130);for(let e=0;e<y.length;e++){let t=y[e];for(let e of[-1,1]){if(h()<.14)continue;let n=2.35+h()**1.35*2.65,r=(h()-.5)*.55;ke(Oe,t.x+t.nx*e*n+t.tx*r,t.z+t.nz*e*n+t.tx*r*.3,.54)}}let je=Math.max(1200,3050-De.length),Me=Oe.length<=je?Oe:Array.from({length:je},(e,t)=>Oe[Math.floor(t*Oe.length/je)]),k=[...De,...Me],Ne=[],Pe=[],Fe=[],A=[],Ie=[],j=s+5.2,Re=o[1]-4.5,ze=(e,a,o,s,c=.06,l=!1,u=!1)=>{if(!u&&n(e,a,1.85)||r(e,a)||i(e,a)||Ia(t,e,a,o,s)>(l?.16:.28))return;let d=t(e,a);Number.isFinite(d)&&Ne.push({x:e,y:d,z:a,rx:o,ry:c,rz:s,rotY:h()*Math.PI*2,color:Ha[Math.floor(h()*Ha.length)],slopeAlign:l})},Be=(e,a,o,s,c,l=1)=>{for(let u=0;u<o;u++){let d=u/o*Math.PI*2+(h()-.5)*.45,f=s+h()*(c-s),p=e+Math.cos(d)*f,m=a+Math.sin(d)*f;if(n(p,m,1.8)||r(p,m)||i(p,m)||Math.abs(p-j)<.65&&Math.abs(m-Re)<1.05)continue;let g=t(p,m);Number.isFinite(g)&&Ie.push({x:p,y:g,z:m,scale:l*(.78+h()*.46),rotY:h()*Math.PI*2,foliageColor:Wa[u%Wa.length],bloomColor:Ga[(u+Math.floor(h()*3))%Ga.length]})}};for(let e of[-1,1]){let t=s+1.2,n=o[1]+e*5.6;ze(t,n,2.2,1.6,.055,!1,!1),Be(t,n,7,.25,1.35,1.05);let r=s+4.8,i=o[1]+e*4.7;ze(r,i,1.5,1.3,.05,!1,!1),Be(r,i,5,.2,1,.95)}for(let e=0;e<6;e++){let t=e/6*Math.PI*2+.3,n=u[0]+Math.cos(t)*3.85,r=u[1]+Math.sin(t)*3.85;ze(n,r,1.05,.9,.055,!1,!1),Be(n,r,4,.15,.8,.95)}for(let e=0;e<6;e++){let t=e/6*Math.PI*2+.52,n=d[0]+Math.cos(t)*4.75,r=d[1]+Math.sin(t)*4.75;ze(n,r,1.1,.85,.055,!1,!1),Be(n,r,4,.15,.78,.9)}for(let t of[-10.5*e,10.5*e]){let e=l[0]+t,n=l[1]-7.8;ze(e,n,1.6,1.15,.05,!1,!1),Be(e,n,5,.15,1,.95)}let Ve=[...oe,...ae];for(let e=0;e<Ve.length;e++){let a=Ve[e],o=a.scale??1;if(e%3==0&&Ne.length<130&&ze(a.x+(h()-.5)*.4,a.z+(h()-.5)*.4,(1.3+h()*.8)*Math.min(1.3,o),(1.2+h()*.8)*Math.min(1.3,o),.045,!0,!1),e%2==0&&Pe.length<220){let s=a.x+(h()-.5)*1.6,c=a.z+(h()-.5)*1.6,l=Math.min(1.5,(.75+h()*.48)*Math.min(1.25,o)),u=Math.min(1.5,(.62+h()*.44)*Math.min(1.25,o));if(!n(s,c,2.2)&&!r(s,c)&&!i(s,c)&&Ia(t,s,c,l,u)<=.16){let n=t(s,c);Number.isFinite(n)&&Pe.push({x:s,y:n,z:c,rx:l,rz:u,rotY:h()*Math.PI*2,color:Ua[e%Ua.length]})}}}let He=new Za(8),Ue=[`#d8a648`,`#c88836`,`#e0bc66`],We=0;for(let e=0;e<a.length;e++){if(e>4&&e!==9)continue;let o=a[e];for(let e=0;e<o.length-1;e++){let[a,s]=o[e],[c,l]=o[e+1],u=Math.hypot(c-a,l-s);if(u<1e-4)continue;let d=(c-a)/u,f=(l-s)/u,p=-f,m=d,g=0;for(;g<u;){let o=Math.min(u,g+3);if(We+=o-g,g=o,We>=24){We=0;let o=a+d*g,c=s+f*g,l=He.hasWithin(o,c,12)||e%2==0?1:-1,u=o+p*l*2.15,_=c+m*l*2.15;if(!n(u,_,1.85)&&!r(u,_)&&!i(u,_)&&!He.hasWithin(u,_,11)){let e=t(u,_);Number.isFinite(e)&&(He.add(u,_),Fe.push({x:u,y:e,z:_,rotY:Math.atan2(d,f),shade:.88+h()*.24,markerColor:Ue[Fe.length%Ue.length]}))}}}}}let Ge=[[s+8.6,o[1]-4.2],[s+4.8,o[1]+4.7],[c[0]-9*e,c[1]+12.2],[l[0]-11.5*e,l[1]-8],[p[0]+4*e,p[1]-14],[f[0]+12,f[1]+9],[u[0]-5.2,u[1]+3.4],[d[0]-6.2,d[1]+3.4],[m.x-13*e,m.z+27*e],[u[0]+6*e,u[1]+28*e]],M=(e,t)=>!n(e,t,1.75)&&!r(e,t)&&!i(e,t)&&Math.hypot(e-j,t-Re)>=2.2;for(let[e,n]of Ge){let r=e,i=n;if(!M(r,i)){let e=!1;for(let[t,n]of[[0,2.2],[0,-2.2],[2.2,0],[-2.2,0]])if(M(r+t,i+n)){r+=t,i+=n,e=!0;break}if(!e)continue}let a=t(r,i);if(!Number.isFinite(a))continue;let o=0,s=1/0;for(let e=0;e<y.length;e++){let t=y[e],n=(t.x-r)*(t.x-r)+(t.z-i)*(t.z-i);n<s&&(s=n,o=Math.atan2(t.x-r,t.z-i))}A.push({x:r,y:a,z:i,rotY:o})}return{bounds:_,treeGrid:se,shoreGrid:x,perimeterTrees:ae,interiorTrees:oe,tufts:k,mulchBeds:Ne,leafLitters:Pe,bollards:Fe,receptacles:A,ornaments:Ie}},[[g.toFixed(4),o[0].toFixed(2),o[1].toFixed(2),s.toFixed(2),c[0].toFixed(2),c[1].toFixed(2),l[0].toFixed(2),l[1].toFixed(2),u[0].toFixed(2),u[1].toFixed(2),d[0].toFixed(2),d[1].toFixed(2),f[0].toFixed(2),f[1].toFixed(2),p[0].toFixed(2),p[1].toFixed(2),m.x.toFixed(2),m.z.toFixed(2),m.radius.toFixed(2),m.height.toFixed(2),y].join(`;`)]),x=(0,H.useCallback)((e,t)=>v.current.height(e,t),[]),S=(0,H.useCallback)((e,t)=>{let n=v.current;return!n.onParkPath(e,t,2.05)&&!n.inWaterOrShore(e,t)&&!n.inHardscapeZone(e,t)},[]),C=(0,H.useCallback)((e,t)=>{let n=v.current;if(n.onParkPath(e,t,2.45)||n.inWaterOrShore(e,t)||n.inHardscapeZone(e,t)||Ia(n.height,e,t,.95,.95)>.25)return!1;let r=e-m.x,i=t-m.z;return Math.hypot(r,i)<Math.max(9.5,13.5*g)||r>-6*g&&r<m.radius*.96&&i>-6*g&&i<m.radius*.96?!1:!!(n.onParkPath(e,t,7.5)||Math.hypot(e-(s+2*g),t-o[1])<14*g+3||b.shoreGrid.hasWithin(e,t,7.2)||b.treeGrid.hasWithin(e,t,5.8))},[b.shoreGrid,b.treeGrid,s,m.radius,m.x,m.z,o,g]),ee=(0,H.useCallback)((e,t)=>{let n=v.current;return n.onParkPath(e,t,2.2)||n.inWaterOrShore(e,t)||n.inHardscapeZone(e,t)?!1:b.treeGrid.hasWithin(e,t,6.8)||b.shoreGrid.hasWithin(e,t,6)},[b.shoreGrid,b.treeGrid]),te=(0,H.useCallback)((e,t)=>{let n=v.current;return n.onParkPath(e,t,2.15)||n.inWaterOrShore(e,t)||n.inHardscapeZone(e,t)?!1:n.onParkPath(e,t,11.5)||Math.hypot(e-s,t-o[1])<16||Math.hypot(e-u[0],t-u[1])<15||Math.hypot(e-d[0],t-d[1])<16},[u,s,d,o]),ne=(0,H.useCallback)((e,t)=>{let n=v.current;return n.onParkPath(e,t,2.8)||n.inWaterOrShore(e,t)||n.inHardscapeZone(e,t)||Ia(n.height,e,t,.9,.9)>.25?!1:Math.hypot(e-m.x,t-m.z)<m.radius*1.15?Math.hypot(e-m.x,t-m.z)>m.radius*.45:b.shoreGrid.hasWithin(e,t,7)||b.treeGrid.hasWithin(e,t,5.2)},[b.shoreGrid,b.treeGrid,m.radius,m.x,m.z]),w=(0,H.useCallback)((e,t)=>{let n=v.current;if(n.onParkPath(e,t,3.3)||n.inWaterOrShore(e,t)||n.inHardscapeZone(e,t)||Ia(n.height,e,t,1.35,1.35)>.25)return!1;let r=e-m.x,i=t-m.z;return r>-5*g&&r<m.radius*.9&&i>-5*g&&i<m.radius*.9?!1:b.treeGrid.hasWithin(e,t,5.8)},[b.treeGrid,m.radius,m.x,m.z,g]),re=[b.bounds.cx,b.bounds.cz],T=[b.bounds.spanX*.98,b.bounds.spanZ*.98];return(0,U.jsxs)(`group`,{children:[(0,U.jsx)(Qa,{tufts:b.tufts,foliage:_}),(0,U.jsx)(Ft,{trees:b.perimeterTrees,palette:e,trunkColor:`#5a4130`,canopyPalette:h,castShadow:!1,sway:.045}),(0,U.jsx)(Ft,{trees:b.interiorTrees,palette:e,trunkColor:`#5c4331`,canopyPalette:h,castShadow:!0,sway:.05}),(0,U.jsx)(At,{count:2400,center:re,size:T,height:x,accept:S,colorA:`#849042`,colorB:`#4b5a2b`,bladeHeight:.58,sway:.18,seed:911}),(0,U.jsx)(pt,{count:360,center:re,size:T,height:x,accept:C,colorA:`#9e4e26`,colorB:`#4f5f2e`,scale:.95,collideAbove:1.38,seed:912}),(0,U.jsx)(tt,{count:480,center:re,size:T,height:x,accept:ee,color:`#6f632c`,seed:913}),(0,U.jsx)(it,{count:240,center:re,size:T,height:x,accept:te,colors:Ka,scale:1.08,seed:914}),(0,U.jsx)(Qe,{count:68,center:re,size:T,height:x,accept:ne,color:`#847d73`,scale:.9,seed:915}),(0,U.jsx)(ht,{count:28,center:re,size:T,height:x,accept:w,color:`#5b4534`,scale:.92,seed:916}),(0,U.jsx)($a,{mulchBeds:b.mulchBeds,leafLitters:b.leafLitters,bollards:b.bollards,receptacles:b.receptacles,ornaments:b.ornaments,height:x})]})})}));function no(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s,l=c<1e-8?0:((e-n)*o+(t-r)*s)/c;l<0?l=0:l>1&&(l=1);let u=e-(n+o*l),d=t-(r+s*l);return u*u+d*d}function ro(e,t,n=8.5){let r=n*n;for(let n=0;n<gs.length;n++){let i=_s[n];if(e<i.minX||e>i.maxX||t<i.minZ||t>i.maxZ)continue;let a=gs[n];for(let n=0;n<a.length-1;n++){let i=no(e,t,a[n][0],a[n][1],a[n+1][0],a[n+1][1]);i<r&&(r=i)}}return Math.sqrt(r)}function io(e,t){let n=e+72.1,r=t-51.7,i=n*.8-r*.6,a=n*.6+r*.8,o=i<0?18.5*Wo:Math.max(5.5*Wo,18.5*Wo-i*.34);return Math.hypot(i/(44*Wo),a/o)}function ao(e,t){let n=e+53.4,r=t-74.3,i=n*.72-r*.69,a=n*.69+r*.72;return Math.hypot(i/(36*Wo),a/(15.5*Wo))}function oo(e,t){return Math.hypot((e+120.2)/9.7,(t+99.1)/11.9)}function so(e,t){return Math.hypot((e-110.2)/13.3,(t+100.7)/16.7)}function co(e,t){return io(e,t)<1.12||ao(e,t)<1.12||oo(e,t)<1.15||so(e,t)<1.15}function lo(e,t){let n=e-Q.x,r=t-Q.z,i=n>-5.5&&r>-5.5?1.15:1,a=Math.hypot(n/i,r/i)/Q.radius;if(a>=1)return 0;let o=Math.max(0,a-.1)/.9,s=Math.cos(o*Math.PI*.5),c=.42*Math.sin(n*.13)*Math.cos(r*.13)*s*s*He(a/.25);return Q.height*s*s+Math.max(0,c)}function uo(e,t,n,r,i,a){let o=Math.abs(e-n)-i,s=Math.abs(t-r)-a;return Math.hypot(Math.max(0,o),Math.max(0,s))+Math.min(0,Math.max(o,s))}function fo(e,t){let n=1/0;return n=Math.min(n,uo(e,t,-116.75,12.5,12.75,14)),n=Math.min(n,uo(e,t,-103.5,12.5,2.5,9)),n=Math.min(n,uo(e,t,-101.5,12.5,6,3.2)),n=Math.min(n,uo(e,t,J[0],J[1],14,5.35)),n=Math.min(n,uo(e,t,qo[0],qo[1],11.8,10.3)),n=Math.min(n,uo(e,t,Jo[0],Jo[1],7.8,9.8)),n=Math.min(n,Math.hypot(e-Y[0],t-Y[1])-8.6),n=Math.min(n,Math.hypot(e-Yo[0],t-Yo[1])-4),n=Math.min(n,uo(e,t,X[0],X[1],8.6,9.2)),n=Math.min(n,Math.hypot(e-Zo[0],t-Zo[1])-5.2),n=Math.min(n,Math.hypot(e-Qo[0],t-Qo[1])-5.8),n=Math.min(n,Math.hypot(e-Z[0],t-Z[1])-6),n=Math.min(n,Math.hypot(e-60.5,t+26.6)-7.5),n=Math.min(n,Math.hypot(e-31.3,t-16.3)-23),n=Math.min(n,Math.hypot(e-93.2,t-7.5)-24.5),n=Math.min(n,Math.hypot(e-95.9,t+61.2)-24.5),n=Math.min(n,uo(e,t,44.9,85.7,19,15)),n=Math.min(n,uo(e,t,105,82,21,28)),n=Math.min(n,uo(e,t,60,-102.5,15,14)),n}function W(e,t){let n=io(e,t),r=n<.78?1:Math.cos((Math.min(1.08,n)-.78)/.3*Math.PI*.5)**2,i=n<1.08?-1.45*r:0,a=ao(e,t),o=a<.76?1:Math.cos((Math.min(1.08,a)-.76)/.32*Math.PI*.5)**2,s=a<1.08?-1.4*o:0,c=oo(e,t),l=c<.74?1:Math.cos((Math.min(1.08,c)-.74)/.34*Math.PI*.5)**2,u=c<1.08?-1.35*l:0,d=so(e,t),f=d<.74?1:Math.cos((Math.min(1.08,d)-.74)/.34*Math.PI*.5)**2,p=d<1.08?-1.35*f:0,m=0,h=fo(e,t);if(h>0){let r=He(h/7.5),i=He((Math.min(n,a,c,d)-1.14)/.38),o=He((Math.hypot(e-Q.x,t-Q.z)/Q.radius-.82)/.35),s=r*i*o;if(s>.001){let n=He((ro(e,t,8.2)-2.35)/5.4);if(n>.001){let r=Re(e*.022+7.3,t*.022-4.1,3),i=Re(e*.044-3.7,t*.044+9.2,2),a=He(r*.95+.52),o=He(r*1.1+.65),c=(1.5+1.85*a)*o+i*.22*a;m=Math.min(3.4,Math.max(0,c))*s*n}}}return m+i+s+u+p+lo(e,t)}function po(e,t){let n=W(e,t),r=Math.hypot(e-Z[0],t-Z[1])<3.25?Math.max(n,W(Z[0],Z[1])+.16):n,i=mo(e,t,1.55)?n+.045:r;return Math.max(r,i)}function mo(e,t,n=2){let r=n*n;for(let n=0;n<gs.length;n++){let i=_s[n];if(e<i.minX||e>i.maxX||t<i.minZ||t>i.maxZ)continue;let a=gs[n];for(let n=0;n<a.length-1;n++)if(no(e,t,a[n][0],a[n][1],a[n+1][0],a[n+1][1])<r)return!0}return!1}function ho(e,t){return fo(e,t)<=.45}function go({pieces:e,shape:t=`box`,castShadow:n=!0,receiveShadow:r=!0}){let i=(0,G.useRef)(null),a=(0,G.useMemo)(()=>t===`cyl`?M.cylinder(12):t===`cone`?M.cone(8):t===`torus`?M.torus(16):M.softBox(.06),[t]),o=(0,G.useMemo)(()=>F({color:`#ffffff`,roughness:.88,rim:.22,gradient:.2}),[]);return(0,G.useLayoutEffect)(()=>{let t=i.current;if(!t||e.length===0)return;let n=new p,r=new S;e.forEach((e,i)=>{n.position.set(...e.pos),n.rotation.set(...e.rot??[0,0,0]),n.scale.set(...e.scale),n.updateMatrix(),t.setMatrixAt(i,n.matrix),t.setColorAt(i,r.set(e.color))}),t.instanceMatrix.needsUpdate=!0,t.instanceColor&&(t.instanceColor.needsUpdate=!0),t.computeBoundingSphere()},[e]),e.length===0?null:(0,K.jsx)(`instancedMesh`,{ref:i,args:[void 0,void 0,e.length],geometry:a,material:o,castShadow:n,receiveShadow:r})}function _o(e,t,n){let r=[],i=[],a=[],o=0;for(let s of e){if(s.length<2)continue;let e=[s[0]];for(let t=0;t<s.length-1;t++){let[n,r]=s[t],[i,a]=s[t+1],o=Math.hypot(i-n,a-r),c=Math.max(1,Math.ceil(o/2.4));for(let t=1;t<=c;t++){let o=t/c;e.push([n+(i-n)*o,r+(a-r)*o])}}for(let a=0;a<e.length;a++){let o=e[Math.max(0,a-1)],s=e[Math.min(e.length-1,a+1)],c=s[0]-o[0],l=s[1]-o[1],u=Math.hypot(c,l)||1;c/=u,l/=u;let d=-l,f=c,[p,m]=e[a],h=p-d*t,g=m-f*t,_=p+d*t,v=m+f*t,y=W(h,g)+n,b=W(_,v)+n;r.push(h,y,g,_,b,v),i.push(0,1,0,0,1,0)}for(let t=0;t<e.length-1;t++){let e=o+t*2,n=o+t*2+1,r=o+(t+1)*2,i=o+(t+1)*2+1;a.push(e,r,n,n,r,i)}o+=e.length*2}let s=new ue;return s.setAttribute(`position`,new y(r,3)),s.setAttribute(`normal`,new y(i,3)),s.setIndex(a),s.computeVertexNormals(),s.computeBoundingSphere(),s}function vo(){let{roadGeo:e,curbGeo:t}=(0,G.useMemo)(()=>({roadGeo:_o(gs,1.48,.045),curbGeo:_o(gs,1.72,.024)}),[]),n=(0,G.useMemo)(()=>({road:F({color:`#53565e`,roughness:.94,rim:.1}),curb:F({color:`#8f8474`,roughness:.96,rim:.1})}),[]);return(0,G.useLayoutEffect)(()=>()=>{e.dispose(),t.dispose(),n.road.dispose(),n.curb.dispose()},[e,t,n]),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:t,material:n.curb,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:e,material:n.road,receiveShadow:!0})]})}function yo(e=2,t=2){let n=document.createElement(`canvas`);n.width=512,n.height=512;let r=n.getContext(`2d`);r.fillStyle=`#a39783`,r.fillRect(0,0,512,512);let i=Le(417),a=[`#dcd2be`,`#cfc3ad`,`#e3dac8`,`#c3b59e`,`#d6cab5`,`#b9aa92`],o=512/14;for(let e=0;e<14;e++){let t=-(i()*40),n=e*o;for(;t<512;){let e=52+i()*76,s=o-4;r.fillStyle=a[Math.floor(i()*a.length)],r.fillRect(t+2,n+2,e-4,s),r.fillStyle=`rgba(255,250,240,0.16)`,r.fillRect(t+2,n+2,e-4,4),r.fillStyle=`rgba(65,55,42,0.18)`,r.fillRect(t+2,n+s-3,e-4,4),t+=e}}let s=new g(n);return s.colorSpace=w,s.wrapS=h,s.wrapT=h,s.repeat.set(e,t),s.anisotropy=4,s}function bo(e=4,t=8){let n=document.createElement(`canvas`);n.width=512,n.height=512;let r=n.getContext(`2d`);r.fillStyle=`#4e3e36`,r.fillRect(0,0,512,512);let i=Le(802),a=[`#8d4d3b`,`#7b4131`,`#995744`,`#6f3b2e`,`#a1614c`,`#824737`];for(let e=0;e<16;e++){let t=e%2*(64*.5);for(let n=-64;n<576;n+=64)r.fillStyle=a[Math.floor(i()*a.length)],r.fillRect(n+t+2,e*32+2,60,28),r.fillStyle=`rgba(255,228,210,0.08)`,r.fillRect(n+t+2,e*32+2,60,3)}let o=new g(n);return o.colorSpace=w,o.wrapS=h,o.wrapT=h,o.repeat.set(e,t),o.anisotropy=4,o}function xo(e,t){let n=document.createElement(`canvas`);n.width=1536,n.height=192;let r=n.getContext(`2d`);r.fillStyle=`#183326`,r.fillRect(0,0,n.width,n.height),r.textAlign=`center`,r.textBaseline=`middle`,t?(r.fillStyle=`#f5f7f5`,r.font=`700 88px ui-sans-serif, system-ui, -apple-system, sans-serif`,r.fillText(e,n.width/2,74,n.width-96),r.font=`600 36px ui-sans-serif, system-ui, -apple-system, sans-serif`,r.fillStyle=`#e7ece8`,r.fillText(t,n.width/2,146,n.width-96)):(r.fillStyle=`#f5f7f5`,r.font=e===`Alder Park`?`700 92px ui-sans-serif, system-ui, -apple-system, sans-serif`:`700 78px ui-sans-serif, system-ui, -apple-system, sans-serif`,r.fillText(e,n.width/2,n.height/2+2,n.width-96));let i=new g(n);return i.colorSpace=w,i.anisotropy=8,i}function So(){let e=document.createElement(`canvas`);e.width=256,e.height=256;let t=e.getContext(`2d`);t.clearRect(0,0,256,256),t.save(),t.translate(128,134),t.beginPath(),t.moveTo(0,82),t.bezierCurveTo(-18,66,-98,12,-98,-42),t.bezierCurveTo(-98,-82,-48,-96,-12,-62),t.bezierCurveTo(-4,-54,0,-46,0,-42),t.bezierCurveTo(0,-46,4,-54,12,-62),t.bezierCurveTo(48,-96,98,-82,98,-42),t.bezierCurveTo(98,12,18,66,0,82),t.closePath(),t.fillStyle=`#d92328`,t.fill(),t.lineWidth=7,t.strokeStyle=`#f2f4f6`,t.stroke(),t.fillStyle=`#ffffff`,t.font=`900 76px ui-rounded, "Trebuchet MS", system-ui, sans-serif`,t.textAlign=`center`,t.textBaseline=`middle`,t.fillText(`AP`,0,-8),t.restore();let n=new g(e);return n.colorSpace=w,n.anisotropy=4,n}function Co(){let e=document.createElement(`canvas`);e.width=512,e.height=512;let t=e.getContext(`2d`);t.clearRect(0,0,512,512),t.beginPath(),t.arc(256,256,242,0,Math.PI*2),t.fillStyle=`#f3ede0`,t.fill(),t.lineWidth=14,t.strokeStyle=`#1b3428`,t.stroke(),t.beginPath(),t.arc(256,256,224,0,Math.PI*2),t.lineWidth=3,t.strokeStyle=`#9c7c3e`,t.stroke(),t.beginPath(),t.arc(256,256,160,0,Math.PI*2),t.lineWidth=2,t.strokeStyle=`#4f483b`,t.stroke();for(let e=0;e<60;e++){let n=e/60*Math.PI*2-Math.PI/2,r=e%5==0?208:217;t.beginPath(),t.moveTo(256+Math.cos(n)*r,256+Math.sin(n)*r),t.lineTo(256+Math.cos(n)*224,256+Math.sin(n)*224),t.lineWidth=e%5==0?4:2,t.strokeStyle=`#201e1a`,t.stroke()}t.fillStyle=`#1b1a16`,t.font=`700 34px ui-serif, Georgia, serif`,t.textAlign=`center`,t.textBaseline=`middle`,[`XII`,`I`,`II`,`III`,`IV`,`V`,`VI`,`VII`,`VIII`,`IX`,`X`,`XI`].forEach((e,n)=>{let r=n/12*Math.PI*2-Math.PI/2;t.save(),t.translate(256+Math.cos(r)*186,256+Math.sin(r)*186),t.rotate(r+Math.PI/2),t.fillText(e,0,0),t.restore()}),t.fillStyle=`#38362e`,t.font=`600 18px ui-serif, Georgia, serif`,t.fillText(`FAIRMOOR`,256,200),t.font=`600 14px ui-serif, Georgia, serif`,t.fillText(`PARK DISTRICT`,256,220);let n=new g(e);return n.colorSpace=w,n.anisotropy=4,n}function wo(){let e=document.createElement(`canvas`);e.width=512,e.height=420;let t=e.getContext(`2d`);t.fillStyle=`#2a2119`,t.fillRect(0,0,512,420),t.strokeStyle=`#caa256`,t.lineWidth=10,t.strokeRect(12,12,488,396),t.strokeStyle=`#8b6a32`,t.lineWidth=3,t.strokeRect(24,24,464,372),t.textAlign=`center`,t.fillStyle=`#edd29c`,t.font=`700 42px ui-serif, Georgia, serif`,t.fillText(`Alder Park`,256,76),t.fillStyle=`#dfd0af`,t.font=`600 22px ui-sans-serif, system-ui, sans-serif`,t.fillText(`Fairmoor Park District`,256,118),t.font=`600 20px ui-sans-serif, system-ui, sans-serif`,t.fillText(`Planted one autumn, long ago`,256,152),t.fillStyle=`rgba(220,200,164,0.72)`,t.font=`500 15px ui-sans-serif, system-ui, sans-serif`,t.fillText(`Board of Commissioners`,256,204),t.fillText(`O. Marsh · T. Birch · L. Fielding`,256,228),t.fillText(`P. Hollis · E. Thorne`,256,250),t.fillText(`Head Gardener: M. Ashby`,256,294),t.fillStyle=`#edd29c`,t.fillText(`With thanks to everyone who planted a tree`,256,356);let n=new g(e);return n.colorSpace=w,n.anisotropy=4,n}function To(){let e=document.createElement(`canvas`);e.width=512,e.height=384;let t=e.getContext(`2d`);t.fillStyle=`#5c7d48`,t.fillRect(0,0,512,384),t.strokeStyle=`#cbc3b4`,t.lineWidth=10,t.strokeRect(54,48,404,288),t.fillStyle=`#2d576e`,t.beginPath(),t.moveTo(95,290),t.lineTo(220,225),t.lineTo(185,310),t.closePath(),t.fill(),t.fillStyle=`#739850`,t.beginPath(),t.arc(125,112,58,0,Math.PI*2),t.fill(),t.fillStyle=`#fff9ee`,t.font=`700 22px ui-sans-serif, sans-serif`,t.fillText(`ALDER PARK`,160,32),t.font=`600 15px ui-sans-serif, sans-serif`,t.fillText(`SLED HILL`,88,116),t.fillText(`VOLLEYBALL`,102,162),t.fillText(`PAVILION`,88,224),t.fillText(`CLOCK TOWER`,202,190),t.fillText(`GAZEBO`,298,128),t.fillText(`BALLFIELDS`,354,194);let n=new g(e);return n.colorSpace=w,n}function Eo(){let e=(0,G.useRef)(null),t=(0,G.useRef)(null),n=(0,G.useRef)([]),r=(0,G.useMemo)(()=>{let e=Q.x+3.8,t=Q.z+3.8;return new E(e,W(e,t)+.4,t)},[]),i=(0,G.useMemo)(()=>W(Q.x+8,Q.z+8),[]),a=(0,G.useMemo)(()=>new E(0,1,0),[]),s=(0,G.useMemo)(()=>new E,[]),c=(0,G.useMemo)(()=>({crimson:F({color:`#d44530`,roughness:.72,rim:.45,side:2}),gold:F({color:`#f2b83a`,roughness:.72,rim:.45,side:2}),spar:F({color:`#5c4028`,roughness:.9,rim:.15}),string:F({color:`#f0e6d8`,roughness:.9,rim:.2,transparent:!0,opacity:.55})}),[]);return o(o=>{let c=o.clock.elapsedTime,l=e.current;if(!l)return;let u=Math.sin(c*.52)*2.4+Math.sin(c*1.15)*.5,d=Math.sin(c*.78+.6)*.9,f=Math.cos(c*.44)*1.6;l.position.set(Q.x+8+u,i+7.5+d,Q.z+8+f),l.rotation.set(.34+Math.sin(c*1.2)*.08,.78+Math.sin(c*.52)*.18,Math.cos(c*.78)*.2);let p=t.current;if(p){s.subVectors(l.position,r);let e=s.length();p.position.copy(r).addScaledVector(s,.5),e>.01&&(s.divideScalar(e),p.quaternion.setFromUnitVectors(a,s)),p.scale.set(.016,e,.016)}n.current.forEach((e,t)=>{let n=c*4.4-t*.72;e.position.set(Math.sin(n)*(.14+t*.055),-.95-t*.52,-.22-t*.16+Math.cos(n*.8)*.08),e.rotation.set(.18,n*.25,Math.sin(n)*.48)})}),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(6),material:c.spar,position:[r.x,r.y-.18,r.z],scale:[.07,.55,.07]}),(0,K.jsx)(`mesh`,{ref:t,geometry:M.cylinder(5),material:c.string}),(0,K.jsxs)(`group`,{ref:e,position:[Q.x+8,i+7.5,Q.z+8],children:[(0,K.jsx)(`mesh`,{geometry:M.plane(),material:c.crimson,rotation:[0,0,Math.PI/4],scale:[1.15,1.15,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:c.gold,position:[0,.02,.01],rotation:[0,0,Math.PI/4],scale:[.62,.62,1]}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:c.spar,position:[0,0,-.015],scale:[.04,1.56,.03]}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:c.spar,position:[0,.12,-.015],scale:[1.48,.04,.03]}),Array.from({length:6},(e,t)=>(0,K.jsx)(`mesh`,{ref:e=>{e&&(n.current[t]=e)},geometry:M.plane(),material:t%2==0?c.gold:c.crimson,scale:[.24-t*.018,.14,1]},t))]})]})}function Do(){let e=Ko,t=q[1],n=(0,G.useMemo)(()=>W(e,t),[e,t]),r=(0,G.useMemo)(()=>yo(2,2),[]),i=(0,G.useMemo)(()=>bo(3,6),[]),a=(0,G.useMemo)(()=>bo(8,3.5),[]),o=(0,G.useMemo)(()=>xo(`Alder Park`,null),[]),s=(0,G.useMemo)(()=>xo(`FAIRMOOR PARK DISTRICT`,null),[]),c=(0,G.useMemo)(()=>So(),[]),l=(0,G.useMemo)(()=>To(),[]),u=(0,G.useMemo)(()=>({limestone:(()=>{let e=F({color:`#ffffff`,roughness:.94,rim:.22}).clone();return e.map=r,e})(),brickWalk:(()=>{let e=F({color:`#ffffff`,roughness:.85,rim:.16}).clone();return e.map=i,e})(),brickPlaza:(()=>{let e=F({color:`#ffffff`,roughness:.85,rim:.16}).clone();return e.map=a,e})(),steel:F({color:`#1a3628`,roughness:.45,metalness:.35,rim:.32}),cap:F({color:`#dcd2be`,roughness:.9,rim:.25}),curb:F({color:`#c4bcae`,roughness:.92,rim:.2}),lot:F({color:`#393d44`,roughness:.94,rim:.1}),mulch:F({color:`#33271e`,roughness:.98,rim:.1}),glass:Xe(`#ffdf9e`,.92),titleBanner:new fe({map:o,emissive:new S(`#ffffff`),emissiveMap:o,emissiveIntensity:.38,roughness:.6,metalness:.1}),districtBanner:new fe({map:s,emissive:new S(`#ffffff`),emissiveMap:s,emissiveIntensity:.38,roughness:.6,metalness:.1}),heart:new T({map:c,transparent:!0,alphaTest:.35,side:2}),mapBoard:new fe({map:l,roughness:.8})}),[r,i,a,o,s,c,l]);(0,G.useLayoutEffect)(()=>()=>{r.dispose(),i.dispose(),a.dispose(),o.dispose(),s.dispose(),c.dispose(),l.dispose(),u.limestone.dispose(),u.brickWalk.dispose(),u.brickPlaza.dispose(),u.titleBanner.dispose(),u.districtBanner.dispose(),u.heart.dispose(),u.mapBoard.dispose()},[r,i,a,o,s,c,l,u]);let{steelPieces:d,floraPieces:f}=(0,G.useMemo)(()=>{let e=[],t=[],n=`#1a3628`,r=`#14281d`;for(let i of[-1,1]){let a=i*3.65;e.push($([a,1.38,0],[1.52,.34,1.18],n),$([a,1.56,0],[1.6,.08,1.26],r));for(let t of[-.28,.28])e.push($([a+t,2.95,0],[.16,3.3,.16],n));e.push($([a,3.25,0],[.68,.12,.14],n),$([a,3.92,0],[.68,.12,.14],n),$([i*2.9,2.92,0],[.92,.1,.1],n,[0,0,i*.72]));let o=i*4.35;e.push($([i*4.05,3.68,0],[.68,.08,.08],n),$([o,3.55,0],[.46,.1,.46],r),$([o,3.1,0],[.34,.07,.34],r));let s=[`#cf2229`,`#e84874`,`#f8f5f0`,`#cf2229`,`#ee6e94`];for(let e=-2;e<=2;e++)t.push($([a+e*.26,1.68,e%2*.24-.12],[.32,.24,.32],`#4b7d33`),$([a+e*.25,1.88,e%2*.22-.11],[.16,.22,.16],s[e+2]));for(let e=0;e<6;e++){let n=a+i*(.95+e%3*.65),r=e<3?-.9:.9;t.push($([n,.24,r],[.76,.42,.72],e%2==0?`#558739`:`#73a645`),$([n+.1,.46,r-.1],[.22,.2,.22],e%3==0?`#d83828`:`#e8783a`))}}e.push($([0,3.74,0],[6.8,.56,.24],n),$([0,3.26,0],[6.8,.24,.18],n),$([0,4.04,0],[7.2,.1,.28],r));let i=6.2;for(let t=0;t<14;t++){let r=t/14,a=(t+1)/14,o=((r+a)*.5-.5)*i,s=(r-.5)*i,c=(a-.5)*i,l=4.04+Math.sin(r*Math.PI)*1.05,u=4.04+Math.sin(a*Math.PI)*1.05,d=(l+u)*.5,f=Math.hypot(c-s,u-l),p=Math.atan2(u-l,c-s);e.push($([o,d,0],[f+.06,.09,.14],n,[0,0,p]),$([o,d-.16,0],[f+.04,.06,.1],n,[0,0,p]))}for(let t of[-.72,-.34,.34,.72])e.push($([Math.sin(t)*1.4,4.46,0],[.07,.92,.08],n,[0,0,-t]));e.push($([5.2,1,5.2],[.12,2,.12],`#5f422e`),$([3.8,1,5.2],[.12,2,.12],`#5f422e`),$([4.5,1.35,5.2],[1.4,1,.12],`#cbb79b`),$([4.5,2.06,5.2],[1.75,.14,.8],`#2d4d3a`,[.15,0,0]));for(let t=-22.5;t<=-8.5;t+=2.8)e.push($([-9.2,.032,t],[3,.01,.12],`#d6b656`)),e.push($([9.2,.032,t],[3,.01,.12],`#d6b656`));return{steelPieces:e,floraPieces:t}},[]);return dt(()=>[{kind:`box`,x:e,z:t-3.65,hw:.72,hd:.85,rot:0},{kind:`box`,x:e,z:t+3.65,hw:.72,hd:.85,rot:0},{kind:`box`,x:-98.3,z:t-4.5,hw:.4,hd:.85,rot:0}],[e,t]),(0,G.useLayoutEffect)(()=>{yt(e,t-3.65,2.1,.48),yt(e,t+3.65,2.1,.48)},[e,t]),(0,K.jsxs)(`group`,{position:[e,n,t],rotation:[0,Math.PI/2,0],children:[(0,K.jsx)(`mesh`,{geometry:M.box(),material:u.lot,position:[0,.01,-15.5],scale:[27,.04,19],receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.brickPlaza,position:[0,.025,-4.4],rotation:[-Math.PI/2,0,0],scale:[13.5,6.8,1],receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.brickWalk,position:[0,.03,1.4],rotation:[-Math.PI/2,0,0],scale:[5.2,12.2,1],receiveShadow:!0}),[-1,1].map(e=>(0,K.jsx)(`mesh`,{geometry:M.box(),material:u.mulch,position:[e*6,.02,0],scale:[5.5,.04,4.4],receiveShadow:!0},`mulch-${e}`)),[-1,1].map(e=>(0,K.jsxs)(`group`,{position:[e*3.65,0,0],children:[(0,K.jsx)(`mesh`,{geometry:M.box(),material:u.limestone,position:[0,.56,0],scale:[1.56,1.12,1.24],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:u.cap,position:[0,1.16,0],scale:[1.7,.13,1.38],castShadow:!0,receiveShadow:!0})]},`pier-${e}`)),(0,K.jsx)(go,{pieces:d}),(0,K.jsx)(go,{pieces:f,shape:`cyl`}),[-1,1].map(e=>(0,K.jsxs)(`group`,{position:[e*4.35,3.33,0],children:[(0,K.jsx)(`mesh`,{geometry:M.box(),material:u.glass,scale:[.28,.36,.28]}),(0,K.jsx)(`mesh`,{geometry:M.cone(4),material:u.steel,position:[0,.26,0],rotation:[0,Math.PI/4,0],scale:[.46,.22,.46]}),(0,K.jsx)(`pointLight`,{color:`#ffd696`,intensity:4.5,distance:11,decay:2,position:[0,-.1,e>0?.2:-.2]})]},`lamp-${e}`)),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.titleBanner,position:[0,3.74,-.15],rotation:[0,Math.PI,0],scale:[6.3,.52,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.titleBanner,position:[0,3.74,.15],scale:[6.3,.52,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.districtBanner,position:[0,3.26,-.12],rotation:[0,Math.PI,0],scale:[5.6,.22,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.districtBanner,position:[0,3.26,.12],scale:[5.6,.22,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.heart,position:[0,4.54,-.08],rotation:[0,Math.PI,0],scale:[.98,.94,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.heart,position:[0,4.54,.08],scale:[.98,.94,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:u.mapBoard,position:[4.5,1.35,5.13],rotation:[0,Math.PI,0],scale:[1.26,.88,1]})]})}function Oo(){let e=qo[0],t=qo[1],n=(0,G.useMemo)(()=>W(e,t),[e,t]),r=.88,i=(0,G.useMemo)(()=>({sand:F({color:`#dec28d`,roughness:.97,rim:.12}),curb:F({color:`#6b4c33`,roughness:.88,rim:.16}),tape:F({color:`#2466ab`,roughness:.72,rim:.2}),pole:F({color:`#203b2c`,roughness:.45,metalness:.4,rim:.3}),pad:F({color:`#2582da`,roughness:.75,rim:.22}),band:F({color:`#f7f8fa`,roughness:.68,rim:.28}),net:F({color:`#1b1d22`,roughness:.88,transparent:!0,opacity:.55}),ball:F({color:`#f8f5ef`,roughness:.55,rim:.35}),antenna:F({color:`#d83828`,roughness:.6,rim:.25})}),[]);(0,G.useLayoutEffect)(()=>{yt(e,t,15*r,.28)},[e,t,r]);let{tapes:a,netStrips:o}=(0,G.useMemo)(()=>{let i=[],a=[];for(let o of[-6*r,6*r]){let s=e+o;i.push($([s,n+.085,t-8*r],[8*r,.03,.1],`#2466ab`),$([s,n+.085,t+8*r],[8*r,.03,.1],`#2466ab`),$([s-4*r,n+.085,t],[.1,.03,16*r],`#2466ab`),$([s+4*r,n+.085,t],[.1,.03,16*r],`#2466ab`));for(let e=-4*r;e<=4*r;e+=.6)a.push($([s+e,n+1.8,t],[.024,.9,.024],`#24272e`));for(let e of[1.48,1.8,2.1])a.push($([s,n+e,t],[8.8*r,.024,.024],`#24272e`))}return{tapes:i,netStrips:a}},[e,t,n,r]);return dt(()=>[{kind:`box`,x:e-10.6*r,z:t,hw:.2,hd:.2,rot:0},{kind:`box`,x:e-1.4*r,z:t,hw:.2,hd:.2,rot:0},{kind:`box`,x:e+1.4*r,z:t,hw:.2,hd:.2,rot:0},{kind:`box`,x:e+10.6*r,z:t,hw:.2,hd:.2,rot:0}],[e,t,r]),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.curb,position:[e,n+.06,t-11.4*r],scale:[26.4*r,.22,.28],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.curb,position:[e,n+.06,t+11.4*r],scale:[26.4*r,.22,.28],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.curb,position:[e-13.1*r,n+.06,t],scale:[.28,.22,23*r],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.curb,position:[e+13.1*r,n+.06,t],scale:[.28,.22,23*r],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.sand,position:[e,n+.035,t],scale:[26*r,.08,22.6*r],receiveShadow:!0}),(0,K.jsx)(go,{pieces:a,castShadow:!1}),(0,K.jsx)(go,{pieces:o,castShadow:!1}),[-6*r,6*r].map((a,o)=>(0,K.jsxs)(`group`,{position:[e+a,n,t],children:[[-4.55*r,4.55*r].map(e=>(0,K.jsxs)(`group`,{position:[e,0,0],children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(10),material:i.pole,position:[0,1.26,0],scale:[.09,2.52,.09],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(10),material:i.pad,position:[0,1.14,0],scale:[.14,1.72,.14],castShadow:!0})]},`pole-${e}`)),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.band,position:[0,2.3,0],scale:[9*r,.075,.04],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:i.band,position:[0,1.3,0],scale:[9*r,.055,.035],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:i.net,position:[0,1.8,0],scale:[8.9*r,.94,1]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:i.net,position:[0,1.8,0],rotation:[0,Math.PI,0],scale:[8.9*r,.94,1]}),[-4.05*r,4.05*r].map(e=>(0,K.jsx)(`mesh`,{geometry:M.cylinder(6),material:i.antenna,position:[e,2.12,0],scale:[.025,1.62,.025]},`ant-${e}`)),(0,K.jsx)(`mesh`,{geometry:M.sphere(12),material:i.ball,position:[a>0?1.2:-1.1,.19,2.3],scale:.135,castShadow:!0})]},`vball-${o}`))]})}function ko(){let e=J[0],t=J[1],n=(0,G.useMemo)(()=>W(e,t),[e,t]),r=.86,i=.76,a=(0,G.useMemo)(()=>yo(3,4),[]),o=(0,G.useMemo)(()=>{let e=F({color:`#ffffff`,roughness:.94,rim:.22}).clone();return e.map=a,e},[a]);(0,G.useLayoutEffect)(()=>()=>{a.dispose(),o.dispose()},[a,o]);let{boxes:s,cyls:c}=(0,G.useMemo)(()=>{let a=[$([e,n+.06,t],[31.6*r,.12,13.4*i],`#cfc7b9`),$([e,n+.04,t-5.15],[32*r,.08,1.15],`#dcd5c8`),$([e-.8*r,n+3.92,t-3.35*i],[30.2*r,.18,7.6*i],`#685343`,[.34,0,0]),$([e-.8*r,n+3.92,t+3.35*i],[30.2*r,.18,7.6*i],`#685343`,[-.34,0,0]),$([e-.8*r,n+4.92,t],[30.4*r,.24,.42],`#4d3a2c`),$([e-12.2*r,n+1.12,t-5.75*i],[1.1,2.2,.1],`#3b332c`),$([e-14.8*r,n+1.12,t-5.75*i],[1.1,2.2,.1],`#3b332c`),$([e-13.6*r,n+3.48,t],[4.4*r,.18,11.7*i],`#9b8d79`),$([e+14.62*r,n+1.28,t-.72],[.16,1,.84],`#181412`),$([e+14.62*r,n+1.28,t+.72],[.16,1,.84],`#181412`),$([e+12.58*r,n+1.28,t-.72],[.16,1,.84],`#181412`),$([e+12.58*r,n+1.28,t+.72],[.16,1,.84],`#181412`),$([e+14.66*r,n+.44,t-.72],[.14,.34,.34],`#262422`),$([e+14.66*r,n+.44,t+.72],[.14,.34,.34],`#262422`)];for(let o of[-10.4,-6.5,-2.6,1.3,5.2,9.1,12.2]){a.push($([e+o*r,n+3.32,t],[.24,.28,12*i],`#5c3f2b`));for(let s of[-1,1]){let c=t+s*5.85*i;a.push($([e+o*r,n+1.62,c],[.28,3.15,.32],`#5c3f2b`));for(let t=0;t<4;t++){let i=(t+.5)/4,l=c-s*(.28+i*1.35),u=n+1.92+Math.sin(i*Math.PI*.5)*1.35,d=s*(1.2-i*.92);a.push($([e+o*r,u,l],[.22,.6,.24],`#5c3f2b`,[d,0,0]))}}}for(let o of[-8.4,-4.5,-.6,3.3,7.2])for(let s of[-2.3,2.3])a.push($([e+o*r,n+.8,t+s*i],[2.1,.09,.85],`#6f4c34`),$([e+o*r,n+.48,t+s*i-.62],[2.1,.07,.3],`#5e402c`),$([e+o*r,n+.48,t+s*i+.62],[2.1,.07,.3],`#5e402c`),$([e+(o-.72)*r,n+.44,t+s*i],[.1,.72,1.32],`#292e30`),$([e+(o+.72)*r,n+.44,t+s*i],[.1,.72,1.32],`#292e30`));for(let o of[-9.4,-5.2,-1,3.2,7.4,11.2])a.push($([e+o*r,n+.52,t-6.1*i],[.46,.88,.46],`#233c2e`),$([e+o*r,n+.98,t-6.1*i],[.5,.14,.5],`#1a2f24`,[.15,0,0]),$([e+o*r,n+.56,t-6.1*i-.24],[.15,.15,.02],`#dce3dc`));return{boxes:a,cyls:[$([e+16.4*r,n+.55,t-2],[.12,1.1,.12],`#24272b`),$([e+16.4*r,n+1.08,t-2],[.56,.28,.56],`#1e2124`)]}},[e,t,n,r,i]);return dt(()=>[{kind:`box`,x:e+13.6*r,z:t,hw:1.15,hd:1.5,rot:0},{kind:`box`,x:e-13.6*r,z:t,hw:1.9,hd:4.5,rot:0}],[e,t,r]),(0,G.useLayoutEffect)(()=>{yt(e,t,14,.5)},[e,t]),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.box(),material:o,position:[e-13.6*r,n+1.72,t],scale:[4.2*r,3.44,11.4*i],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:o,position:[e+13.6*r,n+1.62,t],scale:[2.1*r,3.24,3.4*i],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:o,position:[e+13.6*r,n+4.5,t],scale:[1.8*r,2.8,2.65*i],castShadow:!0,receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:o,position:[e+13.6*r,n+6.02,t],scale:[2.05*r,.24,2.95*i],castShadow:!0}),(0,K.jsx)(go,{pieces:s}),(0,K.jsx)(go,{pieces:c,shape:`cyl`})]})}function Ao(){let e=Zo[0],t=Zo[1],n=(0,G.useMemo)(()=>W(e,t),[e,t]),r=(0,G.useMemo)(()=>Co(),[]),i=(0,G.useMemo)(()=>wo(),[]),a=(0,G.useMemo)(()=>({green:F({color:`#173626`,roughness:.42,metalness:.32,rim:.35}),gold:F({color:`#cfa149`,roughness:.34,metalness:.58,rim:.45}),hand:F({color:`#141516`,roughness:.4,metalness:.3}),mulch:F({color:`#32261e`,roughness:.98,rim:.1}),stone:F({color:`#9f998e`,roughness:.92,rim:.2}),dial:new fe({map:r,roughness:.72,metalness:.05}),plaque:new fe({map:i,roughness:.45,metalness:.35})}),[r,i]);(0,G.useLayoutEffect)(()=>()=>{r.dispose(),i.dispose(),a.dial.dispose(),a.plaque.dispose()},[r,i,a]);let s=(0,G.useRef)([]),c=(0,G.useRef)([]);o(()=>{let e=new Date,t=e.getSeconds()+e.getMilliseconds()/1e3,n=e.getMinutes()+t/60,r=e.getHours()%12+n/60,i=-(n/60)*Math.PI*2,a=-(r/12)*Math.PI*2;for(let e=0;e<4;e++)s.current[e]&&(s.current[e].rotation.z=i),c.current[e]&&(c.current[e].rotation.z=a)});let{clockParts:l,flora:u}=(0,G.useMemo)(()=>{let r=[$([e,n+.06,t],[1.18,.12,1.18],`#4f6d5c`),$([e,n+.22,t],[.84,.22,.84],`#173626`),$([e,n+.34,t],[.76,.06,.76],`#cfa149`),$([e,n+.95,t],[.64,1.18,.64],`#173626`),$([e,n+1.58,t],[.74,.1,.74],`#cfa149`),$([e,n+3.56,t],[.92,.32,.92],`#173626`),$([e,n+4.18,t],[1.08,1.04,1.08],`#173626`),$([e,n+4.76,t],[1.14,.12,1.14],`#cfa149`)];for(let i of[-.42,.42])for(let a of[-.42,.42])r.push($([e+i,n+3.32,t+a],[.09,.16,.09],`#cfa149`));let i=[],a=[`#ebba34`,`#f28240`,`#eb6c94`,`#df4d36`];for(let r=0;r<16;r++){let o=r/16*Math.PI*2,s=1.65+r%3*.48,c=e+Math.cos(o)*s,l=t+Math.sin(o)*s;i.push($([c,n+.22,l],[.46,.42,.46],r%2==0?`#5b7a38`:`#798c40`),$([c+Math.cos(o)*.1,n+.48,l+Math.sin(o)*.1],[.18,.18,.18],a[r%a.length]))}return{clockParts:r,flora:i}},[e,t,n]);dt(()=>[{kind:`circle`,x:e,z:t,r:.9}],[e,t]),(0,G.useLayoutEffect)(()=>{yt(e,t,2.2,.52)},[e,t]);let d=[{pos:[0,0,.55],rot:0},{pos:[0,0,-.55],rot:Math.PI},{pos:[.55,0,0],rot:Math.PI/2},{pos:[-.55,0,0],rot:-Math.PI/2}];return(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(24),material:a.stone,position:[e,n+.025,t],scale:[6.1,.05,6.1],receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(24),material:a.mulch,position:[e,n+.035,t],scale:[5.7,.05,5.7],receiveShadow:!0}),(0,K.jsx)(go,{pieces:l}),(0,K.jsx)(go,{pieces:u,shape:`cyl`}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(16),material:a.green,position:[e,n+2.45,t],scale:[.38,1.75,.38],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(16),material:a.gold,position:[e,n+3.24,t],scale:[.56,.16,.56]}),(0,K.jsx)(`mesh`,{geometry:M.cone(4),material:a.green,position:[e,n+5.05,t],rotation:[0,Math.PI/4,0],scale:[1.38,.55,1.38],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cone(8),material:a.gold,position:[e,n+5.42,t],scale:[.14,.32,.14]}),(0,K.jsx)(`mesh`,{geometry:M.box(),material:a.green,position:[e-.335,n+1.05,t],rotation:[0,-Math.PI/2,0],scale:[.76,.62,.04],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:a.plaque,position:[e-.36,n+1.05,t],rotation:[0,-Math.PI/2,0],scale:[.72,.58,1]}),(0,K.jsx)(`group`,{position:[e,n+4.18,t],children:d.map((e,t)=>(0,K.jsxs)(`group`,{position:e.pos,rotation:[0,e.rot,0],children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(24),material:a.gold,rotation:[Math.PI/2,0,0],scale:[.92,.04,.92]}),(0,K.jsx)(`mesh`,{geometry:M.plane(),material:a.dial,position:[0,0,.024],scale:[.88,.88,1]}),(0,K.jsx)(`group`,{ref:e=>{s.current[t]=e},position:[0,0,.036],children:(0,K.jsx)(`mesh`,{geometry:M.box(),material:a.hand,position:[0,.14,0],scale:[.022,.3,.012]})}),(0,K.jsx)(`group`,{ref:e=>{c.current[t]=e},position:[0,0,.042],children:(0,K.jsx)(`mesh`,{geometry:M.box(),material:a.hand,position:[0,.095,0],scale:[.03,.2,.014]})}),(0,K.jsx)(`mesh`,{geometry:M.sphere(8),material:a.gold,position:[0,0,.048],scale:.045})]},t))})]})}function jo({center:e,radius:t=3.35,withPaAndBenches:n=!1}){let r=e[0],i=e[1],a=(0,G.useMemo)(()=>W(r,i),[r,i]),{posts:o,rails:s,speakers:c,benches:l}=(0,G.useMemo)(()=>{let e=[],o=[],s=[],c=[];for(let c=0;c<8;c++){let l=c/8*Math.PI*2+Math.PI/8,u=r+Math.cos(l)*t,d=i+Math.sin(l)*t;e.push($([u,a+1.65,d],[.22,2.8,.22],`#f7f9fc`));let f=(l+((c+1)/8*Math.PI*2+Math.PI/8))*.5;if(c!==2&&c!==6){let n=r+Math.cos(f)*t,s=i+Math.sin(f)*t,c=t*.75;o.push($([n,a+.96,s],[c,.09,.1],`#f7f9fc`,[0,-f+Math.PI/2,0]),$([n,a+.42,s],[c,.08,.1],`#f7f9fc`,[0,-f+Math.PI/2,0]));for(let t of[-.75,-.38,0,.38,.75]){let r=n-Math.sin(f)*t,i=s+Math.cos(f)*t;e.push($([r,a+.68,i],[.06,.62,.06],`#f7f9fc`))}}if(n&&c%2==0){let e=r+Math.cos(f)*(t-.15),n=i+Math.sin(f)*(t-.15);s.push($([e,a+2.66,n],[.36,.52,.3],`#1f2328`,[.25,-f+Math.PI/2,0]))}}for(let e of[Math.PI*.75,-Math.PI*.25]){let n=r+Math.cos(e)*(t+.38),s=i+Math.sin(e)*(t+.38);o.push($([n,a+.09,s],[2.2,.18,.65],`#d6d0c4`,[0,-e+Math.PI/2,0]))}return n&&c.push($([r,a+.54,i-t*.68],[2,.1,.54],`#e4dcd0`,[0,0,0]),$([r-t*.68,a+.54,i],[2,.1,.54],`#e4dcd0`,[0,Math.PI/2,0])),{posts:e,rails:o,speakers:s,benches:c}},[r,i,a,t,n]);(0,G.useLayoutEffect)(()=>{yt(r,i,t+1.8,.48)},[r,i,t]);let u=(0,G.useMemo)(()=>F({color:`#d4cdc0`,roughness:.9,rim:.2}),[]),d=(0,G.useMemo)(()=>F({color:`#2582da`,roughness:.55,metalness:.18,rim:.38}),[]),f=(0,G.useMemo)(()=>F({color:`#f7f9fc`,roughness:.8,rim:.3}),[]),p=t*2.2,m=t*2.5;return(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(8),material:u,position:[r,a+.08,i],rotation:[0,Math.PI/8,0],scale:[p,.16,p],receiveShadow:!0,castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(8),material:f,position:[r,a+3.04,i],rotation:[0,Math.PI/8,0],scale:[m*.94,.18,m*.94],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cone(8),material:d,position:[r,a+3.78,i],rotation:[0,Math.PI/8,0],scale:[m,1.5,m],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(8),material:f,position:[r,a+4.5,i],rotation:[0,Math.PI/8,0],scale:[2.65,.54,2.65],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cone(8),material:d,position:[r,a+5.12,i],rotation:[0,Math.PI/8,0],scale:[3.15,.92,3.15],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(8),material:f,position:[r,a+5.64,i],scale:[.14,.28,.14]}),(0,K.jsx)(go,{pieces:o,shape:`cyl`}),(0,K.jsx)(go,{pieces:s}),(0,K.jsx)(go,{pieces:c}),(0,K.jsx)(go,{pieces:l})]})}function Mo(){return(0,K.jsx)(jo,{center:Z,radius:3.05,withPaAndBenches:!0})}function No({onSwing:e,setOnSwing:t,talk:n}){let r=Xo[0]-.7,i=Xo[1],a=(0,G.useMemo)(()=>W(r,i),[r,i]),s=(0,G.useRef)(null),c=(0,G.useRef)(null),l=(0,G.useRef)(0),u=(0,G.useRef)(0),d=(0,G.useRef)(0),f=(0,G.useRef)(0),p=(0,G.useRef)(0),m=(0,G.useRef)(!1),h=(0,G.useRef)(!1),g=(0,G.useMemo)(()=>({frame:F({color:`#1f5a94`,roughness:.45,metalness:.35,rim:.3}),chain:F({color:`#b4bec7`,roughness:.35,metalness:.65,rim:.45}),seat:F({color:`#d44234`,roughness:.72,rim:.28})}),[]),_=(0,G.useCallback)(()=>{t(!1),k.posing=e=>{e.root.position.set(0,0,0),e.root.rotation.set(0,0,0),k.posing=null},k.puppet=null,en.hold(null),k.holdControl(`swings`,!1),A.getState().setPrompt(null);let e=i+1.45;k.playerPos.set(r,po(r,e),e),k.playerFacing=0},[t,r,i]);(0,G.useEffect)(()=>{if(!e)return;let t=e=>{p.current=D.clamp(p.current-e.movementY*.04,-2.4,2.4)},n=e=>{if(e.code!==`Escape`)return;let t=A.getState();t.phase!==`playing`||t.dialogue||(e.stopImmediatePropagation(),e.preventDefault(),_())};return window.addEventListener(`mousemove`,t),window.addEventListener(`keydown`,n,{capture:!0}),()=>{window.removeEventListener(`mousemove`,t),window.removeEventListener(`keydown`,n,{capture:!0})}},[e,_]),(0,G.useEffect)(()=>()=>{k.holdControl(`swings`,!1),k.posing&&=e=>{e.root.position.set(0,0,0),e.root.rotation.set(0,0,0),k.posing=null}},[]),o((t,n)=>{let r=Math.min(n,.05),i=t.clock.elapsedTime;if(c.current&&(c.current.rotation.x=Math.sin(i*1.45)*.055),!e){l.current=P(l.current,0,4,r),u.current=0,s.current&&(s.current.rotation.x=-l.current);return}let a=A.getState();if(a.phase!==`playing`)return;if(a.dialogue?h.current=!0:h.current&&(h.current=!1,f.current=Math.max(f.current,.25)),f.current>0&&(f.current-=r),!a.dialogue&&f.current<=0){if(ve()||Se.jumpPressed){_();return}a.setPrompt({verb:`sit`,label:`W / S to swing · E or Space to step off`,hold:0})}let o=0;if(!a.dialogue){let e=Se.moveY*4.4,t=p.current*1.8;p.current=P(p.current,0,5,r);let n=Math.abs(e)<.05&&Math.abs(l.current)<.12?Math.cos(i*2.1)*.55:0;o=e+t+n}let m=-4.856435643564357*Math.sin(l.current)-.58*u.current+o;u.current+=m*r,l.current=D.clamp(l.current+u.current*r,-.82,.82),d.current>0&&(d.current-=r),Math.abs(u.current)>.65&&Math.abs(l.current)<.14&&d.current<=0&&(Fe.cue(`swingCreak`),d.current=1.05),s.current&&(s.current.rotation.x=-l.current)});let v=(0,G.useCallback)(()=>{e||(t(!0),l.current=.08,u.current=1.15,f.current=.45,k.holdControl(`swings`,!0),k.puppet={path:[],facing:0,pace:0,slide:!0,arrived:!0},k.playerPos.set(r,a,i),k.playerFacing=0,k.posing=e=>{let t=l.current,n=2.02,r=2.62-n*Math.cos(t),i=n*Math.sin(t);e.root.position.set(0,(r-.31)/.93,-i/.93),e.root.rotation.set(t,0,0),e.sit(1,.38),e.reach(0,ys,1),e.reach(1,bs,1)},en.hold({pos:[r+2.9,a+1.85,i+3.2],look:[r,a+1.15,i+.35],duration:.8,fov:54}),m.current||(m.current=!0,n(`town.swings`)),Fe.cue(`swingCreak`))},[e,t,r,a,i,n]);return(0,K.jsxs)(`group`,{children:[(0,K.jsxs)(`group`,{ref:s,position:[r,a+2.62,i],children:[[-.26,.26].map(e=>(0,K.jsx)(`mesh`,{geometry:M.cylinder(6),material:g.chain,position:[e,-1.01,0],scale:[.024,2.02,.024]},e)),(0,K.jsx)(`mesh`,{geometry:M.softBox(.03),material:g.seat,position:[0,-2.02,0],scale:[.52,.06,.26],castShadow:!0})]}),(0,K.jsxs)(`group`,{ref:c,position:[r+1.4,a+2.62,i],children:[[-.26,.26].map(e=>(0,K.jsx)(`mesh`,{geometry:M.cylinder(6),material:g.chain,position:[e,-1.01,0],scale:[.024,2.02,.024]},e)),(0,K.jsx)(`mesh`,{geometry:M.softBox(.03),material:g.seat,position:[0,-2.02,0],scale:[.52,.06,.26],castShadow:!0})]}),(0,K.jsx)(je,{id:`alder-swings`,verb:`sit`,label:`the swings`,position:[Xo[0],0,Xo[1]],radius:2.8,enabled:()=>!e,onInteract:v})]})}function Po({onSwing:e,setOnSwing:t,talk:n}){let{boxes:r,cyls:i,hoops:a}=(0,G.useMemo)(()=>{let e=W(X[0],X[1]),t=W(Y[0],Y[1]),n=W(Jo[0],Jo[1]),r=Xo[0],i=Xo[1],a=.78,o=[$([Jo[0],n+1.1,Jo[1]-2.9],[1.9,.16,1.9],`#c9935b`),$([Jo[0],n+2.3,Jo[1]-2.9],[2.2,.6,2.2],`#2582da`),$([Jo[0]+2.4,n+.7,Jo[1]+2.9],[1.8,.14,1.2],`#e6a532`,[0,0,-.4]),$([X[0]-2*a,e+1.25,X[1]],[2.2*a,.14,2.2*a],`#c9935b`),$([X[0]+2*a,e+1.45,X[1]],[2.2*a,.14,2.2*a],`#c9935b`),$([X[0],e+1.35,X[1]],[2.1*a,.09,1.05*a],`#9e6b43`,[0,0,.1]),$([X[0]-2*a,e+2.85,X[1]],[2.6*a,.68,2.6*a],`#2582da`),$([X[0]+2*a,e+3.05,X[1]],[2.6*a,.68,2.6*a],`#b84a39`),$([X[0]+3.6*a,e+.82,X[1]+1.4*a],[.76,.12,2.2],`#e6a532`,[.54,.45,0]),$([X[0]-2*a,e+.68,X[1]+1.7*a],[.88,.1,1.65],`#6c8b74`,[-.62,0,0]),$([r,e+2.62,i],[3.5,.13,.13],`#1f5a94`),$([X[0]+1.2,e+2.65,X[1]-4.8],[7.6,.07,.07],`#68737d`)],s=[];for(let t of[X[0]-2*a,X[0]+2*a])for(let n of[-.9*a,.9*a])for(let r of[-.9*a,.9*a])s.push($([t+n,e+1.4,X[1]+r],[.13,2.8,.13],`#6f4a32`));for(let t of[r-1.72,r+1.72])s.push($([t,e+1.32,i-.62],[.11,2.75,.11],`#1f5a94`,[.22,0,0]),$([t,e+1.32,i+.62],[.11,2.75,.11],`#1f5a94`,[-.22,0,0]));for(let t of[X[0]-2.6,X[0]+5])s.push($([t,e+1.38,X[1]-5.25],[.12,2.85,.12],`#5c402c`,[.2,0,0]),$([t,e+1.38,X[1]-4.35],[.12,2.85,.12],`#5c402c`,[-.2,0,0]));return s.push($([Y[0]-1.5,t+1.2,Y[1]-1.5],[.16,2.4,.16],`#2582da`),$([Y[0]+1.6,t+1.1,Y[1]+1.8],[.16,2.2,.16],`#e66c40`)),{boxes:o,cyls:s,hoops:[$([Y[0],t+.15,Y[1]],[3.2,3.2,1.3],`#39a0ca`,[0,.35,0]),$([Y[0]+1,t+.15,Y[1]-1.2],[2.4,2.4,1.2],`#f0a83a`,[0,-.55,0]),$([Y[0]-1.1,t+.15,Y[1]+1.2],[2.2,2.2,1.2],`#e05344`,[0,.9,0])]}},[]),o=(0,G.useMemo)(()=>F({color:`#6999b3`,roughness:.85,rim:.22}),[]),s=(0,G.useMemo)(()=>F({color:`#dfd6c5`,roughness:.92,rim:.18}),[]),c=(0,G.useMemo)(()=>F({color:`#dec28d`,roughness:.96,rim:.12}),[]),l=W(Y[0],Y[1]),u=W(Jo[0],Jo[1]);return(0,G.useLayoutEffect)(()=>{yt(X[0],X[1],8.5,.34),yt(Y[0],Y[1],9.2,.32)},[]),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(28),material:s,position:[Y[0],l+.03,Y[1]],scale:[17,.06,17],receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(28),material:o,position:[Y[0],l+.045,Y[1]],scale:[14.2,.06,14.2],receiveShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cylinder(20),material:c,position:[Jo[0],u+.03,Jo[1]],scale:[15,.05,19],receiveShadow:!0}),(0,K.jsx)(jo,{center:Yo,radius:2.75}),(0,K.jsx)(go,{pieces:r}),(0,K.jsx)(go,{pieces:i,shape:`cyl`}),(0,K.jsx)(go,{pieces:a,shape:`torus`}),(0,K.jsx)(No,{onSwing:e,setOnSwing:t,talk:n})]})}function Fo(){let{planks:e,pilings:t}=(0,G.useMemo)(()=>{let e=-53.6,t=45.5,n=W(-53.300000000000004,t),r=Math.max(.040000000000000036,n+.04),i=[$([-53.35,n+.035,t],[1.1,.09,2.05],`#7a5438`),$([e-2,r,t],[4.8,.12,1.9],`#8c6242`),$([e-4.6,r,t],[2.1,.12,4.6],`#8c6242`),$([e-1.95,r+.88,t-.82],[3.5,.08,.08],`#9e714e`),$([e-1.95,r+.88,46.32],[3.5,.08,.08],`#9e714e`),$([e-5.6,r+.88,t],[.1,.09,4.5],`#9e714e`),$([e-4.6,r+.88,t-2.25],[2,.09,.1],`#9e714e`),$([e-4.6,r+.88,47.75],[2,.09,.1],`#9e714e`)],a=[];for(let[n,i]of[[-.25,-.82],[-.25,.82],[-2.2,-.82],[-2.2,.82],[-3.65,-2.1],[-3.65,2.1],[-5.5,-2.1],[-5.5,0],[-5.5,2.1]])a.push($([e+n,r-.35,t+i],[.16,2.4,.16],`#5e402b`));return{planks:i,pilings:a}},[]);return(0,K.jsxs)(`group`,{children:[(0,K.jsx)(go,{pieces:e}),(0,K.jsx)(go,{pieces:t,shape:`cyl`})]})}function Io(){let{boxes:e,poles:t,cones:n}=(0,G.useMemo)(()=>{let e=W(60.5,-26.6),t=W(Qo[0],Qo[1]),n=W(95.9,-61.2),r=W(93.2,7.5),i=W(31.3,19.7),a=W(60,-102.5),o=W(44.9,85.7),s=[$([60.5,e+.05,-26.6],[11,.1,9.6],`#cfc7b9`),$([60.5,e+1.55,-26.6],[6.8,3,5.8],`#c9bea7`),$([60.5,e+1.2,-29.8],[3.4,.16,.6],`#f7f9fc`),...[[72.1,-36.7,n],[72.1,-16.3,r],[49,-12.2,i]].flatMap(([e,t,n])=>[$([e,n+.06,t],[1,.05,1],`#f7f7f7`,[0,Math.PI/4,0]),$([e+5.4,n+.06,t-5.4],[.6,.05,.6],`#f7f7f7`),$([e-5.4,n+.06,t+5.4],[.6,.05,.6],`#f7f7f7`),$([e-2.7,n+1.9,t+2.7],[5.2,3.8,.12],`#3b434a`,[0,-Math.PI/4,0]),$([e+8.2,n+1.05,t-9.5],[4,2,1.3],`#6b4d38`),$([e+8.2,n+2.1,t-9.5],[4.3,.16,1.6],`#2582da`)]),$([60,a+.03,-102.5],[21.6,.06,21.6],`#356346`),$([54.6,a+.05,-102.5],[7.2,.05,16],`#2d5b88`),$([65.4,a+.05,-102.5],[7.2,.05,16],`#2d5b88`),...[54.6,65.4].flatMap(e=>[$([e,a+.5,-102.5],[7,.84,.05],`#cfd6de`),$([e,a+.94,-102.5],[7.05,.06,.07],`#ffffff`)]),$([44.9,o+2,69.4],[4.4,.12,.12],`#f4f6f8`),$([44.9,o+2,96.6],[4.4,.12,.12],`#f4f6f8`),$([Qo[0],t+.25,Qo[1]],[4.6,.5,4.6],`#cbc2b2`),$([80.2,n+14.5,-42.2],[2,.26,.26],`#dbe2e8`),$([112.2,n+14.5,-74.8],[2,.26,.26],`#dbe2e8`),$([78.9,r+14.5,19],[2,.26,.26],`#dbe2e8`),$([111.5,r+14.5,-5.4],[2,.26,.26],`#dbe2e8`),$([21.8,i+14.5,32.6],[2,.26,.26],`#dbe2e8`),$([51.7,i+14.5,32.6],[2,.26,.26],`#dbe2e8`)],c=[$([60.5,e+3.85,-26.6],[9,1.65,8.2],`#2582da`,[0,Math.PI/4,0])];return{boxes:s,poles:[$([42.7,o+1,69.4],[.12,2,.12],`#f4f6f8`),$([47.1,o+1,69.4],[.12,2,.12],`#f4f6f8`),$([42.7,o+1,96.6],[.12,2,.12],`#f4f6f8`),$([47.1,o+1,96.6],[.12,2,.12],`#f4f6f8`),$([Qo[0],t+.85,Qo[1]],[.8,1.25,.8],`#6ea8c9`),$([Qo[0],t+1.45,Qo[1]],[.32,.75,.32],`#d9eef8`),$([80.2,n+7.2,-42.2],[.26,14.5,.26],`#4b525a`),$([112.2,n+7.2,-74.8],[.26,14.5,.26],`#4b525a`),$([78.9,r+7.2,19],[.26,14.5,.26],`#4b525a`),$([111.5,r+7.2,-5.4],[.26,14.5,.26],`#4b525a`),$([21.8,i+7.2,32.6],[.26,14.5,.26],`#4b525a`),$([51.7,i+7.2,32.6],[.26,14.5,.26],`#4b525a`),$([-123.3,W(-123.3,-12)+1.15,-12],[.12,2.3,.12],`#e66c40`)],cones:c}},[]);return(0,G.useLayoutEffect)(()=>{yt(60.5,-26.6,6.2,.4),yt(60,-102.5,10.5,.28),yt(Qo[0],Qo[1],3.8,.34)},[]),(0,K.jsxs)(`group`,{children:[(0,K.jsx)(go,{pieces:e}),(0,K.jsx)(go,{pieces:t,shape:`cyl`}),(0,K.jsx)(go,{pieces:n,shape:`cone`})]})}function Lo({reunionStarted:e,reunionBroken:t,setReunionStarted:n,onStartReunion:i,onReunionBreak:a}){let{camera:s,scene:c}=r(),l=A(e=>e.dialogue),u=(0,G.useRef)(0),d=(0,G.useRef)(0),f=(0,G.useRef)(!1),p=(0,G.useRef)(!1),m=(0,G.useRef)([]),h=(0,G.useMemo)(()=>new S(`#2c3c4f`),[]);return(0,G.useEffect)(()=>()=>{m.current.forEach(clearTimeout),m.current=[],delete document.documentElement.dataset.nervous,k.holdControl(`hill-reunion`,!1),k.camDistanceTarget=4.85},[]),(0,G.useEffect)(()=>{!e||l!==null||p.current||(p.current=!0,delete document.documentElement.dataset.nervous,m.current.push(setTimeout(()=>{a(),Fe.setMusicIntensity(.24),Fe.distantThunder(.84),A.getState().showWhisper(`…only a few steps—`,`murmur`)},1250),setTimeout(()=>{A.getState().setNarration(`And then the warmth went quiet.`)},2650),setTimeout(()=>{A.getState().transitionToChapter(`stormRoad`,`HARBOR PARK. TOTAL DARKNESS.`)},4300)))},[e,l,a]),o((r,a)=>{let o=Math.min(a,.05),l=r.clock.elapsedTime,p=A.getState();if(p.phase===`playing`){if(!e){let e=Math.hypot(k.playerPos.x-fs[0],k.playerPos.z-fs[1]);if(e<=13.5&&k.playerPos.y>=Q.height*.62){f.current||(f.current=!0,document.documentElement.dataset.nervous=`true`,u.current=1.15),u.current+=o,u.current>=1.35&&(u.current=0,Fe.cue(`heartbeat`));let t=s,r=p.settings.reduceCameraMotion||p.settings.reduceMotion;if(k.camDistanceTarget=4.05,!en.isActive()&&!r){let e=P(t.fov,49,5.5,o);Math.abs(t.fov-e)>.01&&(t.fov=e,t.updateProjectionMatrix()),k.camPitch=D.clamp(k.camPitch+Math.sin(l*2.7)*55e-5,-.42,1.02)}e<=1.85&&k.playerSpeed<.16&&!p.dialogue&&!p.cinematic?(d.current+=o,d.current>=.75&&(n(!0),i())):d.current=0}else f.current&&(f.current=!1,delete document.documentElement.dataset.nervous,k.camDistanceTarget=4.85,d.current=0);return}t&&c.fog instanceof he&&c.fog.color.lerp(h,Math.min(1,o*1.15))}}),null}function Ro({gazeboDone:e,onWaypointChange:t}){let n=(0,G.useRef)(0),r=(0,G.useRef)(e);return(0,G.useEffect)(()=>{r.current!==e&&(r.current=e,n.current=0,t(0))},[e,t]),o(()=>{let r=e?hs:ms,i=k.playerPos.x,a=k.playerPos.z,o=n.current;if(o<r.length-1){let e=r[o],s=r[o+1],c=Math.hypot(i-e[0],a-e[1]),l=Math.hypot(i-s[0],a-s[1]);(c<14||l+3<c)&&(o+=1,n.current=o,t(o))}}),null}function zo({positions:e}){let t=(0,G.useRef)(null),n=(0,G.useMemo)(()=>new se(1.45,3.6,26,16,1,!0),[]),r=(0,G.useMemo)(()=>new c({vertexShader:ws,fragmentShader:Ts,uniforms:{uColor:{value:new S(`#ffd068`)},uOpacity:{value:.125},uTime:{value:0},fogColor:{value:new S(`#000000`)},fogNear:{value:1},fogFar:{value:100}},transparent:!0,depthWrite:!1,side:2,blending:2,toneMapped:!1,fog:!0}),[]);return(0,G.useLayoutEffect)(()=>()=>{n.dispose(),r.dispose()},[n,r]),(0,G.useLayoutEffect)(()=>{let n=t.current;if(!n||e.length===0)return;let r=new E(0,1,0),i=new E(.74,.96,.64).normalize(),a=new C().setFromUnitVectors(r,i),o=new p;e.forEach(([e,t,r],s)=>{let c=26*.44;o.position.set(e+i.x*c,t-.5+i.y*c,r+i.z*c),o.quaternion.copy(a),o.scale.set(1,1,1),o.updateMatrix(),n.setMatrixAt(s,o.matrix)}),n.instanceMatrix.needsUpdate=!0,n.computeBoundingSphere()},[e]),o(e=>{r.uniforms.uTime.value=e.clock.elapsedTime}),e.length===0?null:(0,K.jsx)(`instancedMesh`,{ref:t,args:[void 0,void 0,e.length],geometry:n,material:r,frustumCulled:!1,renderOrder:8})}function Bo({stage:e}){let t=(0,G.useRef)(null),n=(0,G.useMemo)(()=>new S(`#e89942`),[]),r=(0,G.useMemo)(()=>new S(`#ffca6a`),[]),i=(0,G.useMemo)(()=>new S(`#5a789a`),[]);return o((a,o)=>{let s=t.current;if(!s)return;let c=e===0?.55:e===1?1.85:e===2?2.7:3.5,l=e===0?i:e>=2?r:n;s.intensity=P(s.intensity,c,1.5,o),s.color.lerp(l,Math.min(1,o*1.4))}),(0,K.jsx)(`pointLight`,{ref:t,color:`#e89942`,intensity:1.85,distance:75,decay:1.5,position:[0,12,0]})}function Vo(){let[e,t]=(0,G.useState)(0),[n,r]=(0,G.useState)(!1),[i,a]=(0,G.useState)(!1),[o,s]=(0,G.useState)(!1),[c,l]=(0,G.useState)(!1),[u,d]=(0,G.useState)(!1),[f,p]=(0,G.useState)(!1),[m,h]=(0,G.useState)(!1),[g,_]=(0,G.useState)(0),v=(0,G.useRef)([]),y=(0,G.useCallback)(()=>{v.current.forEach(clearTimeout),v.current=[]},[]);(0,G.useEffect)(()=>(k.questGuideSeconds=14,k.camPitch=.11,()=>{y(),delete document.documentElement.dataset.nervous,k.holdControl(`gazebo-beat`,!1),k.holdControl(`hill-reunion`,!1),k.holdControl(`swings`,!1),k.posing=null,k.puppet=null,en.hold(null)}),[y]),Oa(()=>{let e=Ce.town;A.getState().showChapterCard(e.title,e.subtitle)},.55);let b=u?hs:ms,x=b[Math.min(g,b.length-1)];Ea([x[0],W(x[0],x[1]),x[1]],u?g<b.length-1?`follow the long trail north`:`the top of the hill`:g<b.length-1?`follow the trail east`:`the gazebo`);let S=(0,G.useCallback)(e=>{A.getState().startDialogue(De(e)),Fe.cue(`ui`)},[]),C=(0,G.useCallback)(()=>{if(i||u)return;y(),a(!0);let e=Z[0],t=Z[1],n=W(e,t);k.holdControl(`gazebo-beat`,!0),k.puppet={path:[],facing:0,pace:0,slide:!0,arrived:!0},k.playerPos.set(e,n+.16,t-2.05),k.playerFacing=0,k.posing=e=>{e.sit(1,.44),e.reach(0,xs,.8),e.reach(1,Ss,.8)},en.hold({pos:[e-1.85,n+1.9,t+1.65],look:[e+.75,n+1.15,t-2.1],duration:.95,fov:50}),S(`town.gazeboSit`),v.current.push(setTimeout(()=>{A.getState().showWhisper(`still... only a few steps behind`,`love`),s(!0)},2e3),setTimeout(()=>{s(!1),l(!0)},5500),setTimeout(()=>{k.posing=null,k.puppet=null,k.playerPos.set(e,n+.16,t),en.hold(null),k.holdControl(`gazebo-beat`,!1),a(!1),d(!0),k.questGuideSeconds=18,S(`town.gazeboAfter`)},6700))},[y,u,i,S]),ee=(0,G.useCallback)(()=>{p(!0);let e=fs[0],t=fs[1],n=W(e,t),r=Math.cos(ps),i=Math.sin(ps),a=e+.42*r+.08*i,o=t-.42*i+.08*r;k.holdControl(`hill-reunion`,!0),k.puppet={path:[],facing:ps-.18,pace:0,slide:!0,arrived:!0},k.playerPos.set(a,n+.06,o),k.playerFacing=ps-.18,k.posing=e=>{e.sit(1,.46)};let s=e-i*2.8-r*.85,c=t-r*2.8+i*.85;en.hold({pos:[s,n+1.98,c],look:[e+i*22+r*1.4,n-4.5,t+r*22-i*1.4],duration:1.1,fov:48}),S(`town.hillReunion`)},[S]),te=(0,G.useCallback)(()=>{h(!0)},[]),ne=(0,G.useMemo)(()=>{let e=fs[0],t=fs[1],n=W(e,t),r=Math.cos(ps),i=Math.sin(ps);return[e-.42*r+.06*i,n+.48,t+.42*i+.06*r]},[]),w=(0,G.useMemo)(()=>{let e=Z[0],t=Z[1];return[e+2.05,W(e,t)+.16,t-2.05]},[]),re=(0,G.useMemo)(()=>{let e=Le(303),t=[];for(let n=0;n<245;n++){let n=(e()-.5)*270,r=(e()-.5)*252;if(mo(n,r,4.1)||io(n,r)<1.2||ao(n,r)<1.2||oo(n,r)<1.25||so(n,r)<1.25||ho(n,r)||n>Q.x-10&&n<Q.x+36&&r>Q.z-10&&r<Q.z+36||Math.hypot(n-Q.x,r-Q.z)<14||no(n,r,-51,53.25,Q.x,Q.z)<256||n>-118&&n<-72&&r>-16&&r<38||Math.hypot(n-Z[0],r-Z[1])<8||Math.hypot(n-Zo[0],r-Zo[1])<6.5)continue;let i=e();t.push({x:n,z:r,y:W(n,r),scale:.9+e()*.9,rotation:e()*Math.PI*2,style:io(n,r)<1.48?`willow`:i<.24?`pine`:i<.5?`roadside`:`round`})}for(let[e,n,r]of[[-48.5,-45,1.22],[-44,-50.5,1.45],[-40.5,-44.5,1.16],[-37.5,-52.5,1.32],[-35,-47,1.08]])t.push({x:e,z:n,y:W(e,n),scale:r,rotation:.4,style:`pine`});for(let n=0;n<130;n++){let r=n/130*Math.PI*2+e()*.04,i=139+e()*11,a=128+e()*11,o=Math.cos(r)*i,s=Math.sin(r)*a;o<-118&&Math.abs(s-q[1])<18||mo(o,s,4.1)||co(o,s)||ho(o,s)||t.push({x:o,z:s,y:W(o,s),scale:1+e()*.85,rotation:e()*Math.PI*2,style:n%4==0?`pine`:`round`})}return t},[]),T=(0,G.useCallback)((e,t)=>!mo(e,t,2.2)&&io(e,t)>1.15&&ao(e,t)>1.15&&oo(e,t)>1.18&&so(e,t)>1.18&&!ho(e,t),[]),ie=(0,G.useCallback)((e,t)=>{let n=io(e,t);return n>.88&&n<1.12&&!mo(e,t,2)&&Math.hypot(e- -56.5,t-45.5)>4&&Math.hypot(e- -51,t-53.25)>5},[]),ae=(0,G.useCallback)((e,t)=>{if(!T(e,t))return!1;let n=e-Q.x,r=t-Q.z;if(Math.hypot(n,r)<14||n>-6&&n<Q.radius*.96&&r>-6&&r<Q.radius*.96)return!1;let i=W(e,t);return Math.max(Math.abs(W(e+.9,t)-i),Math.abs(W(e-.9,t)-i),Math.abs(W(e,t+.9)-i),Math.abs(W(e,t-.9)-i))<=.25},[T]),oe=(0,G.useCallback)((e,t)=>{let n=ao(e,t);return n>.88&&n<1.12&&!mo(e,t,2)},[]),se=(0,G.useCallback)((e,t)=>{let n=oo(e,t);return n>.88&&n<1.12&&!mo(e,t,2)},[]),ce=(0,G.useCallback)((e,t)=>{let n=so(e,t);return n>.88&&n<1.12&&!mo(e,t,2)},[]),E=(0,G.useMemo)(()=>F({color:`#c4b59d`,roughness:.96,rim:.16}),[]),D=(0,G.useMemo)(()=>F({color:`#b5894f`,roughness:.42,metalness:.52,rim:.55}),[]),le=(0,G.useMemo)(()=>[[-97,W(-97,12),12],[-79,W(-79,12),12],[-64,W(-64,-10),-10],[-32,W(-32,-12),-12],[-15,W(-15,-24),-24],[41,W(41,-44),-44],[-56,W(-56,48),48],[-34,W(-34,-112),-112],[-82,W(-82,-78),-78]],[]),ue=(0,G.useMemo)(()=>{let e=Math.cos(-Cs),t=Math.sin(-Cs);return le.map(([n,r,i])=>[n*e+i*t,r,-n*t+i*e])},[le]);return(0,K.jsxs)(Ta,{chapter:`town`,palette:Uo,height:po,bounds:{minX:-146,maxX:144,minZ:-134,maxZ:132},spawn:{position:[q[0],0,q[1]],facing:Math.PI/2},ambience:`town`,music:`town`,stars:.08,wind:1.05,surface:`stone`,mist:.36,mistHeight:1.1,mistColor:`#c89248`,fogGround:.22,volumetricLight:.26,volumetricColor:`#ffd272`,children:[(0,K.jsx)(wa,{distance:5.75,lookHeight:1.42}),(0,K.jsx)(Bt,{count:14,height:68,spread:320,color:`#ffd992`,opacity:.54}),(0,K.jsx)(Bo,{stage:m?0:f?3:u?2:1}),(0,K.jsx)(Kt,{height:W,center:[-2,-2],width:520,depth:480,step:2.5,palette:Uo,tint:Ho,season:`autumn`}),(0,K.jsx)(vo,{}),(0,K.jsx)(Do,{}),(0,K.jsx)(At,{count:120,center:[-99,q[1]-6.8],size:[5.2,5.4],height:W,accept:T,colorA:`#8c9a4e`,colorB:`#5d6b34`,seed:721}),(0,K.jsx)(At,{count:120,center:[-99,q[1]+6.8],size:[5.2,5.4],height:W,accept:T,colorA:`#8c9a4e`,colorB:`#5d6b34`,seed:722}),(0,K.jsx)(it,{count:48,center:[-101,q[1]],size:[6.5,16.5],height:W,accept:T,colors:[`#d82828`,`#ee628a`,`#f7f1ea`,`#ef8030`],seed:723}),(0,K.jsx)(je,{id:`park-sign`,verb:`inspect`,label:`the Alder Park entrance sign`,position:[Ko-1.2,0,q[1]],radius:3.8,onInteract:()=>S(`town.parkSign`)}),(0,K.jsx)(bt,{position:[q[0]+1.4,W(q[0]+1.4,q[1]+5)+.06,q[1]+5],rotation:2.15}),(0,K.jsx)(ut,{position:[-96.7,W(-96.7,q[1]-3.8),q[1]-3.8],lit:!0,realLight:!0,intensity:6.5}),(0,K.jsx)(ot,{position:[-96.9,W(-96.9,q[1]+4.8),q[1]+4.8],rotation:.15,arms:[{text:`Long Pavilion (Right)`,angle:.15,height:2.22},{text:`Sand Volleyball (Left)`,angle:2.85,height:1.9},{text:`Clock Tower & Gazebo`,angle:1.48,height:1.58},{text:`Big Sled Hill`,angle:2.12,height:1.26}]}),(0,K.jsx)(et,{position:[-100.9,W(-100.9,q[1]-5.6),q[1]-5.6],rotation:Math.PI/2-.35,scale:.9,text:`Alder Park`,lit:!0}),(0,K.jsx)($e,{position:[-96.3,W(-96.3,q[1]-3.2),q[1]-3.2],rotation:.2,bloom:`#e66b2e`}),(0,K.jsx)($e,{position:[-96.3,W(-96.3,q[1]+3.2),q[1]+3.2],rotation:-.3,bloom:`#f2b238`}),(0,K.jsx)(Oo,{}),(0,K.jsx)(je,{id:`alder-volleyball`,verb:`inspect`,label:`the sand volleyball courts`,position:[qo[0],0,qo[1]+7.2],radius:4,onInteract:()=>S(`town.volleyball`)}),(0,K.jsx)(ko,{}),(0,K.jsx)(at,{from:[J[0]-8.5*.86,J[1]-5.8*.76],to:[J[0]+9.5*.86,J[1]-5.8*.76],height:3.25,sag:.42,count:13,color:Uo.accentWarm,lit:!0}),(0,K.jsxs)(`group`,{position:[J[0]+15.6*.86,W(J[0]+15.6*.86,J[1]-3.6),J[1]-3.6],children:[(0,K.jsx)(`mesh`,{geometry:M.cylinder(8),material:E,position:[0,1.45,0],scale:[.28,2.9,.28],castShadow:!0}),(0,K.jsx)(`mesh`,{geometry:M.cone(10),material:D,position:[0,3.05,0],scale:[.52,.58,.52],castShadow:!0})]}),(0,K.jsx)(je,{id:`town-bell`,verb:`ring`,label:`the pavilion bell`,position:[J[0]+15.6*.86,0,J[1]-3.6],radius:2.4,onInteract:()=>{Fe.cue(`bell`),S(`town.bell`)}}),(0,K.jsx)(xt,{position:[J[0]+12.2*.86,W(J[0]+12.2*.86,J[1]-6)+.12,J[1]-6],rotation:2.6,content:+(e>0)}),(0,K.jsx)(je,{id:`town-cat`,verb:`pet`,label:`Fig`,position:[J[0]+12.2*.86,0,J[1]-6],radius:2.2,onInteract:()=>{t(e=>e+1),Fe.cue(`pet`),S(e>0?`town.cat.again`:`town.cat`)}}),(0,K.jsx)(Ao,{}),(0,K.jsx)(je,{id:`town-clock-tower`,verb:`inspect`,label:`the clock tower`,position:[Zo[0],0,Zo[1]],radius:3.6,onInteract:()=>S(`town.clockTower`)}),(0,K.jsx)(ut,{position:[Zo[0]+4.8,W(Zo[0]+4.8,Zo[1]-3.8),Zo[1]-3.8],lit:!0,realLight:!0,intensity:6.5}),(0,K.jsx)(Mo,{}),(0,K.jsx)(je,{id:`ty-gazebo-sit`,verb:`sit`,label:`sit in the gazebo`,position:[Z[0],0,Z[1]],radius:3.8,enabled:()=>!i&&!u,onInteract:C}),(0,K.jsx)(je,{id:`ty-gazebo`,verb:`inspect`,label:`the Gazebo`,position:[Z[0],0,Z[1]],radius:3.8,enabled:()=>u,onInteract:()=>S(`town.gazebo`)}),(0,K.jsx)(ct,{position:w,rotation:-Math.PI*.75,presence:o?.44:0,approachFrom:.6,scale:1}),c?(0,K.jsx)(Ye,{kind:`leaf`,count:46,center:[w[0],w[1]+1.2,w[2]],size:[4.5,3.2,4.5],colors:Go.slice(0,5),scale:.14,seed:811}):null,(0,K.jsx)(ut,{position:[Z[0]-4.1,W(Z[0]-4.1,Z[1]+4.1),Z[1]+4.1],lit:!0,realLight:!0,intensity:6}),(0,K.jsx)($e,{position:[Z[0]-3.5,W(Z[0]-3.5,Z[1]-2.4),Z[1]-2.4],rotation:.4,bloom:`#f0b05b`}),(0,K.jsx)($e,{position:[Z[0]+3.5,W(Z[0]+3.5,Z[1]+2.4),Z[1]+2.4],rotation:-.5,bloom:`#d96b43`}),(0,K.jsx)(Dt,{width:68,depth:52,position:[-72.1,vs,51.7],shallow:`#497b74`,deep:`#1e3d42`,glint:Uo.accentWarm,sunDir:Uo.sunDir}),(0,K.jsx)(Dt,{width:54,depth:52,position:[-53.4,vs,74.3],shallow:`#497b74`,deep:`#1e3d42`,glint:Uo.accentWarm,sunDir:Uo.sunDir}),(0,K.jsx)(Fo,{}),(0,K.jsx)(lt,{count:160,center:[-72.1,51.7],size:[64,48],height:W,accept:ie,color:`#878d4a`,seed:69}),(0,K.jsx)(lt,{count:120,center:[-53.4,74.3],size:[54,52],height:W,accept:oe,color:`#7f8846`,seed:72}),(0,K.jsx)(je,{id:`ty-pier`,verb:`inspect`,label:`the fishing pier`,position:[-55.2,0,45.5],radius:3,onInteract:()=>S(`town.pier`)}),(0,K.jsx)(Ot,{path:[[-77.5,53],[-70.7,49],[-64,50.3],[-72.1,57.1]],waterLevel:vs}),(0,K.jsx)(je,{id:`town-ducks`,verb:`inspect`,label:`the pond ducks`,position:[-70.7,0,51.7],radius:4,onInteract:()=>S(`town.ducks`)}),(0,K.jsx)(ut,{position:[-45,W(-45,48),48],lit:!0}),(0,K.jsx)(Po,{onSwing:n,setOnSwing:r,talk:S}),(0,K.jsx)(je,{id:`ty-playground`,verb:`inspect`,label:`the playground & zip line`,position:[X[0],0,X[1]],radius:3.4,onInteract:()=>S(`town.playground`)}),(0,K.jsx)(je,{id:`ty-spraypark`,verb:`inspect`,label:`the Spray Park`,position:[Y[0],0,Y[1]+4.8],radius:3.4,onInteract:()=>S(`town.sprayPark`)}),(0,K.jsx)(Io,{}),(0,K.jsx)(je,{id:`ty-ballfield`,verb:`inspect`,label:`the ballfields`,position:[65.3,0,-21.8],radius:3.5,onInteract:()=>S(`town.ballfield`)}),(0,K.jsx)(je,{id:`ty-courts`,verb:`inspect`,label:`the tennis & pickleball courts`,position:[60,0,-91.5],radius:3.5,onInteract:()=>S(`town.courts`)}),(0,K.jsx)(Dt,{width:22,depth:26,position:[-120.2,vs,-99.1],shallow:`#497b74`,deep:`#1e3d42`,glint:Uo.accentWarm,sunDir:Uo.sunDir}),(0,K.jsx)(Dt,{width:30,depth:36,position:[110.2,vs,-100.7],shallow:`#497b74`,deep:`#1e3d42`,glint:Uo.accentWarm,sunDir:Uo.sunDir}),(0,K.jsx)(lt,{count:60,center:[-120.2,-99.1],size:[24,28],height:W,accept:se,color:`#878d4a`,seed:74}),(0,K.jsx)(lt,{count:85,center:[110.2,-100.7],size:[32,40],height:W,accept:ce,color:`#7c8745`,seed:76}),(0,K.jsx)(Eo,{}),(0,K.jsx)(Da,{position:[ls[0],W(ls[0],ls[1]),ls[1]],radius:7.5,once:!0,onEnter:()=>S(`town.hillHalfway`)}),us.map(([e,t],n)=>(0,K.jsxs)(`group`,{children:[(0,K.jsx)(ut,{position:[e,W(e,t),t],lit:!0}),(0,K.jsx)(Rt,{position:[e,W(e,t)+2.4,t],color:`#ffc878`,size:2.2,intensity:.62})]},`hill-lamp-${n}`)),(0,K.jsx)(Rt,{position:[ds[0]+1,W(ds[0],ds[1])+6.3,ds[1]],color:`#ffd488`,size:4.4,intensity:.9}),(0,K.jsx)(Rt,{position:[Q.x,W(Q.x,Q.z)+2.1,Q.z],color:`#ffdba0`,size:5.2,intensity:.55}),(0,K.jsx)(`group`,{rotation:[0,Cs,0],children:(0,K.jsx)(rt,{positions:[[Q.x*Math.cos(-Cs)+Q.z*Math.sin(-Cs),W(Q.x,Q.z)+1.5,-Q.x*Math.sin(-Cs)+Q.z*Math.cos(-Cs)]],color:`#ffd786`,opacity:.24,height:32,radius:5.2,tilt:.55,azimuth:Cs})}),(0,K.jsx)(nt,{position:[ds[0],W(ds[0],ds[1]),ds[1]],color:Uo.accentWarm,height:6.6,on:!m,realLight:!0,intensity:24,flicker:!1}),(0,K.jsx)(Ro,{gazeboDone:u,onWaypointChange:_}),(0,K.jsx)(bt,{position:[fs[0],W(fs[0],fs[1])+.06,fs[1]],rotation:ps}),m?null:(0,K.jsx)(Ct,{showLegs:!0,position:ne,rotation:ps,turnToward:+!!f,warmth:+!!f}),(0,K.jsx)(je,{id:`hill-bench`,verb:`sit`,label:`sit beside Rowan`,position:[fs[0],0,fs[1]],radius:3.8,enabled:()=>!f,onInteract:ee}),(0,K.jsx)(_t,{points:[[-95,-91],[-90,-92.5],[-85,-90.5]],collide:!1}),(0,K.jsx)(Ye,{kind:`firefly`,count:u?36:16,center:[ds[0],W(ds[0],ds[1])+1.8,ds[1]],size:[15,4,15],color:Uo.accentWarm,seed:79}),(0,K.jsx)(Lo,{reunionStarted:f,reunionBroken:m,setReunionStarted:p,onStartReunion:ee,onReunionBreak:te}),(0,K.jsx)(bt,{position:[-77,W(-77,13)+.06,13],rotation:-.3}),(0,K.jsx)(bt,{position:[-22,W(-22,-21)+.06,-21],rotation:.2}),(0,K.jsx)(bt,{position:[24.5,W(24.5,-29.9)+.06,-29.9],rotation:.4}),(0,K.jsx)(bt,{position:[10.9,W(10.9,-66.6)+.06,-66.6],rotation:-.6}),(0,K.jsx)(ut,{position:[-57.5,W(-57.5,-19.5),-19.5],lit:!0}),(0,K.jsx)(ut,{position:[8.6,W(8.6,-27.5),-27.5],lit:!0}),(0,K.jsx)(ut,{position:[-37.7,W(-37.7,-117.5),-117.5],lit:!0}),(0,K.jsx)(ut,{position:[-119.7,W(-119.7,-118),-118],lit:!0}),(0,K.jsx)(eo,{palette:Uo,trails:gs,height:W,onParkPath:mo,inWaterOrShore:co,inHardscapeZone:ho,mainGate:q,gateArchX:Ko,volleyballPos:qo,pavilionPos:J,clockPos:Zo,gazeboPos:Z,playgroundPos:X,sprayParkPos:Y,hill:Q,canopyPalette:Go,scale:Wo}),(0,K.jsx)(Ft,{trees:re,palette:Uo,trunkColor:`#5c4331`,canopyPalette:Go,sway:.05}),(0,K.jsx)(Qe,{count:34,center:[-2,-2],size:[260,245],height:W,accept:ae,seed:62,color:`#7f786f`,scale:.95}),(0,K.jsx)(At,{count:1800,center:[-2,-2],size:[280,260],height:W,accept:T,colorA:`#7d873e`,colorB:`#55612c`,seed:61}),(0,K.jsx)(it,{count:180,center:[-10,-10],size:[210,195],height:W,accept:T,colors:[`#e89438`,`#f4c752`,`#d45338`,`#e9e2d8`],seed:63}),(0,K.jsx)(pt,{count:140,center:[-2,-2],size:[275,260],height:W,accept:ae,seed:65,colorA:`#a85528`,colorB:`#5e6932`}),(0,K.jsx)(tt,{count:360,center:[-2,-2],size:[260,245],height:W,accept:T,seed:67,color:`#8a5b2d`}),(0,K.jsx)(st,{position:[Zo[0],W(Zo[0],Zo[1])+5.75,Zo[1]],scale:.35,emissive:u,float:!0}),(0,K.jsx)(vt,{id:`biscuit-town`,dialogueId:`dog.biscuit`,dialogueAgainId:`dog.biscuit.again`,position:[-93.2,W(-93.2,7.6),7.6],behavior:`fireflies`,roamRadius:2,seed:23,groundHeight:W}),(0,K.jsx)(vt,{id:`comet-town`,name:jt,coat:`comet`,registerToCompass:!1,dialogueId:`dog.comet`,dialogueAgainId:`dog.comet.again`,position:[-79,W(-79,18),18],behavior:`fireflies`,roamRadius:2.4,seed:24,groundHeight:W}),(0,K.jsx)(mt,{count:12,center:[-72.1,0,51.7],size:[60,.9,46],height:()=>vs,color:`#d69b54`,opacity:.18,ribbonScale:[14,6.5],altitude:.48,seed:711}),(0,K.jsx)(`group`,{rotation:[0,Cs,0],children:(0,K.jsx)(rt,{positions:ue,color:`#ffcf68`,opacity:.165,height:24,radius:3.6,tilt:.62,azimuth:Cs})}),(0,K.jsx)(zo,{positions:le}),(0,K.jsx)(Ye,{kind:`pollen`,count:36,center:[Y[0],W(Y[0],Y[1])+1.2,Y[1]],size:[12,2.4,12],color:`#daf2ff`,scale:.032,opacity:.65,seed:715}),(0,K.jsx)(Ye,{kind:`leaf`,count:210,center:[0,3.6,0],size:[52,11,52],colors:Go.slice(0,5),scale:.135,followPlayer:!0,seed:707}),(0,K.jsx)(Ye,{kind:`leaf`,count:110,center:[Q.x+8,W(Q.x+8,Q.z+8)+3.8,Q.z+8],size:[34,10,34],colors:Go.slice(0,5),scale:.15,seed:709}),(0,K.jsx)(Ye,{kind:`pollen`,count:48,center:[0,2.2,0],size:[72,4.5,72],color:`#ffe5b8`,followPlayer:!0,seed:71}),(0,K.jsx)(Ye,{kind:`firefly`,count:u?42:20,center:[-72.1,1.4,51.7],size:[38,3,38],color:Uo.accentWarm,seed:73}),(0,K.jsx)(Et,{count:11,center:[-27,0,-14],radius:24}),(0,K.jsx)(Nt,{count:9,center:[40,0,-43],radius:10,height:1.6,glowColor:`#ffd288`,seed:717}),(0,K.jsx)(Pt,{count:14,center:[-14,0,-14],altitude:38,radius:115})]})}function Ho(e,t){return io(e,t)<1.12||ao(e,t)<1.12||oo(e,t)<1.12||so(e,t)<1.12?ks:Math.abs(e-72.1)+Math.abs(t+36.7)<9.5||Math.abs(e-72.1)+Math.abs(t+16.3)<9.5||Math.abs(e-49)+Math.abs(t+12.2)<9.5?Os:e>-113&&e<-99&&Math.abs(t-q[1])<6.5||Math.hypot(e-Zo[0],t-Zo[1])<4.5||Math.abs(e-X[0])<8.5&&Math.abs(t-X[1])<9.2?Ds:mo(e,t,1.8)?Es:Math.hypot(e-Q.x,t-Q.z)<Q.radius*.9&&e>Q.x-7&&t>Q.z-7?As:null}var G,K,Uo,Wo,Go,q,Ko,J,qo,Jo,Y,Yo,X,Xo,Zo,Z,Qo,$o,es,ts,ns,rs,is,as,os,ss,cs,Q,ls,us,ds,fs,ps,ms,hs,gs,_s,vs,ys,bs,xs,Ss,$,Cs,ws,Ts,Es,Ds,Os,ks,As,js=t((()=>{G=e(n(),1),ge(),i(),ja(),Ht(),Vt(),St(),ft(),Ke(),It(),Ae(),Tt(),wt(),Ue(),Ie(),Pe(),Me(),tn(),Te(),we(),Ne(),Ze(),to(),K=a(),Uo=kt.town,Wo=.68,Go=[`#c94823`,`#df7c22`,`#e8af34`,`#a72f20`,`#cf6228`,`#426338`,`#2e4f32`],q=[-110,12.5],Ko=-103.5,J=[-86,29],qo=[-84,-5],Jo=[-55.5,.5],Y=[-30,-2.2],Yo=[-35.5,-27.2],X=[-34.5,-39.5],Xo=[-30.5,-33],Zo=[-14.9,-24.3],Z=[41.8,-44.5],Qo=[13.3,-71.1],$o=[[-103.5,12.5],[-106.7,36.4],[-119.3,61.3],[-132.9,86.3],[-132.5,105.9],[-125.5,114.4],[-114,116.2],[-95,111.4],[-76.4,111.4],[-56.3,115.5],[-34.1,111.4],[-10.2,108.8],[19,111.2],[47.1,111.8],[72.2,115.9],[101,125.7],[125.1,129.9],[130.5,113.3],[136,89.2],[137.8,33.8],[135.1,-43.5],[133.9,-104.4],[126.3,-122.3],[112,-128.6],[86.2,-123.1],[53.7,-119.7],[7,-121.3],[-37.7,-119.9],[-76,-122.8],[-103.8,-119.8],[-130.3,-120.4],[-138.3,-110.4],[-134.8,-75.3],[-132.7,-63.8],[-135,-11.1],[-129.9,-3.5],[-105.5,-4.4],[-103.5,12.5]],es=[[-110.5,12.5],[-103.5,12.5],[-85,11.8],[-70.5,10.2],[-66.2,0],[-62.5,-15.5],[-57.5,-21.8],[-42,-21.5],[-30,-22.2],[-14.9,-24.3],[8.6,-25.6],[23.1,-28.2],[31.5,-27.5],[39.3,-38.1],[41.8,-44.5]],ts=[[41.8,-44.5],[46.6,-46.9],[59.4,-61.4],[56.8,-76.4],[44.3,-89.8],[32.1,-91.7],[14.3,-96.9],[-2.5,-88.5],[-16.8,-101.4],[-37.7,-119.9],[-71.9,-123.1],[-99.6,-119.3],[-119.7,-120.4],[-134.6,-107.4],[-133.3,-84.3],[-126.8,-64.7],[-115.6,-61.2],[-104.7,-65.6]],ns=[[-126.8,-64.7],[-107.7,-59.5],[-83,-49.8],[-73.8,-42.7],[-65.3,-32],[-57.5,-21.8]],rs=[[-14.9,-24.3],[-12.4,-5.9],[-11,13.2],[-15.2,31.7],[-24.4,40.5],[-44.5,45.4],[-51,53.25],[-57.5,61.1],[-64.5,67.8],[-73.9,78.7],[-85.8,95.7],[-95,111.4]],is=[[-101,91.6],[-109.5,84.2],[-122.5,67]],as=[[-29.7,-12.6],[-36,-11.5],[-40.5,-2.3],[-36.3,6.4],[-26.7,8.2],[-19.5,.6],[-22.4,-10.2],[-29.7,-12.6]],os=[[17.7,-66.2],[11.1,-62.4],[4.8,-67.1],[5.6,-73.6],[14.3,-79.4],[20.6,-74.5],[17.7,-66.2]],ss=[[39.3,-38.1],[25.4,-59],[17.7,-66.2],[1.1,-58.1],[-9.5,-65],[-14.9,-24.3]],cs=[[-104.7,-65.6],[-92.5,-61],[-78,-65.6],[-71.4,-76.2],[-74.8,-88.4],[-83,-92.5],[-90,-86]],Q={x:-90,z:-86,radius:34,height:18.5},ls=[-73.1,-82.3],us=[[-96.6,-63],[-77,-66.3],[-72.4,-82.3],[-84.7,-91.5]],ds=[-94.5,-89],fs=[-90,-86],ps=Math.atan2(-14-fs[0],-31-fs[1]),ms=[[-98.6,12.2],[-70.5,10.2],[-57.5,-21.8],[-30,-22.2],[-14.9,-24.3],[8.6,-25.6],[31.5,-27.5],Z],hs=[[56.8,-76.4],[32.1,-91.7],[-2.5,-88.5],[-37.7,-119.9],[-76,-122.8],[-119.7,-120.4],[-133.3,-84.3],[-104.7,-65.6],[-78,-65.6],[-73.1,-82.3],fs],gs=[$o,es,ts,ns,rs,is,as,os,ss,cs],_s=gs.map(e=>{let t=1/0,n=-1/0,r=1/0,i=-1/0;for(let a=0;a<e.length;a++){let[o,s]=e[a];o<t&&(t=o),o>n&&(n=o),s<r&&(r=s),s>i&&(i=s)}return{minX:t-9,maxX:n+9,minZ:r-9,maxZ:i+9}}),vs=-.62,ys=new E(-.28,.74,-.06),bs=new E(.28,.74,-.06),xs=new E(-.14,.52,-.22),Ss=new E(.14,.52,-.22),$=(e,t,n,r)=>({pos:e,scale:t,color:n,rot:r}),Cs=Math.atan2(.74,.64),ws=`
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec2 vUv;
  varying float vPhase;
  varying float vFogDepth;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * instanceMatrix * vec4( position, 1.0 );
    mat3 instMat = mat3( modelMatrix ) * mat3( instanceMatrix );
    vNormalW = normalize( instMat * normal );
    vViewDirW = normalize( cameraPosition - world.xyz );
    vec4 origin = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
    vPhase = fract( origin.x * 0.073 + origin.z * 0.059 ) * 6.2831;
    vec4 mvPosition = viewMatrix * world;
    vFogDepth = - mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`,Ts=`
  #include <fog_pars_fragment>
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec3 vNormalW;
  varying vec3 vViewDirW;
  varying vec2 vUv;
  varying float vPhase;

  void main() {
    float through = abs( dot( normalize( vNormalW ), normalize( vViewDirW ) ) );
    through = pow( through, 1.65 );
    float fall = smoothstep( 0.0, 0.16, vUv.y ) * ( 1.0 - smoothstep( 0.48, 1.0, vUv.y ) );
    float filaments = 0.72
      + 0.18 * sin( vUv.x * 18.8495 + vPhase + uTime * 0.22 )
      + 0.12 * sin( vUv.x * 31.4159 - vPhase * 1.7 - uTime * 0.17 );
    float swell = 0.84 + 0.16 * sin( uTime * 0.34 + vUv.y * 2.6 + vPhase );
    float distFade = 1.0 - smoothstep( 48.0, 165.0, vFogDepth );
    float alpha = through * fall * filaments * swell * distFade * uOpacity;
    if ( alpha <= 0.002 ) discard;
    gl_FragColor = vec4( uColor, alpha );
    #include <fog_fragment>
  }
`,Es=new S(`#8f8474`),Ds=new S(`#bfb19c`),Os=new S(`#b56b45`),ks=new S(`#5a5344`),As=new S(`#6a7c3b`)}));export{Zt as S,fn as _,Da as a,en as b,Oa as c,Tr as d,Er as f,sn as g,fr as h,Ta as i,Ki as l,Dn as m,js as n,ja as o,gr as p,wa as r,Ea as s,Vo as t,ra as u,on as v,tn as x,cn as y};