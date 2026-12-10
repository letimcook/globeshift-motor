// Camada do V19, parte 2: hemiciclos, etiquetas, ícones animados no ecrã, barra dos dois terços e cronologia.

// Hemiciclo (Câmara 435 / Senado 100): pontos que se pintam, linha da maioria e contador.
function hemiciclo(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const n = c.total, filas = c.filas ?? (n > 200 ? 9 : 5), r0 = c.r0 ?? 150, dr = c.dr ?? (n > 200 ? 26 : 34);
  const pts = [];
  let soma = 0;
  for (let f = 0; f < filas; f++) soma += r0 + f * dr;
  for (let f = 0; f < filas; f++) { const r = r0 + f * dr, nf = Math.round((n * r) / soma); for (let k = 0; k < nf; k++) pts.push([Math.PI - ((k + 0.5) / nf) * Math.PI, r]); }
  while (pts.length > n) pts.pop();
  pts.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  // Estados: lista de [tempo, azuis, vermelhos]; o resto fica por decidir.
  let i0 = 0;
  c.estados.forEach((e, i) => { if (t >= e[0]) i0 = i; });
  const est = c.estados[i0], prev = c.estados[Math.max(0, i0 - 1)];
  const u = smoother((t - est[0]) / 0.9);
  const az = Math.round(lerp(prev[1], est[1], u)), vm = Math.round(lerp(prev[2], est[2], u)), cz = n - az - vm;
  const cx = c.x, cy = c.y, R = r0 + (filas - 1) * dr, pr = n > 200 ? 9.5 : 13;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.82)';
  hud.beginPath(); hud.roundRect(cx - R - 50, cy - R - 76, 2 * R + 100, R + 210, 18); hud.fill();
  texto(c.titulo, cx, cy + 112, '800 28px Montserrat', 'rgba(255,255,255,0.9)', 'center', 2);
  pts.forEach(([ang, r], i) => {
    const indeciso = i >= az && i < n - vm;
    hud.fillStyle = i < az ? '#3d7fe6' : !indeciso ? '#d8343a' : '#b98be6';
    hud.globalAlpha = indeciso && c.cinzaPisca ? a * (0.55 + 0.45 * Math.sin(t * 6)) : a;
    hud.beginPath(); hud.arc(cx + Math.cos(ang) * r, cy - Math.sin(ang) * r, pr, 0, 7); hud.fill();
  });
  hud.globalAlpha = a;
  if (c.meta) {
    const ang = Math.PI - (c.meta / n) * Math.PI;
    hud.strokeStyle = '#ffcb45'; hud.lineWidth = 4; hud.setLineDash([10, 8]);
    hud.beginPath(); hud.moveTo(cx + Math.cos(ang) * (r0 - 30), cy - Math.sin(ang) * (r0 - 30)); hud.lineTo(cx + Math.cos(ang) * (R + 30), cy - Math.sin(ang) * (R + 30)); hud.stroke(); hud.setLineDash([]);
    contornado(c.metaTxt ?? `${c.meta} TO WIN`, cx + Math.cos(ang) * (R + 44), cy - Math.sin(ang) * (R + 44) - 8, '800 26px Montserrat', '#ffcb45', ang < Math.PI / 2 ? 'left' : 'right', 6);
  }
  const antes = c.antes && t < c.antes[0];
  texto(antes ? c.antes[1] : String(az) + (c.mais && t >= c.mais ? '+' : ''), cx, cy - 20, '800 92px Montserrat', antes ? '#d2b8f0' : '#7fb4ff', 'center');
  texto(antes ? c.antes[2] : c.sub ?? 'DEMOCRATS', cx, cy + 22, '700 26px Montserrat', 'rgba(255,255,255,0.85)', 'center', 2);
  if (!antes && cz > 0 && c.cinzaTxt) texto(c.cinzaTxt.replace('N', cz), cx, cy + 62, '700 24px Montserrat', '#d2b8f0', 'center');
  // Destaque opcional: os lugares republicanos que teriam de mudar de lado.
  if (c.destaque && t >= c.destaque[0]) {
    for (let i = n - vm; i < n - vm + c.destaque[1] && i < n; i++) {
      const [ang, r] = pts[i];
      hud.strokeStyle = `rgba(255,203,69,${0.6 + 0.4 * Math.sin(t * 7)})`; hud.lineWidth = 3.5;
      hud.beginPath(); hud.arc(cx + Math.cos(ang) * r, cy - Math.sin(ang) * r, pr + 5, 0, 7); hud.stroke();
    }
  }
  hud.restore();
}

// Etiqueta de texto no ecrã (pílula), com entrada a deslizar e risco opcional.
function chip(c, t) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const u = outExpo((t - c.de) / 0.4), tam = c.tam ?? 40, fonte = `800 ${tam}px Montserrat`;
  hud.save();
  hud.globalAlpha = a;
  hud.font = fonte;
  const l = hud.measureText(c.txt).width + 56, h = tam + 34, x = c.x - (c.al === 'left' ? 0 : l / 2), y = c.y - h / 2 + (1 - u) * 30;
  hud.fillStyle = c.fundo ?? 'rgba(4,8,16,0.86)';
  hud.beginPath(); hud.roundRect(x, y, l, h, 12); hud.fill();
  if (c.borda) { hud.strokeStyle = c.borda; hud.lineWidth = 3; hud.stroke(); }
  texto(c.txt, x + l / 2, y + h / 2 + tam * 0.36, fonte, c.cor ?? '#ffffff', 'center');
  if (c.risca && t >= c.risca) {
    const r = clamp((t - c.risca) / 0.25);
    hud.strokeStyle = '#e8112d'; hud.lineWidth = 7; hud.lineCap = 'round';
    hud.beginPath(); hud.moveTo(x + 10, y + h / 2); hud.lineTo(x + 10 + (l - 20) * r, y + h / 2); hud.stroke();
  }
  hud.restore();
}

// Ícone (imagem ou figura) preso ao ecrã, com animação própria.
function icone(c, t) {
  if (t < c.de || t > c.ate) return;
  const u = clamp((t - c.de) / 0.32), mola = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, sai = clamp((c.ate - t) / 0.2);
  let x = c.x, y = c.y, rot = 0, esc = (c.e ?? 1) * mola * sai;
  if (c.voo) { const [x1, y1, t0, t1] = c.voo, v = smoother((t - t0) / (t1 - t0)); x = lerp(c.x, x1, v); y = lerp(c.y, y1, v) - Math.sin(v * Math.PI) * (c.arco ?? 80); }
  const k = t - c.de;
  if (c.anim === 'flutua') y += Math.sin(k * 2.4 + (c.fase ?? 0)) * 6;
  if (c.anim === 'pulsa') esc *= 1 + 0.06 * Math.sin(k * 5);
  if (c.anim === 'abana') rot = Math.sin(k * 9) * 0.12 * Math.max(0, 1 - k / 1.5);
  if (c.anim === 'balanca') rot = Math.sin(k * 2.2) * 0.14;
  if (c.anim === 'cai') { const q = clamp(k / 0.5); y -= (1 - q) * (1 - q) * 160; }
  if (esc <= 0.01) return;
  const cinza = c.apaga && t >= c.apaga;
  hud.save();
  if (cinza) hud.filter = `grayscale(${clamp((t - c.apaga) / 0.4)}) brightness(${1 - 0.45 * clamp((t - c.apaga) / 0.4)})`;
  hud.translate(x, y);
  hud.rotate(rot);
  hud.scale(esc, esc);
  FIGURAS[c.tipo](t * (RITMO[c.tipo] ?? 1), false);
  hud.restore();
  if (c.etq) { hud.save(); hud.globalAlpha = sai; contornado(c.etq, x, y + (c.etqDy ?? 46), '800 28px Montserrat', '#ffffff', 'center', 7); hud.restore(); }
  if (c.x2 && t >= c.x2) { hud.save(); hud.translate(x, y - (c.xDy ?? 70)); const r = clamp((t - c.x2) / 0.25); hud.scale(1.3 * r, 1.3 * r); SIMBOLOS.cortado(r); hud.restore(); }
  if (c.ok && t >= c.ok) { hud.save(); hud.translate(x + 50, y - 110); const r = outExpo((t - c.ok) / 0.3); hud.scale(r * 0.5, r * 0.5); FIGURAS.ic_ok(0); hud.restore(); }
}

// Barra larga dos dois terços (16:9).
function barra16(c, t) {
  const a = janela(t, c.de, c.ate, 0.25);
  if (a <= 0) return;
  const l = c.l ?? 900, x = c.x - l / 2, y = c.y, u = smoother((t - c.de - 0.2) / 1.0), meta = c.meta / c.total;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.84)';
  hud.beginPath(); hud.roundRect(x - 34, y - 92, l + 68, 186, 14); hud.fill();
  texto(c.titulo, c.x, y - 46, '700 32px Montserrat', '#ffffff', 'center');
  hud.fillStyle = 'rgba(255,255,255,0.2)'; hud.fillRect(x, y - 20, l, 26);
  hud.fillStyle = '#3d7fe6'; hud.fillRect(x, y - 20, l * (c.valor / c.total) * u, 26);
  const mx = x + l * meta;
  hud.fillStyle = '#ffcb45'; hud.fillRect(mx - 3, y - 32, 6, 50);
  texto(`${Math.round(c.valor * u)}${c.valorTxt ?? ''}`, x, y + 56, '800 38px Montserrat', '#7fb4ff', 'left');
  texto(`${c.meta} needed`, Math.min(mx, x + l - 110), y + 56, '800 38px Montserrat', '#ffcb45', 'center');
  hud.restore();
}

// Linha do tempo horizontal com marcos.
function cronologia(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const l = c.l ?? 1100, x0 = c.x - l / 2, y = c.y, u = smoother((t - c.de) / 0.9);
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(4,8,16,0.8)'; hud.beginPath(); hud.roundRect(x0 - 60, y - 96, l + 120, 180, 16); hud.fill();
  hud.strokeStyle = 'rgba(255,255,255,0.35)'; hud.lineWidth = 6; hud.lineCap = 'round';
  hud.beginPath(); hud.moveTo(x0, y); hud.lineTo(x0 + l * u, y); hud.stroke();
  if (c.prog) { const [p0, p1, t0, t1] = c.prog, v = smoother((t - t0) / (t1 - t0)); if (t >= t0) { hud.strokeStyle = '#ffcb45'; hud.beginPath(); hud.moveTo(x0 + l * p0, y); hud.lineTo(x0 + l * lerp(p0, p1, v), y); hud.stroke(); } }
  for (const m of c.marcos) {
    if (t < m.de) continue;
    const e = outExpo((t - m.de) / 0.4), mx = x0 + l * m.pos;
    hud.fillStyle = m.cor ?? '#ffcb45';
    hud.beginPath(); hud.arc(mx, y, 13 * e, 0, 7); hud.fill();
    texto(m.txt, mx, y - 32, '800 34px Montserrat', m.cor ?? '#ffcb45', 'center');
    if (m.sub) texto(m.sub, mx, y + 52, '600 24px Montserrat', 'rgba(255,255,255,0.85)', 'center');
  }
  hud.restore();
}

// Grelha de pessoas (os 43 votos): ícones que surgem em vaga.
function grelha(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const cols = c.cols ?? 11, esp = c.esp ?? 64, x0 = c.x - ((cols - 1) * esp) / 2;
  hud.save();
  hud.globalAlpha = a;
  for (let i = 0; i < c.n; i++) {
    const e = outExpo((t - c.de - i * (c.passo ?? 0.035)) / 0.35);
    if (e <= 0) continue;
    hud.save();
    hud.translate(x0 + (i % cols) * esp, c.y + Math.floor(i / cols) * esp * 1.15);
    hud.scale(e * (c.e ?? 0.36), e * (c.e ?? 0.36));
    const tp = c.tipos ? c.tipos[(i * 7 + 3) % c.tipos.length] : c.tipo;
    FIGURAS[tp](t * 4 + i, false, c.cores ? c.cores[(i * 5 + 1) % c.cores.length] : undefined);
    hud.restore();
  }
  hud.restore();
}

// Carimbo VETO e sinal de proibido como figuras de ecrã.
FIGURAS.veto = () => SIMBOLOS.carimbo(1);
FIGURAS.proibe = () => SIMBOLOS.proibido(1);
FIGURAS.pergunta = () => SIMBOLOS.pergunta(1);
Object.assign(RITMO, { veto: 1, proibe: 1, pergunta: 1 });
