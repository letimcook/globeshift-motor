// Miniaturas da política dos EUA: partidos, edifícios e os instrumentos de poder. Nenhuma pessoa real é retratada.
const AZUL = '#1f5fbf', VERMELHO = '#c7282d';

function burro(f, anda) {
  const a = anda ? 0.6 : 0.05, sobe = anda ? Math.abs(Math.sin(f)) * 3 : 0;
  hud.translate(0, -sobe);
  const pelo = hud.createLinearGradient(0, -70, 0, -18);
  pelo.addColorStop(0, '#3f7fd8'); pelo.addColorStop(1, AZUL);
  pata(-26, -30, Math.sin(f + 2.6) * a, 30, 5, '#174a98');
  pata(22, -30, Math.sin(f + 0.6) * a, 30, 5, '#174a98');
  pinta(caminho((q) => { q.moveTo(-40, -50); q.bezierCurveTo(-50, -44, -54, -30, -50, -20); q.bezierCurveTo(-47, -30, -42, -38, -36, -44); q.closePath(); }), '#174a98');
  pata(-20, -30, Math.sin(f) * a, 31, 6, '#2a6ccc');
  pata(28, -30, Math.sin(f + 3.4) * a, 31, 5.5, '#2a6ccc');
  pinta(caminho((q) => { q.moveTo(-40, -44); q.bezierCurveTo(-32, -62, 12, -62, 32, -56); q.bezierCurveTo(46, -50, 44, -30, 32, -26); q.bezierCurveTo(10, -22, -16, -24, -34, -26); q.bezierCurveTo(-44, -28, -46, -38, -40, -44); q.closePath(); }), pelo);
  hud.save();
  hud.translate(36, -60);
  hud.rotate(-0.25);
  pinta(caminho((q) => { q.moveTo(-14, 10); q.lineTo(-6, -22); q.lineTo(16, -18); q.lineTo(14, 14); q.closePath(); }), '#2a6ccc');
  pinta(caminho((q) => { q.moveTo(-10, -18); q.bezierCurveTo(-18, -38, -14, -52, -8, -56); q.bezierCurveTo(-2, -44, 0, -28, 0, -18); q.closePath(); }), '#174a98');
  pinta(caminho((q) => { q.moveTo(2, -20); q.bezierCurveTo(0, -40, 6, -52, 12, -56); q.bezierCurveTo(18, -44, 16, -28, 12, -18); q.closePath(); }), '#2a6ccc');
  hud.restore();
  hud.save();
  hud.translate(44, -66);
  pinta(caminho((q) => { q.moveTo(-14, -8); q.bezierCurveTo(-6, -16, 14, -10, 26, 4); q.bezierCurveTo(32, 12, 26, 20, 16, 20); q.bezierCurveTo(4, 20, -14, 14, -16, 4); q.closePath(); }), '#3f7fd8');
  hud.fillStyle = '#eef3fb';
  hud.beginPath(); hud.ellipse(20, 12, 10, 8, 0.2, 0, 7); hud.fill();
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(4, -1, 3, 0, 7); hud.fill();
  hud.beginPath(); hud.arc(24, 10, 1.8, 0, 7); hud.fill();
  hud.restore();
}

function elefante(f, anda) {
  const a = anda ? 0.45 : 0.04;
  const pele = hud.createLinearGradient(0, -90, 0, -14);
  pele.addColorStop(0, '#e2494e'); pele.addColorStop(1, VERMELHO);
  pata(-30, -30, Math.sin(f + 2.6) * a, 30, 10, '#9c1d21');
  pata(26, -30, Math.sin(f + 0.6) * a, 30, 10, '#9c1d21');
  hud.save();
  hud.translate(-50, -56);
  hud.rotate(Math.sin(f * 0.8) * 0.2);
  pinta(caminho((q) => { q.moveTo(0, 0); q.bezierCurveTo(-10, 10, -12, 26, -10, 34); q.lineTo(-4, 34); q.bezierCurveTo(-6, 22, -2, 10, 4, 4); q.closePath(); }), '#9c1d21');
  hud.restore();
  pata(-22, -30, Math.sin(f) * a, 31, 11, '#b92328');
  pata(34, -30, Math.sin(f + 3.4) * a, 31, 10, '#b92328');
  pinta(caminho((q) => { q.moveTo(-54, -50); q.bezierCurveTo(-52, -86, 24, -92, 46, -68); q.bezierCurveTo(56, -52, 50, -28, 40, -24); q.bezierCurveTo(10, -18, -30, -18, -46, -24); q.bezierCurveTo(-54, -30, -56, -40, -54, -50); q.closePath(); }), pele);
  hud.save();
  hud.translate(50, -60);
  pinta(caminho((q) => { q.moveTo(10, 8); q.bezierCurveTo(24, 22, 28, 36, 22, 50 + Math.sin(f) * 3); q.bezierCurveTo(20, 56, 32, 56, 36, 50); q.bezierCurveTo(44, 36, 38, 12, 26, -4); q.closePath(); }), '#c7282d');
  pinta(caminho((q) => { q.arc(10, -6, 24, 0, 7); }), '#de3f44');
  pinta(caminho((q) => { q.moveTo(-6, -24); q.bezierCurveTo(-32, -30, -36, 6, -12, 20); q.bezierCurveTo(-6, 8, -4, -8, -6, -24); q.closePath(); }), '#b92328');
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(18, -10, 3.2, 0, 7); hud.fill();
  hud.restore();
}

function capitolio() {
  const pedra = hud.createLinearGradient(0, -170, 0, 0);
  pedra.addColorStop(0, '#ffffff'); pedra.addColorStop(1, '#cfd4dc');
  for (const lado of [-1, 1]) {
    hud.save();
    hud.scale(lado, 1);
    pinta(caminho((q) => { q.rect(26, -56, 96, 56); }), pedra);
    hud.fillStyle = '#7b8798';
    for (let x = 36; x < 116; x += 14) hud.fillRect(x, -48, 7, 34);
    hud.restore();
  }
  pinta(caminho((q) => { q.rect(-34, -74, 68, 74); }), pedra);
  hud.fillStyle = '#7b8798';
  for (let x = -28; x < 28; x += 11) hud.fillRect(x, -62, 5, 48);
  pinta(caminho((q) => { q.moveTo(-40, -74); q.lineTo(0, -92); q.lineTo(40, -74); q.closePath(); }), pedra);
  pinta(caminho((q) => { q.rect(-24, -112, 48, 22); }), pedra);
  hud.fillStyle = '#7b8798';
  for (let x = -20; x < 20; x += 8) hud.fillRect(x, -108, 4, 15);
  pinta(caminho((q) => { q.moveTo(-26, -112); q.bezierCurveTo(-26, -150, 26, -150, 26, -112); q.closePath(); }), pedra);
  pinta(caminho((q) => { q.rect(-5, -160, 10, 16); }), pedra);
  pinta(caminho((q) => { q.arc(0, -166, 6, 0, 7); }), '#d9c27a');
}

function casabranca() {
  const pedra = hud.createLinearGradient(0, -90, 0, 0);
  pedra.addColorStop(0, '#ffffff'); pedra.addColorStop(1, '#d9dde3');
  pinta(caminho((q) => { q.rect(-110, -66, 220, 66); }), pedra);
  hud.fillStyle = '#54606f';
  for (const y of [-54, -28]) for (let x = -100; x < 100; x += 24) if (Math.abs(x + 4) > 42) hud.fillRect(x, y, 10, 16);
  pinta(caminho((q) => { q.moveTo(-42, -66); q.bezierCurveTo(-42, -104, 42, -104, 42, -66); q.closePath(); }), pedra);
  pinta(caminho((q) => { q.rect(-42, -66, 84, 66); }), '#eef0f3');
  hud.fillStyle = '#9aa3af';
  for (let x = -36; x <= 32; x += 13) hud.fillRect(x, -64, 5, 62);
  pinta(caminho((q) => { q.rect(-114, -70, 228, 6); }), '#ffffff');
  hud.strokeStyle = '#4a4f57'; hud.lineWidth = 3;
  hud.beginPath(); hud.moveTo(0, -94); hud.lineTo(0, -128); hud.stroke();
  const ondula = Math.sin(performance.now ? 0 : 0);
  void ondula;
  hud.fillStyle = VERMELHO; hud.fillRect(0, -128, 26, 7);
  hud.fillStyle = '#ffffff'; hud.fillRect(0, -121, 26, 5);
  hud.fillStyle = AZUL; hud.fillRect(0, -128, 11, 8);
}

function lei() {
  hud.rotate(-0.08);
  pinta(caminho((q) => { q.rect(-34, -88, 68, 88); }), '#fbf7ea');
  hud.fillStyle = TINTA;
  texto('BILL', 0, -62, '800 22px Montserrat', '#2a1a0e', 'center');
  hud.fillStyle = '#7b6f5c';
  for (let y = -50; y < -10; y += 10) hud.fillRect(-24, y, 48, 3);
}

function intimacao() {
  hud.rotate(0.05);
  pinta(caminho((q) => { q.rect(-46, -62, 92, 62); }), '#f4ecd6');
  hud.strokeStyle = TINTA; hud.lineWidth = 2.4;
  hud.beginPath(); hud.moveTo(-46, -62); hud.lineTo(0, -26); hud.lineTo(46, -62); hud.stroke();
  hud.fillStyle = '#b3201f';
  hud.beginPath(); hud.arc(0, -26, 11, 0, 7); hud.fill();
  hud.strokeStyle = TINTA; hud.stroke();
}

function malhete(f) {
  const bate = Math.max(0, Math.sin(f * 1.6)) * 0.5;
  pinta(caminho((q) => { q.roundRect(-46, -12, 92, 12, 3); }), '#6e4522');
  hud.save();
  hud.translate(30, -34);
  hud.rotate(-0.55 + bate);
  pinta(caminho((q) => { q.rect(-62, -4, 62, 8); }), '#8d5a2c');
  pinta(caminho((q) => { q.roundRect(-82, -18, 32, 36, 5); }), '#6e4522');
  hud.restore();
}

function dinheiro() {
  const g = hud.createLinearGradient(0, -80, 0, 0);
  g.addColorStop(0, '#d5b98a'); g.addColorStop(1, '#a3845a');
  pinta(caminho((q) => { q.moveTo(-12, -66); q.bezierCurveTo(-44, -50, -48, -8, -30, 0); q.lineTo(30, 0); q.bezierCurveTo(48, -8, 44, -50, 12, -66); q.lineTo(20, -82); q.lineTo(-20, -82); q.closePath(); }), g);
  texto('$', 0, -16, '800 44px Montserrat', '#1f6b35', 'center');
}

function caixa() {
  pinta(caminho((q) => { q.rect(-44, -66, 88, 66); }), '#b98a4f');
  hud.strokeStyle = TINTA; hud.lineWidth = 3;
  hud.beginPath(); hud.moveTo(-44, -44); hud.lineTo(44, -44); hud.moveTo(-44, -22); hud.lineTo(44, -22); hud.stroke();
  pinta(caminho((q) => { q.roundRect(-30, -50, 60, 24, 3); }), '#fff');
  texto('TARIFF', 0, -32, '800 14px Montserrat', '#c7282d', 'center');
}

function passaporte() {
  hud.rotate(-0.06);
  pinta(caminho((q) => { q.roundRect(-32, -86, 64, 86, 5); }), '#1c3560');
  hud.strokeStyle = '#e8c96a'; hud.lineWidth = 2.6;
  hud.beginPath(); hud.arc(0, -52, 16, 0, 7); hud.stroke();
  hud.beginPath(); hud.ellipse(0, -52, 7, 16, 0, 0, 7); hud.moveTo(-16, -52); hud.lineTo(16, -52); hud.stroke();
  texto('VISA', 0, -16, '800 15px Montserrat', '#e8c96a', 'center');
}

function globinho() {
  const g = hud.createRadialGradient(-10, -56, 6, 0, -44, 44);
  g.addColorStop(0, '#7fc4ff'); g.addColorStop(1, '#1a55a8');
  pinta(caminho((q) => { q.arc(0, -44, 40, 0, 7); }), g);
  hud.fillStyle = '#58a14f';
  hud.beginPath(); hud.ellipse(-12, -54, 14, 10, 0.3, 0, 7); hud.fill();
  hud.beginPath(); hud.ellipse(14, -30, 12, 15, -0.3, 0, 7); hud.fill();
  hud.beginPath(); hud.ellipse(18, -62, 8, 6, 0, 0, 7); hud.fill();
  hud.strokeStyle = TINTA; hud.lineWidth = 2.4;
  hud.beginPath(); hud.arc(0, -44, 40, 0, 7); hud.stroke();
}

function barreira() {
  // Portão fechado com faixas.
  for (const x of [-92, 92]) pinta(caminho((q) => { q.rect(x - 7, -78, 14, 78); }), '#3a3f47');
  for (const y of [-68, -40]) {
    pinta(caminho((q) => { q.rect(-98, y, 196, 18); }), '#f6c21c');
    hud.save();
    hud.beginPath(); hud.rect(-98, y, 196, 18); hud.clip();
    hud.fillStyle = '#17181a';
    for (let x = -110; x < 110; x += 26) { hud.beginPath(); hud.moveTo(x, y + 18); hud.lineTo(x + 10, y); hud.lineTo(x + 20, y); hud.lineTo(x + 10, y + 18); hud.fill(); }
    hud.restore();
  }
  pinta(caminho((q) => { q.roundRect(-62, -96, 124, 34, 5); }), '#c7282d');
  texto('CLOSED', 0, -71, '800 24px Montserrat', '#ffffff', 'center');
}

Object.assign(FIGURAS, { burro, elefante, capitolio, casabranca, lei, intimacao, malhete, dinheiro, caixa, passaporte, globinho, barreira });
Object.assign(RITMO, { burro: 9, elefante: 6, capitolio: 1, casabranca: 1, lei: 1, intimacao: 1, malhete: 4, dinheiro: 1, caixa: 1, passaporte: 1, globinho: 1, barreira: 1 });

// Carimbo VETO: bate com força e fica ligeiramente inclinado.
function carimbo(u) {
  const bate = clamp(u / 0.12), e = lerp(2.4, 1, smoother(bate));
  hud.scale(e, e);
  hud.rotate(-0.16);
  hud.globalAlpha *= bate;
  hud.strokeStyle = '#d9161f';
  hud.lineWidth = 8;
  hud.beginPath(); hud.roundRect(-96, -40, 192, 80, 8); hud.stroke();
  texto('VETO', 0, 25, '800 66px Montserrat', '#d9161f', 'center');
}
function cortado() {
  hud.shadowColor = 'rgba(0,0,0,0.5)';
  hud.shadowBlur = 8;
  hud.lineWidth = 12;
  hud.lineCap = 'round';
  hud.strokeStyle = '#d9161f';
  hud.beginPath(); hud.moveTo(-42, -42); hud.lineTo(42, 42); hud.moveTo(42, -42); hud.lineTo(-42, 42); hud.stroke();
}
Object.assign(SIMBOLOS, { carimbo, cortado });

// Os estados que viram de cor, sobre o globo.
let ESTADOS = null;
function estados(t, m, cam) {
  if (!CFG.viragens || !ESTADOS) return;
  for (const v of CFG.viragens) {
    const a = clamp((t - v.de) / 0.35) * (v.ate ? clamp((v.ate - t) / 0.3) : 1);
    if (a <= 0) continue;
    const pols = ESTADOS[v.nome];
    hud.beginPath();
    for (const pol of pols) for (const anel of pol) {
      let abriu = false;
      for (const [lo, la] of anel) {
        const q = projetar(la, lo, m, cam);
        if (abriu) hud.lineTo(q[0], q[1]); else { hud.moveTo(q[0], q[1]); abriu = true; }
      }
      hud.closePath();
    }
    hud.fillStyle = v.cor ? v.cor.replace('A', String(0.74 * a)) : `rgba(36,104,214,${0.74 * a})`;
    hud.fill('evenodd');
    hud.strokeStyle = `rgba(255,255,255,${0.95 * a})`;
    hud.lineWidth = 2.2;
    hud.stroke();
    const flash = clamp(1 - (t - v.de) / 0.45);
    if (flash > 0) { hud.fillStyle = `rgba(255,255,255,${0.5 * flash})`; hud.fill('evenodd'); }
  }
}

// Barra dos dois terços.
function dois_tercos(c, t) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const x = M + 26, y = c.y, l = W - 2 * M - 52, u = smoother((t - c.de - 0.2) / 1.0), meta = c.meta / c.total;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.8)';
  hud.beginPath(); hud.roundRect(M, y - 92, W - 2 * M, 190, 14); hud.fill();
  texto(c.titulo, W / 2, y - 48, '700 34px Montserrat', '#ffffff', 'center');
  hud.fillStyle = 'rgba(255,255,255,0.2)';
  hud.fillRect(x, y - 22, l, 26);
  hud.fillStyle = '#2f79e6';
  hud.fillRect(x, y - 22, l * (c.valor / c.total) * u, 26);
  const mx = x + l * meta;
  hud.fillStyle = '#ffcb45';
  hud.fillRect(mx - 3, y - 34, 6, 50);
  texto(`${Math.round(c.valor * u)} seats`, x, y + 56, '800 38px Montserrat', '#7fb4ff', 'left');
  texto(`${c.meta} needed`, Math.min(mx + 110, x + l), y + 56, '800 38px Montserrat', '#ffcb45', 'right');
  hud.restore();
}

// Fotografia real recortada, com o rosto intacto, placa de nome e fala citada.
function pessoa(p, t) {
  if (t < p.de || t > p.ate) return;
  const im = fotos[p.src];
  const u = clamp((t - p.de) / 0.3), sobe = 1 + 1.6 * (u - 1) ** 3 + 0.6 * (u - 1) ** 2;
  const sai = clamp((p.ate - t) / 0.18);
  const h = p.h, l = (im.width / im.height) * h, x = p.x - l / 2, y = p.base - h + (1 - sobe) * 90;
  hud.save();
  hud.globalAlpha = u * sai;
  hud.save();
  hud.beginPath();
  hud.rect(Math.max(0, x - 40), 0, l + 80, p.base);
  hud.clip();
  hud.shadowColor = 'rgba(0,0,0,0.65)';
  hud.shadowBlur = 26;
  hud.drawImage(im, x, y, l, h);
  hud.restore();
  // Placa de nome assente na base da fotografia.
  hud.font = '800 35px Montserrat';
  const a1 = hud.measureText(p.nome).width;
  hud.font = '600 22px Montserrat';
  const a2 = hud.measureText(p.cargo).width;
  const lp = Math.max(a1, a2) + 40, xp = clamp(p.x - lp / 2, 24, W - 24 - lp), yp = p.base - 72;
  hud.fillStyle = 'rgba(4,8,16,0.88)';
  hud.beginPath(); hud.roundRect(xp, yp, lp, 80, 8); hud.fill();
  hud.fillStyle = '#ffcb45';
  hud.fillRect(xp, yp, 5, 80);
  texto(p.nome, xp + 20, yp + 36, '800 35px Montserrat', '#ffffff');
  texto(p.cargo, xp + 20, yp + 66, '600 22px Montserrat', 'rgba(255,255,255,0.8)');
  if (p.fala && t >= p.falaDe && t <= p.falaAte) {
    const fu = clamp((t - p.falaDe) / 0.2) * clamp((p.falaAte - t) / 0.2);
    hud.globalAlpha = fu * sai;
    hud.font = '800 38px Montserrat';
    const tl = hud.measureText(p.fala).width, lf = Math.min(W - 110, tl + 44);
    const xf = p.falaX ?? W - 40 - lf, yf = p.falaY ?? 980;
    hud.fillStyle = 'rgba(255,255,255,0.96)';
    hud.beginPath(); hud.roundRect(xf, yf, lf, 110, 14); hud.fill();
    hud.beginPath(); hud.moveTo(xf + 60, yf + 110); hud.lineTo(xf + 26, yf + 146); hud.lineTo(xf + 100, yf + 110); hud.closePath(); hud.fill();
    texto(p.fala, xf + lf / 2, yf + 52, '800 38px Montserrat', '#121820', 'center');
    texto(p.falaFonte, xf + lf / 2, yf + 90, '600 22px Montserrat', '#5a6470', 'center');
  }
  hud.restore();
}
