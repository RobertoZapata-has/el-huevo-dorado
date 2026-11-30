/* El Huevo Dorado — acto 1. Aventura vista desde arriba con Phaser 3.
   Chispa, Bichi y Pepita recorren Mendoza, el Rosedal helado y las acequias en tamaño chiquito;
   los cristales de ámbar abren los recuerdos de 2144 (avioneta y sigilo en el Valle de Uco). */
'use strict';
const GW = 1280, GH = 720;
const INK = '#1a0d2e';
const FONT_T = '"Luckiest Guy", Impact, sans-serif', FONT_B = 'Archivo, Arial, sans-serif';
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];

/* ---------- Guardado ---------- */
const SAVE_KEY = 'huevo-dorado-v1';
const FRESH = () => ({ room: 'hangar', hearts: 3, maxHearts: 3, hp: 100, ammo: 6, F: {}, cleared: {}, got: {}, tools: {}, pos: {}, cris: 0, mute: false });
let SAVE = FRESH();
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) { SAVE = Object.assign(FRESH(), s); return true; } } catch (e) {} return false; }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {} }
loadSave(); SV.mute = !!SAVE.mute;

/* ---------- Geometría ---------- */
function inPoly(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function standable(room, x, y) {
  if (x < 2 || x > GW - 2 || y < 2 || y > GH - 1) return false;
  if (!inPoly(x, y, room.walk)) return false;
  if (room.solids && room.solids.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3])) return false;
  if (room.bridge && room.bridge.some(p => inPoly(x, y, p))) return true;
  return !room.block.some(p => inPoly(x, y, p));
}
const canStand = (room, x, y, hw = 13) => standable(room, x, y) && standable(room, x - hw, y) && standable(room, x + hw, y);
const sizeAt = (room, y) => room.size * (1 + 0.35 * (y - 600) / 720);
let ZONES = false;

/* ---------- Tiras ---------- */
function sheetCfg(k) { const a = ASSETS[k]; return { frameWidth: a.fw, frameHeight: a.fh }; }
function feet(spr, k) { const a = ASSETS[k]; spr.setOrigin(0.5, 1 - 4 / a.fh); return spr; }

/* ============================================================
   Controles: joystick a la izquierda, botones a la derecha, teclado
   ============================================================ */
class Controls {
  constructor(scene, opts = {}) {
    this.s = scene; this.vx = 0; this.vy = 0; this.act = false; this.bichi = false; this.menu = false; this.any = false;
    this.touch = scene.sys.game.device.input.touch;
    this.joy = null; this.opts = opts;
    const K = scene.input.keyboard;
    this.k = K ? K.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,X,Z,C,ESC,ENTER') : null;
    const D = 20000;
    this.g = scene.add.graphics().setDepth(D).setScrollFactor(0);
    this.btn = [];
    if (opts.act !== false) this.btn.push({ id: 'act', x: 1190, y: 630, r: 60, label: opts.actLabel || 'ACCIÓN' });
    if (opts.bichi) this.btn.push({ id: 'bichi', x: 1060, y: 672, r: 40, label: 'BICHI' });
    this.base = { x: 125, y: 605, r: 66 };
    this.labels = this.btn.map(b => scene.add.text(b.x, b.y, b.label, { fontFamily: FONT_T, fontSize: b.r > 50 ? 22 : 16, color: '#fff', stroke: INK, strokeThickness: 6 }).setOrigin(0.5).setDepth(D + 1).setScrollFactor(0));
    this.charge = 1;
    scene.input.on('pointerdown', this.down, this);
    scene.input.on('pointermove', this.move, this);
    scene.input.on('pointerup', this.up, this);
    scene.input.on('pointerupoutside', this.up, this);
    scene.events.once('shutdown', () => { scene.input.off('pointerdown', this.down, this); scene.input.off('pointermove', this.move, this); scene.input.off('pointerup', this.up, this); scene.input.off('pointerupoutside', this.up, this); });
    this.held = {};
  }
  down(p) {
    this.any = true;
    if (p.y < 64 && p.x > GW - 90) { this.menu = true; return; }
    for (const b of this.btn) if (dist(p.x, p.y, b.x, b.y) < b.r + 18) { this[b.id] = true; this.held[p.id] = b.id; return; }
    if (this.opts.stick !== false && !this.joy && (dist(p.x, p.y, this.base.x, this.base.y) < 200 || (p.x < GW * 0.4 && p.y > GH * 0.4))) { this.joy = { id: p.id, x: p.x, y: p.y }; }
  }
  move(p) { if (this.joy && p.id === this.joy.id) { this.joy.x = p.x; this.joy.y = p.y; } }
  up(p) { if (this.joy && p.id === this.joy.id) this.joy = null; delete this.held[p.id]; }
  update() {
    const k = this.k;
    let vx = 0, vy = 0;
    if (k) {
      if (k.LEFT.isDown || k.A.isDown) vx -= 1; if (k.RIGHT.isDown || k.D.isDown) vx += 1;
      if (k.UP.isDown || k.W.isDown) vy -= 1; if (k.DOWN.isDown || k.S.isDown) vy += 1;
      const J = Phaser.Input.Keyboard.JustDown;
      if (J(k.SPACE) || J(k.X) || J(k.Z) || J(k.ENTER)) { this.act = true; this.any = true; }
      if (J(k.C)) this.bichi = true;
      if (J(k.ESC)) this.menu = true;
    }
    if (this.joy) {
      let dx = this.joy.x - this.base.x, dy = this.joy.y - this.base.y; const L = Math.hypot(dx, dy), R = this.base.r;
      if (L > R) { dx = dx / L * R; dy = dy / L * R; }
      vx = dx / R; vy = dy / R; if (Math.hypot(vx, vy) < 0.2) vx = vy = 0;
      this.knob = [this.base.x + dx, this.base.y + dy];
    } else { const L = Math.hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; } }
    this.vx = vx; this.vy = vy;
    this.draw();
  }
  take(id) { const v = this[id]; this[id] = false; return v; }
  clear() { this.act = this.bichi = this.menu = this.any = false; }
  draw() {
    const g = this.g; g.clear();
    // botón de menú (siempre)
    g.fillStyle(0x1a0d2e, 0.55); g.fillRoundedRect(GW - 74, 12, 58, 46, 12);
    g.fillStyle(0xffffff, 0.9); g.fillRect(GW - 56, 24, 7, 22); g.fillRect(GW - 41, 24, 7, 22);
    const show = this.touch || this.opts.alwaysShow;
    this.labels.forEach(t => t.setVisible(show && !this.hidden).setAlpha(0.85));
    if (!show || this.hidden) return;
    if (this.opts.stick === false) return;
    const B = this.base, kn = this.joy && this.knob ? this.knob : [B.x, B.y];
    g.fillStyle(0x1a0d2e, this.joy ? 0.32 : 0.2); g.fillCircle(B.x, B.y, B.r + 10);
    g.lineStyle(3, 0xffffff, this.joy ? 0.5 : 0.28); g.strokeCircle(B.x, B.y, B.r + 10);
    g.fillStyle(0xffffff, this.joy ? 0.6 : 0.32); g.fillCircle(kn[0], kn[1], 28);
    for (const b of this.btn) {
      const pressed = Object.values(this.held).includes(b.id);
      let col = 0xe3a80d;
      if (b.id === 'bichi') col = this.charge >= 1 ? 0x4caf50 : 0x7b3fa8;
      g.fillStyle(col, pressed ? 0.9 : 0.6); g.fillCircle(b.x, b.y, b.r * (pressed ? 0.94 : 1));
      g.lineStyle(3, 0x1a0d2e, 0.6); g.strokeCircle(b.x, b.y, b.r);
      if (b.id === 'bichi' && this.charge < 1) { g.lineStyle(6, 0x9cff8a, 0.95); g.beginPath(); g.arc(b.x, b.y, b.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.charge); g.strokePath(); }
    }
  }
}

/* ============================================================
   Diálogos con caras (arriba al centro)
   ============================================================ */
const FACE = { chispa: 'cara-chispa', tito: 'cara-tito', pepita: 'cara-pepita', bichi: 'cara-bichi', tj: 'cara-tito-joven', teresa: 'cara-teresa', ozan: 'cara-ozan' };
class Dialog {
  constructor(scene) {
    this.s = scene; const D = 21000;
    this.box = scene.add.graphics().setDepth(D);
    this.face = scene.add.image(0, 0, 'cara-chispa').setDepth(D + 1).setVisible(false);
    this.name = scene.add.text(0, 0, '', { fontFamily: FONT_T, fontSize: 26, color: '#ffd84a', stroke: INK, strokeThickness: 6 }).setDepth(D + 2);
    this.txt = scene.add.text(0, 0, '', { fontFamily: FONT_B, fontSize: 25, fontStyle: '700', color: '#1a0d2e', wordWrap: { width: 640 }, lineSpacing: 4 }).setDepth(D + 2);
    this.more = scene.add.text(0, 0, '▼', { fontFamily: FONT_B, fontSize: 20, color: '#7b3fa8' }).setDepth(D + 2);
    this.active = false; this.hide();
  }
  hide() { [this.box, this.face, this.name, this.txt, this.more].forEach(o => o.setVisible(false)); this.active = false; }
  show(list, done) { this.list = list.slice(); this.done = done; this.active = true; this.next(); }
  next() {
    const e = this.list.shift();
    if (!e) { this.hide(); const d = this.done; this.done = null; if (d) d(); return; }
    const [who, text, f] = e; const narr = who === 'narr';
    const bx = narr ? 190 : 250, bw = narr ? 900 : 880, by = 14, bh = 150;
    const g = this.box; g.clear(); g.setVisible(true);
    g.fillStyle(0x1a0d2e, 0.55); g.fillRoundedRect(bx + 6, by + 7, bw, bh, 18);
    g.fillStyle(narr ? 0xf4e6c4 : 0xfffaf0, 0.97); g.fillRoundedRect(bx, by, bw, bh, 18);
    g.lineStyle(4, 0x1a0d2e, 1); g.strokeRoundedRect(bx, by, bw, bh, 18);
    if (!narr && FACE[who]) {
      const k = FACE[who], a = ASSETS[k];
      this.face.setTexture(k, Math.min(f || 0, a.n - 1)).setVisible(true);
      const sc = 196 / a.fh; this.face.setScale(sc).setOrigin(0.5, 1).setPosition(bx + 20, by + bh + 26);
      this.name.setText(WHO[who]).setPosition(bx + 120, by + 12).setVisible(true);
      this.txt.setPosition(bx + 120, by + 50).setWordWrapWidth(bw - 150).setFontStyle('700').setAlign('left');
    } else if (!narr && WHO[who]) {
      this.face.setVisible(false);
      this.name.setText(WHO[who]).setPosition(bx + 30, by + 12).setVisible(true);
      this.txt.setPosition(bx + 30, by + 50).setWordWrapWidth(bw - 60).setFontStyle('700').setAlign('left');
    } else {
      this.face.setVisible(false); this.name.setVisible(false);
      this.txt.setPosition(bx + 30, by + 30).setWordWrapWidth(bw - 60).setFontStyle('italic 700').setAlign('left');
    }
    this.full = text; this.n = 0; this.txt.setText('').setVisible(true); this.more.setVisible(false).setPosition(bx + bw - 34, by + bh - 34);
    this.typing = true;
  }
  update(dt, ctl) {
    if (!this.active) return;
    if (this.typing) {
      const before = Math.floor(this.n); this.n += dt * 52;
      if (Math.floor(this.n) > before && Math.floor(this.n) % 3 === 0) SFX.texto();
      if (this.n >= this.full.length) { this.n = this.full.length; this.typing = false; }
      this.txt.setText(this.full.slice(0, Math.floor(this.n)));
    } else this.more.setVisible(Math.floor(this.s.time.now / 350) % 2 === 0);
    if (ctl.take('act') || ctl.take('any')) {
      ctl.clear();
      if (this.typing) { this.typing = false; this.n = this.full.length; this.txt.setText(this.full); }
      else this.next();
    }
  }
}

/* ---------- HUD: corazones con barra, carozos y avisos ---------- */
class Hud {
  constructor(scene, opts = {}) {
    this.s = scene; const D = 19000;
    this.hearts = []; this.g = scene.add.graphics().setDepth(D);
    for (let i = 0; i < 5; i++) this.hearts.push(scene.add.image(36 + i * 44, 40, 'obj-corazon').setScale(ASSETS['obj-corazon'].s * 1.05).setDepth(D + 1).setVisible(false));
    this.ammoOn = opts.ammo !== false;
    this.ammoIcon = scene.add.image(44, 104, 'obj-carozos').setScale(ASSETS['obj-carozos'].s * 0.9).setDepth(D + 1).setVisible(this.ammoOn);
    this.ammoTxt = scene.add.text(72, 104, '', { fontFamily: FONT_T, fontSize: 30, color: '#fff', stroke: INK, strokeThickness: 7 }).setOrigin(0, 0.5).setDepth(D + 1).setVisible(this.ammoOn);
    this.toastT = scene.add.text(GW / 2, 200, '', { fontFamily: FONT_T, fontSize: 38, color: '#fff', stroke: INK, strokeThickness: 9, align: 'center' }).setOrigin(0.5).setDepth(D + 5).setAlpha(0);
  }
  set(hearts, maxH, hp, ammo) {
    this.hearts.forEach((h, i) => { h.setVisible(i < maxH); h.setAlpha(i < hearts ? 1 : 0.25); h.setTint(i < hearts ? 0xffffff : 0x444444); });
    const g = this.g; g.clear();
    const w = maxH * 44 - 10;
    g.fillStyle(0x1a0d2e, 0.8); g.fillRoundedRect(14, 64, w + 8, 14, 7);
    g.fillStyle(hp > 50 ? 0x5ad35a : hp > 25 ? 0xffc93a : 0xff5a4a, 1); g.fillRoundedRect(18, 67, Math.max(0, w * hp / 100), 8, 4);
    if (this.ammoOn) this.ammoTxt.setText('× ' + ammo);
  }
  tools(T) {
    if (!this.toolIc) this.toolIc = {};
    let i = 0;
    for (const [k, tex] of Object.entries(TOOL_ICON)) {
      if (!T[k]) continue;
      if (!this.toolIc[k]) this.toolIc[k] = this.s.add.image(0, 0, tex).setDepth(19001).setScale(ASSETS[tex].s * 0.85 * 40 / Math.max(40, ASSETS[tex].fh * ASSETS[tex].s));
      this.toolIc[k].setPosition(40 + i * 50, 150); i++;
    }
  }
  toast(text, y = 200, dur = 1800) {
    const t = this.toastT; t.setText(text).setY(y).setAlpha(1).setScale(0.8);
    this.s.tweens.killTweensOf(t);
    this.s.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.out' });
    this.s.tweens.add({ targets: t, alpha: 0, delay: dur, duration: 500 });
  }
}

/* ---------- Menú de pausa ---------- */
function pauseMenu(scene, onClose) {
  const D = 30000, objs = [];
  const shade = scene.add.rectangle(GW / 2, GH / 2, GW, GH, 0x120a1f, 0.78).setDepth(D).setInteractive();
  objs.push(shade);
  objs.push(scene.add.text(GW / 2, 150, 'PAUSA', { fontFamily: FONT_T, fontSize: 64, color: '#ffd84a', stroke: INK, strokeThickness: 10 }).setOrigin(0.5).setDepth(D + 1));
  const close = () => { objs.forEach(o => o.destroy()); onClose && onClose(); };
  const opt = (y, label, fn) => {
    const b = scene.add.text(GW / 2, y, label, { fontFamily: FONT_T, fontSize: 40, color: '#fff', stroke: INK, strokeThickness: 8, backgroundColor: '#7b3fa8', padding: { x: 28, y: 10 } }).setOrigin(0.5).setDepth(D + 1).setInteractive({ useHandCursor: true });
    b.on('pointerdown', (p, x, y, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); fn(b); });
    objs.push(b); return b;
  };
  opt(scene.drawZones ? 270 : 290, 'SEGUIR JUGANDO', close);
  opt(scene.drawZones ? 380 : 390, SAVE.mute ? 'MÚSICA: NO' : 'MÚSICA: SÍ', b => { SAVE.mute = !SAVE.mute; SV.mute = SAVE.mute; store(); b.setText(SAVE.mute ? 'MÚSICA: NO' : 'MÚSICA: SÍ'); });
  if (scene.drawZones) opt(490, ZONES ? 'VER ZONAS: SÍ' : 'VER ZONAS: NO', b => { ZONES = !ZONES; b.setText(ZONES ? 'VER ZONAS: SÍ' : 'VER ZONAS: NO'); scene.drawZones(); });
  opt(scene.drawZones ? 590 : 490, 'VOLVER AL TÍTULO', () => { objs.forEach(o => o.destroy()); scene.scene.start('Title'); });
}


/* ============================================================
   Carga
   ============================================================ */
// Bichos: frente, espalda, lado (mira a la derecha), mareado y chiquito
const BUGT = {
  esc: { f: 'esc-frente', b: 'esc-espalda', l: 'esc-lado', m: 'esc-mareado', c: 'esc-chico', hp: 3, v: 88, dmg: 25 },
  pulgon: { f: 'pulgon-frente', b: 'pulgon-espalda', l: 'pulgon-lado', m: 'pulgon-mareado', c: 'pulgon-chico', hp: 3, v: 70, dmg: 20, sz: 1.45 },
  caracol: { f: 'caracol-frente', b: 'caracol-espalda', l: 'caracol-lado', m: 'caracol-mareado', c: 'caracol-chico', hp: 4, v: 44, dmg: 20, sz: 1.45 },
  avispa: { f: 'avispa-frente', b: 'avispa-espalda', l: 'avispa-lado', m: 'avispa-mareado', c: 'avispa-chico', hp: 2, v: 120, dmg: 20, fly: 1, sz: 1.5 },
  hormiga: { f: 'hormiga-frente', b: 'hormiga-espalda', l: 'hormiga-lado', m: 'hormiga-mareado', c: 'hormiga-chico', hp: 3, v: 105, dmg: 20, sz: 1.7 },
  larva: { f: 'larva', b: 'larva', l: 'larva', m: 'larva-mareado', c: 'larva', hp: 2, v: 60, dmg: 15, one: 1, sz: 1.6 },
  chinche: { f: 'chinche', b: 'chinche', l: 'chinche', m: 'chinche-mareado', c: 'chinche', hp: 3, v: 100, dmg: 20, one: 1, sz: 1.6 },
};
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const bar = this.add.graphics(), t = this.add.text(GW / 2, GH / 2 - 60, 'Cargando…', { fontFamily: FONT_T, fontSize: 44, color: '#ffd84a', stroke: INK, strokeThickness: 8 }).setOrigin(0.5);
    this.load.on('progress', v => { bar.clear(); bar.fillStyle(0x3a2560, 1); bar.fillRoundedRect(340, 360, 600, 26, 13); bar.fillStyle(0xffd84a, 1); bar.fillRoundedRect(344, 364, 592 * v, 18, 9); });
    for (const [k, a] of Object.entries(ASSETS)) {
      if (a.bg || a.n === 1) this.load.image(k, 'a/' + k + '.webp');
      else this.load.spritesheet(k, 'a/' + k + '.webp', sheetCfg(k));
    }
    for (const g of Object.values(GEO)) for (const o of g.occ) this.load.image(o.k, 'a/' + o.k + '.webp');
  }
  create() {
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x6b3c1c); g.fillEllipse(10, 8, 18, 14); g.fillStyle(0xa8693a); g.fillEllipse(9, 7, 14, 10); g.lineStyle(2, 0x1a0d2e); g.strokeEllipse(10, 8, 18, 14); g.generateTexture('carozo', 20, 16); g.clear();
    g.fillStyle(0x000000, 1); g.fillEllipse(40, 14, 80, 28); g.generateTexture('sombra', 80, 28); g.clear();
    g.fillStyle(0x2f8fd8, 1); g.fillCircle(16, 16, 14); g.fillStyle(0xbfe8ff, 1); g.fillCircle(11, 11, 5); g.lineStyle(3, 0x1a0d2e); g.strokeCircle(16, 16, 14); g.generateTexture('agua', 32, 32); g.clear();
    g.fillStyle(0xffc21a, 1); g.fillEllipse(20, 26, 34, 44); g.fillStyle(0xfff0a0, 1); g.fillEllipse(14, 18, 10, 14); g.lineStyle(3, 0x1a0d2e); g.strokeEllipse(20, 26, 34, 44); g.generateTexture('huevo', 40, 52); g.destroy();
    const c = this.textures.createCanvas('glow', 128, 128), x = c.getContext(), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,240,150,0.95)'); gr.addColorStop(0.35, 'rgba(255,200,60,0.45)'); gr.addColorStop(1, 'rgba(255,180,40,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); c.refresh();
    const an = (key, tex, frames, rate, rep = -1) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { frames }), frameRate: rate, repeat: rep });
    an('ch-abajo', 'chispa-abajo', [1, 2, 3, 4], 9); an('ch-arriba', 'chispa-arriba', [1, 2, 3, 4], 9); an('ch-der', 'chispa-der', [1, 2, 3, 4], 10);
    an('mo-abajo', 'montada-abajo', [0, 1, 2, 3], 9); an('mo-arriba', 'montada-arriba', [0, 1, 2, 3], 9); an('mo-der', 'montada-der', [0, 1, 2, 3], 10);
    an('bi-abajo', 'bichi-abajo', [1, 2, 3, 4], 10); an('bi-arriba', 'bichi-arriba', [1, 2, 3, 4], 10); an('bi-der', 'bichi-der', [1, 2, 3, 4], 11);
    an('bi-canta', 'bichi-acc', [2, 3], 6); an('bi-tira', 'bichi-acc', [4, 5], 8, 0); an('bi-salta', 'bichi-acc', [0, 1, 0], 6, 0);
    an('pe-vuela', 'pepita', [0, 1, 2, 3], 12); an('pe-feliz', 'pepita', [4], 1); an('pe-susto', 'pepita', [5], 1); an('pe-mira', 'pepita', [6], 1);
    an('esc-mareo', 'esc-mareado', [0, 1], 4);
    for (const [t, c] of Object.entries(BUGT)) {
      if (c.one) { an(t + '-l', c.l, [0, 1, 2, 1], 6); continue; }
      an(t + '-f', c.f, [0, 1], 6); an(t + '-b', c.b, [0, 1], 6); an(t + '-l', c.l, [0, 1, 2, 3], 9);
    }
    for (const v of ['frente', 'espalda']) an('vig-' + v, 'vigia-' + v, [0, 1], 10);
    an('vig-lado', 'vigia-lado', [0, 1, 2, 3], 12);
    an('tj-abajo', 'titoj-abajo', [1, 2, 3, 4], 8); an('tj-arriba', 'titoj-arriba', [1, 2, 3, 4], 8); an('tj-der', 'titoj-der', [0, 1, 2, 3], 9);
    an('te-abajo', 'teresa-abajo', [0, 1, 2, 3], 8); an('te-arriba', 'teresa-arriba', [0, 1, 2, 3], 8); an('te-der', 'teresa-der', [0, 1, 2, 3], 9);
    an('ti-der', 'tito-der', [1, 2, 3, 4], 8);
    for (const v of ['tabano', 'mosquito', 'libelula', 'escvol']) an('vol-' + v, 'vol-' + v, [0, 1], 12);
    an('cohete', 'fx-cohete', [0, 1], 14); an('explota', 'fx-explota', [0, 1, 2], 12, 0); an('mareo', 'fx-mareo', [0, 1, 2], 8);
    this.scene.start('Title');
  }
}

/* ============================================================
   Título
   ============================================================ */
function newGame(scene) { SAVE = FRESH(); store(); scene.scene.start('Comic', { list: 'prologo', next: { scene: 'Room', data: { room: 'hangar' } } }); }
function resume(scene) {
  const r = SAVE.room && ROOMS[SAVE.room] ? SAVE.room : 'hangar';
  scene.scene.start('Room', { room: r });
}
class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'fondo-titulo').setOrigin(0).setScale(ASSETS['fondo-titulo'].s);
    this.add.rectangle(GW / 2, 110, GW, 220, 0x0b0820, 0.35);
    const t = this.add.text(GW / 2, 92, 'EL HUEVO DORADO', { fontFamily: FONT_T, fontSize: 92, color: '#ffd84a', stroke: INK, strokeThickness: 14 }).setOrigin(0.5).setAngle(-3);
    t.setShadow(6, 7, '#1a0d2e', 0, true, true);
    this.add.text(GW / 2, 172, 'ACTO 1 · LA ESCARCHA DORADA', { fontFamily: FONT_T, fontSize: 30, color: '#fff', stroke: INK, strokeThickness: 7 }).setOrigin(0.5).setAngle(-2);
    const saved = hasSave() && SAVE.F && SAVE.F.intro;
    const btn = (y, label, fn, col = '#e3a80d') => {
      const b = this.add.text(GW / 2, y, label, { fontFamily: FONT_T, fontSize: 46, color: '#fff', stroke: INK, strokeThickness: 9, backgroundColor: col, padding: { x: 34, y: 12 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerdown', () => { goFull(); audioOn(); fn(); });
      this.tweens.add({ targets: b, scale: 1.05, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
      return b;
    };
    if (saved) {
      btn(560, 'CONTINUAR', () => resume(this));
      const n = this.add.text(GW / 2, 650, 'Empezar de nuevo', { fontFamily: FONT_B, fontSize: 24, fontStyle: '700', color: '#fff', stroke: INK, strokeThickness: 5 }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      n.on('pointerdown', () => { n.setText('¿Seguro? Tocá otra vez para borrar la partida'); if (n.armed) { SV.mute = false; goFull(); audioOn(); newGame(this); } n.armed = true; });
    } else btn(580, 'TOCÁ PARA EMPEZAR', () => newGame(this));
    playMusic('menu');
    const k = this.input.keyboard; if (k) k.once('keydown-ENTER', () => { audioOn(); saved ? resume(this) : newGame(this); });
    showInstall(true);
    this.events.once('shutdown', () => showInstall(false));
  }
}

/* ============================================================
   Historieta: viñetas a pantalla completa con un texto abajo
   ============================================================ */
class Comic extends Phaser.Scene {
  constructor() { super('Comic'); }
  init(d) { this.list = COMIC[d.list].slice(); this.next = d.next; this.done = false; this.busy = false; }
  create() {
    playMusic('epica');
    this.img = this.add.image(0, 0, this.list[0][0]).setOrigin(0).setScale(ASSETS[this.list[0][0]].s);
    this.box = this.add.graphics().setDepth(5);
    this.txt = this.add.text(GW / 2, 640, '', { fontFamily: FONT_B, fontSize: 26, fontStyle: '700', color: '#1a0d2e', align: 'center', wordWrap: { width: 1000 }, lineSpacing: 4 }).setOrigin(0.5).setDepth(6);
    this.more = this.add.text(1130, 676, '▼', { fontFamily: FONT_B, fontSize: 22, color: '#7b3fa8' }).setDepth(6);
    const skip = this.add.text(GW - 24, 22, 'SALTAR ▶▶', { fontFamily: FONT_T, fontSize: 24, color: '#fff', stroke: INK, strokeThickness: 6 }).setOrigin(1, 0).setDepth(7).setInteractive({ useHandCursor: true });
    skip.on('pointerdown', (p, x, y, ev) => { ev && ev.stopPropagation && ev.stopPropagation(); this.finish(); });
    this.i = -1; this.busy = false;
    this.input.on('pointerdown', () => this.tap());
    const k = this.input.keyboard; if (k) k.on('keydown', e => { if (['Space', 'Enter', 'KeyX', 'KeyZ'].includes(e.code)) this.tap(); if (e.code === 'Escape') this.finish(); });
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.show(0);
  }
  show(i) {
    this.i = i; const [k, text] = this.list[i];
    this.img.setTexture(k).setScale(ASSETS[k].s).setAlpha(1);
    this.img.setScale(ASSETS[k].s * 1.04).setPosition(-26, -14);
    this.tweens.killTweensOf(this.img);
    this.tweens.add({ targets: this.img, x: 0, y: 0, scale: ASSETS[k].s, duration: 6000, ease: 'Sine.out' });
    this.full = text; this.n = 0; this.typing = true;
    const g = this.box; g.clear();
    g.fillStyle(0x1a0d2e, 0.55); g.fillRoundedRect(126, 586, 1040, 118, 16);
    g.fillStyle(0xf4e6c4, 0.96); g.fillRoundedRect(120, 580, 1040, 118, 16);
    g.lineStyle(4, 0x1a0d2e, 1); g.strokeRoundedRect(120, 580, 1040, 118, 16);
  }
  tap() {
    if (this.busy) return;
    if (this.typing) { this.typing = false; this.n = this.full.length; this.txt.setText(this.full); return; }
    if (this.i + 1 < this.list.length) {
      this.busy = true;
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => { this.show(this.i + 1); this.cameras.main.fadeIn(300, 0, 0, 0); this.busy = false; });
    } else this.finish();
  }
  finish() {
    if (this.done) return; this.done = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(this.next.scene, this.next.data));
  }
  update(t, dms) {
    if (this.typing) {
      const before = Math.floor(this.n); this.n += dms / 1000 * 48;
      if (Math.floor(this.n) > before && Math.floor(this.n) % 3 === 0) SFX.texto();
      if (this.n >= this.full.length) { this.n = this.full.length; this.typing = false; }
      this.txt.setText(this.full.slice(0, Math.floor(this.n)));
    }
    this.more.setVisible(!this.typing && Math.floor(t / 350) % 2 === 0);
  }
}

/* ============================================================
   Sala (exploración)
   ============================================================ */
function cond(w, scene) {
  if (!w) return true;
  if (w === 'clear') return scene ? scene.liveBugs() === 0 : true;
  if (w.startsWith('tool:')) return !!SAVE.tools[w.slice(5)];
  if (w.startsWith('!')) return !SAVE.F[w.slice(1)];
  return !!SAVE.F[w];
}
// base en diagonal: altura de la línea de apoyo en la x de Chispa
function baseAt(bl, x) {
  if (x <= bl[0][0]) return bl[0][1];
  for (let i = 1; i < bl.length; i++) if (x <= bl[i][0]) { const [x0, y0] = bl[i - 1], [x1, y1] = bl[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return bl[bl.length - 1][1];
}
const inRect = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
// las salidas pegadas al borde se agrandan un poco hacia adentro (el personaje no llega a tocar el borde)
const edgeR = r => [r[0] >= GW - 20 ? r[0] - 24 : r[0], r[1], r[2] <= 20 ? r[2] + 24 : r[2], r[3]];
const TOOL_ICON = { guantes: 'obj-guantes', desmutador: 'obj-desmutador', gancho: 'obj-gancho', llave: 'obj-llave-grande' };

class Room extends Phaser.Scene {
  constructor() { super('Room'); }
  init(data) { this.key = data.room || 'hangar'; this.at = data.at; this.after = data.after; this.dirIn = data.dir; this.shrunk = data.shrink; }
  create() {
    const R = this.room = Object.assign({}, ROOMS[this.key], GEO[this.key]);
    R.solids = []; R.exits = R.exits.map(e => e.r ? { ...e, r: edgeR(e.r) } : e);
    this.bugs = []; this.boss = null; this.crystal = null; this.toldHeavy = false; this.items = []; this.npcs = []; this.blocks = [];
    SAVE.room = this.key; store();
    this.add.image(0, 0, R.bg).setOrigin(0).setScale(ASSETS[R.bg].s).setDepth(-10);
    // recortes que tapan a Chispa: base fija, base en diagonal (bl) o copa que se hace transparente (fade)
    this.occs = R.occ.map(o => ({ ...o, img: this.add.image(o.x, o.y, o.k).setOrigin(0).setScale(ASSETS[R.bg].s).setDepth(o.base) }));
    this.zg = this.add.graphics().setDepth(18000);
    const [sx, sy] = this.at || R.spawn;
    this.P = { x: sx, y: sy, fx: 0, fy: 1, dir: this.dirIn === 'izq' ? 'der' : (this.dirIn || 'abajo'), flip: this.dirIn === 'izq', shootT: 0, hurtT: 0, inv: 0, poseT: 0, pose: -1, pushT: 0, poseTex: null };
    this.pSh = this.add.image(sx, sy, 'sombra').setAlpha(0.28).setScale(0.62, 0.62);
    this.pS = feet(this.add.sprite(sx, sy, 'chispa-abajo', 0), 'chispa-abajo').setScale(ASSETS['chispa-abajo'].s);
    // Bichi y Pepita
    this.trail = [];
    const bx0 = canStand(R, sx - 60 * R.size, sy + 10) ? sx - 60 * R.size : sx + 60 * R.size;
    this.B = { x: bx0, y: sy + 10, dir: 'abajo', flip: false, act: 0 };
    this.bSh = this.add.image(this.B.x, this.B.y, 'sombra').setAlpha(0.25).setScale(0.55, 0.5);
    this.bS = feet(this.add.sprite(this.B.x, this.B.y, 'bichi-abajo', 0), 'bichi-abajo').setScale(ASSETS['bichi-abajo'].s);
    this.peG = this.add.image(sx, sy - 140, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.1).setAlpha(0.7);
    this.peS = this.add.sprite(sx, sy - 140, 'pepita', 0).setScale(ASSETS.pepita.s).play('pe-vuela');
    this.pe = { x: sx + 30, y: sy - 140 };
    this.fx = this.add.graphics().setDepth(17000);
    // vecinos
    this.npcs = [];
    for (const n of R.npcs || []) {
      if (!cond(n.when)) continue;
      const k = sizeAt(R, n.y), sp = feet(this.add.sprite(n.x, n.y, n.k, this.npcFrame(n)), n.k).setScale(ASSETS[n.k].s * k).setDepth(n.y).setFlipX(!!n.flip);
      const sh = this.add.image(n.x, n.y, 'sombra').setAlpha(0.25).setScale(0.6 * k, 0.55 * k).setDepth(n.y - 1);
      R.solids.push([n.x - 24 * k, n.y - 16 * k, n.x + 24 * k, n.y + 6 * k]);
      this.npcs.push({ ...n, sp, sh });
    }
    // objetos
    this.items = [];
    for (const it of R.items || []) this.addItem(it);
    // bloques para empujar
    this.blocks = [];
    for (const b of R.push || []) {
      const [x, y] = SAVE.pos[b.id] || [b.x, b.y];
      const sp = this.add.image(x, y, 'obj-bloque').setOrigin(0.5, 0.92).setScale(ASSETS['obj-bloque'].s * sizeAt(R, y) / R.size * 1.2).setDepth(y);
      const blk = { ...b, x, y, sp, rect: null };
      this.blockRect(blk); this.blocks.push(blk);
    }
    // reja con llave
    this.gate = null;
    if (R.gate && !SAVE.got[R.gate.id]) {
      const g = R.gate, sp = this.add.image(g.x, g.y, 'obj-reja').setOrigin(0.5, 1).setScale(ASSETS['obj-reja'].s).setDepth(g.y);
      g.solid = g.rect.slice(); R.solids.push(g.solid); this.gate = { ...g, sp };
    }
    // espinas de hielo y botón
    this.spikes = null;
    if (R.spikes) {
      const s = R.spikes, off = !!SAVE.F[s.flag];
      const btn = this.add.image(s.button[0], s.button[1], off ? 'obj-baldosa-1' : 'obj-baldosa').setScale(ASSETS['obj-baldosa'].s).setDepth(s.button[1] - 30);
      const list = s.at.map(([x, y]) => ({ x, y, sp: this.add.image(x, y, 'obj-espinas-0').setOrigin(0.5, 0.8).setScale(ASSETS['obj-espinas-0'].s).setDepth(y - 20) }));
      this.spikes = { ...s, btn, list, up: false, t: 1.2, off };
    }
    // agua que corta el paso (compuerta abierta)
    this.water = null;
    if (R.water && !SAVE.F[R.water.flag]) { this.water = { ...R.water, g: this.add.graphics().setDepth(R.water.rect[3] - 5), a: 1 }; this.water.solid = R.water.rect.slice(); R.solids.push(this.water.solid); }
    this.chain = this.add.graphics().setDepth(16000);
    // bichos
    this.bugs = [];
    const left = (R.bugs || []).slice(SAVE.cleared[this.key] || 0);
    for (const [x, y, t] of left) this.spawnBug(x, y, t || 'esc');
    this.hadBugs = this.bugs.length > 0;
    this.crystal = null;
    if (R.crystal && !SAVE.F.cristal && left.length === 0) this.showCrystal(false);
    // jefes
    this.boss = null; this.foeShots = [];
    if (R.boss) {
      if (!SAVE.F[R.boss]) this.makeBoss(R.boss);
      else if (R.boss === 'mantis' && !SAVE.F.ros) { this.room.crystal = [640, 430]; this.showCrystal(false); }
      else if (R.boss === 'ninfa' && !SAVE.F.rec2) { this.room.crystal = [625, 330]; this.showCrystal(false); }
    }
    this.shots = [];
    this.ctl = new Controls(this, { bichi: true });
    this.hud = new Hud(this);
    this.dlg = new Dialog(this);
    this.ammoT = 0; this.paused = false; this.leaving = false; this.exitLock = 0.5; this.msgT = 0;
    this.drawZones();
    this.cameras.main.fadeIn(280, 18, 10, 31);
    if (this.shrunk) { const f = this.add.rectangle(GW / 2, GH / 2, GW, GH, 0xc9a2ff, 0.9).setDepth(24000); this.tweens.add({ targets: f, alpha: 0, duration: 700, onComplete: () => f.destroy() }); }
    playMusic(R.music);
    this.hud.toast(R.name, 360, 1300);
    this.time.delayedCall(350, () => this.arrive());
  }
  npcFrame(n) {
    const F = SAVE.F;
    if (n.id === 'kiosquero') return F.kiosOk ? 0 : 2;
    if (n.id === 'cuidacoches') return F.cuidaOk ? 1 : 0;
    if (n.id === 'sopaipillas') return 0;
    return n.f || 0;
  }
  addItem(it) {
    const R = this.room;
    if (it.t === 'cofre') {
      const open = !!SAVE.got[it.id], vis = open || cond(it.when, this);
      const tex = open ? 'obj-cofre-abierto' : 'obj-cofre';
      const sp = this.add.image(it.x, it.y, tex).setScale(ASSETS[tex].s * sizeAt(R, it.y) / R.size * 1.2).setOrigin(0.5, 0.9).setDepth(it.y).setVisible(vis && !(it.painted && !open));
      const o = { ...it, sp, vis };
      if (vis) R.solids.push(o.solid = [it.x - 30, it.y - 20, it.x + 30, it.y + 6]);
      this.items.push(o); return o;
    }
    if (it.t === 'piedra') {
      if (!cond(it.when)) return null;
      const sp = this.add.image(it.x, it.y, 'obj-piedra-espiral').setScale(ASSETS['obj-piedra-espiral'].s * sizeAt(R, it.y) / R.size * (R.tiny ? 1.6 : 1)).setOrigin(0.5, 0.85).setDepth(it.y);
      const gl = this.add.image(it.x, it.y - 20, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0.5).setDepth(it.y - 1);
      this.tweens.add({ targets: gl, alpha: 0.2, yoyo: true, repeat: -1, duration: 700 });
      const o = { ...it, sp, gl };
      R.solids.push(o.solid = [it.x - 26, it.y - 16, it.x + 26, it.y + 6]);
      this.items.push(o); return o;
    }
    if (SAVE.got[it.id] && it.t !== 'cartel') return null;
    const tex = it.t === 'corazon-max' ? 'obj-corazon' : 'obj-' + it.t, a = ASSETS[tex];
    const sp = this.add.image(it.x, it.y, tex).setScale(a.s * (it.t === 'corazon-max' ? 1.7 : 1)).setOrigin(0.5, 0.9).setDepth(it.y);
    if (it.t !== 'cartel') this.tweens.add({ targets: sp, y: it.y - 6, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    let gl = null;
    if (it.t === 'corazon-max') { gl = this.add.image(it.x, it.y - 20, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setDepth(it.y - 1); }
    const o = { ...it, sp, gl }; this.items.push(o); return o;
  }
  blockRect(b) {
    const R = this.room, k = sizeAt(R, b.y) / R.size;
    if (b.rect) R.solids.splice(R.solids.indexOf(b.rect), 1);
    b.rect = [b.x - 38 * k, b.y - 38 * k, b.x + 38 * k, b.y + 6 * k]; R.solids.push(b.rect);
  }
  liveBugs() { return this.bugs ? this.bugs.filter(b => b.st !== 'gone').length : 0; }
  arrive() {
    const F = SAVE.F, k = this.key, once = (f, list, done) => { if (F[f]) return false; this.say(list, () => { F[f] = 1; store(); done && done(); }); return true; };
    if (this.after === 'rec1') { this.say(DLG.vuelta, () => { F.rec1 = 1; SAVE.cris = Math.max(SAVE.cris, 1); store(); this.festeja(); }); playMusic('explora'); return; }
    if (this.after === 'ros') { this.say(DLG.nahirLab, () => this.scene.start('Comic', { list: 'desmutador', next: { scene: 'Room', data: { room: 'hangar', after: 'ros2' } } })); return; }
    if (this.after === 'ros2') { this.say(DLG.nahirLab2, () => { SAVE.tools.desmutador = 1; store(); this.hud.toast('Piedra de la marca dorada: junto a la acequia de la calle', 600, 2600); }); return; }
    if (this.after === 'rec2') { this.say(DLG.vuelta2, () => { F.rec2 = 1; SAVE.cris = Math.max(SAVE.cris, 3); store(); this.scene.start('Comic', { list: 'cierre', next: { scene: 'Room', data: { room: 'hangar', after: 'acto1' } } }); }); return; }
    if (this.after === 'acto1') { this.say(DLG.cierreTito, () => { F.acto1 = 1; store(); }); return; }
    if (this.shrunk && this.room.tiny) { if (once('achica', DLG.achica)) return; }
    if (k === 'hangar' && !F.intro) this.say(DLG.intro, () => { F.intro = 1; store(); this.hud.toast('Salí por el portón del hangar', 600, 2400); });
    else if (k === 'calle' && !F.calle) once('calle', DLG.calle);
    else if (k === 'esquina' && !F.esquina && !F.cristal) once('esquina', DLG.esquina);
    else if (k === 'plaza') once('plaza', DLG.plaza);
    else if (k === 'lago') once('lagoV', DLG.lago);
    else if (k === 'ros-entrada') once('rosV', DLG.rosedal);
    else if (this.boss) this.say(this.boss.kind === 'mantis' ? DLG.mantisIntro : DLG.ninfaIntro, () => { this.boss.st = 'go'; this.boss.t = 0.8; });
  }
  drawZones() {
    const g = this.zg, R = this.room; g.clear(); if (!ZONES) return;
    const poly = (p, c, a) => { g.fillStyle(c, a); g.fillPoints(p.map(([x, y]) => ({ x, y })), true); g.lineStyle(2, c, 0.9); g.strokePoints(p.map(([x, y]) => ({ x, y })), true); };
    const rp = r => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    poly(R.walk, 0x00ff44, 0.18); R.block.forEach(p => poly(p, 0xff2a2a, 0.3)); R.bridge.forEach(p => poly(p, 0x00ff44, 0.3));
    (R.solids || []).forEach(r => poly(rp(r), 0xff8800, 0.35));
    for (const e of R.exits) poly(e.p || rp(e.r), 0x3aa0ff, 0.45);
  }
  say(list, done) { this.ctl.clear(); this.dlg.show(list, done); }
  festeja() { this.P.pose = 4; this.P.poseT = 1.2; SFX.win(); }
  /* ---------- bichos ---------- */
  spawnBug(x, y, type) {
    const c = BUGT[type] || BUGT.esc;
    const sh = this.add.image(x, y, 'sombra').setAlpha(0.3).setScale(0.9, 0.7);
    const sp = feet(this.add.sprite(x, y, c.f, 0), c.f).setScale(ASSETS[c.f].s);
    this.bugs.push({ x, y, sp, sh, type, c, hp: c.hp, st: 'walk', t: 0, vx: 0, vy: 0, turn: 0, tex: c.f, ph: rnd(0, 6) });
  }
  bugTex(b, tex, frame, anim) {
    if (b.tex !== tex) { b.sp.stop(); b.sp.setTexture(tex, frame || 0); feet(b.sp, tex); b.tex = tex; }
    if (anim) { if (b.sp.anims.currentAnim?.key !== anim || !b.sp.anims.isPlaying) b.sp.play(anim); }
    else if (b.sp.anims.isPlaying) { b.sp.stop(); b.sp.setFrame(frame || 0); }
  }
  hitBug(b, owner) {
    if (b.st === 'gone') return;
    b.hp--; SFX.hit();
    const kb0 = sizeAt(this.room, b.y) * (b.c.sz || 1);
    const m = this.add.sprite(b.x, b.y - 70 * kb0, 'fx-mareo').setScale(ASSETS['fx-mareo'].s * 1.3 * kb0).setDepth(b.y + 2).play('mareo');
    this.time.delayedCall(owner === 'bichi' ? 1900 : 1300, () => m.destroy());
    if (b.hp <= 0) {
      b.st = 'gone'; b.t = 1.6; SFX.shrink(); m.destroy();
      const kb = sizeAt(this.room, b.y) * (b.c.sz || 1), from = ASSETS[b.tex].s * kb;
      this.bugTex(b, b.c.c, 0);
      const to = b.c.one ? ASSETS[b.c.c].s * kb * 0.3 : ASSETS[b.c.c].s * kb;
      b.sp.setScale(from); this.tweens.add({ targets: b.sp, scale: to, duration: 450, ease: 'Back.in' });
      const L = Math.max(1, dist(b.x, b.y, this.P.x, this.P.y)); b.vx = (b.x - this.P.x) / L * 150; b.vy = (b.y - this.P.y) / L * 150;
      this.tweens.add({ targets: [b.sp, b.sh], alpha: 0, delay: 1000, duration: 600 });
      SAVE.cleared[this.key] = (SAVE.cleared[this.key] || 0) + 1; store();
      this.wordPop(b.x, b.y - 90, pick(['¡Se achicó!', '¡A su tamaño!', '¡Chau, chiquito!']));
      if (this.liveBugs() === 0) this.time.delayedCall(700, () => this.onClear());
    } else { b.st = 'dizzy'; b.t = owner === 'bichi' ? 2 : 1.3; }
  }
  onClear() {
    const R = this.room;
    if (R.crystal && !SAVE.F.cristal) { this.showCrystal(true); if (!SAVE.F.limpia) this.say(DLG.limpia, () => { SAVE.F.limpia = 1; store(); }); }
    for (const it of this.items) if (it.t === 'cofre' && !it.vis && cond(it.when, this) && !it.painted) {
      it.vis = true; it.sp.setVisible(true); R.solids.push(it.solid = [it.x - 30, it.y - 20, it.x + 30, it.y + 6]); this.sparkle(it.x, it.y - 30);
    }
    if (R.clearMsg) { SFX.win(); this.hud.toast(R.clearMsg, 300, 2200); }
  }
  sparkle(x, y, s = 2) {
    const f = this.add.image(x, y, 'fx-destello').setScale(ASSETS['fx-destello'].s * s).setDepth(y + 400);
    this.tweens.add({ targets: f, scale: 0.1, alpha: 0, angle: 180, duration: 900, onComplete: () => f.destroy() });
  }
  showCrystal(fanfare) {
    const [x, y] = this.room.crystal, a = ASSETS['obj-cristal'];
    const g = this.add.image(x, y - 30, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.6).setDepth(y - 1);
    const sp = this.add.image(x, y, 'obj-cristal').setScale(a.s).setOrigin(0.5, 0.9).setDepth(y);
    this.tweens.add({ targets: sp, y: y - 10, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
    this.tweens.add({ targets: g, alpha: 0.45, yoyo: true, repeat: -1, duration: 600 });
    this.crystal = { x, y, sp, g };
    if (fanfare) { SFX.cristal(); this.sparkle(x, y - 30); }
  }
  hurt(dmg, fromX, fromY) {
    const P = this.P; if (P.inv > 0 || this.leaving) return;
    SFX.hurt(); SAVE.hp -= dmg; P.inv = 1.2; P.hurtT = 0.35; this.exitLock = Math.max(this.exitLock, 0.7);
    const L = Math.max(1, dist(P.x, P.y, fromX, fromY)), kx = (P.x - fromX) / L * 46, ky = (P.y - fromY) / L * 46;
    if (canStand(this.room, P.x + kx, P.y + ky, 13 * this.room.size)) { P.x += kx; P.y += ky; }
    this.cameras.main.shake(140, 0.006);
    if (SAVE.hp <= 0) {
      SAVE.hearts--; SAVE.hp = 100;
      if (SAVE.hearts <= 0) {
        SAVE.hearts = SAVE.maxHearts; SAVE.hp = 100; SAVE.ammo = Math.max(SAVE.ammo, 6); store();
        this.leaving = true; this.say(DLG.revancha, () => this.go(this.key, null, 'abajo'));
      }
    }
    store();
  }
  go(room, at, dir, extra = {}) {
    this.leaving = true;
    this.cameras.main.fadeOut(260, 18, 10, 31);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Room', { room, at, dir, ...extra }));
  }
  fire(fromX, fromY, dx, dy, owner, target) {
    const sp = this.add.image(fromX, fromY, 'carozo').setScale(1.2 * Math.max(0.75, this.room.size)).setDepth(fromY + 40);
    const L = Math.hypot(dx, dy) || 1, v = owner === 'bichi' ? 560 : 640;
    this.shots.push({ x: fromX, y: fromY, vx: dx / L * v, vy: dy / L * v, life: owner === 'bichi' ? 1.1 : 0.85, sp, owner, target, gy: fromY + 60 });
  }
  wordPop(x, y, w) {
    const t = this.add.text(x, y, w, { fontFamily: FONT_T, fontSize: 30, color: '#ffd84a', stroke: INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(15000).setAngle(-6);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }
  /* ---------- hablar, abrir, usar ---------- */
  interact() {
    const P = this.P, near = (x, y, r = 90) => dist(P.x, P.y, x, y) < r;
    for (const n of this.npcs) if (near(n.x, n.y, 110)) { this.talk(n); return true; }
    for (const it of this.items) {
      if (it.t === 'cartel' && near(it.x, it.y)) { this.say(it.read); return true; }
      if (it.t === 'cofre' && it.vis && !SAVE.got[it.id] && near(it.x, it.y, 100)) { this.openChest(it); return true; }
      if (it.t === 'piedra' && near(it.x, it.y, 100)) { this.usePiedra(it); return true; }
    }
    if (this.gate && near(this.gate.x - 20, this.gate.y - 40, 130)) {
      if (SAVE.tools[this.gate.need]) this.openGate(); else this.say(DLG.reja);
      return true;
    }
    const h = this.room.hook;
    if (h && !SAVE.F[h.flag] && near(h.x, h.y + 20, 130)) { if (SAVE.tools.gancho) this.useHook(h); else this.say(DLG.aro); return true; }
    if (this.crystal && near(this.crystal.x, this.crystal.y, 80)) { this.takeCrystal(); return true; }
    return false;
  }
  talk(n) {
    const F = SAVE.F, clear = this.liveBugs() === 0;
    let list = DLG[n.talk], done = null;
    if (n.talk === 'kiosquero') {
      if (F.kiosOk) list = DLG.kiosqueroFin;
      else if (clear) { list = DLG.kiosqueroOk; done = () => { F.kiosOk = 1; SAVE.maxHearts = Math.min(5, SAVE.maxHearts + 1); SAVE.hearts = SAVE.maxHearts; SAVE.hp = 100; SFX.fig(); n.sp.setFrame(0); store(); }; }
    } else if (n.talk === 'cuidacoches') {
      if (F.cuidaOk) list = DLG.cuidacochesFin;
      else if (clear) { list = DLG.cuidacochesOk; done = () => { F.cuidaOk = 1; SAVE.ammo += 20; SFX.pick(); n.sp.setFrame(1); store(); }; }
    } else if (n.talk === 'sopaipillas') done = () => { SAVE.hearts = SAVE.maxHearts; SAVE.hp = 100; SFX.pick(); store(); };
    else if (n.talk === 'tito') {
      if (F.rec2 && !F.acto1) { list = DLG.cierreTito; done = () => { F.acto1 = 1; store(); }; }
      else list = F.acto1 ? DLG.titoFin : (F.ros && !F.rec2) ? DLG.titoRos : DLG.tito;
    } else if (n.talk === 'nahir' && !SAVE.tools.desmutador) { list = DLG.nahirLab.concat(DLG.nahirLab2); done = () => { SAVE.tools.desmutador = 1; store(); }; }
    this.say(list, done);
  }
  openChest(it) {
    SAVE.got[it.id] = 1; SFX.fig();
    it.sp.setTexture('obj-cofre-abierto').setVisible(true);
    const tex = TOOL_ICON[it.gives], ic = this.add.image(it.x, it.y - 50, tex).setScale(ASSETS[tex].s * 1.4).setDepth(9000);
    this.tweens.add({ targets: ic, y: it.y - 130, duration: 600, ease: 'Back.out' });
    this.P.pose = 3; this.P.poseT = 1.4;
    this.sparkle(it.x, it.y - 120);
    this.time.delayedCall(700, () => this.say(DLG[it.gives], () => { ic.destroy(); SAVE.tools[it.gives] = 1; store(); }));
  }
  openGate() {
    const g = this.gate; this.gate = null; SAVE.got[g.id] = 1; store(); SFX.tunnel();
    g.sp.setTexture('obj-reja-1');
    const R = this.room; R.solids.splice(R.solids.indexOf(g.solid), 1);
    this.tweens.add({ targets: g.sp, alpha: 0, delay: 600, duration: 500 });
    this.hud.toast('¡La reja se abrió!', 300, 1600);
  }
  useHook(h) {
    const P = this.P; this.leaving = true; SFX.sling();
    P.pose = -2; P.poseT = 1.2;
    const hx = P.x, hy = P.y - 70 * sizeAt(this.room, P.y), g = this.chain;
    const tw = { k: 0 };
    this.tweens.add({ targets: tw, k: 1, duration: 350, onUpdate: () => { g.clear(); g.lineStyle(4, 0x555566, 1); g.lineBetween(hx, hy, hx + (h.x - hx) * tw.k, hy + (h.y - hy) * tw.k); },
      onComplete: () => {
        SFX.boom(); this.cameras.main.shake(300, 0.008);
        this.time.delayedCall(400, () => {
          g.clear(); SAVE.F[h.flag] = 1; store(); this.leaving = false;
          if (this.water) { const R = this.room; R.solids.splice(R.solids.indexOf(this.water.solid), 1); this.tweens.add({ targets: this.water, a: 0, duration: 800 }); }
          this.say(DLG.compuertaOk);
        });
      } });
  }
  usePiedra(it) {
    if (!it.grow && !SAVE.tools.desmutador) return;
    this.leaving = true; SFX.beam(); this.P.pose = 3; this.P.poseT = 9;
    const f = this.add.rectangle(GW / 2, GH / 2, GW, GH, 0xc9a2ff, 0).setDepth(24000);
    this.tweens.add({ targets: this.pS, scale: this.pS.scale * (it.grow ? 1.6 : 0.3), duration: 600 });
    this.tweens.add({ targets: f, fillAlpha: 1, duration: 650, onComplete: () => { it.grow ? SFX.pick() : SFX.shrink(); this.scene.start('Room', { room: it.to, at: it.at, dir: 'abajo', shrink: 1 }); } });
  }
  takeCrystal() {
    const c = this.crystal; this.crystal = null; SFX.cristal();
    c.sp.destroy(); this.P.pose = 3; this.P.poseT = 99;
    const kc = sizeAt(this.room, this.P.y), hold = this.add.image(this.P.x, this.P.y - 150 * kc, 'obj-cristal').setScale(ASSETS['obj-cristal'].s * 1.2).setDepth(9000);
    c.g.setPosition(this.P.x, this.P.y - 150 * kc).setDepth(8999);
    const flash = (then) => {
      SFX.memoria(); stopMusic(); this.leaving = true; hold.destroy();
      const w = this.add.rectangle(GW / 2, GH / 2, GW, GH, 0xfff2b0, 0).setDepth(25000);
      this.tweens.add({ targets: w, fillAlpha: 1, duration: 1200, onComplete: then });
    };
    if (this.key === 'ros-jefe') {
      this.say(DLG.cristalRos, () => flash(() => { SAVE.F.ros = 1; SAVE.cris = Math.max(SAVE.cris, 2); store();
        this.scene.start('Comic', { list: 'rostro', next: { scene: 'Room', data: { room: 'hangar', after: 'ros' } } }); }));
      return;
    }
    if (this.key === 'canal') { this.say(DLG.cristalCanal, () => flash(() => this.scene.start('Sigilo', { room: 'vinanoche', intro: true }))); return; }
    this.say(DLG.cristal, () => { SAVE.F.cristal = 1; store(); flash(() => this.scene.start('Recuerdo', { intro: true })); });
  }
  /* ---------- jefes ---------- */
  makeBoss(kind) {
    const R = this.room;
    const b = { kind, st: 'wait', t: 0, hits: 0, flash: 0, x: 640, y: 380, vx: 0, vy: 0, face: 1 };
    if (kind === 'mantis') { b.hp = b.max = 10; b.name = 'MANTIS DE LAS ROSAS'; }
    else { b.hp = b.max = 9; b.name = 'NINFA DEL CANAL'; b.spots = [[385, 300], [385, 470], [868, 300], [868, 470], [625, 620], [625, 140]]; b.spot = 2; [b.x, b.y] = b.spots[2]; }
    b.sh = this.add.image(b.x, b.y, 'sombra').setAlpha(0.3).setScale(2.2, 1.2);
    b.sp = this.add.sprite(b.x, b.y, kind, 0).setOrigin(0.5, 0.95);
    if (kind === 'ninfa') { b.sp.setFrame(1).setAlpha(0.85); b.sh.setVisible(false); }
    b.bar = this.add.graphics().setDepth(19500);
    b.label = this.add.text(GW / 2, 662, b.name, { fontFamily: FONT_T, fontSize: 24, color: '#fff', stroke: INK, strokeThickness: 6 }).setOrigin(0.5).setDepth(19501);
    this.boss = b;
  }
  bossScale(b) { const R = this.room; return ASSETS[b.kind].s * sizeAt(R, b.y) / R.size * (b.kind === 'ninfa' ? 1.1 : 1.35); }
  bossVulnerable(b) { return b && b.hp > 0 && (b.kind === 'mantis' ? b.st !== 'guard' && b.st !== 'wait' : ['up', 'bite', 'spit', 'dizzy'].includes(b.st)); }
  hitBoss(b, owner) {
    if (!this.bossVulnerable(b)) {
      SFX.empty(); this.wordPop(b.x, b.y - 200, b.kind === 'mantis' ? '¡Se cubre!' : '¡Está abajo del agua!'); return;
    }
    const dmg = b.st === 'dizzy' && owner === 'bichi' ? 2 : 1;
    b.hp -= dmg; b.flash = 0.15; SFX.hit();
    if (b.hp <= 0) return this.bossDown(b);
    if (b.st !== 'dizzy' && ++b.hits >= 3) {
      b.hits = 0; b.st = 'dizzy'; b.t = b.kind === 'mantis' ? 2.6 : 2.4; b.sp.setFrame(4); SFX.shrink();
      const k = this.bossScale(b) / ASSETS[b.kind].s;
      b.mareo = this.add.sprite(b.x, b.y - 230 * k, 'fx-mareo').setScale(ASSETS['fx-mareo'].s * 2).setDepth(b.y + 5).play('mareo');
    }
  }
  bossDown(b) {
    b.st = 'dead'; SFX.shrink(); SFX.win(); b.mareo && b.mareo.destroy(); b.bar.destroy(); b.label.destroy();
    SAVE.F[b.kind] = 1; store();
    const chica = b.kind + '-chica';
    this.cameras.main.flash(300, 255, 240, 180);
    b.sp.setTexture(chica).setFrame(0).setAlpha(1).setScale(ASSETS[chica].s * 2.4);
    this.tweens.add({ targets: b.sp, scale: ASSETS[chica].s, duration: 700, ease: 'Back.in' });
    const ty = b.kind === 'mantis' ? 150 : 720;
    this.tweens.add({ targets: [b.sp, b.sh], x: b.kind === 'mantis' ? 1000 : b.x, y: ty, alpha: 0, delay: 1100, duration: 1500 });
    this.foeShots.forEach(s => s.sp.destroy()); this.foeShots = [];
    this.time.delayedCall(1400, () => {
      const cx = b.kind === 'mantis' ? 640 : 625, cy = b.kind === 'mantis' ? 430 : 330;
      this.room.crystal = [cx, cy]; this.showCrystal(true);
      const id = 'hc-' + b.kind; if (!SAVE.got[id]) this.addItem({ id, t: 'corazon-max', x: cx + 90, y: cy + 50 });
      this.say(b.kind === 'mantis' ? DLG.mantisFin : DLG.ninfaFin);
    });
  }
  foeShot(x, y, tx, ty, tex, v, scale) {
    const L = Math.max(1, dist(x, y, tx, ty)), sp = this.add.image(x, y, tex).setScale(scale).setDepth(9500);
    this.foeShots.push({ x, y, vx: (tx - x) / L * v, vy: (ty - y) / L * v, sp, life: 2.6 });
  }
  updateBoss(dt, time, busy) {
    const b = this.boss; if (!b || b.st === 'dead') return;
    const P = this.P, R = this.room;
    b.flash -= dt;
    if (b.st !== 'wait' && !busy) b.t -= dt;
    if (b.kind === 'mantis') {
      const dp = dist(b.x, b.y, P.x, P.y);
      if (b.st === 'go') { if (b.t <= 0) { b.st = 'walk'; b.t = 1.4; } }
      else if (b.st === 'walk') {
        if (!busy) {
          const tx = P.x + (P.x < 640 ? 160 : -160), ty = Phaser.Math.Clamp(P.y - 40, 300, 560), L = Math.max(1, dist(b.x, b.y, tx, ty));
          if (L > 20) { b.x += (tx - b.x) / L * 85 * dt; b.y += (ty - b.y) / L * 85 * dt; }
          b.face = P.x < b.x ? -1 : 1;
        }
        b.sp.setFrame(0);
        if (b.t <= 0) {
          if (dp < 220) { b.st = 'wind'; b.t = 0.55; }
          else if (Math.random() < 0.4) { b.st = 'guard'; b.t = 1.4; }
          else { b.st = 'aim'; b.t = 0.55; }
        }
      } else if (b.st === 'wind') { b.sp.setFrame(1); if (b.t <= 0) { b.st = 'slash'; b.t = 0.35; SFX.hit(); if (dp < 210 && Math.abs(P.y - b.y) < 110) this.hurt(25, b.x, b.y); } }
      else if (b.st === 'slash') { b.sp.setFrame(2); if (b.t <= 0) { b.st = 'walk'; b.t = rnd(1, 1.6); } }
      else if (b.st === 'guard') { b.sp.setFrame(1); if (b.t <= 0) { b.st = 'walk'; b.t = 0.6; } }
      else if (b.st === 'aim') {
        b.sp.setFrame(3);
        if (b.t <= 0) {
          SFX.hielo(); const k = this.bossScale(b) / ASSETS.mantis.s, hx = b.x + b.face * 120 * k, hy = b.y - 120 * k;
          this.foeShot(hx, hy, P.x, P.y - 40, 'fx-hielo', 380, ASSETS['fx-hielo'].s);
          if (b.hp <= 5) { this.foeShot(hx, hy, P.x + 120, P.y - 40, 'fx-hielo', 360, ASSETS['fx-hielo'].s); this.foeShot(hx, hy, P.x - 120, P.y - 40, 'fx-hielo', 360, ASSETS['fx-hielo'].s); }
          b.st = 'walk'; b.t = rnd(1, 1.8);
        }
      } else if (b.st === 'dizzy') { b.sp.setFrame(4); if (b.t <= 0) { b.st = 'walk'; b.t = 1; b.mareo && b.mareo.destroy(); } }
      if (!busy && b.st !== 'dizzy' && dp < 70 && Math.abs(P.y - b.y) < 50) this.hurt(20, b.x, b.y);
      b.sp.flipX = b.face < 0; // la mantis mira a la derecha en el dibujo
      b.sh.setPosition(b.x, b.y).setDepth(b.y - 1);
    } else {
      // ninfa: nada abajo del agua, asoma en un lugar y ataca
      const dp = dist(b.x, b.y, P.x, P.y);
      if (b.st === 'go') { if (b.t <= 0) this.ninfaDive(b); }
      else if (b.st === 'under') { b.sp.setFrame(1).setAlpha(0.8); if (b.t <= 0) { b.st = 'up'; b.t = 1.4; SFX.splash(); b.sp.setAlpha(1); } }
      else if (b.st === 'up') {
        b.sp.setFrame(0);
        if (b.t <= 0) { if (dp < 250) { b.st = 'bite'; b.t = 0.7; } else { b.st = 'spit'; b.t = 0.6; } }
      } else if (b.st === 'bite') {
        b.sp.setFrame(2); if (!b.bit && b.t < 0.35) { b.bit = 1; SFX.hit(); if (dp < 250) this.hurt(25, b.x, b.y); }
        if (b.t <= 0) { b.bit = 0; this.ninfaDive(b); }
      } else if (b.st === 'spit') {
        b.sp.setFrame(3);
        if (!b.spat && b.t < 0.3) {
          b.spat = 1; SFX.splash(); const k = this.bossScale(b) / ASSETS.ninfa.s, hx = b.x + (b.sp.flipX ? -90 : 90) * k, hy = b.y - 90 * k;
          this.foeShot(hx, hy, P.x, P.y - 30, 'agua', 340, 1.2);
          if (b.hp <= 5) { this.foeShot(hx, hy, P.x + 110, P.y - 30, 'agua', 320, 1.2); this.foeShot(hx, hy, P.x - 110, P.y - 30, 'agua', 320, 1.2); }
        }
        if (b.t <= 0) { b.spat = 0; this.ninfaDive(b); }
      } else if (b.st === 'dizzy') { b.sp.setFrame(4); if (b.t <= 0) { b.mareo && b.mareo.destroy(); this.ninfaDive(b); } }
      if (b.st !== 'under') b.sp.flipX = P.x < b.x;
    }
    b.sp.setPosition(b.x, b.y).setDepth(b.y).setScale(this.bossScale(b));
    if (b.mareo) b.mareo.setPosition(b.x, b.y - 230 * this.bossScale(b) / ASSETS[b.kind].s);
    b.sp.setTint(b.flash > 0 ? 0xff7a7a : 0xffffff);
    const g = b.bar; g.clear();
    g.fillStyle(0x1a0d2e, 0.85); g.fillRoundedRect(GW / 2 - 254, 684, 508, 22, 11);
    g.fillStyle(0xff4f7b, 1); g.fillRoundedRect(GW / 2 - 250, 688, 500 * Math.max(0, b.hp) / b.max, 14, 7);
  }
  ninfaDive(b) {
    b.st = 'under'; b.t = 1.2;
    let n; do { n = (Math.random() * b.spots.length) | 0; } while (n === b.spot);
    b.spot = n; const [x, y] = b.spots[n];
    this.tweens.add({ targets: b, x, y, duration: 1000, ease: 'Sine.inOut' });
  }
  /* ---------- cada cuadro ---------- */
  update(time, dms) {
    const dt = Math.min(dms / 1000, 0.05), P = this.P, R = this.room, ctl = this.ctl;
    ctl.charge = Math.min(1, ctl.charge + dt / 7);
    ctl.update();
    if (ctl.take('menu') && !this.paused) { this.paused = true; ctl.hidden = true; pauseMenu(this, () => { this.paused = false; ctl.hidden = false; ctl.clear(); }); }
    if (this.paused) return;
    this.dlg.update(dt, ctl);
    const busy = this.dlg.active || this.leaving;
    // --- Chispa ---
    let mx = 0, my = 0;
    if (!busy && P.hurtT <= 0 && P.poseT <= 0) { mx = ctl.vx; my = ctl.vy; }
    const kP = sizeAt(R, P.y), hw = 13 * kP, sp = 230 * kP;
    let pushing = false;
    if (mx || my) {
      const nx = P.x + mx * sp * dt, ny = P.y + my * sp * dt;
      if (canStand(R, nx, P.y, hw)) P.x = nx; if (canStand(R, P.x, ny, hw)) P.y = ny;
      const L = Math.hypot(mx, my); P.fx = mx / L; P.fy = my / L;
      if (Math.abs(mx) > Math.abs(my) * 0.9) { P.dir = 'der'; P.flip = mx < 0; } else P.dir = my > 0 ? 'abajo' : 'arriba';
      const last = this.trail[this.trail.length - 1];
      if (!last || dist(last[0], last[1], P.x, P.y) > 7) { this.trail.push([P.x, P.y]); if (this.trail.length > 60) this.trail.shift(); }
      pushing = this.tryPush(mx, my, hw, dt);
    }
    if (!pushing) P.pushT = 0;
    P.shootT -= dt; P.hurtT -= dt; P.inv -= dt; P.poseT -= dt; if (P.poseT <= 0) P.pose = -1;
    // acción: hablar/leer/agarrar o gomera
    if (!busy && ctl.take('act')) {
      if (!this.interact()) {
        if (SAVE.ammo > 0) {
          SAVE.ammo--; P.shootT = 0.26; SFX.sling();
          this.fire(P.x + P.fx * 20 * kP, P.y - 62 * kP + P.fy * 10, P.fx, P.fy, 'chispa');
        } else { SFX.empty(); this.wordPop(P.x, P.y - 150, '¡Sin carozos!'); }
      }
    }
    ctl.take('any');
    // Bichi tira
    if (!busy && ctl.take('bichi')) {
      if (ctl.charge < 1) { SFX.empty(); }
      else {
        const live = this.bugs.filter(b => b.st !== 'gone');
        let best = null, bd = 560; for (const b of live) { const d = dist(b.x, b.y, this.B.x, this.B.y); if (d < bd) { bd = d; best = b; } }
        const bo = this.boss && this.boss.hp > 0 && this.boss.st !== 'dead' && this.boss.st !== 'wait' ? this.boss : null;
        if (!best && bo) best = { x: bo.x, y: bo.y - 80, boss: bo };
        if (best) { ctl.charge = 0; SFX.bichi(); this.B.act = 0.5; this.bS.flipX = best.x < this.B.x; { const kb = sizeAt(R, this.B.y); this.fire(this.B.x, this.B.y - 40 * kb, best.x - this.B.x, best.y - 30 * kb - (this.B.y - 40 * kb), 'bichi', best.boss ? null : best); } }
        else this.wordPop(this.B.x, this.B.y - 90, 'No hay bichos cerca');
      }
    }
    // sin carozos: Bichi consigue
    if (SAVE.ammo === 0 && !busy) { this.ammoT += dt; if (this.ammoT > 9) { this.ammoT = 0; SAVE.ammo = 4; SFX.pick(); this.wordPop(this.B.x, this.B.y - 90, '¡Te conseguí carozos!'); store(); } } else this.ammoT = 0;
    // ¿va montada en Bichi? (achicada, sobre el agua)
    const riding = R.tiny && R.bridge.some(p => inPoly(P.x, P.y, p));
    // dibujo de Chispa
    const s = this.pS;
    if (riding) {
      const tex = 'montada-' + P.dir;
      if (mx || my) { if (s.texture.key !== tex) this.setTex(s, tex, 0); if (s.anims.currentAnim?.key !== 'mo-' + P.dir || !s.anims.isPlaying) s.play('mo-' + P.dir); }
      else { s.anims.stop(); this.setTex(s, tex, 0); }
      s.flipX = P.dir === 'der' && P.flip;
    } else if (P.hurtT > 0) { s.anims.stop(); this.setTex(s, 'chispa-acc', 2); s.flipX = P.flip; }
    else if (P.pose === -2) { s.anims.stop(); this.setTex(s, 'chispa-gancho', 2); s.flipX = false; }
    else if (P.pose >= 0) { s.anims.stop(); this.setTex(s, 'chispa-acc', P.pose); s.flipX = false; }
    else if (pushing && P.pushT > 0.12) { s.anims.stop(); this.setTex(s, 'chispa-tirar', Math.floor(time / 250) % 2); s.flipX = P.fx > 0.3 ? true : P.fx < -0.3 ? false : P.flip; }
    else if (P.shootT > 0) {
      s.anims.stop(); const f = P.dir === 'abajo' ? 0 : P.dir === 'arriba' ? 2 : 4;
      this.setTex(s, 'chispa-gomera', f + (P.shootT < 0.15 ? 1 : 0)); s.flipX = P.dir === 'der' && P.flip;
    } else {
      const tex = 'chispa-' + P.dir;
      if (mx || my) { if (s.texture.key !== tex) this.setTex(s, tex, 1); if (s.anims.currentAnim?.key !== 'ch-' + P.dir || !s.anims.isPlaying) s.play('ch-' + P.dir); }
      else { s.anims.stop(); this.setTex(s, tex, 0); }
      s.flipX = P.dir === 'der' && P.flip;
    }
    if (!this.leaving || P.pose !== 3 || P.poseT < 5) s.setScale(ASSETS[s.texture.key].s * kP);
    s.setPosition(P.x, P.y).setDepth(P.y); this.pSh.setPosition(P.x, P.y).setDepth(P.y - 1).setScale(0.62 * kP, 0.62 * kP);
    s.setAlpha(P.inv > 0 ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
    // --- recortes: profundidad según dónde está Chispa y copas transparentes ---
    for (const o of this.occs) {
      if (o.bl) o.img.setDepth(baseAt(o.bl, P.x));
      if (o.fade) {
        const kk = sizeAt(R, P.y), behind = P.y - 140 * kk < o.top + o.h && P.y > o.top && P.x + 25 > o.x && P.x - 25 < o.x + o.w;
        o.img.alpha += ((behind ? 0.45 : 1) - o.img.alpha) * Math.min(1, dt * 8);
      }
    }
    // --- Bichi sigue a Chispa ---
    const B = this.B, kB = sizeAt(R, B.y), tgt = this.trail.length > 12 ? this.trail[this.trail.length - 12] : [P.x - 60 * kP, P.y + 8];
    if (riding) { B.x = P.x; B.y = P.y; this.bS.setVisible(false); this.bSh.setVisible(false); }
    else {
      this.bS.setVisible(true); this.bSh.setVisible(true);
      let bdx = tgt[0] - B.x, bdy = tgt[1] - B.y; const bl = Math.hypot(bdx, bdy);
      let bm = false;
      if (bl > 10 && dist(B.x, B.y, P.x, P.y) > 56 * kB) { const v = Math.min(bl * 4, 300 * kB) * dt; const nx = B.x + bdx / bl * v, ny = B.y + bdy / bl * v; if (canStand(R, nx, ny, 8 * kB) || bl > 160 * kB) { B.x = nx; B.y = ny; } bm = true; if (Math.abs(bdx) > Math.abs(bdy)) { B.dir = 'der'; B.flip = bdx < 0; } else B.dir = bdy > 0 ? 'abajo' : 'arriba'; }
      B.act -= dt;
      const bs = this.bS;
      if (B.act > 0) { if (bs.texture.key !== 'bichi-acc') this.setTex(bs, 'bichi-acc', 4); if (bs.anims.currentAnim?.key !== 'bi-tira') bs.play('bi-tira'); }
      else if (bm) { const tex = 'bichi-' + B.dir; if (bs.texture.key !== tex) this.setTex(bs, tex, 1); if (bs.anims.currentAnim?.key !== 'bi-' + B.dir || !bs.anims.isPlaying) bs.play('bi-' + B.dir); bs.flipX = B.dir === 'der' && B.flip; }
      else if (this.dlg.active) { if (bs.texture.key !== 'bichi-acc') this.setTex(bs, 'bichi-acc', 2); if (bs.anims.currentAnim?.key !== 'bi-canta') bs.play('bi-canta'); bs.flipX = B.x > P.x; }
      else { bs.anims.stop(); this.setTex(bs, 'bichi-' + B.dir, 0); bs.flipX = B.dir === 'der' && B.flip; }
      bs.setScale(ASSETS[bs.texture.key].s * kB);
      bs.setPosition(B.x, B.y).setDepth(B.y); this.bSh.setPosition(B.x, B.y).setDepth(B.y - 1).setScale(0.55 * kB, 0.5 * kB);
    }
    // --- Pepita revolotea sobre el hombro (crece con cada cristal) ---
    const grow = 1 + 0.12 * (SAVE.cris || 0);
    const side = P.dir === 'der' ? (P.flip ? 1 : -1) : 0.7;
    const px = P.x + side * 42 * kP, py = P.y - (riding ? 190 : 150) * kP + Math.sin(time / 260) * 8;
    this.pe.x += (px - this.pe.x) * Math.min(1, dt * 5); this.pe.y += (py - this.pe.y) * Math.min(1, dt * 5);
    this.peS.setPosition(this.pe.x, this.pe.y).setDepth(P.y + 30).setScale(ASSETS.pepita.s * kP * grow); this.peS.flipX = this.pe.x > P.x;
    this.peG.setPosition(this.pe.x + (this.peS.flipX ? 12 : -12), this.pe.y + 10).setDepth(P.y + 29).setScale(1.1 * kP * grow).setAlpha(0.55 + Math.sin(time / 180) * 0.15);
    // --- carozos en vuelo ---
    for (const sh of this.shots) {
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt; sh.sp.setPosition(sh.x, sh.y).setRotation(sh.sp.rotation + dt * 14).setDepth(sh.y + 60);
      for (const b of this.bugs) { const kb = sizeAt(R, b.y) * (b.c.sz || 1); if (b.st !== 'gone' && dist(sh.x, sh.y, b.x, b.y - (b.c.fly ? 60 : 30) * kb) < 46 * kb && (!sh.target || sh.target === b)) { sh.life = 0; this.hitBug(b, sh.owner); break; } }
      const bo = this.boss;
      if (sh.life > 0 && bo && bo.hp > 0 && bo.st !== 'dead' && bo.st !== 'wait') {
        const k = this.bossScale(bo) / ASSETS[bo.kind].s;
        if (Math.abs(sh.x - bo.x) < 110 * k && sh.y > bo.y - 230 * k && sh.y < bo.y + 10) { sh.life = 0; this.hitBoss(bo, sh.owner); }
      }
      if (sh.life <= 0) sh.sp.destroy();
    }
    this.shots = this.shots.filter(s => s.life > 0);
    // --- disparos de los jefes ---
    for (const f of this.foeShots) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; f.sp.setPosition(f.x, f.y).setRotation(f.sp.rotation + dt * 6);
      if (!busy && dist(f.x, f.y, P.x, P.y - 40 * kP) < 36 * kP + 10) { f.life = 0; this.hurt(20, f.x, f.y); }
      if (f.life <= 0 || f.x < -40 || f.x > GW + 40 || f.y < -40 || f.y > GH + 40) { f.life = 0; f.sp.destroy(); }
    }
    this.foeShots = this.foeShots.filter(f => f.life > 0);
    this.updateBoss(dt, time, busy);
    // --- bichos ---
    for (const b of this.bugs) {
      const c = b.c, kb = sizeAt(R, b.y) * (c.sz || 1), lift = c.fly ? 46 * kb + Math.sin(time / 140 + b.ph) * 6 : 0;
      if (b.st === 'gone') { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; b.sp.setPosition(b.x, b.y - lift).setDepth(b.y); b.sh.setPosition(b.x, b.y).setScale(0.35, 0.3); continue; }
      if (b.st === 'dizzy') {
        b.t -= dt; this.bugTex(b, c.m, 0, b.type === 'esc' ? 'esc-mareo' : null); if (b.t <= 0) b.st = 'walk';
        b.sp.setScale(ASSETS[c.m].s * kb).setPosition(b.x, b.y - lift * 0.5).setDepth(b.y); b.sh.setPosition(b.x, b.y).setDepth(b.y - 1).setScale(0.9 * kb, 0.7 * kb); continue;
      }
      const dp = dist(b.x, b.y, P.x, P.y);
      b.turn -= dt;
      if (!busy && dp < 270) { b.vx = (P.x - b.x) / dp * c.v * kb; b.vy = (P.y - b.y) / dp * c.v * kb; }
      else if (b.turn <= 0) { b.turn = rnd(1.2, 2.8); const a = rnd(0, Math.PI * 2), v = Math.random() < 0.25 ? 0 : c.v * 0.6; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; }
      if (busy) { b.vx *= 0.9; b.vy *= 0.9; }
      const ok = (x, y) => c.fly ? inPoly(x, y, R.walk) : canStand(R, x, y, 20 * kb);
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (ok(nx, b.y) && nx > 30 && nx < GW - 30) b.x = nx; else { b.vx *= -1; b.turn = 0.6; }
      if (ok(b.x, ny) && ny > 40) b.y = ny; else { b.vy *= -1; b.turn = 0.6; }
      const moving = Math.hypot(b.vx, b.vy) > 5;
      if (c.one) { this.bugTex(b, c.l, 0, moving ? b.type + '-l' : null); b.sp.flipX = b.vx < 0; }
      else if (moving && Math.abs(b.vx) > Math.abs(b.vy)) { this.bugTex(b, c.l, 0, b.type === 'esc' ? 'esc-lado' : b.type + '-l'); b.sp.flipX = b.vx < 0; }
      else if (moving && b.vy < 0) { this.bugTex(b, c.b, 0, b.type === 'esc' ? null : b.type + '-b'); b.sp.flipX = false; }
      else { this.bugTex(b, c.f, 0, b.type === 'esc' || !moving ? null : b.type + '-f'); b.sp.flipX = false; }
      let yy = b.y - lift; if (moving && b.type === 'esc' && b.tex !== 'esc-lado') yy -= Math.abs(Math.sin(time / 90)) * 3;
      b.sp.setPosition(b.x, yy).setDepth(b.y).setScale(ASSETS[b.tex].s * kb); b.sh.setPosition(b.x, b.y).setDepth(b.y - 1).setScale((c.fly ? 0.6 : 0.9) * kb, (c.fly ? 0.45 : 0.7) * kb);
      if (!busy && dp < 50 * kb && Math.abs(b.y - P.y) < 34 * kb) this.hurt(c.dmg, b.x, b.y);
    }
    this.bugs = this.bugs.filter(b => !(b.st === 'gone' && b.t <= 0 && (b.sp.destroy(), b.sh.destroy(), true)));
    // --- espinas de hielo ---
    const S = this.spikes;
    if (S && !S.off) {
      S.t -= dt; if (S.t <= 0) { S.up = !S.up; S.t = S.up ? 1.3 : 1.5; if (S.up) SFX.hielo(); S.list.forEach(o => o.sp.setTexture(S.up ? 'obj-espinas-1' : 'obj-espinas-0')); }
      if (S.up && !busy) for (const o of S.list) if (Math.abs(P.x - o.x) < 30 && Math.abs(P.y - o.y) < 24) { this.hurt(20, o.x, o.y - 40); break; }
      if (dist(P.x, P.y, S.button[0], S.button[1]) < 36) {
        S.off = true; SAVE.F[S.flag] = 1; store(); SFX.tunnel(); S.btn.setTexture('obj-baldosa-1');
        S.list.forEach(o => o.sp.setTexture('obj-espinas-0')); this.hud.toast('¡Las espinas de hielo se escondieron!', 300, 1800);
      }
    }
    // --- agua de la compuerta ---
    if (this.water) {
      const w = this.water, g = w.g, [x0, y0, x1, y1] = w.rect; g.clear();
      if (w.a > 0.01) {
        g.fillStyle(0x3d8fd6, 0.75 * w.a); g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.lineStyle(3, 0xd8f2ff, 0.8 * w.a);
        for (let i = 0; i < 5; i++) { const xx = x0 + ((time / 6 + i * 60) % (x1 - x0)); g.lineBetween(xx, y0 + 10 + i * 12, Math.min(x1, xx + 30), y0 + 14 + i * 12); }
      }
    }
    // --- objetos que se juntan solos ---
    for (const it of this.items) {
      if (!['carozos', 'corazon', 'corazon-max'].includes(it.t) || it.done) continue;
      if (dist(P.x, P.y, it.x, it.y) < 50) {
        it.done = true; SAVE.got[it.id] = 1; SFX.pick();
        this.tweens.add({ targets: it.sp, y: it.y - 70, alpha: 0, duration: 400, onComplete: () => it.sp.destroy() });
        if (it.gl) it.gl.destroy();
        if (it.t === 'carozos') { SAVE.ammo += 8; this.wordPop(it.x, it.y - 60, '+8 carozos'); if (!SAVE.F.carozos) { SAVE.F.carozos = 1; this.time.delayedCall(450, () => this.say(DLG.carozos)); } }
        if (it.t === 'corazon') { SAVE.hp = 100; SAVE.hearts = SAVE.maxHearts; this.wordPop(it.x, it.y - 60, '¡Vida llena!'); }
        if (it.t === 'corazon-max') { SAVE.maxHearts = Math.min(5, SAVE.maxHearts + 1); SAVE.hearts = SAVE.maxHearts; SAVE.hp = 100; SFX.fig(); this.hud.toast('¡Un corazón más!', 300, 1600); }
        store();
      }
    }
    // --- salidas ---
    this.exitLock -= dt; this.msgT -= dt;
    if (!busy && this.exitLock <= 0) for (const e of R.exits) {
      const inside = e.p ? inPoly(P.x, P.y, e.p) : inRect(P.x, P.y, e.r);
      if (!inside) continue;
      if (!cond(e.need, this)) {
        if (this.msgT <= 0) { this.msgT = 2.5; this.hud.toast(e.msg || 'Todavía no se puede pasar.', 300, 2000); SFX.empty(); }
        const cx = e.p ? e.p.reduce((a, q) => a + q[0], 0) / e.p.length : (e.r[0] + e.r[2]) / 2, cy = e.p ? e.p.reduce((a, q) => a + q[1], 0) / e.p.length : (e.r[1] + e.r[3]) / 2;
        const L = Math.max(1, dist(P.x, P.y, cx, cy)), bx = P.x - (cx - P.x) / L * 6, by = P.y - (cy - P.y) / L * 6;
        if (canStand(R, bx, by, hw)) { P.x = bx; P.y = by; }
        continue;
      }
      SFX.tunnel(); this.go(e.to, e.at, e.dir); break;
    }
    this.hud.set(SAVE.hearts, SAVE.maxHearts, SAVE.hp, SAVE.ammo);
    this.hud.tools(SAVE.tools);
  }
  tryPush(mx, my, hw, dt) {
    if (!this.blocks.length) return false;
    const P = this.P, ax = Math.abs(mx) > Math.abs(my), d = ax ? [Math.sign(mx), 0] : [0, Math.sign(my)];
    const tx = P.x + d[0] * (hw + 8), ty = P.y + d[1] * 10;
    const blk = this.blocks.find(b => inRect(tx, ty, b.rect));
    if (!blk || blk.moving) return false;
    P.pushT += dt;
    if (P.pushT < 0.35) return true;
    if (!SAVE.tools.guantes) { if (!this.toldHeavy) { this.toldHeavy = true; this.say(DLG.pesado); } P.pushT = 0; return true; }
    const R = this.room, step = 90, nx = blk.x + d[0] * step, ny = blk.y + d[1] * step;
    R.solids.splice(R.solids.indexOf(blk.rect), 1);
    const k = sizeAt(R, ny) / R.size, ok = [[-30, -32], [30, -32], [-30, 4], [30, 4]].every(([ox, oy]) => standable(R, nx + ox * k, ny + oy * k));
    R.solids.push(blk.rect);
    P.pushT = 0;
    if (!ok) { SFX.empty(); return true; }
    blk.moving = true; SFX.push();
    this.tweens.add({ targets: blk, x: nx, y: ny, duration: 380, ease: 'Sine.inOut', onUpdate: () => blk.sp.setPosition(blk.x, blk.y).setDepth(blk.y),
      onComplete: () => { blk.moving = false; this.blockRect(blk); SAVE.pos[blk.id] = [nx, ny]; store(); } });
    return true;
  }
  setTex(s, tex, f) { if (s.texture.key !== tex) { s.setTexture(tex, f); feet(s, tex); s.setScale(ASSETS[tex].s); } else s.setFrame(f); }
}

/* ============================================================
   Recuerdo 1: la tormenta dorada (shooter vertical, 2144)
   ============================================================ */
const VOL = {
  tabano: { hp: 2, r: 40, v: 150, pts: 'zig' },
  mosquito: { hp: 1, r: 34, v: 220, pts: 'dive' },
  libelula: { hp: 2, r: 46, v: 170, pts: 'sine' },
  escvol: { hp: 4, r: 44, v: 105, pts: 'straight' },
};
const STORM = 62; // segundos de tormenta
class Recuerdo extends Phaser.Scene {
  constructor() { super('Recuerdo'); }
  init(d) { this.intro = d.intro; }
  create() {
    const a = ASSETS.tormenta, sc = GW / a.w; this.bgH = a.h * sc;
    this.bgs = [0, 1].map(() => this.add.image(0, 0, 'tormenta').setOrigin(0).setScale(sc).setDepth(-10)); // la imagen empalma sola arriba con abajo
    this.scroll = 0;
    if (this.renderer.type === Phaser.WEBGL) {
      try { const cm = this.cameras.main.postFX.addColorMatrix(); cm.sepia(); cm.brightness(1.3, true); cm.saturate(0.35, true); this.cameras.main.postFX.addVignette(0.5, 0.5, 0.98, 0.3); } catch (e) {}
    }
    this.pl = { x: GW / 2, y: 600, inv: 0, hearts: 3, cd: 0, side: 1 };
    const av = ASSETS.avioneta;
    this.plS = this.add.image(this.pl.x, this.pl.y, 'avioneta').setScale(av.s * 0.82).setDepth(500);
    this.te = { x: GW / 2 - 220, y: 520, cd: 0.3 };
    this.teS = this.add.image(this.te.x, this.te.y, 'avioneta').setScale(av.s * 0.7).setTint(0x9fc4ff).setDepth(499);
    this.shadow = this.add.image(0, 0, 'avioneta').setScale(av.s * 0.82).setTint(0x000000).setAlpha(0.22).setDepth(-5);
    this.rockets = []; this.foes = []; this.hail = []; this.t = 0; this.spawnT = 1.5; this.hailT = 1; this.done = false; this.started = false;
    this.ctl = new Controls(this, { act: false, bichi: false, stick: false });
    this.hud = new Hud(this, { ammo: false });
    this.dlg = new Dialog(this);
    this.bar = this.add.graphics().setDepth(19000);
    // en el vuelo se maneja arrastrando el dedo en cualquier parte: el avión sigue al dedo
    this.drag = null; this.power = 0; this.pups = [];
    this.input.on('pointerdown', p => { if (p.x > GW - 110 && p.y < 110) return; this.drag = { id: p.id, px: p.x, py: p.y }; });
    this.input.on('pointermove', p => {
      const d = this.drag; if (!d || d.id !== p.id || this.dlg.active) return;
      const P = this.pl; P.x = Phaser.Math.Clamp(P.x + (p.x - d.px) * 1.35, 70, GW - 70); P.y = Phaser.Math.Clamp(P.y + (p.y - d.py) * 1.35, 200, GH - 60);
      P.tilt = Phaser.Math.Clamp((p.x - d.px) * 0.8, -16, 16); d.px = p.x; d.py = p.y;
    });
    this.input.on('pointerup', p => { if (this.drag && this.drag.id === p.id) this.drag = null; });
    this.hint = this.add.text(GW / 2, GH - 120, '☝ Arrastrá el dedo para volar', { fontFamily: FONT_T, fontSize: 30, color: '#fff', stroke: INK, strokeThickness: 7 }).setOrigin(0.5).setDepth(19002).setAlpha(0);
    this.barTxt = this.add.text(GW / 2, 30, 'TORMENTA', { fontFamily: FONT_T, fontSize: 24, color: '#fff', stroke: INK, strokeThickness: 6 }).setOrigin(0.5).setDepth(19001);
    this.cameras.main.fadeIn(900, 255, 242, 176);
    playMusic('tito');
    const go = () => { this.started = true; this.hud.toast('¡Que no caiga granizo en las viñas!', 360, 1800); this.hint.setAlpha(1); this.tweens.add({ targets: this.hint, alpha: 0, delay: 3500, duration: 800 }); };
    if (this.intro) this.time.delayedCall(700, () => this.dlg.show(DLG.rec1Intro, go)); else this.time.delayedCall(400, go);
  }
  spawnFoe() {
    const kind = this.t < 12 ? pick(['tabano', 'mosquito']) : this.t < 30 ? pick(['tabano', 'mosquito', 'libelula']) : pick(['tabano', 'mosquito', 'libelula', 'escvol']);
    const c = VOL[kind], x = rnd(120, GW - 120);
    const sp = this.add.sprite(x, -60, 'vol-' + kind).setScale(ASSETS['vol-' + kind].s * 1.05).setFlipY(true).setDepth(400).play('vol-' + kind);
    this.foes.push({ kind, x, y: -60, x0: x, hp: c.hp, r: c.r, v: c.v * (1 + this.t / 120), sp, t: rnd(0, 6), dead: false });
  }
  spawnHail() {
    const big = Math.random() < 0.25, tex = big ? 'fx-granizo-g' : 'fx-granizo';
    const x = rnd(60, GW - 60), sp = this.add.image(x, -60, tex).setScale(ASSETS[tex].s * (big ? 1.7 : 1.5)).setDepth(450);
    const gl = this.add.image(x, -60, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(big ? 1.1 : 0.8).setAlpha(0.75).setDepth(449);
    this.hail.push({ x, y: -60, vx: rnd(-40, 40), vy: rnd(170, 250), hp: big ? 2 : 1, r: big ? 40 : 27, sp, gl });
  }
  pop(x, y) {
    const e = this.add.sprite(x, y, 'fx-explota').setScale(ASSETS['fx-explota'].s * 0.9).setDepth(600).play('explota');
    e.once('animationcomplete', () => this.tweens.add({ targets: e, alpha: 0, duration: 200, onComplete: () => e.destroy() }));
  }
  hitPlayer() {
    const P = this.pl; if (P.inv > 0 || this.done) return;
    P.hearts--; P.inv = 1.6; SFX.hurt(); this.cameras.main.shake(200, 0.01);
    if (P.hearts <= 0) {
      this.done = true; this.started = false;
      this.dlg.show([['teresa', '¡Tito! ¡Volvé a la base y probemos de nuevo!', 2]], () => this.scene.restart({ intro: false }));
    }
  }
  update(time, dms) {
    const dt = Math.min(dms / 1000, 0.05), P = this.pl, ctl = this.ctl;
    ctl.update();
    if (ctl.take('menu') && !this.paused) { this.paused = true; ctl.hidden = true; pauseMenu(this, () => { this.paused = false; ctl.hidden = false; ctl.clear(); }); }
    if (this.paused) return;
    this.dlg.update(dt, ctl);
    // fondo con viñedos (dos copias, una espejada, para que empalmen)
    this.scroll = (this.scroll + dt * 150) % this.bgH;
    this.bgs[0].y = this.scroll + GH - this.bgH; this.bgs[1].y = this.bgs[0].y - this.bgH;
    // avioneta de Tito
    if (!this.dlg.active) {
      P.x = Phaser.Math.Clamp(P.x + ctl.vx * 820 * dt, 70, GW - 70); P.y = Phaser.Math.Clamp(P.y + ctl.vy * 820 * dt, 200, GH - 60);
      if (ctl.vx) P.tilt = ctl.vx * 14;
    }
    P.inv -= dt; P.tilt = (P.tilt || 0) * Math.max(0, 1 - dt * 6);
    this.plS.setPosition(P.x, P.y).setAngle(P.tilt).setAlpha(P.inv > 0 ? (Math.floor(time / 90) % 2 ? 0.35 : 1) : 1);
    this.shadow.setPosition(P.x + 40, P.y + 60).setAngle(P.tilt);
    // Teresa vuela al lado
    const tx = P.x + (P.x > GW / 2 ? -230 : 230), ty = P.y - 90 + Math.sin(time / 600) * 30;
    this.te.x += (tx - this.te.x) * dt * 1.6; this.te.y += (ty - this.te.y) * dt * 1.6;
    this.teS.setPosition(this.te.x, this.te.y).setAngle(Math.sin(time / 500) * 8);
    if (this.started && !this.done) {
      this.t += dt;
      // cohetes automáticos
      P.cd -= dt; this.te.cd -= dt;
      this.power -= dt;
      if (P.cd <= 0) {
        P.cd = 0.15; SFX.cohete();
        this.rocket(P.x - 40, P.y - 30); this.rocket(P.x + 40, P.y - 30);
        if (this.power > 0) { this.rocket(P.x - 50, P.y - 20, -300); this.rocket(P.x + 50, P.y - 20, 300); this.rocket(P.x, P.y - 50, 0, true); }
      }
      if (this.te.cd <= 0) { this.te.cd = 0.4; this.rocket(this.te.x, this.te.y - 30); }
      for (const u of this.pups) {
        u.y += 140 * dt; u.sp.setPosition(u.x, u.y).setAngle(u.sp.angle + dt * 120); u.gl.setPosition(u.x, u.y);
        if (dist(u.x, u.y, P.x, P.y) < 70) { u.dead = true; this.power = 7; SFX.fig(); this.hud.toast('¡Cohetes dorados!', 300, 1300); }
        if (u.dead || u.y > GH + 40) { u.dead = true; u.sp.destroy(); u.gl.destroy(); }
      }
      this.pups = this.pups.filter(u => !u.dead);
      if (this.t < STORM) {
        this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnFoe(); this.spawnT = Math.max(0.45, 1.3 - this.t / 70); }
        this.hailT -= dt; if (this.hailT <= 0) { this.spawnHail(); this.hailT = Math.max(0.28, 0.75 - this.t / 120); }
      } else if (!this.foes.some(f => !f.dead) && !this.hail.length) {
        this.done = true; this.started = false; SFX.win();
        this.time.delayedCall(700, () => this.dlg.show(DLG.rec1Fin, () => {
          const w = this.add.rectangle(GW / 2, GH / 2, GW, GH, 0xfff2b0, 0).setDepth(25000);
          SFX.memoria(); stopMusic();
          this.tweens.add({ targets: w, fillAlpha: 1, duration: 1400, onComplete: () => this.scene.start('Room', { room: 'esquina', at: [600, 520], after: 'rec1' }) });
        }));
      }
    }
    // cohetes
    for (const r of this.rockets) {
      r.y -= 900 * dt; r.x += (r.vx || 0) * dt; r.sp.setPosition(r.x, r.y);
      for (const f of this.foes) if (!f.dead && dist(r.x, r.y, f.x, f.y) < f.r) { r.dead = true; f.hp--; SFX.hit(); if (f.hp <= 0) this.down(f); break; }
      if (!r.dead) for (const h of this.hail) if (!h.dead && dist(r.x, r.y, h.x, h.y) < h.r + 20) { r.dead = true; h.hp--; if (h.hp <= 0) { h.dead = true; SFX.hielo(); this.flash(h.x, h.y); } break; }
      if (r.y < -60 || r.x < -40 || r.x > GW + 40) r.dead = true;
      if (r.dead) r.sp.destroy();
    }
    this.rockets = this.rockets.filter(r => !r.dead);
    // bichos
    for (const f of this.foes) {
      if (f.dead) continue;
      f.t += dt; const c = VOL[f.kind];
      if (c.pts === 'zig') { f.y += f.v * dt; f.x = f.x0 + Math.sin(f.t * 2.2) * 120; }
      else if (c.pts === 'sine') { f.y += f.v * 0.8 * dt; f.x = f.x0 + Math.sin(f.t * 1.4) * 220; }
      else if (c.pts === 'dive') { f.y += f.v * dt; f.x += Math.sign(P.x - f.x) * Math.min(Math.abs(P.x - f.x), 110 * dt); }
      else f.y += f.v * dt;
      f.sp.setPosition(f.x, f.y);
      if (dist(f.x, f.y, P.x, P.y) < f.r + 36) { this.hitPlayer(); f.hp = 0; this.down(f); }
      if (f.y > GH + 80) { f.dead = true; f.sp.destroy(); }
    }
    this.foes = this.foes.filter(f => !(f.dead && !f.sp.active));
    // granizo
    for (const h of this.hail) {
      if (h.dead) { h.sp.destroy(); h.gl.destroy(); continue; }
      h.x += h.vx * dt; h.y += h.vy * dt; h.sp.setPosition(h.x, h.y).setAngle(h.sp.angle + dt * 90);
      h.gl.setPosition(h.x, h.y).setAlpha(0.6 + Math.sin(time / 120 + h.x) * 0.15);
      if (dist(h.x, h.y, P.x, P.y) < h.r * 0.55 + 26) { h.dead = true; h.sp.destroy(); h.gl.destroy(); this.hitPlayer(); this.flash(h.x, h.y); }
      if (h.y > GH + 70) { h.dead = true; h.sp.destroy(); h.gl.destroy(); }
    }
    this.hail = this.hail.filter(h => !h.dead);
    // HUD
    this.hud.set(P.hearts, 3, 100, 0); this.hud.g.clear();
    const g = this.bar; g.clear(); const k = Phaser.Math.Clamp(1 - this.t / STORM, 0, 1);
    g.fillStyle(0x1a0d2e, 0.8); g.fillRoundedRect(GW / 2 - 204, 50, 408, 20, 10); g.fillStyle(0x9b6bff, 1); g.fillRoundedRect(GW / 2 - 200, 54, 400 * k, 12, 6);
  }
  rocket(x, y, vx = 0, gold = false) {
    const sp = this.add.sprite(x, y, 'fx-cohete').setScale(ASSETS['fx-cohete'].s * 0.8).setDepth(420).play('cohete').setAngle(Math.atan2(vx, 900) * 57.3);
    if (this.power > 0) sp.setTint(0xffd84a);
    this.rockets.push({ x, y, vx, sp });
  }
  flash(x, y) { const f = this.add.image(x, y, 'fx-destello').setScale(ASSETS['fx-destello'].s).setDepth(610); this.tweens.add({ targets: f, scale: 0.05, alpha: 0, duration: 350, onComplete: () => f.destroy() }); }
  down(f) {
    // no se lastima: se marea con el frío y cae girando, achicándose
    f.dead = true; SFX.hielo(); this.pop(f.x, f.y);
    if (Math.random() < 0.14 && this.power <= 0 && !this.pups.length) {
      const sp = this.add.image(f.x, f.y, 'fx-cohete').setScale(ASSETS['fx-cohete'].s * 1.6).setTint(0xffd84a).setDepth(460);
      const gl = this.add.image(f.x, f.y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setDepth(459);
      this.pups.push({ x: f.x, y: f.y, sp, gl });
    }
    this.tweens.add({ targets: f.sp, angle: 540, scale: f.sp.scale * 0.25, alpha: 0, y: f.y + 120, duration: 900, onComplete: () => f.sp.destroy() });
  }
}


/* ============================================================
   Recuerdo 2: el huevo en el Valle de Uco (2144). Sigilo: Tito y Teresa
   esquivan la luz de las avispas vigías.
   ============================================================ */
class Sigilo extends Phaser.Scene {
  constructor() { super('Sigilo'); }
  init(d) { this.key = d.room || 'vinanoche'; this.intro = d.intro; }
  create() {
    const R = this.room = Object.assign({}, PAST[this.key], GEO[this.key]);
    R.solids = []; if (R.exit) R.exit = { ...R.exit, r: edgeR(R.exit.r) };
    this.add.image(0, 0, R.bg).setOrigin(0).setScale(ASSETS[R.bg].s).setDepth(-10);
    for (const o of R.occ) this.add.image(o.x, o.y, o.k).setOrigin(0).setScale(ASSETS[R.bg].s).setDepth(o.base);
    if (this.renderer.type === Phaser.WEBGL) {
      try { const cm = this.cameras.main.postFX.addColorMatrix(); cm.sepia(); cm.brightness(1.15, true); cm.saturate(0.45, true); this.cameras.main.postFX.addVignette(0.5, 0.5, 0.95, 0.35); } catch (e) {}
    }
    const [sx, sy] = R.spawn;
    this.P = { x: sx, y: sy, dir: 'der', flip: false, crouch: false };
    this.trail = [];
    this.T = { x: sx - 60, y: sy + 6, dir: 'der', flip: false };
    this.pSh = this.add.image(sx, sy, 'sombra').setAlpha(0.3);
    this.pS = feet(this.add.sprite(sx, sy, 'titoj-der', 0), 'titoj-der');
    this.tSh = this.add.image(sx, sy, 'sombra').setAlpha(0.3);
    this.tS = feet(this.add.sprite(sx, sy, 'teresa-der', 0), 'teresa-der');
    this.eggS = this.add.image(0, 0, 'huevo').setVisible(false);
    this.eggG = this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    // huevo en el claro
    this.egg = null;
    if (R.egg && !SAVE.F.huevo2) {
      const [ex, ey] = R.egg;
      const g = this.add.image(ex, ey - 20, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setDepth(ey - 1);
      this.tweens.add({ targets: g, alpha: 0.4, yoyo: true, repeat: -1, duration: 700 });
      this.egg = { x: ex, y: ey, g };
    } else if (R.egg) {
      const p = this.add.graphics().setDepth(R.egg[1] - 2); p.fillStyle(0x2a1d14, 0.9); p.fillEllipse(R.egg[0], R.egg[1] - 14, 70, 34);
    }
    // vigías
    this.cone = this.add.graphics().setDepth(4);
    this.vig = R.vig.map((v, i) => {
      const [x, y] = v.path[0];
      const sh = this.add.image(x, y, 'sombra').setAlpha(0.25).setScale(0.6, 0.45);
      const sp = this.add.sprite(x, y, 'vigia-lado', 0).setOrigin(0.5, 0.9).play('vig-lado');
      return { ...v, x, y, i: 1 % v.path.length, wait: v.t || 0, dx: 1, dy: 0, sp, sh, ph: i * 1.7 };
    });
    this.ctl = new Controls(this, { actLabel: 'AGACHAR' });
    this.dlg = new Dialog(this);
    this.hud = new Hud(this, { ammo: false });
    this.busy = false; this.paused = false;
    this.cameras.main.fadeIn(700, 255, 242, 176);
    playMusic('sigilo');
    this.hud.toast(R.name, 360, 1400);
    this.time.delayedCall(500, () => {
      if (this.intro) this.dlg.show(DLG.rec2Intro, () => this.hud.toast('No pises la luz de las avispas', 600, 2200));
    });
  }
  caught(v) {
    if (this.busy) return; this.busy = true; SFX.hurt();
    this.cameras.main.flash(250, 255, 60, 60); this.cameras.main.shake(200, 0.01);
    v.alert = this.add.text(v.x, v.y - 120, '!', { fontFamily: FONT_T, fontSize: 64, color: '#ff3b3b', stroke: INK, strokeThickness: 8 }).setOrigin(0.5).setDepth(20000);
    this.time.delayedCall(500, () => this.dlg.show(DLG.rec2Visto, () => this.scene.restart({ room: this.key })));
  }
  leave(to, at) {
    this.busy = true; SFX.tunnel();
    this.cameras.main.fadeOut(300, 18, 10, 31);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Sigilo', { room: to }));
  }
  update(time, dms) {
    const dt = Math.min(dms / 1000, 0.05), P = this.P, R = this.room, ctl = this.ctl;
    ctl.update();
    if (ctl.take('menu') && !this.paused) { this.paused = true; ctl.hidden = true; pauseMenu(this, () => { this.paused = false; ctl.hidden = false; ctl.clear(); }); }
    if (this.paused) return;
    this.dlg.update(dt, ctl);
    const busy = this.dlg.active || this.busy;
    if (!busy && ctl.take('act')) { P.crouch = !P.crouch; SFX.texto(); }
    ctl.take('any');
    const k = sizeAt(R, P.y), sp = (P.crouch ? 110 : 215) * k;
    let mx = busy ? 0 : ctl.vx, my = busy ? 0 : ctl.vy;
    if (mx || my) {
      const nx = P.x + mx * sp * dt, ny = P.y + my * sp * dt;
      if (canStand(R, nx, P.y, 13 * k)) P.x = nx; if (canStand(R, P.x, ny, 13 * k)) P.y = ny;
      if (Math.abs(mx) > Math.abs(my) * 0.9) { P.dir = 'der'; P.flip = mx < 0; } else P.dir = my > 0 ? 'abajo' : 'arriba';
      const last = this.trail[this.trail.length - 1];
      if (!last || dist(last[0], last[1], P.x, P.y) > 7) { this.trail.push([P.x, P.y]); if (this.trail.length > 60) this.trail.shift(); }
    }
    // Tito
    const s = this.pS;
    if (P.crouch) { s.anims.stop(); if (s.texture.key !== 'titoj-agacha') { s.setTexture('titoj-agacha', 0); feet(s, 'titoj-agacha'); } s.setFrame(0); s.flipX = P.flip; }
    else {
      const tex = 'titoj-' + P.dir;
      if (s.texture.key !== tex) { s.setTexture(tex, 0); feet(s, tex); }
      if (mx || my) { if (s.anims.currentAnim?.key !== 'tj-' + P.dir || !s.anims.isPlaying) s.play('tj-' + P.dir); } else { s.anims.stop(); s.setFrame(0); }
      s.flipX = P.dir === 'der' && P.flip;
    }
    s.setScale(ASSETS[s.texture.key].s * k).setPosition(P.x, P.y).setDepth(P.y);
    this.pSh.setPosition(P.x, P.y).setDepth(P.y - 1).setScale(0.6 * k, 0.55 * k);
    if (SAVE.F.huevo2) {
      const ex = P.x + (P.flip ? -22 : 22) * k, ey = P.y - (P.crouch ? 50 : 70) * k;
      this.eggS.setVisible(true).setPosition(ex, ey).setDepth(P.y + 1).setScale(0.75 * k);
      this.eggG.setVisible(true).setPosition(ex, ey).setDepth(P.y).setScale(0.8 * k).setAlpha(0.5 + Math.sin(time / 200) * 0.15);
    }
    // Teresa sigue
    const T = this.T, kT = sizeAt(R, T.y), tgt = this.trail.length > 14 ? this.trail[this.trail.length - 14] : null;
    let tm = false;
    if (tgt && dist(T.x, T.y, P.x, P.y) > 60 * kT) {
      const dx = tgt[0] - T.x, dy = tgt[1] - T.y, L = Math.hypot(dx, dy);
      if (L > 6) { const v = Math.min(L * 4, 260 * kT) * dt; T.x += dx / L * v; T.y += dy / L * v; tm = true; if (Math.abs(dx) > Math.abs(dy)) { T.dir = 'der'; T.flip = dx < 0; } else T.dir = dy > 0 ? 'abajo' : 'arriba'; }
    }
    const ts = this.tS, ttex = 'teresa-' + T.dir;
    if (ts.texture.key !== ttex) { ts.setTexture(ttex, 0); feet(ts, ttex); }
    if (tm) { if (ts.anims.currentAnim?.key !== 'te-' + T.dir || !ts.anims.isPlaying) ts.play('te-' + T.dir); } else { ts.anims.stop(); ts.setFrame(0); }
    ts.flipX = T.dir === 'der' && T.flip;
    ts.setScale(ASSETS[ttex].s * kT * (P.crouch ? 0.92 : 1)).setPosition(T.x, T.y).setDepth(T.y);
    this.tSh.setPosition(T.x, T.y).setDepth(T.y - 1).setScale(0.6 * kT, 0.55 * kT);
    // vigías y sus linternas
    const g = this.cone; g.clear();
    for (const v of this.vig) {
      const kv = sizeAt(R, v.y);
      if (!busy) {
        if (v.wait > 0) v.wait -= dt;
        else {
          const [tx, ty] = v.path[v.i], dx = tx - v.x, dy = ty - v.y, L = Math.hypot(dx, dy);
          if (L < 4) { v.i = (v.i + 1) % v.path.length; v.wait = 0.7; }
          else { const st = Math.min(L, v.v * dt); v.x += dx / L * st; v.y += dy / L * st; v.dx += (dx / L - v.dx) * Math.min(1, dt * 6); v.dy += (dy / L - v.dy) * Math.min(1, dt * 6); }
        }
      }
      const dl = Math.hypot(v.dx, v.dy) || 1, ux = v.dx / dl, uy = v.dy / dl;
      const len = 230 * kv, half = 0.42, a = Math.atan2(uy, ux);
      const p1 = [v.x + Math.cos(a - half) * len, v.y + Math.sin(a - half) * len * 0.75], p2 = [v.x + Math.cos(a + half) * len, v.y + Math.sin(a + half) * len * 0.75];
      g.fillStyle(0xffd23a, 0.2); g.fillTriangle(v.x, v.y, p1[0], p1[1], p2[0], p2[1]);
      g.fillStyle(0xffd23a, 0.14); g.fillEllipse((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, Math.max(40, dist(p1[0], p1[1], p2[0], p2[1])), 50 * kv);
      // ¿ve a Tito?
      const px = P.x - v.x, py = (P.y - v.y) / 0.75, pd = Math.hypot(px, py), pa = Math.atan2(py, px);
      let da = Math.abs(pa - a); if (da > Math.PI) da = Math.PI * 2 - da;
      if (!busy && pd < len * (P.crouch ? 0.55 : 1) && da < half) this.caught(v);
      // dibujo
      const fly = 70 * kv + Math.sin(time / 160 + v.ph) * 6;
      let tex = 'vigia-lado', an = 'vig-lado';
      if (Math.abs(uy) > Math.abs(ux) * 1.2) { tex = uy > 0 ? 'vigia-frente' : 'vigia-espalda'; an = uy > 0 ? 'vig-frente' : 'vig-espalda'; }
      if (v.sp.texture.key !== tex) v.sp.setTexture(tex, 0);
      if (v.sp.anims.currentAnim?.key !== an) v.sp.play(an);
      v.sp.flipX = tex === 'vigia-lado' && ux < 0;
      v.sp.setScale(ASSETS[tex].s * kv).setPosition(v.x, v.y - fly).setDepth(v.y + 2);
      v.sh.setPosition(v.x, v.y).setDepth(v.y - 1).setScale(0.6 * kv, 0.45 * kv);
      if (v.alert) v.alert.setPosition(v.x, v.y - fly - 70);
    }
    if (busy) return;
    // el huevo
    if (this.egg && dist(P.x, P.y, this.egg.x, this.egg.y) < 70) {
      const e = this.egg; this.egg = null; SFX.cristal();
      this.tweens.add({ targets: e.g, alpha: 0, duration: 500 });
      const p = this.add.graphics().setDepth(e.y - 2); p.fillStyle(0x2a1d14, 0.9); p.fillEllipse(e.x, e.y - 14, 70, 34);
      SAVE.F.huevo2 = 1; store();
      this.dlg.show(DLG.rec2Huevo);
    }
    // salida o meta
    if (R.exit && inRect(P.x, P.y, R.exit.r)) {
      if (cond(R.exit.need)) this.leave(R.exit.to, R.exit.at);
      else if (!this.msgT || time > this.msgT) { this.msgT = time + 2500; this.hud.toast(R.exit.msg, 300, 2000); }
    }
    if (R.goal && inRect(P.x, P.y, R.goal.r)) {
      this.busy = true; SFX.win();
      this.dlg.show(DLG.rec2Fin, () => {
        const w = this.add.rectangle(GW / 2, GH / 2, GW, GH, 0xfff2b0, 0).setDepth(25000);
        SFX.memoria(); stopMusic();
        this.tweens.add({ targets: w, fillAlpha: 1, duration: 1400, onComplete: () => this.scene.start('Room', { room: 'canal', at: [625, 400], after: 'rec2' }) });
      });
    }
  }
}

/* ============================================================
   Arranque, pantalla completa, instalar, girar el cel
   ============================================================ */
function goFull() {
  const el = document.documentElement;
  try { if (!document.fullscreenElement && el.requestFullscreen && matchMedia('(pointer:coarse)').matches) el.requestFullscreen().then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
}
let installEvt = null;
const standalone = () => (window.matchMedia && ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia('(display-mode: ' + m + ')').matches)) || navigator.standalone === true;
function showInstall(on) { const b = document.getElementById('bInstall'); if (b) b.classList.toggle('hidden', !on || standalone() || !installEvt); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; showInstall(!!game.scene.isActive('Title')); });
addEventListener('appinstalled', () => { installEvt = null; showInstall(false); });
document.getElementById('bInstall').addEventListener('click', async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; showInstall(false); });
function checkRotate() { const r = document.getElementById('rotate'); r.classList.toggle('hidden', !(innerHeight > innerWidth && matchMedia('(pointer:coarse)').matches)); }
addEventListener('resize', checkRotate); checkRotate();
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (AC) AC.suspend().catch(() => {}); } else if (AC) AC.resume().catch(() => {}); });

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: GW, height: GH, backgroundColor: '#120a1f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 },
  render: { antialias: true, roundPixels: false },
  scene: [Boot, Title, Comic, Room, Recuerdo, Sigilo],
});
if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname.endsWith('github.io')) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
