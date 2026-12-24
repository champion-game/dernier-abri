// Tests du moteur (Node, sans navigateur) : intégrité des données, pose de chaque carte, règles clés,
// et des centaines de nuits aléatoires qui ne doivent jamais planter ni produire de valeurs absurdes.
// Usage : node tools/test-engine.js   (code de sortie 1 si un test échoue)
const path = require('path'),
  fs = require('fs');
const Z = require(path.join(__dirname, '../src/engine.js'));
const T9 = i => {
    const o = (Z.N - 9) / 2;
    return (Math.floor(i / 9) + o) * Z.N + (i % 9) + o;
  },
  TR = [Z.N + Z.MID, Z.MID * Z.N + 1, Z.MID * Z.N + Z.N - 2, (Z.N - 2) * Z.N + Z.MID];
const ROOT = path.join(__dirname, '..');
let pass = 0,
  fail = 0;
const fails = [];
function check(name, fn) {
  try {
    const r = fn();
    if (r === false) throw new Error('faux');
    pass++;
  } catch (e) {
    fail++;
    fails.push(name + ' : ' + e.message);
  }
}
const eq = (a, b, m) => {
  if (JSON.stringify(a) !== JSON.stringify(b))
    throw new Error((m || '') + ` attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)}`);
};
const ok = (c, m) => {
  if (!c) throw new Error(m || 'condition fausse');
};
// petit générateur pseudo-aléatoire reproductible
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1e9) / 1e9;
  };
}
const fin = x => typeof x === 'number' && Number.isFinite(x);
const KEYS = Object.keys(Z.U),
  PLAY = KEYS.filter(t => !Z.U[t].evo);
const fresh = () => {
  const st = Z.newState('surv', 'bois', rng(7));
  st.grid.fill(null);
  st.energy = 99;
  return st;
};
const freeCells = st => [...Array(Z.N * Z.N).keys()].filter(i => !st.grid[i] && !Z.isEdge(i) && i !== Z.C);

/* ---------- 1. intégrité des données ---------- */
for (const t of KEYS) {
  const D = Z.U[t];
  check(`carte ${t} : nom, type et texte`, () => ok(D.n && D.cat && D.d, 'champ manquant'));
  if (!D.evo)
    check(`carte ${t} : coût entre 0 et 4`, () => {
      const c = Z.cost(t);
      ok(fin(c) && c >= 0 && c <= 4, 'coût ' + c);
    });
  if (D.block) check(`carte ${t} : PV positifs`, () => ok(fin(D.hp) && D.hp > 0, 'PV ' + D.hp));
  if (D.dmg != null)
    check(`carte ${t} : dégâts et portée valides`, () =>
      ok(fin(D.dmg) && D.dmg >= 0 && (D.rng == null || D.rng >= 1), 'dmg ' + D.dmg + ' rng ' + D.rng),
    );
  check(`carte ${t} : illustration présente`, () =>
    ok(
      fs.existsSync(path.join(ROOT, 'assets/art/cards', t + '.webp')) ||
        fs.existsSync(path.join(ROOT, 'assets/cards_cartoon', t + '.webp')),
      t + '.webp manquant (assets/art/cards ou assets/cards_cartoon)',
    ),
  );
}
for (const k of Object.keys(Z.ZT)) {
  const T = Z.ZT[k];
  check(`zombie ${k} : stats valides`, () =>
    ok(T.n && fin(T.hp) && T.hp > 0 && fin(T.dmg) && fin(T.spd) && T.spd >= 1),
  );
}
for (const k of Z.EVO_KEYS)
  check(`évolution ${k} : recette valide`, () => Z.EVO[k].forEach(t => ok(Z.U[t], t + ' inconnue')));
check('évolution : nouvelle carte, les 2 cartes de la recette repartent en défausse', () => {
  const st = fresh();
  Z.place(st, 'cop', 2 * Z.N + 3, rng(1));
  Z.place(st, 'dog', 2 * Z.N + 4, rng(1));
  const u = st.grid.find(v => v && v.t === 'k9squad');
  ok(u, 'pas d’évolution');
  eq([...u.fbk].sort(), ['cop', 'dog']);
  eq(u.src, []);
});
check('ruée de l’aube : temps écoulé, les zombies foncent sur l’abri puis la nuit se termine', () => {
  const st = fresh();
  st.night = 6;
  Z.startNight(st, rng(2));
  st.wave = st.waves || 1;
  st.wtick = (st.cap || 90) + 500;
  const sh = st.shelter;
  let r = Z.step(st),
    n = 1;
  ok(st.rush, 'pas de ruée');
  ok(
    r.ev.some(e => e.k === 'rush'),
    'pas d’événement',
  );
  eq(Z.lureTarget(st, 0), Z.C);
  while (!r.done && n < Z.RUSH_MAX + 5) {
    r = Z.step(st);
    n++;
  }
  ok(r.done, 'la nuit ne finit pas');
  ok(st.shelter < sh, 'l’abri n’a rien pris');
  Z.endNight(st);
  eq(st.rush, 0);
});
check('réaction en chaîne : une explosion fait sauter les pièges explosifs voisins, en cascade', () => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(3));
  st.z = [];
  st.pending = [];
  const a = 3 * Z.N + 3;
  st.grid[a + 1] = { t: 'mine', hp: 1 };
  st.grid[a + 2] = { t: 'gas', hp: 1 };
  st.z.push({ id: 1, k: 'walk', pos: a + 3, hp: 50, max: 50, cd: 9, style: 0 });
  const ev = Z.react(st, 'grenade', a);
  ok(ev, 'grenade refusée');
  ok(
    st.grid[a + 1] && st.grid[a + 1].pow < Z.trapBase(st, st.grid[a + 1]),
    'la Galette soufflée doit s’émousser (v387)',
  );
  eq(st.grid[a + 2], null);
  ok(st.z[0].hp < 50, 'le zombie au bout de la chaîne n’a rien pris');
  ok(ev.filter(e => e.k === 'chain').length === 2, 'il faut 2 maillons');
  eq(st.chainN, 2);
});
check('réaction en chaîne : une explosion sur une Nappe de feu enflamme les zombies soufflés', () => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(3));
  st.event = { id: 'none' };
  st.z = [];
  const a = 4 * Z.N + 3;
  st.grid[a + 1] = { t: 'fire', hp: 1 };
  st.z.push({ id: 1, k: 'walk', pos: a, hp: 50, max: 50, cd: 9, style: 0 });
  Z.react(st, 'grenade', a);
  ok(st.z[0].burnT >= 3, 'pas de feu');
});
check('feu contagieux : un zombie qui brûle fort enflamme son voisin, une seule génération', () => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(3));
  st.event = { id: 'none' };
  st.z = [];
  st.pending = [];
  const a = 4 * Z.N + 3;
  st.z.push({ id: 1, k: 'walk', pos: a, hp: 50, max: 50, cd: 99, style: 0, burnT: 4 });
  st.z.push({ id: 2, k: 'walk', pos: a + 1, hp: 50, max: 50, cd: 99, style: 0 });
  st.z.push({ id: 3, k: 'walk', pos: a + 2, hp: 50, max: 50, cd: 99, style: 0 });
  Z.step(st);
  eq(st.z[1].burnT, 2);
  eq(st.z[2].burnT || 0, 0);
  Z.step(st);
  eq(st.z[2].burnT || 0, 0);
});
/* ---------- v418 : combos d'éléments (essence, eau, gaz) ---------- */
// une nuit vide, sans événement ni zombie à venir
const comboNight = (ev = 'none') => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(3));
  st.event = { id: ev };
  st.z = [];
  st.pending = [];
  return st;
};
const zPose = (st, id, pos, extra) =>
  st.z.push(Object.assign({ id, k: 'walk', pos, hp: 50, max: 50, cd: 99, style: 0 }, extra || {}));
check('v418 Embrasement : un zombie en feu allume toute la flaque d’essence reliée', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.grid[a] = { t: 'fire', hp: 1 };
  st.grid[a + 1] = { t: 'fire', hp: 1 };
  zPose(st, 1, a, { burnT: 3 });
  zPose(st, 2, a + 2);
  const { ev } = Z.step(st);
  ok(st.grid[a].litT > 0 && st.grid[a + 1].litT > 0, 'les deux flaques doivent brûler');
  ok(st.z[1].hp <= 50 - 6 && st.z[1].burnT >= 2, 'le voisin de la flaque doit prendre 6 et brûler');
  ok(
    ev.some(e => e.k === 'combo'),
    'nom du combo absent',
  );
  // v426 : elle brûle jusqu'à la fin de la nuit ; v432 : à l'aube elle s'éteint et perd une case
  for (let k = 0; k < 6; k++) Z.step(st);
  ok(Z.fuelLit(st.grid[a]), 'la flaque doit brûler toute la nuit');
  Z.endNight(st);
  eq([st.grid[a], st.grid[a + 1]].filter(Boolean).length, 1);
});
check('v448 Carnet : un combo porte son id et son ampleur, les médailles suivent les paliers', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.grid[a] = { t: 'fire', hp: 1 };
  st.grid[a + 1] = { t: 'fire', hp: 1 };
  zPose(st, 1, a, { burnT: 3 });
  const { ev } = Z.step(st);
  const c = ev.find(e => e.k === 'combo' && e.id === 'embrase');
  ok(c && c.n === 2, 'Embrasement de 2 cases attendu');
  Z.COMBO_KEYS.forEach(id => {
    const D = Z.COMBOS[id];
    ok(D.n && D.a && D.b && D.d && D.pal.length === 3 && D.pal[0] < D.pal[1] && D.pal[1] < D.pal[2], id);
  });
  eq(Z.comboMedal('embrase', { fois: 1, best: 1 }), 0);
  eq(Z.comboMedal('embrase', { fois: 1, best: 8 }), 2);
  eq(Z.comboMedal('curee', { fois: 50, best: 1 }), 3);
});
check('v427 Animations : le feu court dans la flaque, l’onde du courant part du point touché', () => {
  const st = comboNight();
  const a = 4 * Z.N + 2;
  [0, 1, 2, 3].forEach(k => (st.grid[a + k] = { t: 'fire', hp: 1 }));
  zPose(st, 1, a, { burnT: 3 });
  const { ev } = Z.step(st);
  const pas = ev.filter(e => e.k === 'embrase').map(e => e.dp);
  eq(pas.sort().join(','), '0,1,2,3');
  const st2 = comboNight();
  const b = 5 * Z.N + 3;
  st2.grid[b] = { t: 'hydrant', hp: 1 };
  zPose(st2, 1, b + 1);
  st2.grid[b + Z.N * 2] = { t: 'tesla', hp: 4 };
  const evs = [];
  for (let k = 0; k < 2; k++) evs.push(...Z.step(st2).ev);
  ok(
    evs.some(e => e.k === 'zapwave' && e.cells.length > 1),
    'onde dans l’eau absente',
  );
  ok(
    evs.some(e => e.k === 'zap' && e.zid === 1 && e.dp >= 0),
    'zombie électrocuté sans zid ni distance',
  );
});
check('v428 Glissade : un zombie repoussé sur l’huile glisse jusqu’au piège au bout', () => {
  const st = comboNight();
  // nord de l'abri : back() éloigne vers le haut (r diminue)
  const c = Math.floor(Z.N / 2);
  const at = r => r * Z.N + c;
  st.grid[at(4)] = { t: 'oil', hp: 1 };
  st.grid[at(3)] = { t: 'oil', hp: 1 };
  st.grid[at(2)] = { t: 'trap', hp: 1 };
  zPose(st, 1, at(4));
  Z.pushZombie ? Z.pushZombie(st, st.z[0], at(5), { push: 1 }, []) : null;
  ok(!!Z.pushZombie, 'pushZombie non exporté');
  eq(st.z[0].pos, at(2));
  ok(st.z[0].hp < 50, 'le piège au bout doit frapper');
});
check('v428 Fumée toxique : le feu prend dans le nuage de la Fumée verte', () => {
  const st = comboNight();
  const a = 4 * Z.N + 4; // le zombie passe en diagonale de (3,3) à (4,4)
  st.grid[a] = { t: 'smoke', hp: 1 };
  zPose(st, 1, a - Z.N - 1, { cd: 0 });
  for (let k = 0; k < 4 && !Z.smokeAt(st, a); k++) Z.step(st);
  ok(Z.smokeAt(st, a) && Z.smokeAt(st, a + 1), 'le nuage doit rester autour');
  zPose(st, 2, a + 1);
  const ev = Z.react(st, 'napalm', 1 * Z.N + 8);
  ok(
    ev.some(e => e.k === 'toxic'),
    'la fumée doit devenir toxique',
  );
  const hp = st.z[1].hp;
  st.z[1].burnT = 0;
  Z.step(st);
  ok(st.z[1].hp <= hp - 2, 'la fumée toxique doit faire 2 dégâts');
});
check('v428 Extincteur : gèle, éteint, et le gros coup suivant brise (dégâts doublés)', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  zPose(st, 1, a, { burnT: 3 });
  st.energy = 9;
  Z.react(st, 'extinct', a);
  ok(st.z[0].gelT === 2 && !st.z[0].burnT, 'gelé 2 tours et éteint');
  st.energy = 9;
  Z.react(st, 'grenade', a);
  eq(st.z[0].hp, 50 - 20);
  eq(st.z[0].gelT, 0);
});
check('v430 Curée : un chien mord d’abord le zombie qui saigne, +2', () => {
  const st = comboNight();
  const c = Z.C;
  st.grid[c - 1] = { t: 'dog', hp: 5 };
  zPose(st, 1, c - 2, { cd: 99 });
  zPose(st, 2, c - 1 - Z.N, { cd: 99, bleedT: 2 });
  const { ev } = Z.step(st);
  ok(st.z[1].hp < st.z[0].hp, 'le zombie qui saigne doit être mordu');
  ok(
    ev.some(e => e.k === 'combo'),
    'Curée non annoncée',
  );
});
check('v430 Haute tension : la ferraille reliée au Grillage électrifié électrocute', () => {
  const st = comboNight();
  const c = Math.floor(Z.N / 2);
  const at = r => r * Z.N + c;
  st.grid[at(2) - 1] = { t: 'fen', hp: 6 };
  st.grid[at(2)] = { t: 'wire', hp: 1 };
  zPose(st, 1, at(1), { cd: 0 });
  let tout = [];
  for (let k = 0; k < 3; k++) tout.push(...Z.step(st).ev);
  ok(
    tout.some(e => e.k === 'combo' && /tension/i.test(e.txt)),
    'pas de Haute tension',
  );
});
check('v430 Professeur Volts : l’eau qui touche un Grillage électrifié électrocute', () => {
  const st = comboNight();
  const a = 5 * Z.N + 3;
  st.grid[a] = { t: 'hydrant', hp: 10 };
  st.grid[a - 2] = { t: 'fen', hp: 6 };
  st.grid[1 * Z.N + 1] = { t: 'genmech', hp: 4 };
  zPose(st, 1, a + 1);
  let tout = [];
  for (let k = 0; k < 2; k++) tout.push(...Z.step(st).ev);
  ok(
    tout.some(e => e.k === 'zap'),
    'le zombie dans l’eau doit être électrocuté',
  );
});
check('v431 Pyromane : avec le Géant de feu, l’Embrasement fait double dégâts', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.grid[a] = { t: 'fire', hp: 1 };
  st.grid[1 * Z.N + 1] = { t: 'heavyflame', hp: 7 };
  zPose(st, 1, a, { burnT: 3 });
  zPose(st, 2, a + 1);
  Z.step(st);
  ok(st.z[1].hp <= 50 - 12, 'Embrasement doublé attendu');
});
check('v432 Une flaque qui a brûlé perd une case à chaque aube (4, 3, 2, 1)', () => {
  const st = comboNight();
  const a = 4 * Z.N + 2;
  [0, 1, 2, 3].forEach(k => (st.grid[a + k] = { t: 'fire', hp: 1 }));
  const reste = () => [0, 1, 2, 3].filter(k => st.grid[a + k]).length;
  for (let n = 3; n >= 0; n--) {
    const k0 = [0, 1, 2, 3].find(k => st.grid[a + k]);
    st.z = [];
    zPose(st, 1, a + k0, { burnT: 3 });
    Z.step(st);
    Z.endNight(st);
    eq(reste(), n);
    ok(
      [0, 1, 2, 3].every(k => !st.grid[a + k] || !Z.fuelLit(st.grid[a + k])),
      'éteinte à l’aube',
    );
    st.night++;
  }
});
check('v418 Flaque d’essence sèche : ralentit sans brûler ni s’user', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.grid[a] = { t: 'fire', hp: 1 };
  zPose(st, 1, a);
  Z.step(st);
  eq(st.z[0].hp, 50);
  ok(!Z.fuelLit(st.grid[a]), 'elle ne doit pas brûler seule');
});
check('v418 Boule de feu : une grenade sur l’essence porte à 2 cases et enflamme', () => {
  const st = comboNight();
  const a = 4 * Z.N + 4;
  st.grid[a + 1] = { t: 'fire', hp: 1 };
  zPose(st, 1, a + 2 * Z.N);
  const ev = Z.react(st, 'grenade', a);
  ok(ev && ev.some(e => e.k === 'combo'), 'pas de Boule de feu');
  ok(st.z[0].hp < 50 && st.z[0].burnT > 0, 'le zombie à 2 cases doit être soufflé et brûler');
  ok(st.grid[a + 1].litT > 0, 'la flaque doit s’embraser');
});
check('v418 Déflagration : l’Allumette fait sauter tout le nuage de gaz', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.gasC[a] = 5;
  st.gasC[a + 1] = 5;
  zPose(st, 2, a);
  zPose(st, 3, a + 1);
  const ev = Z.react(st, 'napalm', 2 * Z.N + 8);
  ok(ev && ev.some(e => e.k === 'combo'), 'pas de Déflagration');
  ok(
    st.z.every(z => z.hp <= 50 - 12),
    'chaque zombie du nuage doit prendre 12',
  );
  ok(!Z.gasAt(st, a), 'le nuage doit disparaître');
});
check('v418 Électrocution : l’arc de la Tour à éclairs passe dans l’eau de la Bouche d’incendie', () => {
  const st = comboNight();
  const a = 5 * Z.N + 3;
  st.grid[a] = { t: 'hydrant', hp: 1 };
  ok(Z.isWet(st, a + 1) && !Z.isWet(st, a + 3), 'zone mouillée fausse');
  zPose(st, 1, a + 1);
  zPose(st, 2, a - 1);
  zPose(st, 3, a + 4);
  st._wet = Z.wetCells(st);
  st.event = { id: 'none' };
  // un arc de Tour à éclairs touche le zombie 1
  st.grid[a + Z.N * 2] = { t: 'tesla', hp: 4 };
  for (let k = 0; k < 2; k++) Z.step(st);
  ok(st.z[0].hp < 50 && st.z[1].hp <= 50 - 3, 'le zombie dans l’eau voisine doit être électrocuté');
});
check('v418 Orage : la foudre frappe les zombies dans l’eau ; Pluie = tout est mouillé', () => {
  const st = comboNight('pluie');
  zPose(st, 1, 4 * Z.N + 4);
  zPose(st, 2, 6 * Z.N + 6);
  Z.react(st, 'storm', -1);
  ok(
    st.z.every(z => z.hp === 50 - 4),
    'sous la pluie, tous les zombies prennent la foudre',
  );
  const st2 = comboNight();
  zPose(st2, 1, 4 * Z.N + 4);
  Z.react(st2, 'storm', -1);
  eq(st2.z[0].hp, 50);
});
check('v422 Flaque d’essence à tracer : une carte, plusieurs flaques sèches', () => {
  const st = fresh();
  const a = 2 * Z.N + 2;
  ok(Z.isTrace('fire') && !Z.isTrace('hydrant'), 'essence à tracer, une seule Bouche d’incendie par carte');
  const cells = Z.lineCells(st, 'fire', a, a + 3);
  eq(cells.length, 4);
  Z.placeLine(st, 'fire', cells, rng(1));
  ok(
    cells.every(j => st.grid[j] && Z.fuelReady(st, st.grid[j])),
    'les 4 flaques doivent être posées et sèches',
  );
});
check('v424 l’eau seule ralentit (pas sous la Pluie)', () => {
  const st = comboNight();
  st.grid[Z.C - 2 * Z.N] = { t: 'hydrant', hp: 1 };
  zPose(st, 1, Z.C - 4 * Z.N, { cd: 1 });
  let slowed = false;
  for (let k = 0; k < 6 && !slowed; k++) {
    Z.step(st);
    const z = st.z[0];
    if (z && Z.isWet(st, z.pos) && z.cd > Z.zspd(st, z.k)) slowed = true;
  }
  ok(slowed, 'le zombie entré dans l’eau doit perdre un tour');
});
check('v426 Bouche d’incendie détruite : son eau reste jusqu’à l’aube', () => {
  const st = comboNight();
  const a = 4 * Z.N + 4;
  st.grid[a] = { t: 'hydrant', hp: 1 };
  ok(Z.U.hydrant.block && Z.U.hydrant.hp > 1, 'la bouche doit bloquer et avoir des PV');
  st.grid[a].hp = 0;
  Z.lose(st, a, st.grid[a], []);
  st.grid[a] = null;
  ok(Z.isWet(st, a + 1), 'l’eau doit rester cette nuit');
  Z.endNight(st);
  ok(!Z.isWet(st, a + 1), 'l’eau doit sécher à l’aube');
});
check('v418 Vapeur : un zombie en feu qui entre dans l’eau s’éteint', () => {
  const st = comboNight();
  const a = 4 * Z.N + 3;
  st.grid[a + 1] = { t: 'hydrant', hp: 1 };
  zPose(st, 1, a + 1, { burnT: 3 });
  Z.step(st);
  eq(st.z[0].burnT, 0);
});
/* ---------- v352 : habiletés des tanks ---------- */
const at = (r, c) => r * Z.N + c,
  M = Z.MID;
// une nuit vide, sans événement, et des zombies posés à la main (cd : tours avant d'agir)
const tankNight = () => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(5));
  st.event = { id: 'none' };
  st.z = [];
  st.pending = [];
  return st;
};
let zid = 100;
const zAt = (st, pos, hp = 60, cd = 99) => {
  const z = { id: zid++, k: 'walk', pos, hp, max: hp, cd, style: 0 };
  st.z.push(z);
  return z;
};
const aim = (st, i) => (st.noise = { i, until: 999 });
const put = (st, i, t, x) => (st.grid[i] = Object.assign({ t, hp: Z.maxHp(st, { t }) }, x || {}));
// v356 : une évolution née d’un Tank reste un Tank (v357 : Grand Numéro compris)
check('évolution d’un Tank solide : garde le rôle Tank', () => {
  for (const [k, recette] of Object.entries(Z.EVO)) {
    if (!recette.some(t => Z.roleOf(t) === 'tank') || !Z.roleOf(k)) continue;
    if (Z.roleOf(k) !== 'tank') throw new Error(k + ' perd le rôle Tank');
  }
});
// v445 : vraies capacités des tanks qui ne faisaient que pousser
check('tank Hercule : Clé de bras immobilise le zombie une attaque sur deux', () => {
  const st = tankNight();
  put(st, at(M - 1, M), 'cop');
  const z = zAt(st, at(M - 2, M), 60, 50);
  Z.step(st);
  ok(z.cd >= 51, 'pas immobilisé (cd ' + z.cd + ')');
});
// v386 : pièges durables, réarmés par les techniciens ; v387 : ils s'émoussent à chaque zombie
check(
  'piège durable : s’émousse à chaque zombie, se bloque sous le quart, réarmé à neuf, cassé après sa durée de service',
  () => {
    const st = tankNight();
    const i = at(M - 4, M);
    const p = put(st, i, 'bear');
    const base = Z.trapBase(st, p);
    eq(base, 25);
    // un zombie à la fois traverse le piège
    const vus = [];
    for (let k = 0; k < 12 && !p.off; k++) {
      st.z = [];
      zAt(st, at(M - 5, M), 200, 0);
      for (let t = 0; t < 4; t++) Z.step(st);
      if (p.pow != null) vus.push(p.pow);
    }
    ok(p.off, 'le Croc-d’ours doit finir bloqué');
    ok(st.grid[i] === p, 'il doit rester sur le plateau');
    ok(vus.length >= 2, 'il doit servir plusieurs fois avant de se bloquer : ' + vus.join(','));
    let prev = base;
    for (const v of vus) {
      ok(v < prev && v >= Math.ceil(prev / 2) && v >= base / 4, 'baisse hors règle : ' + prev + ' → ' + v);
      prev = v;
    }
    Z.endNight(st);
    ok(p.off, 'sans technicien, il reste bloqué');
    eq(p.wear, 1);
    st.energy = 4;
    ok(Z.rearm(st, i), 'réarmement à la main refusé');
    eq(st.energy, 4 - Z.REARM_COST);
    ok(!p.off && Z.trapPower(st, p) === base, 'il doit être réarmé à neuf');
    put(st, at(M + 2, M + 2), 'mech');
    p.off = 1;
    p.fired = 1;
    Z.endNight(st);
    ok(!p.off, 'le technicien doit le réarmer à l’aube');
    eq(Z.trapLife(st, p), 5);
    p.wear = 4;
    p.fired = 1;
    Z.endNight(st);
    eq(st.grid[i], null);
  },
);
check('piège durable : désamorcer le jour libère la case ; genres de pièges', () => {
  const st = fresh();
  const i = 2 * Z.N + 2;
  st.grid[i] = { t: 'mine', hp: 1 };
  ok(Z.canDisarm(st, i), 'désamorçage refusé');
  ok(Z.disarm(st, i), 'désamorçage refusé');
  eq(st.grid[i], null);
  eq(Z.techBonus(st), 0);
  st.grid[3 * Z.N + 3] = { t: 'welder', hp: 3 };
  eq(Z.techBonus(st), 1);
  eq(Z.trapKind('bait'), 'decay');
  eq(Z.trapKind('dyn'), 'once');
  eq(Z.trapKind('fire'), 'flow');
  eq(Z.trapKind('gas'), null);
});
check('tank Moine : Méditation monte en combat et retombe quand il est touché', () => {
  const st = tankNight();
  const m = put(st, at(M - 2, M), 'monk');
  zAt(st, at(M - 3, M), 500);
  for (let k = 0; k < 3; k++) Z.step(st);
  eq(m.zen, 3);
  ok(
    Z.dmgParts(st, at(M - 2, M)).some(p => p.v === 3),
    'bonus non affiché',
  );
  m.hitT = st.tick;
  Z.step(st);
  eq(m.zen, 0);
});
check('tank Videur : Garde du corps prend le coup porté à son voisin', () => {
  const st = tankNight();
  const g = put(st, at(M - 2, M + 1), 'gun'),
    v = put(st, at(M - 1, M + 1), 'riot');
  zAt(st, at(M - 3, M + 1), 60, 1);
  aim(st, at(M - 2, M + 1));
  const hp = g.hp;
  Z.step(st);
  eq(g.hp, hp);
  ok(v.hp < Z.maxHp(st, v), 'le Videur n’a rien pris');
  eq(v.gN, 1); // le coup suivant n'est pas couvert (un sur deux)
});
check('tank Clown : Provocation, le zombie le vise et les tireurs font +2', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'pitch');
  const z = zAt(st, at(M - 3, M), 200);
  Z.step(st);
  ok(z.provT >= st.tick, 'pas provoqué');
  eq(Z.lureTarget(st, z.pos, z), at(M - 2, M));
});
check('tank Sœur Mêlée : soins doublés, le surplus devient un bouclier qui prend les coups', () => {
  const st = tankNight();
  const s = put(st, at(M - 2, M), 'amb');
  put(st, at(M - 2, M + 1), 'med');
  for (let k = 0; k < 4; k++) Z.step(st);
  ok(s.sh >= 2, 'pas de bouclier');
  for (let k = 0; k < 30; k++) Z.step(st);
  ok(s.sh <= Z.maxHp(st, s), 'bouclier au-delà des PV max');
  const sh = s.sh,
    hp = s.hp;
  s.blk = 0;
  put(st, at(M - 4, M), 'bar'); // le mur derrière empêche la repoussée
  zAt(st, at(M - 3, M), 500, 1);
  aim(st, at(M - 2, M));
  Z.step(st);
  eq(s.hp, hp);
  ok(s.sh < sh, 'le bouclier n’a rien pris');
  Z.endNight(st);
  eq(s.sh, 0);
});
check('tank Reine du rodéo : Fer rouge marque le zombie, +1 dégât par marque pour tes unités', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'chief_farm');
  const z = zAt(st, at(M - 3, M), 500);
  Z.step(st);
  eq(z.brand, 2);
});
check('tank Madame Pompon : +3 PV max par chien voisin, les chiens mordent son agresseur', () => {
  const st = tankNight();
  const h = put(st, at(M - 2, M), 'handler');
  const base = Z.maxHp(st, h);
  put(st, at(M - 2, M - 1), 'dog');
  put(st, at(M - 2, M + 1), 'dog');
  eq(Z.maxHp(st, h), base + 6);
});
check('tank Mastodonte : Blindage blesse le zombie qui le frappe', () => {
  const st = tankNight();
  const m = put(st, at(M - 2, M), 'v_apc');
  m.hp = 30;
  const z = zAt(st, at(M - 3, M), 500, 1);
  m.blk = 0;
  put(st, at(M - 4, M), 'bar');
  aim(st, at(M - 2, M));
  const r = Z.step(st);
  ok(
    r.ev.filter(e => e.k === 'hit' && e.zid === z.id && e.txt === '−' + (1 + Math.floor(m.hp / 10))).length >= 1,
    'pas de dégât de blindage',
  );
});
check('tank Rempart : Mur humain, le zombie à côté de lui doit l’abattre', () => {
  const st = tankNight();
  const r = put(st, at(M - 2, M), 'rempart');
  put(st, at(M - 3, M + 3), 'scare');
  const z = zAt(st, at(M - 3, M + 1), 500, 1);
  Z.step(st);
  eq(z.pos, at(M - 3, M + 1));
  ok(r.hp < Z.maxHp(st, r), 'le Rempart n’a pas été frappé');
});
check('tank Skateur : la défense réparée gagne des piquants et des PV max', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'skater');
  const w = put(st, at(M - 2, M + 1), 'bar');
  w.hp -= 1;
  Z.step(st);
  eq(w.spk, 1);
  ok(w.mhB >= 1, 'pas de PV max');
});
check('tank Illuminé : un sauvetage libère une onde (soin et dégâts)', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'saint');
  const g = put(st, at(M - 2, M + 1), 'gun');
  g.hp = 1;
  const z = zAt(st, at(M - 3, M + 1), 500, 1);
  aim(st, at(M - 2, M + 1));
  const r = Z.step(st);
  ok(
    r.ev.some(e => e.k === 'skill'),
    'pas d’onde',
  );
  ok(g.hp >= 1 && st.grid[at(M - 2, M + 1)] === g, 'le voisin n’a pas survécu');
  ok(z.hp < 500, 'pas de dégâts');
});
check('tank Géant du ring : Tombé achève le zombie affaibli à côté de lui et le soigne', () => {
  const st = tankNight();
  const g = put(st, at(M - 2, M), 'ringgiant');
  g.hp = 10;
  const z = zAt(st, at(M - 3, M + 1), 8);
  Z.step(st);
  ok(z.hp <= 0, 'zombie pas achevé (' + z.hp + ' PV)');
  ok(g.hp >= 13, 'pas de soin (' + g.hp + ' PV)');
});
check('tank Roi du pogo : Fosse, +1 dégât par zombie au contact et +1 PV par zombie touché', () => {
  const st = tankNight();
  const p = put(st, at(M - 2, M), 'pogo');
  p.hp = 5;
  const zs = [at(M - 3, M - 1), at(M - 3, M), at(M - 3, M + 1)].map(i => zAt(st, i, 500));
  Z.step(st);
  zs.forEach(z => eq(500 - z.hp, 7));
  eq(p.hp, 8);
});
check('tank Grand Numéro : Numéro de dressage retourne un zombie contre ses voisins', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'k9squad');
  const a = zAt(st, at(M - 4, M), 500, 1),
    b = zAt(st, at(M - 4, M + 1), 500);
  zAt(st, at(M - 3, M), 500);
  for (let k = 0; k < 3; k++) Z.step(st);
  ok(b.hp < 500 || a.feudT >= 0, 'pas de dressage');
  ok(b.hp < 500, 'le zombie dressé n’a pas frappé son voisin');
});
check('fiche d’un corps à corps après reprise de sauvegarde (v363 : _al devenu objet vide)', () => {
  const st = JSON.parse(JSON.stringify(tankNight()));
  st._al = {};
  put(st, at(M - 2, M), 'axe');
  Z.dmgParts(st, at(M - 2, M));
});
check('tank Gladiateur : L’arène donne +1 dégât par zombie tué près de lui', () => {
  const st = tankNight();
  const g = put(st, at(M - 2, M), 'gladiator');
  zAt(st, at(M - 3, M), 1);
  Z.step(st);
  eq(g.arena, 1);
  put(st, at(M - 2, M + 1), 'gun');
  ok(
    Z.dmgParts(st, at(M - 2, M + 1)).some(p => p.k === 'squad' && p.v === 1),
    'voisin sans bonus',
  );
  for (let k = 0; k < 8; k++) {
    zAt(st, at(M - 3, M), 1);
    Z.step(st);
  }
  eq(g.arena, 5);
  Z.endNight(st);
  eq(g.arena, 0);
});
check('tank Bal des épouvantails : les zombies qui dansent 2 tours prennent feu', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'balpaille');
  const z = zAt(st, at(M - 4, M + 2), 500);
  Z.step(st);
  eq(z.burnT || 0, 0);
  Z.step(st);
  ok(z.burnT > 0, 'pas de feu');
});
check('tank Convoi : Brancard blindé, un voisin sous 3 PV reçoit 5 PV de bouclier', () => {
  const st = tankNight();
  put(st, at(M - 2, M), 'convoi');
  const d = put(st, at(M - 2, M + 1), 'dog');
  d.hp = 4;
  zAt(st, at(M - 3, M + 1), 500, 1);
  aim(st, at(M - 2, M + 1));
  Z.step(st);
  if (d.hp > 0 && d.hp < 3) eq(d.sh, 5);
  else ok(d.hp >= 3 || st.grid[at(M - 2, M + 1)] !== d, 'état inattendu');
});
check('tank Chiens farceurs : l’esquive remplace le blocage et blesse le zombie', () => {
  const st = tankNight();
  const f = put(st, at(M - 2, M), 'farceurs');
  f.blk = 2;
  const hp = f.hp;
  zAt(st, at(M - 3, M), 500, 1);
  aim(st, at(M - 2, M));
  const r = Z.step(st);
  eq(f.hp, hp);
  ok(
    r.ev.some(e => e.k === 'skill'),
    'pas d’esquive',
  );
});
check('leurre au toucher : une fois par nuit, la horde vise la case 3 tours, pas les boss', () => {
  const st = fresh();
  st.night = 3;
  Z.startNight(st, rng(3));
  const a = 2 * Z.N + 2;
  ok(Z.lure(st, a), 'leurre refusé');
  eq(Z.lure(st, a + 1), null);
  const z = { id: 1, k: 'walk', pos: 0, hp: 5, max: 5, cd: 0, style: 0 };
  eq(Z.lureTarget(st, 0, z), a);
  eq(Z.lureTarget(st, 0, { id: 2, k: 'boss', pos: 0, hp: 5, max: 5, cd: 0, style: 0 }), Z.C);
  st.tick += Z.LURE_TICKS + 1;
  eq(Z.lureTarget(st, 0, z), Z.C);
  Z.endNight(st);
  st.night++;
  Z.startNight(st, rng(4));
  ok(Z.canLure(st, a), 'le leurre ne revient pas la nuit suivante');
});
check('provocation : un zombie garde le tank qu’il vise même s’il sort de portée (pas d’allers-retours)', () => {
  const st = fresh(),
    tank = Z.C - 2;
  st.grid[tank] = { t: 'riot', hp: 20 };
  const z = { pos: tank - 3 },
    loin = { pos: tank - 4 * Z.N };
  eq(Z.lureTarget(st, z.pos, z), tank);
  z.pos = tank - 4 * Z.N; // détour : il est maintenant à 4 cases
  eq(Z.lureTarget(st, z.pos, z), tank);
  eq(Z.lureTarget(st, loin.pos, loin), Z.C);
  st.grid[tank] = null; // le tank meurt : retour vers l’abri
  eq(Z.lureTarget(st, z.pos, z), Z.C);
});
check('épouvantail : prime sur les tanks, même plus loin, et le zombie lâche le tank', () => {
  const st = fresh(),
    tank = Z.C - 2,
    paille = Z.C - 4 * Z.N;
  st.grid[tank] = { t: 'riot', hp: 20 };
  const z = { pos: tank - 2 };
  eq(Z.lureTarget(st, z.pos, z), tank); // pas encore d'épouvantail
  st.grid[paille] = { t: 'scare', hp: 6 };
  z.pos = paille + 2; // à 2 cases de l'épouvantail, à 4 du tank
  eq(Z.lureTarget(st, z.pos, z), paille);
  st.grid[paille] = null;
  z.pos = tank - 2;
  eq(Z.lureTarget(st, z.pos, z), tank); // l'épouvantail tombe : retour au tank à portée
  st.grid[paille] = { t: 'balpaille', hp: 16 }; // Bal (3 cases) à 3 cases, tank à 1 case : le Bal l'emporte
  const pres = { pos: Z.C - Z.N - 1 };
  eq(Z.lureTarget(st, pres.pos, pres), paille);
});
check('deck de départ valide', () => eq(Z.deckError(Z.STARTER_DECK, Z.STARTER_CARDS), ''));
check('cartes offertes : 0/1/2/3 selon les nuits', () =>
  eq([4, 5, 9, 10, 19, 20, 30].map(Z.giftCount), [0, 1, 1, 2, 2, 3, 3]),
);
check('cartes offertes : 3 cartes achetables, distinctes, pas encore débloquées', () => {
  for (let i = 0; i < 50; i++) {
    const o = Z.giftOffer(Z.STARTER_CARDS, rng(i + 1));
    eq(o.length, 3);
    ok(new Set(o).size === 3, 'doublon');
    for (const k of o) {
      ok(!Z.STARTER_CARDS.includes(k), k + ' déjà débloquée');
      ok(Z.U[k].vic == null, k + ' carte de victoire');
      ok(Z.CARD_PRICE[Z.RAR[k]], k + ' sans prix');
    }
  }
});
check('cartes offertes : moins de 3 quand presque tout est débloqué', () => {
  const all = Z.KEYS.filter(k => Z.U[k].vic == null && Z.CARD_PRICE[Z.RAR[k]]);
  eq(Z.giftOffer(all.slice(1), rng(3)), [all[0]]);
  eq(Z.giftOffer(all, rng(3)), []);
});
check('démo : ni épique, ni légendaire, ni chef (offertes, boutique, collection)', () => {
  Z.setDemo(1);
  try {
    const all = Z.KEYS.filter(k => Z.U[k].vic == null),
      u = Z.unlocks({ best: 99, total: 99, cards: all });
    ok(u.pool.length > 20, 'collection vide');
    const bad = k => ['epic', 'leg'].includes(Z.RAR[k]) || Z.U[k].chief;
    ok(!u.pool.some(bad), 'carte interdite dans la collection');
    for (let i = 0; i < 30; i++) {
      ok(!Z.giftOffer(Z.STARTER_CARDS, rng(i + 1)).some(bad), 'carte interdite offerte');
      ok(!Z.storeOffer(fresh(), [], rng(i + 1)).some(o => bad(o.t || o)), 'carte interdite en boutique');
    }
    eq(Z.DEMO_N, 10);
  } finally {
    Z.setDemo(0);
  }
  ok(
    Z.unlocks({ best: 99, total: 99, cards: Z.KEYS.slice() }).pool.some(k => Z.RAR[k] === 'leg'),
    'démo restée active',
  );
});
check('v439 : un seul survivant et un seul lieu, sans bonus ni décor de départ', () => {
  eq(Object.keys(Z.CHARS), ['surv']);
  eq(Object.keys(Z.PLACES), ['bois']);
  const st = Z.newState('cop', 'ferme', rng(1));
  eq([st.char, st.place, st.maxS, st.scrap, st.relics.length], ['surv', 'bois', Z.MAXS, 0, 0]);
  ok(
    st.grid.every(v => !v),
    'unité de départ posée',
  );
});
check('les 4 routes sont au bord, hors forêt', () => Z.ROADS.forEach(i => ok(Z.isEdge(i) && !Z.isForest(i))));
check('reliques : 22, dont 6 de victoire, tirées seulement si débloquées', () => {
  eq(Object.keys(Z.RELICS).length, 22);
  eq(Z.VICTORY_RELICS.length, 6);
  const st = fresh();
  for (let k = 0; k < 40; k++)
    Z.relicChoices(st, rng(k), 5).forEach(r => ok(Z.RELICS[r].lock == null, r + ' verrouillée'));
  st.relicPool = ['serum'];
  ok([...Array(60).keys()].some(k => Z.relicChoices(st, rng(k), 3).includes('serum')));
});
check('reliques : effets (insigne, plan, recettes, pacte, sifflet, coffre, cartouches)', () => {
  const st = fresh();
  const c0 = Z.unitCap(st);
  Z.addRelic(st, 'insigne');
  eq(Z.unitCap(st), c0 + 1);
  const m0 = Z.maxS(st);
  Z.addRelic(st, 'plan');
  eq(Z.maxS(st), m0 + 3);
  const s2 = fresh();
  Z.addRelic(s2, 'recettes');
  [2 * Z.N + 2, 2 * Z.N + 4].forEach(i => Z.place(s2, 'gun', i, rng(1)));
  eq(s2.grid.filter(Boolean).length, 1);
  eq(s2.grid.find(Boolean).gold, 1);
  const s3 = fresh();
  Z.addRelic(s3, 'pacte');
  Z.newDay(s3, rng(1));
  eq(s3.energy, Z.ENERGY + 1);
  const sT = fresh();
  sT.test = 1;
  Z.newDay(sT, rng(1));
  eq(sT.energy, 99);
  const s4 = fresh();
  Z.addRelic(s4, 'sifflet');
  eq(Z.stat(s4, 'dog').dmg, Z.U.dog.dmg + 1);
  const s5 = fresh();
  Z.addRelic(s5, 'coffre');
  eq(Z.storeOffer(s5, [], rng(2)).length, Z.STORE_N + 1);
  const s6 = fresh();
  eq(Z.ammoMax(s6), 2);
  Z.addRelic(s6, 'cartouches');
  eq(Z.ammoMax(s6), 3);
});
check('chaque type de nuit a un nom, un effet et une phrase courte', () =>
  Z.EVENTS.forEach(e => ok(e.n && e.d && e.p && e.p.length <= 45)),
);
check('Menace : 10 niveaux décrits, règles de départ', () => {
  eq(Z.MENACES.length, 11);
  for (let k = 1; k <= 10; k++) ok(Z.MENACES[k].n && Z.MENACES[k].d);
  const a = Z.applyMenace(Z.newState('surv', 'bois', rng(1)), 0, rng(1));
  eq(a.energy, Z.ENERGY);
  eq(a.muts.length, 0);
  const b = Z.applyMenace(Z.newState('surv', 'bois', rng(1)), 10, rng(1));
  eq(b.energy, Z.ENERGY - 1);
  eq(b.muts.length, 1);
  eq(b.maxS, Z.newState('surv', 'bois', rng(1)).maxS - 3);
});
check('Menace : PV, répit, nuits rouges, Colosse, frénésie', () => {
  const s0 = fresh(),
    s1 = fresh();
  s1.menace = 10;
  s0.night = s1.night = 11;
  ok(Z.respite(11, s0));
  ok(!Z.respite(11, s1));
  s0.night = s1.night = 15;
  const w0 = Z.waveList(s0),
    w1 = Z.waveList(s1);
  ok(w1.walk > w0.walk, 'nuit rouge');
  s0.night = s1.night = 10;
  eq(Z.waveList(s1).boss, Z.waveList(s0).boss + 1);
  ok(Math.abs(Z.hpMult(4, s1) - 1.2) < 1e-9);
  eq(Z.hpMult(4, s0), 1);
  const z0 = Z.spawn ? null : null;
  eq(Z.killScrap(s1, false) + Z.killScrap(s1, false), 1);
  eq(Z.killScrap(s0, false), 1);
  eq(Z.killScrap(s1, true), 15);
});
check('au moins 25 événements d’aube, chacun avec 2 choix qui marchent', () => {
  const ks = Object.keys(Z.DAWN);
  ok(ks.length >= 25, 'seulement ' + ks.length);
  ks.forEach(k =>
    Z.DAWN[k].ch.forEach((c, i) => {
      for (let s = 1; s <= 6; s++) {
        const st = fresh();
        st.scrap = 30;
        Z.place(st, 'gun', 2 * Z.N + 4, rng(1), true);
        Z.place(st, 'bar', 2 * Z.N + 5, rng(1), true);
        const r = Z.resolveDawn(st, k, i, rng(s), ['gun', 'bar', 'snp']);
        ok(r && typeof r.txt === 'string' && r.txt.length, k + ' ' + i + ' sans texte');
        ok(st.scrap >= 0 && st.shelter >= 1 && isFinite(st.shelter), k + ' ' + i + ' valeurs');
        (r.cards || []).forEach(t => ok(Z.U[t], k + ' carte inconnue ' + t));
      }
    }),
  );
});
check('événements d’aube : rares, espacés de 3 nuits, sans répétition', () => {
  const st = fresh();
  const r = rng(7);
  let n = 0,
    last = -99;
  const seen = [];
  for (let night = 2; night < 400; night++) {
    st.night = night;
    const e = Z.dawnEvent(st, r);
    if (e) {
      n++;
      ok(night - last >= 3, 'trop rapprochés');
      last = night;
      seen.push(e);
    }
  }
  const ks = Object.keys(Z.DAWN).length;
  ok(n > 20 && n < 90, 'fréquence ' + n + ' sur 398 aubes');
  eq(
    new Set(seen.slice(0, Math.min(ks, seen.length))).size,
    Math.min(ks, seen.length),
    'répétition avant d’avoir tout vu',
  );
});
for (const [src, min] of [
  ['assets/cards_cartoon', 'assets/cards_min'],
  ['assets/art/cards', 'assets/art_min/cards'],
])
  check(`chaque illustration de ${src} a sa miniature dans ${min} (python3 tools/miniatures.py)`, () => {
    const mini = new Set(fs.readdirSync(path.join(ROOT, min)));
    const miss = fs.readdirSync(path.join(ROOT, src)).filter(f => f.endsWith('.webp') && !mini.has(f));
    ok(!miss.length, miss.length + ' sans miniature : ' + miss.slice(0, 5).join(', '));
  });
check('chaque illustration de assets/cards_cartoon est déclarée dans CART_FILES (game.js)', () => {
  const m = fs
    .readFileSync(path.join(ROOT, 'src/game.js'), 'utf8')
    .match(/const CART_FILES\s*=\s*\(([\s\S]*?)\)\s*\.split/);
  ok(m, 'CART_FILES introuvable');
  const list = m[1]
    .replace(/['+\s]+/g, ' ')
    .trim()
    .split(' ');
  const miss = fs
    .readdirSync(path.join(ROOT, 'assets/cards_cartoon'))
    .map(f => f.replace(/\.webp$/, ''))
    .filter(f => !f.endsWith('_pop') && !f.startsWith('z_') && Z.U[f] && !list.includes(f));
  eq(miss, []);
});

/* ---------- 2. pose de chaque carte ---------- */
for (const t of PLAY) {
  const D = Z.U[t];
  if (D.react) continue;
  check(`pose de ${t}`, () => {
    const st = fresh();
    st.grid[2 * Z.N + 4] = { t: D.melee ? 'axe' : 'gun', hp: 1, gold: D.gold ? 1 : 0 };
    const i = D.onUnit
      ? 2 * Z.N + 4
      : D.instant || D.cat === 'post'
        ? Z.C
        : freeCells(st).find(j => Z.canPlace(st, t, j));
    ok(i != null, 'aucune case valide');
    ok(Z.canPlace(st, t, i), 'canPlace refuse');
    const e0 = st.energy;
    Z.place(st, t, i, rng(3));
    ok(t === 'coffee' || t === 'v_heli' || st.energy <= e0, 'énergie augmentée');
    if (D.cat === 'post')
      ok(
        st.abri.some(s => s && s.t === t),
        'pas installé sur l’abri',
      );
    else if (!D.instant) {
      const u = st.grid[i];
      ok(u, 'rien sur la case');
      if (D.block) ok(fin(u.hp) && u.hp > 0, 'PV ' + u.hp);
    }
  });
}
for (const t of PLAY.filter(t => Z.U[t].react))
  check(`réaction ${t}`, () => {
    const st = fresh();
    st.grid[3 * Z.N + 4] = { t: 'gun', hp: 1 };
    Z.startNight(st, rng(5));
    for (let k = 0; k < 6; k++) Z.step(st);
    const i = Z.U[t].react === 'unit' ? 3 * Z.N + 4 : 2 * Z.N + 4;
    if (!Z.canReact(st, t, i)) return;
    Z.react(st, t, i);
    st.z.forEach(z => ok(fin(z.hp), 'PV zombie ' + z.hp));
  });

/* ---------- 3. règles clés ---------- */
check('murs reliés : +1 PV par voisin (8, 9, 8)', () => {
  const st = fresh();
  [3, 4, 5].forEach(c => Z.place(st, 'bar', 9 + c, rng(1), true));
  eq(
    [3, 4, 5].map(c => st.grid[9 + c].hp),
    [8, 9, 8],
  );
});
check('carte à tracer : 4 cases puis plus rien', () => {
  const st = fresh();
  Z.placeLine(st, 'bar', [10, 11, 12, 13], rng(1));
  eq(Z.charges(st, 'bar', true), 0);
});
check('pneus : 3 cases par carte', () => eq(Z.chargesOf('tire'), 3));
check('niveaux : 20, 45, 75, 110', () => eq([1, 2, 3, 4].map(Z.lvKills), [20, 45, 75, 110]));
check('mutations plafonnées (Carapace 3, Pas pressés 2)', () => {
  const st = fresh();
  const r = rng(11);
  for (let k = 0; k < 200; k++) Z.mutate(st, r);
  ok(Z.mc(st, 'carapace') <= 3 && Z.mc(st, 'frenesie') <= 2);
});
check('PV zombies : par paliers réguliers, pas d’explosion', () => {
  const a = Z.hpMult(20) - Z.hpMult(10),
    b = Z.hpMult(100) - Z.hpMult(90);
  ok(Math.abs(a - b) < 1e-9, 'croissance non linéaire');
});
// tutoriel guidé (v164) : la disposition demandée au joueur doit marcher (presque) à tous les coups
check(
  'tutoriel : nuits 1 à 4 à horde fixe par les 4 routes, sans événement ; nuit 5 normale sans les +20 % (v291)',
  () => {
    const st = Z.newState('surv', 'bois', rng(3));
    st.tuto = 1;
    for (let n = 1; n <= 4; n++) {
      st.night = n;
      Z.newDay(st, rng(n));
      st.night = n;
      eq(st.event.id, 'calme');
      Z.startNight(st, rng(n));
      const w = Z.TUTO_W[n - 1];
      eq(
        st.pending.length,
        Object.values(w).reduce((a, b) => a + b, 0),
      );
    }
    st.night = 5;
    Z.startNight(st, rng(5));
    const n5 = st.pending.length;
    st.tuto = 0;
    Z.startNight(st, rng(5));
    // v291 : la nuit rouge du tutoriel garde l'effectif d'avant les +20 % (premiers pas du joueur)
    ok(n5 < st.pending.length && n5 >= Math.round(st.pending.length / Z.WAVE_MULT) - 1, n5 + ' / ' + st.pending.length);
  },
);
check('tutoriel : Bûcheron blessé la nuit 1, Grand Numéro au jour 3, escouade au jour 4, Embrasement la nuit 5', () => {
  let lost = 0,
    deaths = 0,
    boom = 0;
  const FLAQUE = [T9(12), T9(13), T9(14), T9(4)];
  for (let sd = 1; sd <= 40; sd++) {
    const R = rng(sd),
      st = Z.newState('surv', 'bois', R);
    st.tuto = 1;
    const P = (t, i) => Z.place(st, t, i, R, true),
      M = (a, b) => Z.move(st, a, b),
      run = () => {
        Z.startNight(st, R);
        for (let k = 0; k < 3000 && !Z.step(st).done; k++);
        Z.endNight(st);
        Z.newDay(st, R);
      };
    P('axe', T9(31));
    [T9(39), T9(41), T9(49), T9(22)].forEach(i => P('bar', i));
    run();
    const ax = st.grid[T9(31)];
    ok(ax && ax.t === 'axe' && ax.hp < Z.maxHp(st, ax), 'Bûcheron blessé (graine ' + sd + ')');
    ok(st.shelter === Z.maxS(st), 'maison intacte');
    P('kit', T9(31));
    ok(M(T9(31), T9(30)) && M(T9(22), T9(32)), 'déplacements jour 2');
    P('cop', T9(31));
    run();
    // v452 : le combo du tutoriel, Chien moqueur devant L'Hercule = Le Grand Numéro
    if (!st.grid[T9(31)] || st.grid[T9(31)].t !== 'cop') {
      deaths++;
      continue;
    }
    st.energy = 9;
    Z.place(st, 'dog', T9(22), R); // pose payée : seule elle déclenche l'évolution
    ok(
      st.grid[T9(22)] && st.grid[T9(22)].t === 'k9squad' && !st.grid[T9(31)],
      'évolution du jour 3 (graine ' + sd + ')',
    );
    P('gun', T9(31));
    run();
    if (!M(T9(32), T9(23)) || !M(T9(31), T9(32))) {
      deaths++;
      continue;
    }
    P('med', T9(31));
    if (![T9(22), T9(30), T9(31), T9(32)].every(i => st.grid[i] && Z.squad(st, i))) deaths++;
    P('gear', T9(22));
    run();
    // nuit rouge : essence devant le Grand Numéro, L'Ananas lancé dès qu'un zombie marche dedans
    FLAQUE.forEach(i => P('fire', i));
    Z.startNight(st, R);
    st.energy = Math.max(st.energy || 0, 1);
    let lance = false;
    for (let k = 0; k < 3000 && !Z.step(st).done; k++) {
      const z = !lance && st.z.find(o => o.hp > 0 && FLAQUE.includes(o.pos));
      if (!z) continue;
      lance = true;
      const ev = Z.react(st, 'grenade', z.pos) || [];
      if (ev.some(e => e.k === 'fireball' || e.k === 'embrase' || e.k === 'combo')) boom++;
    }
    Z.endNight(st);
    Z.newDay(st, R);
    if (st.shelter <= 0) lost++;
  }
  ok(boom >= 30, boom + ' Embrasements sur 40 nuits rouges');
  ok(deaths <= 3, deaths + ' parties où une unité du tutoriel est tombée');
  ok(lost <= 3, lost + ' nuits rouges perdues sur 40');
});
check('curée : les Tanks l’ignorent (v132)', () => {
  const st = fresh();
  st.night = 3;
  const T = 6 * Z.N + 4;
  Z.place(st, 'v_apc', T, rng(1), true);
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [7 * Z.N + 3, 7 * Z.N + 4, 7 * Z.N + 5].map((p, i) => ({
    id: i + 1,
    k: 'walk',
    pos: p,
    hp: 50,
    max: 50,
    cd: 0,
    style: 0,
  }));
  const u = st.grid[T],
    h0 = u.hp;
  Z.step(st);
  ok(h0 - u.hp <= 3, 'perte ' + (h0 - u.hp));
});
check('plafond de l’Agent anti-émeute : jamais plus de 2 PV par coup, même avec les bonus (v133)', () => {
  const d0 = Z.ZT.walk.dmg;
  try {
    Z.ZT.walk.dmg = 6;
    const st = fresh();
    st.night = 3;
    const T = 6 * Z.N + 4;
    Z.place(st, 'riot', T, rng(1), true);
    Z.startNight(st, rng(1));
    st.pending = [];
    st.z = [{ id: 1, k: 'walk', pos: 7 * Z.N + 4, hp: 50, max: 50, cd: 0, style: 0 }];
    const u = st.grid[T],
      h0 = u.hp;
    Z.step(st);
    ok(h0 - u.hp <= 2, 'perte ' + (h0 - u.hp));
  } finally {
    Z.ZT.walk.dmg = d0;
  }
});
check('mode test : progression simulée (reliques, mutation, niveaux)', () => {
  const st = fresh();
  eq(Z.testProgress(st, 15, rng(3)), 2);
  eq(st.relics.length, 2);
  eq(st.muts.length, 1);
  eq(st.testLv, 2);
  Z.place(st, 'gun', 5 * Z.N + 4, rng(2));
  const u = st.grid[5 * Z.N + 4];
  eq((u.lvA || 0) + (u.lvD || 0), 2);
  eq(Z.lvPending(u), 0);
});
check('arbre de talents : points, rangs, branches, prérequis, Increvable', () => {
  const st = fresh();
  const i = 5 * Z.N + 4;
  Z.place(st, 'gun', i, rng(2));
  const u = st.grid[i];
  eq(Z.lvPending(u), 0);
  ok(!Z.levelUp(st, i, 'ap'), 'pas de point sans victimes');
  u.kills = Z.lvKills(4);
  eq(Z.lvPending(u), 4);
  ok(Z.talTabs(u).includes('a') && Z.talTabs(u).includes('m'), 'Attaque et Métier pour un tireur');
  ok(
    Z.talList(u, 'a').some(x => x.id === 'lynx'),
    'Œil de lynx pour un tireur',
  );
  eq(Z.talLock(u, 'crit'), 'req');
  const d0 = u.lvA || 0;
  ok(Z.levelUp(st, i, 'ap'), 'rang 1');
  ok(!Z.levelUp(st, i, 'lynx'), 'Œil de lynx après Coup appuyé 2/2');
  ok(Z.levelUp(st, i, 'ap') && !Z.levelUp(st, i, 'ap'), 'rang 2, puis plein');
  eq(u.lvA, d0 + 2);
  ok(Z.levelUp(st, i, 'lynx') && Z.levelUp(st, i, 'crit'), 'chaîne de la branche Attaque');
  eq(Z.lvPending(u), 0);
  u.kills = Z.lvKills(9);
  ok(!Z.levelUp(st, i, 'sang'), 'prérequis Rafale manquant');
  ok(
    Z.levelUp(st, i, 'end') && Z.levelUp(st, i, 'end') && Z.levelUp(st, i, 'esq') && Z.levelUp(st, i, 'inc'),
    'Increvable',
  );
  // Increvable : survit une fois par nuit à un coup mortel
  u.hp = 1;
  st.night = 3;
  const z = { k: 'walk', hp: 5, max: 5, pos: i - 1, id: 1, cd: 0 };
  st.z = [z];
  u.esqN = 1;
  Z.strike(st, z, i, u, [], false, true);
  eq(u.hp, 1);
  // ancienne sauvegarde (v373) : convertie, les points en trop redeviennent à dépenser
  const v = Z.talNorm({ t: 'gun', kills: Z.lvKills(4), lvA: 4, tM: 1, hp: 5 });
  eq(v.tal.ap, 2);
  eq(v.tal.rafale, 1);
  eq(v.lvA, 2);
  eq(Z.lvPending(v), 1);
  ok(!Z.talTabs({ t: 'med' }).includes('a'), 'pas d’Attaque pour un soigneur');
  ok(
    Z.talList({ t: 'axe' }, 'a').some(x => x.id === 'rip'),
    'Riposte brutale pour le corps à corps',
  );
});
// dégâts infligés en 20 tours à un zombie increvable placé en (7,4) ; unité en P, tank éventuel en (6,4)
function dps20(k, P, tank, lv) {
  const st = fresh();
  st.night = 3;
  st.testLv = lv || 0;
  if (k) Z.place(st, k, P, rng(1), true);
  if (tank) Z.place(st, 'v_apc', 6 * Z.N + 4, rng(1), true);
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'walk', pos: 7 * Z.N + 4, hp: 1e6, max: 1e6, cd: 99, style: 0 };
  st.z = [z];
  for (let t = 0; t < 20; t++) {
    z.cd = 99;
    z.pos = 7 * Z.N + 4;
    Z.step(st);
  }
  return 1e6 - z.hp;
}
check('tir de soutien : un DPS fait +1 sur un zombie collé à un Tank (v136)', () => {
  const T = dps20(null, 0, 1);
  eq(dps20('gun', 5 * Z.N + 4, 0), 40);
  eq(dps20('gun', 5 * Z.N + 4, 1) - T, 60);
});
check('tirs lents : bonus fixes multipliés par l’intervalle (v136)', () => {
  eq(dps20('snp', 5 * Z.N + 4, 0, 2), 10 * (6 + 2));
});
// v234 : les Cheminots (routes = la croix du milieu)
{
  const I = (r, c) => r * Z.N + c,
    M = (Z.N - 1) / 2;
  const drop = (k, P, zs, steps, setup) => {
    const st = fresh();
    st.night = 3;
    Z.place(st, k, P, rng(1), true);
    if (setup) setup(st);
    Z.startNight(st, rng(1));
    st.pending = [];
    st.z = zs.map((p, j) => ({ id: j + 1, k: 'walk', pos: p, hp: 1e6, max: 1e6, cd: 99, style: 0 }));
    for (let t = 0; t < steps; t++) {
      st.z.forEach((z, j) => {
        z.cd = 99;
        z.pos = zs[j];
      });
      Z.step(st);
    }
    return st.z.map(z => 1e6 - z.hp);
  };
  check('Cheminots : Fourgon de fer seulement sur une route', () => {
    const st = fresh();
    ok(Z.canPlace(st, 'fourgon', I(M, 3)), 'refusé sur la route');
    ok(!Z.canPlace(st, 'fourgon', I(3, 3)), 'accepté hors route');
  });
  check('Cheminots : Fourgon + Rempart du 7 h 12 donnent l’Express de minuit', () => {
    const st = fresh();
    Z.place(st, 'fourgon', I(M, 2), rng(1));
    Z.place(st, 'rempart', I(M, 3), rng(1));
    ok(
      st.grid.some(u => u && u.t === 'express'),
      'pas d’évolution',
    );
  });
  check('Cheminots : l’Express charge une fois par nuit (3 zombies sur sa ligne)', () => {
    const d = drop('express', I(M, 1), [I(M, 3), I(M, 4), I(2, 1)], 3);
    ok(
      d.every(v => v >= 6),
      'charge manquée ' + d,
    );
    const e = drop('express', I(M, 1), [I(M, 3), I(M, 4), I(2, 1)], 8);
    ok(e[0] < 6 + 3 * 8, 'charge répétée');
  });
  check('Monsieur Terminus : un train passe tous les 5 tours sur la route la plus chargée', () => {
    const d = drop('chief_rail', I(1, 1), [I(M, 2), I(M, 3), I(8, 8)], 5);
    ok(d[0] >= 4 && d[1] >= 4, 'pas de train ' + d);
    eq(d[2], 0, 'train hors route');
  });
}
check('tanks : 1 dégât de base (v136)', () => {
  ['cop', 'monk', 'riot', 'amb', 'handler', 'v_apc', 'saint', 'chief_farm'].forEach(k => eq(Z.U[k].dmg, 1));
  eq(Z.U.pitch.dmg, 2);
});
check('vagues : +20 % de zombies ordinaires (v291)', () => {
  const st = fresh();
  st.night = 12;
  const a = Z.waveList(st).walk;
  eq(a, Math.round(Z.waveCount('walk', 12) * 1.2));
});
check('nuit rouge : +15 % de zombies sur le total (v132)', () => {
  const st = fresh(),
    sum = w => Z.ZK.filter(k => !Z.ZT[k].boss).reduce((a, k) => a + w[k], 0);
  st.night = 15;
  const a = sum(Z.waveList(st));
  const b = Z.ZK.filter(k => !Z.ZT[k].boss).reduce((x, k) => x + Math.round(Z.waveCount(k, 15) * Z.WAVE_MULT), 0);
  eq(a, b + Math.round(b * Z.PRESSURE));
});
check('nuit de pression : plus de zombies que la nuit d’avant', () => {
  const st = fresh();
  st.night = 15;
  const a = Z.waveList(st).walk;
  st.night = 14;
  ok(a > Z.waveList(st).walk);
});
check('limite de 5 unités, murs et pièges illimités', () => {
  const st = fresh();
  ['gun', 'axe', 'med', 'snp', 'dog'].forEach((t, k) => Z.place(st, t, 2 * Z.N + 2 + k, rng(1)));
  eq(Z.unitCount(st), 5);
  ok(!Z.canPlace(st, 'cop', 6 * Z.N + 4), '6ᵉ unité acceptée');
  ok(Z.canPlace(st, 'bar', 6 * Z.N + 4), 'mur refusé');
  ok(Z.canPlace(st, 'trap', 6 * Z.N + 4), 'piège refusé');
});
check('limite : +1 toutes les 10 nuits', () => {
  const st = fresh();
  st.night = 9;
  eq(Z.unitCap(st), 5);
  st.night = 10;
  eq(Z.unitCap(st), 6);
  st.night = 25;
  eq(Z.unitCap(st), 7);
});
check('limite : une pose qui fusionne reste permise', () => {
  const st = fresh();
  ['gun', 'gun', 'axe', 'med', 'snp'].forEach((t, k) => Z.place(st, t, 2 * Z.N + 1 + k * 2, rng(1)));
  ok(Z.canPlace(st, 'gun', 6 * Z.N + 4), 'fusion refusée');
  Z.place(st, 'gun', 6 * Z.N + 4, rng(1));
  eq(Z.unitCount(st), 4);
});
check('fusion : nouvelle carte ★, les 3 cartes qui la composent repartent en défausse', () => {
  const st = fresh();
  [2 * Z.N + 2, 2 * Z.N + 4, 6 * Z.N + 4].forEach(i => Z.place(st, 'gun', i, rng(1)));
  const us = st.grid.filter(Boolean);
  eq(us.length, 1);
  const u = us[0];
  eq(u.gold, 1);
  eq(u.fbk, ['gun']);
  eq(u.src, []);
  [2 * Z.N + 2, 2 * Z.N + 4, 6 * Z.N + 5].forEach(i => {
    Z.place(st, 'gun', i, rng(1));
  });
  const v = st.grid.filter(u => u && u.gold === 1).length;
  ok(v >= 1);
});
check('rappel : l’unité garde tout et se repose gratuitement', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4];
  u.kills = 30;
  u.lvA = 1;
  u.gold = 1;
  ok(Z.recall(st, 2 * Z.N + 4));
  eq(Z.unitCount(st), 0);
  eq(st.bench.length, 1);
  const e = st.energy;
  ok(Z.placeBench(st, 0, 6 * Z.N + 4));
  const v = st.grid[6 * Z.N + 4];
  ok(v === u && v.kills === 30 && v.lvA === 1 && v.gold === 1, 'unité modifiée');
  eq(st.energy, e);
  eq(st.bench.length, 0);
});
check('rappel : les murs ne se rappellent pas', () => {
  const st = fresh();
  Z.place(st, 'bar', 2 * Z.N + 4, rng(1), true);
  ok(!Z.canRecall(st, 2 * Z.N + 4));
});
check('déplacement libre, plusieurs fois par jour, murs compris', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  Z.place(st, 'bar', 3 * Z.N + 3, rng(1), true);
  ok(Z.move(st, 2 * Z.N + 4, 2 * Z.N + 5));
  ok(Z.move(st, 2 * Z.N + 5, 2 * Z.N + 6));
  ok(Z.move(st, 3 * Z.N + 3, 6 * Z.N + 3), 'mur non déplacé');
});
check('déplacement à la limite d’unités permis', () => {
  const st = fresh();
  ['gun', 'axe', 'med', 'snp', 'dog'].forEach((t, k) => Z.place(st, t, 2 * Z.N + 2 + k, rng(1)));
  ok(Z.move(st, 2 * Z.N + 2, 6 * Z.N + 2));
});
check('mur déplacé : bonus de liaison recalculé', () => {
  const st = fresh();
  [3, 4].forEach(c => Z.place(st, 'bar', 9 + c, rng(1), true));
  eq(st.grid[13].hp, 8);
  Z.move(st, 13, 6 * Z.N + 6);
  eq(st.grid[6 * Z.N + 6].hp, 7);
  eq(st.grid[12].hp, 7);
});
/* ---------- synergies entre cartes (retrait des factions, 24/12/2026) ---------- */
{
  const I = (r, c) => r * Z.N + c,
    M = (Z.N - 1) / 2;
  // une nuit sans horde : unités posées gratuitement, zombies fixes choisis par le test
  const nuit = (unites, zombies = []) => {
    const st = fresh();
    st.night = 3;
    unites.forEach(([t, i]) => {
      put(st, i, t);
      st.grid[i].name = 'x';
    });
    st.event = Z.EVENTS[0];
    Z.startNight(st, rng(1));
    st.pending = [];
    st.z = zombies.map((pos, j) => ({ id: j + 1, k: 'walk', pos, hp: 1000, max: 1000, cd: 99, style: 0 }));
    return st;
  };
  const tour = st => {
    st.z.forEach(z => (z.cd = 99));
    return Z.step(st).ev;
  };
  const perdu = (st, k = 0) => 1000 - st.z[k].hp;
  const tomber = (st, i) => {
    const ev = [];
    Z.lose(st, i, st.grid[i], ev);
    return ev;
  };
  const degatsEn = (unites, zombies, avant) => {
    const st = nuit(unites, zombies);
    if (avant) avant(st);
    tour(st);
    return perdu(st);
  };
  const A = I(3, 3),
    B = I(3, 4), // voisine de A
    LOIN = I(8, 8),
    ZA = I(2, 3); // au contact de A et de B, hors des routes
  const seul = t => degatsEn([[t, A]], [ZA]);

  check('synergies : chaque effet nommé sur une carte existe dans le moteur', () => {
    const poses = Object.values(Z.U)
        .filter(D => D.pose)
        .map(D => D.pose),
      souffles = Object.values(Z.U)
        .filter(D => D.souffle)
        .map(D => D.souffle);
    eq(poses.length, 5);
    eq(souffles.length, 9);
    [...poses].forEach(k => ok(Z.POSES[k], 'pose inconnue : ' + k));
    [...souffles].forEach(k => ok(Z.SOUFFLES[k], 'souffle inconnu : ' + k));
  });
  check('renfort : Gros Couperet, Papy Ball-trap et Mécano donnent +1 aux bons voisins', () => {
    const plus = (aide, t) =>
      Z.dmgParts(
        nuit([
          [t, A],
          [aide, B],
        ]),
        A,
      )
        .filter(p => p.k === 'syn')
        .reduce((a, p) => a + p.v, 0);
    eq(plus('butch', 'axe'), 1);
    eq(plus('butch', 'gun'), 0);
    eq(plus('ranger', 'gun'), 1);
    eq(plus('mech', 'turret'), 1);
    eq(plus('mech', 'gun'), 0);
    // deux renforts identiques ne se cumulent pas, et la distance compte
    const st = nuit([
      ['gun', A],
      ['ranger', B],
      ['ranger', ZA],
    ]);
    eq(Z.dmgParts(st, A).filter(p => p.k === 'syn').length, 1);
    eq(
      Z.dmgParts(
        nuit([
          ['gun', A],
          ['ranger', LOIN],
        ]),
        A,
      ).filter(p => p.k === 'syn').length,
      0,
    );
  });
  check('renfort : Sœur Pistole à côté d’un autre soigneur', () => {
    eq(
      Z.dmgParts(
        nuit([
          ['doc', A],
          ['med', B],
        ]),
        A,
      ).filter(p => p.k === 'syn').length,
      1,
    );
    eq(
      Z.dmgParts(
        nuit([
          ['doc', A],
          ['gun', B],
        ]),
        A,
      ).filter(p => p.k === 'syn').length,
      0,
    );
  });
  check('renfort : la Meute bleue mord une fois de plus par Chien, 2 au plus', () => {
    const st = nuit([
      ['dogs', A],
      ['dog', LOIN],
    ]);
    eq(Z.coupsDe(st, A, st.grid[A], Z.U.dogs), 5);
    put(st, I(8, 7), 'k9');
    put(st, I(8, 6), 'dog');
    eq(Z.coupsDe(st, A, st.grid[A], Z.U.dogs), 6);
  });
  check('renfort : Lanceuse de couteaux, zombie étourdi visé d’abord et +2 dégâts', () => {
    const st = nuit([['swat', A]], [I(4, 3), ZA]);
    st.z[1].etourdiT = 5;
    tour(st);
    eq(perdu(st, 0), 0);
    eq(perdu(st, 1), 5);
  });
  check('renfort : Arbalète de camp, +2 sur un zombie retenu par un piège', () => {
    eq(
      degatsEn([['xbow', A]], [ZA], st => (st.z[0].retenuT = 5)),
      seul('xbow') + 2,
    );
    const st = nuit([['net', I(3, 2)]], [I(2, 2)]);
    Z.enter(st, st.z[0], I(3, 2), st.grid[I(3, 2)], []);
    ok(st.z[0].retenuT > st.tick, 'le filet ne marque pas le zombie');
  });
  check('renfort : le Brasero donne +1 portée au Cracheur de feu et à la Barmaid', () => {
    const loin = [I(3, 7)]; // à 4 cases
    eq(degatsEn([['flame', A]], loin), 0);
    ok(
      degatsEn(
        [
          ['flame', A],
          ['brasero', I(3, 2)],
        ],
        loin,
      ) > 0,
      'portée inchangée',
    );
  });
  check('renfort : la Barmaid fait exploser les zombies qui meurent en brûlant', () => {
    const mort = avec => {
      const st = nuit(avec ? [['molo', LOIN]] : [], [ZA, I(2, 4)]);
      st.z[0].hp = 1;
      st.z[0].burnT = 1;
      tour(st);
      return 1000 - st.z.find(z => z.id === 2).hp;
    };
    eq(mort(false), 0);
    eq(mort(true), 2);
  });
  check('à la pose : Miss One-Colt et Tourelle-caméra, seulement avec un partenaire et depuis la main', () => {
    const st = fresh();
    Z.place(st, 'gun', A, rng(1));
    ok(!st.grid[A].duel, 'bonus sans autre tireur');
    Z.place(st, 'gun', LOIN, rng(1));
    ok(st.grid[LOIN].duel && st.poseFx, 'pas de bonus');
    eq(Z.porteeLiee(st, LOIN, st.grid[LOIN]), 1);
    Z.place(st, 'turret', I(8, 2), rng(1));
    Z.place(st, 'sentry', I(8, 4), rng(1));
    eq(Z.coupsDe(st, I(8, 4), st.grid[I(8, 4)], Z.U.sentry), 3);
    const st2 = fresh();
    Z.place(st2, 'gun', A, rng(1), true);
    Z.place(st2, 'gun', LOIN, rng(1), true);
    ok(!st2.grid[LOIN].duel, 'une pose gratuite ne compte pas');
  });
  check('à la pose : le bonus reste après une fusion', () => {
    const st = fresh();
    [A, LOIN, I(8, 2)].forEach(i => Z.place(st, 'gun', i, rng(1)));
    const u = st.grid[I(8, 2)];
    ok(u.gold === 1 && u.duel, 'bonus perdu');
  });
  check('à la pose : Chien moqueur, une fois par jour', () => {
    const st = fresh();
    Z.place(st, 'k9', A, rng(1));
    Z.place(st, 'dog', LOIN, rng(1));
    ok(st.piocheChien, 'pas de Chien demandé');
    delete st.piocheChien;
    Z.place(st, 'dog', I(8, 2), rng(1));
    ok(!st.piocheChien, 'deux fois le même jour');
  });
  check('à la pose : Soudeuse, +4 PV max une seule fois par défense', () => {
    const st = fresh();
    Z.place(st, 'bar', B, rng(1), true);
    const w = st.grid[B],
      avant = [w.hp, Z.maxHp(st, w)];
    Z.place(st, 'welder', A, rng(1));
    eq([w.hp, Z.maxHp(st, w)], [avant[0] + 4, avant[1] + 4]);
    Z.place(st, 'welder', I(2, 4), rng(1));
    eq(Z.maxHp(st, w), avant[1] + 4);
  });
  check('à la pose : l’Infirmière soigne à fond la plus blessée si un autre soigneur est là', () => {
    const st = fresh();
    put(st, A, 'cop', { hp: 2 });
    Z.place(st, 'fieldnurse', LOIN, rng(1));
    eq(st.grid[A].hp, 2);
    put(st, I(8, 2), 'med');
    Z.place(st, 'fieldnurse', I(8, 4), rng(1));
    eq(st.grid[A].hp, Z.maxHp(st, st.grid[A]));
  });
  check('dernier souffle : une seule animation, même quand l’unité part en réserve', () => {
    const st = nuit([
      ['riot', A],
      ['gun', B],
      ['gun', LOIN],
    ]);
    const ev = tomber(st, A);
    eq(
      ev.filter(e => e.k === 'souffle').map(e => e.cells),
      [[B]],
    );
    eq(st.bench.length, 1);
    eq([st.grid[B].sh, st.grid[LOIN].sh || 0], [4, 0]);
  });
  check('dernier souffle : Chien rieur et Tondeuse, +1 dégât à chaque coup', () => {
    eq(
      degatsEn(
        [
          ['dog', A],
          ['laughdog', LOIN],
        ],
        [ZA],
        st => tomber(st, LOIN),
      ),
      seul('dog') + 2,
    );
    eq(
      degatsEn(
        [
          ['gun', A],
          ['mg', B],
        ],
        [ZA],
        st => tomber(st, B),
      ),
      seul('gun') + 1,
    );
    eq(
      degatsEn(
        [
          ['gun', A],
          ['mg', LOIN],
        ],
        [ZA],
        st => tomber(st, LOIN),
      ),
      seul('gun'),
    );
  });
  check('dernier souffle : le sabre du Samouraï passe au plus proche', () => {
    const st = nuit(
      [
        ['assassin', B],
        ['axe', A],
      ],
      [ZA],
    );
    tomber(st, B);
    for (let k = 0; k < 4; k++) if (st.z.length) tour(st);
    eq(st.z.length, 0, 'pas d’exécution à la 4e attaque');
  });
  check('dernier souffle : Tourelle à jante, 5 PV aux Tourelles et aux défenses', () => {
    const st = nuit([
      ['turret', A],
      ['sentry', LOIN],
      ['door', I(8, 2)],
      ['cop', I(8, 4)],
    ]);
    [LOIN, I(8, 2), I(8, 4)].forEach(i => (st.grid[i].hp = 1));
    tomber(st, A);
    eq(
      [LOIN, I(8, 2), I(8, 4)].map(i => st.grid[i].hp),
      [6, 6, 1],
    );
  });
  check('dernier souffle : le Rempart protège les défenses voisines 3 tours', () => {
    const st = nuit(
      [
        ['rempart', A],
        ['bar', B],
      ],
      [I(2, 4)],
    );
    tomber(st, A);
    const w = st.grid[B],
      pv = w.hp;
    Z.strike(st, st.z[0], B, w, [], false, true);
    eq(w.hp, pv);
    st.tick += 4;
    Z.strike(st, st.z[0], B, w, [], false, true);
    ok(w.hp < pv, 'protection sans fin');
  });
  check('dernier souffle : Écureuil-Vif réarme tous les pièges', () => {
    const st = nuit([
      ['hunter', A],
      ['trap', LOIN],
      ['spike', I(8, 2)],
    ]);
    st.grid[LOIN].off = 1;
    st.grid[I(8, 2)].pow = 1;
    tomber(st, A);
    ok(!st.grid[LOIN].off && Z.trapPower(st, st.grid[I(8, 2)]) > 1, 'piège pas réarmé');
  });
  check('dernier souffle : Sœur Mêlée soigne 4 PV à toutes les unités', () => {
    const st = nuit([
      ['amb', A],
      ['riot', LOIN],
    ]);
    st.grid[LOIN].hp = 3;
    tomber(st, A);
    eq(st.grid[LOIN].hp, 7);
  });
  check('dernier souffle : Cracheur de feu, chaque brûlure dure 2 tours de plus', () => {
    const duree = avec => {
      const st = nuit([['flame', LOIN]], [ZA]);
      if (avec) tomber(st, LOIN);
      else st.grid[LOIN] = null;
      st.z[0].burnT = 3;
      for (let k = 0; k < 10; k++) tour(st);
      return perdu(st);
    };
    eq(duree(false), 3);
    eq(duree(true), 5);
  });
  check('Nid d’aiguillage : +1 dégât aux zombies sur les routes, une fois par attaque', () => {
    const route = [I(3, M)];
    const tir = avec =>
      degatsEn([['xbow', I(3, M - 1)]], route, st => {
        if (avec) st.abri = [{ t: 'nid', c: 'nid' }];
      });
    eq(tir(true), tir(false) + 1);
    eq(
      degatsEn([['gun', A]], [ZA], st => (st.abri = [{ t: 'nid', c: 'nid' }])),
      seul('gun'),
    );
  });
  check('liens : symétriques, jamais entre deux exemplaires, et comptés pour « Équipe complète »', () => {
    ok(Z.lienAvec('dog', 'k9') && Z.lienAvec('k9', 'dog') && Z.lienAvec('xbow', 'net'), 'lien manquant');
    ok(!Z.lienAvec('gun', 'gun') && !Z.lienAvec('dog', 'med'), 'lien en trop');
    eq(
      Z.unitesLiees(
        nuit([
          ['dog', A],
          ['k9', B],
          ['med', LOIN],
        ]),
      ),
      2,
    );
  });
  check('chefs : plus de faction dans les textes', () => {
    Object.values(Z.U).forEach(D => ok(!/faction|Compte pour 2/i.test(D.d || ''), D.n));
  });
}
check('frénésie : +10 % dès la nuit 5 puis +10 % par nuit, sur les PV et les dégâts (v188) ; curée +2 au plus', () => {
  const sF = fresh();
  sF.night = 20;
  eq(Z.zhit(sF, { k: 'walk' }), Math.floor(Z.ZT.walk.dmg * 2.6 + 1e-9));
  eq(Z.hpMult(4), 1);
  ok(Math.abs(Z.hpMult(5) - 1.1) < 1e-9);
  ok(Math.abs(Z.hpMult(15) - 2.1) < 1e-9);
  ok(Math.abs(Z.frenzyMult({ night: 10 }) - 1.6) < 1e-9);
  eq(Z.dmgBonus(30), 0);
  eq(Z.CUREE_MAX, 2);
});
check('frénésie : dégâts des zombies +10 % par niveau, fractions cumulées (v188)', () => {
  const z = { k: 'walk' };
  let t = 0;
  for (let k = 0; k < 10; k++) t += Z.fzHit({ night: 4 }, z, 2);
  eq(t, 20, 'pas de bonus avant la nuit 5');
  const z2 = { k: 'walk' };
  t = 0;
  for (let k = 0; k < 10; k++) t += Z.fzHit({ night: 9 }, z2, 1);
  eq(t, 15, '1 dégât à +50 % sur 10 coups');
  eq(Z.fzHit({ night: 30 }, { k: 'walk' }, 10), 36, '10 dégâts en nuit 30');
  eq(Z.zDmgAvg({ night: 10 }, 'walk'), Math.round(Z.ZT.walk.dmg * 16) / 10);
});
check('nuit de répit : 30 % de zombies en moins après un Colosse', () => {
  const st = fresh();
  st.night = 11;
  const a = Z.waveList(st).walk;
  st.night = 12;
  ok(a < Z.waveList(st).walk, 'pas de répit');
});
check('horde : croissance logarithmique (ralentit)', () => {
  const g = (a, b) => Z.waveCount('walk', b) - Z.waveCount('walk', a);
  ok(g(20, 30) >= g(50, 60), 'croissance qui accélère');
  ok(Z.waveCount('walk', 60) < 20, 'trop de zombies');
});
check('mutation = affixe : une seule à la fois, qui change', () => {
  const st = fresh();
  const r = rng(4);
  const a = Z.mutate(st, r),
    b = Z.mutate(st, r);
  eq(st.muts.length, 1);
  ok(a !== b);
});
check('convalescence : 1ʳᵉ chute = réserve blessée 3 nuits, 2ᵉ chute = mort', () => {
  const st = fresh();
  st.night = 10;
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4];
  u.lvA = 2;
  u.gold = 1;
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  st.putrid = 0;
  u.hp = -1;
  st.muts = ['putride'];
  st.z = [{ id: 1, k: 'walk', pos: 3 * Z.N + 4, hp: 0, max: 5, cd: 9, style: 0 }];
  Z.step(st);
  ok(!st.grid[2 * Z.N + 4], 'toujours sur la carte');
  eq(st.bench.length, 1);
  ok(st.bench[0] === u && u.gold === 1 && u.lvA === 2, 'unité modifiée');
  ok(!Z.canPlaceBench(st, 0, 6 * Z.N + 4), 'reposable trop tôt');
  for (let d = 0; d < 3; d++) {
    Z.endNight(st);
    Z.newDay(st, rng(1));
    ok(!Z.canPlaceBench(st, 0, 6 * Z.N + 4), 'reposable trop tôt (jour ' + st.night + ')');
  }
  Z.endNight(st);
  Z.newDay(st, rng(1));
  ok(Z.canPlaceBench(st, 0, 6 * Z.N + 4), 'pas revenue');
  eq(u.hp, Z.maxHp(st, u));
});

check('zombie dans la forêt : intouchable', () => {
  const st = fresh();
  st.grid[1 * Z.N + 4] = { t: 'gun', hp: 3 };
  Z.startNight(st, rng(5));
  st.pending = [];
  st.z = [{ id: 1, k: 'walk', pos: 4, hp: 5, max: 5, cd: 99 }];
  for (let k = 0; k < 3; k++) Z.step(st);
  eq(st.z[0].hp, 5);
});

check('équipement : posé une seule fois par unité, garde l’effet', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4],
    h = Z.maxHp(st, u);
  ok(Z.canPlace(st, 'gear', 2 * Z.N + 4));
  Z.place(st, 'gear', 2 * Z.N + 4, rng(1));
  eq(Z.maxHp(st, u), h + 4);
  ok(!Z.canPlace(st, 'gear', 2 * Z.N + 4), '2 fois le même équipement');
});
check('équipement durable : sa carte reste sur l’unité (v378)', () => {
  const st = fresh();
  const i = 2 * Z.N + 4;
  Z.place(st, 'gun', i, rng(1));
  Z.place(st, 'gear', i, rng(1));
  eq(st.grid[i].eqC.join(), 'gear');
  ok(Z.eqKept('blade') && !Z.eqKept('mutagen') && !Z.eqKept('kit'), 'équipements gardés');
  Z.place(st, 'gun', i + 1, rng(1));
  Z.place(st, 'gear', i + 1, rng(1), true);
  ok(!st.grid[i + 1].eqC, 'pose gratuite : pas une carte du deck');
  Z.place(st, 'gun', i + 2, rng(1));
  Z.merge(st, i + 2);
  const f = st.grid.find(u => u && u.gold);
  ok(f && (f.fbk || []).includes('gear'), 'la fusion rend la carte d’équipement');
});
check('Jumelles : seulement sur une unité à distance', () => {
  const st = fresh();
  Z.place(st, 'axe', 2 * Z.N + 4, rng(1));
  ok(!Z.canPlace(st, 'binoc', 2 * Z.N + 4));
});
check('Clés : l’unité ne compte plus dans la limite', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  eq(Z.unitCount(st), 1);
  Z.place(st, 'keys', 2 * Z.N + 4, rng(1));
  eq(Z.unitCount(st), 0);
});
check('améliorations de l’abri : sur l’abri seulement, 2 emplacements puis 3 et 4, pas en double', () => {
  const st = fresh();
  ['gun', 'axe', 'med', 'snp', 'dog'].forEach((t, k) => Z.place(st, t, 2 * Z.N + 2 + k, rng(1)));
  ok(!Z.canPlace(st, 'pump', 6 * Z.N + 4), 'pas sur le plateau');
  ok(Z.canPlace(st, 'pump', Z.C), 'hors limite d’unités');
  ok(!Z.isUnit('hospital'));
  eq(Z.abriSlots(st), 2);
  Z.place(st, 'pump', Z.C, rng(1));
  ok(!Z.canPlace(st, 'pump', Z.C), 'pas deux fois la même');
  Z.place(st, 'tower', Z.C, rng(1));
  ok(!Z.canPlace(st, 'flood', Z.C), 'emplacements pleins');
  st.night = 5;
  ok(Z.canPlace(st, 'flood', Z.C), '3ᵉ emplacement à la nuit 5');
  st.night = 10;
  eq(Z.abriSlots(st), 4);
  Z.place(st, 'flood', Z.C, rng(1), false, { slot: 3 });
  eq(st.abri[3].t, 'flood', 'côté choisi');
  eq(Z.abriRemove(st, 0), 'pump');
  ok(Z.canPlace(st, 'pump', Z.C), 'démonter libère la place');
});
check('cartes Poste uniques : 1 exemplaire par deck', () => {
  ok(
    Object.keys(Z.U)
      .filter(t => Z.U[t].cat === 'post')
      .every(t => Z.copyMax(t) === 1),
  );
  const deck = [...Z.STARTER_DECK.filter(t => Z.U[t].cat !== 'post'), 'tower', 'tower'];
  ok((Z.deckError(deck) || '').includes(Z.U.tower.n + ' : 1 exemplaire'), Z.deckError(deck));
});
check('Nid de pie sur l’abri : +1 portée à tous les tireurs', () => {
  const st = fresh();
  Z.place(st, 'gun', 1 * Z.N + 1, rng(1));
  const r0 = Z.stat(st, 'gun').rng;
  Z.place(st, 'tower', Z.C, rng(1));
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [{ id: 1, k: 'walk', pos: 1 * Z.N + 1 + r0 + 1, hp: 50, max: 50, cd: 9, style: 0 }];
  Z.step(st);
  ok(st.z[0].hp < 50, 'le tireur porte une case plus loin');
});
check('abri frappé : l’amélioration de ce côté est coupée jusqu’à l’aube', () => {
  const st = fresh();
  Z.place(st, 'market', Z.C, rng(1));
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [{ id: 1, k: 'walk', pos: Z.C - Z.N, hp: 5, max: 5, cd: 0, style: 0 }];
  for (let k = 0; k < 3; k++) Z.step(st);
  ok(st.abri[0].off, 'coupée (côté nord)');
  ok(!Z.abriOn(st, 'market'));
  const s0 = st.scrap;
  Z.endNight(st);
  ok(!st.abri[0].off, 'rétablie à l’aube');
  ok(st.scrap >= s0 + 2, 'Vide-grenier à l’aube');
});
check('coups de l’abri : une fois par nuit, Leurre de paille retiré à l’aube', () => {
  const st = fresh();
  Z.place(st, 'scare', Z.C, rng(1));
  Z.place(st, 'siren', Z.C, rng(1));
  Z.startNight(st, rng(1));
  const i = 2 * Z.N + 2;
  ok(Z.canCoup(st, 'scare', i));
  ok(Z.coup(st, 'scare', i));
  ok(st.grid[i] && st.grid[i].leurre, 'épouvantail posé');
  ok(!Z.coup(st, 'scare', i + 1), 'une seule fois par nuit');
  ok(Z.coup(st, 'siren', 3 * Z.N + 3), 'Porte-voix');
  eq(st.noise.i, 3 * Z.N + 3);
  Z.endNight(st);
  ok(!st.grid[i], 'épouvantail retiré');
});
check('Leurre de paille à côté d’un Fermier à la fourche : Bal de paille', () => {
  const st = fresh();
  Z.place(st, 'pitch', 2 * Z.N + 3, rng(1));
  Z.place(st, 'scare', Z.C, rng(1));
  Z.startNight(st, rng(1));
  const ev = Z.coup(st, 'scare', 2 * Z.N + 2);
  ok(
    ev.some(e => e.k === 'evo'),
    'évolution',
  );
  eq(st.grid[2 * Z.N + 2].t, 'balpaille');
  ok(!st.grid[2 * Z.N + 2].leurre, 'reste après l’aube');
});
check('anciennes sauvegardes : les postes du plateau passent sur l’abri', () => {
  const st = fresh();
  st.grid[2 * Z.N + 2] = { t: 'pump', hp: 5 };
  st.grid[2 * Z.N + 3] = { t: 'pump', hp: 5 };
  const back = Z.abriMigrate(st);
  ok(!st.grid[2 * Z.N + 2] && !st.grid[2 * Z.N + 3]);
  eq(st.abri[0].t, 'pump');
  eq(back.join(), 'pump');
});
check('Opérateur radio : +1 à la limite, une seule fois', () => {
  const st = fresh();
  const c = Z.unitCap(st);
  Z.place(st, 'radioop', Z.C, rng(1));
  eq(Z.unitCap(st), c + 1);
  ok(!Z.canPlace(st, 'radioop', Z.C));
});
check('Pilules : survit une fois par nuit', () => {
  const st = fresh();
  Z.place(st, 'monk', 2 * Z.N + 4, rng(1));
  Z.place(st, 'pills', 2 * Z.N + 4, rng(1));
  Z.startNight(st, rng(2));
  st.pending = [];
  const u = st.grid[2 * Z.N + 4];
  st.z = [{ id: 1, k: 'fat', pos: 1 * Z.N + 4, hp: 999, max: 999, cd: 1, style: 0 }];
  u.hp = 1;
  for (let k = 0; k < 12 && u.pillN == null; k++) Z.step(st);
  ok(u.pillN === st.night, 'pilules non utilisées');
});
check('Fosse piégée : avale le premier zombie', () => {
  const st = fresh();
  Z.place(st, 'pit', 3 * Z.N + 4, rng(1), true);
  Z.startNight(st, rng(2));
  st.pending = [];
  st.z = [{ id: 1, k: 'fat', pos: 2 * Z.N + 4, hp: 80, max: 80, cd: 1, style: 0 }];
  Z.step(st);
  eq(st.z.length, 0);
});
check('Talkie-walkie : échange avec la réserve', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  Z.place(st, 'axe', 2 * Z.N + 5, rng(1));
  Z.recall(st, 2 * Z.N + 5);
  st.grid[2 * Z.N + 4].hp = 1;
  Z.startNight(st, rng(2));
  st.energy = 5;
  ok(Z.react(st, 'talkie', 2 * Z.N + 4));
  eq(st.grid[2 * Z.N + 4].t, 'axe');
  eq(st.bench[0].t, 'gun');
});

check('escouade : +1 seulement avec un Tank, un Soin et un DPS voisins', () => {
  const st = fresh();
  st.grid[T9(20)] = { t: 'gun', hp: 3 };
  st.grid[T9(21)] = { t: 'cop', hp: 9 };
  ok(!Z.squad(st, T9(20)));
  st.grid[T9(29)] = { t: 'med', hp: 2 };
  ok(Z.squad(st, T9(20)));
});
check('les postes de soutien n’ont pas de rôle', () => {
  ['lamp', 'hospital', 'workshop', 'tower'].forEach(t => eq(Z.roleOf(t), null));
});
check('un piège posé revient à la défausse (il ne reste plus en main)', () => {
  const st = fresh();
  Z.place(st, 'trap', 3 * Z.N + 4, rng(1));
  ok(!st.grid[3 * Z.N + 4].gen);
});

check('munition : seulement contre le Colosse sur la carte', () => {
  const st = fresh();
  Z.startNight(st, rng(1));
  st.pending = [];
  st.energy = 5;
  ok(!Z.canReact(st, 'shell', Z.C));
  st.z = [{ id: 9, k: 'boss', pos: 2 * Z.N + 4, hp: 100, max: 100, cd: 5, style: 0 }];
  ok(Z.canReact(st, 'shell', Z.C));
  Z.react(st, 'shell', Z.C);
  ok(st.z[0].hp < 100);
});
check('boutique : 5 objets hors du deck, jamais d’unité ni de munition, achats payés', () => {
  const st = fresh();
  st.scrap = 100;
  ok(Z.pay(st, 'store'));
  eq(st.scrap, 95);
  const deck = ['gun', 'bar', 'food', 'grenade'];
  const o = Z.storeOffer(st, deck, rng(3));
  eq(o.length, Z.STORE_N);
  o.forEach(t => {
    ok(['item', 'react'].includes(Z.U[t].cat), t + ' n’est pas un objet');
    ok(!deck.includes(t), t + ' déjà dans le deck');
    ok(t !== 'shell');
  });
  eq(new Set(o).size, o.length);
  const p = Z.storePrice(o[0]);
  ok(Z.buyStore(st, o[0]));
  eq(st.scrap, 95 - p);
  st.scrap = Z.AMMO_COST - 1;
  ok(!Z.buyStore(st, 'shell'));
});
check('munition anti-Colosse : usage unique, 2 au plus', () => {
  ok(Z.U.shell.once);
  eq(Z.AMMO_MAX, 2);
});

check('soin à distance : l’Infirmière soigne à 2 cases', () => {
  const st = fresh();
  st.grid[2 * Z.N + 2] = { t: 'med', hp: 2 };
  st.grid[2 * Z.N + 4] = { t: 'gun', hp: 1 };
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  for (let k = 0; k < 2; k++) Z.step(st);
  ok(st.grid[2 * Z.N + 4].hp > 1, 'pas soigné');
});
// v411 : rôles des soutiens (décision d’Amine : plus de soigneur au corps à corps, un rôle par carte)
const supportNight = () => {
  const st = fresh();
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  st.event = { id: 'none' };
  return st;
};
check('soin de zone : Sœur Alambic soigne toutes les unités à 2 cases, pas à 3', () => {
  const st = supportNight();
  put(st, at(M - 2, M - 2), 'pharma');
  const a = put(st, at(M - 2, M), 'gun', { hp: 1 }),
    b = put(st, at(M, M - 2), 'gun', { hp: 1 }),
    loin = put(st, at(M - 2, M + 1), 'gun', { hp: 1 });
  for (let k = 0; k < 2; k++) Z.step(st);
  ok(a.hp > 1 && b.hp > 1, 'les deux unités à 2 cases doivent être soignées');
  eq(loin.hp, 1, 'pas de soin à 3 cases');
});
check('soin d’urgence : l’Infirmière ignore les unités au-dessus de la moitié de leurs PV', () => {
  const st = supportNight();
  put(st, at(M - 2, M - 2), 'fieldnurse');
  const leger = put(st, at(M - 2, M), 'axe', { hp: 6 }),
    grave = put(st, at(M - 2, M + 1), 'axe', { hp: 2 });
  for (let k = 0; k < 2; k++) Z.step(st);
  eq(leger.hp, 6);
  ok(grave.hp >= 5, 'le blessé grave doit recevoir 3 PV : ' + grave.hp);
});
check('soin des tanks : la Rubanière bande le Tank en priorité, de 3 PV', () => {
  const st = supportNight();
  put(st, at(M - 2, M - 2), 'ruban');
  const tank = put(st, at(M - 2, M + 1), 'riot', { hp: 5 }),
    tireur = put(st, at(M - 2, M), 'gun', { hp: 1 });
  for (let k = 0; k < 2; k++) Z.step(st);
  eq(tank.hp, 8);
  eq(tireur.hp, 1);
});
check('soin polyvalent : la Mère Abbesse répare aussi les défenses', () => {
  const st = supportNight();
  put(st, at(M - 2, M - 2), 'chief_care');
  const mur = put(st, at(M - 2, M), 'bar', { hp: 1 });
  Z.step(st);
  ok(mur.hp > 1, 'la défense doit être réparée');
});
check('expérience : 5 PV soignés comptent comme 1 zombie tué', () => {
  const st = supportNight();
  const s = put(st, at(M - 2, M - 2), 'pharma');
  put(st, at(M - 2, M), 'riot', { hp: 1 });
  for (let k = 0; k < 20; k++) Z.step(st);
  ok(s.care >= 5, 'PV soignés non comptés : ' + s.care);
  eq(Z.xpOf(s), Math.floor(s.care / 5));
  s.care = Z.lvKills(1) * 5;
  eq(Z.lvPending(s), 1);
});
check('réparateurs : arbre Métier, Double poste et blindage du Mécano', () => {
  const st = supportNight();
  const m = put(st, at(M - 2, M), 'mech');
  ok(Z.talTabs(m).includes('m'), 'le Mécano doit avoir un onglet Métier');
  const a = put(st, at(M - 3, M), 'bar'),
    b = put(st, at(M - 1, M), 'bar', { hp: 1 });
  m.tal = { cle: 1, double: 1 };
  const pa = a.hp;
  Z.step(st);
  ok(b.hp > 1, 'Double poste : la défense abîmée doit être réparée');
  ok(a.mhB > 0 && a.hp > pa, 'blindage : la défense pleine doit gagner des PV max');
});
check('Bricoleur du dimanche : la maison récupère 2 PV à l’aube', () => {
  const st = supportNight();
  put(st, at(M - 2, M), 'carp');
  st.shelter = 5;
  Z.endNight(st);
  ok(st.shelter >= 7, 'maison non réparée : ' + st.shelter);
});
check('Roi de la casse : relève une fois par nuit une défense voisine détruite', () => {
  const st = supportNight();
  put(st, at(M - 2, M - 1), 'chief_tech');
  const mur = put(st, at(M - 3, M), 'bar', { hp: 1 });
  zAt(st, at(M - 4, M), 500, 0).k = 'boss'; // le Colosse frappe fort : le mur tombe malgré les réparations
  aim(st, at(M - 3, M));
  for (let k = 0; k < 8 && !(st.grid[at(M - 2, M - 1)].rebuildN === st.night); k++) Z.step(st);
  eq(st.grid[at(M - 2, M - 1)].rebuildN, st.night, 'aucune reconstruction');
  ok(st.grid[at(M - 3, M)] === mur, 'la défense doit rester en place');
});
check('les soigneurs ne soignent pas les murs', () => {
  const st = fresh();
  st.grid[2 * Z.N + 2] = { t: 'pharma', hp: 3 };
  st.grid[2 * Z.N + 3] = { t: 'bar', hp: 1 };
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  for (let k = 0; k < 3; k++) Z.step(st);
  eq(st.grid[2 * Z.N + 3].hp, 1);
});

check('les réparateurs réparent l’épouvantail (Leurre de paille)', () => {
  const st = fresh();
  st.grid[2 * Z.N + 2] = { t: 'mech', hp: 3 };
  st.grid[2 * Z.N + 3] = { t: 'scare', hp: 1, gen: 1, leurre: 1 };
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  Z.step(st);
  ok(st.grid[2 * Z.N + 3].hp > 1);
});

check('Colosse : 10 dégâts par coup, ne tue plus une défense d’un coup', () => {
  const st = fresh();
  st.night = 10;
  eq(Z.bossHit(st), 10);
  st.night = 20;
  eq(Z.bossHit(st), 12);
  st.night = 10;
  st.grid[3 * Z.N + 4] = { t: 'car', hp: 14 };
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [{ id: 1, k: 'boss', pos: 2 * Z.N + 4, hp: 999, max: 999, cd: 1, style: 0 }];
  Z.step(st);
  eq(st.grid[3 * Z.N + 4].hp, 4);
});

check('Maître-chien : les chiens voisins font +1 dégât', () => {
  const st = fresh();
  st.grid[2 * Z.N + 4] = { t: 'dog', hp: 5 };
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'fat', pos: 1 * Z.N + 4, hp: 99, max: 99, cd: 99, style: 0 };
  st.z = [z];
  Z.step(st);
  const a = 99 - z.hp;
  st.grid[2 * Z.N + 3] = { t: 'handler', hp: 12 };
  z.hp = 99;
  Z.step(st);
  ok(99 - z.hp > a, 'pas de bonus');
});
check('Assassin : exécute un zombie ordinaire toutes les 4 attaques, jamais le Colosse', () => {
  const st = fresh();
  st.grid[3 * Z.N + 4] = { t: 'assassin', hp: 5 };
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'fat', pos: 2 * Z.N + 4, hp: 999, max: 999, cd: 99, style: 0 };
  st.z = [z];
  for (let k = 0; k < 4; k++) Z.step(st);
  ok(z.hp <= 0, 'pas exécuté');
  const b = { id: 2, k: 'boss', pos: 2 * Z.N + 4, hp: 999, max: 999, cd: 99, style: 0 };
  st.z = [b];
  for (let k = 0; k < 4; k++) Z.step(st);
  ok(b.hp > 900, 'Colosse exécuté');
});
check('Électricien : plus de coupure de courant', () => {
  const st = fresh();
  st.event = Z.EVENTS.find(e => e.id === 'coupure');
  st.grid[2 * Z.N + 4] = { t: 'genmech', hp: 4 };
  st.grid[3 * Z.N + 4] = { t: 'tesla', hp: 4 };
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'fat', pos: 4 * Z.N + 3, hp: 99, max: 99, cd: 99, style: 0 };
  st.z = [z];
  Z.step(st);
  Z.step(st);
  ok(z.hp < 99, 'la Tesla ne tire pas');
});
check('Journal : chaque nuit note ses zombies tués, PV du panneau Horde = PV réels', () => {
  const st = fresh(),
    R = rng(3);
  st.grid[3 * Z.N + 4] = { t: 'gun', hp: 3 };
  Z.startNight(st, R);
  for (let k = 0; k < 3000 && !Z.step(st).done; k++);
  const z = st.z[0];
  Z.endNight(st);
  const h = st.hist[st.night - 1];
  ok(h && h.k >= 0 && h.k === st.kills, 'hist ' + JSON.stringify(h));
  ok(!z || z.max === Z.zMaxHp(st, z.k), 'PV');
  ok(Array.isArray(Z.newcomers(st)));
});
check('Infirmière de campagne : soigne la réserve à l’aube', () => {
  const st = fresh();
  st.grid[2 * Z.N + 4] = { t: 'fieldnurse', hp: 3 };
  st.bench = [{ t: 'gun', hp: 1 }];
  Z.endNight(st);
  eq(st.bench[0].hp, 3);
});

check('Tableau des combats : dégâts, zombies tués, encaissés, soins et morts comptés', () => {
  const st = fresh();
  st.grid[T9(31)] = { t: 'gun', hp: 3, name: 'Léa' };
  st.grid[T9(30)] = { t: 'pharma', hp: 4 };
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'walk', pos: T9(22), hp: 3, max: 3, cd: 99, style: 0 };
  st.z = [z];
  for (let k = 0; k < 4; k++) Z.step(st);
  const rows = Object.values(st.mtN),
    lea = rows.find(r => r.name === 'Léa');
  ok(lea && lea.dmg === 3 && lea.kills === 1, 'dégâts ou tué non comptés ' + JSON.stringify(lea));
  ok(st.mtR[lea.id].dmg === 3, 'total de la partie');
  const g = st.grid[T9(31)];
  g.hp = 1;
  const z2 = { id: 2, k: 'fat', pos: T9(22), hp: 99, max: 99, cd: 1, style: 0 };
  st.z = [z2];
  for (let k = 0; k < 6; k++) Z.step(st);
  ok(
    Object.values(st.mtN).some(r => r.tak > 0),
    'dégâts encaissés non comptés',
  );
  ok(
    (st.mtD || []).some(d => d.name === 'Léa' && d.by === 'fat') || Object.values(st.mtN).some(r => r.hg > 0),
    'ni mort ni soin compté',
  );
  Z.startNight(st, rng(2));
  ok(!Object.keys(st.mtN).length && Object.keys(st.mtR).length, 'remise à zéro de la nuit');
});
check('Tableau des combats : soin compté pour le soigneur et le soigné', () => {
  const st = fresh();
  st.grid[3 * Z.N + 4] = { t: 'gun', hp: 1, name: 'Paul' };
  st.grid[3 * Z.N + 3] = { t: 'pharma', hp: 4, name: 'Ana' };
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  for (let k = 0; k < 4; k++) Z.step(st);
  const r = Object.values(st.mtN);
  ok(r.find(x => x.name === 'Ana').hg > 0 && r.find(x => x.name === 'Paul').hr > 0, JSON.stringify(r));
});

check('Boss : Colosse nuit 10, la Mère nuit 20 (+1 Colosse), le Patient Zéro nuit 30 (+2 Colosses)', () => {
  for (const [n, lead, nb] of [
    [10, 'boss', 1],
    [20, 'mere', 2],
    [30, 'zero', 3],
  ]) {
    const st = fresh();
    st.night = n;
    Z.startNight(st, rng(1));
    const b = st.pending.filter(p => Z.ZT[p.k].boss);
    eq(b.length, nb);
    eq(b[0].k, lead);
    ok(!st.waves, 'la nuit de boss ne doit plus avoir de pause, nuit ' + n);
  }
});
check('Nuit de boss : sans pause, le boss sort par la route du Tank le plus solide', () => {
  const st = fresh();
  st.night = 10;
  st.shelter = st.maxS = 1e6;
  const M = (Z.N - 1) / 2,
    est = M * Z.N + Z.N - 1;
  st.grid[M * Z.N + M + 3] = { t: 'riot', hp: 30, max: 30 };
  st.grid[(M - 3) * Z.N + M] = { t: 'riot', hp: 5, max: 30 };
  eq(Z.bossRoad(st), est);
  Z.startNight(st, rng(1));
  const b = st.pending.filter(p => Z.ZT[p.k].boss);
  ok(b.length && b.every(p => p.pos === est), 'le boss ne sort pas à l’est');
  let t = 0,
    pause = 0;
  while (!st.z.some(z => Z.ZT[z.k].boss) && t < 600) {
    if (Z.step(st).pause) pause++;
    t++;
  }
  ok(
    st.z.some(z => Z.ZT[z.k].boss),
    "le boss n'arrive jamais",
  );
  eq(pause, 0);
  // v435 : un boss par Tank (nuit 20 : la Mère vers le Tank le plus solide, le Colosse vers le second)
  const s3 = fresh();
  s3.night = 20;
  s3.grid[M * Z.N + M + 3] = { t: 'riot', hp: 30, max: 30 };
  s3.grid[(M - 3) * Z.N + M] = { t: 'riot', hp: 5, max: 30 };
  Z.startNight(s3, rng(2));
  const b3 = s3.pending.filter(p => Z.ZT[p.k].boss);
  eq(
    b3.map(p => [p.k, p.pos]),
    [
      ['mere', est],
      ['boss', M],
    ],
  );
  // nuit 30 avec un seul Tank : le chef vers lui, les renforts par d'autres routes, les mêmes le jour et la nuit
  const s4 = fresh();
  s4.night = 30;
  s4.grid[M * Z.N + M + 3] = { t: 'riot', hp: 30, max: 30 };
  const jour = Z.bossRoads(s4, 3, rng(5));
  eq(jour[0], est);
  ok(
    jour.slice(1).every(p => p !== est),
    'un renfort sans Tank prend la route du Tank',
  );
  Z.startNight(s4, rng(6));
  eq(
    s4.pending.filter(p => Z.ZT[p.k].boss).map(p => p.pos),
    jour,
  );
  // sans Tank : une route tirée au sort, la même le jour et la nuit
  const s2 = fresh();
  s2.night = 10;
  const r = Z.bossRoad(s2, rng(3));
  eq(Z.bossRoad(s2), r);
  Z.startNight(s2, rng(4));
  ok(
    s2.pending.filter(p => Z.ZT[p.k].boss).every(p => p.pos === r),
    'route du boss changée à la tombée de la nuit',
  );
});
check('Cracheur : après 3 crachats sur un mur, il avance au contact', () => {
  const st = fresh();
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 960, k: 'spit', pos: 1 * Z.N + 4, hp: 1e6, max: 1e6, cd: 1, style: 0 };
  st.z = [z];
  Z.around(Z.C).forEach(j => (st.grid[j] = { t: 'bar', hp: 1e6 }));
  let t = 0;
  while (z.pos === 1 * Z.N + 4 && t < 200) {
    Z.step(st);
    t++;
  }
  ok(z.pos === 2 * Z.N + 4, 'le cracheur ne bouge pas (case ' + z.pos + ')');
});
check('La Mère pond des rampants (6 au plus) et en libère 2 en mourant', () => {
  const st = fresh();
  st.night = 20;
  Z.startNight(st, rng(1));
  st.pending = [];
  const m = { id: 900, k: 'mere', pos: 2 * Z.N + 4, hp: 999, max: 999, cd: 999, style: 0 };
  st.z = [m];
  for (let k = 0; k < 40; k++) Z.step(st);
  ok((m.kids || 0) === 6, 'pontes ' + m.kids);
  st.z = [{ id: 901, k: 'mere', pos: 2 * Z.N + 4, hp: 1, max: 50, cd: 999, style: 0 }];
  st.grid[3 * Z.N + 4] = { t: 'gun', hp: 3 };
  const before = st.spawned || 0;
  for (let k = 0; k < 3; k++) Z.step(st);
  ok((st.spawned || 0) - before >= 2, 'pas de rampants à la mort');
});
check('Patient Zéro : les zombies proches avancent plus vite', () => {
  const run = withZero => {
    const st = fresh();
    st.night = 30;
    Z.startNight(st, rng(1));
    st.pending = [];
    const w = { id: 1, k: 'walk', pos: 1 * Z.N + 4, hp: 999, max: 999, cd: 2, style: 0 };
    st.z = [w];
    if (withZero) st.z.push({ id: 2, k: 'zero', pos: 1 * Z.N + 3, hp: 999, max: 999, cd: 999, style: 0 });
    let t = 0;
    while (w.pos !== 3 * Z.N + 4 && t < 20) {
      Z.step(st);
      t++;
    }
    return t;
  };
  ok(run(1) < run(0), 'pas plus rapide');
});

/* ---------- v421 : défis de déblocage, légendaires qui multiplient, mode infini sans plafond ---------- */
check('défis : 32 cartes, toutes épiques ou légendaires, avec un genre connu', () => {
  const genres = 'nuits tuesCat tuesGroupe soins groupe coup nuit fusion boss reliques ferraille heros'.split(' ');
  eq(Object.keys(Z.DEFIS).length, 32);
  for (const [t, d] of Object.entries(Z.DEFIS)) {
    ok(Z.U[t] && ['epic', 'leg'].includes(Z.RAR[t]), t + ' n’est ni épique ni légendaire');
    ok(genres.includes(d[0]) && d[2] > 0 && d[3], t + ' : défi mal formé');
  }
});
check('défis : une carte à défi n’est jamais offerte en fin de partie', () => {
  for (let k = 0; k < 40; k++) ok(!Z.giftOffer(Z.STARTER_CARDS, rng(k + 1)).some(Z.aDefi), 'carte à défi offerte');
});
check('défis : nuits tenues, meilleur survivant, coup et boss', () => {
  const st = fresh();
  st.night = 9;
  st.shelter = 10;
  st.mtR = { u1: { t: 'cop', kills: 25, dmg: 0, hg: 0 } };
  const r = Z.defisReussis(st, Z.STARTER_CARDS, { coup: 5, boss: 1 });
  ['door', 'swat', 'dyn', 'rocket'].forEach(t => ok(r.includes(t), t + ' non débloquée'));
  ok(!r.includes('coffee') && !r.includes('chief_police'), 'défi débloqué trop tôt');
  ok(!Z.defisReussis(st, Z.STARTER_CARDS.concat('door'), {}).includes('door'), 'carte déjà possédée');
});
// dégâts d'un pistolet sur un zombie à 2 cases, avec un plateau préparé par `prep`
function degatsPistolet(prep) {
  const st = tankNight();
  put(st, at(M - 2, M), 'gun');
  const z = zAt(st, at(M - 4, M), 500);
  if (prep) prep(st, z);
  Z.step(st);
  return 500 - z.hp;
}
check('légendaire Reine du rodéo : un zombie marqué 3 fois prend double dégâts', () => {
  const sans = degatsPistolet((st, z) => (z.brand = 3)),
    avec = degatsPistolet((st, z) => {
      z.brand = 3;
      put(st, at(M + 3, M + 3), 'chief_farm');
    });
  ok(sans > 0 && avec >= 2 * sans, `sans ${sans}, avec ${avec}`);
});
check('légendaire Présidente : une unité collée à elle fait double dégâts', () => {
  const sans = degatsPistolet(),
    avec = degatsPistolet(st => put(st, at(M - 2, M + 1), 'chief_comm'));
  ok(sans > 0 && avec >= 2 * sans, `sans ${sans}, avec ${avec}`);
});
check('légendaire Dompteuse : un zombie qu’elle vient d’étourdir prend double dégâts', () => {
  const sans = degatsPistolet(),
    avec = degatsPistolet((st, z) => {
      put(st, at(M + 3, M + 3), 'chief_police');
      z.dazeT = 99;
    });
  ok(sans > 0 && avec >= 2 * sans, `sans ${sans}, avec ${avec}`);
});
check('mode infini : plus de plafond aux marques du Fer rouge sur un boss après la nuit 30', () => {
  const marques = nuit => {
    const st = tankNight();
    st.night = nuit;
    put(st, at(M - 2, M), 'chief_farm');
    const z = zAt(st, at(M - 3, M), 5000);
    z.k = 'boss';
    z.brand = 5;
    Z.step(st);
    return z.brand;
  };
  eq(marques(20), 5);
  ok(marques(31) > 5, 'marques plafonnées en mode infini');
});
/* ---------- éditions spéciales (v181) ---------- */
check('éditions : cartes spéciales cachées des listes, seulement sur les unités', () => {
  ok(Z.U['butch~dor'] && Z.U['butch~sang'] && Z.U['med~arm'] && Z.U['med~fan'], 'variante manquante');
  ok(!Z.U['med~dor'] && !Z.U['med~holo'] && !Z.U['bar~arm'] && !Z.U['trap~fan'], 'édition sur une carte non permise');
  ok(!Object.keys(Z.U).some(t => t.includes('~')), 'variante visible');
  ok(!Z.KEYS.some(t => t.includes('~')), 'variante tirable');
  eq(Z.cost('butch~dor'), Z.cost('butch'));
  eq(Z.RAR['butch~dor'], Z.RAR['butch']);
  eq(Z.roleOf('monk~arm'), Z.roleOf('monk'));
});
check('éditions : Dorée +1 dégât, Blindée +50 % PV, la carte revient avec son édition', () => {
  const st = fresh();
  Z.place(st, 'gun~dor', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4];
  eq(u.t, 'gun');
  eq(u.ed, 'dor');
  eq(Z.stat(null, 'gun~dor').dmg, Z.U.gun.dmg + 1);
  eq(Z.ck(u), 'gun~dor');
  Z.place(st, 'axe~arm', 2 * Z.N + 6, rng(1));
  const a = st.grid[2 * Z.N + 6];
  a.trait = null;
  eq(Z.maxHp(st, a), Math.ceil(Z.U.axe.hp * 1.5));
});
check('éditions : 1 Fantôme hors limite, pas 2 (v354)', () => {
  const st = fresh();
  for (let k = 0; k < Z.unitCap(st); k++)
    Z.place(st, ['gun', 'axe', 'med', 'snp', 'pharma', 'monk', 'hunter'][k], 2 * Z.N + 1 + k, rng(1));
  ok(!Z.canPlace(st, 'dog', 6 * Z.N + 4), 'limite non atteinte');
  ok(Z.canPlace(st, 'dog~fan', 6 * Z.N + 4), 'Fantôme refusé');
  Z.place(st, 'dog~fan', 6 * Z.N + 4, rng(1));
  ok(!Z.canPlace(st, 'cop~fan', 6 * Z.N + 2), '2ᵉ Fantôme accepté');
});
check('éditions : fusion garde l’édition et rend la carte spéciale', () => {
  const st = fresh();
  Z.place(st, 'gun~holo', 2 * Z.N + 2, rng(1));
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  Z.place(st, 'gun', 6 * Z.N + 4, rng(1));
  const u = st.grid.find(v => v && v.gold);
  ok(u && u.ed === 'holo', 'édition perdue');
  eq(Z.ck(u), 'gun~holo');
});
check('éditions : Holo +1 ferraille, Ensanglantée +1 PV, victimes comptées par type', () => {
  const st = fresh();
  Z.place(st, 'butch~sang', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4];
  u.hp = 1;
  Z.edKill(st, u);
  eq(st.edK.butch, 1);
  ok(u.hp >= 2, 'pas de soin');
  const h = { t: 'gun', ed: 'holo', hp: 3 };
  const s0 = st.scrap;
  Z.edKill(st, h);
  eq(st.scrap, s0 + 1);
});
check('éditions : convalescence comptée, nuits d’affilée (Blindée à 20)', () => {
  const st = fresh();
  Z.place(st, 'gun', 2 * Z.N + 4, rng(1));
  const u = st.grid[2 * Z.N + 4];
  u.nts = 19;
  Z.endNight(st);
  ok((st.edArm || []).includes('gun'), 'Blindée non gagnée');
  const v = st.grid[2 * Z.N + 4];
  Z.startNight(st, rng(1));
  st.pending = [];
  st.z = [];
  st.putrid = 0;
  v.hp = -1;
  st.muts = ['putride'];
  st.z = [{ id: 1, k: 'walk', pos: 3 * Z.N + 4, hp: 0, max: 5, cd: 9, style: 0 }];
  Z.step(st);
  eq((st.edKO || {}).gun, 1);
  eq(v.nts, 0);
});
check('éditions : deck (limite partagée, 1 spéciale par carte, 5 au plus)', () => {
  const base = Z.STARTER_DECK.filter(t => t !== 'gun').concat(['snp', 'food', 'rep']);
  const own = null;
  ok(/exemplaire/.test(Z.deckError(base.concat(['gun', 'gun', 'gun', 'gun~dor']), own)), '4 tireurs acceptés');
  ok(/une seule/.test(Z.deckError(base.concat(['gun~dor', 'gun~arm']), own)), '2 spéciales du même type');
  ok(
    /au maximum/.test(
      Z.deckError(base.concat(['gun~dor', 'axe~dor', 'dog~dor', 'cop~arm', 'hunter~dor', 'monk~arm']), own),
    ),
    '6 spéciales acceptées',
  );
  eq(Z.deckError(base.concat(['gun~dor', 'gun']), own), '');
});

check('v284 : Mutation génétique, immortelle, double dégâts, détruite à la fin de la nuit', () => {
  const st = fresh();
  const i = 3 * Z.N + 4;
  st.grid[i] = { t: 'axe', hp: 7 };
  Z.place(st, 'mutagen', i, rng(1));
  ok(Z.hasEq(st.grid[i], 'mutagen'), 'pas équipée');
  Z.startNight(st, rng(1));
  st.pending = [];
  const z = { id: 1, k: 'fat', pos: 2 * Z.N + 4, hp: 999, max: 999, cd: 99, style: 0 };
  st.z = [z];
  Z.step(st);
  eq(999 - z.hp, 2 * Z.U.axe.dmg, 'dégâts');
  st.grid[i].hp = -5;
  Z.endNight(st);
  eq(st.grid[i], null, 'pas détruite');
});
check('v284 : Obus anti-Colosse V2, seulement avec un boss, double les dégâts des boss', () => {
  const st = fresh();
  Z.startNight(st, rng(1));
  st.pending = [];
  st.energy = 9;
  st.z = [];
  ok(!Z.canReact(st, 'shell2', Z.C), 'jouable sans boss');
  const b = { id: 2, k: 'boss', pos: 2 * Z.N + 4, hp: 500, max: 500, cd: 99, style: 0 };
  st.z = [b];
  ok(Z.canReact(st, 'shell2', Z.C), 'refusé avec un boss');
  Z.react(st, 'shell2', Z.C);
  ok(st.bossX2, 'pas actif');
});
check('v284 : Fumée rouge, les zombies voisins se frappent entre eux', () => {
  const st = fresh();
  const n = 2 * Z.N + 4;
  st.grid[n] = { t: 'redsmoke', hp: 1 };
  Z.startNight(st, rng(1));
  st.pending = [];
  const a = { id: 1, k: 'walk', pos: n - Z.N, hp: 50, max: 50, cd: 1, style: 0 },
    b = { id: 2, k: 'walk', pos: n - Z.N + 1, hp: 50, max: 50, cd: 99, style: 0 };
  st.z = [a, b];
  for (let k = 0; k < 3; k++) Z.step(st);
  ok(a.hp < 50 || b.hp < 50, 'personne ne se bat');
});
/* ---------- 4. nuits aléatoires ---------- */
const PLACE = PLAY.filter(t => !Z.U[t].react && !Z.U[t].instant && !Z.U[t].onUnit);
const NIGHTS = +process.env.NIGHTS || 300;
let maxZ = 0,
  slow = 0,
  worst = 0;
for (let g = 0; g < NIGHTS; g++) {
  const r = rng(1000 + g);
  check(`nuit aléatoire n°${g}`, () => {
    const st = Z.newState('surv', 'bois', r);
    st.night = 1 + Math.floor(r() * 60);
    for (let k = 0; k < Math.floor(st.night / 5); k++) Z.mutate(st, r);
    const n = 4 + Math.floor(r() * 20);
    for (let k = 0; k < n; k++) {
      const t = PLACE[Math.floor(r() * PLACE.length)],
        cs = freeCells(st).filter(j => Z.canPlace(st, t, j));
      if (cs.length) Z.place(st, t, cs[Math.floor(r() * cs.length)], r, true);
    }
    if (r() < 0.5) {
      const e = Z.EVENTS[Math.floor(r() * Z.EVENTS.length)];
      st.event = e;
    }
    if (r() < 0.4) Z.applyMenace(st, Math.floor(r() * 11), r);
    // une nuit sur deux, abri indestructible : la nuit va jusqu'au bout, même avec une grosse horde
    if (g % 2) st.shelter = st.maxS = 1e6;
    const t0 = Date.now();
    Z.startNight(st, r);
    let res,
      ticks = 0;
    do {
      res = Z.step(st);
      ticks++;
      if (res.pause) Z.nextWave(st);
      for (const z of st.z) {
        if (z.hp <= 0) continue;
        ok(fin(z.hp) && fin(z.pos), 'zombie invalide');
        ok(!Z.isForest(z.pos), `zombie ${z.k} dans la forêt (case ${z.pos})`);
      }
      ok(ticks < 3000, 'la nuit ne se termine pas');
    } while (!res.done);
    maxZ = Math.max(maxZ, st.spawned || 0);
    const ms = Date.now() - t0;
    worst = Math.max(worst, ms);
    if (ms > 2000) slow++;
    ok(fin(st.shelter), 'PV abri ' + st.shelter);
    st.grid.forEach(u => {
      if (u && Z.U[u.t].block) ok(fin(u.hp), u.t + ' PV ' + u.hp);
    });
    Z.endNight(st);
  });
}
/* ---------- 4 bis. campagnes de plusieurs nuits (v392) : abri, coups de nuit, pièges durables ----------
   Les nuits aléatoires ci-dessus ne posent jamais de carte Poste (elles ne vont que sur l'abri) et ne jouent aucun coup.
   Ici, chaque campagne enchaîne 25 nuits avec améliorations de l'abri, coups lancés au hasard pendant la nuit,
   réarmement et désamorçage des pièges, démontage d'améliorations, et passe par l'aube à chaque fois. */
const POSTS = PLACE.filter(t => Z.U[t].cat === 'post'),
  CAMPAIGNS = +process.env.CAMPAIGNS || 12;
for (let g = 0; g < CAMPAIGNS; g++) {
  check(`campagne aléatoire n°${g} (25 nuits, abri et pièges)`, () => {
    const r = rng(5000 + g),
      st = Z.newState('surv', 'bois', r);
    st.grid.fill(null);
    const installPost = t => Z.canPlace(st, t, Z.C) && Z.place(st, t, Z.C, r, true, { slot: Math.floor(r() * 4) });
    for (let night = 1; night <= 25; night++) {
      st.night = night;
      st.energy = 99;
      for (let k = 0; k < 6; k++) {
        const t = PLACE[Math.floor(r() * PLACE.length)];
        if (Z.U[t].cat === 'post') {
          installPost(t);
          continue;
        }
        const cs = freeCells(st).filter(j => Z.canPlace(st, t, j));
        if (cs.length) Z.place(st, t, cs[Math.floor(r() * cs.length)], r, true);
      }
      for (let k = 0; k < 3; k++) installPost(POSTS[Math.floor(r() * POSTS.length)]);
      st.grid.forEach((u, i) => {
        if (u && Z.isDurableTrap(u) && u.off && r() < 0.5) Z.rearm(st, i);
        if (u && r() < 0.03 && Z.canDisarm(st, i)) Z.disarm(st, i);
      });
      if (r() < 0.2) Z.abriRemove(st, Math.floor(r() * 4));
      st.shelter = st.maxS = 1e6;
      Z.startNight(st, r);
      let res,
        ticks = 0;
      do {
        for (const c of Z.COUPS)
          if (Z.coupReady(st, c) && r() < 0.05) {
            const cs = [...Array(Z.N * Z.N).keys()].filter(i => Z.canCoup(st, c, i));
            if (cs.length) Z.coup(st, c, cs[Math.floor(r() * cs.length)]);
          }
        res = Z.step(st);
        if (res.pause) Z.nextWave(st);
        for (const z of st.z) {
          if (z.hp <= 0) continue;
          ok(fin(z.hp) && fin(z.pos), `nuit ${night} : zombie ${z.k} sans position`);
          ok(!Z.isForest(z.pos), `nuit ${night} : zombie ${z.k} dans la forêt (case ${z.pos})`);
        }
        ok(++ticks < 3000, `nuit ${night} : la nuit ne se termine pas`);
      } while (!res.done);
      st.grid.forEach(u => {
        if (!u) return;
        ok(Z.U[u.t], 'type inconnu ' + u.t);
        if (Z.U[u.t].block) ok(fin(u.hp), u.t + ' PV ' + u.hp);
        if (u.pow != null) {
          ok(Number.isInteger(u.pow) && u.pow > 0, `piège ${u.t} : puissance ${u.pow}`);
          ok(u.pow <= Z.trapBase(st, u), `piège ${u.t} plus fort que neuf`);
        }
      });
      const types = (st.abri || []).filter(Boolean).map(s => s.t);
      ok(new Set(types).size === types.length, 'poste en double sur l’abri');
      ok(
        (st.abri || []).every((s, k) => !s || k < Z.abriSlots(st)),
        'emplacement verrouillé occupé',
      );
      Z.endNight(st);
      ok(fin(st.shelter), 'PV abri ' + st.shelter);
      ok(!st.grid.some(u => u && u.leurre), 'épouvantail resté après l’aube');
      ok(!st.spot, 'projo resté allumé après l’aube');
      ok(!(st.abri || []).some(s => s && s.off), 'amélioration encore coupée à l’aube');
    }
  });
}
check('Monsieur Paille ne se pose pas sur un zombie', () => {
  const st = fresh();
  st.night = 3;
  Z.place(st, 'scare', Z.C, rng(1), true);
  Z.startNight(st, rng(4));
  const i = freeCells(st)[0];
  st.z.push({ id: 999, k: 'walk', pos: i, hp: 10, max: 10, cd: 2 });
  ok(!Z.canCoup(st, 'scare', i), 'case avec zombie acceptée');
  ok(
    Z.canCoup(
      st,
      'scare',
      freeCells(st).find(j => j !== i && !Z.isEdge(j)),
    ),
    'case libre refusée',
  );
});
check('couloirs de mort : case du chemin couverte par 2 tireurs', () => {
  const st = fresh();
  ok(!Object.keys(Z.killZones(st)).length, 'aucune zone sans unité');
  st.grid[T9(21)] = { t: 'gun', hp: 3 };
  st.grid[T9(23)] = { t: 'gun', hp: 3 };
  const k = Z.killZones(st);
  ok(k[T9(22)] >= 2, 'case 22 couverte');
  ok(!k[T9(21)] && !k[T9(23)], 'pas sur les unités');
  ok(!Object.keys(k).some(j => Z.isEdge(+j)), 'pas dans la forêt');
});
check('trous de défense : sans unité, tout le chemin est à découvert ; un tireur couvre ses voisins', () => {
  const st = fresh();
  const h = Z.killZones(st, 0);
  ok(Object.keys(h).length > 0, 'chemin trouvé');
  ok(
    Object.values(h).every(n => n === 0),
    'rien de couvert',
  );
  st.grid[T9(21)] = { t: 'gun', hp: 3 };
  const k = Z.killZones(st, 0);
  ok(k[T9(22)] === 1, 'case 22 couverte une fois');
  ok(!Object.keys(k).some(j => Z.isEdge(+j)), 'pas dans la forêt');
});
check('aucune nuit de plus de 2 s', () => ok(slow === 0, slow + ' nuit(s) lente(s), pire ' + worst + ' ms'));

/* ---------- défi du jour (v151) : une nuit, horde tirée au sort, 8 cartes « 1 parmi 3 » ---------- */
for (let d = 0; d < 40; d++) {
  const p = Z.dailyPlan(rng(900 + d)),
    p2 = Z.dailyPlan(rng(900 + d));
  check(`défi ${d} : même graine, même défi`, () => eq(JSON.stringify(p), JSON.stringify(p2)));
  check(`défi ${d} : ${Z.DAILY.picks} tirages de 3 cartes connues, horde non vide`, () => {
    eq(p.offers.length, Z.DAILY.picks);
    p.offers.forEach(o => {
      eq(o.length, 3);
      o.forEach(t => ok(Z.U[t], t + ' inconnue'));
      ok(new Set(o).size === 3, 'doublon ' + o);
    });
    ok(Object.values(p.w).reduce((a, b) => a + b, 0) > 0);
    ok(p.ch === 'surv' && p.pl === 'bois' && Z.EVENTS.some(e => e.id === p.event) && (!p.mut || Z.MUTS[p.mut]));
  });
  check(`défi ${d} : la nuit se joue sans planter, énergie illimitée, place pour les 8 cartes`, () => {
    const r = rng(50 + d),
      deck = p.offers.map(o => o[d % 3]),
      st = Z.dailyState(p, deck, r);
    ok(st.oneNight && st.energy >= 99, 'énergie');
    ok(Z.unitCap(st) >= deck.length, 'limite ' + Z.unitCap(st));
    const w = Z.waveList(st);
    Z.ZK.filter(k => Z.ZT[k].boss).forEach(k => eq(w[k], p.w[k] || 0));
    Z.runNight(st, r);
    ok(fin(st.kills) && fin(st.shelter), 'valeurs');
    const sc = Z.dailyScore(st, st.shelter > 0);
    ok(fin(sc) && sc >= 0, 'score ' + sc);
  });
}
/* ---------- 5. traduction anglaise ---------- */
// chaque texte passé à _t dans le code doit avoir sa traduction dans src/lang-en.js, avec les mêmes trous {0}, {1}…
{
  const vm = require('vm');
  const keysOf = src => {
    const out = [];
    let i = 0;
    const cook = raw => Function('return `' + raw + '`')();
    // lit un gabarit `…` à partir de src[j]==='`' ; renvoie [clé, fin]
    const tpl = j => {
      let k = '',
        raw = '',
        n = 0;
      j++;
      for (; j < src.length; j++) {
        const c = src[j];
        if (c === '\\') {
          raw += c + src[j + 1];
          j++;
          continue;
        }
        if (c === '`') {
          k += cook(raw);
          return [k, j + 1];
        }
        if (c === '$' && src[j + 1] === '{') {
          k += cook(raw) + '{' + n++ + '}';
          raw = '';
          j = expr(j + 2) - 1;
          continue;
        }
        raw += c;
      }
      return [k, j];
    };
    const expr = j => {
      let d = 0;
      for (; j < src.length; j++) {
        const c = src[j];
        if (c === "'" || c === '"') {
          const q = c;
          j++;
          while (j < src.length && src[j] !== q) {
            if (src[j] === '\\') j++;
            j++;
          }
          continue;
        }
        if (c === '`') {
          j = tpl(j)[1] - 1;
          continue;
        }
        if (c === '/' && /[(,=:[!&|?{};]/.test(src.slice(0, j).trimEnd().slice(-1))) {
          j++;
          let cl = 0;
          while (j < src.length && (src[j] !== '/' || cl)) {
            if (src[j] === '\\') j++;
            else if (src[j] === '[') cl = 1;
            else if (src[j] === ']') cl = 0;
            j++;
          }
          continue;
        }
        if (c === '{') d++;
        else if (c === '}') {
          if (!d) return j + 1;
          d--;
        }
      }
      return j;
    };
    while ((i = src.indexOf('_t', i)) >= 0) {
      const pre = src[i - 1] || ' ';
      if (/[\w$]/.test(pre)) {
        i += 2;
        continue;
      }
      const c = src[i + 2];
      if (c === '`') {
        const [k] = tpl(i + 2);
        out.push(k);
      } else if (c === '(') {
        let s0 = i + 3;
        while (/\s/.test(src[s0])) s0++; // _t( 'texte' ), éventuellement sur plusieurs lignes
        if (src[s0] === "'" || src[s0] === '"') {
          const q = src[s0];
          let j = s0 + 1;
          while (src[j] !== q) {
            if (src[j] === '\\') j++;
            j++;
          }
          const after = src.slice(j + 1).match(/^\s*,?\s*\)/);
          if (after) out.push(Function('return ' + src.slice(s0, j + 1))());
        }
      }
      i += 2;
    }
    return out;
  };
  const ctx = { I18N: {}, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/lang-en.js'), 'utf8'), ctx);
  const EN = ctx.I18N.en || {};
  const ph = s => new Set(s.match(/\{\d+\}/g) || []);
  for (const f of [
    'data-cartes.js',
    'data-horde.js',
    'data-partie.js',
    'engine.js',
    'game.js',
    'game-draw.js',
    'game-ui.js',
    'game-screens.js',
    'game-menu.js',
    'game-anim.js',
    'game-fiche.js',
    'game-fx2.js',
    'game-coll.js',
    'game-carnet.js',
    'game-roue.js',
    'game-fx3.js',
    'game-fx5.js',
  ]) {
    const ks = keysOf(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'));
    const miss = ks.filter(k => EN[k] == null);
    check(`traduction : ${f} (${ks.length} textes) tous traduits`, () =>
      ok(
        !miss.length,
        miss.length +
          ' sans traduction : ' +
          miss
            .slice(0, process.env.ALLMISS ? 99 : 3)
            .map(k => JSON.stringify(k).slice(0, process.env.ALLMISS ? 2000 : 90))
            .join(' | '),
      ),
    );
    const bad = ks.filter(k => EN[k] != null && [...ph(EN[k])].some(p => !ph(k).has(p)));
    check(`traduction : ${f} trous {0}… cohérents`, () => ok(!bad.length, bad.slice(0, 3).join(' | ')));
  }
  // style artiste : assets/art/liste.json à jour (node tools/art-liste.js)
  check('style artiste : liste des images à jour', () => {
    const A = require('./art-liste.js'),
      cur = fs.readFileSync(path.join(ROOT, 'assets/art/liste.json'), 'utf8');
    ok(cur === A.txt, 'lancer node tools/art-liste.js');
    ok(
      fs.readFileSync(path.join(ROOT, 'src/art-liste.js'), 'utf8') === A.js,
      'src/art-liste.js : lancer node tools/art-liste.js',
    );
  });
  // v450 : chaque personnage à partir de rare a sa voix, et ses 2 enregistrements anglais (les communes restent muettes)
  check('répliques : chaque personnage rare ou plus a sa voix et ses 2 fichiers', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src/game-repliques.js'), 'utf8');
    const bloc = src.slice(src.indexOf('const VOIX_UNITE'), src.indexOf('const VOIX_DE'));
    const voix = {};
    for (const m of bloc.matchAll(/^  (\w+): '([^']+)'/gm)) for (const t of m[2].split(' ')) voix[t] = m[1];
    const sansVoix = Object.keys(Z.U).filter(t => Z.isUnit(t) && !Z.U[t].ed && Z.RAR[t] !== 'com' && !voix[t]);
    ok(!sansVoix.length, 'sans voix : ' + sansVoix.join(', '));
    const manque = Object.keys(voix)
      .filter(t => voix[t] !== 'chien')
      .flatMap(t => [1, 2].map(k => `voix/${t}${k}.mp3`))
      .filter(f => !fs.existsSync(path.join(ROOT, 'assets/sounds', f)));
    ok(!manque.length, 'fichiers manquants : ' + manque.join(', '));
  });
  // le moteur en anglais : noms traduits et nuits sans plantage
  const g = {
    I18N: {},
    console,
    localStorage: { getItem: () => JSON.stringify({ lang: 'en' }) },
    navigator: { language: 'en' },
    NodeFilter: { SHOW_TEXT: 4 },
    document: {
      documentElement: {},
      body: {},
      querySelectorAll: () => [],
      createTreeWalker: () => ({ nextNode: () => null }),
    },
  };
  g.globalThis = g;
  vm.createContext(g);
  for (const f of ['i18n.js', 'lang-en.js', 'data-cartes.js', 'data-horde.js', 'data-partie.js', 'engine.js'])
    vm.runInContext(
      fs.readFileSync(path.join(ROOT, 'src', f), 'utf8') + (f === 'engine.js' ? ';globalThis.Z=Z;' : ''),
      g,
    );
  const ZE = g.Z;
  check('traduction : moteur en anglais (noms de cartes et de zombies)', () => {
    eq(ZE.U.gun.n, 'Miss One-Colt');
    eq(ZE.ZT.walk.n, 'Walker');
    eq(ZE.U.gun.v, '2 · R3');
  });
  const FR = /\b(le|la|les|des|une|tes|ton|abri|ferraille|dégâts?|nuit)\b|’/i;
  check('traduction : nuits et événements de l’aube en anglais', () => {
    const r = rng(5);
    const P = Object.keys(ZE.U).filter(t => !ZE.U[t].evo && !ZE.U[t].react && !ZE.U[t].instant && !ZE.U[t].onUnit);
    for (let g = 0; g < 12; g++) {
      const st = ZE.newState('surv', 'bois', r);
      st.night = 1 + g * 4;
      st.shelter = st.maxS = 1e6;
      for (let k = 0; k < 10; k++) {
        const t = P[Math.floor(r() * P.length)],
          cs = [...Array(81).keys()].filter(j => !st.grid[j] && !ZE.isEdge(j) && j !== ZE.C && ZE.canPlace(st, t, j));
        if (cs.length) ZE.place(st, t, cs[Math.floor(r() * cs.length)], r, true);
      }
      ZE.startNight(st, r);
      let res,
        n = 0;
      do {
        res = ZE.step(st);
        if (res.pause) ZE.nextWave(st);
      } while (!res.done && n++ < 3000);
      ZE.endNight(st);
    }
    for (const id of Object.keys(ZE.DAWN))
      ZE.DAWN[id].ch.forEach((c, k) => {
        for (let s = 0; s < 4; s++) {
          const st = ZE.newState('surv', 'bois', rng(s + 1));
          st.scrap = 50;
          st.night = 6;
          const o = ZE.resolveDawn(st, id, k, rng(s * 7 + k), ['gun', 'bar']);
          ok(typeof o.txt === 'string' && !/undefined|\{\d\}/.test(o.txt), id + ' : ' + o.txt);
          ok(!FR.test(o.txt), 'français restant (' + id + ') : ' + o.txt);
          ok(!FR.test(ZE.DAWN[id].n + ' ' + c.n + ' ' + c.d), 'français restant : ' + ZE.DAWN[id].n + ' / ' + c.n);
        }
      });
  });
}

// v276 : matières des murs, enclos, tireurs perchés
{
  const I = (r, c) => r * Z.N + c;
  const RING = [I(4, 4), I(4, 5), I(4, 6), I(5, 4), I(5, 6), I(6, 4), I(6, 5), I(6, 6)]; // autour de la maison
  // une nuit calme, sans événement, avec les zombies donnés (immobiles sauf le premier qui frappe la case du sud)
  const night = (st, zs) => {
    Z.startNight(st, rng(1));
    st.pending = [];
    st.event = { id: '' };
    st.z = zs.map((z, j) => Object.assign({ id: j + 1, k: 'walk', hp: 50, max: 50, cd: 0, style: 0 }, z));
    return st;
  };
  check('matières : chaque mur a une matière, sauf le Brasero forain', () => {
    for (const t of KEYS) if (Z.U[t].cat === 'wall' && t !== 'brasero') ok(Z.matOf(t), t + ' sans matière');
  });
  check('tireur perché : monte sur un mur simple, le mur prend les coups au contact', () => {
    const st = fresh();
    RING.forEach(j => Z.place(st, 'car', j, rng(1), true));
    Z.place(st, 'gun', I(6, 5), rng(1), true);
    const u = st.grid[I(6, 5)];
    eq(u.t, 'gun');
    eq(u.perch && u.perch.t, 'car');
    const h0 = u.hp,
      w0 = u.perch.hp;
    night(st, [{ pos: I(7, 5) }]);
    Z.step(st);
    eq(u.hp, h0, 'le tireur ne doit pas être touché');
    ok(u.perch.hp < w0, 'le mur doit encaisser');
  });
  check('tireur perché : seuls les tireurs légers montent, sur un mur simple', () => {
    const st = fresh();
    Z.place(st, 'bar', I(6, 5), rng(1), true);
    ok(Z.perchOk(st, 'snp', I(6, 5)));
    ok(!Z.perchOk(st, 'mg', I(6, 5)), 'la Tondeuse de guerre ne monte pas');
    ok(!Z.perchOk(st, 'axe', I(6, 5)), 'le corps à corps ne monte pas');
    Z.place(st, 'fen', I(3, 3), rng(1), true);
    ok(!Z.perchOk(st, 'gun', I(3, 3)), 'pas sur le Grillage électrifié');
  });
  check('tireur perché : chute quand le mur tombe (2 dégâts), le déplacer laisse le mur', () => {
    const st = fresh();
    RING.forEach(j => Z.place(st, 'car', j, rng(1), true));
    Z.place(st, 'gun', I(6, 5), rng(1), true);
    const u = st.grid[I(6, 5)];
    u.perch.hp = 1;
    const h0 = u.hp;
    night(st, [{ pos: I(7, 5) }]);
    Z.step(st);
    ok(!u.perch, 'le mur doit être tombé');
    eq(u.hp, h0 - 2);
    const st2 = fresh();
    Z.place(st2, 'bar', I(2, 2), rng(1), true);
    Z.place(st2, 'gun', I(2, 2), rng(1), true);
    ok(Z.move(st2, I(2, 2), I(2, 3)), 'déplacement refusé');
    eq(st2.grid[I(2, 2)].t, 'bar');
    ok(Z.canMove(st2, I(2, 3), I(2, 2)), 'remonter sur le mur refusé');
  });
  check('tireur perché : +1 portée', () => {
    const shots = perch => {
      const st = fresh();
      if (perch) Z.place(st, 'bar', I(2, 2), rng(1), true);
      Z.place(st, 'gun', I(2, 2), rng(1), true);
      night(st, [{ pos: I(2, 6), cd: 99, hp: 1e6, max: 1e6 }]);
      Z.step(st);
      return 1e6 - st.z[0].hp;
    };
    eq(shots(false), 0);
    ok(shots(true) > 0, 'le tireur perché doit atteindre 4 cases');
  });
  check('enclos : une boucle de murs fermée protège les cases du milieu', () => {
    const st = fresh();
    const X = I(2, 2);
    ok(!Z.enclosed(st).includes(X));
    Z.around(X).forEach(j => Z.place(st, 'bar', j, rng(1), true));
    ok(Z.enclosed(st).includes(X), 'case non enclose');
  });
  check('métal : un Grillage électrifié électrise les murs de métal reliés', () => {
    const st = fresh();
    RING.forEach(j => Z.place(st, 'car', j, rng(1), true));
    Z.place(st, 'fen', I(3, 5), rng(1), true);
    ok(Z.electrified(st).has(I(6, 5)), 'courant non conduit');
    night(st, [{ pos: I(7, 5) }]);
    Z.step(st);
    ok(st.z[0].hp < 50, 'le zombie doit être électrocuté');
    const st2 = fresh();
    RING.forEach(j => Z.place(st2, 'sand', j, rng(1), true));
    Z.place(st2, 'fen', I(3, 5), rng(1), true);
    ok(!Z.electrified(st2).has(I(6, 5)), 'la pierre ne conduit pas');
  });
  check('bois : un zombie en feu enflamme le mur, le feu brûle et passe aux voisins ; pas sous la pluie', () => {
    const st = fresh();
    RING.forEach(j => Z.place(st, 'bar', j, rng(1), true));
    night(st, [{ pos: I(7, 5), burnT: 9, hp: 1e6, max: 1e6 }]);
    Z.step(st);
    const w = st.grid[I(6, 5)];
    ok(w.fireT > 0, 'le mur doit prendre feu');
    for (let k = 0; k < 4; k++) {
      st.z[0].cd = 99;
      Z.step(st);
    }
    ok(st.grid[I(6, 4)].fireN === st.night, 'le feu doit passer au voisin');
    const st2 = fresh();
    RING.forEach(j => Z.place(st2, 'bar', j, rng(1), true));
    night(st2, [{ pos: I(7, 5), burnT: 9 }]);
    st2.event = { id: 'pluie' };
    Z.step(st2);
    ok(!(st2.grid[I(6, 5)].fireT > 0), 'pas de feu sous la pluie');
  });
  check('pierre : un Sapeur ne fait que 5 dégâts à un mur en pierre (plus son souffle de 3 autour)', () => {
    const loss = t => {
      const st = fresh();
      RING.forEach(j => Z.place(st, t, j, rng(1), true));
      const h0 = RING.reduce((a, j) => a + st.grid[j].hp, 0);
      night(st, [{ pos: I(7, 5), k: 'sap' }]);
      Z.step(st);
      return h0 - RING.reduce((a, j) => a + (st.grid[j] ? st.grid[j].hp : 0), 0);
    };
    eq(loss('sand'), 5 + 3 * 3);
    ok(loss('car') > loss('sand'), 'le métal doit perdre plus');
  });
  // v358 : murs plus utiles, corps à corps un peu bridé
  check('Sapeur : 8 dégâts à un mur ordinaire', () => {
    const st = fresh();
    RING.forEach(j => Z.place(st, 'car', j, rng(1), true));
    const h0 = st.grid[I(6, 5)].hp;
    night(st, [{ pos: I(7, 5), k: 'sap' }]);
    Z.step(st);
    eq(h0 - st.grid[I(6, 5)].hp, 8 + 3);
  });
  check('Sapeur : le souffle ne passe pas un mur (unité en diagonale à l’abri)', () => {
    const blast = sideIsWall => {
      const st = fresh();
      Z.place(st, 'car', I(6, 4), rng(1), true);
      Z.place(st, sideIsWall ? 'car' : 'gun', I(6, 5), rng(1), true);
      Z.place(st, 'med', I(6, 6), rng(1), true);
      Z.place(st, 'med', I(7, 6), rng(1), true);
      st.grid[I(6, 6)].hp = st.grid[I(7, 6)].hp = 999;
      night(st, [{ pos: I(7, 5), k: 'sap' }]);
      Z.step(st);
      return [999 - st.grid[I(6, 6)].hp, 999 - st.grid[I(7, 6)].hp];
    };
    eq(blast(true).join(), '0,3');
    eq(blast(false).join(), '3,3');
  });
  check('riposte du corps à corps : une seule par tour', () => {
    const dealt = nz => {
      const st = fresh();
      RING.filter(j => j !== I(6, 5)).forEach(j => Z.place(st, 'car', j, rng(1), true));
      Z.place(st, 'axe', I(6, 5), rng(1), true);
      const zs = [{ pos: I(7, 5) }, { pos: I(7, 4) }, { pos: I(7, 6) }].slice(0, nz);
      night(
        st,
        zs.map(z => ({ ...z, hp: 1e5, max: 1e5 })),
      );
      Z.step(st);
      return st.z.reduce((a, z) => a + 1e5 - z.hp, 0);
    };
    eq(dealt(2), dealt(1));
  });
  check('Méditation du Moine : +3 au plus', () => {
    const st = fresh();
    Z.place(st, 'monk', I(6, 5), rng(1), true);
    night(st, [{ pos: I(7, 5), cd: 99, hp: 1e6, max: 1e6 }]);
    for (let k = 0; k < 8; k++) Z.step(st);
    eq(st.grid[I(6, 5)].zen, 3);
  });
}

// v368 : deck Survie : 12 titulaires, sélection de l'aube d'au moins 30 cartes, bannies jamais proposées
check('deck Survie : titulaires, aube et bannies', () => {
  const own = Z.KEYS;
  const tit = Z.svDefault(Z.STARTER_DECK, own);
  ok(tit.length === Z.SV_TIT && new Set(tit).size === Z.SV_TIT, '12 titulaires différentes par défaut');
  eq(Z.svError(own, tit, []), '', 'deck par défaut prêt');
  ok(Z.svError(own, tit.slice(1), []) !== '', 'il faut 12 titulaires');
  const aube = Z.svAube(own, tit, []);
  ok(Z.svError(own, tit, aube.slice(0, aube.length - 30)) === '', '30 cartes à l’aube suffisent');
  ok(Z.svError(own, tit, aube.slice(0, aube.length - 29)) !== '', 'moins de 30 cartes à l’aube refusé');
  ok(Z.svTitWhy([], 'door') !== '', 'pas d’épique parmi les titulaires');
  ok(Z.svTitWhy(tit, 'gun') !== '', 'pas de 13ᵉ titulaire');
  const small = Z.STARTER_CARDS;
  eq(Z.svError(small, Z.svDefault(Z.STARTER_DECK, small), []), '', 'petite collection : deck par défaut prêt');
  const ban = aube.slice(0, 20),
    st = Z.newState('surv', 'bois', Math.random, Z.svPool(own, ban)),
    deck = tit.slice();
  for (let n = 1; n <= 30; n++) {
    st.night = n;
    Z.survieOffer(st, deck).forEach(t => ok(!ban.includes(t), 'carte bannie proposée : ' + t));
  }
});
// v367 : une carte proposée à une aube ne revient pas à l'aube suivante (collection complète)
check('mode Survie : pas la même carte deux aubes de suite', () => {
  const st = Z.newState('surv', 'bois', Math.random);
  const deck = Z.survieKit(Z.STARTER_DECK);
  let prev = [];
  for (let n = 1; n <= 30; n++) {
    st.night = n;
    const o = Z.survieOffer(st, deck);
    o.forEach(t => ok(!prev.includes(t), 'nuit ' + n + ' : ' + t + ' déjà proposée la veille'));
    prev = o.slice();
    deck.push(o[0]);
  }
});
// mode Survie (essai v364) : kit de départ et propositions de l'aube bridées
check('mode Survie : kit et propositions', () => {
  const kit = Z.survieKit(Z.STARTER_DECK.concat(['door', 'chief_police']));
  ok(kit.length === Z.SURVIE.kit, 'kit de ' + Z.SURVIE.kit + ' cartes');
  ok(!kit.some(t => Z.RAR[t] === 'epic' || Z.RAR[t] === 'leg'), 'ni épique ni chef dans le kit');
  ok(kit.filter(t => Z.RAR[t] === 'rare').length <= Z.SURVIE.kitRare, '2 rares au plus dans le kit');
  ok(kit.filter(t => Z.isUnit(Z.baseOf(t))).length <= 5 + Z.SURVIE.spareUnits, '6 unités au plus dans le kit');
  const dup = Object.values(kit.reduce((c, t) => ((c[t] = (c[t] || 0) + 1), c), {})).filter(n => n > 1);
  ok(dup.length <= 1 && dup.every(n => n === 2), 'kit sans doublons (un seul mur en 2 exemplaires)');
  const st = Z.newState('surv', 'bois', Math.random);
  const deck = kit.slice();
  for (let n = 1; n <= 40; n++) {
    st.night = n;
    const o = Z.survieOffer(st, deck);
    ok(o.length >= 1 && o.length <= 3, 'nuit ' + n + ' : 1 à 3 cartes');
    ok(n % 10 === 0 || !o.some(t => Z.U[t].chief), 'nuit ' + n + ' : pas de chef hors nuit de boss');
    ok(n >= 6 || !o.some(t => Z.RAR[t] === 'epic'), 'nuit ' + n + ' : pas d’épique avant la nuit 6');
    ok(o.why && o.why.length === o.length, 'nuit ' + n + ' : une raison par carte');
    o.forEach(t => ok(deck.filter(x => x === t).length < Z.copyMax(t), t + ' : exemplaires au maximum'));
    deck.push(o[0]);
    const ep = new Set(deck.filter(t => Z.RAR[t] === 'epic')).size;
    ok(ep <= Z.survieEpicCap(n), 'nuit ' + n + ' : plafond d’épiques');
  }
});

// v373 : plateau plein, les unités restent possibles (chance par carte) et reviennent à coup sûr après 2 aubes sans
check('mode Survie : unités encore proposées plateau plein', () => {
  const st = Z.newState('surv', 'bois', Math.random);
  const deck = Z.survieKit(Z.STARTER_DECK);
  while (deck.filter(t => Z.isUnit(Z.baseOf(t))).length < 8) deck.push('gun');
  let dry = 0,
    withUnit = 0;
  for (let n = 1; n <= 9; n++)
    for (let k = 0; k < 20; k++) {
      st.night = n;
      const o = Z.survieOffer(st, deck);
      if (o.some(t => Z.isUnit(t))) withUnit++, (dry = 0);
      else dry++;
      ok(dry <= Z.SURVIE.unitPity, 'nuit ' + n + ' : plus de ' + Z.SURVIE.unitPity + ' aubes sans unité');
    }
  ok(withUnit > 90 && withUnit < 180, 'unités proposées à une partie des aubes seulement (' + withUnit + '/180)');
});

// v397 : structure du code — garde-fous pour que les prochains ajouts restent simples
// v406 : effets spéciaux des légendaires (décision d’Amine : toute légendaire a un effet que les autres cartes n’ont pas)
check('légendaire Dompteuse : chaque tir étourdit 1 tour', () => {
  const cdApres = t => {
    const st = tankNight();
    put(st, at(M - 1, M), t);
    const z = zAt(st, at(M - 3, M), 200);
    Z.step(st);
    ok(z.hp < 200, t + ' n’a pas tiré');
    return z.cd;
  };
  eq(cdApres('chief_police'), cdApres('gun') + 1);
});
check('légendaire Calibre 50 : la balle touche aussi le zombie juste derrière', () => {
  const st = tankNight();
  put(st, at(M - 1, M), 'v_hmg');
  const devant = zAt(st, at(M - 3, M), 200),
    derriere = zAt(st, at(M - 5, M), 200);
  derriere.pos = at(M - 4, M);
  Z.step(st);
  ok(devant.hp < 200, 'la cible n’a rien pris');
  ok(derriere.hp < 200, 'le zombie derrière n’a rien pris');
});
check('légendaire Œil des secours : double dégâts contre les Sapeurs', () => {
  const perte = k => {
    const st = tankNight();
    put(st, at(M - 1, M), 'v_sniper');
    const z = zAt(st, at(M - 4, M), 300);
    z.k = k;
    for (let n = 0; n < 2; n++) Z.step(st);
    return 300 - z.hp;
  };
  const marche = perte('walk');
  ok(marche > 0, 'pas de tir');
  ok(perte('sap') >= 2 * marche - 1, 'le Sapeur ne prend pas le double');
});
check('légendaire Toubib : relève une fois par nuit une unité qui tombe près de lui', () => {
  const st = tankNight();
  const toubib = put(st, at(M - 1, M + 1), 'v_medic');
  const g = put(st, at(M - 2, M), 'gun', { hp: 1 });
  zAt(st, at(M - 3, M), 500, 0);
  aim(st, at(M - 2, M));
  for (let n = 0; n < 6 && toubib.reviveN !== st.night; n++) Z.step(st);
  eq(toubib.reviveN, st.night, 'le Toubib n’a relevé personne');
  ok(st.grid[at(M - 2, M)] === g && g.hp > 0, 'l’unité doit rester debout');
});
check('légendaire Akela : réarme une fois par nuit les pièges bloqués autour de lui', () => {
  const st = tankNight();
  put(st, at(M - 1, M - 1), 'chief_trap');
  const p = put(st, at(M - 2, M), 'bear', { off: 1, fired: 1 });
  Z.step(st);
  ok(!p.off, 'le piège n’a pas été réarmé');
  p.off = 1;
  Z.step(st);
  ok(p.off, 'une seule fois par nuit');
});
check('légendaire Champ de mines : se réarme tout seul à l’aube', () => {
  const st = tankNight();
  const p = put(st, at(M - 3, M), 'v_mines', { off: 1, fired: 1, pow: 2 });
  Z.endNight(st);
  ok(!p.off && Z.trapPower(st, p) === Z.trapBase(st, p), 'le Champ de mines doit être à neuf');
});
check('légendaire Pluie de caisses : la carte suivante du jour est gratuite', () => {
  const st = fresh();
  st.energy = 5;
  Z.place(st, 'v_heli', Z.C, rng(3));
  eq(st.energy, 5 - Z.cost('v_heli') + 2);
  eq(Z.costOf(st, 'gun'), 0);
  const e = st.energy;
  Z.place(st, 'gun', at(M - 2, M), rng(3));
  eq(st.energy, e, 'la carte suivante doit être gratuite');
  eq(Z.costOf(st, 'gun'), Z.cost('gun'));
});
check('légendaire Radio des secours : tir en plus tous les 3 tours collé à l’abri', () => {
  const tirs = radio => {
    const st = tankNight();
    if (radio) st.abri = [{ t: 'v_radio', c: 'v_radio' }];
    put(st, at(M - 1, M), 'gun');
    const z = zAt(st, at(M - 3, M), 900);
    for (let n = 0; n < 6; n++) Z.step(st);
    return 900 - z.hp;
  };
  const sans = tirs(false),
    avec = tirs(true);
  ok(avec > sans * 1.5, 'pas de tir en plus : ' + sans + ' → ' + avec);
});
// v459 : plans de construction (Rempart, Fortin, Chicane, Nid de tireur)
{
  const I = (r, c) => r * Z.N + c;
  const ids = st => Z.planList(st).map(p => p.id);
  check('plans : 4 défenses alignées font un Rempart, 3 non', () => {
    const st = fresh();
    [2, 3, 4].forEach(c => Z.place(st, 'car', I(2, c), rng(1), true));
    ok(!ids(st).includes('rempart'), '3 murs ne font pas un rempart');
    Z.place(st, 'car', I(2, 5), rng(1), true);
    ok(ids(st).includes('rempart'), '4 murs alignés doivent faire un rempart');
    ok(Z.planSets(st).rempart.has(I(2, 5)));
  });
  check('plans : Chicane (piège entre deux défenses) et Nid de tireur (perché sur un rempart)', () => {
    const st = fresh();
    Z.place(st, 'car', I(2, 2), rng(1), true);
    Z.place(st, 'car', I(2, 4), rng(1), true);
    Z.place(st, 'trap', I(2, 3), rng(1), true);
    ok(Z.planSets(st).chicane.has(I(2, 3)), 'le piège encadré doit être en chicane');
    [5, 6, 7].forEach(c => Z.place(st, 'car', I(3, c), rng(1), true));
    Z.place(st, 'car', I(3, 8), rng(1), true);
    Z.place(st, 'gun', I(3, 6), rng(1), true);
    ok(Z.planSets(st).nid.has(I(3, 6)), 'le tireur perché sur le rempart doit être un nid');
    ok(
      Z.dmgParts(st, I(3, 6)).some(p => p.k === 'plan'),
      'le nid doit donner +1 dégât',
    );
  });
  check('plans : un tireur entouré de défenses fait un Fortin', () => {
    const st = fresh();
    const j = I(2, 3);
    [I(1, 3), I(3, 3), I(2, 2), I(2, 4)].forEach(k => Z.place(st, 'car', k, rng(1), true));
    Z.place(st, 'axe', j, rng(1), true);
    ok(!ids(st).includes('fortin'), 'un corps à corps ne fait pas un fortin');
    const st2 = fresh();
    [I(1, 3), I(3, 3), I(2, 2), I(2, 4)].forEach(k => Z.place(st2, 'car', k, rng(1), true));
    Z.place(st2, 'snp', j, rng(1), true);
    ok(Z.planSets(st2).fortin.has(j), 'le tireur enclos doit être en fortin');
  });
  check('plans : un mur de rempart perd 1 PV de moins par coup', () => {
    // la maison fermée par un anneau de murs : 3 de côté (pas de rempart) ou 5 de côté (remparts)
    const coup = rempart => {
      const st = fresh(),
        lo = rempart ? 3 : 4,
        hi = rempart ? 7 : 6;
      for (let r = lo; r <= hi; r++)
        for (let c = lo; c <= hi; c++)
          if (r === lo || r === hi || c === lo || c === hi) Z.place(st, 'car', I(r, c), rng(1), true);
      const murs = () => st.grid.reduce((a, v) => a + (v && v.t === 'car' ? v.hp : 0), 0);
      Z.startNight(st, rng(1));
      st.pending = [];
      st.event = { id: '' };
      st.z = [{ id: 1, k: 'walk', hp: 50, max: 50, cd: 0, style: 0, pos: I(lo - 1, 5) }];
      const h0 = murs();
      Z.step(st);
      return h0 - murs();
    };
    const seul = coup(false),
      ligne = coup(true);
    ok(seul > 0, 'le zombie doit frapper le mur');
    ok(ligne === Math.max(1, seul - 1), 'rempart : ' + ligne + ' au lieu de ' + Math.max(1, seul - 1));
  });
}
// v408 : Bazooka, roquette en zone ; les gros prennent toujours 5 fois plus
check('Bazooka : roquette en zone, 5 fois plus contre les gros', () => {
  const st = tankNight();
  put(st, at(M - 1, M), 'rocket');
  const gros = zAt(st, at(M - 3, M), 300),
    voisin = zAt(st, at(M - 3, M + 1), 300);
  gros.k = 'fat';
  for (let n = 0; n < 2; n++) Z.step(st);
  const pv = z => 300 - z.hp;
  ok(pv(voisin) > 0, 'le voisin n’a rien pris');
  ok(pv(gros) >= 4 * pv(voisin), 'le gros ne prend pas 5 fois plus : ' + pv(gros) + ' / ' + pv(voisin));
});
check('structure : chaque fichier src/*.js est chargé par index.html et gardé hors ligne par sw.js', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'),
    sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  // fichiers 3D : chargés à la demande par game-3d.js ; art-liste.js et les données : chargés par index.html
  const aLaDemande = /-3d\.js$/;
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'))) {
    if (aLaDemande.test(f) && f !== 'game-3d.js') continue;
    ok(html.includes(`src/${f}?v=`), `${f} absent de index.html`);
    ok(sw.includes(`'src/${f}'`), `${f} absent de la liste CORE de sw.js (jeu hors ligne)`);
  }
});
check('structure : les fichiers de données ne contiennent pas de règles', () => {
  for (const f of ['data-cartes.js', 'data-horde.js', 'data-partie.js']) {
    const s = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
    ok(
      !/\bfunction\b|=>\s*\{/.test(s.replace(/^\(globalThis[^\n]*\n/m, '')),
      `${f} : une règle (fonction) s’est glissée dans les données`,
    );
  }
});
check('structure : pas de nouvelle enveloppe sur une fonction de l’interface (utiliser avant / apres)', () => {
  // seules les fonctions de dessin (et deux écrans de l’ancien style) restent enveloppées ; tout nouvel effet passe par apres('nom', fn)
  const permis = new Set(
    'buildGround collectionScreen deckEditor drawFireBeds drawFireFlames drawFloats drawFX drawPlace drawRamparts drawShelter drawSpr drawUnit drawUnitInner drawWires drawZombie frameInner hglowFit lights placeHints pushSpriteEyes ringFog syncZ unitAnim drawSky drawFog'.split(
      ' ',
    ),
  );
  const nouvelles = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter(f => /^game.*\.js$/.test(f))) {
    const s = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
    for (const m of s.matchAll(/^\s*const \w+ = (\w+);\n\s*\1 = function/gm))
      if (!permis.has(m[1])) nouvelles.push(`${m[1]} (${f})`);
  }
  ok(!nouvelles.length, 'nouvelles enveloppes : ' + nouvelles.join(', '));
});

console.log(
  `Moteur : ${pass} tests réussis, ${fail} échoué(s). Nuits aléatoires : ${NIGHTS} (jusqu’à ${maxZ} zombies, la plus lente ${worst} ms).`,
);
if (fail) {
  console.log(
    fails
      .slice(0, 40)
      .map(f => '  ✗ ' + f)
      .join('\n'),
  );
  process.exitCode = 1;
}
