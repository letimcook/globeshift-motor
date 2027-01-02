// DY01 — camada do formato «GlobeShift Daily: The Last 24 Hours» (regras §14).
// Mapa: país com a bandeira em relevo, adversário a vermelho, pins com chip de duas linhas, bandeirinhas, arcos de voo.
// Ecrã: abertura, legenda de topo com palavras a vermelho, cartão-fonte com realce sincronizado, janela animada, retrato, fecho.
const BAND = {};
async function carregarBandeiras(lista) {
  for (const c of lista) { const r = await fetch(`/dados/bandeiras/${c}.png`); if (!r.ok) throw new Error(`faltou bandeira ${c}`); BAND[c] = await createImageBitmap(await r.blob()); }
}
const VERM = '#ff2d3a', ESCURO = 'rgba(8,11,16,0.94)';
const outBack = (v) => { const u = clamp(v), s = 1.70158; return 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2; };

// ---------- mapa ----------
function caminhoPais(a3, m, cam, dy = 0) {
  const pols = ESTADOS[a3];
  if (!pols) return null;
  const p = new Path2D();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, vis = 0, maior = -1;
  // 10 Dez: a bandeira enquadra-se no polígono PRINCIPAL (o de mais pontos), não nos territórios ultramarinos
  // (as Caraíbas neerlandesas esticavam a bandeira dos Países Baixos e só o branco caía sobre a Europa)
  for (const pol of pols) {
    let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9, np = 0;
    for (const anel of pol) {
      let abriu = false;
      for (const [lo, la] of anel) {
        const q = projetar(la, lo, m, cam);
        if (q[2] < 0.02) continue;
        vis++; np++;
        const y = q[1] + dy;
        if (abriu) p.lineTo(q[0], y); else { p.moveTo(q[0], y); abriu = true; }
        if (q[0] < a0) a0 = q[0]; if (q[0] > a1) a1 = q[0]; if (y < b0) b0 = y; if (y > b1) b1 = y;
      }
      p.closePath();
    }
    if (np > maior) { maior = np; x0 = a0; y0 = b0; x1 = a1; y1 = b1; }
  }
  return vis ? { p, x0, y0, x1, y1 } : null;
}

// 9 Dez 2026 (pedido do utilizador): a bandeira aparece só quando o país entra na narração (~3 s) e desce;
// depois o país fica marcado por um CONTORNO fino na cor do papel, com o satélite à vista (nada de bandeiras o tempo todo).
function paisContorno(c, t, m, cam, al) {
  const g = caminhoPais(c.pais, m, cam, 0); if (!g) return;
  hud.save(); hud.globalAlpha = al; hud.lineJoin = 'round';
  hud.strokeStyle = 'rgba(0,0,0,0.55)'; hud.lineWidth = 6; hud.stroke(g.p);          // halo escuro: a linha lê-se em qualquer fundo
  hud.strokeStyle = c.linha ?? 'rgba(242,178,51,0.95)'; hud.lineWidth = 3; hud.stroke(g.p);
  hud.restore();
}

function paisBandeira(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.35);
  if (a <= 0) return;
  if (c.modo === 'bandeira' && c.fimBandeira != null) {
    // bandeira que encheria quase o ecrã (câmara perto do país): fica só o contorno, sem bandeira gigante
    const b0 = caminhoPais(c.pais, m, cam, 0);
    const W = hud.canvas.width, H = hud.canvas.height;
    if (b0 && (Math.min(b0.x1, W) - Math.max(b0.x0, 0)) * (Math.min(b0.y1, H) - Math.max(b0.y0, 0)) > 0.55 * W * H) {
      if (!c.semContorno) paisContorno(c, t, m, cam, a); return;
    }
  }
  if (c.modo === 'bandeira' && c.fimBandeira != null && t > c.fimBandeira - 0.6) {
    const u = smooth((t - (c.fimBandeira - 0.6)) / 0.6);            // a bandeira desvanece e o contorno entra
    if (u > 0 && !c.semContorno) paisContorno(c, t, m, cam, a * u);
    if (u >= 1) return;
    c = Object.assign({}, c, { _sai: 1 - u });
  }
  if (c.modo === 'cor') {                                     // adversário / zona: vermelho translúcido com contorno
    const g = caminhoPais(c.pais, m, cam); if (!g) return;
    hud.save(); hud.globalAlpha = a;
    hud.fillStyle = c.cor ?? 'rgba(200,24,36,0.42)'; hud.fill(g.p, 'evenodd');
    hud.strokeStyle = c.borda ?? 'rgba(255,70,80,0.95)'; hud.lineWidth = 2.4; hud.stroke(g.p);
    hud.restore();
    return;
  }
  const lift = 14 * outExpo((t - c.de) / 0.55) * (c.relevo ?? 1) * (c._sai ?? 1);   // ao sair, a bandeira desce ao chão
  const base = caminhoPais(c.pais, m, cam, 0);
  if (!base) return;
  hud.save(); hud.globalAlpha = a * (c._sai ?? 1); hud.lineJoin = 'round';
  // sombra no chão e parede lateral (camadas escuras entre a base e o topo)
  hud.shadowColor = 'rgba(0,0,0,0.6)'; hud.shadowBlur = 22; hud.shadowOffsetY = 6;
  hud.fillStyle = 'rgba(20,10,10,0.9)'; hud.fill(base.p, 'evenodd');
  hud.shadowColor = 'transparent';
  for (let k = 1; k <= 4; k++) { const g = caminhoPais(c.pais, m, cam, -lift * k / 5); if (g) { hud.fillStyle = `rgba(${30 + k * 10},${24 + k * 6},${24 + k * 6},0.95)`; hud.fill(g.p, 'evenodd'); } }
  const topo = caminhoPais(c.pais, m, cam, -lift);
  hud.save(); hud.clip(topo.p, 'evenodd');
  const im = BAND[c.iso2];
  const bw = topo.x1 - topo.x0, bh = topo.y1 - topo.y0;
  if (im) {
    const e = Math.max(bw / im.width, bh / im.height);
    // 10 Dez: territórios fora do polígono principal (Alasca, ilhas) recebem a bandeira em mosaico, não ficam castanhos
    const pat = hud.createPattern(im, 'repeat');
    if (pat) { pat.setTransform(new DOMMatrix([e, 0, 0, e, topo.x0, topo.y0])); hud.fillStyle = pat; hud.fillRect(0, 0, hud.canvas.width, hud.canvas.height); }
    hud.drawImage(im, topo.x0 - (c.canto ? 0 : (im.width * e - bw) / 2), topo.y0 - (c.canto ? 0 : (im.height * e - bh) / 2), im.width * e, im.height * e);   // bandeiras com quadrante (EUA, Grécia…) presas ao canto
  } else { hud.fillStyle = '#3d8fe6'; hud.fillRect(topo.x0, topo.y0, bw, bh); }
  const g = hud.createLinearGradient(0, topo.y0, 0, topo.y1);           // luz de cima, sombra em baixo
  g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
  hud.fillStyle = g; hud.fillRect(topo.x0, topo.y0, bw, bh);
  hud.restore();
  hud.strokeStyle = 'rgba(255,255,255,0.95)'; hud.lineWidth = c.fixa ? 4.2 : 2.6; hud.stroke(topo.p);
  const flash = clamp(1 - (t - c.de) / 0.4);
  if (flash > 0) { hud.fillStyle = `rgba(255,255,255,${0.45 * flash})`; hud.fill(topo.p, 'evenodd'); }
  hud.restore();
}

function chipDuplo(x, y, l1, l2, al = 'left') {
  hud.font = '800 26px Montserrat'; const w1 = hud.measureText(l1).width;
  hud.font = '600 19px Mono'; const w2 = l2 ? hud.measureText(l2).width : 0;
  const w = Math.max(w1, w2) + 34, h = l2 ? 76 : 48, x0 = al === 'left' ? x : al === 'right' ? x - w : x - w / 2;
  hud.fillStyle = ESCURO; hud.beginPath(); hud.roundRect(x0, y - h / 2, w, h, 6); hud.fill();
  hud.fillStyle = VERM; hud.fillRect(x0, y - h / 2, 5, h);
  texto(l1, x0 + 19, y + (l2 ? -6 : 9), '800 26px Montserrat', '#ffffff');
  if (l2) texto(l2, x0 + 19, y + 26, '600 19px Mono', 'rgba(220,228,238,0.78)', 'left', 1);
  return { x0, w, h };
}

function pino(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const q = projetar(c.lat, c.lon, m, cam);
  if (q[2] < 0.05) return;
  const u = outExpo((t - c.de) / 0.45), cai = (1 - u) * -50;
  hud.save(); hud.globalAlpha = a;
  // onda no chão quando assenta
  const k = t - c.de - 0.25;
  if (k > 0 && k < 0.8) { hud.strokeStyle = `rgba(255,60,70,${0.8 * (1 - k / 0.8)})`; hud.lineWidth = 3; hud.beginPath(); hud.ellipse(q[0], q[1], 46 * k / 0.8 + 6, 18 * k / 0.8 + 3, 0, 0, 7); hud.stroke(); }
  hud.fillStyle = 'rgba(0,0,0,0.35)'; hud.beginPath(); hud.ellipse(q[0], q[1], 12, 5, 0, 0, 7); hud.fill();
  hud.translate(q[0], q[1] + cai);
  hud.shadowColor = 'rgba(0,0,0,0.6)'; hud.shadowBlur = 10; hud.shadowOffsetY = 3;
  hud.fillStyle = VERM; hud.beginPath(); hud.moveTo(0, 0); hud.bezierCurveTo(-6, -14, -20, -24, -20, -40); hud.arc(0, -40, 20, Math.PI, 0); hud.bezierCurveTo(20, -24, 6, -14, 0, 0); hud.fill();
  hud.shadowColor = 'transparent';
  hud.strokeStyle = '#ffffff'; hud.lineWidth = 2.5; hud.stroke();
  hud.fillStyle = '#ffffff'; hud.beginPath(); hud.arc(0, -40, 7.5, 0, 7); hud.fill();
  hud.restore();
  if (c.t1) {
    const v = outExpo((t - c.de - 0.2) / 0.4);
    if (v <= 0) return;
    hud.save(); hud.globalAlpha = a * v;
    const lado = c.lado ?? (q[0] > W * 0.6 ? 'e' : 'd');
    const cx = lado === 'd' ? q[0] + 34 : q[0] - 34, cy = q[1] - 40 + (c.dy ?? 0);
    chipDuplo(lado === 'd' ? cx + (1 - v) * 20 : cx - (1 - v) * 20, cy, c.t1, c.t2, lado === 'd' ? 'left' : 'right');
    hud.restore();
  }
}

function bandeirinha(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const q = c.lat != null ? projetar(c.lat, c.lon, m, cam) : [c.x, c.y, 1];
  if (q[2] < 0.05) return;
  const im = BAND[c.iso2], u = outBack((t - c.de) / 0.4);
  const h = c.h ?? 54, w = im ? (im.width / im.height) * h : h * 1.5;
  hud.save(); hud.globalAlpha = a; hud.translate(q[0], q[1]); hud.scale(u, u);
  hud.shadowColor = 'rgba(0,0,0,0.6)'; hud.shadowBlur = 14; hud.shadowOffsetY = 4;
  hud.fillStyle = '#ffffff'; hud.fillRect(-w / 2 - 3, -h - 3, w + 6, h + 6);
  hud.shadowColor = 'transparent';
  if (im) hud.drawImage(im, -w / 2, -h, w, h);
  if (c.nome) {
    hud.font = '800 21px Montserrat'; const l = hud.measureText(c.nome).width + 22;
    hud.fillStyle = ESCURO; hud.beginPath(); hud.roundRect(-l / 2, 10, l, 34, 5); hud.fill();
    texto(c.nome, 0, 34, '800 21px Montserrat', '#ffffff', 'center', 1.5);
  }
  hud.restore();
}

// Arco de voo entre histórias: círculo máximo levantado, traço vermelho com brilho e cabeça luminosa.
function arcoD(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const u = smoother((t - c.de) / c.dur);
  const r = Math.PI / 180, para = (la, lo) => [Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)];
  const A = para(...c.a), B = para(...c.b), om = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1)) || 1e-6;
  const N = 90, pts = [];
  for (let k = 0; k <= N * u; k++) {
    const s = k / N, sa = Math.sin((1 - s) * om) / Math.sin(om), sb = Math.sin(s * om) / Math.sin(om);
    const lev = 1 + 0.10 * Math.sin(Math.PI * s) * Math.min(1, om * 3);   // levanta o arco acima da superfície
    const v = [(sa * A[0] + sb * B[0]) * lev, (sa * A[1] + sb * B[1]) * lev, (sa * A[2] + sb * B[2]) * lev];
    const q = [(cam.cx ?? W / 2) + cam.r * (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]), cam.cy - cam.r * (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]), m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
    if (q[2] > -0.05) pts.push(q);
  }
  if (pts.length < 2) return;
  hud.save(); hud.globalAlpha = a; hud.lineCap = 'round'; hud.lineJoin = 'round';
  const tr = () => { hud.beginPath(); pts.forEach((x, i) => (i ? hud.lineTo(x[0], x[1]) : hud.moveTo(x[0], x[1]))); };
  hud.strokeStyle = 'rgba(255,45,58,0.25)'; hud.lineWidth = 12; tr(); hud.stroke();
  hud.strokeStyle = VERM; hud.lineWidth = 3.5; tr(); hud.stroke();
  const f = pts[pts.length - 1];
  if (u < 0.999) { const g = hud.createRadialGradient(f[0], f[1], 0, f[0], f[1], 26); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,90,90,0.8)'); g.addColorStop(1, 'rgba(255,45,58,0)'); hud.fillStyle = g; hud.beginPath(); hud.arc(f[0], f[1], 26, 0, 7); hud.fill(); }
  hud.restore();
}

// Pontos vermelhos a pulsar onde estão as notícias do dia (abertura).
function pontosDia(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  c.pts.forEach(([la, lo], i) => {
    const q = projetar(la, lo, m, cam); if (q[2] < 0.1) return;
    const k = ((t - c.de - i * 0.12) % 1.4) / 1.4, nasce = clamp((t - c.de - i * 0.12) / 0.3);
    if (nasce <= 0) return;
    hud.save(); hud.globalAlpha = a * nasce;
    hud.strokeStyle = `rgba(255,45,58,${0.9 * (1 - k)})`; hud.lineWidth = 2.5; hud.beginPath(); hud.arc(q[0], q[1], 8 + 26 * k, 0, 7); hud.stroke();
    hud.shadowColor = VERM; hud.shadowBlur = 16; hud.fillStyle = VERM; hud.beginPath(); hud.arc(q[0], q[1], 8, 0, 7); hud.fill();
    hud.restore();
  });
}

function dailyMapa(t, m, cam) {
  for (const c of CFG.paisesD ?? []) paisBandeira(c, t, m, cam);
  for (const c of CFG.arcosD ?? []) arcoD(c, t, m, cam);
  for (const c of CFG.pontosD ?? []) pontosDia(c, t, m, cam);
}
function dailyMapaCima(t, m, cam) {
  for (const c of CFG.pinos ?? []) pino(c, t, m, cam);
  for (const c of CFG.bandeirinhas ?? []) bandeirinha(c, t, m, cam);
}

// ---------- ecrã ----------
function quebra(txt, fonte, larg) {
  hud.font = fonte;
  const ws = txt.split(' '), linhas = [];
  let cur = '';
  for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (hud.measureText(n).width > larg && cur) { linhas.push(cur); cur = w; } else cur = n; }
  if (cur) linhas.push(cur);
  return linhas;
}

const ETQ = { CONFIRMED: '#1f9d6b', CLAIMED: '#e8892a', DISPUTED: '#d8343a', UNVERIFIED: '#6b7686', OFFICIAL: '#2f6fd6', ILLUSTRATIVE: '#6b7686', UNDER: '#e8892a' };
function cartao(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const u = outExpo((t - c.de) / 0.5), X = 90, L = 900, y = (c.y ?? 1000) + (1 - u) * 50;
  const FT = '600 41px Serif', linhas = quebra(`“${c.titulo}”`, FT, L - 64);
  const hc = 62, hb = 34 + linhas.length * 52 + 58;
  hud.save(); hud.globalAlpha = a;
  hud.shadowColor = 'rgba(0,0,0,0.55)'; hud.shadowBlur = 30; hud.shadowOffsetY = 10;
  hud.fillStyle = '#0b0e13'; hud.beginPath(); hud.roundRect(X, y, L, hc + hb, 14); hud.fill();
  hud.shadowColor = 'transparent';
  // cabeçalho: monograma + fonte + data
  hud.fillStyle = '#ffffff'; hud.beginPath(); hud.arc(X + 38, y + hc / 2, 17, 0, 7); hud.fill();
  texto(c.fonte[0], X + 38, y + hc / 2 + 8, '800 22px Montserrat', '#0b0e13', 'center');
  texto(c.fonte, X + 66, y + hc / 2 + 9, '800 25px Montserrat', '#ffffff', 'left', 1.2);
  texto(c.data, X + L - 26, y + hc / 2 + 8, '500 20px Mono', 'rgba(220,228,238,0.75)', 'right', 1.5);
  // corpo branco
  hud.fillStyle = '#ffffff'; hud.beginPath(); hud.roundRect(X + 4, y + hc, L - 8, hb - 4, [0, 0, 11, 11]); hud.fill();
  // realce rosa que acompanha a voz, palavra a palavra
  const total = linhas.join(' ').length, feito = total * clamp((t - c.hl[0]) / Math.max(0.3, c.hl[1] - c.hl[0]));
  let conta = 0;
  hud.font = FT;
  linhas.forEach((ln, i) => {
    const yl = y + hc + 30 + i * 52 + 40;
    const n = clamp(feito - conta, 0, ln.length);
    if (n > 0) { const wl = hud.measureText(ln.slice(0, Math.ceil(n))).width; hud.fillStyle = 'rgba(255,92,120,0.38)'; hud.fillRect(X + 30, yl - 38, wl + 4, 48); }
    conta += ln.length + 1;
    texto(ln, X + 32, yl, FT, '#14171c');
  });
  const yf = y + hc + hb - 24;
  texto('HEADLINE AS PUBLISHED', X + 32, yf, '500 17px Mono', 'rgba(40,46,56,0.62)', 'left', 1.5);
  if (c.etiqueta) {
    const v = outBack((t - (c.tEtq ?? c.de + 0.6)) / 0.35);
    if (v > 0) {
      hud.save(); hud.translate(X + L - 30, yf - 6); hud.scale(v, v);
      hud.font = '800 19px Montserrat'; const lt = hud.measureText(c.etiqueta).width + 30;
      hud.fillStyle = ETQ[c.etiqueta.split(' ')[0]] ?? '#6b7686'; hud.beginPath(); hud.roundRect(-lt, -18, lt, 36, 18); hud.fill();
      texto(c.etiqueta, -lt / 2, 7, '800 19px Montserrat', '#ffffff', 'center', 1.2);
      hud.restore();
    }
  }
  hud.restore();
  c._fim = y + hc + hb;
}

// Janela animada (substitui o vídeo real): número, barras, cena com peças ou foto.
function janelaD(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const u = outExpo((t - c.de) / 0.5), X = 130, L = 820, H = c.h ?? 300, y = (c.y ?? 1330) + (1 - u) * 40;
  hud.save(); hud.globalAlpha = a;
  hud.shadowColor = 'rgba(0,0,0,0.5)'; hud.shadowBlur = 24; hud.shadowOffsetY = 8;
  hud.fillStyle = '#0b0e13'; hud.beginPath(); hud.roundRect(X, y, L, H + 52, 14); hud.fill();
  hud.shadowColor = 'transparent';
  hud.fillStyle = VERM; hud.beginPath(); hud.arc(X + 26, y + 26, 7, 0, 7); hud.fill();
  texto(c.rotulo, X + 44, y + 35, '800 22px Montserrat', '#ffffff', 'left', 1.4);
  texto(c.canto ?? 'ILLUSTRATIVE', X + L - 22, y + 34, '500 17px Mono', 'rgba(220,228,238,0.6)', 'right', 1.5);
  const ix = X + 6, iy = y + 52, iw = L - 12, ih = H - 6;
  hud.save(); hud.beginPath(); hud.roundRect(ix, iy, iw, ih, 10); hud.clip();
  const k = t - c.de;
  if (c.tipo === 'numero') {
    const g = hud.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#17202c'); g.addColorStop(1, '#0d1219'); hud.fillStyle = g; hud.fillRect(ix, iy, iw, ih);
    const itens = c.itens;
    itens.forEach((it, i) => {
      const cx = ix + iw * (i + 0.5) / itens.length, v = smoother((k - 0.3 - i * 0.35) / 1.2);
      const val = it.valor * v, s = it.prefixo ?? '';
      const txt = it.fixo ? String(it.valor) : s + (Number.isInteger(it.valor) ? Math.round(val).toLocaleString('en-US') : val.toFixed(1)) + (it.sufixo ?? '');
      texto(txt, cx, iy + ih * 0.55, `800 ${it.tam ?? 112}px Montserrat`, it.cor ?? '#ffffff', 'center');
      quebra(it.rot, '700 24px Montserrat', iw / itens.length - 40).forEach((ln, j) => texto(ln, cx, iy + ih * 0.55 + 46 + j * 30, '700 24px Montserrat', 'rgba(225,232,242,0.85)', 'center', 1));
    });
  } else if (c.tipo === 'barras') {
    hud.fillStyle = '#121923'; hud.fillRect(ix, iy, iw, ih);
    const mx = Math.max(...c.itens.map((i) => i.valor)), bh = Math.min(54, (ih - 40) / c.itens.length - 26);
    c.itens.forEach((it, i) => {
      const yy = iy + 34 + i * (bh + 40), v = smoother((k - 0.3 - i * 0.3) / 1.0);
      texto(it.rot, ix + 30, yy + 4, '700 22px Montserrat', 'rgba(225,232,242,0.85)', 'left', 1);
      hud.fillStyle = 'rgba(255,255,255,0.1)'; hud.fillRect(ix + 30, yy + 14, iw - 200, bh);
      hud.fillStyle = it.cor ?? VERM; hud.fillRect(ix + 30, yy + 14, (iw - 200) * (it.valor / mx) * v, bh);
      texto((it.prefixo ?? '') + (it.valor * v).toFixed(it.dec ?? 0) + (it.sufixo ?? ''), ix + iw - 30, yy + 14 + bh * 0.75, '800 36px Montserrat', '#ffffff', 'right');
    });
  } else if (c.tipo === 'cena') {
    const fundos = { mar: ['#0d3550', '#071b2b'], ceu: ['#2a4766', '#101d2c'], terra: ['#4a4434', '#1e1b14'], noite: ['#141c2a', '#06090f'] };
    const [c0, c1] = fundos[c.fundo ?? 'mar'];
    const g = hud.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, c0); g.addColorStop(1, c1); hud.fillStyle = g; hud.fillRect(ix, iy, iw, ih);
    if ((c.fundo ?? 'mar') === 'mar') {                                   // ondulação fina a deslizar
      hud.strokeStyle = 'rgba(255,255,255,0.05)'; hud.lineWidth = 2;
      for (let r = 0; r < 9; r++) { const yy = iy + 20 + r * 34; hud.beginPath(); for (let x = 0; x <= iw; x += 20) { const yv = yy + Math.sin((x + k * 40 + r * 50) / 46) * 4; x ? hud.lineTo(ix + x, yv) : hud.moveTo(ix, yv); } hud.stroke(); }
    }
    for (const p of c.pecas) {
      const v = clamp((k - (p.t0 ?? 0)) / (p.dur ?? 4)), uu = p.linear ? v : smooth(v);
      if (k < (p.t0 ?? 0)) continue;
      const x = ix + iw * lerp(p.de[0], p.ate[0], uu), yy = iy + ih * lerp(p.de[1], p.ate[1], uu);
      const ang = Math.atan2((p.ate[1] - p.de[1]) * ih, (p.ate[0] - p.de[0]) * iw);
      if (p.esteira) for (let e = 1; e <= 26; e++) {                      // esteira atrás do barco
        const ve = clamp(uu - e * 0.012); const ex = ix + iw * lerp(p.de[0], p.ate[0], ve), ey = iy + ih * lerp(p.de[1], p.ate[1], ve);
        hud.fillStyle = `rgba(255,255,255,${0.22 * (1 - e / 26)})`; hud.beginPath(); hud.arc(ex, ey, 3 + e * 0.9, 0, 7); hud.fill();
      }
      if (p.rasto) for (let e = 1; e <= 30; e++) {                        // rasto de fumo atrás do míssil/avião
        const ve = clamp(uu - e * 0.01); const ex = ix + iw * lerp(p.de[0], p.ate[0], ve), ey = iy + ih * lerp(p.de[1], p.ate[1], ve);
        hud.fillStyle = `rgba(235,232,226,${0.35 * (1 - e / 30)})`; hud.beginPath(); hud.arc(ex, ey, 4 + e * 0.6, 0, 7); hud.fill();
      }
      if (p.explode != null && v >= 1) {
        const kk = k - (p.t0 ?? 0) - (p.dur ?? 4);
        if (kk < 1.2 && PIMG.explosao) { hud.save(); hud.globalAlpha *= clamp((1.2 - kk) / 0.5); hud.translate(x, yy); sprite('explosao', 160 * (0.4 + 0.6 * outExpo(kk / 0.3)), false); hud.restore(); }
        if (kk > 0.3 && PIMG.fumo) { hud.save(); hud.globalAlpha *= clamp((kk - 0.3) / 0.5) * 0.85; hud.translate(x, yy - 30 - kk * 12); sprite('fumo', 120 + kk * 30, false); hud.restore(); }
        if (p.explode === 'some') continue;
      }
      if (!PIMG[p.img]) continue;
      hud.save(); hud.translate(x, yy); if (p.rodar !== false) hud.rotate(ang + (p.angExtra ?? 0)); hud.globalAlpha *= clamp((k - (p.t0 ?? 0)) / 0.25);
      sprite(p.img, p.l ?? 150); hud.restore();
    }
    if (c.legenda) texto(c.legenda, ix + 20, iy + ih - 18, '600 19px Mono', 'rgba(230,236,244,0.75)', 'left', 1.2);
  } else if (c.tipo === 'imagem') {
    // 25 Dez (opção A): foto/satélite real com licença livre. Enche a janela (cover), aproximação lenta, crédito em baixo.
    hud.fillStyle = '#0b1018'; hud.fillRect(ix, iy, iw, ih);
    const im = fotos[c.src];
    if (im) {
      const z = 1.04 + 0.08 * smooth(clamp(k / Math.max(1, c.ate - c.de)));
      const esc = Math.max(iw / im.width, ih / im.height) * z, w = im.width * esc, h = im.height * esc;
      hud.drawImage(im, ix + (iw - w) * (c.fx ?? 0.5), iy + (ih - h) * (c.fy ?? 0.5), w, h);
    }
    const g = hud.createLinearGradient(0, iy + ih - 70, 0, iy + ih); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)');
    hud.fillStyle = g; hud.fillRect(ix, iy + ih - 70, iw, 70);
    texto(c.cred, ix + 18, iy + ih - 16, '500 16px Mono', 'rgba(235,240,248,0.85)', 'left', 0.5);
  } else if (c.tipo === 'foto') {
    const g = hud.createRadialGradient(ix + iw / 2, iy + ih * 0.4, 20, ix + iw / 2, iy + ih * 0.4, iw * 0.7); g.addColorStop(0, '#2c3a4c'); g.addColorStop(1, '#0b1018'); hud.fillStyle = g; hud.fillRect(ix, iy, iw, ih);
    const im = fotos[c.src];
    if (im) { const z = 1 + 0.06 * clamp(k / Math.max(1, c.ate - c.de)); const h = ih * 1.15 * z, w = (im.width / im.height) * h; hud.drawImage(im, ix + iw * (c.fx ?? 0.5) - w / 2, iy + ih * 0.1, w, h); }
  }
  hud.restore();
  hud.restore();
}

function retrato(c, t) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const u = outBack((t - c.de) / 0.45), r = c.r ?? 84, im = fotos[c.src];
  hud.save(); hud.globalAlpha = a; hud.translate(c.x, c.y); hud.scale(u, u);
  hud.shadowColor = 'rgba(0,0,0,0.6)'; hud.shadowBlur = 24; hud.shadowOffsetY = 6;
  hud.fillStyle = '#ffffff'; hud.beginPath(); hud.arc(0, 0, r + 6, 0, 7); hud.fill();
  hud.shadowColor = 'transparent';
  hud.save(); hud.beginPath(); hud.arc(0, 0, r, 0, 7); hud.clip();
  const g = hud.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#3a4b61'); g.addColorStop(1, '#141c27'); hud.fillStyle = g; hud.fillRect(-r, -r, 2 * r, 2 * r);
  if (im) { const h = r * (c.esc ?? 2.6), w = (im.width / im.height) * h; hud.drawImage(im, -w / 2 + (c.dx ?? 0) * r, -r * (c.topo ?? 0.92), w, h); }
  hud.restore();
  hud.font = '800 24px Montserrat'; const w1 = hud.measureText(c.nome).width; hud.font = '600 17px Mono'; const w2 = hud.measureText(c.cargo).width;
  const l = Math.max(w1, w2) + 30;
  hud.fillStyle = ESCURO; hud.beginPath(); hud.roundRect(-l / 2, r + 14, l, 66, 6); hud.fill();
  texto(c.nome, 0, r + 44, '800 24px Montserrat', '#ffffff', 'center');
  texto(c.cargo, 0, r + 69, '600 17px Mono', 'rgba(220,228,238,0.78)', 'center', 1);
  hud.restore();
}

function abertura(c, t) {
  const a = janela(t, c.de ?? -1, c.ate, 0.35);
  if (a <= 0) return;
  const s = lerp(1.03, 1, smoother((t - Math.max(0, c.de ?? 0)) / 1.2)), y = c.y ?? 560;
  hud.save(); hud.globalAlpha = a; hud.translate(W / 2, y); hud.scale(s, s);
  hud.shadowColor = 'rgba(0,0,0,0.85)'; hud.shadowBlur = 30;
  texto('THE LAST', 0, -118, '800 58px Montserrat', '#ffffff', 'center', 6);
  hud.font = '900 172px Montserrat'; const w24 = hud.measureText('24 ').width, wH = hud.measureText('HOURS').width, x0 = -(w24 + wH) / 2;
  texto('24', x0, 40, '900 172px Montserrat', VERM, 'left');
  texto('HOURS', x0 + w24, 40, '900 172px Montserrat', '#ffffff', 'left');
  hud.shadowBlur = 0;
  hud.fillStyle = VERM; hud.fillRect(-300, 72, 600, 7);
  hud.shadowBlur = 30; texto('IN GEOPOLITICS', 0, 150, '800 64px Montserrat', '#ffffff', 'center', 4); hud.shadowBlur = 0;
  hud.font = '800 34px Montserrat'; const ld = hud.measureText(c.data).width + 48;
  hud.fillStyle = '#ffffff'; hud.beginPath(); hud.roundRect(-ld / 2, 196, ld, 58, 29); hud.fill();
  texto(c.data, 0, 237, '800 34px Montserrat', '#0b0e13', 'center', 2);
  hud.restore();
}

function selo(c, t) {                                       // selo pequeno permanente no topo: LAST 24 HOURS · DEC 7
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  hud.save(); hud.globalAlpha = a * 0.95;
  hud.font = '700 21px Mono'; const l = hud.measureText(c.txt).width + 74;
  hud.fillStyle = 'rgba(8,11,16,0.8)'; hud.beginPath(); hud.roundRect(W / 2 - l / 2, 128, l, 40, 20); hud.fill();
  const pisca = 0.55 + 0.45 * Math.sin(t * 5);
  hud.fillStyle = `rgba(255,45,58,${pisca})`; hud.beginPath(); hud.arc(W / 2 - l / 2 + 22, 148, 7, 0, 7); hud.fill();
  texto(c.txt, W / 2 + 12, 156, '700 21px Mono', '#ffffff', 'center', 2);
  hud.restore();
}

function fecho(c, t) {
  const a = janela(t, c.de, c.ate, 0.4);
  if (a <= 0) return;
  const u = outExpo((t - c.de) / 0.7);
  hud.save(); hud.globalAlpha = a; hud.shadowColor = 'rgba(0,0,0,0.85)'; hud.shadowBlur = 26;
  texto('GLOBESHIFT', W / 2, 700 + (1 - u) * 30, '900 104px Montserrat', '#ffffff', 'center', 3);
  hud.shadowBlur = 0; hud.fillStyle = VERM; hud.fillRect(W / 2 - 220 * u, 728, 440 * u, 6);
  texto(c.sub ?? 'DAILY · THE LAST 24 HOURS', W / 2, 790, '700 30px Mono', 'rgba(235,240,248,0.9)', 'center', 4);
  hud.restore();
}

// Legenda de topo: 2–4 palavras de cada vez, palavras-chave a vermelho.
function legTopo(c, t) {
  if (t < c.de || t >= c.ate) return;
  const a = clamp((t - c.de) / 0.1) * clamp((c.ate - t) / 0.1);
  const F = `800 ${c.tam ?? 52}px Montserrat`;
  hud.save(); hud.globalAlpha = a; hud.font = F;
  const esp = hud.measureText(' ').width, ws = c.pal.map((p) => hud.measureText(p.w).width);
  let x = W / 2 - (ws.reduce((s, v) => s + v, 0) + esp * (ws.length - 1)) / 2;
  c.pal.forEach((p, i) => {
    const vis = t >= p.t - 0.02;
    hud.globalAlpha = a * (vis ? 1 : 0.0);
    contornado(p.w, x, c.y ?? 262, F, p.red ? VERM : '#ffffff', 'left', 10);
    x += ws[i] + esp;
  });
  hud.restore();
}

// 10 Dez, ref. Mapvix/Maptheon: pergunta fixa em baixo, palavra-acento a ciano, o vídeo todo
function ctaFixo(c, t) {
  if (t < c.de || t > c.ate) return;
  const a = clamp((t - c.de) / 0.3) * clamp((c.ate - t) / 0.3);
  const F = '900 40px Montserrat', ps = c.txt.split(' ');
  hud.save(); hud.globalAlpha = a; hud.font = F;
  const esp = hud.measureText(' ').width, ws = ps.map((w) => hud.measureText(w).width);
  let x = W / 2 - (ws.reduce((s, v) => s + v, 0) + esp * (ws.length - 1)) / 2;
  const ac = new Set((c.acento || '').split(' ').filter(Boolean));
  ps.forEach((w, i) => { contornado(w, x, c.y, F, ac.has(w) ? '#3fe0e6' : '#ffffff', 'left', 8); x += ws[i] + esp; });
  hud.restore();
}

function dailyHud(t) {
  if (CFG.ctaFixo) ctaFixo(CFG.ctaFixo, t);
  for (const c of CFG.retratos ?? []) retrato(c, t);
  for (const c of CFG.janelasD ?? []) janelaD(c, t);
  for (const c of CFG.cartoes ?? []) cartao(c, t);
  if (CFG.aberturaD) abertura(CFG.aberturaD, t);
  for (const c of CFG.selos ?? []) selo(c, t);
  if (CFG.fechoD) fecho(CFG.fechoD, t);
  for (const c of CFG.legTopo ?? []) legTopo(c, t);
}
