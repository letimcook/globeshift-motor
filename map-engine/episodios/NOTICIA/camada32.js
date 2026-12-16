// 16 Dez 2026 — rede de segurança (regra: o motor nunca falha). Um gradiente com valores não finitos ou raio
// negativo lançava excepção e matava o render inteiro; agora desenha-se vazio e o vídeo continua.
(() => {
  for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
    if (!C || C.prototype.__gsSeguro) continue;
    const P = C.prototype; P.__gsSeguro = true;
    const fin = (a) => a.length >= 4 && a.every(Number.isFinite);
    const rg = P.createRadialGradient;
    P.createRadialGradient = function (...a) {
      if (!fin(a)) a = [0, 0, 0, 0, 0, 1]; else { a[2] = Math.max(0, a[2]); a[5] = Math.max(0, a[5]); }
      return rg.apply(this, a);
    };
    const lg = P.createLinearGradient;
    P.createLinearGradient = function (...a) { return lg.apply(this, fin(a) ? a : [0, 0, 0, 1]); };
  }
})();

// V32: miniaturas pintadas da biblioteca, presas ao mapa (voos com rasto de fumo, impactos, peças no chão, medições).
const PIMG = {};
async function carregarPecas(lista) {
  for (const [nome, url] of lista) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`faltou ${url}`);
    PIMG[nome] = await createImageBitmap(await r.blob());
  }
}

// Interpolação ao longo de uma linha de pontos [lat, lon], com u de 0 a 1 (comprimento aproximado em graus).
function aoLongo(pts, u) {
  const segs = [];
  let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], (pts[i + 1][1] - pts[i][1]) * Math.cos(pts[i][0] * Math.PI / 180)); segs.push(d); tot += d; }
  let alvo = clamp(u) * tot;
  for (let i = 0; i < segs.length; i++) {
    if (alvo <= segs[i] || i === segs.length - 1) { const v = segs[i] ? clamp(alvo / segs[i]) : 0; return [lerp(pts[i][0], pts[i + 1][0], v), lerp(pts[i][1], pts[i + 1][1], v)]; }
    alvo -= segs[i];
  }
  return pts[pts.length - 1];
}

function sprite(nome, l, sombra = true) {
  const im = PIMG[nome];
  const h = (im.height / im.width) * l;
  if (sombra) { hud.shadowColor = 'rgba(0,0,0,0.55)'; hud.shadowBlur = 14; hud.shadowOffsetY = 5; }
  hud.drawImage(im, -l / 2, -h / 2, l, h);
  hud.shadowColor = 'transparent';
}

// Voo: a peça percorre o caminho de de a chega (aceleração suave), rodada na direcção do voo, com rasto de fumo.
function voo(c, t, m, cam) {
  if (t < c.de || t > (c.ate ?? c.chega + 0.05)) return;
  // 16 Dez: duração nula/indefinida dava NaN e o createRadialGradient rebentava o render (regra: o motor nunca falha)
  const dur = Math.max(0.05, (c.chega - c.de) || 0.05), u = c.linear ? clamp((t - c.de) / dur) : smoother(clamp((t - c.de) / dur));
  if (!Number.isFinite(u)) return;
  // Rasto: baforadas de fumo deixadas ao longo do caminho; crescem e desvanecem com a idade.
  const n = 140;
  for (let k = 0; k <= n; k++) {
    const uk = (k / n) * u;
    const idade = (u - uk) * dur;
    const vida = c.vidaRasto ?? 1.6;
    if (idade > vida) continue;
    const [la, lo] = aoLongo(c.caminho, uk);
    const q = projetar(la, lo, m, cam);
    if (q[2] < 0.05) continue;
    const a = (1 - idade / vida) * (c.alfaRasto ?? 0.42);
    const r = (c.largRasto ?? 5) + idade * (c.cresceRasto ?? 9);
    if (!Number.isFinite(q[0]) || !Number.isFinite(q[1]) || !(r > 0) || !Number.isFinite(r) || !Number.isFinite(a)) continue;
    const g = hud.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
    g.addColorStop(0, `rgba(235,232,226,${a})`);
    g.addColorStop(1, 'rgba(235,232,226,0)');
    hud.fillStyle = g;
    hud.beginPath(); hud.arc(q[0], q[1], r, 0, 7); hud.fill();
  }
  if (c.trilho) {                                      // V43: a rota percorrida desenha-se atrás da peça (como a via do comboio)
    const q = [];
    for (let k = 0; k <= 80; k++) q.push(projetar(...aoLongo(c.caminho, (k / 80) * u), m, cam));
    const v = q.filter((x) => x[2] > 0.05);
    if (v.length > 1) {
      hud.save(); hud.globalAlpha = Math.min(1, (t - c.de) / 0.3) * (c.ate != null ? clamp((c.ate - t) / 0.3) : 1);
      hud.lineJoin = 'round'; hud.lineCap = 'round';
      const tr = () => { hud.beginPath(); v.forEach((x, i) => (i ? hud.lineTo(x[0], x[1]) : hud.moveTo(x[0], x[1]))); };
      hud.strokeStyle = 'rgba(6,10,16,0.65)'; hud.lineWidth = (c.largTrilho ?? 2.6) + 2.5; tr(); hud.stroke();
      hud.strokeStyle = c.trilho; hud.lineWidth = c.largTrilho ?? 2.6; tr(); hud.stroke();
      hud.restore();
    }
  }
  if (t > c.chega && !c.fica) return;
  const [la, lo] = aoLongo(c.caminho, u);
  const [la2, lo2] = aoLongo(c.caminho, Math.min(1, u + 0.01));
  const q = projetar(la, lo, m, cam), q2 = projetar(la2, lo2, m, cam);
  if (q[2] < 0.05 || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) return;
  let ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]);
  if (u >= 0.999) ang = c._ang ?? ang; else c._ang = ang;
  const ent = c.continua ? 1 : clamp((t - c.de) / 0.2);
  const L = c.l * zf(c, cam);
  hud.save();
  hud.translate(q[0], q[1]);
  hud.rotate(ang);
  if (Math.abs(ang) > Math.PI / 2) hud.scale(1, -1);  // nunca de pernas para o ar
  // Brilho do escape na cauda.
  if (c.escape !== false) {
    const g = hud.createRadialGradient(-L * 0.5, 0, 0, -L * 0.5, 0, L * 0.22);
    g.addColorStop(0, 'rgba(255,214,140,0.9)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    hud.fillStyle = g; hud.beginPath(); hud.arc(-L * 0.5, 0, L * 0.22, 0, 7); hud.fill();
  }
  hud.globalAlpha = ent;
  sprite(c.img, L);
  hud.restore();
}

// Impacto: clarão, onda de choque, bola de fogo, fumo a subir; ficam destroços a arder até ate.
function impacto(c, t, m, cam) {
  if (t < c.t || t > c.ate || (c.desde && t < c.desde)) return;
  const q = projetar(c.lat, c.lon, m, cam);
  if (q[2] < 0.05) return;
  const k = t - c.t, e = (c.e ?? 1) * zf(c, cam);
  hud.save(); if (c.desde) hud.globalAlpha = clamp((t - c.desde) / 0.4);
  hud.save();
  hud.translate(q[0], q[1]);
  // Destroços a arder (a partir de 0,5 s).
  if (k > 0.45 && c.fogo !== false) {
    hud.save(); hud.globalAlpha = clamp((k - 0.45) / 0.4); hud.translate(0, -14 * e); sprite('fogo', 95 * e); hud.restore();
  }
  // Fumo: sobe e cresce devagar.
  if (k > 0.2) {
    const v = clamp((k - 0.2) / 3.5);
    hud.save(); hud.globalAlpha = clamp((k - 0.2) / 0.5) * lerp(0.92, 0.7, v);
    hud.translate(8 * e * v, -(60 + 70 * v) * e); sprite('fumo', (95 + 70 * v) * e, false); hud.restore();
  }
  // Bola de fogo.
  if (k < 1.1) {
    const s = k < 0.28 ? outExpo(k / 0.28) : 1, a = k < 0.6 ? 1 : clamp((1.1 - k) / 0.5);
    hud.save(); hud.globalAlpha = a; hud.translate(0, -30 * e); sprite('explosao', 170 * e * (0.35 + 0.75 * s), false); hud.restore();
  }
  // Onda de choque.
  if (k < 0.55) {
    const v = k / 0.55;
    hud.strokeStyle = `rgba(255,236,200,${0.75 * (1 - v)})`; hud.lineWidth = 5 * (1 - v) + 1;
    hud.beginPath(); hud.ellipse(0, 0, 160 * e * v, 70 * e * v, 0, 0, 7); hud.stroke();
  }
  // Clarão.
  if (k < 0.22) {
    const a = 1 - k / 0.22, g = hud.createRadialGradient(0, -20, 0, 0, -20, 190 * e);
    g.addColorStop(0, `rgba(255,250,230,${0.95 * a})`); g.addColorStop(0.4, `rgba(255,190,90,${0.5 * a})`); g.addColorStop(1, 'rgba(255,150,40,0)');
    hud.fillStyle = g; hud.beginPath(); hud.arc(0, -20, 190 * e, 0, 7); hud.fill();
  }
  hud.restore();
  hud.restore();
}

// Peça no chão: assenta (cai uns pixels e assenta, sem flutuar); marcha opcional ao longo do caminho.
function peca(c, t, m, cam) {
  if (t < c.de || t > c.ate) return;
  let la = c.lat, lo = c.lon;
  if (c.caminho) [la, lo] = aoLongo(c.caminho, clamp((t - c.de) / (c.durMarcha ?? (c.ate - c.de))));
  const q = projetar(la, lo, m, cam);
  if (q[2] < 0.05) return;
  const u = clamp((t - c.de) / 0.35), sai = clamp((c.ate - t) / 0.25);
  const cai = (1 - outExpo(u)) * -36, passo = c.caminho ? Math.abs(Math.sin((t - c.de) * 7)) * -2.5 : 0;
  hud.save();
  hud.globalAlpha = Math.min(u * 1.6, 1) * sai;
  hud.translate(q[0] + (c.dx ?? 0), q[1] + (c.dy ?? 0) + cai + passo);
  if (c.vira) hud.scale(-1, 1);
  // sombra no chão
  const L = c.l * zf(c, cam);
  if (!c.caminho) hud.translate(0, Math.sin((t - c.de) * 2.1 + (c.fase ?? 0)) * 2.2);   // 8 Dez: balanço leve, nunca parado
  hud.fillStyle = 'rgba(0,0,0,0.32)'; hud.beginPath(); hud.ellipse(0, L * 0.22, L * 0.42, L * 0.06, 0, 0, 7); hud.fill();
  sprite(c.img, L);
  hud.restore();
  if (c.etq) { hud.save(); hud.globalAlpha = sai * u; contornado(c.etq, q[0] + (c.dx ?? 0), q[1] + (c.dy ?? 0) + L * 0.22 + 46, '800 28px Montserrat', '#ffffff', 'center', 7); hud.restore(); }
}

// Medição: linha fina sólida entre dois pontos, com pontas marcadas, que se desenha de A para B.
function medida(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const p = projetar(c.a[0], c.a[1], m, cam), q = projetar(c.b[0], c.b[1], m, cam);
  const u = outExpo(clamp((t - c.de) / 0.7));
  const x1 = lerp(p[0], q[0], u), y1 = lerp(p[1], q[1], u);
  const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -Math.sin(ang) * 14, ny = Math.cos(ang) * 14;
  hud.save();
  hud.globalAlpha = a;
  hud.strokeStyle = 'rgba(0,0,0,0.6)'; hud.lineWidth = 7;
  hud.beginPath(); hud.moveTo(p[0], p[1]); hud.lineTo(x1, y1); hud.stroke();
  hud.strokeStyle = '#ffffff'; hud.lineWidth = 3;
  hud.beginPath(); hud.moveTo(p[0], p[1]); hud.lineTo(x1, y1);
  hud.moveTo(p[0] - nx, p[1] - ny); hud.lineTo(p[0] + nx, p[1] + ny);
  if (u > 0.98) { hud.moveTo(q[0] - nx, q[1] - ny); hud.lineTo(q[0] + nx, q[1] + ny); }
  hud.stroke();
  if (c.txt && u > 0.6) contornado(c.txt, (p[0] + q[0]) / 2 + (c.txtDx ?? 0), (p[1] + q[1]) / 2 + (c.txtDy ?? 0), '800 34px Montserrat', '#ffffff', 'center', 8);
  hud.restore();
}

// 7 Dez: no zoom de pormenor as miniaturas crescem com a escala (raiz da aproximação, máx. 1,6×), sem saltos: segue cam.r suave
function zf(c, cam) { return c.rBase ? clamp(Math.sqrt(cam.r / c.rBase), 1, c.zMax ?? 1.6) : 1; }

// 10 Dez: troféus contados (pedido do utilizador: "falou 3, vêm 3"; "não existe" = taça com X).
// Estudo das referências (Mapvix / Aljaz Fink): cada peça entra com ressalto (outBack ~0,35 s), clarão dourado ao pousar,
// leque com a do meio à frente, balanço leve contínuo; nunca parado.
const _HEX_ESC = [0.51, 0.78, 0.95, 1.07, 1.12, 1.12, 1.09, 1.05, 1.02, 1.0];   // escala por quadro (30 fps), ref. Aljaz Fink
function _escalaHex(dt) { const f = dt * 30; if (f <= 0) return 0.51; if (f >= _HEX_ESC.length - 1) return 1; const i = Math.floor(f), r = f - i; return _HEX_ESC[i] + (_HEX_ESC[i + 1] - _HEX_ESC[i]) * r; }
const _outBack = (v) => { const u = clamp(v), s = 1.9; return 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2; };
function trofeus(c, t, m, cam) {
  if (t < c.de || t > c.ate + 0.3) return;
  const q = projetar(c.lat, c.lon, m, cam);
  if (q[2] < 0.05) return;
  const sai = c.hex ? (t < c.ate ? 1 : 0) : clamp((c.ate - t) / 0.3);   // ref. Aljaz: corte limpo na mudança de país, sem desvanecer
  const L = c.l * zf(c, cam);
  const n = c.n, zero = n === 0, k = zero ? 1 : n;
  const sx = L * (k > 3 ? 0.5 : 0.6);
  const ordem = [...Array(k).keys()];                                  // entram da esquerda para a direita
  const desenho = [...ordem].sort((a, b) => Math.abs(b - (k - 1) / 2) - Math.abs(a - (k - 1) / 2));  // a do meio por cima
  const x0 = q[0] + (c.dx ?? 0), y0 = q[1] + (c.dy ?? 0);
  hud.save();
  hud.globalAlpha = sai;
  // sombra suave de contraste por trás do grupo (os selos hex da referência não a têm)
  if (!c.hex) {
  const sh = hud.createRadialGradient(x0, y0 + L * 0.1, 0, x0, y0 + L * 0.1, L * (0.8 + k * 0.3));
  sh.addColorStop(0, 'rgba(0,0,0,0.38)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  hud.fillStyle = sh; hud.beginPath(); hud.arc(x0, y0 + L * 0.1, L * (0.8 + k * 0.3), 0, 7); hud.fill();
  }
  for (const i of desenho) {
    const o = i - (k - 1) / 2, ti = c.de + i * 0.16;
    if (t < ti) continue;
    const u = (t - ti) / 0.38;
    let s = _outBack(u) * (1 - Math.abs(o) * 0.05);
    let x = x0 + o * sx, y = y0 + Math.abs(o) * L * 0.07 + (1 - outExpo(u)) * -48 + Math.sin((t - ti) * 2.2 + i) * 2.2;
    if (c.hex) {                         // 11 Dez: entrada medida quadro a quadro na referência Aljaz Fink (30 fps): nasce a 51 %,
      s = _escalaHex(t - ti);            // pico 112 % ao 4.º-5.º quadro, assenta a 100 % ao 9.º; sem queda, sem balanço
      x = x0 + o * sx; y = y0;
    }
    // clarão dourado ao pousar
    const g = clamp((t - ti - 0.12) / 0.5);
    if (g > 0 && g < 1 && !zero && !c.hex) {
      hud.save(); hud.globalAlpha = sai * (1 - g) * 0.9;
      hud.strokeStyle = '#ffd56a'; hud.lineWidth = 5 * (1 - g) + 1;
      hud.beginPath(); hud.arc(x, y, L * (0.25 + 0.55 * g), 0, 7); hud.stroke();
      for (let j = 0; j < 8; j++) {
        const a = j * 0.785 + i, r = L * (0.3 + 0.6 * g);
        hud.fillStyle = '#fff2c4'; hud.beginPath(); hud.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 3.2 * (1 - g) + 0.6, 0, 7); hud.fill();
      }
      hud.restore();
    }
    hud.save();
    hud.translate(x, y); hud.rotate(o * 0.1); hud.scale(s, s);
    if (!c.hex) hud.fillStyle = 'rgba(0,0,0,0.3)', hud.beginPath(), hud.ellipse(0, L * 0.6, L * 0.3, L * 0.05, 0, 0, 7), hud.fill();
    if (zero) hud.filter = 'grayscale(1) brightness(0.55)';
    if (c.silh) hud.filter = 'brightness(0)';                          // silhueta de suspense (revela-se depois)
    sprite(c.img, L);
    hud.filter = 'none';
    hud.restore();
  }
  if (zero) {                                                          // X vermelho que se desenha por cima da taça apagada
    const ux = clamp((t - c.de - 0.45) / 0.3), d = L * 0.42;
    if (ux > 0) {
      const tre = ux < 1 ? 0 : Math.max(0, 1 - (t - c.de - 0.75) / 0.25) * Math.sin((t - c.de) * 60) * 4;
      hud.save(); hud.translate(x0 + tre, y0); hud.lineCap = 'round';
      for (const [cor, lw] of [['rgba(0,0,0,0.65)', L * 0.15], ['#e5323b', L * 0.1]]) {
        hud.strokeStyle = cor; hud.lineWidth = lw; hud.beginPath();
        const a1 = clamp(ux * 2), a2 = clamp(ux * 2 - 1);
        hud.moveTo(-d, -d); hud.lineTo(-d + 2 * d * a1, -d + 2 * d * a1);
        if (a2 > 0) { hud.moveTo(d, -d); hud.lineTo(d - 2 * d * a2, -d + 2 * d * a2); }
        hud.stroke();
      }
      hud.restore();
    }
  }
  if (c.etq && t > c.de + 0.25) {                                     // ref. Maptheon: nome em itálico grosso por baixo; valor a dourado
    const v = _outBack((t - c.de - 0.25) / 0.35);
    hud.save(); hud.translate(x0, y0 + L * (c.altEtq ?? 0.78)); hud.scale(v, v);
    contornado(c.etq, 0, 0, 'italic 900 46px Montserrat', '#ffffff', 'center', 9);
    if (c.valNum != null) {                                            // R14 v2: o valor conta até ao número (ref. contadores dos rankings)
      const u = 1 - Math.pow(1 - clamp((t - c.de - 0.3) / c.conta), 3);
      const f = c.valFmt ?? { pre: '$', suf: 'B', dec: 1 };                // R15: formato opcional (ex. %); omissão = R14
      contornado((f.pre ?? '') + (c.valNum * u).toFixed(f.dec ?? 0) + (f.suf ?? ''), 0, 58, '900 56px Montserrat', '#ffd24a', 'center', 10);
    } else if (c.val) contornado(c.val, 0, 52, '900 44px Montserrat', '#ffd24a', 'center', 9);
    if (c.sub) contornado(c.sub, 0, (c.val || c.valNum != null) ? 100 : 46, '700 24px Montserrat', '#e8edf3', 'center', 6);
    hud.restore();
  }
  if (c.num && !zero && t > c.de + k * 0.16 + 0.3) {
    const v = _outBack((t - c.de - k * 0.16 - 0.3) / 0.35);
    hud.save(); hud.translate(x0, y0 + L * 0.78); hud.scale(v, v);
    contornado('×' + n, 0, 0, '900 46px Montserrat', '#ffd24a', 'center', 9);
    hud.restore();
  }
  hud.restore();
}

function camada32(t, m, cam) {
  camadaCarta(t, m, cam);
  for (const c of CFG.medidas ?? []) medida(c, t, m, cam);
  for (const c of CFG.paredes ?? []) parede(c, t, m, cam);
  for (const c of CFG.faixas ?? []) faixa(c, t, m, cam);
  for (const c of CFG.rotas ?? []) rota(c, t, m, cam);
  for (const c of CFG.impactos ?? []) impacto(c, t, m, cam);
  for (const c of CFG.pecas ?? []) peca(c, t, m, cam);
  for (const c of CFG.trofeus ?? []) if (!c.hex) trofeus(c, t, m, cam);   // os selos hex desenham-se por cima da bandeira (globo.js)
  for (const c of CFG.voos ?? []) voo(c, t, m, cam);
}
function camadaCarta(t, m, cam) {
  for (const c of CFG.tss ?? []) tssCarta(c, t, m, cam);
  for (const c of CFG.cartas ?? []) carta(c, t, m, cam);
}

// V33: "parede no céu": a fronteira acende de uma ponta à outra e levanta uma cortina de luz translúcida.
function parede(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.4);
  if (a <= 0) return;
  const desenha = outExpo(clamp((t - c.de) / (c.dur ?? 1.2)));
  const sobe = c.sobe ? outExpo(clamp((t - c.sobe) / 0.9)) : 0;
  const alt = (c.altura ?? 90) * sobe;
  const n = Math.max(2, Math.round(c.pts.length * desenha));
  const q = c.pts.slice(0, n).map((p) => projetar(p[0], p[1], m, cam)).filter((v) => v[2] > 0.05);
  if (q.length < 2) return;
  hud.save();
  hud.globalAlpha = a;
  if (alt > 1) {
    for (let i = 0; i < q.length - 1; i++) {
      const g = hud.createLinearGradient(0, q[i][1], 0, q[i][1] - alt);
      g.addColorStop(0, 'rgba(255,80,64,0.72)'); g.addColorStop(0.55, 'rgba(255,80,64,0.28)'); g.addColorStop(1, 'rgba(255,80,64,0)');
      hud.fillStyle = g;
      hud.beginPath(); hud.moveTo(q[i][0], q[i][1]); hud.lineTo(q[i + 1][0], q[i + 1][1]);
      hud.lineTo(q[i + 1][0], q[i + 1][1] - alt); hud.lineTo(q[i][0], q[i][1] - alt); hud.closePath(); hud.fill();
    }
  }
  hud.lineJoin = 'round'; hud.lineCap = 'round';
  // 8 Dez: a cor segue o papel (azul aliados, âmbar notícia…); vermelho só quando não vem cor
  const hx = (c.cor && /^#[0-9a-f]{6}$/i.test(c.cor)) ? c.cor : '#ff5a46';
  const rgb = [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16)).join(',');
  for (const [w, cor] of [[30, `rgba(${rgb},0.25)`], [14, `rgba(${rgb},0.75)`], [5, '#ffffff']]) {
    hud.strokeStyle = cor; hud.lineWidth = w;
    hud.beginPath(); q.forEach((v, i) => (i ? hud.lineTo(v[0], v[1]) : hud.moveTo(v[0], v[1]))); hud.stroke();
  }
  hud.restore();
}

// Rota: linha fina sólida ao longo de vários pontos, que se desenha de uma ponta à outra.
function rota(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.35);
  if (a <= 0) return;
  const u = (c.suave ? smoother : outExpo)(clamp((t - c.de) / (c.dur ?? 1.2)));
  const pts = [];
  for (let k = 0; k <= 60; k++) pts.push(aoLongo(c.pts, (k / 60) * u));
  const q = pts.map((p) => projetar(p[0], p[1], m, cam));
  hud.save(); hud.globalAlpha = a * (c.alfa ?? 0.85); hud.lineJoin = 'round'; hud.lineCap = 'round';
  const L = c.larg ?? 7, caminho = () => { hud.beginPath(); q.forEach((v, i) => (i ? hud.lineTo(v[0], v[1]) : hud.moveTo(v[0], v[1]))); };
  hud.strokeStyle = 'rgba(0,0,0,0.75)'; hud.lineWidth = L + 6; caminho(); hud.stroke();
  hud.shadowColor = c.cor ?? '#ffffff'; hud.shadowBlur = 18;
  hud.strokeStyle = c.cor ?? '#ffffff'; hud.lineWidth = L; caminho(); hud.stroke();
  hud.shadowBlur = 0;
  if (c.txt && u > 0.7) { const e = q[Math.round(q.length * (c.txtEm ?? 0.55))] ?? q[q.length - 1]; contornado(c.txt, e[0] + (c.txtDx ?? 0), e[1] + (c.txtDy ?? 0), '800 34px Montserrat', '#ffffff', 'center', 9); }
  hud.restore();
}

// V34: faixa de navegação com largura real (km), bordas sólidas, enchimento translúcido e setas de sentido a deslizar.
function faixa(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.35);
  if (a <= 0) return;
  const u = outExpo(clamp((t - c.de) / (c.dur ?? 1.4)));
  const N = 90, pts = [];
  for (let k = 0; k <= N; k++) { const p = aoLongo(c.pts, (k / N) * u); const q = projetar(p[0], p[1], m, cam); if (q[2] > 0.05) pts.push(q); }
  if (pts.length < 3) return;
  const w = Math.max(6, (c.km ?? 3.7) * cam.r / 6371) / 2;
  const esq = [], dir = [];
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
    let dx = p1[0] - p0[0], dy = p1[1] - p0[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    esq.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); dir.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  hud.save(); hud.globalAlpha = a; hud.lineJoin = 'round';
  hud.fillStyle = c.enche ?? 'rgba(63,212,255,0.30)';
  hud.beginPath(); esq.forEach((v, i) => (i ? hud.lineTo(v[0], v[1]) : hud.moveTo(v[0], v[1]))); [...dir].reverse().forEach((v) => hud.lineTo(v[0], v[1])); hud.closePath(); hud.fill();
  for (const borda of [esq, dir]) {
    hud.strokeStyle = 'rgba(0,0,0,0.6)'; hud.lineWidth = 7; hud.beginPath(); borda.forEach((v, i) => (i ? hud.lineTo(v[0], v[1]) : hud.moveTo(v[0], v[1]))); hud.stroke();
    hud.strokeStyle = c.cor ?? '#3fd4ff'; hud.lineWidth = 3.5; hud.beginPath(); borda.forEach((v, i) => (i ? hud.lineTo(v[0], v[1]) : hud.moveTo(v[0], v[1]))); hud.stroke();
  }
  // setas de sentido: chevrons a cada ~110 px, a deslizar no sentido da faixa
  if (u > 0.95 && c.setas !== false) {
    const comp = [0]; for (let i = 1; i < pts.length; i++) comp.push(comp[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = comp[comp.length - 1], passo = c.passo ?? 110, desl = ((t - c.de) * (c.vel ?? 40)) % passo;
    const s = Math.min(w * 0.75, 16);
    for (let d0 = desl; d0 < tot; d0 += passo) {
      let i = comp.findIndex((v) => v >= d0); if (i < 1) continue;
      const p0 = pts[i - 1], p1 = pts[i]; const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      hud.save(); hud.translate(p0[0], p0[1]); hud.rotate(ang);
      hud.strokeStyle = '#ffffff'; hud.lineWidth = 3.5; hud.lineCap = 'round';
      hud.beginPath(); hud.moveTo(-s * 0.5, -s); hud.lineTo(s * 0.5, 0); hud.lineTo(-s * 0.5, s); hud.stroke();
      hud.restore();
    }
  }
  if (c.txt && u > 0.8) { const e = pts[Math.round(pts.length * (c.txtEm ?? 0.5))] ?? pts[0]; contornado(c.txt, e[0] + (c.txtDx ?? 0), e[1] + (c.txtDy ?? 0), '800 30px Montserrat', '#ffffff', 'center', 8); }
  hud.restore();
}


// V43: linhas cartográficas finas (fronteiras, linhas de bloqueio): traço nítido com contorno escuro, marcas de lado opcionais.
function carta(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.35);
  if (a <= 0) return;
  const u = outExpo(clamp((t - c.de) / (c.dur ?? 1.2)));
  const q = [];
  for (let k = 0; k <= 120; k++) q.push(projetar(...aoLongo(c.pts, (k / 120) * u), m, cam));
  const v = q.filter((x) => x[2] > 0.05);
  if (v.length < 2) return;
  const L = c.larg ?? 3;
  hud.save(); hud.globalAlpha = a; hud.lineJoin = 'round'; hud.lineCap = 'round';
  const tr = () => { hud.beginPath(); v.forEach((x, i) => (i ? hud.lineTo(x[0], x[1]) : hud.moveTo(x[0], x[1]))); };
  hud.strokeStyle = 'rgba(6,10,16,0.7)'; hud.lineWidth = L + 3; tr(); hud.stroke();
  hud.strokeStyle = c.cor ?? '#ffffff'; hud.lineWidth = L; tr(); hud.stroke();
  if (c.marcas) {                                             // marcas perpendiculares de um dos lados, a intervalos regulares
    hud.lineWidth = Math.max(1.5, L * 0.7); hud.strokeStyle = c.cor;
    const passo = c.passo ?? 22, comp = c.compMarca ?? 9, lado = c.lado ?? 1;
    let resto = 0;
    for (let i = 0; i < v.length - 1; i++) {
      const [x0, y0] = v[i], [x1, y1] = v[i + 1], seg = Math.hypot(x1 - x0, y1 - y0);
      if (!seg) continue;
      const nx = -(y1 - y0) / seg * lado, ny = (x1 - x0) / seg * lado;
      for (let d = passo - resto; d <= seg; d += passo) {
        const x = x0 + (x1 - x0) * d / seg, y = y0 + (y1 - y0) * d / seg;
        hud.beginPath(); hud.moveTo(x, y); hud.lineTo(x + nx * comp, y + ny * comp); hud.stroke();
      }
      resto = (resto + seg) % passo;
    }
  }
  if (c.txt && u > 0.85) {
    const e = v[Math.min(v.length - 1, Math.round(v.length * (c.txtEm ?? 0.5)))];
    contornado(c.txt, e[0] + (c.txtDx ?? 0), e[1] + (c.txtDy ?? 0), c.fonte ?? '700 24px Montserrat', c.corTxt ?? '#ffffff', 'center', 6);
  }
  hud.restore();
}

// V43: esquema de separação de tráfego como nas cartas náuticas (magenta): zona de separação, limites e setas de sentido.
function tssCarta(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.5);
  if (a <= 0) return;
  const P = (pts) => pts.map((p) => projetar(p[0], p[1], m, cam));
  const MAG = '#d6339f';
  hud.save(); hud.globalAlpha = a; hud.lineJoin = 'round';
  const z = P(c.zona);
  hud.beginPath(); z.forEach((x, i) => (i ? hud.lineTo(x[0], x[1]) : hud.moveTo(x[0], x[1]))); hud.closePath();
  hud.fillStyle = 'rgba(214,51,159,0.30)'; hud.fill(); hud.strokeStyle = MAG; hud.lineWidth = 1.6; hud.stroke();
  for (const l of c.limites) {
    const q = P(l);
    hud.beginPath(); q.forEach((x, i) => (i ? hud.lineTo(x[0], x[1]) : hud.moveTo(x[0], x[1])));
    hud.strokeStyle = 'rgba(6,10,16,0.6)'; hud.lineWidth = 4; hud.stroke();
    hud.strokeStyle = MAG; hud.lineWidth = 2; hud.stroke();
  }
  // setas de sentido (contorno magenta, interior claro), a deslizar devagar no sentido do tráfego
  for (const f of c.faixas) {
    const N = 80, q = [];
    for (let k = 0; k <= N; k++) q.push(projetar(...aoLongo(f.pts, k / N), m, cam));
    const ac = [0];
    for (let k = 1; k <= N; k++) ac.push(ac[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]));
    const esc = clamp(cam.r / 80000, 0.3, 1.2), tot = ac[N], passo = (c.passoSeta ?? 150) * esc, desl = ((t - c.de) * 18) % passo;
    for (let s = desl + 40 * esc; s < tot - 30 * esc; s += passo) {
      let i = 1; while (i < N && ac[i] < s) i++;
      const v = (s - ac[i - 1]) / ((ac[i] - ac[i - 1]) || 1);
      const x = lerp(q[i - 1][0], q[i][0], v), y = lerp(q[i - 1][1], q[i][1], v), ang = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]);
      hud.save(); hud.translate(x, y); hud.rotate(ang);
      const S = (c.tamSeta ?? 1) * esc;
      hud.beginPath();
      hud.moveTo(-26 * S, -4 * S); hud.lineTo(6 * S, -4 * S); hud.lineTo(6 * S, -11 * S); hud.lineTo(24 * S, 0); hud.lineTo(6 * S, 11 * S); hud.lineTo(6 * S, 4 * S); hud.lineTo(-26 * S, 4 * S); hud.closePath();
      hud.fillStyle = 'rgba(255,240,250,0.85)'; hud.fill(); hud.strokeStyle = MAG; hud.lineWidth = 2; hud.stroke();
      hud.restore();
    }
  }
  if (c.txt) contornado(c.txt, c.txtX ?? 540, c.txtY ?? 700, '700 22px Montserrat', '#ffd6f0', 'center', 6);
  hud.restore();
}
