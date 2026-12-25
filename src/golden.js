// The drive's light: first sun after the storm. A photographed sky, one low warm sun with two shadow maps (still coast, moving cars),
// and the shafts it cuts through wet morning air. Zones along the road (town, forest, cape) are defined here because light, ground and planting all follow them.
import * as THREE from 'three';
import { SKYUV } from './sky.js';
const f3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
export const SUND = new THREE.Vector3(.70, .325, .64).normalize(), SUNC = new THREE.Color(1, .74, .46), SUNI = 9.5;
// town 60-335 and 1330 on, forest 345-1000, cape 1020-1320
const ss = THREE.MathUtils.smoothstep;
export const forest = x => ss(x, 338, 352) * (1 - ss(x, 994, 1004)), cape = x => ss(x, 994, 1006) * (1 - ss(x, 1314, 1324)), town = x => 1 - Math.max(forest(x), cape(x));
export const ZONES = `float zF(float x){return smoothstep(338.,352.,x)*(1.-smoothstep(994.,1004.,x));}float zC(float x){return smoothstep(994.,1006.,x)*(1.-smoothstep(1314.,1324.,x));}`;
// low sun under the canopy, far beyond the shadow map: broken light rather than none
export const FAR = `float gfH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float gfN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gfH(i),gfH(i+vec2(1,0)),f.x),mix(gfH(i+vec2(0,1)),gfH(i+vec2(1,1)),f.x),f.y);}
  float canopy(vec3 w){vec2 p=w.xz-${f3(SUND)}.xz/${SUND.y.toFixed(5)}*w.y;float n=gfN(p*vec2(.16,.13))*.6+gfN(p*.55)*.4;return mix(1.,smoothstep(.40,.56,n),zF(w.x)*smoothstep(26.,6.,w.y));}`;

export function goldenSky(renderer, A) {
  const src = A.tex('sky', false); src.wrapT = THREE.ClampToEdgeWrapping; src.generateMipmaps = true; src.minFilter = THREE.LinearMipmapLinearFilter;
  const az = Math.atan2(SUND.z, SUND.x), body = `uniform sampler2D k;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float ridge(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){float q=1.-abs(2.*n(p)-1.);s+=a*q*q;p=mat2(.8,.6,-.6,.8)*p*2.07+3.3;a*=.48;}return s;}
  vec3 sky(vec3 d,float lod){float a=atan(d.z,d.x)-${az.toFixed(5)},el=asin(clamp(d.y,-1.,1.));vec2 u=vec2(.5+a*.15915494,clamp(el/1.5707963*1.04-.005,.004,.998));vec3 c=textureLod(k,u,lod).rgb;c=pow(c,vec3(2.2))*3.;
    float m=max(dot(d,${f3(SUND)}),0.),lo=exp(-max(d.y,0.)*5.5);c*=vec3(.42,.545,.80);c=mix(c,c*vec3(1.26,1.04,.82),lo*.46+.22*pow(m,3.));c+=vec3(1.5,.86,.40)*(pow(m,9.)*.05+pow(m,48.)*.42)*(.35+.65*smoothstep(-.02,.12,d.y))+vec3(1.,.62,.32)*.05*lo;
    vec2 c2=normalize(d.xz+1e-5);for(int i=0;i<3;i++){float q=float(i);float hh=(.082-.020*q)*(.30+.95*ridge(c2*(5.2-q*.7)+q*17.3+2.))*mix(.5,1.,smoothstep(.5,-.5,d.z))+.002;float b=smoothstep(.0014,-.0014,d.y-hh);vec3 f=mix(vec3(.62,.50,.46),vec3(.20,.25,.33),.25+.22*q)+vec3(.55,.30,.12)*pow(m,4.);f=mix(f,vec3(.62,.46,.34)+vec3(.45,.25,.10)*pow(m,4.),smoothstep(hh,0.,d.y)*.7);c=mix(c,f,b*(1.-.16*(2.-q)));}
    {float lm=dot(c,vec3(.3,.6,.1));c=mix(vec3(lm),c,1.22);c*=pow(max(lm,.01)/.42,.42);}float pk=max(c.r,max(c.g,c.b));c*=1.24/(1.+.80*pk);c=mix(c,c*vec3(1.12,.98,.78),smoothstep(.45,1.1,pk)*smoothstep(-.2,.9,m)*.9);return c;}`;
  const rt = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { k: { value: src } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;${body}void main(){float az=(v.x-.5)*6.2831853,el=(v.y-.5)*3.1415927;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));vec3 c=sky(vec3(d.x,abs(d.y),d.z),1.);if(d.y<0.)c=mix(c,vec3(.23,.20,.15),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(c*vec3(1.06,1.,.86),1.);}` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(old); m.dispose(); q.geometry.dispose();
  const t = rt.texture; t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer), env = p.fromEquirectangular(t).texture; p.dispose();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { k: { value: src } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;${body}void main(){vec3 e=normalize(d);vec3 c=sky(vec3(e.x,max(e.y,-.02),e.z),0.);float m=max(dot(e,${f3(SUND)}),0.);c+=vec3(1.,.80,.52)*(26.*smoothstep(.99985,.99993,m)+1.3*pow(m,900.)+.40*pow(m,160.));gl_FragColor=vec4(c,1.);}` }));
  dome.frustumCulled = false; dome.renderOrder = 50; return { map: t, env, dome };
}

// two lights: the still coast in a wide map that steps along with the car, and everything that moves in a small one drawn every frame
export function suns(scene) {
  const make = (n, sz, half, far) => { const l = new THREE.DirectionalLight(n ? 0 : SUNC, n ? 0 : SUNI); l.castShadow = true; l.shadow.mapSize.set(sz, sz); Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far }); l.shadow.bias = -.0004; l.shadow.normalBias = .045; l.shadow.autoUpdate = false; l.shadow.camera.layers.set(n ? 3 : 2); scene.add(l, l.target); return l; };
  const still = make(0, 2048, 62, 210), moving = make(1, 1024, 17, 190);
  const put = (l, x, z, y = 0) => { const half = l.shadow.camera.right, k = 2 * half / l.shadow.mapSize.x, c = new THREE.Vector3(Math.round(x / k) * k, 2 + y, Math.round(z / k) * k); l.target.position.copy(c); l.position.copy(c).addScaledVector(SUND, 100); l.updateMatrixWorld(); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true; };
  return { still, moving, put };
}

// ---------- sun shafts: haze marched through the coast's shadow map at third resolution ----------
export function goldAir(tD, nz, sun) {
  const u = { tD: { value: tD }, pi: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, gy: { value: 0 }, eye: { value: new THREE.Vector3() }, t: { value: 0 }, nz: { value: nz }, sS: { value: null }, sM: { value: sun.shadow.matrix }, pp: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, pc: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } };
  const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp sampler3D;precision highp sampler2DShadow;varying vec2 v;uniform sampler2D tD;uniform sampler3D nz;uniform sampler2DShadow sS;uniform mat4 pi,cw,sM;uniform vec3 eye,pp[3],pc[3];uniform float t,gy;${ZONES}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nz,(i+f+.5)/32.).r;}
  void main(){vec4 q=pi*vec4(vec3(v,texture2D(tD,v).r)*2.-1.,1.);vec3 e=(cw*vec4(q.xyz/q.w,1.)).xyz,d=e-eye;float L=length(d);d/=L;float far=min(L,78.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);
    float g=dot(d,${f3(SUND)}),ph=.050+.42*pow(max(g,0.),7.)+.17*pow(max(g,0.),2.),s=0.,ds=far/16.;
    for(int i=0;i<16;i++){vec3 p=eye+d*(float(i)+j)*ds;if(p.y>26.+gy)break;vec4 m=sM*vec4(p,1.);float in0=step(abs(m.x-.5),.5)*step(abs(m.y-.5),.5),l=in0>.5?texture(sS,vec3(m.xy,m.z-.001)):1.;float fo=zF(p.x);s+=l*mix(1.,smoothstep(3.,24.,length(p-eye)),fo)/* clear air near the lens under the trees */*(mix(.35,1.6,fo)*(.55+.9*n(p*.23+vec3(t*.25,0.,t*.18)))*exp(-max(p.y-gy,0.)*.055))*ds;}
    c+=vec3(1.,.66,.36)*s*ph*.028*mix(.52,1.,zF(eye.x));
    for(int i=0;i<3;i++)if(pc[i].x+pc[i].y+pc[i].z>0.){vec3 o=eye-pp[i];float b=dot(d,o),hh=sqrt(max(dot(o,o)-b*b,.05));c+=pc[i]*(atan((min(far,90.)+b)/hh)-atan(b/hh))/hh;}
    gl_FragColor=vec4(c,L);}` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { u, scene: s };
}
