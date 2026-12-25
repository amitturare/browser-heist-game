import p from 'puppeteer-core'; import { pathToFileURL } from 'url';
export async function open() {
  const b = await p.launch({ executablePath: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', ...(process.env.FREE ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])], defaultViewport: { width: 1280, height: 720 } });
  const g = await b.newPage(), errs = []; g.on('pageerror', e => errs.length < 3 && errs.push("ERR " + e.message + (e.stack || '').slice(0, 1500))); g.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 500)); });
  await g.goto(pathToFileURL((process.env.PAGE || 'night-facet.html')).href + '#dev'); try { await g.waitForFunction('window.__g', { timeout: 60000 }); } catch { errs.push('TIMEOUT'); }
  const pr = b.process(), shut = b.close.bind(b); b.close = async () => { await Promise.race([shut().catch(() => {}), new Promise(r => setTimeout(r, 2500))]); try { pr.kill('SIGKILL'); } catch {} setTimeout(() => process.exit(), 300).unref(); }; // a browser that will not close must not hold the script
  return { b, g, errs };
}
