// Símbolos que contam o que acontece a seguir, sem imagens violentas.
function caveira() {
  hud.shadowColor = 'rgba(0,0,0,0.55)';
  hud.shadowBlur = 10;
  const g = hud.createLinearGradient(0, -50, 0, 40);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ddd6c6');
  const p = caminho((q) => {
    q.moveTo(-38, -6);
    q.bezierCurveTo(-42, -56, 42, -56, 38, -6);
    q.bezierCurveTo(37, 8, 28, 14, 22, 16);
    q.lineTo(21, 36);
    q.lineTo(-21, 36);
    q.lineTo(-22, 16);
    q.bezierCurveTo(-28, 14, -37, 8, -38, -6);
    q.closePath();
  });
  pinta(p, g, TINTA, 4);
  hud.shadowBlur = 0;
  hud.fillStyle = '#1b130c';
  hud.beginPath(); hud.ellipse(-16, -6, 11, 13, 0.1, 0, 7); hud.fill();
  hud.beginPath(); hud.ellipse(16, -6, 11, 13, -0.1, 0, 7); hud.fill();
  hud.beginPath(); hud.moveTo(0, 6); hud.lineTo(-6, 17); hud.lineTo(6, 17); hud.closePath(); hud.fill();
  hud.strokeStyle = '#1b130c';
  hud.lineWidth = 3;
  for (const x of [-10, 0, 10]) { hud.beginPath(); hud.moveTo(x, 24); hud.lineTo(x, 36); hud.stroke(); }
}

function proibido() {
  hud.shadowColor = 'rgba(0,0,0,0.5)';
  hud.shadowBlur = 10;
  hud.lineWidth = 15;
  hud.strokeStyle = '#d9161f';
  hud.beginPath(); hud.arc(0, 0, 62, 0, 7); hud.stroke();
  hud.shadowBlur = 0;
  hud.beginPath(); hud.moveTo(-44, -44); hud.lineTo(44, 44); hud.stroke();
}

function alerta() {
  hud.shadowColor = 'rgba(0,0,0,0.5)';
  hud.shadowBlur = 8;
  hud.fillStyle = '#d9161f';
  hud.beginPath(); hud.arc(0, 0, 30, 0, 7); hud.fill();
  hud.shadowBlur = 0;
  hud.lineWidth = 3;
  hud.strokeStyle = '#ffffff';
  hud.stroke();
  hud.fillStyle = '#ffffff';
  hud.beginPath(); hud.roundRect(-5, -19, 10, 24, 4); hud.fill();
  hud.beginPath(); hud.arc(0, 14, 5.5, 0, 7); hud.fill();
}

function armadilha(u) {
  // Armadilha de mandíbulas, vista de lado: aberta, depois fecha de repente.
  const fecha = smoother(clamp((u - 0.32) / 0.08)), ab = lerp(0.82, 0.03, fecha);
  hud.lineCap = 'round';
  hud.lineWidth = 7;
  hud.strokeStyle = TINTA;
  hud.beginPath(); hud.moveTo(-62, 12); hud.lineTo(62, 12); hud.stroke();
  hud.strokeStyle = '#8b94a1';
  hud.lineWidth = 3.5;
  hud.beginPath(); hud.moveTo(-62, 12); hud.lineTo(62, 12); hud.stroke();
  for (const lado of [-1, 1]) {
    hud.save();
    hud.translate(0, 10);
    hud.scale(lado, 1);
    hud.rotate(-ab);
    const arco = caminho((q) => { q.moveTo(0, 0); q.lineTo(66, 0); q.bezierCurveTo(66, -30, 44, -46, 16, -46); q.bezierCurveTo(30, -38, 48, -26, 48, -10); q.lineTo(0, -8); q.closePath(); });
    pinta(arco, '#aab2bd', TINTA, 3.4);
    hud.fillStyle = '#f2f4f7';
    hud.strokeStyle = TINTA;
    hud.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const th = 0.25 + k * 0.42, x = Math.cos(th) * 44, y = -Math.sin(th) * 34 - 6;
      hud.beginPath(); hud.moveTo(x - 6, y); hud.lineTo(x + 6, y); hud.lineTo(x - 2, y + 14); hud.closePath(); hud.fill(); hud.stroke();
    }
    hud.restore();
  }
  hud.fillStyle = '#596270';
  hud.strokeStyle = TINTA;
  hud.lineWidth = 3;
  hud.beginPath(); hud.arc(0, 10, 11, 0, 7); hud.fill(); hud.stroke();
}

function espingarda(u) {
  hud.rotate(-0.18 - Math.exp(-Math.max(0, u - 0.4) * 22) * (u >= 0.4 ? 0.18 : 0));
  pinta(caminho((q) => { q.moveTo(-74, -8); q.lineTo(-30, -11); q.lineTo(-10, -9); q.lineTo(-12, 5); q.lineTo(-34, 5); q.lineTo(-74, 15); q.closePath(); }), '#7a4a23');
  pinta(caminho((q) => { q.moveTo(-12, -9); q.lineTo(84, -9); q.lineTo(84, -3); q.lineTo(-12, -2); q.closePath(); }), '#4b525c');
  pinta(caminho((q) => { q.moveTo(-14, -2); q.lineTo(40, -3); q.lineTo(38, 5); q.lineTo(-12, 6); q.closePath(); }), '#8d5a2c');
  const c = clamp(1 - (u - 0.4) / 0.09);
  if (u >= 0.4 && c > 0) {
    hud.save();
    hud.translate(92, -6);
    hud.scale(0.6 + (1 - c), 0.6 + (1 - c));
    hud.globalAlpha *= c;
    hud.fillStyle = '#ffd34d';
    hud.beginPath();
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 11 : 30; hud[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    hud.closePath();
    hud.fill();
    hud.fillStyle = '#fff6d0';
    hud.beginPath(); hud.arc(0, 0, 10, 0, 7); hud.fill();
    hud.restore();
  }
}

function poeira(u) {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.4, d = 12 + u * 54;
    hud.fillStyle = `rgba(232,214,184,${0.8 * (1 - u)})`;
    hud.beginPath(); hud.arc(Math.cos(a) * d, Math.sin(a) * d * 0.6 - 16, 15 + (1 - u) * 10, 0, 7); hud.fill();
  }
}

function pergunta() {
  hud.shadowColor = 'rgba(0,0,0,0.5)';
  hud.shadowBlur = 8;
  hud.fillStyle = '#ffffff';
  hud.strokeStyle = TINTA;
  hud.lineWidth = 3;
  hud.beginPath(); hud.roundRect(-34, -34, 68, 68, 16); hud.fill(); hud.stroke();
  hud.beginPath(); hud.moveTo(-8, 32); hud.lineTo(0, 48); hud.lineTo(10, 32); hud.closePath(); hud.fill();
  hud.shadowBlur = 0;
  texto('?', 0, 20, '800 58px Montserrat', '#d9161f', 'center');
}

const SIMBOLOS = { caveira, proibido, alerta, armadilha, espingarda, poeira, pergunta };

function simbolo(s, t, m, cam) {
  if (t < s.de || t > s.ate) return;
  const q = projetar(s.lat, s.lon, m, cam);
  if (q[2] < 0.05) return;
  const u = clamp((t - s.de) / (s.ate - s.de));
  const sobe = clamp((t - s.de) / 0.2), mola = 1 + 2.7 * (sobe - 1) ** 3 + 1.7 * (sobe - 1) ** 2;
  const fade = clamp((s.ate - t) / 0.22);
  hud.save();
  hud.translate(q[0], q[1] + (s.dy ?? 0) - (s.flutua ?? 0) * u);
  hud.globalAlpha = s.tipo === 'poeira' ? 1 : fade;
  const e = (s.e ?? 1) * (s.tipo === 'poeira' ? 1 : mola);
  hud.scale(e * (s.dir ?? 1), e);
  SIMBOLOS[s.tipo](u);
  hud.restore();
}
