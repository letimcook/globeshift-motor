// Globo do DY01 (Daily, 9:16): mundo inteiro Blue Marble 8192 px; sem texturas regionais.
const W = 1080, H = 1920, M = 72;
const gl = document.getElementById('gl').getContext('webgl2', { preserveDrawingBuffer: true, antialias: true });
const hud = document.getElementById('hud').getContext('2d');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const smoother = (v) => { const u = clamp(v); return u * u * u * (u * (6 * u - 15) + 10); };
const outExpo = (v) => { const u = clamp(v); return u >= 1 ? 1 : 1 - 2 ** (-9 * u); };
const janela = (t, de, ate, fade = 0.45) => clamp((t - de) / fade) * (ate == null ? 1 : clamp((ate - t) / fade));

const FRAG = `#version 300 es
precision highp float;
out vec4 C;
uniform vec2 uRes, uCenter;
uniform float uR, uLado, uFc, uMono, uBase;
uniform vec4 uBoxA, uBoxB;
uniform mat3 uRot;
uniform sampler2D uEarth, uAus, uMask, uFcTex;
const float PI = 3.14159265;

void main() {
  vec2 p = (gl_FragCoord.xy - uCenter) / uR;
  float d2 = dot(p, p);
  vec3 bg = mix(vec3(0.010, 0.022, 0.044), vec3(0.003, 0.006, 0.014), clamp(length(gl_FragCoord.xy - uRes * 0.5) / uRes.y, 0.0, 1.0));
  bg *= uBase;
  float dist = sqrt(d2);
  if (d2 >= 1.0) {
    float halo = exp(-(dist - 1.0) * 16.0) * 0.55 + exp(-(dist - 1.0) * 4.5) * 0.08;
    C = vec4(bg + vec3(0.20, 0.46, 0.95) * halo * uBase, 1.0);
    return;
  }
  float z = sqrt(1.0 - d2);
  vec3 w = uRot * vec3(p, z);
  float lat = asin(clamp(w.y, -1.0, 1.0)) * 180.0 / PI, lon = atan(w.x, w.z) * 180.0 / PI;
  vec3 e = texture(uEarth, vec2(lon / 360.0 + 0.5, 0.5 - lat / 180.0)).rgb;
  // V33: Ásia do Sul em alta resolução (NASA Blue Marble, 25–95°E, 0–45°N), com a borda dissolvida no resto do planeta.
  vec2 ua = vec2((lon - uBoxA.x) / uBoxA.z, (uBoxA.y - lat) / uBoxA.w);
  float ea = smoothstep(0.0, 0.04, ua.x) * smoothstep(1.0, 0.96, ua.x) * smoothstep(0.0, 0.05, ua.y) * smoothstep(1.0, 0.95, ua.y);
  vec3 ca = texture(uAus, ua).rgb;
  float terraBase = smoothstep(0.03, 0.10, e.r + e.g * 0.35 - e.b * 0.55);   // máscara de terra limpa (Blue Marble), sem as faixas do Sentinel no mar
  if (uBoxA.z > 0.0) { float ta = smoothstep(0.015, 0.075, ca.r + ca.g * 0.35 - ca.b * 0.55); vec3 cd = mix(vec3(dot(ca, vec3(0.3, 0.59, 0.11))), ca, 0.72) * 0.74; e = mix(e, cd, ea * ta * terraBase * smoothstep(2600.0, 5200.0, uR)); }   // 9 Dez: pormenor regional escurecido e dessaturado (§4)
  float terra = smoothstep(0.015, 0.075, e.r + e.g * 0.35 - e.b * 0.55);
  vec3 col = mix(vec3(0.012, 0.045, 0.098) + e * vec3(0.20, 0.34, 0.50), pow(e, vec3(0.86)) * vec3(1.14, 1.07, 0.98), terra);
  // Os dois lados da vedação.
  if (false) {
    float m = texture(uMask, ua).r;
    float l = dot(col, vec3(0.3, 0.59, 0.11));
    vec3 fria = vec3(0.30, 0.68, 0.92) * (0.42 + l * 1.5), quente = vec3(0.95, 0.55, 0.20) * (0.42 + l * 1.5);
    col = mix(col, m > 0.5 ? fria : quente, uLado * terra * 0.62 * ea);
  }
  // V32: sudeste da Polónia em detalhe (Sentinel-2 cloudless 2016, 20.5–25.5°E, 49–52°N), só quando a câmara está perto.
  vec2 uf = vec2((lon - uBoxB.x) / uBoxB.z, (uBoxB.y - lat) / uBoxB.w);
  float ef = smoothstep(0.0, 0.08, uf.x) * smoothstep(1.0, 0.92, uf.x) * smoothstep(0.0, 0.08, uf.y) * smoothstep(1.0, 0.92, uf.y) * smoothstep(2600.0, 5200.0, uR) * step(0.001, uBoxB.z);
  if (ef > 0.001) { vec3 dt = texture(uFcTex, uf).rgb; float td = smoothstep(0.015, 0.075, dt.r + dt.g * 0.35 - dt.b * 0.55); vec3 dd = pow(dt, vec3(1.08)); dd = mix(vec3(dot(dd, vec3(0.3, 0.59, 0.11))), dd, 0.72) * vec3(0.80, 0.78, 0.76); col = mix(col, dd, ef * td * terraBase); }   // 9 Dez: pormenor escurecido e dessaturado (§4), o deserto já não fica a brilhar
  col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.90, 0.88) * 0.55, uMono);
  float fat = uR > 3000.0 ? 1.0 : mix(0.30, 1.08, pow(z, 0.62));
  col *= fat;
  col += vec3(0.18, 0.42, 0.95) * pow(1.0 - z, 3.2) * 0.55 * smoothstep(3000.0, 1500.0, uR);
  float borda = smoothstep(1.0, 1.0 - 3.0 / uR, dist);
  C = vec4(mix(bg, col, borda) * uBase, 1.0);
}`;
let U = {}, CFG = null, ROTA = null, fotos = {};
function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

async function bitmap(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`faltou ${url}`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}


function textura(unidade, img, nome, wrap) {
  gl.activeTexture(gl.TEXTURE0 + unidade);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U[nome], unidade);
}

window.init = async (cfg) => {
  CFG = cfg;
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['uRes', 'uCenter', 'uR', 'uRot', 'uBoxA', 'uBoxB', 'uLado', 'uFc', 'uMono', 'uBase', 'uEarth', 'uAus', 'uMask', 'uFcTex']) U[n] = gl.getUniformLocation(prog, n);
  textura(0, await bitmap('/dados/terra.jpg'), 'uEarth', true);
  textura(1, await bitmap('/dados/regiao.jpg'), 'uAus');
  textura(3, await bitmap('/dados/detalhe.jpg'), 'uFcTex');
  ESTADOS = await (await fetch('/dados/estados.json')).json();
  for (const p of [...CFG.pessoas, ...(CFG.pessoas2 ?? []), ...(CFG.telefones ?? []), ...(CFG.comparacoes ?? []).flatMap((c) => [{ src: c.a }, { src: c.b }]), ...(CFG.retratos ?? []), ...(CFG.janelasD ?? []).filter((j) => j.src)]) if (!fotos[p.src]) { const r = await fetch(`/dados/fotos/${p.src}`); fotos[p.src] = await createImageBitmap(await r.blob()); }
      ROTA = [[0, 0], [0, 0]];
  
  await carregarImagens(CFG.imagens ?? []);
  await carregarPecas(CFG.pecasImgs ?? []);
  await carregarBandeiras(CFG.bandeirasImgs ?? []);
  await Promise.all(['600 80px Cond', '300 80px Cond', '500 30px Sans', '500 24px Mono', '800 60px Montserrat', '700 44px Montserrat', '600 41px Serif', '900 172px Montserrat', '700 21px Mono'].map((f) => document.fonts.load(f)));
  return { pontos: ROTA.length };
};

function rotacao(lat, lon) {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return [cb, 0, -sb, -sa * sb, ca, -sa * cb, ca * sb, sa, ca * cb];
}

// 8 Dez: a câmara nunca pára. Sobre os pontos-chave corre uma deriva lenta e contínua (empurrão ±4 % e deslize
// lateral de ~18 px), igual em todas as camadas porque tudo se projecta com a mesma câmara.
function cameraEm(t) {
  const c = cameraBase(t);
  if (CFG.deriva === false) return c;
  const r = c.r * Math.exp(0.04 * Math.sin(t * 0.23));
  const dLon = (18 / Math.max(r, 1)) * 57.3 * Math.sin(t * 0.17), dLat = (10 / Math.max(r, 1)) * 57.3 * Math.sin(t * 0.13 + 1.1);
  return { ...c, r, lat: c.lat + dLat, lon: c.lon + dLon };
}

function cameraBase(t) {
  const K = CFG.camera;
  if (t <= K[0].t) return K[0];
  for (let i = 0; i < K.length - 1; i++) {
    if (t < K[i + 1].t) {
      const u = smoother((t - K[i].t) / (K[i + 1].t - K[i].t));
      return { lat: lerp(K[i].lat, K[i + 1].lat, u), lon: lerp(K[i].lon, K[i + 1].lon, u), r: Math.exp(lerp(Math.log(K[i].r), Math.log(K[i + 1].r), u)), cy: lerp(K[i].cy, K[i + 1].cy, u), cx: lerp(K[i].cx ?? W / 2, K[i + 1].cx ?? W / 2, u) };
    }
  }
  return K[K.length - 1];
}

function projetar(lat, lon, m, cam) {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  const v = [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
  return [(cam.cx ?? W / 2) + cam.r * (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]), cam.cy - cam.r * (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]), m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}


function texto(s, x, y, font, cor, align = 'left', esp = 0) {
  hud.font = font;
  hud.textAlign = align;
  hud.textBaseline = 'alphabetic';
  hud.fillStyle = cor;
  hud.letterSpacing = `${esp}px`;
  hud.fillText(s, x, y);
  hud.letterSpacing = '0px';
}

function linha(x0, y0, x1, y1, u = 1, cor = 'rgba(255,255,255,0.75)', larg = 1.5) {
  hud.strokeStyle = cor;
  hud.lineWidth = larg;
  hud.beginPath();
  hud.moveTo(x0, y0);
  hud.lineTo(lerp(x0, x1, u), lerp(y0, y1, u));
  hud.stroke();
}


function cabecalho(h, t) {
  const a = janela(t, h.de, h.ate, 0.22);
  if (a <= 0) return;
  hud.save();
  hud.globalAlpha = a;
  hud.shadowColor = 'rgba(0,0,0,0.85)';
  hud.shadowBlur = 14;
  if (h.rolo) h.data = `${Math.round(lerp(h.rolo[0], h.rolo[1], smoother((t - h.rolo[2]) / h.rolo[3]))).toLocaleString('en-US')} km`;
  if (h.estilo === 'pais') {                     // 10 Dez, ref. Mapvix: nome do país grande, branco, sombra forte, entra com ressalto
    const u = clamp((t - h.de) / 0.32), s = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
    hud.shadowBlur = 0; hud.translate(W / 2, 250); hud.scale(s, s);
    hud.shadowColor = 'rgba(0,0,0,0.9)'; hud.shadowBlur = 18; hud.shadowOffsetY = 4;
    contornado(h.data, 0, 0, '900 84px Montserrat', '#ffffff', 'center', 6);
    hud.restore(); return;
  }
  hud.shadowBlur = 0; if (h.data) contornado(h.data, W / 2, 262, '800 62px Montserrat', '#ffcb45', 'center', 11);
  if (h.frase) contornado(h.frase, W / 2, h.data ? 330 : 292, '700 46px Montserrat', '#ffffff', 'center', 10);
  hud.restore();
}

// Rótulo preso a um ponto do globo por uma linha fina.
function contornado(s, x, y, font, cor, al, larg) {
  hud.font = font; hud.textAlign = al; hud.textBaseline = 'alphabetic'; hud.lineJoin = 'round'; hud.lineWidth = larg; hud.strokeStyle = 'rgba(0,0,0,0.92)'; hud.strokeText(s, x, y); hud.fillStyle = cor; hud.fillText(s, x, y);
}

function rotulo(c, t, m, cam) {
  const a = clamp((t - c.de) / 0.12) * clamp((c.ate - t) / 0.3);
  if (a <= 0) return;
  const q = projetar(c.lat, c.lon, m, cam);
  if (q[2] < 0.12) return;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = '#ffffff';
  hud.beginPath();
  hud.arc(q[0], q[1], 7, 0, 7);
  hud.fill();
  hud.shadowColor = 'rgba(0,0,0,0.9)';
  hud.shadowBlur = 12;
  hud.shadowBlur = 0; if (c.acima) { hud.font = '800 54px Montserrat'; const lt = hud.measureText(c.txt).width; contornado(c.txt, clamp(q[0], 40 + lt / 2, W - 40 - lt / 2), q[1] - 52, '800 54px Montserrat', '#ffffff', 'center', 11); } else if (q[0] > W * 0.56) contornado(c.txt, q[0] - 24, q[1] + 18, '800 54px Montserrat', '#ffffff', 'right', 11); else contornado(c.txt, q[0] + 24, q[1] + 18, '800 54px Montserrat', '#ffffff', 'left', 11);
  hud.restore();
}

function nivelSemFim(chaves, t) {
  if (t <= chaves[0][0]) return chaves[0][1];
  return nivel(chaves, t);
}

function ponta(p, m, cam) {
  const q = projetar(p[0], p[1], m, cam);
  if (q[2] < 0.05) return;
  hud.save();
  hud.fillStyle = '#ffffff';
  hud.shadowColor = '#ffd27a';
  hud.shadowBlur = 26;
  hud.beginPath();
  hud.arc(q[0], q[1], 7, 0, Math.PI * 2);
  hud.fill();
  hud.restore();
}

// A vedação: linha fina com brilho, desenhada de uma ponta à outra.
function cerca(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.35);
  if (a <= 0) return;
  const n = ROTA.length;
  const u = c.keys ? nivelSemFim(c.keys, t) : 1;
  const de0 = c.parteDe ?? 0, ate0 = c.parteAte ?? 1;
  hud.save();
  hud.globalAlpha = a;
  hud.lineCap = 'round';
  hud.lineJoin = 'round';
  const faixa = (i0, i1, cor, larg) => {
    if (i1 <= i0) return;
    let abriu = false;
    hud.beginPath();
    for (let i = i0; i <= i1; i++) {
      const q = projetar(ROTA[i][0], ROTA[i][1], m, cam);
      if (q[2] < 0.04) { abriu = false; continue; }
      if (abriu) hud.lineTo(q[0], q[1]); else { hud.moveTo(q[0], q[1]); abriu = true; }
    }
    hud.strokeStyle = 'rgba(255,190,90,0.26)';
    hud.lineWidth = larg * 4.5;
    hud.stroke();
    hud.strokeStyle = cor;
    hud.lineWidth = larg;
    hud.stroke();
  };
  const cor = c.cor ?? '#ffd27a', larg = c.larg ?? 3.6;
  if (c.gaps) {
    // Pedaços soltos que crescem até se tocarem.
    const g = clamp(nivelSemFim(c.gaps, t)), pedacos = 9;
    for (let k = 0; k < pedacos; k++) {
      const meio = ((k + 0.5) / pedacos) * (n - 1), metade = ((1 - g) * 0.34 + g * 0.5) * ((n - 1) / pedacos);
      const nasce = clamp((t - c.de - k * 0.12) / 0.35);
      if (nasce > 0) faixa(Math.max(0, Math.round(meio - metade * nasce)), Math.min(n - 1, Math.round(meio + metade * nasce)), g >= 0.999 ? cor : '#ff8a52', larg);
    }
  } else if (c.inverso) {
    const i0 = Math.round(lerp(n - 1, 0, u));
    faixa(i0, n - 1, cor, larg);
    if (u < 0.999) ponta(ROTA[i0], m, cam);
  } else {
    const i0 = Math.round(de0 * (n - 1)), i1 = Math.round(lerp(de0, ate0, u) * (n - 1));
    faixa(i0, i1, cor, larg);
    if (u < 0.999) ponta(ROTA[i1], m, cam);
  }
  hud.restore();
}

// Arco de círculo máximo para a comparação de distâncias.
function arcoGeo(c, t, m, cam) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const para = (la, lo) => { const r = Math.PI / 180; return [Math.cos(la * r) * Math.sin(lo * r), Math.sin(la * r), Math.cos(la * r) * Math.cos(lo * r)]; };
  const A = para(c.a[0], c.a[1]), B = para(c.b[0], c.b[1]);
  const om = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
  const u = smoother((t - c.sobe) / c.dur);
  hud.save();
  hud.globalAlpha = a;
  hud.beginPath();
  let ini = false;
  for (let k = 0; k <= 80 * u; k++) {
    const s = k / 80, sa = Math.sin((1 - s) * om) / Math.sin(om), sb = Math.sin(s * om) / Math.sin(om);
    const v = [sa * A[0] + sb * B[0], sa * A[1] + sb * B[1], sa * A[2] + sb * B[2]];
    const q = [(cam.cx ?? W / 2) + cam.r * (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]), cam.cy - cam.r * (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]), m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
    if (q[2] < 0.03) { ini = false; continue; }
    if (ini) hud.lineTo(q[0], q[1]); else { hud.moveTo(q[0], q[1]); ini = true; }
  }
  hud.lineCap = 'round';
  if (c.fino) {
    hud.setLineDash([16, 12]);
    hud.strokeStyle = 'rgba(255,255,255,0.9)';
    hud.lineWidth = 2.6;
    hud.stroke();
    hud.restore();
    return;
  }
  hud.strokeStyle = 'rgba(255,190,90,0.26)';
  hud.lineWidth = 16;
  hud.stroke();
  hud.strokeStyle = '#ffd27a';
  hud.lineWidth = 3.6;
  hud.stroke();
  hud.restore();
}

// Fotografia com moldura fina, aproximação lenta e título.
function foto(f, t) {
  const a = janela(t, f.de, f.ate, 0.3);
  if (a <= 0) return;
  const im = fotos[f.src], u = clamp((t - f.de) / (f.ate - f.de));
  const z = lerp(f.z0 ?? 1, f.z1 ?? 1.08, u);
  let sw = im.width / z, sh = (sw * f.h) / f.w;
  if (sh > im.height / z) { sh = im.height / z; sw = (sh * f.w) / f.h; }
  const sx = clamp(im.width * (f.cx ?? 0.5) - sw / 2, 0, im.width - sw), sy = clamp(im.height * (f.cy ?? 0.5) - sh / 2, 0, im.height - sh);
  const dy = (1 - outExpo((t - f.de) / 0.6)) * 26;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(3,8,16,0.78)';
  hud.fillRect(f.x - 12, f.y - 12 + dy, f.w + 24, f.h + 24);
  hud.drawImage(im, sx, sy, sw, sh, f.x, f.y + dy, f.w, f.h);
  hud.strokeStyle = 'rgba(255,255,255,0.55)';
  hud.lineWidth = 1.5;
  hud.strokeRect(f.x, f.y + dy, f.w, f.h);
  if (f.titulo) {
    hud.font = '600 54px Cond';
    hud.fillStyle = 'rgba(3,8,16,0.68)';
    hud.fillRect(f.x, f.y + f.h - 84 + dy, hud.measureText(f.titulo).width + 44, 84);
    texto(f.titulo, f.x + 22, f.y + f.h - 24 + dy, '600 54px Cond', '#ffffff');
  }
  hud.restore();
}

// A cadeia: cada elo surge com a palavra e diz para onde vai.
function cadeia(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const y0 = 1090, alt = 96;
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(3,8,16,0.78)';
  hud.fillRect(M, y0 - 60, W - 2 * M, 60 + alt * c.elos.length + 12);
  texto(c.titulo, M + 26, y0 - 18, '500 21px Mono', 'rgba(230,238,248,0.72)', 'left', 1.6);
  c.elos.forEach((e, i) => {
    const u = outExpo((t - e.de) / 0.45);
    if (u <= 0 || t < e.de) return;
    const y = y0 + i * alt;
    hud.save();
    hud.globalAlpha *= u;
    linha(M + 26, y + 4, W - M - 26, y + 4, 1, 'rgba(255,255,255,0.16)');
    texto(e.txt, M + 26, y + 72, '600 62px Cond', '#ffffff');
    const cor = e.sobe ? '#ffb36b' : '#8fdfff', x = W - M - 56, yy = y + 52, d = e.sobe ? -1 : 1;
    texto(e.dir, x - 44, y + 68, '600 44px Cond', cor, 'right', 0.8);
    hud.fillStyle = cor;
    hud.beginPath();
    hud.moveTo(x, yy + d * 20);
    hud.lineTo(x - 22, yy - d * 16);
    hud.lineTo(x + 22, yy - d * 16);
    hud.closePath();
    hud.fill();
    hud.restore();
  });
  hud.restore();
}

// Régua de progresso da reconstrução.
function regua(c, t) {
  const a = janela(t, c.de, c.ate, 0.3);
  if (a <= 0) return;
  const x = M + 26, y = 1290, l = W - 2 * M - 52, u = smoother((t - c.de) / 1.6);
  hud.save();
  hud.globalAlpha = a;
  hud.fillStyle = 'rgba(3,8,16,0.78)';
  hud.fillRect(M, y - 104, W - 2 * M, 190);
  texto(c.titulo, x, y - 64, '500 21px Mono', 'rgba(230,238,248,0.72)', 'left', 1.2);
  hud.fillStyle = 'rgba(255,255,255,0.18)';
  hud.fillRect(x, y - 18, l, 12);
  hud.fillStyle = '#ffd27a';
  hud.fillRect(x, y - 18, l * (c.valor / c.total) * u, 12);
  texto(`${Math.round(c.valor * u).toLocaleString('en-US')} KM`, x, y + 56, '600 60px Cond', '#ffffff');
  texto(`OF ${c.total.toLocaleString('en-US')} KM PLANNED`, x + l, y + 50, '500 22px Mono', 'rgba(230,238,248,0.8)', 'right', 1.2);
  hud.restore();
}

function nivel(chaves, t) {
  for (let i = 0; i < chaves.length - 1; i++) {
    if (t <= chaves[i + 1][0]) return lerp(chaves[i][1], chaves[i + 1][1], smooth((t - chaves[i][0]) / Math.max(0.001, chaves[i + 1][0] - chaves[i][0])));
  }
  return chaves[chaves.length - 1][1];
}


window.draw = (t) => {
  const cam = cameraEm(t);
  const m = rotacao(cam.lat, cam.lon);
  gl.viewport(0, 0, W, H);
  gl.uniform2f(U.uRes, W, H);
  gl.uniform2f(U.uCenter, cam.cx ?? W / 2, H - cam.cy);
  gl.uniform1f(U.uR, cam.r);
  gl.uniform1f(U.uLado, nivel(CFG.lado, t));
  gl.uniform1f(U.uFc, nivel(CFG.fc, t));
  gl.uniform1f(U.uMono, nivel(CFG.mono, t));
  gl.uniform1f(U.uBase, nivel(CFG.base, t));
  gl.uniformMatrix3fv(U.uRot, false, m);
  const bx = CFG.detalhes ?? [];
  gl.uniform4f(U.uBoxA, ...(bx[0] ?? [0, 0, 0, 0]));
  gl.uniform4f(U.uBoxB, ...(bx[1] ?? [0, 0, 0, 0]));
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  hud.clearRect(0, 0, W, H);
  estados(t, m, cam);
  dailyMapa(t, m, cam);
  for (const c of CFG.numeros ?? []) numero(c, t, m, cam);
  for (const c of CFG.fluxos) fluxo(c, t, m, cam);
  for (const c of CFG.linhas) linhaB(c, t, m, cam);
  for (const c of CFG.cercas) cerca(c, t, m, cam);
  for (const c of CFG.arcosGeo) arcoGeo(c, t, m, cam);
  camada32(t, m, cam);
  dailyMapaCima(t, m, cam);
  for (const c of CFG.trofeus ?? []) if (c.hex) trofeus(c, t, m, cam);   // 11 Dez: selos da ref. Aljaz Fink ficam SEMPRE por cima do país
  const v = hud.createLinearGradient(0, 0, 0, 420);
  v.addColorStop(0, 'rgba(2,5,11,0.86)');
  v.addColorStop(1, 'rgba(2,5,11,0)');
  hud.fillStyle = v;
  hud.fillRect(0, 0, W, 420);
  const v2 = hud.createLinearGradient(0, 1300, 0, H);
  v2.addColorStop(0, 'rgba(2,5,11,0)');
  v2.addColorStop(0.42, 'rgba(2,5,11,0.97)');
  hud.fillStyle = v2;
  hud.fillRect(0, 1300, W, H - 1300);
    for (const s of [...CFG.miniaturas].sort((a, b) => (a.ordem ?? a.caminho[0][1] * -1) - (b.ordem ?? b.caminho[0][1] * -1))) miniatura(s, t, m, cam);
  for (const s of CFG.simbolos) simbolo(s, t, m, cam);
  for (const c of CFG.cadeias) cadeia(c, t);
  for (const c of CFG.reguas) regua(c, t);
  for (const c of CFG.rotulos) rotulo(c, t, m, cam);
  for (const c of CFG.curvas) curva(c, t);
  for (const c of CFG.votos) votos(c, t);
  for (const c of CFG.barras) dois_tercos(c, t);
  for (const p of CFG.pessoas) pessoa(p, t);
  for (const c of CFG.comparacoes ?? []) comparacao(c, t);
  for (const c of CFG.hemiciclos ?? []) hemiciclo(c, t);
  for (const c of CFG.barras16 ?? []) barra16(c, t);
  for (const c of CFG.cronologias ?? []) cronologia(c, t);
  for (const c of CFG.grelhas ?? []) grelha(c, t);
  for (const c of CFG.icones ?? []) icone(c, t);
  for (const c of CFG.chips ?? []) chip(c, t);
  for (const c of CFG.filas ?? []) fila(c, t);
  for (const c of CFG.telefones ?? []) telefone(c, t);
  for (const c of CFG.contadores ?? []) contador(c, t);
  for (const c of CFG.ecrasfinais ?? []) ecrafinal(c, t);
  for (const c of CFG.apelos ?? []) apelo(c, t);
  for (const c of CFG.apelos2 ?? []) apelo2(c, t);
  for (const h of CFG.cabecalhos) cabecalho(h, t);
  dailyHud(t);
  for (const c of CFG.legendas) {
    if (t >= c.de && t < c.ate) {
      hud.save();
      hud.globalAlpha = clamp((t - c.de) / 0.14) * clamp((c.ate - t) / 0.14);
      hud.shadowColor = 'rgba(0,0,0,0.9)';
      hud.shadowBlur = 16;
      hud.shadowBlur = 0; contornado(c.txt, W / 2, 1490, '800 44px Montserrat', '#ffffff', 'center', 9);
      hud.restore();
    }
  }
  const fonte = CFG.creditos.filter((c) => c.de <= t).at(-1);
  if (fonte) texto(fonte.txt, W / 2, CFG.ctaFixo ? 1866 : 1752, '500 20px Montserrat', 'rgba(255,255,255,0.6)', 'center');
  const fim = clamp((t - CFG.apagaDe) / (CFG.dur - CFG.apagaDe - 0.05));
  if (fim > 0) {
    hud.fillStyle = `rgba(2,4,9,${smooth(fim)})`;
    hud.fillRect(0, 0, W, H);
  }
};

window.pronto = true;
