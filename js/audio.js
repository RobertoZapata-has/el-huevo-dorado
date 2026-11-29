/* El Huevo Dorado — audio sintetizado (mismo motor y temas que El Huevo Violeta) */
'use strict';
const SV = { mute: false };
let AC = null, master = null;
function audioOn() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.45; master.connect(AC.destination); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume().then(() => { if (M.want) { M.th = null; playMusic(M.want); } }).catch(() => {});
  if (AC && M.want && (!M.th || M.th !== THEMES[M.want])) playMusic(M.want);
}
function tone(f, dur, type = 'square', vol = 0.08, slide = 0, delay = 0) {
  if (!AC || SV.mute) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function nb() { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function noise(dur, vol, freq = 1000, delay = 0) {
  if (!AC || SV.mute) return;
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = nb(); s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const SFX = {
  jump() { tone(300, 0.14, 'square', 0.04, 380); },
  land() { tone(120, 0.05, 'triangle', 0.05); },
  beam() { tone(880, 0.16, 'sine', 0.06, 900); tone(1320, 0.12, 'triangle', 0.03, -600, 0.02); },
  sling() { tone(220, 0.08, 'triangle', 0.07, 300); noise(0.05, 0.05, 3000); },
  empty() { tone(160, 0.06, 'square', 0.04); },
  hit() { tone(240, 0.06, 'square', 0.05, -100); },
  shrink() { [1200, 900, 700, 500].forEach((f, i) => tone(f, 0.08, 'sine', 0.05, -100, i * 0.05)); },
  coin() { tone(1320, 0.05, 'square', 0.035); tone(1760, 0.08, 'square', 0.035, 0, 0.05); },
  pick() { [660, 880, 1100].forEach((f, i) => tone(f, 0.07, 'square', 0.04, 0, i * 0.05)); },
  fig() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.1, 'triangle', 0.07, 0, i * 0.07)); },
  hurt() { tone(400, 0.3, 'sawtooth', 0.06, -300); },
  splash() { noise(0.4, 0.2, 1800); tone(300, 0.2, 'sine', 0.05, -200); },
  boom() { noise(0.4, 0.22, 1200); tone(100, 0.3, 'triangle', 0.12, -50); },
  geyser() { noise(0.9, 0.2, 2500); },
  bichi() { tone(1500, 0.05, 'square', 0.03); tone(1900, 0.05, 'square', 0.03, 0, 0.07); tone(1500, 0.05, 'square', 0.03, 0, 0.14); },
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.14, 'square', 0.05, 0, i * 0.11)); },
  tunnel() { for (let i = 0; i < 3; i++) tone(700, 0.12, 'square', 0.05, 0, i * 0.22); },
};

/* ---------- Música (sintetizada, misma familia que Puelche) ---------- */
function seeded(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const PENTA = { min: [0, 3, 5, 7, 10, 12, 15, 17], maj: [0, 2, 4, 7, 9, 12, 14, 16] };
/* Temas compuestos a mano. Cada palabra es una corchea: C5, F#4, «.» silencio, «-» sigue sonando la nota anterior */
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function tune(str) {
  const ev = []; let last = null;
  for (const tk of str.split(/[\s|]+/).filter(Boolean)) {
    if (tk === '-') { if (last) last.d += 2; ev.push(null, null); continue; }
    if (tk === '.') { last = null; ev.push(null, null); continue; }
    const m = tk.match(/^([A-G])(#|b)?(\d)$/);
    last = { n: 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), d: 2 }; ev.push(last, null);
  }
  return ev;
}
// Tema de Chispa: aventurero, en do mayor. A (8 compases) + B (8 compases)
const CHISPA = tune(`
  C5 - G4 C5 E5 - D5 C5 | A4 - - C5 E5 - D5 C5 | F5 - E5 D5 C5 - A4 C5 | D5 - - - G4 . B4 D5 |
  C5 - G4 C5 E5 - G5 - | A5 - G5 E5 C5 - E5 G5 | F5 E5 D5 C5 D5 - E5 F5 | E5 - D5 - C5 - . . |
  A5 - G5 F5 E5 - C5 - | D5 - E5 F5 G5 - - - | E5 - D5 E5 G5 - E5 D5 | C5 - - - A4 . C5 E5 |
  F5 - - E5 D5 - C5 D5 | E5 - - D5 C5 - B4 - | A4 C5 F5 A5 G5 - F5 E5 | D5 - - - G4 - B4 D5 |`);
const CH_PROG = [0, -3, 5, 7, 0, -3, 5, 0, 5, 7, 4, -3, 5, 7, 5, 7], CH_Q = 'M m M M M m M M M M m m M M M M'.split(' ');
// la misma melodía en menor, para la bodega y la colmena
const CH_PROGm = [0, -4, 5, 7, 0, -4, 5, 0, 5, 7, 3, -4, 5, 7, 5, 7], CH_Qm = 'm M m M m M m m m M M M m M m M'.split(' ');
// Tema de la Princesa: amenazante, en la menor
const PRINCESA = tune(`
  A4 - C5 - E5 D#5 E5 - | A5 - G5 F5 E5 - - - | F5 - E5 - D5 - C5 - | B4 - G#4 - E4 - - - |
  A4 C5 E5 A5 G#5 - E5 - | F5 - E5 D5 C5 - A4 - | B4 C5 D5 E5 F5 E5 D5 B4 | A4 - - - E4 - A4 - |`);
const PR_PROG = [0, 0, -4, 7, 0, 5, 7, 0], PR_Q = 'm m M M m m M m'.split(' ');
const CHM = { mel: CHISPA, prog: CH_PROG, q: CH_Q }, CHm = { mel: CHISPA, prog: CH_PROGm, q: CH_Qm, minor: 1 }, PRI = { mel: PRINCESA, prog: PR_PROG, q: PR_Q };
const TH = o => Object.assign({ bass: 'x...x...x...x...', kick: '................', snare: '................', hat: 0, lead: 'square', tr: 0 }, o);
const DR1 = { kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 1 };
const THEMES = {
  menu: TH({ ...CHM, root: 43, tr: -5, bpm: 104, bass: 'x.......x...x...', kick: 'x.......x.......', lead: 'triangle' }),
  l1: TH({ ...CHM, ...DR1, root: 48, bpm: 144, bass: 'x.ox.ox.x.ox.oxo' }),
  l2: TH({ ...CHm, root: 45, tr: -3, bpm: 108, bass: 'x.....x.x.......', kick: 'x.......x.......', snare: '....x.......x...', lead: 'triangle' }),
  l3: TH({ ...CHM, ...DR1, root: 50, tr: 2, bpm: 136, bass: 'x..x..x.x..x.o.o', echo: 1 }),
  l4: TH({ ...CHM, ...DR1, root: 52, tr: 4, bpm: 152, bass: 'x.xox.xox.xox.xo' }),
  l5: TH({ ...CHM, ...DR1, root: 46, tr: -2, bpm: 122, bass: 'x..x..x...x..x.o', lead: 'triangle', echo: 1 }),
  l6: TH({ ...CHm, ...DR1, root: 49, tr: 1, bpm: 154, bass: 'xoxoxoxoxoxoxoxo' }),
  boss: TH({ ...PRI, root: 45, bpm: 162, bass: 'xoxoxoxoxoxoxoxo', kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 1 }),
  epica: TH({ ...CHM, soft: 1, style: 'epic', root: 46, tr: -2, bpm: 84 }),
  oscuro: TH({ ...PRI, soft: 1, style: 'dark', root: 45, bpm: 58 }),
  final: TH({ ...CHM, soft: 1, style: 'final', root: 48, bpm: 76 }),
};

// Tema de Tito joven: heroico, en re menor (recuerdos de 2144)
const TITO = tune(`
  D5 - A4 D5 F5 - E5 D5 | C5 - A4 - F4 - A4 C5 | D5 - E5 F5 G5 - A5 - | E5 - - - A4 - C#5 E5 |
  F5 - E5 D5 C5 - A4 - | Bb4 - D5 F5 A5 - G5 F5 | E5 - D5 C#5 D5 - E5 - | D5 - - - . . A4 - |`);
const TI_PROG = [0, 3, -2, 7, 3, -4, 7, 0], TI_Q = 'm M M M M M M m'.split(' ');
THEMES.tito = TH({ mel: TITO, prog: TI_PROG, q: TI_Q, root: 50, bpm: 150, bass: 'x.ox.ox.x.ox.oxo', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 1, lead: 'square', echo: 1 });
THEMES.explora = TH({ mel: CHISPA, prog: CH_PROG, q: CH_Q, root: 50, tr: 2, bpm: 128, bass: 'x..x..x.x..x.o.o', kick: 'x.......x.......', snare: '....x.......x...', hat: 1, lead: 'triangle', echo: 1 });
THEMES.hangar = TH({ mel: CHISPA, prog: CH_PROG, q: CH_Q, root: 43, tr: -5, bpm: 100, bass: 'x.......x...x...', kick: 'x.......x.......', lead: 'triangle' });

function melAt(th, step) {
  const e = th.mel[step % th.mel.length]; if (!e) return null;
  let n = e.n + th.tr; if (th.minor) { const pc = e.n % 12; if (pc === 4 || pc === 9) n -= 1; }
  return { n, d: e.d };
}
const M = { th: null, want: null, step: 0, t: 0, iv: null, g: null };
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
function mv(f, t, dur, type, vol) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(M.g); o.start(t); o.stop(t + dur + 0.02); }
function mnoise(t, dur, vol, hp) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nb(); f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(M.g); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); }
function kick(t) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(M.g); o.start(t); o.stop(t + 0.18); }
function softBus() {
  if (M.sb) return M.sb;
  const g = AC.createGain(), lp = AC.createBiquadFilter(), d = AC.createDelay(1), fb = AC.createGain(), wet = AC.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 2200; lp.Q.value = 0.4; M.sbLP = lp; d.delayTime.value = 0.36; fb.gain.value = 0.35; wet.gain.value = 0.4;
  g.connect(lp); lp.connect(M.g); lp.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(M.g);
  return M.sb = g;
}
function sv(f, t, dur, type, vol, att, det, dest) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(0.0001, t + att, dur / 3); o.connect(g); g.connect(dest); o.start(t); o.stop(t + att + dur * 1.8); }
function timp(t, f, v) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); o.connect(g); g.connect(M.g); o.start(t); o.stop(t + 0.85); mnoise(t, 0.08, v * 0.25, 250); }
function thump(t, v) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(M.g); o.start(t); o.stop(t + 0.32); }
function playSoft(th, step, t, sp) {
  const bus = softBus(), bi = Math.floor(step / 16) % th.prog.length, s = step % 16, cr = th.root + th.prog[bi], L = sp * 16;
  const ch = { m: [0, 3, 7], M: [0, 4, 7], d: [0, 3, 6] }[(th.q || [])[bi] || (th.minor ? 'm' : 'M')];
  const m = th.mel[step % 64];
  if (s === 0) M.sbLP.frequency.setTargetAtTime(th.style === 'dark' ? 1000 : 2600, t, 0.4);
  if (th.style === 'dark') {
    if (s === 0) { sv(mf(cr - 24), t, L, 'sawtooth', 0.035, 1.4, -7, bus); sv(mf(cr - 24), t, L, 'sawtooth', 0.035, 1.4, 7, bus); sv(mf(cr - 12), t, L, 'sine', 0.16, 0.8, 0, bus); ch.forEach(n => sv(mf(cr + n), t, L, 'triangle', 0.022, 1.6, 0, bus)); }
    if (s === 0) thump(t, 0.32); if (s === 3) thump(t, 0.2);
    if (s === 8 && bi % 2 === 0) sv(mf(cr + 30), t, sp * 12, 'sine', 0.05, 0.01, 0, bus);
    if (m != null && s % 4 === 2) sv(mf(cr + 12 + m), t, sp * 8, 'sine', 0.045, 0.5, 0, bus);
    if (bi === 3 && s === 10) mnoise(t, 1.6, 0.08, 60);
    return;
  }
  if (s === 0) { ch.forEach(n => { sv(mf(cr + 12 + n), t, L, 'sawtooth', 0.015, 0.35, -8, bus); sv(mf(cr + 12 + n), t, L, 'sawtooth', 0.015, 0.35, 8, bus); }); sv(mf(cr - 12), t, L * 0.6, 'sine', 0.22, 0.05, 0, bus); }
  if (s % 2 === 0) sv(mf(cr + (s % 4 === 2 ? 7 : 0)), t, sp * 1.6, 'sawtooth', 0.032, 0.008, 0, bus);
  if (s === 0 || s === 6 || s === 10) ch.forEach(n => sv(mf(cr + 12 + n), t, sp * 2.5, 'sawtooth', 0.026, 0.02, 0, bus));
  if (s === 0 || s === 8) timp(t, mf(cr - 12), 0.4);
  if (th.style === 'epic' && bi === 3 && s >= 12) timp(t, mf(cr - 12), 0.22);
  if (m != null) { sv(mf(cr + 24 + m), t, sp * 3, 'sawtooth', 0.026, 0.03, 0, bus); sv(mf(cr + 24 + m), t, sp * 3, 'triangle', 0.06, 0.02, 0, bus); }
}
/* Orquesta de la historieta: cuerdas con vibrato, cornos, arpa, chelos, timbales y una sala con reverberación */
function orchBus() {
  if (M.ob) return M.ob;
  const g = AC.createGain(), lp = AC.createBiquadFilter(), dry = AC.createGain(), cv = AC.createConvolver(), wet = AC.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.3; dry.gain.value = 1.15; wet.gain.value = 0.8;
  const len = Math.floor(AC.sampleRate * 3.2), ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 200 ? i / 200 : 1); }
  cv.buffer = ir; g.connect(lp); lp.connect(dry); dry.connect(M.g); lp.connect(cv); cv.connect(wet); wet.connect(M.g);
  M.oLP = lp; return M.ob = g;
}
function ovoice(f, t, dur, o) {
  // o: {type, vol, att, rel, det, vib, cut, q, pan}
  const bus = orchBus(), osc = AC.createOscillator(), g = AC.createGain();
  osc.type = o.type || 'sawtooth'; osc.frequency.setValueAtTime(f, t); if (o.det) osc.detune.value = o.det;
  if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 4.6 + Math.random() * 0.8; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + Math.min(dur, 0.9)); l.connect(lg); lg.connect(osc.detune); l.start(t); l.stop(t + dur + (o.rel || 0.5) + 0.1); }
  let node = osc;
  if (o.cut) { const fl = AC.createBiquadFilter(); fl.type = o.bp ? 'bandpass' : 'lowpass'; fl.frequency.setValueAtTime(o.cut, t); fl.Q.value = o.q || 0.7; if (o.swell) fl.frequency.linearRampToValueAtTime(o.cut * o.swell, t + (o.att || 0.05) + dur * 0.5); node.connect(fl); node = fl; }
  const att = o.att || 0.02, rel = o.rel || 0.4, v = o.vol || 0.05;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att);
  if (o.pluck) g.gain.exponentialRampToValueAtTime(0.0001, t + att + dur);
  else { g.gain.setValueAtTime(v, t + att + Math.max(0, dur - att)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel); }
  node.connect(g);
  if (o.pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(bus); } else g.connect(bus);
  osc.start(t); osc.stop(t + dur + rel + 0.05);
}
function otimp(t, f, v) { const o = AC.createOscillator(), g = AC.createGain(), b = orchBus(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(g); g.connect(b); o.start(t); o.stop(t + 1.5); }
function playOrch(th, step, t, sp) {
  orchBus();
  const bar = Math.floor(step / 16), bi = bar % th.prog.length, s = step % 16, cr = th.root + th.prog[bi], L = sp * 16;
  const q = (th.q || [])[bi] || (th.minor ? 'm' : 'M'), ch = { m: [0, 3, 7], M: [0, 4, 7], d: [0, 3, 6] }[q];
  const me = melAt(th, step), dark = th.style === 'dark', fin = th.style === 'final';
  if (s === 0) {
    M.oLP.frequency.setTargetAtTime(dark ? 1500 : 3600, t, 0.5);
    // cuerdas: el acorde en dos octavas, cada nota con dos arcos desafinados y vibrato
    const voicing = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12];
    voicing.forEach((n, i) => { const f = mf(cr + n + (dark ? 0 : 12)); const pan = (i - 2) * 0.25; ovoice(f, t, L, { type: 'sawtooth', vol: dark ? 0.012 : 0.014, att: dark ? 1.4 : 0.7, rel: 1.2, det: -9, vib: 9, cut: dark ? 900 : 1700, swell: 1.4, pan }); ovoice(f, t, L, { type: 'sawtooth', vol: dark ? 0.012 : 0.014, att: dark ? 1.4 : 0.7, rel: 1.2, det: 9, vib: 9, cut: dark ? 900 : 1700, swell: 1.4, pan: -pan }); });
    // chelos y contrabajos
    ovoice(mf(cr - 12), t, L, { type: 'sawtooth', vol: 0.05, att: 0.25, rel: 1, cut: 420, vib: 5 });
    ovoice(mf(cr - 24), t, L, { type: 'sine', vol: 0.12, att: 0.3, rel: 1 });
    otimp(t, mf(cr - 12), dark ? 0.45 : 0.32);
  }
  if (dark) {
    // coro grave ("uuu") y latido
    if (s === 0) [0, 7].forEach(n => ovoice(mf(cr + n), t, L, { type: 'sawtooth', vol: 0.02, att: 1.6, rel: 1.5, cut: 520, bp: 1, q: 4, vib: 6 }));
    if (s === 0 || s === 3) thumpO(t, s === 0 ? 0.35 : 0.22);
    if (me) { ovoice(mf(me.n - 12), t, sp * me.d, { type: 'sawtooth', vol: 0.05, att: 0.1, rel: 0.8, cut: 900, vib: 6 }); ovoice(mf(me.n), t, sp * 6, { type: 'triangle', vol: 0.04, att: 0.004, pluck: 1 }); }
    if (bi === 3 && s >= 12) otimp(t, mf(cr - 12), 0.12 + (s - 12) * 0.05);
    return;
  }
  // arpa: arpegio que sube y baja
  const arp = [0, 1, 2, 3, 4, 3, 2, 1], tones = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12];
  if (s % 2 === 0) ovoice(mf(cr + 24 + tones[arp[(s / 2) % 8]]), t, sp * 6, { type: 'triangle', vol: 0.05, att: 0.004, pluck: 1, pan: ((s / 2) % 8 - 3.5) * 0.15 });
  // cornos con la melodía, y violines una octava arriba
  if (me) {
    const dur = sp * me.d;
    ovoice(mf(me.n - 12), t, dur, { type: 'sawtooth', vol: 0.045, att: 0.08, rel: 0.5, cut: 1200, swell: 1.3, vib: 7 });
    ovoice(mf(me.n), t, dur, { type: 'sawtooth', vol: 0.016, att: 0.12, rel: 0.6, cut: 2600, vib: 12, det: 5 });
    if (fin) ovoice(mf(me.n + 12), t, sp * 8, { type: 'sine', vol: 0.025, att: 0.003, pluck: 1 });
  }
  if (s === 8) otimp(t, mf(cr - 5), 0.18);
  if (th.style === 'epic' && bi === 3 && s >= 12) otimp(t, mf(cr - 12), 0.14 + (s - 12) * 0.04);
  if (th.style === 'epic' && s === 0 && bi === 0) { const b = orchBus(); const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = nb(); f.type = 'bandpass'; f.frequency.value = 3500; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); n.connect(f); f.connect(g); g.connect(b); n.start(t); n.stop(t + 2.3); }
}
function thumpO(t, v) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(36, t + 0.2); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(orchBus()); o.start(t); o.stop(t + 0.4); }
function playStep(th, step, t, sp) {
  if (th.soft) return playOrch(th, step, t, sp);
  const bar = Math.floor(step / 16) % th.prog.length, s = step % 16, cr = th.root + th.prog[bar];
  const b = th.bass[s]; if (b === 'x') mv(mf(cr - 12), t, sp * 1.7, 'triangle', 0.32); else if (b === 'o') mv(mf(cr), t, sp * 1.2, 'triangle', 0.24);
  if (s % 2 === 0) { const ch = th.q[bar] === 'm' ? [0, 3, 7, 12] : [0, 4, 7, 12]; mv(mf(cr + 12 + ch[(s / 2) % 4]), t, sp * 0.8, 'square', 0.025); }
  const me = melAt(th, step); if (me) { const tri = th.lead === 'triangle'; mv(mf(me.n), t, sp * me.d * 0.92, th.lead, tri ? 0.1 : 0.05); if (th.echo) mv(mf(me.n), t + sp * 3, sp * me.d * 0.6, th.lead, tri ? 0.03 : 0.015); }
  if (th.kick[s] === 'x') kick(t);
  if (th.snare[s] === 'x') mnoise(t, 0.12, 0.2, 1200);
  if (th.hat && s % 2 === 1) mnoise(t, 0.03, 0.05, 7000);
}
function musicTick() {
  if (!M.th || !AC) return;
  const sp = 60 / M.th.bpm / 4;
  if (M.t < AC.currentTime - 0.2) M.t = AC.currentTime + 0.05;
  while (M.t < AC.currentTime + 0.15) { if (!SV.mute) playStep(M.th, M.step, M.t, sp); M.step++; M.t += sp; }
}
function playMusic(name) {
  M.want = name; if (!AC) return;
  if (!M.g) { M.g = AC.createGain(); M.g.gain.value = 0.5; M.g.connect(master); }
  if (!M.iv) M.iv = setInterval(musicTick, 25);
  if (M.th === THEMES[name]) return;
  M.th = THEMES[name]; M.step = 0; M.t = AC.currentTime + 0.1;
}
function stopMusic() { M.th = null; M.want = null; }

SFX.memoria = function () { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.05, 0, i * 0.12)); };
SFX.cristal = function () { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, 0, i * 0.08)); };
SFX.cohete = function () { noise(0.12, 0.05, 2500); tone(500, 0.1, 'square', 0.02, 300); };
SFX.hielo = function () { noise(0.25, 0.1, 5000); [1800, 2400].forEach((f, i) => tone(f, 0.12, 'sine', 0.04, -400, i * 0.04)); };
SFX.texto = function () { tone(900 + Math.random() * 200, 0.03, 'square', 0.015); };
SFX.push = function () { noise(0.3, 0.12, 400); tone(90, 0.25, 'triangle', 0.08, -20); };
// Tema de Tito, lento y en puntas de pie, para el sigilo del recuerdo 2
THEMES.sigilo = TH({ mel: TITO, prog: TI_PROG, q: TI_Q, root: 50, bpm: 92, bass: 'x.......x.......', kick: 'x...............', snare: '................', lead: 'triangle', echo: 1 });
