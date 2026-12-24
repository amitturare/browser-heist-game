// Water, trees and hedges of the quay. The sky itself is painted in storm.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const SUN = new THREE.Vector3(0.9, 0.235, 0.4).normalize();
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), v3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
export const SKYUV = 'vec2 skyUv(vec3 d){return vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);}';

// canal: sky and lit facades are reflected analytically, so the water needs no second render of the scene
export function water(sky, nTex, W, far) {
  const u = { s: { value: sky.map }, nt: { value: nTex }, t: { value: 0 }, lp: { value: [] }, lc: { value: [] }, sunk: { value: 1 }, lit: { value: far.lit } };
  const g = new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: '' });
  W.waterReady = () => { const N = W.lamps.length + 1; u.lp.value = [...W.lamps.map(l => l.position), W.lights.neon.position]; u.lc.value = [...W.lamps, W.lights.neon].map(l => new THREE.Vector3(l.color.r, l.color.g, l.color.b));
    m.fragmentShader = `varying vec3 w;uniform sampler2D s,nt,lit;uniform float t;uniform vec3 lp[${N}],lc[${N}];${SKYUV}
    vec3 face(vec3 o,vec3 r,float z,float k){float q=(z-o.z)/r.z;vec3 h=o+r*q;float i=floor((h.x+42.+4.5)/9.),x=h.x-(i*9.-42.),H=8.+mod(i*53.,8.);if(i<0.||i>9.||abs(x)>3.6||h.y>H)return vec3(-1.);vec2 u=vec2((3.6-x)/7.2*4.,h.y/H*floor(H/2.6+.5))/6.;return texture2D(lit,u+vec2(mod(i,3.)/3.,0.)).rgb*vec3(1.35,.95,.6)*k+vec3(.05,.058,.075);}
    void main(){vec3 V=w-cameraPosition;float L=length(V);V/=L;float fade=1./(1.+L*L*.0009);vec2 a=texture2D(nt,w.xz*.11+t*vec2(.013,.021)).xy-.5,b=texture2D(nt,w.zx*.043-t*vec2(.011,.008)).xy-.5,c=texture2D(nt,w.xz*.37+t*vec2(-.03,.026)).xy-.5;
      vec2 g=(a*.5+b*.75+c*.28*fade)*mix(.34,.75,fade)*.62;vec3 n=normalize(vec3(g.x,1.,g.y));vec3 R=reflect(V,n);R.y=abs(R.y)+.004;R=normalize(R);float F=.02+.98*pow(1.-max(dot(-V,n),0.),5.);
      vec3 sk=textureLod(s,skyUv(R),1.5+2.*(1.-fade)).rgb;if(w.x>-46.&&w.x<43.&&R.z>.02&&w.z<37.5){vec3 q=face(w,R,38.,.9);if(q.x>=0.)sk=q;else if((37.5-w.z)/R.z*R.y+w.y<.3)sk=vec3(.05,.05,.055);}
      else if(R.z<-.02&&abs(w.x)<18.){vec3 q=w+R*((16.2-w.z)/R.z);if(q.y<.05)sk=vec3(.045,.04,.036);else{q=w+R*((10.-w.z)/R.z);if(abs(q.x)<12.4&&q.y<4.4){float k=step(.7,q.y)*step(q.y,2.9)*step(.2,fract((q.x+12.)/4.));sk=mix(vec3(.11,.075,.05),vec3(.75,.5,.27),k);}}}
      vec3 col=mix(vec3(.006,.03,.036),sk,F);float k=max(dot(R,${v3(SUN)}),0.);col+=vec3(.10,.16,.24)*pow(k,40.)*F;
      for(int i=0;i<${N};i++){vec3 q=lp[i]-w;float d=length(q);col+=lc[i]*pow(max(dot(R,q/d),0.),260.)*F*7.;}gl_FragColor=vec4(col,1.);}`; m.needsUpdate = true; };
  const o = new THREE.Mesh(g, m); o.position.set(40, -0.95, 116 + 100.2); o.position.set(40, -0.95, 0); W.waterU = u; return o;
}

// ---------- trees ----------
function leafTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 54; i++) { const a = rnd(6.28), r = Math.sqrt(Math.random()) * 96, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, s = rnd(15, 27), l = rnd(15, 34) | 0; g.save(); g.translate(x, y); g.rotate(a + rnd(-1, 1)); g.fillStyle = `hsl(${rnd(66, 104) | 0},${rnd(34, 52) | 0}%,${l}%)`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.2, -s * 0.62, s, 0); g.quadraticCurveTo(-s * 0.2, s * 0.62, -s, 0); g.fill(); g.strokeStyle = `hsl(75,40%,${l + 12}%)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const wind = { value: 0 };
export function leafMat(env) {
  const map = leafTex(), m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, envMap: env, envMapIntensity: 0.55 });
  m.onBeforeCompile = s => { s.uniforms.wt = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float k=smoothstep(.2,3.5,position.y);transformed+=vec3(sin(wt*1.3+position.x*1.7+position.z),sin(wt*2.1+position.x*3.)*.4,cos(wt*1.1+position.z*2.1))*(.012+.045*k);}');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif').replace('#include <opaque_fragment>', `vec3 nfS=normalize((viewMatrix*vec4(${v3(SUN)},0.)).xyz);float thru=pow(max(dot(-normalize(vViewPosition),nfS),0.),3.)+.12;outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*vec3(.8,1.1,1.0)*thru*nfLit;\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'leaf'; return m;
}
// white and rose blossom on the same swaying cards
export function bloomMat(env) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 9; i++) { const x = rnd(22, 106), y = rnd(22, 106), r = rnd(9, 15), h = Math.random() < 0.6 ? 40 : 345; for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; g.fillStyle = `hsl(${h},${h > 100 ? 60 : 25}%,${rnd(78, 92)}%)`; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.62, r * 0.4, a, 0, 7); g.fill(); } g.fillStyle = '#d9a02e'; g.beginPath(); g.arc(x, y, r * 0.22, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7, envMap: env, envMapIntensity: 0.5 }); }
const card = (x, y, z, s, nx, ny, nz) => { const g = new THREE.PlaneGeometry(s, s).rotateX(rnd(-1.2, 1.2)).rotateY(rnd(6.28)).rotateZ(rnd(-0.5, 0.5)).translate(x, y, z), n = g.attributes.normal, l = Math.hypot(nx, ny, nz) || 1; for (let i = 0; i < 4; i++) n.setXYZ(i, nx / l, ny / l, nz / l); return g; };
export function tree(h = 5.6) { // recursive limbs, then leaf cards whose normals point out of the crown so it shades as one volume
  const wood = [], leaf = [], tips = []; const limb = (p, d, len, r, k) => { const q = p.clone().addScaledVector(d, len), g = new THREE.CylinderGeometry(r * 0.68, r, len * 1.04, k > 2 ? 9 : 5).toNonIndexed(); g.translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(p.x, p.y, p.z); wood.push(g); if (k < 2) tips.push(q); if (!k) return; const n = k > 3 ? 1 : 3; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(1.2), s = k > 3 ? 0.08 : rnd(0.5, 0.95), e = d.clone().add(new THREE.Vector3(Math.cos(a) * s, 0.42, Math.sin(a) * s)).normalize(); limb(q, e, len * rnd(0.66, 0.84), r * 0.64, k - 1); } };
  limb(new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(rnd(-0.05, 0.05), 1, rnd(-0.05, 0.05)).normalize(), h * 0.27, 0.125, 4); const c = new THREE.Vector3(); tips.forEach(t => c.add(t)); c.divideScalar(tips.length); c.y -= 0.4;
  for (const t of tips) for (let i = 0; i < 7; i++) { const x = t.x + rnd(-0.5, 0.5), y = t.y + rnd(-0.6, 0.4), z = t.z + rnd(-0.5, 0.5); leaf.push(card(x, y, z, rnd(0.45, 0.8), x - c.x, y - c.y, z - c.z)); }
  return { wood: mergeGeometries(wood), leaf: mergeGeometries(leaf) };
}
export function hedge(w, d, h, n) { const out = []; for (let i = 0; i < n; i++) { const a = rnd(-1, 1), b = rnd(-1, 1), y = Math.sqrt(Math.max(0, 1 - a * a * 0.55 - b * b * 0.45)) * h * rnd(0.45, 1); out.push(card(a * w / 2, y, b * d / 2, rnd(0.22, 0.36), a * 0.6, 0.8, b * 0.8)); } return mergeGeometries(out); }
