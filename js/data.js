/* El Huevo Dorado — salas, diálogos e historietas del acto 1. Coordenadas en la pantalla de 1280x720 (los fondos se guardan a 1,5x).
   exits: zona de salida (r: rectángulo [x0,y0,x1,y1] o p: polígono) -> sala y punto de llegada.
   need: condición para pasar ('clear' = sin bichos, 'tool:x' = tener la herramienta, 'x' = bandera de la partida). */
'use strict';

// Zonas, bloqueos y recortes vienen de js/geo.js (GEO). size = tamaño de los personajes en la sala (1 = 120 px a y=600).
const ROOMS = {
  /* ---------------- el barrio de Don Tito ---------------- */
  hangar: {
    bg: 'sala-hangar', music: 'hangar', name: 'Hangar de Don Tito', size: 1.5,
    exits: [{ r: [812, 322, 1046, 360], to: 'afuera', at: [470, 430], dir: 'abajo' }],
    spawn: [700, 470],
    items: [{ id: 'h-car', t: 'carozos', x: 520, y: 470 }],
    npcs: [{ id: 'tito', k: 'tito-poses', x: 560, y: 440, f: 1, talk: 'tito' }, { id: 'nahir', k: 'nahir-poses', x: 965, y: 475, f: 0, flip: true, talk: 'nahir', when: 'ros' }],
  },
  afuera: {
    bg: 'sala-afuera', music: 'explora', name: 'Afuera del hangar', size: 1.0,
    exits: [{ p: [[360, 388], [620, 318], [645, 348], [385, 415]], to: 'hangar', at: [920, 400], dir: 'abajo', door: 1 }, { r: [770, 696, 1120, 720], to: 'calle', at: [60, 262], dir: 'der' }],
    spawn: [470, 430],
    items: [{ id: 'a-cartel', t: 'cartel', x: 790, y: 560, read: [['narr', '«→ A LA CIUDAD. Cuidado con los bichos grandes.» Abajo, alguien escribió con tiza: «LOS GRANIZEROS VUELAN».']] }],
  },
  calle: {
    bg: 'sala-calle', music: 'explora', name: 'La calle de las acequias', size: 1.08,
    exits: [{ r: [0, 190, 12, 330], to: 'afuera', at: [900, 650], dir: 'arriba' }, { r: [1266, 100, 1280, 440], to: 'esquina', at: [60, 268], dir: 'der' }],
    spawn: [60, 262],
    items: [{ id: 'c-car', t: 'carozos', x: 150, y: 600 }, { id: 'c-cor', t: 'corazon', x: 330, y: 680 },
      { id: 'c-piedra', t: 'piedra', x: 720, y: 560, to: 'orilla', at: [470, 380], when: 'tool:desmutador' }],
    bugs: [[760, 420], [980, 300], [170, 610]],
  },
  esquina: {
    bg: 'sala-esquina', music: 'explora', name: 'La esquina del kiosco', size: 1.08,
    exits: [{ r: [0, 190, 12, 330], to: 'calle', at: [1230, 250], dir: 'izq' },
      { r: [1266, 60, 1280, 370], to: 'plaza', at: [90, 335], dir: 'der', need: 'rec1', msg: 'Pepita brilla mirando el kiosco. Primero fijate qué hay ahí.' }],
    spawn: [60, 268],
    items: [{ id: 'e-car', t: 'carozos', x: 1000, y: 500 }],
    bugs: [[640, 470], [900, 520], [260, 650], [1010, 260]],
    crystal: [600, 470],
  },
  /* ---------------- la ciudad ---------------- */
  plaza: {
    bg: 'sala-plaza', music: 'explora', name: 'Plaza Independencia', size: 1.0,
    exits: [{ r: [0, 300, 14, 378], to: 'esquina', at: [1220, 220], dir: 'izq' },
      { r: [470, 0, 760, 14], to: 'peatonal', at: [800, 680], dir: 'arriba' },
      { r: [1266, 300, 1280, 360], to: 'portones', at: [150, 660], dir: 'arriba' }],
    spawn: [90, 335],
    items: [{ id: 'p-cartel', t: 'cartel', x: 400, y: 610, read: [['narr', '«PLAZA INDEPENDENCIA. ↑ Peatonal Sarmiento · → Parque General San Martín.»']] },
      { id: 'p-car', t: 'carozos', x: 1110, y: 650 }],
    npcs: [{ id: 'kiosquero', k: 'kiosquero', x: 470, y: 455, talk: 'kiosquero' }, { id: 'sopaipillas', k: 'sopaipillas', x: 300, y: 485, talk: 'sopaipillas' },
      { id: 'abuela', k: 'vec-abuela', x: 760, y: 560, talk: 'abuela' }],
    bugs: [[640, 420, 'avispa'], [820, 470, 'avispa'], [560, 560, 'avispa']],
  },
  peatonal: {
    bg: 'sala-peatonal', music: 'explora', name: 'Peatonal Sarmiento', size: 1.0,
    exits: [{ r: [560, 706, 870, 720], to: 'plaza', at: [615, 40], dir: 'abajo' }],
    spawn: [800, 680],
    items: [{ id: 'pe-cor', t: 'corazon', x: 1225, y: 250 }],
    npcs: [{ id: 'cuidacoches', k: 'cuidacoches', x: 760, y: 430, talk: 'cuidacoches' }, { id: 'ciclista', k: 'vec-ciclista', x: 990, y: 300, flip: true, talk: 'ciclista' },
      { id: 'estudiante', k: 'vec-estudiante', x: 640, y: 570, talk: 'estudiante' }],
    bugs: [[520, 480, 'caracol'], [900, 450, 'caracol'], [700, 640, 'caracol']],
  },
  portones: {
    bg: 'sala-portones', music: 'explora', name: 'Los portones del Parque', size: 0.95,
    exits: [{ r: [0, 704, 330, 720], to: 'plaza', at: [1215, 330], dir: 'izq' }, { r: [820, 190, 960, 212], to: 'lago', at: [80, 520], dir: 'der' }],
    spawn: [150, 660],
    items: [{ id: 'po-cartel', t: 'cartel', x: 700, y: 300, read: [['narr', '«PARQUE GENERAL SAN MARTÍN. Por los portones, al lago y al Rosedal.»']] }],
    npcs: [{ id: 'nene', k: 'vec-nene', x: 500, y: 380, talk: 'nene' }],
    bugs: [[640, 380, 'pulgon'], [880, 420, 'pulgon']],
  },
  lago: {
    bg: 'sala-lago', music: 'explora', name: 'El lago del Parque', size: 1.0,
    exits: [{ r: [0, 430, 12, 600], to: 'portones', at: [890, 250], dir: 'abajo' }, { r: [1266, 230, 1280, 440], to: 'ros-entrada', at: [640, 680], dir: 'arriba' }],
    spawn: [80, 520],
    items: [{ id: 'l-car', t: 'carozos', x: 150, y: 560 }],
    npcs: [{ id: 'paisano', k: 'vec-paisano', x: 560, y: 470, talk: 'paisano' }],
    bugs: [[720, 470, 'avispa'], [1000, 380, 'avispa'], [320, 520, 'pulgon']],
  },
  /* ---------------- mazmorra 1: el Rosedal helado ---------------- */
  'ros-entrada': {
    bg: 'sala-ros-entrada', music: 'l2', name: 'El Rosedal helado', size: 1.15,
    exits: [{ r: [450, 705, 820, 720], to: 'lago', at: [1215, 330], dir: 'izq' },
      { r: [540, 300, 750, 322], to: 'ros-laberinto', at: [925, 680], dir: 'arriba', need: 'clear', msg: 'El candado está congelado. Los caracoles escarchados lo mantienen helado.' }],
    spawn: [640, 680],
    bugs: [[450, 420, 'caracol'], [830, 430, 'caracol'], [640, 520, 'caracol']],
    clearMsg: '¡El hielo del candado se derritió!',
  },
  'ros-laberinto': {
    bg: 'sala-ros-laberinto', music: 'l2', name: 'Rosedal: laberinto de espinas', size: 1.0,
    exits: [{ r: [850, 705, 1000, 720], to: 'ros-entrada', at: [640, 345], dir: 'abajo' }, { r: [830, 0, 1010, 14], to: 'ros-fuente', at: [960, 680], dir: 'arriba' }],
    spawn: [925, 680],
    items: [{ id: 'rl-car', t: 'carozos', x: 380, y: 480 }],
    spikes: { at: [[868, 205], [922, 205], [976, 205]], button: [640, 432], flag: 'espinas' },
    bugs: [[480, 330, 'pulgon'], [720, 500, 'pulgon']],
  },
  'ros-fuente': {
    bg: 'sala-ros-fuente', music: 'l2', name: 'Rosedal: la fuente congelada', size: 1.0,
    exits: [{ r: [880, 705, 1280, 720], to: 'ros-laberinto', at: [920, 60], dir: 'abajo' },
      { p: [[150, 425], [205, 425], [240, 500], [150, 500]], to: 'ros-invernadero', at: [660, 680], dir: 'arriba' },
      { r: [730, 140, 910, 160], to: 'ros-pergola', at: [60, 410], dir: 'der' }],
    spawn: [960, 680],
    items: [{ id: 'rf-cor', t: 'corazon', x: 1200, y: 660 }],
    bugs: [[700, 400, 'pulgon'], [420, 500, 'pulgon'], [880, 300, 'caracol']],
  },
  'ros-invernadero': {
    bg: 'sala-ros-invernadero', music: 'l2', name: 'Rosedal: el invernadero', size: 1.2,
    exits: [{ r: [460, 705, 880, 720], to: 'ros-fuente', at: [230, 470], dir: 'der' }],
    spawn: [660, 680],
    items: [{ id: 'ri-cofre', t: 'cofre', x: 650, y: 335, gives: 'guantes', when: 'clear' }],
    bugs: [[500, 450, 'avispa'], [800, 430, 'avispa'], [650, 600, 'avispa']],
    clearMsg: '¡Apareció un cofre!',
  },
  'ros-pergola': {
    bg: 'sala-ros-pergola', music: 'l2', name: 'Rosedal: la pérgola', size: 1.0,
    exits: [{ r: [0, 370, 12, 460], to: 'ros-fuente', at: [820, 195], dir: 'abajo' }, { r: [1268, 300, 1280, 398], to: 'ros-jefe', at: [660, 660], dir: 'arriba' }],
    spawn: [60, 410],
    items: [{ id: 'rp-cofre', t: 'cofre', x: 1150, y: 615, gives: 'llave', painted: 1 }],
    push: [{ id: 'rp-b', x: 1232, y: 448 }],
    gate: { id: 'rp-reja', x: 1258, y: 400, rect: [1248, 296, 1280, 402], need: 'llave' },
    bugs: [[400, 380, 'pulgon'], [800, 335, 'pulgon']],
  },
  'ros-jefe': {
    bg: 'sala-ros-jefe', music: 'boss', name: 'El corazón del Rosedal', size: 1.1,
    exits: [{ r: [520, 705, 800, 720], to: 'ros-pergola', at: [1215, 350], dir: 'izq', need: 'mantis', msg: '¡La Mantis no te deja salir!' }],
    spawn: [660, 660],
    boss: 'mantis',
  },
  /* ---------------- mazmorra 2: las acequias en tamaño chiquito ---------------- */
  orilla: {
    bg: 'sala-orilla', music: 'l5', name: 'La orilla de la acequia', size: 0.85, tiny: 1,
    exits: [{ r: [1266, 520, 1280, 720], to: 'rio', at: [70, 330], dir: 'der' }],
    spawn: [470, 380],
    items: [{ id: 'o-piedra', t: 'piedra', x: 360, y: 330, to: 'calle', at: [720, 610], grow: 1 }, { id: 'o-car', t: 'carozos', x: 700, y: 420 }],
    bugs: [[760, 360, 'hormiga'], [980, 470, 'hormiga'], [1150, 600, 'hormiga']],
  },
  rio: {
    bg: 'sala-rio', music: 'l5', name: 'El río de hojas', size: 0.8, tiny: 1,
    exits: [{ r: [0, 180, 12, 560], to: 'orilla', at: [1215, 600], dir: 'izq' }, { r: [530, 100, 650, 140], to: 'cano', at: [570, 680], dir: 'arriba' },
      { r: [480, 705, 1090, 720], to: 'compuerta', at: [650, 680], dir: 'arriba' }],
    spawn: [70, 330],
    items: [{ id: 'r-cor', t: 'corazon', x: 980, y: 560 }],
    bugs: [[260, 330, 'chinche'], [880, 520, 'chinche']],
  },
  cano: {
    bg: 'sala-cano', music: 'l5', name: 'Adentro del caño', size: 0.85, tiny: 1,
    exits: [{ r: [400, 705, 740, 720], to: 'rio', at: [590, 165], dir: 'abajo' }],
    spawn: [570, 680],
    items: [{ id: 'ca-cofre', t: 'cofre', x: 700, y: 360, gives: 'gancho', when: 'clear' }, { id: 'ca-car', t: 'carozos', x: 330, y: 470 }],
    bugs: [[460, 420, 'chinche'], [900, 420, 'chinche'], [700, 560, 'larva'], [380, 600, 'larva']],
    clearMsg: '¡Apareció un cofre!',
  },
  compuerta: {
    bg: 'sala-compuerta', music: 'l5', name: 'La compuerta', size: 0.85, tiny: 1,
    exits: [{ r: [300, 705, 1100, 720], to: 'rio', at: [760, 640], dir: 'arriba' }, { r: [480, 0, 650, 14], to: 'nido', at: [1215, 350], dir: 'izq' }],
    spawn: [650, 680],
    water: { rect: [470, 40, 662, 112], flag: 'compuerta' },
    hook: { x: 527, y: 168, flag: 'compuerta' },
    bugs: [[420, 450, 'hormiga'], [800, 520, 'hormiga']],
  },
  nido: {
    bg: 'sala-nido', music: 'l5', name: 'El nido de mosquitos', size: 0.8, tiny: 1,
    exits: [{ r: [1266, 260, 1280, 440], to: 'compuerta', at: [565, 60], dir: 'abajo' },
      { r: [160, 150, 380, 166], to: 'canal', at: [625, 470], dir: 'arriba', need: 'clear', msg: 'Las larvas no te dejan pasar. ¡Achicalas a todas!' }],
    spawn: [1215, 350],
    items: [{ id: 'n-car', t: 'carozos', x: 700, y: 330 }],
    bugs: [[600, 330, 'larva'], [900, 340, 'larva'], [420, 420, 'larva'], [1050, 400, 'chinche'], [300, 250, 'chinche']],
    clearMsg: '¡El camino al canal quedó libre!',
  },
  canal: {
    bg: 'sala-canal', music: 'boss', name: 'El canal Cacique Guaymallén', size: 0.75, tiny: 1,
    exits: [{ r: [505, 498, 745, 520], to: 'nido', at: [270, 210], dir: 'abajo', need: 'ninfa', msg: '¡La ninfa no te deja salir!' }],
    spawn: [625, 470],
    boss: 'ninfa',
  },
};

/* ---------------- recuerdo 2: el huevo en el Valle de Uco (2144), con sigilo ---------------- */
const PAST = {
  vinanoche: {
    bg: 'sala-vinanoche', name: 'Valle de Uco, 2144', size: 1.0, spawn: [200, 640],
    exit: { r: [1266, 560, 1280, 720], to: 'vinahuevo', at: [300, 640] },
    vig: [{ path: [[520, 420], [520, 680]], v: 95 }, { path: [[860, 470], [1180, 640]], v: 110 }, { path: [[330, 560], [700, 560]], v: 120, t: 2 }],
  },
  vinahuevo: {
    bg: 'sala-vinahuevo', name: 'El claro del huevo', size: 0.95, spawn: [300, 640],
    egg: [640, 235],
    exit: { r: [1266, 460, 1280, 720], to: 'bodega', at: [250, 520], need: 'huevo2', msg: '¡El huevo! No nos podemos ir sin él.' },
    vig: [{ path: [[420, 380], [880, 380], [880, 560], [420, 560]], v: 120 }, { path: [[1000, 450], [1000, 690]], v: 100 }],
  },
  bodega: {
    bg: 'sala-bodega', name: 'La bodega vieja', size: 1.0, spawn: [250, 520],
    goal: { r: [840, 370, 905, 525] },
    vig: [{ path: [[450, 330], [450, 620]], v: 120 }, { path: [[620, 640], [880, 640]], v: 120 }, { path: [[700, 300], [700, 520]], v: 130, t: 1.5 }],
  },
};

/* ---------------- historietas ---------------- */
const COMIC = {
  prologo: [
    ['hist-p1', 'Mendoza, 2189. Asado en el hangar de Don Tito. De golpe tiembla todo, y sobre la cordillera aparece un brillo dorado.'],
    ['hist-p2', 'En el glaciar, un huevo dorado se rompe en las manos de Chispa. Sale una luciérnaga chiquita que la mira como a una mamá: Pepita.'],
    ['hist-p3', 'Cuando Don Tito ve a Pepita, se le cae el mate. «No puede ser… Otra vez no».'],
    ['hist-p4', 'Esa noche cae escarcha dorada sobre Mendoza, en pleno verano. Y los bichos que habían quedado chiquitos vuelven a crecer.'],
  ],
  rostro: [['hist-a2', 'Adentro del cristal aparece una cara. Una mujer muy parecida a Chispa, con una bufanda roja.']],
  desmutador: [['hist-a1', '—Si los bichos se esconden donde vos no entrás, achicate vos —dice Nahir, y le apunta con el desmutador al revés.']],
  cierre: [
    ['hist-a3', 'De vuelta en la Puelche, Chispa mira la foto vieja pegada en el tablero. La piloto del recuerdo es su abuela Teresa.'],
    ['hist-a4', 'Esa noche, en el hangar, le muestra la foto a Don Tito. Él no se da vuelta.'],
  ],
};

// Diálogos: [quién, texto, cara] — caras: chispa 0 normal 1 contenta 2 enojada 3 sorprendida;
// tito 0 normal 1 preocupado 2 secreto 3 tierno; pepita 0 contenta 1 curiosa 2 asustada 3 triste; bichi 0 contento 1 alerta 2 asustado
const WHO = { chispa: 'CHISPA', tito: 'DON TITO', pepita: 'PEPITA', bichi: 'BICHI', tj: 'TITO (2144)', teresa: 'TERESA', ozan: 'DRA. NAHIR OZÁN', narr: '',
  kiosquero: 'EL KIOSQUERO', sopaipillas: 'DOÑA MARTA', cuidacoches: 'EL CUIDACOCHES', vecino: 'VECINO', vecina: 'VECINA' };
const DLG = {
  intro: [
    ['pepita', '¡Pi-pi! (Pepita da vueltas alrededor de Chispa y brilla de contenta.)', 0],
    ['tito', 'Esa luciérnaga… No puede ser. Otra vez no.', 1],
    ['chispa', '¿Otra vez qué, Tito? ¿La conocés?', 3],
    ['tito', 'Nada, piba. Cosas de viejo.', 2],
    ['tito', 'Dicen que en la calle volvieron los escarabajos gigantes. Llevate mi gomera y andá a ver.', 0],
    ['bichi', '¡Voy con vos! Con ACCIÓN tirás carozos. Y cuando mi botón se pone verde, les tiro uno yo.', 0],
    ['chispa', 'Los mareamos y se achican solos. Nadie sale lastimado. ¡Vamos!', 1],
  ],
  carozos: [['bichi', '¡Carozos de durazno! Con eso cargás la gomera.', 0]],
  calle: [
    ['bichi', '¡Mirá! Escarabajos del tamaño de un perro…', 1],
    ['chispa', 'Tranqui. Tres carozos y vuelven a su tamaño.', 0],
  ],
  esquina: [
    ['pepita', '(Pepita se pone a brillar fuerte, mirando hacia el kiosco.)', 1],
    ['chispa', '¿Qué pasa, Pepita? ¿Hay algo ahí?', 3],
    ['bichi', 'Primero saquemos a estos escarabajos de encima.', 1],
  ],
  limpia: [['pepita', '(¡Algo dorado brilla frente al kiosco!)', 0]],
  cristal: [
    ['chispa', '¡Un cristal de ámbar! Está tibio…', 3],
    ['pepita', '(Pepita lo toca con la colita. Todo se vuelve dorado…)', 1],
  ],
  rec1Intro: [
    ['narr', 'Un recuerdo de Pepita. Mendoza, 2144.'],
    ['teresa', '¡Tito! Tormenta de granizo dorado sobre los viñedos de San Martín. ¡Salimos ya!', 0],
    ['tj', '¡Voy atrás tuyo, Teresa! Que no caiga ni una piedra en las viñas.', 0],
  ],
  rec1Fin: [
    ['teresa', '¡Bien, Tito! La tormenta se va… ¿Viste eso? Algo brilla entre las viñas.', 1],
    ['tj', 'Lo único que brilla acá sos vos… ¡digo! Sí, sí, ya lo veo.', 2],
    ['teresa', 'Ja. Vamos a ver qué es. Seguime.', 2],
  ],
  vuelta: [
    ['chispa', '¿Qué fue eso? Ese piloto tenía el bigote de Tito…', 3],
    ['bichi', '¡Y la piloto se parecía un montón a vos!', 1],
    ['pepita', '(Pepita creció un poquito. Ahora brilla hacia el centro, hacia la plaza.)', 0],
    ['ozan', 'Chispa, ¿me escuchás? Soy Nahir. La escarcha dorada está cubriendo el Parque San Martín. El Rosedal quedó todo congelado.', 0],
    ['chispa', 'Vamos para allá. Pepita sabe el camino.', 1],
  ],
  plaza: [
    ['bichi', '¡Cuánta gente asustada! Y avispas del tamaño de una moto…', 1],
    ['chispa', 'Hablemos con los vecinos. Capaz necesitan una mano.', 0],
  ],
  lago: [['pepita', '(Pepita tiembla. Desde el Rosedal llega un frío que no es de verano.)', 2]],
  rosedal: [
    ['chispa', 'Está todo congelado… en pleno enero.', 3],
    ['bichi', 'Y esos caracoles tienen hielo en la casita. ¡Mirá el candado!', 1],
  ],
  revancha: [['bichi', '¡Uy! Volvamos a intentarlo. ¡Revancha!', 2]],
  // vecinos
  kiosquero: [
    ['kiosquero', '¡Piba! Las avispas gigantes me tienen sitiado el kiosco. No puedo ni abrir la persiana.', 2],
    ['chispa', 'Dejámelas a mí.', 1],
  ],
  kiosqueroOk: [
    ['kiosquero', '¡Volvieron a su tamaño! Tomá, te lo ganaste: un alfajor triple y un corazón de los buenos.', 1],
    ['narr', '¡Conseguiste un corazón más! Ahora aguantás más golpes.'],
  ],
  kiosqueroFin: [['kiosquero', 'Cuando quieras, pasá por el kiosco. Para vos, fiado.', 0]],
  sopaipillas: [
    ['sopaipillas', 'Ay, nena, sentate. ¿Una sopaipilla? Están recién hechas.', 1],
    ['narr', 'Las sopaipillas de Doña Marta te dejan la vida llena.'],
  ],
  abuela: [['vecina', 'En mis tiempos también cayó granizo dorado, ¿sabés? Hace como cuarenta y cinco años. Nadie se acuerda.', 0]],
  cuidacoches: [
    ['cuidacoches', '¡Eh, flaca! Unos caracoles escarchados me están dejando baba en todos los autos.', 0],
    ['cuidacoches', 'Si me los sacás, te doy lo que junté hoy… que son carozos, pero muchos.', 1],
  ],
  cuidacochesOk: [['cuidacoches', '¡Joya! Tomá: veinte carozos de durazno. Y los autos te los cuido gratis.', 1]],
  cuidacochesFin: [['cuidacoches', 'Todo tranquilo por acá, jefa.', 1]],
  ciclista: [['vecina', 'Voy al Parque todas las mañanas. Hoy los portones estaban cubiertos de escarcha… ¡y brillaba!', 0]],
  estudiante: [['vecina', 'Dicen que los Granizeros vuelven a volar. Mi abuelo dice que eso ya pasó una vez.', 0]],
  nene: [['vecino', '¡Una luciérnaga dorada! ¿Es tuya? ¿Me la prestás? …Bueno, no, ya sé que no.', 0]],
  paisano: [['vecino', 'Del lago para allá está el Rosedal. Hoy hace un frío de julio ahí adentro. Andá abrigada, m’hija.', 0]],
  // hangar
  tito: [['tito', 'Andá tranquila, piba. Y cuidá a esa luciérnaga.', 3]],
  titoRos: [['tito', '…', 2], ['chispa', 'Tito, la mujer del cristal… ¿quién es?', 2], ['tito', 'Te dije que no es momento.', 1]],
  titoFin: [['tito', 'No es momento, piba.', 2]],
  nahir: [['ozan', 'Las piedras con la marca dorada en espiral te achican. Hay una junto a la acequia de la calle.', 0]],
  nahirLab: [
    ['ozan', '¡Chispa! Mientras estabas en el Rosedal estudié a Pepita. Los bichos se esconden en las acequias, donde vos no entrás.', 0],
    ['chispa', '¿Y entonces?', 3],
    ['ozan', 'Entonces… di vuelta el desmutador. En vez de achicar bichos, te achica a vos.', 0],
  ],
  nahirLab2: [
    ['bichi', '¿Estás segura de que eso no explota?', 2],
    ['ozan', 'Casi segura. Funciona en las piedras con una marca dorada en espiral. Hay una junto a la acequia de la calle.', 0],
    ['narr', '¡Conseguiste el desmutador al revés! Tocá ACCIÓN junto a una piedra con la marca dorada.'],
  ],
  // herramientas
  guantes: [['narr', '¡Los guantes de mecánico de Don Tito! Con ellos podés empujar bloques pesados: caminá contra el bloque.']],
  llave: [['narr', '¡La llave grande del Rosedal! Abre la reja del fondo.']],
  gancho: [['narr', '¡El gancho de la Puelche! Tocá ACCIÓN cerca de un aro de metal para engancharlo.']],
  pesado: [['chispa', 'Pesa un montón. Necesito algo para agarrarlo bien.', 0]],
  reja: [['chispa', 'Está cerrada con llave. La llave tiene que estar en algún lado de la pérgola.', 0]],
  aro: [['chispa', 'Hay un aro de metal arriba de la compuerta. Si tuviera con qué engancharlo…', 0]],
  compuertaOk: [['bichi', '¡Cerraste la compuerta! El agua dejó de pasar.', 0]],
  achica: [['chispa', '¡Wooow! ¡Todo es gigante!', 3], ['bichi', 'Subite a mi lomo cuando haya que cruzar el agua. ¡Para eso están las patas largas!', 0]],
  crece: [['narr', 'Chispa vuelve a su tamaño, en la calle.']],
  // jefes
  mantisIntro: [
    ['narr', 'En el centro del Rosedal, entre las espinas de hielo, algo se mueve…'],
    ['bichi', '¡Una mantis! ¡Y tiene las patas llenas de escarcha!', 2],
    ['chispa', 'Cuando levanta las garras, se cubre. Hay que tirarle cuando ataca.', 0],
  ],
  mantisFin: [['bichi', '¡Se achicó! Mirá cómo se va corriendo entre las rosas.', 1], ['pepita', '(¡Pepita encontró otro cristal de ámbar!)', 0]],
  ninfaIntro: [
    ['narr', 'El canal Cacique Guaymallén. Para alguien de dos centímetros, es un mar.'],
    ['chispa', 'Algo enorme nada debajo de la corteza…', 3],
    ['bichi', '¡Una ninfa de libélula! Tirale cuando asome la cabeza.', 1],
  ],
  ninfaFin: [['chispa', '¡Lo logramos! Ya es una larvita de nuevo.', 1], ['pepita', '(¡Otro cristal! Pepita brilla como nunca.)', 0]],
  cristalRos: [['chispa', 'Otro cristal… Pepita, ¿qué tenés para mostrarme?', 0]],
  cristalRosFin: [
    ['chispa', '¿Quién era esa mujer? Se parecía a mí…', 3],
    ['bichi', 'Tito sabe algo. Se le nota en el bigote.', 1],
    ['ozan', 'Chispa, vení al hangar. Tengo una idea… medio loca.', 0],
  ],
  cristalCanal: [['pepita', '(Pepita toca el cristal. Todo se vuelve dorado otra vez…)', 1]],
  // recuerdo 2
  rec2Intro: [
    ['narr', 'Un recuerdo de Pepita. Valle de Uco, 2144, la noche de la tormenta.'],
    ['teresa', 'Ahí, entre las viñas. Algo brilla. Y escuchá… zumbidos.', 0],
    ['tj', 'Avispas vigías. Si nos ven con la linterna, viene el enjambre entero.', 1],
    ['teresa', 'Agachate con ACCIÓN y no te metas en la luz. Yo te sigo.', 2],
  ],
  rec2Huevo: [
    ['tj', 'Es un huevo… dorado. Está tibio.', 0],
    ['teresa', 'Lo cuidan las avispas. Llevémoslo a la bodega de los Funes, ahí está la camioneta.', 1],
  ],
  rec2Visto: [['teresa', '¡Nos vieron! Volvamos atrás, despacito.', 2]],
  rec2Fin: [
    ['teresa', 'Lo tenemos. Tito… esto no es un huevo cualquiera.', 1],
    ['tj', 'Con vos al lado, nada es cualquiera.', 2],
    ['teresa', 'Ay, Tito. Arrancá la camioneta.', 2],
  ],
  vuelta2: [
    ['chispa', 'Esa piloto… la he visto antes. En la foto de la cabina de la Puelche.', 3],
    ['bichi', '¿La foto de tu abuela?', 1],
    ['chispa', 'Es mi abuela Teresa. Y el del bigote era Tito.', 2],
  ],
  cierreTito: [
    ['chispa', 'Tito. Es la abuela Teresa. Vos estabas con ella. ¿Qué pasó en 2144?', 2],
    ['tito', 'No es momento, piba.', 2],
    ['chispa', '¡Siempre decís lo mismo!', 2],
    ['pepita', '(Pepita se posa en el hombro de Tito. Él la mira un largo rato, sin decir nada.)', 3],
    ['narr', 'FIN DEL ACTO 1. Podés seguir recorriendo Mendoza. En el acto 2: el secreto de Tito.'],
  ],
};
