// Realistic people: Microsoft Rocketbox avatars (MIT) driven by three layers:
// captured walk/run/idle motion, the IK pose rig in human.js, and ragdoll physics.
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { refine, hands, groom, thin, STRAND, wrapLights } from './groom.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, X = V(1, 0, 0), Y = V(0, 1, 0);
const people = {}; let clips = null, clipBones = null;
const FEMALE = new Set(['wren', 'guardB', 'staffA', 'cA', 'cB']);

export const damp = {}; // how rain-soaked each person's clothes are, 0 to 1
const GLOVED = new Set(['wren', 'moth']); // both thieves wear thin leather gloves
const NOISE = 'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
// skin close up, tiled: rg = slope of pores and the fine creases between them, b = how deep
let poreTex = null;
function pores() {
  if (poreTex) return poreTex; const N = 256, C = 20, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), r = (x, y, k) => { const s = Math.sin(((x + C) % C) * 127.1 + ((y + C) % C) * 311.7 + k * 74.7) * 43758.5; return s - Math.floor(s); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, pit = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const dx = i + p + 0.15 + 0.7 * r(i + p, j + q, 1) - u, dy = j + q + 0.15 + 0.7 * r(i + p, j + q, 2) - v, l = Math.hypot(dx, dy); if (l < a) { b = a; a = l; pit = r(i + p, j + q, 3); } else if (l < b) b = l; } const w = Math.max(0, 1 - (b - a) / 0.16), p = Math.max(0, 1 - a / (0.1 + 0.16 * pit)); h[y * N + x] = -w * w * 0.35 - p * p * (0.4 + 0.6 * pit); }
  const at = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; d[o] = 128 + clamp((at(x - 1, y) - at(x + 1, y)) * 120, -127, 127); d[o + 1] = 128 + clamp((at(x, y - 1) - at(x, y + 1)) * 120, -127, 127); d[o + 2] = 255 * (1 + Math.max(-1, at(x, y))); d[o + 3] = 255; }
  const t = poreTex = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// Light on skin. Red light travels furthest inside, so it wraps past the edge of the light and ignores fine bumps; blue stays
// where it lands. Two shine layers (broad and oily), and ears that glow when lit from behind.
const SKIN = `vec3 nfSoft(float s){return mix(vec3(s),vec3(pow(s,.55),pow(s,.86),s),sk);}
void RE_Skin(const in IncidentLight l,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 C,const in PhysicalMaterial m,inout ReflectedLight r){
  vec3 L=l.direction;float nl=dot(N,L);
  if(hair>.01){vec3 q=vec3(0.);strand(l.color,L,V,N,hairT,m.diffuseColor,hairS,.75,hair,r.directDiffuse,q);r.directSpecular+=q*.25;}
  float k=1.-hair;if(k<.01)return;
  float g=dot(nfG,L);vec3 n3=vec3(mix(g,nl,.35),mix(g,nl,.7),nl),w=vec3(.34,.13,.06)*sk;vec3 d=clamp((n3+w)/(1.+w),0.,1.);d=pow(d,1.+w*1.6);
  vec3 H=normalize(L+V),F=F_Schlick(m.specularColor,m.specularF90,saturate(dot(V,H)));r.directDiffuse+=k*l.color*d*BRDF_Lambert(m.diffuseContribution)*(1.-F);
  r.directDiffuse+=k*l.color*thin*sk*vec3(.62,.13,.05)*m.diffuseColor*(.35*pow(clamp(dot(V,-normalize(L+nfG*.35)),0.,1.),2.)+.10*clamp(-g,0.,1.));
  if(nl>0.){PhysicalMaterial o=m;vec3 s=BRDF_GGX(L,V,N,o);o.roughness=max(m.roughness*.6,.05);s=mix(s,BRDF_GGX(L,V,N,o),.28*sk);r.directSpecular+=k*l.color*nl*s*cav*(1.-.35*sk);}
  if(eye>.01){PhysicalMaterial o=m;o.roughness=.07;float c=max(dot(nfC,L),0.);r.directSpecular+=min(l.color*c*BRDF_GGX(L,V,nfC,o),vec3(5.))*eye*lid;}
}
#undef RE_Direct
#define RE_Direct RE_Skin`;
const VARS = 'uniform sampler2D tSpec,tPore;uniform float damp;varying vec4 vH;varying float vAo;float gl=0.,eye=0.,hair=0.,sk=0.,thin=0.,cav=1.,lid=1.,hairS=.5;vec3 nfG,nfC,hairT;';
function material(A, k, part) {
  const t = (s, srgb) => { const n = `${k}_${part}_${s}`; if (!A.img[n]) return null; const x = A.tex(n, srgb); x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; };
  if (part === 'opacity') { const m = new THREE.MeshStandardMaterial({ map: t('c', true), alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.9 }); m.userData.part = part; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=.25;reflectedLight.indirectSpecular*=.12;'); }; m.customProgramCacheKey = () => 'rbcards'; return m; }
  const head = part === 'head', body = part === 'body', glove = body && GLOVED.has(k), m = new THREE.MeshStandardMaterial({ map: t('c', true), normalMap: t('n', false), roughness: 1, normalScale: head ? new THREE.Vector2(1, 1) : new THREE.Vector2(1.55, 1.55) }), spec = t('s', false); m.userData.part = part;
  const blonde = k === 'wren' || k === 'guardB';
  m.onBeforeCompile = s => {
    s.uniforms.tSpec = { value: spec }; s.uniforms.tPore = { value: pores() };
    s.uniforms.damp = damp[k] ||= { value: ['guardA', 'guardB', 'staffA', 'staffB'].includes(k) ? 0 : 1 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aH;attribute float aAo;varying vec4 vH;varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=aH;vAo=aAo;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + VARS + NOISE).replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${STRAND}\n${SKIN}`);
    // what each spot is made of
    f = f.replace('#include <roughnessmap_fragment>', `vec3 c0=diffuseColor.rgb;float sp=texture2D(tSpec,vMapUv).r,roughnessFactor;
      ${head ? `{vec2 q=vMapUv-vec2(.263,.068);eye=smoothstep(.062,.050,length(q));float mouth=step(vMapUv.x,.205)*step(vMapUv.y,.38);
        ${blonde ? 'vec2 f=(vMapUv-vec2(.5,.60))/vec2(.215,.31);hair=smoothstep(1.,1.18,length(f))*step(.50,vMapUv.y)*smoothstep(.02,.14,c0.g-c0.b*1.12);if(vMapUv.x>.66&&vMapUv.y<.37)hair=1.;' : 'hair=smoothstep(.055,.012,dot(c0,vec3(.33)))*step(.42,vMapUv.y);'}
        hair*=1.-eye;sk=(1.-eye)*(1.-hair)*(1.-mouth)*smoothstep(.015,.09,c0.r-c0.b);
        thin=smoothstep(.055,.02,length((vec2(abs(vMapUv.x-.5),vMapUv.y)-vec2(.255,.675))*vec2(1.,.72)));
        diffuseColor.rgb*=mix(1.,.55,hair); // the painted hair is only what shows between the strands
        roughnessFactor=mix(clamp(.80-sp*1.3,.46,.86),.5,mouth);roughnessFactor=mix(roughnessFactor,.62,hair);}` : `
        {roughnessFactor=clamp(.92-sp*1.6,.24,1.);${body ? `float hd=smoothstep(.35,.75,vH.x)*smoothstep(.012,.06,c0.r-c0.b);${glove ? 'gl=hd;' : 'sk=hd;roughnessFactor=mix(roughnessFactor,.56,sk);'}` : ''}}`}`);
    f = f.replace('#include <normal_fragment_maps>', `${head || body ? '' : ''}#include <normal_fragment_maps>
      nfG=normalize(vNormal)*(gl_FrontFacing?1.:-1.);nfC=nfG;vec3 Vv=normalize(vViewPosition);float fw=length(fwidth(vMapUv));
      if(sk>.01){float a=smoothstep(.0045,.0008,fw);vec2 pu=vMapUv*${head ? '26.' : '34.'};vec3 p1=texture2D(tPore,pu).xyz,p2=texture2D(tPore,pu.yx*2.3+.37).xyz;vec2 g=(p1.xy-.5)*1.5+(p2.xy-.5)*.9;normal=normalize(normal-(tbn[0]*g.x+tbn[1]*g.y)*a*sk*${head ? '.75' : '.8'});cav=mix(1.,.45+.55*p1.z*p2.z,a*.95);diffuseColor.rgb*=mix(1.,.90+.10*p1.z,a*sk);
        float bl=hn(vMapUv*21.)*.6+hn(vMapUv*57.)*.4-.5;diffuseColor.rgb*=1.+sk*bl*vec3(.05,.15,.12);} // blood under the skin is never even
      ${head ? `if(hair>.01){hairT=normalize(tbn[1]);hairS=hn(vec2(vMapUv.x*1400.,vMapUv.y*30.));}
      if(eye>.01){ // the iris sits behind a clear dome: look into it at an angle and it slides
        vec2 c=vec2(.263,.068),q=vMapUv-c;float R=.0178,r=length(q);vec3 vt=vec3(dot(Vv,normalize(tbn[0])),dot(Vv,normalize(tbn[1])),max(dot(Vv,nfG),.35));float dome=1.-smoothstep(R*.75,R*1.15,r);
        vec2 uv=vMapUv-vt.xy/vt.z*R*.42*dome;vec3 e=texture2D(map,uv).rgb;float r2=length(uv-c),ir=1.-smoothstep(R*.88,R*1.06,r2);
        e=mix(pow(e,vec3(1.12))*vec3(.80,.755,.73),e*1.05,ir);e*=1.-.75*smoothstep(R*.70,R*1.0,r2)*(1.-smoothstep(R*1.0,R*1.3,r2)); // dark ring round the iris
        e*=1.-.9*(1.-smoothstep(R*.30,R*.40,r2));
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float a=dot(nfG,up);lid=smoothstep(.42,.05,a)*smoothstep(-.75,-.35,a);float side=smoothstep(.050,.022,abs(q.x));e*=mix(.42,1.,lid)*mix(.6,1.,side)*1.12;
        diffuseColor.rgb=mix(diffuseColor.rgb,e,eye);normal=normalize(mix(normal,nfG,eye));nfC=normalize(nfG+(normalize(tbn[0])*q.x+normalize(tbn[1])*q.y)/R*.34*dome);roughnessFactor=mix(roughnessFactor,.42,eye);}` : `
      { // each cloth by its dye: blue is denim twill, brown is grained leather, the rest a plain weave
        float cl=1.-max(sk,gl),k=smoothstep(.0014,.0003,fw)*cl,k2=smoothstep(.0034,.0008,fw);vec2 p=vMapUv;
        float blue=smoothstep(.0,.05,c0.b-c0.r),lea=max(gl,smoothstep(.02,.07,c0.r-c0.b)*(1.-smoothstep(.12,.2,c0.g))*(1.-smoothstep(.3,.45,c0.r))*cl);
        ${glove ? `if(gl>.01){ // glove: soft hide over the hand, so the veins of the scan go; creases at the joints, a seam down each side of a finger
          normal=normalize(mix(normal,nfG,gl*.72));float u=vH.y,j=min(abs(fract(u+.5)-.5),.5);float on=step(-.35,u);
          float cr=on*(exp(-pow(j*9.,2.))*(.5+.5*sin(u*88.)));float seam=on*smoothstep(.16,.03,abs(vH.w+.08))*step(.35,abs(vH.z)),st=seam*step(.42,fract(u*17.));
          float wear=on*smoothstep(.25,.05,j)*smoothstep(.2,.9,vH.w)+.5*smoothstep(-.4,-1.,vH.w);
          vec3 hide=vec3(.036,.027,.022)*(1.+.35*hn(p*90.)+.9*wear);hide=mix(hide,vec3(.012),cr*.7);hide=mix(hide,vec3(.012),seam*.6);hide=mix(hide,vec3(.17,.12,.075),st*.75*k2);
          diffuseColor.rgb=mix(diffuseColor.rgb,hide,gl);roughnessFactor=mix(roughnessFactor,.50-.10*wear+.12*hn(p*300.),gl);normal=normalize(normal+vec3(0.,cr*.35*cos(u*88.),0.)*gl);}` : ''}
        vec2 w=sin(p*6.2832*620.);float tw=cos((p.x+p.y)*6.2832*520.);vec2 e=vec2(.0009,0.);float a=hn(p*620.)+.5*hn(p*1500.);vec2 gr=vec2(hn((p+e.xy)*620.)+.5*hn((p+e.xy)*1500.)-a,hn((p+e.yx)*620.)+.5*hn((p+e.yx)*1500.)-a);
        vec2 g=mix(mix(w*.2,vec2(tw)*.24,blue)*cl,gr*mix(.55,.20,gl),lea);normal=normalize(normal+(tbn[0]*g.x+tbn[1]*g.y)*mix(k,k2,lea)*(1.-sk));
        diffuseColor.rgb*=1.+k*(1.-lea)*mix(w.x*w.y*.1,tw*.14,blue);
        vec3 nt=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;diffuseColor.rgb*=mix(1.,mix(.62,1.04,smoothstep(.72,.99,nt.z)),cl); // folds hold shadow
        float up=smoothstep(.05,.75,inverseTransformDirection(normal,viewMatrix).y)*damp*(.55+.45*hn(p*38.))*(1.-sk);diffuseColor.rgb*=1.-.3*up*(1.-lea);roughnessFactor=mix(roughnessFactor,.3,up*mix(.55,.85,lea)); // rain sits on shoulders
      }`}`);
    f = f.replace('#include <lights_fragment_begin>', wrapLights().replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? .*? : 1\.0);/g, 'directLight.color *= nfSoft( $1 );'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float vAo=mix(clamp(vAo,0.,1.),1.,max(.65*eye,.30*sk));vec3 o=mix(vec3(vAo),pow(vec3(clamp(vAo,.02,1.)),vec3(.55,.8,.92)),sk);reflectedLight.indirectDiffuse*=o*(1.+sk*vec3(.10,.0,-.03));reflectedLight.indirectSpecular*=vAo*vAo*mix(1.,.5*cav,sk)*mix(1.,.2,hair);reflectedLight.directDiffuse*=mix(vec3(1.),o,.45);reflectedLight.directSpecular*=mix(1.,vAo,.6);
        if(sk+eye+hair>.01){IncidentLight key;key.visible=true;key.direction=normalize(vec3(-.52,.46,.72));key.color=vec3(1.,.84,.68)*(nfIn?1.15:.55)*vAo*mix(1.,lid,eye);RE_Skin(key,geometryPosition,normal,geometryViewDir,normal,material,reflectedLight);}
        if(eye>.01)reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,min(getIBLRadiance(geometryViewDir,nfC,.08)*.045,vec3(.5))*lid,eye); }`)
      .replace('#include <opaque_fragment>', `float rm=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.2);outgoingLight+=(diffuseColor.rgb*.8+.03)*rm*vec3(.40,.56,.78)*(nfIn?.62:.62)*(.55+.45*normal.y)*(1.-.72*sk)*(1.-eye)*vAo;if(nfIn)outgoingLight+=diffuseColor.rgb*vec3(.115,.105,.095)*(.65+.35*normal.y)*vAo*(1.-.5*sk); /* people read against a dark room */\n#include <opaque_fragment>`);
    s.fragmentShader = f;
  }; m.customProgramCacheKey = () => ['rb', head, body, glove, head && blonde].join(); return m;
}

export { people };
export function loadPeople(A, bytes, text) {
  const occ = {}; { const u = bytes('ao.bin'); if (u) { const n = new DataView(u.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))); let p = 4 + n; for (const k in h) { occ[k] = u.slice(p, p + h[k]); p += h[k]; } } } // light lost in creases, traced ahead of time by bake-ao.mjs
  const mgr = new THREE.LoadingManager(); mgr.setURLModifier(() => 'data:,'); const ld = new FBXLoader(mgr);
  for (const k of ['wren', 'moth', 'guardA', 'guardB', 'staffA', 'staffB', 'passer', 'officer', 'cA', 'cB', 'cC', 'cD']) { const extra = /^c[A-D]$/.test(k); // these four are only ever drawn by crowd.js, thinned and dyed
    const o = ld.parse(bytes(k + '.fbx').buffer, ''); o.animations = []; const mats = {}; for (const l of o.getObjectsByProperty('isLight', true)) l.removeFromParent(); // FBX files carry their own ambient light
    o.traverse(n => { if (!n.isSkinnedMesh) return; n.geometry.deleteAttribute('color'); n.geometry = mergeVertices(n.geometry, 1e-4); if (!extra) { refine(n); hands(n); } n.material = [].concat(n.material).map(m => { const p = m.name.replace(/^[a-z]\d+_/, ''); return mats[p] ||= material(A, k, p); }); n.castShadow = n.receiveShadow = true; n.frustumCulled = false; });
    const ao = occ[k]; o.traverse(n => { if (!n.isSkinnedMesh) return; const c = n.geometry.attributes.position.count; if (extra) return; if (ao && ao.length !== c) console.warn('stale occlusion', k); n.geometry.setAttribute('aAo', new THREE.BufferAttribute(ao?.length === c ? ao : new Uint8Array(c).fill(255), 1, true)); });
    if (!extra) groom(k, o, A); people[k] = o;
  }
  const c = JSON.parse(text('clips.json')); clipBones = c.bones; clips = {}; for (const k in c.clips) { const s = c.clips[k], b = atob(s.q), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); clips[k] = { ...s, q: new Int16Array(u.buffer) }; }
}

// curl of the three joints and sideways spread for thumb, index, middle, ring and little finger, in radians
const HANDS = {
  relax: [[0.1, 0.16, 0.22, 0], [0.2, 0.3, 0.18, 0.03], [0.32, 0.42, 0.22, 0], [0.42, 0.5, 0.26, -0.03], [0.48, 0.52, 0.28, -0.07]], fist: [[0.4, 0.45, 0.4, 0], [0.8, 0.95, 0.5, 0], [0.9, 1.05, 0.55, 0], [0.98, 1.1, 0.55, 0], [1.02, 1.1, 0.55, 0]],
  grip: [[0.42, 0.34, 0.3, 0], [0.3, 0.42, 0.25, 0.02], [0.98, 1.12, 0.62, 0], [1.04, 1.14, 0.62, 0], [1.08, 1.14, 0.62, 0]], aim: [[0.42, 0.3, 0.25, 0], [0.42, 0.72, 0.4, 0.02], [0.98, 1.12, 0.62, 0], [1.04, 1.14, 0.62, 0], [1.08, 1.14, 0.62, 0]], cup: [[0.25, 0.2, 0.2, 0], [0.78, 0.86, 0.45, 0], [0.82, 0.9, 0.45, 0], [0.86, 0.92, 0.45, 0], [0.9, 0.92, 0.45, 0]],
  wheel: [[0.45, 0.4, 0.3, 0], [0.9, 1.05, 0.55, 0], [0.96, 1.1, 0.55, 0], [1.0, 1.1, 0.55, 0], [1.02, 1.1, 0.55, 0]], open: [[-0.08, 0.02, 0.02, 0], [0.02, 0.1, 0.05, 0.12], [0.06, 0.14, 0.06, 0.02], [0.1, 0.18, 0.08, -0.08], [0.12, 0.2, 0.08, -0.18]], pinch: [[0.42, 0.3, 0.3, 0], [0.5, 0.62, 0.28, 0], [0.58, 0.7, 0.32, 0], [0.76, 0.84, 0.4, -0.02], [0.84, 0.88, 0.42, -0.04]],
};
const MAP = { Pelvis: 'hips', Spine: 'spine', Spine2: 'chest', Head: 'head', L_UpperArm: 'armL', L_Forearm: 'foreL', L_Hand: 'handL', R_UpperArm: 'armR', R_Forearm: 'foreR', R_Hand: 'handR', L_Thigh: 'thighL', L_Calf: 'shinL', L_Foot: 'footL', R_Thigh: 'thighR', R_Calf: 'shinR', R_Foot: 'footR' };
const LEG = /Thigh|Calf|Foot|Toe|Pelvis/, qa = Q(), qb = Q(), qc = Q(), qd = Q(), qe = Q(), va = V(), vb = V();

// bone matrices are the same for the main view, the reflection and every shadow map: build them once per frame
export const tick = { n: 0 }; const upd = THREE.Skeleton.prototype.update; THREE.Skeleton.prototype.update = function () { if (this.stamp === tick.n) return; this.stamp = tick.n; upd.call(this); };
const same = (a, b) => a.bones.length === b.bones.length && a.bones.every((x, i) => x === b.bones[i]) && a.boneInverses.every((m, i) => m.elements.every((e, j) => Math.abs(e - b.boneInverses[i].elements[j]) < 1e-4));

const shadeM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
export class Avatar {
  constructor(look, h, BIND, DIR) {
    this.h = h; this.sex = FEMALE.has(look) ? 'f' : 'm'; const g = this.group = clone(people[look]); this.b = {}; g.updateMatrixWorld(true);
    this.skins = []; g.traverse(n => { if (!n.isSkinnedMesh) return; if (n.name === 'strands') n.onBeforeRender = thin; const o = this.skins.find(k => same(k.skeleton, n.skeleton)); if (o) n.skeleton = o.skeleton; n.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 90, 0).applyMatrix4(n.matrixWorld.clone().invert()), 125 / n.matrixWorld.getMaxScaleOnAxis()); n.frustumCulled = true; this.skins.push(n); });
    // shadows need the shape only: one undivided copy per body casts for all its material parts
    for (const n of [...this.skins]) { if (n.name === 'strands' || !n.castShadow) continue; const g0 = n.geometry, sg = g0.userData.shade ||= (() => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight', 'normal']) if (g0.attributes[k]) q.setAttribute(k, g0.attributes[k]); q.setIndex(g0.index); return q; })(), o = new THREE.SkinnedMesh(sg, shadeM); o.name = 'shade'; o.position.copy(n.position); o.quaternion.copy(n.quaternion); o.scale.copy(n.scale); o.bind(n.skeleton, n.bindMatrix); o.boundingSphere = n.boundingSphere; o.castShadow = true; o.layers.set(3); n.castShadow = false; n.parent.add(o); }
    g.traverse(n => { if (n.isBone) this.b[n.name.replace('Bip01_', '')] = n; }); const B = this.b, P = n => V().setFromMatrixPosition(B[n].matrixWorld);
    this.list = ['Bip01', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['L', 'R'].flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map(n => `${s}_${n}`))];
    this.info = this.list.map(n => { const b = B[n], w = b.getWorldQuaternion(Q()); return { n, b, bind: b.quaternion.clone(), pos: b.position.clone(), wb: w, parent: b.parent?.isBone ? b.parent.name.replace('Bip01_', '') : null, d: MAP[n], fix: Q(), W: Q(), clip: clipBones.indexOf(n === 'Bip01' ? n : 'Bip01_' + n), L: Q() }; }); this.by = Object.fromEntries(this.info.map(i => [i.n, i]));
    for (const s of ['L', 'R']) { const D = DIR(s === 'L' ? 1 : -1), F = P(`${s}_Finger2`), al = (n, a, b, dir) => this.by[`${s}_${n}`].fix.setFromUnitVectors(b.clone().sub(a).normalize(), dir); al('UpperArm', P(`${s}_UpperArm`), P(`${s}_Forearm`), D); al('Forearm', P(`${s}_Forearm`), P(`${s}_Hand`), D); al('Hand', P(`${s}_Hand`), F, D); al('Thigh', P(`${s}_Thigh`), P(`${s}_Calf`), V(0, -1, 0)); al('Calf', P(`${s}_Calf`), P(`${s}_Foot`), V(0, -1, 0)); }
    this.hipY = P('Pelvis').y; this.S = this.hipY / 91; g.scale.setScalar(0.01 / this.S); // the group sits inside a root scaled by S
    this.thighOff = { L: P('L_Thigh').sub(P('Pelvis')), R: P('R_Thigh').sub(P('Pelvis')) }; this.pelvisInv = this.by.Pelvis.wb.clone().invert();
    // fingers: each joint has its own curl axis, and the first joint can also spread sideways
    this.fingers = []; this.palm = {}; for (const s of ['L', 'R']) { const lat = P(`${s}_Finger4`).sub(P(`${s}_Finger1`)).normalize(), dir = P(`${s}_Finger21`).sub(P(`${s}_Hand`)).normalize(), inn = V(s === 'L' ? -1 : 1, -0.3, 0), ax = lat.clone(), pn = lat.clone().cross(dir).normalize(); if (ax.clone().cross(dir).dot(inn) < 0) ax.negate(); if (pn.dot(inn) < 0) pn.negate(); this.palm[s] = P(`${s}_Hand`).lerp(P(`${s}_Finger2`).add(P(`${s}_Finger3`)).multiplyScalar(0.5), 0.86).addScaledVector(pn, 2.3);
      const td = P(`${s}_Finger01`).sub(P(`${s}_Finger0`)).normalize(), tx = td.clone().cross(P(`${s}_Finger2`).addScaledVector(pn, 3.5).sub(P(`${s}_Finger0`))).normalize(); if (tx.lengthSq() < 0.5) tx.copy(ax);
      for (const f of [0, 1, 2, 3, 4]) for (const j of [0, 1, 2]) { const b = B[`${s}_Finger${f}${j || ''}`]; if (!b) continue; const qi = b.getWorldQuaternion(Q()).invert(); this.fingers.push({ s, f, j, b, bind: b.quaternion.clone(), ax: (f ? ax : tx).clone().applyQuaternion(qi), sp: pn.clone().applyQuaternion(qi), side: ax.dot(lat) > 0 ? 1 : -1, a: 0, r: 0 }); } }
    // hand frame that matches the IK rig, for held objects
    this.grip = new THREE.Group(); const hr = this.by.R_Hand; this.grip.quaternion.copy(hr.fix.clone().multiply(hr.wb).invert()); this.grip.scale.setScalar(100 * this.S); B.R_Hand.add(this.grip); g.updateMatrixWorld(true); this.hold = this.grip.worldToLocal(this.palm.R.clone().multiplyScalar(0.01 / this.S));
    // back mount: children use bind-pose centimetres and follow the upper spine
    this.back = new THREE.Group(); g.updateMatrixWorld(true); B.Spine2.matrixWorld.clone().invert().multiply(g.matrixWorld).decompose(this.back.position, this.back.quaternion, this.back.scale); B.Spine2.add(this.back);
    // same idea for any bone, for things worn on it
    this.bindAt = Object.fromEntries(['Head', 'Neck', 'Spine2'].map(n => [n, P(n)])); this.gw = g.matrixWorld.clone(); this.gi = this.gw.clone().invert();
    this.mounts = {}; for (const n of ['Head', 'Spine2']) { const o = new THREE.Group(); B[n].matrixWorld.clone().invert().multiply(g.matrixWorld).decompose(o.position, o.quaternion, o.scale); B[n].add(o); this.mounts[n] = o; }
    // face
    const hq = this.by.Head.wb.clone().invert(); this.face = {}; for (const n of ['MJaw', 'LEye', 'REye', 'LEyeBlinkTop', 'REyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkBottom', 'LInnerEyebrow', 'RInnerEyebrow', 'MMiddleEyebrow', 'LOuterEyebrow', 'ROuterEyebrow', 'LMouthCorner', 'RMouthCorner']) { const b = B[n]; if (b) this.face[n] = { b, pos: b.position.clone(), q: b.quaternion.clone(), up: V(0, 1, 0).applyQuaternion(hq), ax: X.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()), ay: Y.clone().applyQuaternion(b.getWorldQuaternion(Q()).invert()) }; }
    this.wLeg = 1; this.wUp = 1; this.phase = Math.random(); this.idleT = Math.random() * 9; this.run = 0; this.walk = 0; this.look = 0; this.wait = 0; this.seed = Math.random() * 9; this.dw = {}; this.lat = Object.fromEntries(['L', 'R'].map(l => [l, X.clone().applyQuaternion(this.by[l + '_Foot'].wb.clone().invert())])); this.rest = { toe: P('L_Toe0').y / 100, foot: P('L_Foot').y / 100 }; this.foot = { L: { on: false, x: 0, z: 0, ox: 0, oz: 0, yaw: 0, dy: 0, t: 1 }, R: { on: false, x: 0, z: 0, ox: 0, oz: 0, yaw: 0, dy: 0, t: 1 } };
  }
  mount(n) { return this.mounts[n]; }
  bindPos(n) { return this.bindAt[n].clone().applyMatrix4(this.gi).multiplyScalar(1); }
  // cross-body strap: rays from the torso axis find the clothed surface, a ribbon is laid on top
  strap(mat) {
    const meshes = []; this.group.traverse(n => { if (n.isSkinnedMesh && n.name !== 'strands') meshes.push(n); }); const S = this.group.scale.x, m4 = new THREE.Matrix4(); const tris = []; for (const m of meshes) { const p = m.geometry.attributes.position, ix = m.geometry.index; m4.copy(m.bindMatrix); const vs = []; for (let i = 0; i < p.count; i++) vs.push(V().fromBufferAttribute(p, i).applyMatrix4(m4)); for (let i = 0; i < ix.count; i += 3) { const a = vs[ix.getX(i)], b = vs[ix.getX(i + 1)], c = vs[ix.getX(i + 2)]; if (a.y > 92 && a.y < 158 && Math.abs(a.x) < 21) tris.push([a, b, c]); } }
    const sp = V().setFromMatrixPosition(new THREE.Matrix4().compose(this.back.position, this.back.quaternion, this.back.scale).invert()), c = V(0.5, sp.y - 2, sp.z + 1), u = V(-0.6, 0.8, 0), w = V(0, 0, 1), N = 56, r = [], hit = V();
    const ray = new THREE.Ray(c, V()); for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; ray.direction.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)).normalize(); let d = 0; for (const [a, b, e] of tris) if (ray.intersectTriangle(a, b, e, false, hit)) { const l = hit.distanceTo(c); if (l < 27 && l > d) d = l; } r.push(d || 15); }
    const pts = r.map((_, i) => { let mx = 0, s = 0; for (let k = -3; k <= 3; k++) { const q = r[(i + k + N) % N]; mx = Math.max(mx, k * k < 2 ? q : 0); s += q / 7; } const t = i / N * Math.PI * 2; return c.clone().addScaledVector(u, Math.cos(t) * (Math.max(mx, s) + 0.7)).addScaledVector(w, Math.sin(t) * (Math.max(mx, s) + 0.7)); });
    const pos = [], idx = [], side = V(-u.y, u.x, 0); for (let i = 0; i <= N; i++) { const p = pts[i % N]; for (const k of [-1, 1]) pos.push(p.x + side.x * 1.9 * k, p.y + side.y * 1.9 * k, p.z); if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.back.add(o); return { y: sp.y, z: Math.min(...pts.filter(p => p.y < sp.y + 6 && p.y > sp.y - 14).map(p => p.z)) };
  }
  clip(name, u, i, out) { const c = clips[name], f = (((u % 1) + 1) % 1) * c.n, a = Math.floor(f), t = f - a, N = clipBones.length * 4, o = a * N + i * 4, p = Math.min(a + 1, c.n) * N + i * 4, q = c.q; out.set(q[o], q[o + 1], q[o + 2], q[o + 3]).normalize(); qc.set(q[p], q[p + 1], q[p + 2], q[p + 3]).normalize(); return out.slerp(qc, t); }
  clipY(name, u) { const c = clips[name], f = (((u % 1) + 1) % 1) * c.n, a = Math.floor(f), t = f - a; return lerp(c.p[a * 3 + 1], c.p[Math.min(a + 1, c.n) * 3 + 1], t); }
  // four captured gaits, blended by ground speed and played at the rate that keeps the stride honest
  gait(v, dt, still) {
    const s = this.sex, G = this.gaits ||= ['walk', 'quick', 'run', 'fast'].map(n => ({ n: s + '_' + n, c: clips[s + '_' + n], w: n === 'walk' ? 1 : 0, len: 0 })); for (const g of G) g.len ||= g.c.speed * g.c.dur;
    let i = 0; while (i < 2 && v > G[i + 1].c.speed) i++; const t = clamp((v - G[i].c.speed) / (G[i + 1].c.speed - G[i].c.speed), 0, 1), k = 1 - Math.exp(-dt * 8); let len = 0, sum = 0; G.forEach((g, j) => { g.w += ((j === i ? 1 - t : j === i + 1 ? t : 0) - g.w) * k; if (g.w < 0.002) g.w = 0; sum += g.w; len += g.w * g.len; }); len /= sum;
    if (still) { const q = Math.round(this.phase * 2) / 2; this.phase += (q - this.phase) * (1 - Math.exp(-dt * 6)); } else this.phase += dt * v / len * (this.rev ? -1 : 1);
    this.run = clamp((v - 1.9) / 1.3, 0, 1);
  }
  stride(i, out) { let w = 0; for (const g of this.gaits) if (g.w) { w += g.w; const q = this.clip(g.n, this.phase + g.c.p0, i, qd); w === g.w ? out.copy(q) : out.slerp(q, g.w / w); } return out; }
  strideY() { let w = 0, y = 0; for (const g of this.gaits) if (g.w) { w += g.w; y += g.w * this.clipY(g.n, this.phase + g.c.p0); } return y / w; }
  sync(dt) {
    const h = this.h, rag = !!h.ragdoll, s = this.sex, dw = this.dw; const sp = Math.hypot(h.vel.x, h.vel.z), still = sp < 0.12, up = ['kneel', 'cower', 'drive', 'ride', 'scoot', 'cling', 'hang'].includes(h.pose), crouch = up || rag ? 0 : Math.max(h.crouch, h.pose === 'carry' ? 0.45 : 0);
    const ACT = { interact: 'work', loot: 'work', polish: 'work', phone: 'phone' }, act = rag ? null : ACT[h.pose] || (h.pose === 'idle' && h.mood === 'afraid' && still ? 'nervous' : null); if (act && clips[s + '_' + act]) this.act = s + '_' + act; this.wAct = lerp(this.wAct || 0, act ? 1 : 0, 1 - Math.exp(-dt * 7));
    const leg = rag || up ? 0 : 1, arm = leg && h.aim < 0.15 && (h.pose === 'idle' || act) ? 1 : 0, k = rag ? 1 : 1 - Math.exp(-dt * 9); this.wLeg += (leg - this.wLeg) * k; this.wUp += (arm - this.wUp) * k;
    // legs follow the way the body travels, the chest keeps facing where it looks: hips turn up to 65 degrees, past that the stride runs backwards
    const dir = still ? 0 : Math.atan2(h.moveDir.x, h.moveDir.z); if (!still) this.rev = Math.abs(dir) > (this.rev ? 1.6 : 1.95); const warp = still ? 0 : clamp(this.rev ? dir - Math.sign(dir) * Math.PI : dir, -1.13, 1.13); this.warp0 = lerp(this.warp0 || 0, warp, 1 - Math.exp(-dt * 9)); this.warp = lerp(this.warp || 0, this.warp0, 1 - Math.exp(-dt * 9));
    const v = sp / this.S; this.walk += ((still ? crouch * 0.5 : clamp(v / 0.55, 0, 1)) - this.walk) * k; this.gait(v, dt, still); this.idleT += dt; const wi = this.idleT / clips[s + '_idle'].dur, wl = this.idleT / clips[s + '_look'].dur, ww = this.idleT / clips[s + '_wait'].dur, wa = this.act ? this.idleT / clips[this.act].dur : 0, slow = Math.sin(this.idleT * 0.21 + this.seed), kl = 1 - Math.exp(-dt * 2); this.look += ((slow > 0.45 ? 1 : 0) - this.look) * kl; this.wait += ((slow < -0.35 ? 1 : 0) - this.wait) * kl;
    // weight: lean into a start, back in a stop, and into the inside of a turn
    if (!rag) { const L = this.last ||= { x: h.vel.x, z: h.vel.z, ax: 0, az: 0 }, cy = Math.cos(h.yaw), sy = Math.sin(h.yaw), gx = clamp((h.vel.x - L.x) / Math.max(dt, 1e-3), -16, 16), gz = clamp((h.vel.z - L.z) / Math.max(dt, 1e-3), -16, 16), ka = 1 - Math.exp(-dt * 7); L.x = h.vel.x; L.z = h.vel.z; L.ax += (gx * cy - gz * sy - L.ax) * ka; L.az += (gx * sy + gz * cy - L.az) * ka; const w = this.wLeg * (1 - h.aim * 0.6); this.group.rotation.set(clamp(L.az * 0.016, -0.13, 0.15) * w, 0, clamp(-L.ax * 0.022, -0.2, 0.2) * w); } else this.group.rotation.set(0, 0, 0);
    // IK rig: world rotation of each driver bone
    for (const n in h.b) { const b = h.b[n]; dw[n] ||= Q(); b.parent.isBone ? dw[n].copy(dw[b.parent.name]).multiply(b.quaternion) : dw[n].copy(b.quaternion); }
    const by = this.by, bend = crouch * this.wUp;
    for (const i of this.info) {
      const pw = i.parent ? by[i.parent].W : null, pa = i.parent ? by[i.parent].A : null; // target from the IK rig, then the pose the body really has
      if (i.d) i.W.copy(dw[i.d]).multiply(i.fix).multiply(i.wb); else if (i.n === 'Bip01') i.W.copy(i.wb); else if (i.n === 'Spine1') i.W.copy(qa.copy(dw.spine).slerp(dw.chest, 0.5)).multiply(i.wb); else if (i.n === 'Neck') i.W.copy(qa.copy(dw.chest).slerp(dw.head, 0.45)).multiply(i.wb); else i.W.copy(pw).multiply(i.bind);
      const low = LEG.test(i.n) || i.n === 'Bip01', w = low ? this.wLeg : this.wUp; i.A ||= Q();
      if (w < 0.998) i.L.copy(pa && !low ? qa.copy(pa).invert().multiply(i.W) : pw ? qa.copy(pw).invert().multiply(i.W) : i.W);
      if ((w > 0.002 || i.n === 'Spine') && i.clip >= 0) { const m = this.clip(s + '_idle', wi, i.clip, qe); if (this.walk < 0.9) { if (this.look > 0.01) m.slerp(this.clip(s + '_look', wl, i.clip, qb), this.look); if (this.wait > 0.01) m.slerp(this.clip(s + '_wait', ww, i.clip, qb), this.wait); } if (this.walk > 0.002) m.slerp(this.stride(i.clip, qb), this.walk); if (!low && this.wAct > 0.01 && this.act) m.slerp(this.clip(this.act, wa, i.clip, qb), this.wAct);
        if (i.n === 'Bip01') m.premultiply(qa.setFromAxisAngle(Y, this.warp)); 
        if (i.n === 'Spine') (this.spine0 ||= Q()).copy(pa).multiply(m); // the captured back, which is what the captured thighs hang from
        if (/Thigh/.test(i.n)) { i.A.copy(i.W).slerp(qa.copy(this.spine0).multiply(m), w); i.b.quaternion.copy(i.A); continue; }
        if (w > 0.998) i.L.copy(m); else i.L.slerp(m, w); }
      else if (/Thigh/.test(i.n)) { i.A.copy(i.W); continue; }
      i.A.copy(i.L); if (pa) i.A.premultiply(pa);
      // the back undoes the turn of the hips, and folds forward in a crouch
      if (this.wUp > 0.002 && (i.n === 'Spine' || i.n === 'Spine1' || i.n === 'Spine2' || i.n === 'Neck' || i.n === 'Head')) { const f = i.n === 'Neck' ? -0.35 : i.n === 'Head' ? -0.45 : i.n === 'Spine' ? 0.42 : 0.3; qc.setFromAxisAngle(X, f * bend * 0.6); if (i.n === 'Spine') qc.premultiply(qa.setFromAxisAngle(Y, -this.warp * this.wUp)); i.A.premultiply(qc); i.L.copy(i.A); if (pa) i.L.premultiply(qa.copy(pa).invert()); }
      if (bend > 0.01 && i.n.endsWith('UpperArm')) { i.A.premultiply(qc.setFromAxisAngle(X, -0.62 * bend)); i.L.copy(i.A).premultiply(qa.copy(pa).invert()); } // arms hang ready in front, not behind
      i.b.quaternion.copy(i.L);
    }
    // hips: rig height vs captured height
    va.set(0, -0.04, 0).applyQuaternion(dw.hips).add(h.b.hips.position).multiplyScalar(100 * this.S); const bias = this.hipY - clips[s + '_idle'].p[1], my = lerp(this.clipY(s + '_idle', wi), this.strideY(), this.walk) + bias; this.sink = (crouch * 27 + 1.4) * this.wLeg; vb.set(0, my - crouch * 27 - 1.4, -crouch * 5); by.Bip01.b.position.copy(va.lerp(vb, this.wLeg));
    // Biped legs hang off the spine: keep them on the pelvis when the back bends
    for (const l of ['L', 'R']) { const i = by[l + '_Thigh'], sB = by.Spine; va.copy(this.thighOff[l]).applyQuaternion(qa.copy(by.Pelvis.A).multiply(this.pelvisInv)); vb.copy(sB.pos).applyQuaternion(by.Pelvis.A); va.sub(vb).applyQuaternion(qa.copy(sB.A).invert()); i.b.position.copy(va); i.b.quaternion.copy(qa.copy(sB.A).invert().multiply(i.A)); }
    // head follows attention on top of captured motion
    if (this.wUp > 0.05 && !rag) { const i = by.Head; qa.setFromAxisAngle(va.copy(Y).applyQuaternion(qb.copy(i.wb).invert()), h.lookYaw * 0.62 * this.wUp); i.b.quaternion.multiply(qa); qa.setFromAxisAngle(va.copy(X).applyQuaternion(qb), h.lookPitch * 0.6 * this.wUp); i.b.quaternion.multiply(qa); }
    // hands: a pose per finger, eased, with the small restlessness living hands have
    const armed = h.gun && h.gun.visible, busy = h.pose === 'drive' ? 'wheel' : h.pose === 'scoot' || h.pose === 'cling' || h.pose === 'hang' ? 'fist' : h.pose === 'handsup' || h.pose === 'kneel' ? 'open' : h.pose === 'cower' ? 'relax' : ACT[h.pose] || h.pose === 'polish' ? 'pinch' : null, hp = { L: h.aim > 0.3 ? 'cup' : busy || (this.run > 0.5 ? 'fist' : 'relax'), R: armed ? (h.aim > 0.3 ? 'aim' : 'grip') : busy || (this.run > 0.5 ? 'fist' : 'relax') };
    for (const f of this.fingers) { const P = HANDS[rag ? 'relax' : hp[f.s]][f.f], live = Math.sin(this.idleT * (0.5 + f.f * 0.13) + this.seed + f.f * 1.7 + (f.s === 'L' ? 2 : 0)) * 0.035; f.a += (P[f.j] + (armed && f.s === 'R' ? 0 : live) - f.a) * k; f.r += (f.j ? 0 : P[3] - f.r) * k; f.b.quaternion.copy(f.bind).multiply(qa.setFromAxisAngle(f.ax, f.a)); if (!f.j) f.b.quaternion.multiply(qa.setFromAxisAngle(f.sp, f.r * (f.s === 'L' ? -1 : 1))); }
    const F = this.face, e = h.expr, sh = rag ? 1 : e.blink; const mv = (n, y) => { const f = F[n]; if (f) f.b.position.copy(f.pos).addScaledVector(f.up, y); };
    mv('LEyeBlinkTop', -0.92 * sh + e.fear * 0.18); mv('REyeBlinkTop', -0.92 * sh + e.fear * 0.18); mv('LEyeBlinkBottom', 0.12 * sh); mv('REyeBlinkBottom', 0.12 * sh); mv('LInnerEyebrow', e.fear * 0.55 - e.anger * 0.5); mv('RInnerEyebrow', e.fear * 0.55 - e.anger * 0.5); mv('MMiddleEyebrow', e.fear * 0.35 - e.anger * 0.5); mv('LOuterEyebrow', e.fear * 0.15 + e.anger * 0.12); mv('ROuterEyebrow', e.fear * 0.15 + e.anger * 0.12); mv('LMouthCorner', -e.fear * 0.25 - e.anger * 0.2); mv('RMouthCorner', -e.fear * 0.25 - e.anger * 0.2);
    if (F.MJaw) F.MJaw.b.quaternion.copy(F.MJaw.q).multiply(qa.setFromAxisAngle(F.MJaw.ax, (rag ? 0.12 : e.mouth * 0.3))); for (const n of ['LEye', 'REye']) if (F[n]) F[n].b.quaternion.copy(F[n].q).multiply(qa.setFromAxisAngle(F[n].ay, clamp(h.lookYawT - h.lookYaw, -0.35, 0.35) + e.dart));
    if (!rag) this.feet(dt, sp, still); else this.foot.L.on = this.foot.R.on = false;
  }
  // a planted boot stays where it landed: the leg is solved to it, released at toe-off, and re-placed with a small step when the body turns on the spot
  feet(dt, sp, still) {
    const h = this.h, w = this.wLeg; if (w < 0.5 || h.aboard) { /* a deck that moves carries the boots with it */ for (const l of ['L', 'R']) Object.assign(this.foot[l], { on: false, ox: 0, oz: 0, dy: 0, t: 1 }); return; } h.root.updateWorldMatrix(true, false); this.group.updateWorldMatrix(false, true); const B = this.b, drop = this.sink / 100, P = (n, o) => o.setFromMatrixPosition(B[n].matrixWorld); this.stopT = still ? (this.stopT || 0) + dt : 0;
    if (this.at && Math.hypot(h.pos.x - this.at[0], h.pos.z - this.at[1]) > 0.6) for (const l of ['L', 'R']) Object.assign(this.foot[l], { on: false, ox: 0, oz: 0, dy: 0, t: 1 }); this.at = [h.pos.x, h.pos.z]; // moved by the game, not by walking
    for (const l of ['L', 'R']) { const f = this.foot[l], o = this.foot[l === 'L' ? 'R' : 'L']; P(l + '_Thigh', H); P(l + '_Calf', K); P(l + '_Foot', A); P(l + '_Toe0', T); const up = T.y + drop - this.rest.toe, down = up < (still ? 0.05 : 0.024), lat = N.copy(this.lat[l]).applyQuaternion(B[l + '_Foot'].getWorldQuaternion(qa)), yaw = Math.atan2(-lat.z, lat.x); let lift = 0;
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.27); const e = f.t * f.t * (3 - 2 * f.t); f.ox = f.o0[0] * (1 - e); f.oz = f.o0[1] * (1 - e); f.dy = f.o0[2] * (1 - e); lift = Math.sin(f.t * Math.PI) * 0.055; if (f.t === 1) { f.on = true; f.x = T.x; f.z = T.z; f.yaw = yaw; if (h.onStep && !h.hide) h.onStep(0.7, 1); } }
      else if (down) { if (!f.on) { f.on = true; f.x = T.x + f.ox; f.z = T.z + f.oz; f.yaw = yaw + f.dy; if (sp > 0.5 && h.onStep) h.onStep(sp, h.crouch); } f.ox = f.x - T.x; f.oz = f.z - T.z; f.dy = Math.atan2(Math.sin(f.yaw - yaw), Math.cos(f.yaw - yaw)); const m = Math.hypot(f.ox, f.oz), lim = still ? 0.3 : 0.34;
        if (m > lim) { f.ox *= lim / m; f.oz *= lim / m; f.x = T.x + f.ox; f.z = T.z + f.oz; } if (Math.abs(f.dy) > 0.95) { f.dy = Math.sign(f.dy) * 0.95; f.yaw = yaw + f.dy; }
        if (still && o.t >= 1 && (m > 0.12 || Math.abs(f.dy) > 0.5 || (this.stopT > 0.5 && (m > 0.05 || Math.abs(f.dy) > 0.22))) && m + Math.abs(f.dy) * 0.25 >= Math.hypot(o.ox, o.oz) + Math.abs(o.dy) * 0.25 - 0.01) { f.t = 0; f.on = false; f.o0 = [f.ox, f.oz, f.dy]; } }
      else { f.on = false; const q = Math.exp(-dt * 11); f.ox *= q; f.oz *= q; f.dy *= q; }
      const pen = Math.max(0, this.rest.toe - 0.012 - (T.y + drop)); if (drop + Math.abs(f.ox) + Math.abs(f.oz) + Math.abs(f.dy) + lift + pen < 0.002) continue;
      // where the ankle has to be, then the two-bone solve
      const c = Math.cos(f.dy), s = Math.sin(f.dy), dx = A.x - T.x, dz = A.z - T.z; G.set(T.x + (dx * c + dz * s) + f.ox, A.y + drop + lift + pen, T.z + (dz * c - dx * s) + f.oz); G.sub(H); const l1 = K.distanceTo(H), l2 = A.distanceTo(K), max = (l1 + l2) * 0.9985, lim = Math.min(max, Math.max(A.distanceTo(H), max * 0.955)); let d = G.length(); if (d > lim) d = lim + (max - lim) * (1 - Math.exp((lim - d) / Math.max(max - lim, 1e-4))); /* never snaps straight */ G.setLength(d); const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), D = N.copy(G).normalize();
      E.copy(K).sub(H); E.addScaledVector(D, -E.dot(D)); F2.set(Math.sin(h.yaw + this.warp + (l === 'L' ? 0.12 : -0.12)), 0, Math.cos(h.yaw + this.warp + (l === 'L' ? 0.12 : -0.12))); F2.addScaledVector(D, -F2.dot(D)).multiplyScalar(0.004 + drop * 0.5); E.add(F2).normalize(); M.copy(D).multiplyScalar(l1 * cosA).addScaledVector(E, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA))); // knee, from the hip
      const th = B[l + '_Thigh'], ca = B[l + '_Calf'], fo = B[l + '_Foot']; th.parent.getWorldQuaternion(qa).invert(); th.getWorldQuaternion(qb); ca.getWorldQuaternion(qc); fo.getWorldQuaternion(qd); qb.premultiply(qe.setFromUnitVectors(E.copy(K).sub(H).normalize(), F2.copy(M).normalize())); qc.premultiply(qe.setFromUnitVectors(E.copy(A).sub(K).normalize(), F2.copy(G).sub(M).normalize())); qd.premultiply(qe.setFromAxisAngle(Y, f.dy));
      th.quaternion.copy(qa).multiply(qb); ca.quaternion.copy(qb.invert()).multiply(qc); fo.quaternion.copy(qc.invert()).multiply(qd); }
  }
}
const H = V(), K = V(), A = V(), T = V(), G = V(), N = V(), E = V(), F2 = V(), M = V();
