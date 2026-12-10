// Camada do V18: dados reais, rota, bloqueio e votação, com a identidade do canal.
function curva(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const x0 = 96, x1 = 984, y0 = c.y + 190, y1 = c.y + 450, n = c.v.length;
  const u = smoother((t - c.de - 0.15) / c.dur);
  const fim = Math.max(1, Math.floor(u * (n - 1)));
  const X = (i) => lerp(x0, x1, i / (n - 1)), Y = (v) => lerp(y1, y0, v / c.max);
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.86)';
  hud.beginPath(); hud.roundRect(54, c.y, 972, 530, 16); hud.fill();
  texto(c.titulo, 92, c.y + 60, '800 38px Montserrat', '#ffffff');
  texto(c.sub, 92, c.y + 100, '600 26px Montserrat', 'rgba(255,255,255,0.75)');
  const atual = c.v[fim];
  texto(String(Math.round(atual)), 988, c.y + 150, '800 120px Montserrat', atual > 40 ? '#ffffff' : '#ffcb45', 'right');
  hud.beginPath();
  for (let i = 0; i <= fim; i++) i ? hud.lineTo(X(i), Y(c.v[i])) : hud.moveTo(X(i), Y(c.v[i]));
  hud.strokeStyle = '#ffcb45'; hud.lineWidth = 6; hud.lineJoin = 'round'; hud.stroke();
  hud.fillStyle = '#ffffff';
  hud.beginPath(); hud.arc(X(fim), Y(atual), 10, 0, 7); hud.fill();
  if (fim >= c.guerra) {
    const xg = X(c.guerra);
    hud.strokeStyle = 'rgba(255,255,255,0.75)'; hud.lineWidth = 2.5;
    hud.setLineDash([9, 9]); hud.beginPath(); hud.moveTo(xg, y0 - 8); hud.lineTo(xg, y1); hud.stroke(); hud.setLineDash([]);
    texto('War begins', xg + 14, y0 + 20, '700 28px Montserrat', '#ffffff');
  }
  hud.strokeStyle = 'rgba(255,255,255,0.35)'; hud.beginPath(); hud.moveTo(x0, y1); hud.lineTo(x1, y1); hud.stroke();
  texto(c.ini, x0, y1 + 42, '600 27px Montserrat', 'rgba(255,255,255,0.8)');
  texto(c.fim, x1, y1 + 42, '600 27px Montserrat', 'rgba(255,255,255,0.8)', 'right');
  hud.restore();
}

// Rota do petróleo, com o traço das rotas do V01 e pontos a correr.
function fluxo(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const P = c.pts, seg = [];
  let tot = 0;
  for (let i = 0; i < P.length - 1; i++) { const d = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(d); tot += d; }
  const em = (s) => { let r = s * tot; for (let i = 0; i < seg.length; i++) { if (r <= seg[i]) { const u = r / seg[i]; return [lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]; } r -= seg[i]; } return P[P.length - 1]; };
  const rev = smoother((t - c.de) / 0.9);
  hud.save();
  hud.globalAlpha = a;
  hud.lineCap = 'round'; hud.lineJoin = 'round';
  hud.beginPath();
  for (let k = 0; k <= 90 * rev; k++) { const p = em(k / 90), q = projetar(p[0], p[1], m, cam); k ? hud.lineTo(q[0], q[1]) : hud.moveTo(q[0], q[1]); }
  if (c.tracejado) { hud.setLineDash([22, 16]); hud.lineDashOffset = -t * 50; }
  hud.strokeStyle = c.borda ?? '#ffffff'; hud.lineWidth = c.largura ? c.largura + 5 : 12; hud.stroke();
  hud.strokeStyle = c.cor ?? '#ff5a3c'; hud.lineWidth = c.largura ?? 7; hud.stroke();
  hud.setLineDash([]);
  for (let k = 0; k < 18; k++) {
    const s = (t * (c.vel ?? 0.16) + k / 18) % 1;
    if (s > rev) continue;
    const p = em(s), q = projetar(p[0], p[1], m, cam);
    hud.fillStyle = c.ponto ?? '#ffffff';
    hud.beginPath(); hud.arc(q[0], q[1], c.raio ?? 5.5, 0, 7); hud.fill();
  }
  hud.restore();
}

function linhaB(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const u = smoother((t - c.de) / 0.9), n = 40;
  hud.save();
  hud.globalAlpha = a;
  hud.beginPath();
  for (let k = 0; k <= n * u; k++) { const s = k / n, q = projetar(lerp(c.a[0], c.b[0], s), lerp(c.a[1], c.b[1], s), m, cam); k ? hud.lineTo(q[0], q[1]) : hud.moveTo(q[0], q[1]); }
  hud.lineCap = 'round';
  hud.setLineDash([24, 18]); hud.lineDashOffset = -t * 60;
  hud.strokeStyle = '#ffffff'; hud.lineWidth = 11; hud.stroke();
  hud.strokeStyle = '#e8112d'; hud.lineWidth = 7; hud.stroke();
  hud.restore();
}

// A votação de setembro: um ponto por senador, a encher até ao resultado.
function votos(c, t) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const cx = 540, cy = c.y + 330, tot = c.sim + c.nao, filas = 5;
  const u = smoother((t - c.de - 0.1) / c.dur);
  const pts = [];
  for (let f = 0; f < filas; f++) {
    const r = 180 + f * 58, nf = Math.round((tot * r) / (5 * 296));
    for (let k = 0; k < nf; k++) pts.push([Math.PI - ((k + 0.5) / nf) * Math.PI, r]);
  }
  pts.sort((p, q) => q[0] - p[0]);
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.86)';
  hud.beginPath(); hud.roundRect(54, c.y, 972, 470, 16); hud.fill();
  pts.forEach(([ang, r], i) => {
    const on = i / pts.length < u;
    hud.fillStyle = !on ? 'rgba(255,255,255,0.14)' : i < (c.sim / tot) * pts.length ? '#2f79e6' : '#d62a30';
    hud.beginPath(); hud.arc(cx + Math.cos(ang) * r, cy - Math.sin(ang) * r, 15, 0, 7); hud.fill();
  });
  const fim = (v) => Math.round(v * u);
  texto(String(fim(c.sim)), cx - 92, cy - 14, '800 92px Montserrat', '#7fb4ff', 'center');
  texto(String(fim(c.nao)), cx + 92, cy - 14, '800 92px Montserrat', '#ff7a7f', 'center');
  texto('YES', cx - 92, cy + 28, '700 30px Montserrat', '#ffffff', 'center');
  texto('NO', cx + 92, cy + 28, '700 30px Montserrat', '#ffffff', 'center');
  texto(c.titulo, cx, c.y + 438, '700 30px Montserrat', 'rgba(255,255,255,0.86)', 'center');
  if (t >= c.rej) { hud.save(); hud.translate(cx, c.y + 42); hud.scale(1.05, 1.05); rejeitado(clamp((t - c.rej) / (c.ate - c.rej))); hud.restore(); }
  hud.restore();
}

// Esteira nos navios em movimento.
for (const nome of ['petroleiro', 'navioguerra']) {
  const base = FIGURAS[nome];
  FIGURAS[nome] = (f, anda, cor) => {
    if (anda) {
      for (let k = 0; k < 7; k++) {
        const fx = -110 - k * 30 - ((f * 12) % 30), r = 13 + k * 2.2;
        hud.fillStyle = `rgba(255,255,255,${0.42 - k * 0.05})`;
        hud.beginPath(); hud.ellipse(fx, 1, r * 1.5, r * 0.32, 0, 0, 7); hud.fill();
      }
    }
    base(f, anda, cor);
  };
}

function etiqueta(u) {
  const e = lerp(1.5, 1, smoother(clamp(u / 0.08)));
  hud.scale(e, e);
  hud.fillStyle = '#e8112d';
  hud.beginPath(); hud.roundRect(-158, -33, 316, 66, 8); hud.fill();
  texto("IRAN'S CLAIM", 0, 13, '800 36px Montserrat', '#ffffff', 'center');
}
function rejeitado(u) {
  const e = lerp(2.2, 1, smoother(clamp(u / 0.12)));
  hud.scale(e, e);
  hud.rotate(-0.12);
  hud.fillStyle = '#e8112d';
  hud.beginPath(); hud.roundRect(-176, -42, 352, 84, 8); hud.fill();
  texto('REJECTED', 0, 20, '800 54px Montserrat', '#ffffff', 'center');
}
Object.assign(SIMBOLOS, { etiqueta, rejeitado });
