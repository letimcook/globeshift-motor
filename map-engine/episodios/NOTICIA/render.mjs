// Uso: node render.mjs quadros t1 t2 ...   |   node render.mjs video saida.mp4
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../node_modules/playwright/index.mjs';

const AQUI = fileURLToPath(new URL('.', import.meta.url));
const ORIGEM = 'https://premium.local';
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const CFG = JSON.parse(await readFile(join(AQUI, 'cfg.json'), 'utf8'));

const [modo, ...args] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--disable-web-security', process.env.ANGULO === 'gpu' ? '--use-angle=d3d11' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('erro na página:', e.message));
await page.route(`${ORIGEM}/**`, async (route) => {
  let p = new URL(route.request().url()).pathname;
  if (p === '/') p = '/index.html';
  try {
    await route.fulfill({ body: await readFile(join(AQUI, decodeURIComponent(p))), contentType: TIPOS[extname(p)] ?? 'application/octet-stream' });
  } catch {
    await route.fulfill({ status: 404 });
  }
});
await page.goto(`${ORIGEM}/`);
await page.waitForFunction(() => window.pronto);
console.log(await page.evaluate((c) => window.init(c), CFG));
const quadro = async (t, opts) => { await page.evaluate((v) => window.draw(v), t); return page.screenshot({ type: 'jpeg', quality: 92, ...opts }); };
try {
  if (modo === 'quadros') {
    await mkdir(join(AQUI, 'diag'), { recursive: true });
    const arqs = [];
    for (const t of args.map(Number)) {
      const a = join(AQUI, 'diag', `q${String(arqs.length).padStart(2, '0')}.jpg`);
      await quadro(t, { path: a });
      arqs.push(a);
    }
    const ent = arqs.flatMap((a) => ['-i', a]);
    const esc = arqs.map((_, i) => `[${i}]scale=360:-1[e${i}]`).join(';');
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...ent, '-filter_complex', `${esc};${arqs.map((_, i) => `[e${i}]`).join('')}hstack=${arqs.length}`, join(AQUI, 'diag', 'grade.jpg')]);
  } else {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(CFG.fps), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args[0]], { stdio: ['pipe', 'inherit', 'inherit'] });
    const i0 = Math.round(Number(args[1] ?? 0) * CFG.fps), total = args[2] ? Math.round(Number(args[2]) * CFG.fps) : Math.round(CFG.dur * CFG.fps);
    for (let i = i0; i < total; i++) {
      const b = await quadro(i / CFG.fps);
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(i, '/', total);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
} finally {
  await browser.close();
}
console.log('ok');
