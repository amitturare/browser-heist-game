import { build } from 'esbuild'; import { readFileSync, writeFileSync, readdirSync } from 'fs';
const pack = {}; for (const f of readdirSync('packed/slim')) pack[f] = readFileSync('packed/slim/' + f).toString('base64'); // made by pack-slim.mjs
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DBG, format: 'esm', write: false, target: 'es2022', legalComments: 'none', loader: { '.wasm': 'binary' } });
const OUT = process.env.OUT || 'night-facet.html'; writeFileSync(OUT, readFileSync('src/index.html', 'utf8').replace('/*ASSETS*/', () => JSON.stringify(pack)).replace('/*BUNDLE*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script')));
console.log((readFileSync(OUT).length / 1e6).toFixed(2) + ' MB');
