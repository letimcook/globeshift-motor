// Camada do V19 (16:9): cadeado do poder sem veto, números grandes presos ao mapa e o contador de poderes.
function cadeado(f) {
  const brilho = 0.5 + 0.5 * Math.sin(f * 1.4);
  hud.save();
  hud.shadowColor = `rgba(255,203,69,${0.35 + 0.35 * brilho})`;
  hud.shadowBlur = 30;
  hud.strokeStyle = '#d9a52c'; hud.lineWidth = 15; hud.lineCap = 'round';
  hud.beginPath(); hud.moveTo(-34, -78); hud.lineTo(-34, -104); hud.arc(0, -104, 34, Math.PI, 0); hud.lineTo(34, -78); hud.stroke();
  const g = hud.createLinearGradient(0, -86, 0, 0);
  g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#c98f1f');
  pinta(caminho((q) => { q.roundRect(-58, -88, 116, 88, 12); }), g);
  hud.restore();
  pinta(caminho((q) => { q.arc(0, -52, 12, 0, 7); }), TINTA, null);
  pinta(caminho((q) => { q.rect(-5, -50, 10, 26); }), TINTA, null);
}
Object.assign(FIGURAS, { cadeado });
Object.assign(RITMO, { cadeado: 1 });

// Número grande preso a um ponto do mapa (o 43 do Mississippi).
function numero(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.2);
  if (a <= 0) return;
  const q = projetar(c.lat, c.lon, m, cam);
  if (q[2] < 0.1) return;
  const pop = 1 + 0.35 * Math.max(0, 1 - (t - c.de) / 0.35) - (c.pulsos ?? []).reduce((s, p) => s - 0.12 * Math.max(0, 1 - Math.abs(t - p) / 0.25), 0);
  hud.save();
  hud.globalAlpha = a;
  hud.translate(q[0] + (c.dx ?? 0), q[1] + (c.dy ?? 0));
  hud.scale(pop, pop);
  contornado(c.txt, 0, 0, `800 ${c.tam ?? 190}px Montserrat`, c.cor ?? '#ffcb45', 'center', 18);
  if (c.sub) contornado(c.sub, 0, 58, '800 40px Montserrat', '#ffffff', 'center', 9);
  hud.restore();
}

// Contador fixo "POWERS n/5" no canto superior direito.
function contador(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const n = (c.passos ?? []).filter((p) => t >= p).length;
  const ult = (c.passos ?? []).filter((p) => t >= p).at(-1);
  const pulso = ult ? Math.max(0, 1 - (t - ult) / 0.4) : 0;
  hud.save();
  hud.globalAlpha = a;
  const x = W - 56, y = 74;
  const tot = c.total ?? 5, larg = 360 + Math.max(0, tot - 5) * 56;
  hud.fillStyle = 'rgba(4,8,16,0.82)';
  hud.beginPath(); hud.roundRect(x - larg, y - 48, larg, 76, 10); hud.fill();
  texto(c.rotulo ?? 'POWERS', x - larg + 24, y + 4, '800 32px Montserrat', '#ffffff', 'left', 2);
  for (let k = 0; k < tot; k++) {
    const on = k < n, cx = x - 28 - (tot - 1 - k) * 28;
    hud.fillStyle = on ? '#ffcb45' : 'rgba(255,255,255,0.22)';
    hud.beginPath(); hud.arc(cx, y - 8, on && k === n - 1 ? 10 + pulso * 5 : 10, 0, 7); hud.fill();
    if (!on) { hud.strokeStyle = 'rgba(255,255,255,0.55)'; hud.lineWidth = 2; hud.stroke(); }
  }
  hud.restore();
}

// Fila de cinco ícones dos poderes, presa ao ecrã.
function fila(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const n = c.itens.length, esp = c.esp ?? 230, x0 = W / 2 - ((n - 1) * esp) / 2;
  hud.save();
  hud.globalAlpha = a;
  c.itens.forEach((it, i) => {
    const u = outExpo((t - c.de - i * 0.12) / 0.45);
    if (u <= 0) return;
    hud.save();
    hud.translate(x0 + i * esp, c.y + (1 - u) * 40);
    hud.globalAlpha *= u;
    hud.fillStyle = 'rgba(4,8,16,0.8)';
    hud.beginPath(); hud.roundRect(-118, -230, 236, 300, 16); hud.fill();
    const flut = Math.sin(t * 2.2 + i * 1.3) * 5, real = it.tipo.startsWith('ic_') || it.tipo.startsWith('foto_');
    hud.save(); hud.translate(0, (real ? 0 : -50) + flut); hud.scale(it.e ?? (real ? 1 : 1.9), it.e ?? (real ? 1 : 1.9)); FIGURAS[it.tipo](t * 4, false); hud.restore();
    texto(it.txt, 0, 44, '800 27px Montserrat', '#ffffff', 'center');
    if (c.risca === i && t >= c.riscaDe) {
      const r = clamp((t - c.riscaDe) / 0.25);
      hud.save(); hud.translate(0, -100); hud.scale(1.5, 1.5); hud.globalAlpha *= r; SIMBOLOS.cortado(r); hud.restore();
    }
    hud.restore();
  });
  hud.restore();
}

// Telemóvel com a capa do Short: quem chega do V17 reconhece-o logo.
function telefone(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const im = fotos[c.src], u = outExpo((t - c.de) / 0.55);
  const h = c.h, l = (im.width / im.height) * h, x = c.x - l / 2, y = c.y - h / 2 + (1 - u) * 120;
  hud.save();
  hud.globalAlpha = a;
  hud.translate(c.x, c.y);
  hud.rotate(lerp(0.12, c.rot ?? -0.05, u));
  hud.translate(-c.x, -c.y);
  hud.shadowColor = 'rgba(0,0,0,0.7)'; hud.shadowBlur = 40;
  hud.fillStyle = '#0b0f16';
  hud.beginPath(); hud.roundRect(x - 18, y - 18, l + 36, h + 36, 46); hud.fill();
  hud.shadowBlur = 0;
  hud.save(); hud.beginPath(); hud.roundRect(x, y, l, h, 30); hud.clip(); hud.drawImage(im, x, y, l, h); hud.restore();
  hud.strokeStyle = 'rgba(255,255,255,0.35)'; hud.lineWidth = 2;
  hud.beginPath(); hud.roundRect(x - 18, y - 18, l + 36, h + 36, 46); hud.stroke();
  if (c.etiqueta && t >= c.etiquetaDe) {
    const e = outExpo((t - c.etiquetaDe) / 0.4);
    hud.globalAlpha = a * e;
    hud.font = '800 34px Montserrat';
    const lt = hud.measureText(c.etiqueta).width + 48;
    hud.fillStyle = '#ffcb45';
    hud.beginPath(); hud.roundRect(c.x - lt / 2, y + h + 34, lt, 62, 10); hud.fill();
    texto(c.etiqueta, c.x, y + h + 77, '800 34px Montserrat', '#121820', 'center');
  }
  hud.restore();
}

// Imagens reais (fotografias recortadas e ícones 3D livres), carregadas no arranque e desenhadas como figuras do mapa.
const IMG = {};
async function carregarImagens(lista) {
  for (const [nome, url, largura] of lista) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`faltou ${url}`);
    IMG[nome] = await createImageBitmap(await r.blob());
    FIGURAS[nome] = (f) => {
      const im = IMG[nome], l = largura, h = (im.height / im.width) * l;
      hud.save();
      hud.shadowColor = 'rgba(0,0,0,0.55)'; hud.shadowBlur = 18; hud.shadowOffsetY = 6;
      hud.drawImage(im, -l / 2, -h, l, h);
      hud.restore();
    };
    RITMO[nome] = 1;
  }
}

// Edifícios no estilo 3D dos ícones Fluent: volumes suaves, luz de cima à esquerda, sem contornos. Desenho próprio.
function grad(x0, y0, x1, y1, pares) { const g = hud.createLinearGradient(x0, y0, x1, y1); pares.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function caixa3d(x, y, l, h, prof, frente, topo, lado) {
  // frente
  hud.fillStyle = frente; hud.beginPath(); hud.roundRect(x, y, l, h, 4); hud.fill();
  // topo (perspectiva ligeira para cima e para a direita)
  hud.fillStyle = topo; hud.beginPath(); hud.moveTo(x, y); hud.lineTo(x + prof, y - prof * 0.55); hud.lineTo(x + l + prof, y - prof * 0.55); hud.lineTo(x + l, y); hud.closePath(); hud.fill();
  // lado direito
  hud.fillStyle = lado; hud.beginPath(); hud.moveTo(x + l, y); hud.lineTo(x + l + prof, y - prof * 0.55); hud.lineTo(x + l + prof, y + h - prof * 0.55); hud.lineTo(x + l, y + h); hud.closePath(); hud.fill();
}
function janela3d(x, y, l, h) {
  hud.fillStyle = grad(x, y, x, y + h, [[0, '#6f95d6'], [1, '#2b4c8c']]);
  hud.beginPath(); hud.roundRect(x, y, l, h, 3); hud.fill();
  hud.fillStyle = 'rgba(255,255,255,0.45)'; hud.beginPath(); hud.roundRect(x + 2, y + 2, l * 0.4, h * 0.45, 2); hud.fill();
}
function coluna3d(x, y, l, h) {
  hud.fillStyle = grad(x, 0, x + l, 0, [[0, '#ffffff'], [0.55, '#e9eef6'], [1, '#aeb9cb']]);
  hud.beginPath(); hud.roundRect(x, y, l, h, l / 2.5); hud.fill();
}
function sombraBase(l) {
  const g = hud.createRadialGradient(0, 0, 4, 0, 0, l * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  hud.save(); hud.scale(1, 0.16); hud.fillStyle = g; hud.beginPath(); hud.arc(0, 0, l * 0.6, 0, 7); hud.fill(); hud.restore();
}
const PEDRA = () => grad(0, -150, 0, 0, [[0, '#ffffff'], [1, '#dde4ef']]), TOPO = '#f7f9fc', LADO = grad(0, -150, 0, 0, [[0, '#c9d3e3'], [1, '#a7b4c9']]);

function casabranca3d() {
  sombraBase(300);
  const L = 260, x0 = -L / 2, y0 = -92, h = 92;
  caixa3d(x0, y0, L, h, 16, PEDRA(), TOPO, LADO);
  // balaustrada
  hud.fillStyle = grad(0, y0 - 12, 0, y0, [[0, '#ffffff'], [1, '#e3e9f2']]); hud.beginPath(); hud.roundRect(x0 + 2, y0 - 12, L - 4, 12, 3); hud.fill();
  for (const fila of [y0 + 16, y0 + 54]) for (let k = 0; k < 10; k++) { const x = x0 + 14 + k * 24.5; if (Math.abs(x + 7) > 52) janela3d(x, fila, 14, 24); }
  // pórtico central com frontão
  hud.fillStyle = grad(0, y0, 0, 0, [[0, '#f4f7fb'], [1, '#cfd8e6']]); hud.beginPath(); hud.roundRect(-52, y0 + 4, 104, h - 4, 3); hud.fill();
  janela3d(-12, y0 + 46, 24, 40);
  for (const x of [-48, -26, 14, 36]) coluna3d(x, y0 - 2, 12, h + 2);
  hud.fillStyle = grad(0, y0 - 46, 0, y0, [[0, '#ffffff'], [1, '#dfe6f0']]);
  hud.beginPath(); hud.moveTo(-60, y0 - 2); hud.quadraticCurveTo(0, y0 - 52, 60, y0 - 2); hud.closePath(); hud.fill();
  hud.fillStyle = 'rgba(160,175,198,0.6)'; hud.beginPath(); hud.moveTo(-44, y0 - 6); hud.quadraticCurveTo(0, y0 - 38, 44, y0 - 6); hud.closePath(); hud.fill();
  // bandeira
  hud.fillStyle = '#8a96a8'; hud.beginPath(); hud.roundRect(-1.5, y0 - 66, 3, 42, 1.5); hud.fill();
  const ond = (k) => Math.sin(k * 0.6) * 1.5;
  for (let k = 0; k < 7; k++) { hud.fillStyle = k % 2 ? '#ffffff' : '#e0353a'; hud.fillRect(1.5, y0 - 66 + k * 3, 30, 3 + ond(k)); }
  hud.fillStyle = '#2f5aa8'; hud.fillRect(1.5, y0 - 66, 13, 11);
}

function capitolio3d() {
  sombraBase(330);
  // alas baixas
  for (const lado of [-1, 1]) {
    hud.save(); hud.scale(lado, 1);
    caixa3d(46, -58, 110, 58, 10, PEDRA(), TOPO, lado > 0 ? LADO : PEDRA());
    for (let x = 54; x < 150; x += 14) coluna3d(x, -50, 8, 44);
    hud.restore();
  }
  // corpo central
  caixa3d(-56, -82, 112, 82, 12, PEDRA(), TOPO, LADO);
  for (let x = -48; x < 48; x += 15) coluna3d(x, -72, 9, 64);
  hud.fillStyle = grad(0, -104, 0, -80, [[0, '#ffffff'], [1, '#dfe6f0']]);
  hud.beginPath(); hud.moveTo(-60, -82); hud.quadraticCurveTo(0, -110, 60, -82); hud.closePath(); hud.fill();
  // tambor com colunas
  hud.fillStyle = grad(-40, 0, 40, 0, [[0, '#ffffff'], [0.6, '#e8edf5'], [1, '#b3bfd1']]);
  hud.beginPath(); hud.roundRect(-40, -136, 80, 40, 6); hud.fill();
  for (let x = -34; x < 34; x += 10) { hud.fillStyle = 'rgba(120,138,165,0.55)'; hud.fillRect(x + 6, -130, 3, 30); }
  // cúpula
  const g = hud.createRadialGradient(-14, -168, 4, 0, -140, 48);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.65, '#e4eaf3'); g.addColorStop(1, '#a9b6ca');
  hud.fillStyle = g; hud.beginPath(); hud.ellipse(0, -136, 38, 40, 0, Math.PI, 0); hud.closePath(); hud.fill();
  hud.strokeStyle = 'rgba(140,156,182,0.5)'; hud.lineWidth = 1.6;
  for (const k of [-22, -8, 8, 22]) { hud.beginPath(); hud.ellipse(0, -136, Math.abs(k), 40, 0, Math.PI, 0); hud.stroke(); }
  // lanterna e estátua
  hud.fillStyle = grad(-7, 0, 7, 0, [[0, '#ffffff'], [1, '#b8c3d4']]); hud.beginPath(); hud.roundRect(-7, -194, 14, 20, 4); hud.fill();
  hud.fillStyle = '#7d6a4a'; hud.beginPath(); hud.roundRect(-2.5, -208, 5, 15, 2); hud.fill();
  hud.beginPath(); hud.arc(0, -210, 3.5, 0, 7); hud.fill();
}
Object.assign(FIGURAS, { casabranca3d, capitolio3d });
Object.assign(RITMO, { casabranca3d: 1, capitolio3d: 1 });
