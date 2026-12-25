// Unpacks the embedded CC0 (Poly Haven) assets: scanned materials, props, HDR light probes.
import * as THREE from 'three';
import { loadPeople } from './avatar.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
export async function loadAssets(renderer) {
  const el = document.getElementById('assets'), raw = JSON.parse(el.textContent); el.remove();
  const bytes = k => { const b = raw[k]; if (!b) return null; raw[k] = null; if (Uint8Array.fromBase64) return Uint8Array.fromBase64(b); const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; }, A = { img: {}, m: {}, env: {} }, jobs = [], gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), full = g => { /* packed integers back to floats, so parts can be moved and merged */ for (const k of Object.keys(g.attributes)) { const a = g.attributes[k]; if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue; const n = a.itemSize, o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) o[i * n + c] = a.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(o, n)); } return g; };
  for (const k of Object.keys(raw)) {
    if (/\.(webp|avif)$/.test(k)) jobs.push(createImageBitmap(new Blob([bytes(k)], { type: 'image/' + k.slice(-4) }), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(b => { A.img[k.slice(0, -5)] = b; }));
    else if (k.endsWith('.glb')) jobs.push(gl.parseAsync(bytes(k).buffer, '').then(g => {
      g.scene.updateMatrixWorld(true); const parts = []; g.scene.traverse(o => { if (!o.isMesh) return; const geo = full(o.geometry.clone()).applyMatrix4(o.matrixWorld), m = o.material; geo.morphAttributes = {}; m.envMapIntensity = 1; if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = 0.25; } if (m.map) m.map.anisotropy = 8; parts.push({ geo, m }); }); A.m[k.slice(0, -4)] = parts;
    }));
    else if (k.endsWith('.hdr')) { const d = new HDRLoader().parse(bytes(k).buffer), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; const p = new THREE.PMREMGenerator(renderer); A.env[k.slice(0, -4)] = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); }
  }
  await Promise.all(jobs);
  // one GPU upload per image however many materials use it; the decoded bitmap is freed once uploaded
  const base = {}; A.tex = (k, srgb, rep = 1) => { let t = base[k]; if (t) t = t.clone(); else { t = base[k] = new THREE.Texture(A.img[k]); t.flipY = false; t.onUpdate = () => A.img[k].close(); } t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(rep); t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  A.mat = (n, o = {}) => { const { rep = 1, ns = 1, ...r } = o; return new THREE.MeshStandardMaterial({ map: A.tex(n + '_diff', true, rep), normalMap: A.tex(n + '_nor', false, rep), roughnessMap: A.tex(n + '_arm', false, rep), normalScale: new THREE.Vector2(ns, ns), roughness: 1, ...r }); };
  A.gi = bytes('gi.bin'); A.cars = bytes('cars.bin'); A.street = bytes('street.bin'); A.voice = bytes('voice.bin');
  loadPeople(A, bytes, k => new TextDecoder().decode(bytes(k)));
  return A;
}
