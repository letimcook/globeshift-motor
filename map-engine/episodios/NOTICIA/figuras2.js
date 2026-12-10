// Figuras para o resto do episódio: pasto, chuva, satélite, dunas, investigador e vedação.
function tufo(f) {
  const v = Math.sin(f) * 0.06;
  for (const [x, a, c, h] of [[-14, -0.35, '#4f8f2f', 30], [14, 0.35, '#4f8f2f', 30], [-7, -0.15, '#6bab3a', 40], [7, 0.15, '#6bab3a', 40], [0, 0, '#86c548', 46]]) {
    hud.save();
    hud.translate(x * 0.4, 0);
    hud.rotate(a + v);
    pinta(caminho((q) => { q.moveTo(-6, 0); q.quadraticCurveTo(-4, -h * 0.65, 0, -h); q.quadraticCurveTo(4, -h * 0.65, 6, 0); q.closePath(); }), c, TINTA, 1.8);
    hud.restore();
  }
}

function nuvem(f) {
  for (let k = 0; k < 6; k++) {
    const u = ((f * 0.5 + k * 0.37) % 1), x = -38 + k * 15;
    hud.strokeStyle = '#7fd0ff';
    hud.lineWidth = 3.4;
    hud.lineCap = 'round';
    hud.globalAlpha *= 1;
    hud.beginPath(); hud.moveTo(x - u * 8, 2 + u * 62); hud.lineTo(x - u * 8 - 4, 14 + u * 62); hud.stroke();
  }
  const c = caminho((q) => { for (const [x, y, r] of [[-34, -12, 20], [-10, -26, 28], [18, -22, 24], [38, -8, 18], [0, -6, 26]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, 7); } });
  hud.strokeStyle = TINTA; hud.lineWidth = 5; hud.stroke(c);
  const g = hud.createLinearGradient(0, -52, 0, 16);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#aab7c6');
  hud.fillStyle = g; hud.fill(c);
}

function satelite(f) {
  // Feixe de leitura, a varrer o solo por baixo do satélite.
  const pulso = 0.32 + Math.sin(f) * 0.08;
  const g = hud.createLinearGradient(0, 16, 0, 190);
  g.addColorStop(0, `rgba(143,223,255,${pulso + 0.25})`); g.addColorStop(1, 'rgba(143,223,255,0)');
  hud.fillStyle = g;
  hud.beginPath(); hud.moveTo(-9, 14); hud.lineTo(9, 14); hud.lineTo(84, 190); hud.lineTo(-84, 190); hud.closePath(); hud.fill();
  for (const lado of [-1, 1]) {
    hud.save();
    hud.scale(lado, 1);
    pinta(caminho((q) => { q.rect(24, -13, 66, 26); }), '#27476f', TINTA, 3);
    hud.strokeStyle = '#8fb4dc'; hud.lineWidth = 1.5;
    for (const x of [40, 57, 74]) { hud.beginPath(); hud.moveTo(x, -13); hud.lineTo(x, 13); hud.stroke(); }
    hud.beginPath(); hud.moveTo(24, 0); hud.lineTo(90, 0); hud.stroke();
    hud.restore();
  }
  pinta(caminho((q) => { q.roundRect(-24, -22, 48, 44, 7); }), '#d9c27a', TINTA, 3);
  pinta(caminho((q) => { q.arc(0, 12, 12, 0, 7); }), '#eef1f5', TINTA, 3);
}

function duna(f, _a, _c, u = 1) {
  const g = hud.createLinearGradient(0, -80, 0, 0);
  g.addColorStop(0, '#f1c98a'); g.addColorStop(1, '#b57a3f');
  const h = 34 + 34 * u, l = 104 - 18 * u;
  pinta(caminho((q) => { q.moveTo(-l, 0); q.bezierCurveTo(-l * 0.5, -h * 0.2, -l * 0.2, -h, 6, -h); q.bezierCurveTo(l * 0.3, -h, l * 0.55, -h * 0.4, l, 0); q.closePath(); }), g);
  void f;
}

function cientista(f) {
  hud.rotate(Math.sin(f * 0.5) * 0.03);
  pata(-8, -24, 0, 22, 6, '#2d3644', '#141414');
  pata(8, -24, 0, 22, 6, '#2d3644', '#141414');
  pinta(caminho((q) => { q.moveTo(-18, -62); q.bezierCurveTo(-24, -40, -25, -18, -23, -8); q.lineTo(23, -8); q.bezierCurveTo(25, -18, 24, -40, 18, -62); q.closePath(); }), '#f4f6f8');
  pinta(caminho((q) => { q.moveTo(-3, -62); q.lineTo(3, -62); q.lineTo(3, -26); q.lineTo(-3, -26); q.closePath(); }), '#3a6ea5', null);
  pinta(caminho((q) => { q.arc(0, -80, 19, 0, 7); }), '#e7bc92');
  pinta(caminho((q) => { q.moveTo(-20, -82); q.bezierCurveTo(-22, -104, 22, -104, 20, -82); q.bezierCurveTo(10, -92, -10, -92, -20, -82); q.closePath(); }), '#4a3320');
  hud.strokeStyle = TINTA; hud.lineWidth = 2.4;
  for (const x of [-7, 7]) { hud.beginPath(); hud.arc(x, -79, 6, 0, 7); hud.stroke(); }
  hud.beginPath(); hud.moveTo(-1, -79); hud.lineTo(1, -79); hud.stroke();
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(-7, -79, 1.7, 0, 7); hud.arc(7, -79, 1.7, 0, 7); hud.fill();
}

function mourao() {
  // Um troço curto de vedação: postes e rede.
  hud.strokeStyle = '#d7dbe0'; hud.lineWidth = 1.5;
  for (let y = -40; y < -2; y += 9) { hud.beginPath(); hud.moveTo(-44, y); hud.lineTo(44, y); hud.stroke(); }
  for (let x = -44; x <= 44; x += 11) { hud.beginPath(); hud.moveTo(x, -42); hud.lineTo(x + 8, 0); hud.stroke(); }
  for (const x of [-46, 0, 46]) pinta(caminho((q) => { q.rect(x - 4, -50, 8, 52); }), '#6e4a28', TINTA, 2.4);
}

Object.assign(FIGURAS, { tufo, nuvem, satelite, duna, cientista, mourao });
Object.assign(RITMO, { tufo: 3, nuvem: 2.2, satelite: 3, duna: 1, cientista: 3, mourao: 1 });
