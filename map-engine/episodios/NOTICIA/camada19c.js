// Camada do V19, parte 3: pessoas 2D (mesma linguagem do burro e do elefante), apelos a subscrever e ecrã final.
// Desenho próprio, sem logótipos do YouTube.

// --- pessoas 2D --------------------------------------------------------------------------------------
const PELES = ['#f2cfae', '#d9a47a', '#a86f48', '#6f4529', '#efc39a'];
const CABELOS = ['#2a1d14', '#5b3a24', '#1a1512', '#c9c2b8', '#8a5a2b'];
function pessoa2d(f, anda, cor, v = 0) {
  const pele = PELES[v % PELES.length], cabelo = CABELOS[(v * 3) % CABELOS.length], fato = cor ?? '#2c3e66';
  const a = anda ? 0.5 : 0.04;
  pata(-8, -26, Math.sin(f) * a, 24, 6, '#2a2f3a', '#111');
  pata(8, -26, Math.sin(f + 3.1) * a, 24, 6, '#2a2f3a', '#111');
  const g = hud.createLinearGradient(-22, 0, 22, 0);
  g.addColorStop(0, fato); g.addColorStop(1, '#141d33');
  pinta(caminho((q) => { q.moveTo(-20, -64); q.bezierCurveTo(-26, -42, -25, -20, -22, -24); q.lineTo(22, -24); q.bezierCurveTo(25, -20, 26, -42, 20, -64); q.quadraticCurveTo(0, -70, -20, -64); q.closePath(); }), g);
  pinta(caminho((q) => { q.moveTo(-6, -64); q.lineTo(6, -64); q.lineTo(0, -48); q.closePath(); }), '#f5f1e8', null);
  pinta(caminho((q) => { q.moveTo(-2.5, -60); q.lineTo(2.5, -60); q.lineTo(3.5, -40); q.lineTo(0, -36); q.lineTo(-3.5, -40); q.closePath(); }), v % 2 ? '#c7282d' : '#1f5fbf', null);
  pinta(caminho((q) => { q.arc(0, -82, 18, 0, 7); }), pele);
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(-6, -82, 2, 0, 7); hud.arc(6, -82, 2, 0, 7); hud.fill();
  hud.strokeStyle = TINTA; hud.lineWidth = 2; hud.beginPath(); hud.arc(0, -78, 6, 0.25 * Math.PI, 0.75 * Math.PI); hud.stroke();
  if (v % 3 === 1) pinta(caminho((q) => { q.moveTo(-19, -86); q.quadraticCurveTo(-22, -104, 0, -103); q.quadraticCurveTo(22, -104, 19, -86); q.quadraticCurveTo(10, -96, -19, -86); q.closePath(); }), cabelo);
  else pinta(caminho((q) => { q.moveTo(-20, -82); q.quadraticCurveTo(-24, -106, 0, -104); q.quadraticCurveTo(24, -106, 20, -82); q.quadraticCurveTo(22, -70, 18, -66); q.lineTo(16, -86); q.quadraticCurveTo(0, -94, -16, -86); q.lineTo(-18, -66); q.quadraticCurveTo(-22, -70, -20, -82); q.closePath(); }), cabelo);
}
for (let v = 0; v < 5; v++) FIGURAS[`pessoa${v}`] = (f, anda, cor) => pessoa2d(f, anda, cor, v);
FIGURAS.senador = (f, anda) => pessoa2d(f, anda, '#2c3e66', 0);
FIGURAS.dupla = (f) => { hud.save(); hud.translate(-34, 0); pessoa2d(f, false, '#2c3e66', 2); hud.restore(); hud.save(); hud.translate(34, 0); hud.scale(-1, 1); pessoa2d(f, false, '#5a2a2a', 4); hud.restore(); };
Object.assign(RITMO, { senador: 6, dupla: 1, pessoa0: 6, pessoa1: 6, pessoa2: 6, pessoa3: 6, pessoa4: 6 });

// --- peças do apelo: cursor, botão, sino, polegar, balão -------------------------------------------------
function cursor2d(x, y, clique) {
  hud.save();
  hud.translate(x, y);
  hud.scale(1 - 0.15 * clique, 1 - 0.15 * clique);
  pinta(caminho((q) => { q.moveTo(0, 0); q.lineTo(0, 46); q.lineTo(12, 35); q.lineTo(21, 54); q.lineTo(29, 50); q.lineTo(20, 32); q.lineTo(36, 32); q.closePath(); }), '#ffffff', TINTA, 3);
  hud.restore();
}
function botao2d(x, y, inscrito, ripple) {
  const txt = inscrito ? 'SUBSCRIBED' : 'SUBSCRIBE';
  hud.save();
  hud.font = '800 40px Montserrat';
  const l = hud.measureText(txt).width + (inscrito ? 100 : 64), h = 78;
  hud.shadowColor = 'rgba(0,0,0,0.45)'; hud.shadowBlur = 18; hud.shadowOffsetY = 6;
  pinta(caminho((q) => { q.roundRect(x - l / 2, y - h / 2, l, h, h / 2); }), inscrito ? '#3a3f47' : '#e3262f', TINTA, 3);
  hud.shadowBlur = 0; hud.shadowOffsetY = 0;
  texto(txt, x + (inscrito ? 18 : 0), y + 14, '800 40px Montserrat', '#ffffff', 'center');
  if (inscrito) { hud.strokeStyle = '#ffffff'; hud.lineWidth = 6; hud.lineCap = 'round'; hud.beginPath(); hud.moveTo(x - l / 2 + 30, y + 2); hud.lineTo(x - l / 2 + 42, y + 14); hud.lineTo(x - l / 2 + 62, y - 12); hud.stroke(); }
  if (ripple > 0 && ripple < 1) { hud.strokeStyle = `rgba(255,255,255,${1 - ripple})`; hud.lineWidth = 5; hud.beginPath(); hud.roundRect(x - l / 2 - 24 * ripple, y - h / 2 - 24 * ripple, l + 48 * ripple, h + 48 * ripple, h / 2 + 24 * ripple); hud.stroke(); }
  hud.restore();
  return l;
}
function sino2d(x, y, toque) {
  hud.save();
  hud.translate(x, y);
  hud.rotate(Math.sin(toque * 26) * 0.35 * Math.max(0, 1 - toque));
  pinta(caminho((q) => { q.moveTo(-26, 16); q.quadraticCurveTo(-24, -30, 0, -32); q.quadraticCurveTo(24, -30, 26, 16); q.lineTo(32, 24); q.lineTo(-32, 24); q.closePath(); }), '#ffcb45', TINTA, 3);
  pinta(caminho((q) => { q.arc(0, 30, 8, 0, 7); }), '#ffcb45', TINTA, 3);
  pinta(caminho((q) => { q.arc(0, -36, 5, 0, 7); }), '#ffcb45', TINTA, 2.5);
  hud.restore();
  if (toque > 0 && toque < 1.2) {
    hud.strokeStyle = `rgba(255,203,69,${Math.max(0, 1 - toque)})`; hud.lineWidth = 4; hud.lineCap = 'round';
    for (const s of [-1, 1]) { hud.beginPath(); hud.arc(x, y - 4, 44 + toque * 14, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5); hud.stroke(); }
  }
}
function polegar2d(x, y, e) {
  hud.save();
  hud.translate(x, y);
  hud.scale(e, e);
  pinta(caminho((q) => { q.roundRect(-40, -8, 20, 52, 5); }), '#3d7fe6', TINTA, 3);
  pinta(caminho((q) => { q.moveTo(-16, -6); q.lineTo(-2, -40); q.quadraticCurveTo(4, -56, 14, -48); q.quadraticCurveTo(18, -40, 12, -18); q.lineTo(34, -18); q.quadraticCurveTo(46, -16, 42, -2); q.lineTo(36, 34); q.quadraticCurveTo(32, 44, 20, 44); q.lineTo(-16, 44); q.closePath(); }), '#ffffff', TINTA, 3);
  hud.restore();
}
function balao2d(x, y, txt, u) {
  hud.save();
  hud.globalAlpha *= clamp(u * 3);
  hud.font = '800 34px Montserrat';
  const l = Math.min(1100, hud.measureText(txt).width + 70), h = 96, yy = y + (1 - outExpo(u)) * 30;
  hud.shadowColor = 'rgba(0,0,0,0.45)'; hud.shadowBlur = 16;
  pinta(caminho((q) => { q.roundRect(x - l / 2, yy - h / 2, l, h, 22); q.moveTo(x - l / 2 + 70, yy + h / 2 - 2); q.lineTo(x - l / 2 + 46, yy + h / 2 + 34); q.lineTo(x - l / 2 + 110, yy + h / 2 - 2); }), '#ffffff', TINTA, 3);
  hud.shadowBlur = 0;
  // texto escrito ao ritmo, como um comentário a ser digitado
  const n = Math.round(txt.length * clamp(u * 1.6));
  texto(txt.slice(0, n), x, yy + 12, '800 34px Montserrat', '#121820', 'center');
  hud.restore();
}

// Apelo completo: polegar (like), botão + cursor (subscrever), sino, balão (comentário). Cada peça na sua palavra.
function apelo(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  hud.save();
  hud.globalAlpha = a;
  hud.translate(c.x, c.y); hud.scale(c.e ?? 1, c.e ?? 1);
  const x = 0, y = 0;
  if (c.tLike != null && t >= c.tLike) {
    const u = clamp((t - c.tLike) / 0.35), mola = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
    polegar2d(x - 360, y + 4, 1.15 * mola);
    const s = t - c.tLike;
    if (s < 1.2) { hud.save(); hud.globalAlpha = a * (1 - s / 1.2); contornado('+1', x - 330, y - 70 - s * 60, '800 44px Montserrat', '#7fb4ff', 'center', 8); hud.restore(); }
  }
  if (t >= c.tSub - 0.6) {
    const u = outExpo((t - c.tSub + 0.6) / 0.4);
    hud.save(); hud.globalAlpha *= u;
    const clicou = t >= c.tClique, rip = clicou ? (t - c.tClique) / 0.5 : 0;
    botao2d(x, y, clicou, rip);
    sino2d(x + 250, y + 2, clicou ? (t - c.tClique - 0.15) / 1.0 : 0);
    // cursor entra pela direita e carrega no botão
    const v = smoother((t - (c.tClique - 0.9)) / 0.8), cx = lerp(x + 520, x + 40, v), cy = lerp(y + 220, y + 10, v);
    const press = clicou ? Math.max(0, 1 - (t - c.tClique) / 0.2) : 0;
    if (t < c.tClique + 1.4) cursor2d(cx, cy, press);
    hud.restore();
  }
  if (c.comentario && t >= c.tComenta) balao2d(x, y + 150, c.comentario, (t - c.tComenta) / 1.6);
  hud.restore();
}

// Ecrã final: escurece o mapa e reserva duas caixas para os elementos do YouTube (V17 e V18) e o botão de subscrever.
function ecrafinal(c, t) {
  const a = janela(t, c.de, c.ate, 0.5);
  if (a <= 0) return;
  hud.save();
  hud.globalAlpha = a * 0.62; hud.fillStyle = '#02050b'; hud.fillRect(0, 0, W, H);
  hud.globalAlpha = a;
  for (const [i, cx] of [[0, 520], [1, 1400]].slice(0, c.caixas.length)) {
    const de = c.caixas[i], e = outExpo((t - de) / 0.5);
    if (e <= 0) continue;
    const l = 640, h = 360, x = cx - l / 2, y = 300 + (1 - e) * 40;
    hud.save(); hud.globalAlpha = a * e;
    hud.strokeStyle = '#ffcb45'; hud.lineWidth = 4; hud.setLineDash([16, 10]); hud.lineDashOffset = -t * 30;
    hud.beginPath(); hud.roundRect(x - 10, y - 10, l + 20, h + 20, 18); hud.stroke(); hud.setLineDash([]);
    if (c.titulos[i]) contornado(c.titulos[i], cx, y - 34, '800 36px Montserrat', '#ffffff', 'center', 8);
    hud.restore();
    if (c.setas && t >= c.setas) {
      const b = Math.sin((t - c.setas) * 6) * 10;
      hud.save(); hud.globalAlpha = a * clamp((t - c.setas) / 0.3);
      hud.translate(cx, y + h + 70 + b);
      pinta(caminho((q) => { q.moveTo(0, -34); q.lineTo(30, 4); q.lineTo(12, 4); q.lineTo(12, 34); q.lineTo(-12, 34); q.lineTo(-12, 4); q.lineTo(-30, 4); q.closePath(); }), '#ffcb45', TINTA, 3);
      hud.restore();
    }
  }
  hud.restore();
}
