// Camada do V19, parte 4: apelo premium. O like transforma-se em subscribe, com uma mão 2D a tocar.
// Desenho próprio, no traço das figuras do canal, sem logótipos do YouTube.

function mao2d(x, y, toque) {
  // Mão de luva branca com o indicador esticado, desenhada numa só forma (sem cortes); a ponta do dedo fica em (x, y).
  hud.save();
  hud.translate(x, y);
  hud.rotate(-0.35);
  hud.scale(1 - 0.12 * toque, 1 - 0.12 * toque);
  hud.shadowColor = 'rgba(0,0,0,0.45)'; hud.shadowBlur = 14; hud.shadowOffsetY = 6;
  pinta(caminho((q) => {
    q.moveTo(-10, 10); q.arc(0, 10, 10, Math.PI, 0);
    q.lineTo(10, 46);
    q.quadraticCurveTo(14, 38, 24, 40); q.quadraticCurveTo(34, 42, 34, 52);
    q.quadraticCurveTo(44, 50, 46, 62);
    q.quadraticCurveTo(50, 96, 30, 112); q.lineTo(-6, 112);
    q.quadraticCurveTo(-34, 98, -32, 66); q.quadraticCurveTo(-30, 48, -10, 50);
    q.closePath();
  }), '#ffffff', TINTA, 3);
  hud.shadowBlur = 0; hud.shadowOffsetY = 0;
  hud.strokeStyle = TINTA; hud.lineWidth = 2.5; hud.lineCap = 'round';
  hud.beginPath(); hud.moveTo(22, 54); hud.quadraticCurveTo(26, 62, 22, 70); hud.moveTo(36, 62); hud.quadraticCurveTo(39, 70, 35, 78); hud.stroke();
  pinta(caminho((q) => { q.roundRect(-16, 106, 52, 22, 6); }), '#e3262f', TINTA, 3);
  hud.restore();
}

function polegarSo(cor) {
  // Polegar para cima clássico: punho com dedos dobrados, polegar arredondado e punho da manga.
  pinta(caminho((q) => { q.roundRect(-42, -6, 16, 46, 4); }), cor === '#ffffff' ? '#cfd6e2' : '#1f4fa8', TINTA, 2.5);
  pinta(caminho((q) => { q.moveTo(-24, -4); q.lineTo(-24, 40); q.lineTo(22, 40); q.quadraticCurveTo(34, 40, 34, 30); q.lineTo(34, 2); q.quadraticCurveTo(34, -8, 22, -8); q.lineTo(2, -8); q.lineTo(6, -30); q.quadraticCurveTo(8, -44, -4, -44); q.quadraticCurveTo(-12, -44, -14, -34); q.lineTo(-20, -10); q.quadraticCurveTo(-24, -6, -24, -4); q.closePath(); }), cor, TINTA, 2.5);
  hud.strokeStyle = TINTA; hud.lineWidth = 2.2; hud.lineCap = 'round';
  hud.beginPath();
  for (const y of [6, 18, 30]) { hud.moveTo(10, y); hud.lineTo(33, y); }
  hud.stroke();
}

function faiscas(x, y, s, cor, n = 10, r0 = 50) {
  if (s <= 0 || s > 0.7) return;
  hud.save();
  hud.globalAlpha *= 1 - s / 0.7;
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * Math.PI * 2 + 0.3, r = r0 + outExpo(s / 0.7) * 70;
    hud.fillStyle = k % 2 ? cor : '#ffcb45';
    hud.beginPath(); hud.arc(x + Math.cos(ang) * r, y + Math.sin(ang) * r, 7 * (1 - s / 0.7) + 2, 0, 7); hud.fill();
  }
  hud.restore();
}

function apelo2(c, t) {
  const t0 = c.tEntra ?? c.tLike - 0.7;
  if (t < t0 || t > c.ate) return;
  // A transformação ajusta-se ao intervalo real entre "like" e "subscribe".
  const ms = Math.max(c.tLike + 0.12, c.tSub - 0.45), md = Math.max(0.2, Math.min(0.4, c.tSub + 0.05 - ms));
  const sai = clamp((c.ate - t) / 0.35);
  hud.save();
  hud.translate(c.x, c.y);
  const e = (c.e ?? 1) * (0.85 + 0.15 * sai);
  hud.scale(e, e);
  hud.globalAlpha = sai;
  const entra = clamp((t - t0) / 0.35), mola = 1 + 2.7 * (entra - 1) ** 3 + 1.7 * (entra - 1) ** 2;
  const gostou = t >= c.tLike, mt = smoother((t - ms) / md), inscrito = t >= c.tSub + 0.1;
  // Pílula: 150 px (like) -> 440 px (subscribe); branca -> vermelha -> cinzenta.
  const l = lerp(150, 440, mt), h = 100;
  const cor = inscrito ? '#3a3f47' : mt > 0.02 ? '#e3262f' : '#ffffff';
  hud.save();
  hud.scale(mola, mola);
  const pulso = gostou && t < c.tLike + 0.25 ? 1 + 0.12 * Math.sin(((t - c.tLike) / 0.25) * Math.PI) : 1;
  hud.scale(pulso, pulso);
  hud.shadowColor = 'rgba(0,0,0,0.5)'; hud.shadowBlur = 26; hud.shadowOffsetY = 8;
  pinta(caminho((q) => { q.roundRect(-l / 2, -h / 2, l, h, h / 2); }), cor, TINTA, 3.5);
  hud.shadowBlur = 0; hud.shadowOffsetY = 0;
  const g = hud.createLinearGradient(0, -h / 2, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  hud.fillStyle = g; hud.beginPath(); hud.roundRect(-l / 2 + 8, -h / 2 + 6, l - 16, h / 2 - 6, h / 2); hud.fill();
  if (mt < 0.98) { hud.save(); hud.globalAlpha *= 1 - mt; hud.scale(1.3, 1.3); polegarSo(gostou ? '#3d7fe6' : '#ffffff'); hud.restore(); }
  if (mt > 0.3) {
    hud.save(); hud.globalAlpha *= clamp((mt - 0.3) / 0.5);
    texto(inscrito ? 'SUBSCRIBED' : 'SUBSCRIBE', inscrito ? 22 : 0, 16, '800 44px Montserrat', '#ffffff', 'center');
    if (inscrito) { hud.strokeStyle = '#ffffff'; hud.lineWidth = 7; hud.lineCap = 'round'; hud.beginPath(); hud.moveTo(-178, 2); hud.lineTo(-164, 16); hud.lineTo(-142, -12); hud.stroke(); }
    hud.restore();
  }
  if (inscrito && t < c.tSub + 0.7) {
    const r = (t - c.tSub - 0.1) / 0.6;
    hud.strokeStyle = `rgba(255,255,255,${1 - r})`; hud.lineWidth = 5;
    hud.beginPath(); hud.roundRect(-l / 2 - 26 * r, -h / 2 - 26 * r, l + 52 * r, h + 52 * r, h / 2 + 26 * r); hud.stroke();
  }
  hud.restore();
  faiscas(0, 0, t - c.tLike, '#3d7fe6');
  if (gostou && t < c.tLike + 1.1) { const s = t - c.tLike; hud.save(); hud.globalAlpha *= 1 - s / 1.1; contornado('+1', 70, -70 - s * 70, '800 48px Montserrat', '#7fb4ff', 'center', 8); hud.restore(); }
  // O sino entra ao lado quando o botão passa a inscrito.
  if (inscrito) {
    const u = clamp((t - c.tSub - 0.1) / 0.3), m2 = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
    hud.save(); hud.translate(300, 0); hud.scale(1.25 * m2, 1.25 * m2); sino2d(0, 0, (t - c.tSub - 0.25) / 1.0); hud.restore();
    faiscas(300, 0, t - c.tSub - 0.15, '#ffcb45', 8, 60);
  }
  // Mão: entra por baixo, toca no like, desliza para o subscribe, toca e sai.
  const alvoLike = [10, 18], alvoSub = [90, 20];
  let mx, my, toque = 0;
  if (t < c.tLike) { const v = smoother((t - t0) / Math.max(0.3, c.tLike - t0 - 0.05)); mx = lerp(260, alvoLike[0], v); my = lerp(260, alvoLike[1], v); }
  else if (t < ms) { mx = alvoLike[0]; my = alvoLike[1] + 14 * smoother((t - c.tLike) / 0.3); toque = Math.max(0, 1 - (t - c.tLike) / 0.18); }
  else if (t < c.tSub + 0.1) { const v = smoother((t - ms) / Math.max(0.15, c.tSub + 0.1 - ms)); mx = lerp(alvoLike[0], alvoSub[0], v); my = lerp(alvoLike[1] + 14, alvoSub[1], v); }
  else { const v = smoother((t - c.tSub - 0.35) / 0.5); mx = lerp(alvoSub[0], 320, v); my = lerp(alvoSub[1], 280, v); toque = Math.max(0, 1 - (t - c.tSub - 0.1) / 0.18); }
  if (t < c.tSub + 0.9) mao2d(mx, my, toque);
  hud.restore();
}
