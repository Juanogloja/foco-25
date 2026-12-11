'use strict';
/* Foco 25 · Juano Labs · @diegx_xd_gl */
const $ = id => document.getElementById(id);
const PRESETS = { 'Pomodoro 25/5': [25, 5, 15], 'Profundo 50/10': [50, 10, 20], 'Flow 90/20': [90, 20, 30], 'Rápido 15/3': [15, 3, 10] };
const C = 2 * Math.PI * 88;
let preset = 'Pomodoro 25/5', fase = 'foco', ciclo = 0, total = 25 * 60, restante = total, fin = 0, corriendo = false, timer;

/* ---------- presets ---------- */
$('presets').replaceChildren(...Object.keys(PRESETS).map(k => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = k; b.setAttribute('aria-pressed', String(k === preset));
  b.onclick = () => { if (corriendo) return JL.toast('Pausa primero para cambiar'); preset = k; $('presets').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); ciclo = 0; ponerFase('foco'); };
  return b;
}));

function ponerFase(f) {
  fase = f; const [a, b, c] = PRESETS[preset];
  total = (f === 'foco' ? a : f === 'corto' ? b : c) * 60; restante = total;
  $('fase').textContent = f === 'foco' ? 'Foco' : f === 'corto' ? 'Descanso corto ☕' : 'Descanso largo 🌿';
  pintar();
}
const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function pintar() {
  $('tiempo').textContent = fmt(Math.ceil(restante));
  $('arco').style.strokeDasharray = C; $('arco').style.strokeDashoffset = C * (1 - restante / total);
  document.title = (corriendo ? fmt(Math.ceil(restante)) + ' · ' : '') + 'Foco 25 · Juano Labs';
  $('dots').replaceChildren(...Array.from({ length: 4 }, (_, i) => { const d = document.createElement('i'); if (i < ciclo % 4 || (ciclo && ciclo % 4 === 0 && fase !== 'foco')) d.classList.add('on'); return d; }));
}

function iniciar() {
  if (corriendo) return pausar();
  corriendo = true; fin = Date.now() + restante * 1000;
  $('iniciar').textContent = '⏸ Pausa'; document.body.classList.add('focus-on');
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  if (sonido !== 'Silencio') arrancarAmbiente();
  timer = setInterval(tick, 250); tick();
}
function pausar() { corriendo = false; clearInterval(timer); $('iniciar').textContent = '▶ Seguir'; document.body.classList.remove('focus-on'); pintar(); }
function tick() {
  restante = Math.max(0, (fin - Date.now()) / 1000); pintar();
  if (restante <= 0) terminarFase();
}
function terminarFase() {
  clearInterval(timer); corriendo = false; campana();
  if (fase === 'foco') {
    ciclo++; registrar(Math.round(total / 60));
    JL.confetti(70);
    avisar('¡Sesión completada! 🎉', 'Tómate un descanso.');
    ponerFase(ciclo % 4 === 0 ? 'largo' : 'corto');
  } else { avisar('Descanso terminado', '¡A enfocarse otra vez! 💪'); ponerFase('foco'); }
  $('iniciar').textContent = '▶ Empezar'; document.body.classList.remove('focus-on');
  iniciar();
}
function avisar(t, b) { JL.toast(t + ' ' + b); try { if (Notification.permission === 'granted' && document.hidden) new Notification(t, { body: b }); } catch {} }
function reset() { pausar(); ciclo = 0; ponerFase('foco'); $('iniciar').textContent = '▶ Empezar'; }

$('iniciar').onclick = iniciar;
$('reset').onclick = reset;
$('saltar').onclick = () => { const r = corriendo; pausar(); restante = 0; fin = Date.now(); if (fase === 'foco') { ciclo++; ponerFase(ciclo % 4 === 0 ? 'largo' : 'corto'); } else ponerFase('foco'); $('iniciar').textContent = '▶ Empezar'; if (r) iniciar(); };
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space') { e.preventDefault(); iniciar(); }
  if (e.key === 'r') reset();
  if (e.key === 's') $('saltar').click();
});

/* ---------- audio ---------- */
let ac, nodo, ganancia, sonido = 'Silencio';
const SONIDOS = ['Silencio', '🌧️ Lluvia', '🟤 Ruido marrón', '🌸 Ruido rosa'];
function audio() { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; }
function ruido(tipo) {
  const a = audio(), len = a.sampleRate * 4, buf = a.createBuffer(2, len, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (tipo === 'marron') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      else if (tipo === 'rosa') { b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * .1848) * .11; }
      else { last = .7 * last + .3 * w; d[i] = last * .5 + (Math.random() < .0009 ? (Math.random() - .5) * 1.6 : 0); }
    }
  }
  return buf;
}
function arrancarAmbiente() {
  pararAmbiente(); if (sonido === 'Silencio') return;
  const a = audio(), src = a.createBufferSource();
  src.buffer = ruido(sonido.includes('marrón') ? 'marron' : sonido.includes('rosa') ? 'rosa' : 'lluvia'); src.loop = true;
  ganancia = a.createGain(); ganancia.gain.value = $('vol').value / 100 * .6;
  let salida = src;
  if (sonido.includes('Lluvia')) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; src.connect(f); salida = f; }
  salida.connect(ganancia).connect(a.destination); src.start(); nodo = src;
}
function pararAmbiente() { if (nodo) { try { nodo.stop(); } catch {} nodo = null; } }
$('sonidos').replaceChildren(...SONIDOS.map(s => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = s; b.setAttribute('aria-pressed', String(s === sonido));
  b.onclick = () => { sonido = s; $('sonidos').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (s === 'Silencio') pararAmbiente(); else arrancarAmbiente(); };
  return b;
}));
$('vol').oninput = e => { if (ganancia) ganancia.gain.value = e.target.value / 100 * .6; };
function campana() {
  try {
    const a = audio(), t = a.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .16); g.gain.exponentialRampToValueAtTime(.3, t + i * .16 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .16 + 1.4); o.connect(g).connect(a.destination); o.start(t + i * .16); o.stop(t + i * .16 + 1.5); });
  } catch {}
}

/* ---------- estadísticas ---------- */
const LS = 'foco25-stats';
const hoyKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const datos = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
function registrar(min) { const d = datos(), k = hoyKey(); d[k] = d[k] || { m: 0, s: 0 }; d[k].m += min; d[k].s++; localStorage.setItem(LS, JSON.stringify(d)); stats(); }
function racha(d) { let n = 0; const f = new Date(); if (!d[hoyKey(f)]) f.setDate(f.getDate() - 1); while (d[hoyKey(f)]) { n++; f.setDate(f.getDate() - 1); } return n; }
const hm = m => (m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '') : m + 'm');
function stats() {
  const d = datos(), h = d[hoyKey()] || { m: 0, s: 0 };
  $('hoy').textContent = hm(h.m); $('sesiones').textContent = h.s; $('racha').textContent = racha(d) + '🔥';
  const dias = Array.from({ length: 7 }, (_, i) => { const f = new Date(); f.setDate(f.getDate() - 6 + i); return [f, (d[hoyKey(f)] || { m: 0 }).m]; });
  const max = Math.max(30, ...dias.map(x => x[1]));
  $('semana').replaceChildren(...dias.map(([f, m]) => {
    const w = document.createElement('div'), i = document.createElement('i'), s = document.createElement('span');
    i.style.height = Math.max(4, m / max * 80) + 'px'; i.title = hm(m); s.textContent = 'DLMMJVS'[f.getDay()]; w.append(i, s); return w;
  }));
}
$('historia').onclick = () => {
  const d = datos(), h = d[hoyKey()] || { m: 0, s: 0 };
  const c = JL.storyCard({ kicker: 'Foco 25 · hoy', emoji: h.m >= 120 ? '🧠' : h.m ? '🔥' : '⏱️', title: h.m ? 'Hoy me enfoqué' : 'Hoy empiezo a enfocarme', value: hm(h.m || 0) || '0m',
    sub: h.s + ' sesiones · racha de ' + racha(d) + ' días' + ($('tarea').value.trim() ? ' · ' + $('tarea').value.trim() : '') });
  JL.shareImage(c, 'foco25-hoy.png', 'Mi foco de hoy');
};

ponerFase('foco'); stats();
