// CC0 sources -> small GLBs (joined, simplified, webp) + webp material maps
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, flatten, join, weld, simplify, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { readdirSync, mkdirSync, copyFileSync, statSync } from 'fs';
await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); mkdirSync('packed/m', { recursive: true }); mkdirSync('packed/t', { recursive: true });
const LIM = { potted_plant_02: 16000, book_encyclopedia_set_01: 5000 }, SKIP = ['potted_plant_01', 'potted_plant_04', 'Camera_01'];
for (const n of readdirSync('assets/models')) {
  if (SKIP.includes(n)) continue; const d = await io.read(`assets/models/${n}/m.gltf`); const tri = () => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((a, p) => a + (p.getIndices()?.getCount() || 0) / 3, 0), t0 = tri(), lim = LIM[n] || 6000;
  await d.transform(dedup(), flatten(), join({ keepNamed: false }), weld()); if (t0 > lim) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: lim / t0, error: 0.012 }));
  await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 78 }), prune()); await io.write(`packed/m/${n}.glb`, d); console.log(n, t0 | 0, '->', tri() | 0, (statSync(`packed/m/${n}.glb`).size / 1e3 | 0) + 'k');
}
for (const f of readdirSync('assets/tex')) await sharp('assets/tex/' + f).webp({ quality: f.includes('nor') ? 86 : 78 }).toFile('packed/t/' + f.replace('.jpg', '.webp'));
for (const f of readdirSync('assets/hdri')) copyFileSync('assets/hdri/' + f, 'packed/t/' + f);
