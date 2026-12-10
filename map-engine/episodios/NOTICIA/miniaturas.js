// Miniaturas que representam a narração em cima do mapa. Cada figura é desenhada por partes para as patas mexerem.
const TINTA = '#2a1a0e';

function caminho(fn) { const p = new Path2D(); fn(p); return p; }
function pinta(p, fill, traco = TINTA, larg = 2.4) {
  hud.fillStyle = fill;
  hud.fill(p);
  if (traco) { hud.strokeStyle = traco; hud.lineWidth = larg; hud.lineJoin = 'round'; hud.stroke(p); }
}
function pata(x, y, ang, comp, larg, cor, casco = TINTA) {
  hud.save();
  hud.translate(x, y);
  hud.rotate(ang);
  const p = caminho((q) => { q.moveTo(-larg, 0); q.lineTo(larg, 0); q.lineTo(larg * 0.55, comp); q.lineTo(-larg * 0.55, comp); q.closePath(); });
  pinta(p, cor);
  hud.fillStyle = casco;
  hud.fillRect(-larg * 0.6, comp - 3, larg * 1.2, 4);
  hud.restore();
}

function dingo(f, corre) {
  const a = corre ? 0.75 : 0.08, sobe = corre ? Math.abs(Math.sin(f)) * 5 : 0;
  hud.translate(0, -sobe);
  const pelo = hud.createLinearGradient(0, -62, 0, -18);
  pelo.addColorStop(0, '#c9823a'); pelo.addColorStop(0.65, '#e3a860'); pelo.addColorStop(1, '#f6e2bd');
  pata(-26, -30, Math.sin(f + 2.6) * a, 30, 5.5, '#c98a44');
  pata(22, -30, Math.sin(f + 0.6) * a, 30, 5, '#c98a44');
  // Cauda em pincel.
  hud.save();
  hud.translate(-36, -46);
  hud.rotate(Math.sin(f * 0.8) * 0.18 - 0.2);
  pinta(caminho((q) => { q.moveTo(0, -6); q.bezierCurveTo(-18, -20, -34, -14, -42, 2); q.bezierCurveTo(-30, 4, -12, 6, 2, 6); q.closePath(); }), '#d0893f');
  pinta(caminho((q) => { q.moveTo(-42, 2); q.bezierCurveTo(-37, -6, -32, -8, -28, -9); q.lineTo(-30, 4); q.closePath(); }), '#f7ead0', null);
  hud.restore();
  pata(-20, -30, Math.sin(f) * a, 31, 6.5, '#e0a35a');
  pata(28, -30, Math.sin(f + 3.4) * a, 31, 5.5, '#e0a35a');
  pinta(caminho((q) => { q.moveTo(-38, -44); q.bezierCurveTo(-30, -60, 8, -60, 30, -56); q.bezierCurveTo(44, -50, 42, -30, 30, -26); q.bezierCurveTo(10, -22, -14, -26, -32, -24); q.bezierCurveTo(-42, -26, -44, -36, -38, -44); q.closePath(); }), pelo);
  hud.save();
  hud.translate(34, -56);
  hud.rotate(corre ? 0.18 : -0.05);
  pinta(caminho((q) => { q.moveTo(-8, -10); q.lineTo(-10, -32); q.lineTo(2, -18); q.closePath(); }), '#b9722f');
  pinta(caminho((q) => { q.moveTo(4, -14); q.lineTo(6, -34); q.lineTo(15, -14); q.closePath(); }), '#c9823a');
  pinta(caminho((q) => { q.moveTo(-14, 6); q.bezierCurveTo(-16, -14, 8, -20, 18, -10); q.bezierCurveTo(24, -6, 36, -2, 42, 3); q.bezierCurveTo(44, 8, 40, 11, 34, 11); q.bezierCurveTo(22, 13, 4, 16, -6, 14); q.closePath(); }), '#dd9c50');
  pinta(caminho((q) => { q.moveTo(8, 12); q.bezierCurveTo(18, 12, 28, 11, 38, 10); q.bezierCurveTo(30, 16, 14, 18, 6, 16); q.closePath(); }), '#f7ead0', null);
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(42, 4, 3.4, 0, 7); hud.fill();
  hud.beginPath(); hud.arc(13, -3, 2.6, 0, 7); hud.fill();
  hud.restore();
}

function canguru(f, salta) {
  const ciclo = Math.sin(f), voo = salta ? Math.max(0, ciclo) : 0;
  hud.translate(0, -voo * 30);
  hud.rotate(salta ? 0.16 + voo * 0.14 : 0);
  const pelo = hud.createLinearGradient(0, -112, 0, -10);
  pelo.addColorStop(0, '#b78b63'); pelo.addColorStop(0.7, '#d9b78f'); pelo.addColorStop(1, '#efe0c6');
  // Cauda grossa.
  pinta(caminho((q) => { q.moveTo(-20, -36); q.bezierCurveTo(-52, -32, -76, -14, -92, -2 - voo * 18); q.bezierCurveTo(-74, 2, -44, -2, -14, -14); q.closePath(); }), '#a57a56');
  // Pé traseiro comprido.
  const pe = salta ? -voo * 0.55 : 0;
  hud.save();
  hud.translate(-8, -10);
  hud.rotate(pe);
  pinta(caminho((q) => { q.moveTo(-14, -10); q.lineTo(6, -10); q.lineTo(44, 4); q.bezierCurveTo(48, 10, 44, 12, 38, 12); q.lineTo(-12, 12); q.closePath(); }), '#a57a56');
  hud.restore();
  // Corpo em forma de pera, com coxa redonda.
  pinta(caminho((q) => { q.moveTo(-34, -26); q.bezierCurveTo(-44, -60, -14, -92, 6, -96); q.bezierCurveTo(26, -96, 28, -68, 26, -46); q.bezierCurveTo(24, -18, 2, -8, -14, -10); q.bezierCurveTo(-26, -12, -32, -16, -34, -26); q.closePath(); }), pelo);
  pinta(caminho((q) => { q.moveTo(-34, -26); q.bezierCurveTo(-40, -50, -10, -56, 2, -38); q.bezierCurveTo(8, -24, -6, -8, -18, -10); q.bezierCurveTo(-28, -12, -32, -16, -34, -26); q.closePath(); }), '#c39a72');
  pinta(caminho((q) => { q.moveTo(10, -74); q.bezierCurveTo(26, -70, 26, -40, 18, -24); q.bezierCurveTo(10, -28, 6, -60, 10, -74); q.closePath(); }), '#f2e6cf', null);
  // Braços curtos.
  pata(20, -74, 0.9 + Math.sin(f) * 0.25, 26, 5, '#b78b63');
  // Cabeça com orelhas grandes.
  hud.save();
  hud.translate(14, -104);
  pinta(caminho((q) => { q.moveTo(-14, -6); q.bezierCurveTo(-24, -24, -22, -42, -14, -48); q.bezierCurveTo(-4, -38, -2, -20, -2, -8); q.closePath(); }), '#a57a56');
  pinta(caminho((q) => { q.moveTo(-2, -8); q.bezierCurveTo(-2, -28, 2, -44, 10, -50); q.bezierCurveTo(18, -38, 14, -18, 8, -6); q.closePath(); }), '#c39a72');
  pinta(caminho((q) => { q.moveTo(-16, 4); q.bezierCurveTo(-16, -14, 10, -16, 18, -6); q.bezierCurveTo(26, -4, 38, 2, 38, 8); q.bezierCurveTo(36, 16, 20, 16, 8, 18); q.bezierCurveTo(-6, 18, -16, 14, -16, 4); q.closePath(); }), '#cfa883');
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(37, 8, 3.4, 0, 7); hud.fill();
  hud.beginPath(); hud.arc(10, -2, 3, 0, 7); hud.fill();
  hud.restore();
}

function ovelha(f, anda) {
  const a = anda ? 0.5 : 0.04;
  pata(-16, -24, Math.sin(f + 1.5) * a, 22, 3.6, '#3b3431', '#111');
  pata(14, -24, Math.sin(f + 4) * a, 22, 3.6, '#3b3431', '#111');
  pata(-10, -24, Math.sin(f) * a, 24, 3.8, '#2e2826', '#111');
  pata(20, -24, Math.sin(f + 3) * a, 24, 3.8, '#2e2826', '#111');
  const la = caminho((q) => {
    for (const [x, y, r] of [[-22, -36, 13], [-8, -44, 15], [8, -44, 15], [22, -36, 13], [-14, -26, 13], [4, -24, 14], [18, -26, 12]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, 7); }
  });
  hud.strokeStyle = TINTA; hud.lineWidth = 4.6; hud.stroke(la);
  const g = hud.createLinearGradient(0, -60, 0, -12);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d8d2c4');
  hud.fillStyle = g; hud.fill(la);
  hud.save();
  hud.translate(34, -36 + Math.sin(f * 0.5) * 1.5);
  pinta(caminho((q) => { q.moveTo(-5, -4); q.bezierCurveTo(-18, -8, -20, 2, -8, 4); q.closePath(); }), '#2e2826');
  pinta(caminho((q) => { q.moveTo(-9, -10); q.bezierCurveTo(4, -15, 15, -6, 16, 3); q.bezierCurveTo(16, 9, 8, 12, 2, 11); q.bezierCurveTo(-7, 9, -13, 0, -9, -10); q.closePath(); }), '#3b3431', '#141010', 1.6);
  hud.fillStyle = '#f5efe0';
  hud.beginPath(); hud.arc(4, -2, 2.4, 0, 7); hud.fill();
  hud.restore();
}

function navio(f) {
  hud.rotate(Math.sin(f * 0.55) * 0.035);
  hud.translate(0, Math.sin(f * 0.55 + 1) * 2.5);
  const vela = (x, y, l, a, inf = 0.0) => {
    const g = hud.createLinearGradient(x - l, 0, x + l, 0);
    g.addColorStop(0, '#d8cfb8'); g.addColorStop(0.55, '#fbf6e8'); g.addColorStop(1, '#e8dfc8');
    pinta(caminho((q) => { q.moveTo(x - l, y); q.quadraticCurveTo(x + 6 + inf, y + a / 2, x - l + 3, y + a); q.lineTo(x + l - 3, y + a); q.quadraticCurveTo(x + 14 + inf, y + a / 2, x + l, y); q.closePath(); }), g, '#6a5a44', 1.6);
  };
  hud.strokeStyle = '#3a2413'; hud.lineWidth = 4;
  for (const [x, h] of [[-40, 104], [4, 128], [46, 94]]) { hud.beginPath(); hud.moveTo(x, -26); hud.lineTo(x, -26 - h); hud.stroke(); }
  for (const [x, y, l, a] of [[-40, -112, 22, 30], [-40, -80, 28, 40], [4, -142, 24, 34], [4, -106, 32, 44], [4, -62, 36, 34], [46, -106, 20, 28], [46, -76, 25, 38]]) vela(x, y, l, a, Math.sin(f * 0.4) * 2);
  hud.fillStyle = '#c8241d';
  hud.beginPath(); hud.moveTo(4, -154); hud.lineTo(24, -148); hud.lineTo(4, -142); hud.fill();
  const c = hud.createLinearGradient(0, -34, 0, 0);
  c.addColorStop(0, '#8a5a30'); c.addColorStop(1, '#4e2f17');
  pinta(caminho((q) => { q.moveTo(-82, -36); q.lineTo(-54, -34); q.lineTo(-50, -26); q.lineTo(58, -26); q.lineTo(88, -40); q.bezierCurveTo(84, -16, 66, 0, 46, 2); q.lineTo(-52, 2); q.bezierCurveTo(-68, -4, -78, -18, -82, -36); q.closePath(); }), c);
  hud.fillStyle = '#e7d6a8';
  hud.fillRect(-50, -18, 96, 5);
  hud.fillStyle = '#26170b';
  for (let x = -44; x < 42; x += 15) hud.fillRect(x, -17, 7, 3.4);
}

function colono(f, _anda, cor) {
  const ba = Math.sin(f * 0.5) * 0.05;
  hud.rotate(ba);
  pata(-8, -24, 0, 22, 6, '#efe9da', '#1a120b');
  pata(8, -24, 0, 22, 6, '#efe9da', '#1a120b');
  const g = hud.createLinearGradient(-20, 0, 20, 0);
  g.addColorStop(0, cor); g.addColorStop(1, '#141d33');
  pinta(caminho((q) => { q.moveTo(-18, -62); q.bezierCurveTo(-24, -40, -24, -18, -22, -8); q.lineTo(22, -8); q.bezierCurveTo(24, -18, 24, -40, 18, -62); q.closePath(); }), g);
  pinta(caminho((q) => { q.moveTo(-5, -62); q.lineTo(5, -62); q.lineTo(5, -30); q.lineTo(-5, -30); q.closePath(); }), '#f3ecdb', null);
  pinta(caminho((q) => { q.arc(0, -80, 19, 0, 7); }), '#efc8a0');
  hud.fillStyle = TINTA;
  hud.beginPath(); hud.arc(-6, -80, 2, 0, 7); hud.arc(6, -80, 2, 0, 7); hud.fill();
  pinta(caminho((q) => { q.moveTo(-30, -90); q.quadraticCurveTo(0, -80, 30, -90); q.quadraticCurveTo(14, -112, 0, -112); q.quadraticCurveTo(-14, -112, -30, -90); q.closePath(); }), '#1c1612');
}

const FIGURAS = { dingo, canguru, ovelha, navio, colono };
const RITMO = { dingo: 15, canguru: 7.5, ovelha: 7, navio: 3, colono: 3 };

// Objectos com texto (leis, documentos) não se espelham quando voam para a esquerda.
function posicao(s, t) {
  const r = posicaoBase(s, t);
  if (s.fixaDir) r.dir = s.dir ?? 1;
  return r;
}

function posicaoBase(s, t) {
  const C = s.caminho;
  if (t <= C[0][0]) return { lat: C[0][1], lon: C[0][2], anda: false, dir: s.dir ?? 1 };
  for (let i = 0; i < C.length - 1; i++) {
    if (t < C[i + 1][0]) {
      const u = (t - C[i][0]) / (C[i + 1][0] - C[i][0]), mov = C[i + 1][1] !== C[i][1] || C[i + 1][2] !== C[i][2];
      const v = s.linear ? u : smooth(u);
      const dir = C[i + 1][2] === C[i][2] ? (s.dir ?? 1) : Math.sign(C[i + 1][2] - C[i][2]);
      return { lat: lerp(C[i][1], C[i + 1][1], v), lon: lerp(C[i][2], C[i + 1][2], v), anda: mov, dir };
    }
  }
  const K = C[C.length - 1], A = C[C.length - 2];
  return { lat: K[1], lon: K[2], anda: false, dir: A && A[2] !== K[2] ? Math.sign(K[2] - A[2]) : (s.dir ?? 1) };
}

function miniatura(s, t, m, cam) {
  if (t < s.de || t > s.ate) return;
  const p = posicao(s, t);
  const q = projetar(p.lat, p.lon, m, cam);
  if (q[2] < 0.05) return;
  // Nasce a crescer com um pequeno salto, como nos explicadores de mapa.
  const u = clamp((t - s.de) / 0.32), mola = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
  const sai = clamp((s.ate - t) / 0.18);
  const e = (s.e ?? 1) * mola * sai;
  if (e <= 0.01) return;
  hud.save();
  hud.translate(q[0], q[1]);
  if (!s.semSombra) {
  hud.fillStyle = 'rgba(8,6,3,0.34)';
  hud.beginPath();
  hud.ellipse(0, 2, (s.tipo === 'navio' ? 92 : s.tipo === 'canguru' ? 56 : 44) * e, (s.tipo === 'navio' ? 12 : 9) * e, 0, 0, 7);
  hud.fill();
  }
  hud.scale(e * p.dir, e);
  FIGURAS[s.tipo](t * RITMO[s.tipo] + (s.fase ?? 0), p.anda, s.cor ?? '#2a4a7d');
  hud.restore();
}
