// Blue hour, heavy rain: everything that makes the sea road's weather. Sky and light come from an overcast dome, street lamps are
// lit analytically in every material (no light objects, no shadow maps), and their cones, the headlights and the rain are drawn here.
import * as THREE from 'three';
import { LIE } from './lie.js';
import { SKYUV } from './sky.js';
const f1 = x => x.toFixed(4);

export function bakeStorm(renderer) {
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p,int o){float a=.5,s=0.;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<7;i++){if(i>=o)break;s+=a*n(p);p=r*p*2.03+7.1;a*=.5;}return s;}
  float ridge(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){float q=1.-abs(2.*n(p)-1.);s+=a*q*q;p=mat2(.8,.6,-.6,.8)*p*2.07+3.3;a*=.48;}return s;}
  void main(){float az=(v.x-.5)*6.2831853,el=(v.y-.5)*3.1415927;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));vec2 c2=vec2(cos(az),sin(az));float up=max(d.y,0.);
    float glow=pow(max(dot(normalize(d.xz+1e-5),normalize(vec2(.86,.5))),0.),2.5); // where the last light sits behind the cloud: ahead, over the bay
    vec3 zen=vec3(.050,.100,.160),hor=mix(vec3(.120,.200,.270),vec3(.27,.375,.44),glow),c=mix(hor,zen,smoothstep(0.,.55,up));
    if(d.y>.002){vec2 p=d.xz/(d.y+.16)*1.15;vec2 w=vec2(fbm(p*.6+3.,4),fbm(p*.6+19.,4))-.5;float a=fbm(p*vec2(1.,1.5)+w*1.9,7),b=fbm(p*2.3+w*2.5+9.,6);float deck=smoothstep(.30,.72,a*.68+b*.36);
      vec3 dark=mix(vec3(.034,.066,.108),vec3(.088,.140,.185),glow),lite=mix(vec3(.120,.195,.265),vec3(.36,.47,.53),glow);vec3 cc=mix(lite,dark,deck);cc*=.86+.32*smoothstep(.35,.65,b);
      c=mix(c,cc,smoothstep(.0,.16,d.y)*.92);}
    // the range across the bay, each ridge paler and bluer than the one before it
    for(int i=0;i<4;i++){float k=float(i),s=3.6-k*.55;float hh=(.158-.036*k)*(.35+.95*ridge(c2*s+k*17.3))*mix(.55,1.,smoothstep(-.4,.7,d.z))+.004;float body=smoothstep(.0012,-.0012,d.y-hh);vec3 far=mix(hor*.80,vec3(.045,.078,.115),.22+.2*k);far*=.90+.22*fbm(vec2(az*24.,el*60.)+k*9.,4);far=mix(far,hor*.98,smoothstep(hh*.85,0.,d.y)*(.72-.11*k));c=mix(c,far,body);}
    if(d.y<0.)c=mix(c,vec3(.032,.046,.058),smoothstep(0.,-.05,d.y));gl_FragColor=vec4(c,1.);}` });
  const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(old); m.dispose(); q.geometry.dispose();
  const t = rt.texture; t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(renderer), env = p.fromEquirectangular(t).texture; p.dispose(); return { map: t, env };
}
export const flash = { value: 0 }; // lightning, 0 to 1
export function stormDome(sky) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { s: { value: sky.map }, fl: flash }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform sampler2D s;uniform float fl;${SKYUV}void main(){vec3 e=normalize(d),c=textureLod(s,skyUv(e),0.).rgb;c+=fl*vec3(.75,.9,1.15)*c*(2.+9.*pow(max(dot(e,normalize(vec3(.8,.25,.6))),0.),6.));gl_FragColor=vec4(c,1.);}` }));
  m.frustumCulled = false; m.renderOrder = 50; return m;
}

// ---------- street lamps ----------
export const LAMPX = 65, STEP = 16, REACH = 6.55, HIGH = 7.72, WARM = [1, .56, .235];
const cross = [330, 640, 1010, 1330];
export const lampOn = x => x > 60 && x < 1780 && !cross.some(c => Math.abs(x - c) < 9.5) && !(x > 1486 && x < 1580);
const LAMPS = `float nfCz(float x){return 34.*sin((x-60.)/235.)+9.*sin((x-60.)/97.);}
vec4 nfLampAt(float i){float x=${f1(LAMPX)}+${f1(STEP)}*i,s=mod(i,2.)<.5?1.:-1.,q=min(min(abs(x-330.),abs(x-640.)),min(abs(x-1010.),abs(x-1330.)));return vec4(x,${f1(HIGH)},nfCz(x)+s*${f1(REACH)},step(9.5,q)*step(60.,x)*step(x,1780.)*(1.-step(1486.,x)*step(x,1580.)));}`;
/* every lit material in a scene with fog (only the drive has one, at density zero) takes light from the five nearest lamps */
export const shade = { hb: { value: new THREE.Vector4(0, 0, 1, 0) }, hs: { value: new THREE.Vector3(2.3, 1, 1.1) } };
THREE.ShaderChunk.lights_pars_begin += `\n#ifdef USE_FOG\n${LAMPS}\n#endif\n#ifdef NF_GROUND\nuniform vec4 hb;uniform vec3 hs;\n#endif\n`;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('#if defined( RE_IndirectDiffuse )', `#if defined( USE_FOG ) && defined( RE_Direct )
  #ifdef NF_GROUND
  { vec2 nfQ = nfW.xz - hb.xy; float nfF = dot( nfQ, hb.zw ) - hs.x, nfL = abs( nfQ.y * hb.z - nfQ.x * hb.w ), nfK = mix( 1.0, smoothstep( 0.8, 11.0, nfF ), step( 0.0, nfF ) * ( 1.0 - smoothstep( 2.6, 5.5, nfL - nfF * 0.4 ) ) ); reflectedLight.directSpecular *= nfK; reflectedLight.directDiffuse *= nfK; } /* a dipped beam lands well ahead of the bumper */
  reflectedLight.directSpecular /= 1.0 + 3.0 * max( reflectedLight.directSpecular.r, reflectedLight.directSpecular.b ); reflectedLight.directDiffuse /= 1.0 + 4.0 * max( reflectedLight.directDiffuse.r, reflectedLight.directDiffuse.b ); /* headlamps facing the lens glint on a wet road, they never burn it white */
  #endif
  { float nfI = floor( ( nfW.x - ${f1(LAMPX)} ) / ${f1(STEP)} + 0.5 ); for ( int i = - 2; i <= 2; i ++ ) { vec4 lp = nfLampAt( nfI + float( i ) ); vec3 lv = lp.xyz - nfW; float d2 = dot( lv, lv ), r = sqrt( d2 ); lv /= r;
    float k = lp.w * smoothstep( 0.30, 0.78, lv.y ) * 270.0 / ( d2 + 2.0 );
    #ifdef NF_GROUND
    if ( nfW.y < 0.4 ) { vec2 q = nfW.xz + lv.xz * ( 0.62 / max( lv.y, 0.2 ) ) - hb.xy; q = abs( vec2( q.x * hb.z + q.y * hb.w, - q.x * hb.w + q.y * hb.z ) ) - hs.xy; k *= smoothstep( - 0.30, 0.42, length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) ) * 0.93 + 0.07; }
    #endif
    if ( k > 0.004 ) { directLight.color = vec3( ${WARM.join(', ')} ) * k; directLight.direction = normalize( ( viewMatrix * vec4( lv, 0.0 ) ).xyz ); directLight.visible = true; if ( dot( geometryNormal, directLight.direction ) > 0.0 ) RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } } }
#endif
#if defined( RE_IndirectDiffuse )`);
export function masts(scene, cz, head, on = lampOn, glow = 46) { // a curved arm out over the lane, a flat lantern on the end
  const list = []; for (let i = 0; i < 110; i++) { const x = LAMPX + STEP * i, s = i % 2 ? -1 : 1; if (on(x)) list.push([x, s]); } const n = list.length;
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 3.6, 0], [0, 6.3, 0], [0, 7.35, -.32], [0, 7.82, -1.15], [0, 7.92, -2.35]].map(p => new THREE.Vector3(...p))), pole = new THREE.TubeGeometry(curve, 40, .075, 9), P = pole.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1.35 - .6 * Math.min(1, y / 7.4); if (y < 6.3) { P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } }
  const headG = new THREE.BoxGeometry(.24, .10, .78, 1, 1, 1).translate(0, 7.9, -2.75), lens = new THREE.BoxGeometry(.19, .03, .62).translate(0, 7.842, -2.75), base = new THREE.CylinderGeometry(.15, .19, .7, 12).translate(0, .35, 0);
  const dark = new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: .42, metalness: .7 }), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(...WARM).multiplyScalar(glow), fog: false }), M = new THREE.Matrix4(), out = [];
  for (const [g, m] of [[pole, dark], [headG, dark], [base, dark], [lens, lit]]) { const o = new THREE.InstancedMesh(g, m, n); list.forEach(([x, s], i) => o.setMatrixAt(i, M.makeRotationY((s > 0 ? 0 : Math.PI) - head(x)).setPosition(x, .1, cz(x) + s * 9.3))); o.computeBoundingSphere(); o.frustumCulled = false; scene.add(o); out.push(o); } return list.map(([x, s]) => [x, s * 9.3]);
}

// ---------- light standing in wet air: lamp cones, headlights, beacons; third resolution, laid over by depth ----------
export function stormAir(tD, nz) {
  const u = { tD: { value: tD }, pi: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, t: { value: 0 }, nz: { value: nz }, hp: { value: new THREE.Vector3() }, hd: { value: new THREE.Vector3(1, 0, 0) }, pp: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, pc: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] } };
  const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp sampler3D;varying vec2 v;uniform sampler2D tD;uniform sampler3D nz;uniform mat4 pi,cw;uniform vec3 eye,hp,hd,pp[4],pc[4];uniform float t;${LAMPS}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nz,(i+f+.5)/32.).r;}
  void main(){vec4 q=pi*vec4(vec3(v,texture2D(tD,v).r)*2.-1.,1.);vec3 e=(cw*vec4(q.xyz/q.w,1.)).xyz,d=e-eye;float L=length(d);d/=L;float far=min(L,340.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);
    float dir=d.x<0.?-1.:1.,i0=floor((eye.x-${f1(LAMPX)})/${f1(STEP)}+.5)-dir;
    for(int i=0;i<15;i++){vec4 P=nfLampAt(i0+float(i)*dir);if(P.w<.5)continue;vec3 o=P.xyz-eye;float b=dot(o,d),h2=dot(o,o)-b*b;if(h2>81.)continue;float hh=sqrt(81.-h2),a=max(b-hh,0.),z=min(b+hh,far);if(z<=a)continue;float s=0.,ds=(z-a)/6.;for(int k=0;k<6;k++){vec3 p=eye+d*(a+(float(k)+j)*ds),r=P.xyz-p;float l=length(r),y=r.y/l;s+=smoothstep(.42,.90,y)*smoothstep(9.,5.5,l)/(l*l*.30+.55)*(.62+.76*n(p*.55+vec3(t*1.3,t*2.1,t*.5)));}c+=vec3(${WARM.map(x => f1(x)).join()})*s*ds*.26*exp(-b*.0052)*smoothstep(-6.,16.,b);
      c+=vec3(${WARM.map(x => f1(x)).join()})*.020/(h2*.6+.10)*step(b,far)*step(0.,b)*exp(-b*.004);}
    // the player's own beams, seen as a pale fan on the rain ahead
    {float s=0.,R=min(far,46.),ds=R/9.;for(int k=0;k<9;k++){vec3 p=eye+d*(float(k)+j)*ds,r=p-hp;float l=length(r),y=dot(r/l,hd);s+=smoothstep(.90,.985,y)/(l*l*.02+1.6)*smoothstep(.2,1.4,l)*(.5+.9*n(p*.7+vec3(t*2.,t*2.4,0.)));}c+=vec3(.74,.86,1.)*s*ds*.021*(1.-.92*smoothstep(-.1,.9,-dot(d,hd)));}
    for(int i=0;i<4;i++)if(pc[i].x+pc[i].y+pc[i].z>0.){vec3 o=eye-pp[i];float b=dot(d,o),hh=sqrt(max(dot(o,o)-b*b,.05));c+=pc[i]*(atan((min(far,90.)+b)/hh)-atan(b/hh))/hh;}
    gl_FragColor=vec4(c,L);}` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { u, scene: s };
}

// ---------- rain: streaks as long as the shutter leaves them, lit by whatever they fall past ----------
export function rain(N = 5200) {
  const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(N * 4).map(() => Math.random()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('r', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = N;
  const u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, fw: { value: new THREE.Vector3(1, 0, 0) }, cv: { value: new THREE.Vector3() }, hp: { value: new THREE.Vector3() }, hd: { value: new THREE.Vector3(1, 0, 0) }, gy: { value: 0 }, sh: { value: 1 / 70 }, px: { value: 1 / 720 }, k: { value: 1 }, fl: flash };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 r;uniform float t,sh,px,k,fl,gy;uniform vec3 c,fw,cv,hp,hd;varying float a;varying vec2 q;varying vec3 col;${LAMPS}
    void main(){vec3 B=vec3(46.,20.,46.),vel=vec3(-2.6,-10.5-r.w*2.5,-1.4),ctr=c+fw*20.;vec3 p=mod(r.xyz*B+vel*t-ctr,B)-B*.5+ctr;p.y=mod(r.y*B.y+vel.y*t,B.y)-.2+gy;vec3 V=(vel-cv)*sh;float L=length(V);vec3 A=p-V*.5,Z=p+V*.5;vec4 va=viewMatrix*vec4(A,1.),vb=viewMatrix*vec4(Z,1.);vec4 pa=projectionMatrix*va,pb=projectionMatrix*vb;
      float w=-mix(va.z,vb.z,position.y);if(-va.z<.5||-vb.z<.5){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 P=mix(pa,pb,position.y);vec2 D=normalize(pb.xy/pb.w-pa.xy/pa.w+vec2(0.,1e-5));float wd=max(px*.85,.0034/w*projectionMatrix[1][1]);P.xy+=vec2(-D.y,D.x)*position.x*wd*P.w*vec2(.5625,1.);gl_Position=P;q=vec2(position.x,position.y);
      col=vec3(.20,.27,.32)*(1.+fl*6.);float i=floor((p.x-${f1(LAMPX)})/${f1(STEP)}+.5);for(int j=0;j<2;j++){vec4 l=nfLampAt(i+float(j)*(p.x>${f1(LAMPX)}+i*${f1(STEP)}?1.:-1.));vec3 o=l.xyz-p;float d2=dot(o,o);col+=0.*l.w*vec3(${WARM.map(x => f1(x)).join()})*smoothstep(.25,.75,o.y/sqrt(d2))*26./(d2+3.);}vec3 o=p-hp;float l=length(o);col+=vec3(.8,.9,1.)*smoothstep(.86,.98,dot(o/l,hd))*9./(l*l*.06+3.);
      a=k*1.5*smoothstep(.5,2.5,w)*smoothstep(44.,18.,w)*min(1.,.26/max(L,.05)+.32);}`, fragmentShader: 'varying float a;varying vec2 q;varying vec3 col;void main(){float e=a*(1.-q.x*q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.6,q.y);gl_FragColor=vec4(col*e,e);}' }));
  o.frustumCulled = false; o.renderOrder = 7; o.layers.set(1); return { o, u };
}

// ---------- under and around every car: contact shade, the pools its lamps throw, and their halo in the rain ----------
export function carLight(max) {
  const pool = new THREE.InstancedBufferGeometry(); { const g = new THREE.PlaneGeometry(2, 2, 28, 1).rotateX(-Math.PI / 2); pool.setAttribute('position', g.attributes.position); pool.setIndex(g.index); } /* long enough to need bending over the hills */ const A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [A, B]) a.setUsage(THREE.DynamicDrawUsage); pool.setAttribute('ia', A); pool.setAttribute('ib', B); pool.instanceCount = 0;
  const under = new THREE.Mesh(pool, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: LIE + 'attribute vec4 ia,ib;varying vec2 v;varying vec3 b;void main(){b=ib.xyz;vec2 q=vec2(position.x*(ib.x+16.)+(position.x>0.?0.:0.),position.z*(ib.y+2.6));v=q;float c=cos(ia.w),s=sin(ia.w);vec3 w=vec3(ia.x+q.x*c-q.y*s,ia.y+.03,ia.z+q.x*s+q.y*c);w.y+=hE(w.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);b.z=ib.z;}',
    fragmentShader: 'varying vec2 v;varying vec3 b;void main(){vec2 q=abs(v)-b.xy*vec2(.94,.90);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float s=smoothstep(.55,-.35,d);float f=v.x-b.x,r=-v.x-b.x;vec3 c=vec3(0.);if(b.z>.5){if(f>0.)c+=vec3(.105,.118,.13)*smoothstep(.2,2.5,f)*exp(-f*.24)*exp(-pow(abs(v.y)/(.8+f*.24),2.)*1.1)*smoothstep(15.5,9.,f);if(r>0.)c+=vec3(.20,.010,.006)*exp(-r*.75)*exp(-pow(v.y/(1.+r*.3),2.))*(b.z-.5);}gl_FragColor=vec4(c*(1.-s),s*.86);}' })); under.frustumCulled = false; under.renderOrder = 1;
  const hg = new THREE.InstancedBufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); hg.setIndex([0, 1, 2, 0, 2, 3]); const H = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 4); for (const a of [H, C]) a.setUsage(THREE.DynamicDrawUsage); hg.setAttribute('ih', H); hg.setAttribute('ic', C); hg.instanceCount = 0;
  const halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: LIE + 'attribute vec4 ih,ic;varying vec2 v;varying vec3 c;void main(){v=position.xy;vec4 p=viewMatrix*vec4(ih.x,ih.y+hE(ih.xz),ih.z,1.);p.xyz*=1.-.35/max(-p.z,1.);p.xy+=v*ih.w;c=ic.rgb;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying vec3 c;void main(){float r=length(v);if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(c*(k*k*k*.16+exp(-r*r*70.)*1.1+exp(-abs(v.y)*42.)*k*k*.10),1.);}' })); halo.frustumCulled = false; halo.renderOrder = 8; halo.layers.set(1);
  let n = 0, h = 0; const E = new THREE.Vector3(), E2 = new THREE.Vector3(), E3 = new THREE.Vector3(), E4 = new THREE.Vector3();
  return { under, halo, begin(eye) { n = h = 0; E.copy(eye); }, add(c, lit = 1, brake = 0) { if (n >= max || c.y < -3) return; const y = c.y; if (c.y < .7) { A.setXYZW(n, c.x, Math.min(0, c.y), c.z, c.h); B.setXYZW(n, c.L, c.W, lit ? 1 + brake : 0, 0); n++; } if (!lit) return; const X = E2.set(1, 0, 0), Z = E3.set(0, 0, 1); if (c.tq) { X.applyQuaternion(c.tq); Z.applyQuaternion(c.tq); } else { X.set(Math.cos(c.h), Math.sin(c.tp || 0), Math.sin(c.h)); Z.set(-X.z, 0, X.x); } const Y = E4.crossVectors(Z, X), fx = X.x, fz = X.z, by = c.tq ? c.oy : y, dx = E.x - c.x, dz = E.z - c.z, d = Math.hypot(dx, dz) || 1, f = (dx * fx + dz * fz) / d; if (d > 260 || h > max * 4 - 3) return; const along = dx * fx + dz * fz; if (along < c.K.F && along > -c.K.R) return; /* from inside or above, a car's own lamps face away */ for (const s of [-1, 1]) { const F = f > 0, l = F ? c.K.F - .12 : -c.K.R + .1, w = c.W * .80 * s, k = F ? Math.pow(Math.max(f, 0), 3) * 3 : Math.pow(-f, 2) * (1.1 + brake * 2.2), yy = c.K.fr * .80; if (k < .05) continue; H.setXYZW(h, c.x + fx * l + Z.x * w + Y.x * yy, by + X.y * l + Z.y * w + Y.y * yy, c.z + fz * l + Z.z * w + Y.z * yy, F ? .85 + d * .018 : .6 + d * .008); C.setXYZW(h, ...(F ? [k * .82, k * .93, k] : [k, k * .05, k * .03]), 1); h++; } },
    end() { pool.instanceCount = n; hg.instanceCount = h; for (const a of [A, B, H, C]) a.needsUpdate = true; under.visible = n > 0; halo.visible = h > 0; } };
}
