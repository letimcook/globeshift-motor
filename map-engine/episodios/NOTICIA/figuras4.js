// Miniaturas do conflito: navios, minas e documentos. Nenhuma vítima é representada.
function petroleiro(f) {
  hud.rotate(Math.sin(f * 0.55) * 0.02);
  const c = hud.createLinearGradient(0, -34, 0, 0);
  c.addColorStop(0, '#9b2f26'); c.addColorStop(1, '#5a1a15');
  pinta(caminho((q) => { q.moveTo(-96, -28); q.lineTo(96, -28); q.lineTo(110, -38); q.bezierCurveTo(106, -14, 92, 0, 74, 2); q.lineTo(-84, 2); q.bezierCurveTo(-92, -6, -96, -16, -96, -28); q.closePath(); }), c);
  pinta(caminho((q) => { q.rect(-96, -36, 196, 9); }), '#3f4a55');
  for (let x = -40; x < 90; x += 28) pinta(caminho((q) => { q.roundRect(x, -46, 22, 11, 3); }), '#8d98a4', TINTA, 1.8);
  pinta(caminho((q) => { q.rect(-92, -66, 42, 32); }), '#eef1f5');
  hud.fillStyle = '#26303a';
  for (const x of [-86, -74, -62]) hud.fillRect(x, -60, 8, 7);
  pinta(caminho((q) => { q.rect(-82, -86, 16, 21); }), '#c7282d');
}

function navioguerra(f) {
  hud.rotate(Math.sin(f * 0.5) * 0.015);
  const c = hud.createLinearGradient(0, -40, 0, 0);
  c.addColorStop(0, '#8b97a3'); c.addColorStop(1, '#55606b');
  pinta(caminho((q) => { q.moveTo(-104, -24); q.lineTo(74, -24); q.lineTo(118, -34); q.bezierCurveTo(100, -12, 86, 0, 66, 2); q.lineTo(-92, 2); q.bezierCurveTo(-100, -6, -104, -14, -104, -24); q.closePath(); }), c);
  pinta(caminho((q) => { q.moveTo(-54, -24); q.lineTo(-48, -50); q.lineTo(14, -50); q.lineTo(26, -24); q.closePath(); }), '#a3aeb9');
  pinta(caminho((q) => { q.rect(-30, -70, 30, 21); }), '#8b97a3');
  hud.strokeStyle = TINTA; hud.lineWidth = 2.6;
  hud.beginPath(); hud.moveTo(-15, -70); hud.lineTo(-15, -100); hud.moveTo(-25, -90); hud.lineTo(-5, -90); hud.stroke();
  pinta(caminho((q) => { q.roundRect(40, -36, 22, 12, 3); }), '#6c7782');
  hud.beginPath(); hud.moveTo(60, -30); hud.lineTo(90, -36); hud.stroke();
  hud.fillStyle = AZUL; hud.fillRect(-14, -100, 22, 7);
  hud.fillStyle = '#ffffff'; hud.fillRect(-14, -93, 22, 3);
  hud.fillStyle = VERMELHO; hud.fillRect(-14, -90, 22, 3);
}

function jato() {
  pinta(caminho((q) => { q.moveTo(-74, -12); q.lineTo(52, -14); q.bezierCurveTo(68, -14, 84, -8, 94, 0); q.bezierCurveTo(84, 6, 68, 8, 52, 8); q.lineTo(-74, 8); q.closePath(); }), '#8d98a4');
  pinta(caminho((q) => { q.moveTo(10, -4); q.lineTo(-44, -54); q.lineTo(-64, -54); q.lineTo(-34, -4); q.closePath(); }), '#6c7782');
  pinta(caminho((q) => { q.moveTo(8, 2); q.lineTo(-40, 44); q.lineTo(-60, 44); q.lineTo(-30, 2); q.closePath(); }), '#59646f');
  pinta(caminho((q) => { q.moveTo(-58, -10); q.lineTo(-80, -38); q.lineTo(-90, -38); q.lineTo(-78, -8); q.closePath(); }), '#6c7782');
  pinta(caminho((q) => { q.moveTo(52, -14); q.bezierCurveTo(62, -14, 72, -10, 78, -5); q.lineTo(46, -5); q.closePath(); }), '#21364a');
  hud.fillStyle = 'rgba(255,190,90,0.85)';
  hud.beginPath(); hud.moveTo(-76, -8); hud.lineTo(-110, -2); hud.lineTo(-76, 5); hud.closePath(); hud.fill();
}

function mina(f) {
  hud.translate(0, Math.sin(f) * 3 - 26);
  hud.fillStyle = '#23282e';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    hud.save();
    hud.rotate(a);
    pinta(caminho((q) => { q.rect(-4, -34, 8, 14); }), '#3a424b', TINTA, 1.8);
    hud.restore();
  }
  const g = hud.createRadialGradient(-7, -8, 3, 0, 0, 26);
  g.addColorStop(0, '#6c7782'); g.addColorStop(1, '#23282e');
  pinta(caminho((q) => { q.arc(0, 0, 25, 0, 7); }), g);
}

function chama(f) {
  const v = Math.sin(f * 2.3) * 3;
  pinta(caminho((q) => { q.moveTo(-26, 0); q.bezierCurveTo(-36, -30, -14, -44, -8 + v, -70); q.bezierCurveTo(4, -48, 30, -38, 26, 0); q.closePath(); }), '#f0741d', '#7a2c0b', 2);
  pinta(caminho((q) => { q.moveTo(-12, 0); q.bezierCurveTo(-18, -18, -4, -26, 0 - v, -44); q.bezierCurveTo(8, -30, 18, -18, 12, 0); q.closePath(); }), '#ffd34d', null);
}

function resolucao() {
  hud.rotate(-0.06);
  pinta(caminho((q) => { q.rect(-46, -98, 92, 98); }), '#fbf7ea');
  texto('WAR', 0, -72, '800 18px Montserrat', '#2a1a0e', 'center');
  texto('POWERS', 0, -52, '800 18px Montserrat', '#2a1a0e', 'center');
  hud.fillStyle = '#7b6f5c';
  for (let y = -40; y < -10; y += 9) hud.fillRect(-34, y, 68, 3);
}

Object.assign(FIGURAS, { petroleiro, navioguerra, jato, mina, chama, resolucao });
Object.assign(RITMO, { petroleiro: 3, navioguerra: 3, jato: 1, mina: 2.5, chama: 6, resolucao: 1 });
