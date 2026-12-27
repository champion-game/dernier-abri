// Moteur du jeu : règles pures, sans DOM. Utilisé par le jeu (navigateur) et par les outils de tools/ (Node : tests, équilibrage).
const Z = (() => {
  // traduction : _t vient de src/i18n.js dans le navigateur ; dans Node (tests), le texte français est gardé tel quel
  const _t =
    typeof globalThis !== 'undefined' && typeof globalThis._t === 'function'
      ? globalThis._t
      : (s, ...a) => (typeof s === 'string' ? s : s.reduce((r, q, i) => r + (i ? a[i - 1] : '') + q, ''));
  // données du jeu (cartes, horde, partie) : fichiers src/data-*.js, chargés avant ce fichier dans le navigateur
  const ZDATA =
    globalThis.ZDATA && globalThis.ZDATA.cartes
      ? globalThis.ZDATA
      : (require('./data-cartes.js'), require('./data-horde.js'), require('./data-partie.js'), globalThis.ZDATA);
  const { U, EVO, TRAITS, COST, WALL_MAT, TAL_TREE } = ZDATA.cartes(_t);
  const { ZT, EVENTS, MUTS, MENACES } = ZDATA.horde(_t);
  const { RELICS, CHARS, SHOP, DEFIS } = ZDATA.partie(_t);
  // carte de 9×9 cases : l'anneau extérieur est la forêt d'où vient la horde, l'abri est au centre
  const N = 11,
    C = (N * N - 1) / 2,
    MID = (N - 1) / 2,
    MAXS = 10;
  let HPS = 0,
    HPS2 = 0.12;
  // frénésie meurtrière (v114, demande d'Amine) : +10 % dès la nuit 5, puis +10 % de plus chaque nuit (nuit 10 : +60 %, nuit 15 : +110 %…).
  // Elle s'applique aux PV ET aux dégâts des zombies (v188 ; les fractions de dégât s'accumulent coup après coup : 1,5 = un coup sur deux à 2).
  const HP_FROM = 5,
    HP_STEP = 0.1;
  // niveaux de Menace (v116) : st.menace de 0 à 10 ; men(st,k) vaut vrai si la Menace k est active (elles se cumulent)
  const men = (st, k) => ((st && st.menace) || 0) >= k;
  const frenzyLv = (n, st) => Math.max(0, n - (men(st, 10) ? 3 : HP_FROM) + 1);
  const hpMult = (n, st) => 1 + HP_STEP * frenzyLv(n, st);
  const dmgBonus = () => 0;
  /* rôles des unités : 🛡️ Tank, ❤️ Soin, ⚔️ DPS (les autres sont des murs, pièges, objets ou du soutien)
    Tank : provoque les zombies à 3 cases ou moins (ils le visent au lieu de l'abri) et bloque 1 coup sur 3.
    Soin : soigne le double sur un Tank. DPS : +1 dégât s'il a un Tank voisin (à couvert).
    Escouade : une unité qui a, avec ses voisins, un Tank, un Soin et un DPS gagne +1 dégât (ou +1 soin). */
  const ROLES = {
    tank: { n: _t('Tank'), ic: '🛡️' },
    heal: { n: _t('Soin'), ic: '❤️' },
    dps: { n: _t('DPS'), ic: '⚔️' },
  };
  const TANKS =
      'riot amb monk cop pitch chief_farm saint handler v_apc rempart skater ringgiant gladiator balpaille convoi farceurs fauves pogo k9squad'.split(
        ' ',
      ),
    HEALS = 'med pharma hospital priest orderly doc chief_care fieldnurse v_medic ruban marabout'.split(' ');
  const TAUNT = 3;
  function roleOf(t) {
    t = baseOf(t);
    const D = U[t];
    if (!D || !D.block || !isUnit(t)) return null;
    if (TANKS.includes(t)) return 'tank';
    if (HEALS.includes(t)) return 'heal';
    if (D.dmg && (D.cat === 'shoot' || D.cat === 'melee')) return 'dps';
    return null;
  }
  // les évolutions ne sont jamais tirées : elles restent hors des cartes jouables
  const KEYS = Object.keys(U).filter(t => !U[t].evo);
  const EVO_KEYS = Object.keys(EVO);
  // survivants : chaque humain ou chien posé reçoit un trait, compte ses victimes, et meurt pour de bon
  // v466 (Amine) : plus de prénoms, une unité porte le nom de sa carte (champ name gardé : il marque les survivants)
  const HUMANS =
    'gun snp sht xbow flame mg molo axe cop butch monk med mech lead riot swat pharma priest hunter pitch carp amb doc orderly nailer ranger handler welder assassin fieldnurse genmech v_hmg v_medic v_sniper rempart bielle hirond veuve aiguille rangers skater ruban marabout sauteur hertz'.split(
      ' ',
    );
  const named = t =>
    ((t = baseOf(t)), HUMANS).includes(t) || t === 'dog' || t === 'k9' || t === 'dogs' || !!(U[t] && U[t].chief);
  // PV max : la version dorée (fusion) a deux fois plus de PV, chaque niveau défensif ajoute 3 PV
  // murs reliés : chaque mur gagne +1 PV max par mur voisin (jusqu'à +3)
  // équipements portés par une unité
  const eqOf = u => (u && u.eq) || [],
    hasEq = (u, t) => eqOf(u).includes(t);
  // v378 (demande d'Amine : Casque et plaques se rejouait en boucle) : un équipement dont l'effet dure suit son porteur.
  // Sa carte reste sur l'unité (u.eqC) au lieu d'aller à la défausse, et y revient quand l'unité quitte le plateau.
  // La Mutation génétique (effet jusqu'à l'aube) garde l'ancien fonctionnement.
  const eqKept = t => !!(U[baseOf(t)] || {}).equip && baseOf(t) !== 'mutagen';
  // une unité profite-t-elle d'un poste de soutien voisin de ce type ?
  const RAILW = ['fourgon', 'express', 'wagon'];
  const onRoad = j => {
    const [r, c] = rc(j);
    return (r === MID || c === MID) && !isEdge(j) && j !== C;
  };
  // v388 : les postes ne se posent plus sur le plateau : ce sont des améliorations de l'abri, une par côté
  // (0 nord, 1 sud, 2 est, 3 ouest). 2 emplacements au départ, le 3ᵉ à la nuit 5, le 4ᵉ à la nuit 10.
  // Une amélioration est coupée jusqu'à l'aube quand un zombie frappe l'abri de son côté.
  const ABRI_SIDES = 4;
  const abriSlots = st => Math.min(ABRI_SIDES, 2 + (st.night >= 5 ? 1 : 0) + (st.night >= 10 ? 1 : 0));
  const abriOf = st => st.abri || (st.abri = [null, null, null, null]);
  const abriOn = (st, t) => (st.abri || []).some(s => s && s.t === t && !s.off);
  const abriFree = st => abriOf(st).findIndex((s, k) => !s && k < abriSlots(st));
  const canInstall = (st, t) => abriFree(st) >= 0 && !abriOf(st).some(s => s && s.t === t);
  // améliorations actives : un coup par nuit, gratuit, lancé sur une case choisie
  const COUPS = ['siren', 'scare', 'flood'];
  const isCoup = t => COUPS.includes(t);
  const abriSideOf = p => {
    const [r, c] = rc(p),
      dr = r - MID,
      dc = c - MID;
    return Math.abs(dr) >= Math.abs(dc) ? (dr < 0 ? 0 : 1) : dc > 0 ? 2 : 3;
  };
  // unités (survivants, chiens, machines, chefs, évolutions) : limitées sur le terrain. Les murs et les pièges ne comptent pas.
  const isUnit = t => !!(U[t] && U[t].block && (U[t].cat === 'shoot' || U[t].cat === 'melee' || U[t].cat === 'help'));
  const DOGS = ['dog', 'dogs', 'k9', 'k9squad', 'laughdog', 'farceurs'];
  const isWallU = v => !!(v && U[v.t] && U[v.t].cat === 'wall' && U[v.t].block);
  const matOf = t => WALL_MAT[t] || null;
  // v276 : tireurs perchés. Seuls les tireurs légers (une personne, une arme portée à la main) montent sur un mur simple
  // (sans effet propre) : +1 portée, les coups au contact frappent le mur ; si le mur tombe, le tireur chute (2 dégâts).
  const PERCH_SHOOTERS = [
    'gun',
    'snp',
    'xbow',
    'swat',
    'hunter',
    'ranger',
    'molo',
    'v_sniper',
    'chief_trap',
    'hirond',
    'veuve',
  ];
  const PERCH_WALLS = ['bar', 'car', 'sand', 'door', 'barrier', 'modwall', 'palis', 'gate', 'gabion', 'fourgon'];
  const PERCH_FALL = 2;
  const canPerch = t => PERCH_SHOOTERS.includes(baseOf(t));
  const perchWall = t => PERCH_WALLS.includes(t);
  // la case j porte-t-elle un mur libre sur lequel le tireur t peut monter ?
  const perchOk = (st, t, j) => !!(st.grid[j] && perchWall(st.grid[j].t) && canPerch(t));
  // le mur d'une case : posé seul, ou sous un tireur perché
  const wallAt = (st, j) => {
    const v = st.grid[j];
    return !v ? null : isWallU(v) ? v : v.perch || null;
  };
  // libère une case : le mur sous un tireur perché reste en place
  function vacate(st, j) {
    const v = st.grid[j];
    st.grid[j] = v && v.perch ? v.perch : null;
    if (v) delete v.perch;
  }
  const wallPos = (st, w) => st.grid.findIndex(v => v === w || (v && v.perch === w));
  const linkB = (st, j) => (j < 0 ? 0 : Math.min(3, around(j).filter(k => wallAt(st, k)).length));
  const maxHp = (st, u) =>
    Math.max(
      1,
      (st && st.grid && isWallU(u) ? linkB(st, wallPos(st, u)) : 0) +
        Math.ceil(stat(st, u.t).hp * (1 + 1.2 * (u.gold || 0)) * (u.ed === 'arm' ? 1.5 : 1)) +
        ((TRAITS[u.trait] || {}).hpB || 0) +
        (u.lvD || 0) * 3 +
        (u.leg ? 2 : 0) +
        (hasEq(u, 'gear') ? 4 : 0) +
        (u.mhB || 0) +
        (u.soudB || 0) + // soudure de la Soudeuse masquée
        (st && st.grid && isWallU(u) ? masterBuilderBonus(st, u) : 0) +
        (st && st.grid && U[u.t] && U[u.t].dogGuard ? dogsAround(st, u) * U[u.t].dogGuard : 0),
    );
  // v411 : talent Maître d'œuvre, +2 PV max aux défenses voisines du réparateur
  function masterBuilderBonus(st, w) {
    const j = wallPos(st, w);
    return j >= 0 && around(j).some(k => st.grid[k] && st.grid[k].tal && st.grid[k].tal.oeuvre) ? 2 : 0;
  }
  // v352 : Madame Pompon gagne des PV max pour chaque chien collé à elle
  function dogsAround(st, u) {
    const j = st.grid.indexOf(u);
    return j < 0 ? 0 : around(j).filter(k => st.grid[k] && DOGS.includes(st.grid[k].t)).length;
  }
  const unitDmg = u => {
    const T = TRAITS[u.trait] || {};
    return (
      (hasEq(u, 'tape') ? u.gold || 0 : 0) +
      (hasEq(u, 'blade') ? 2 : 0) +
      (T.dmgB || 0) +
      (u.trait === 'aguerri' && (u.kills || 0) >= 10 ? 1 : 0) +
      (u.lvA || 0) +
      (u.gold || 0) +
      (u.leg ? 1 : 0) +
      (u.ed === 'dor' ? 1 : 0)
    );
  };
  /* v181 : éditions spéciales, des cartes de collection. Une carte spéciale s'écrit « type~éd » (ex. butch~dor) : elle n'existe
    que dans la collection et les decks (jamais tirée). Posée, l'unité redevient son type normal et porte u.ed. Seules les unités en ont. */
  const EDS = {
    dor: { n: _t('Dorée'), d: _t('+1 dégât'), att: 1 },
    arm: { n: _t('Blindée'), d: _t('+50 % de PV') },
    fan: { n: _t('Fantôme'), d: _t('Ne compte pas dans la limite d’unités (1 au plus)') },
    holo: { n: _t('Holographique'), d: _t('+1 ferraille par zombie tué'), att: 1 },
    sang: { n: _t('Ensanglantée'), d: _t('Récupère 1 PV par zombie tué'), att: 1 },
  };
  const ED_IDS = Object.keys(EDS),
    ED_MAX = 5,
    FAN_MAX = 1,
    ED_GOAL = { dor: 500, arm: 20, sang: 20 };
  function baseOf(t) {
    return (U[t] && U[t].base) || t;
  }
  function edOf(t) {
    return (U[t] && U[t].ed) || null;
  }
  // la carte d'une unité posée (avec son édition)
  function ck(u) {
    return u.ed ? u.t + '~' + u.ed : u.t;
  }
  const edOk = (t, e) => !!(U[t] && !U[t].ed && !U[t].evo && isUnit(t) && EDS[e] && (!EDS[e].att || !!U[t].dmg));
  // héritage : un survivant tombé après 100 victimes laisse un souvenir ; dans la partie suivante, la première unité de son métier gagne +1 dégât et +2 PV
  const LEGACY_KILLS = 100;
  // héritage retiré (v82) : presque jamais vu
  const legacies = () => [];
  // niveaux : tous les 20 zombies tués, l'unité gagne un niveau, offensif (+1 dégât) ou défensif (+3 PV max et soin complet)
  const LVL = 20;
  // kills nécessaires : niveau 1 à 20, puis 25 de plus, 30 de plus, 35… (sans plafond)
  const lvKills = n => n * LVL + (5 * n * (n - 1)) / 2;
  const lvOf = k => {
    let n = 0;
    while (lvKills(n + 1) <= k) n++;
    return n;
  };
  // v411 : les réparateurs (techniciens posés comme unités) ont leur propre arbre Métier
  const isRepairer = t => !!(U[baseOf(t)] && U[baseOf(t)].tech && !roleOf(t) && isUnit(baseOf(t)));
  const metierOf = t => roleOf(t) || (isRepairer(t) ? 'repair' : null);
  const talMetier = u => (u && TAL_TREE[metierOf(u.t)] ? metierOf(u.t) : null);
  // passe une unité des anciens niveaux (v373 et avant) au nouvel arbre ; les points en trop redeviennent à dépenser
  function talNorm(u) {
    if (!u || u.tal) return u;
    const t = {};
    if (u.lvA) t.ap = Math.min(2, u.lvA);
    if (u.lvD) t.end = Math.min(2, u.lvD);
    if (u.tA3) t.crit = 1;
    if (u.tD3) t.inc = 1;
    const m = talMetier(u);
    if (m && u.tM) TAL_TREE[m].list.slice(0, u.tM).forEach(x => (t[x.id] = 1));
    u.tal = t;
    u.lvA = t.ap || 0;
    u.lvD = t.end || 0;
    delete u.tA3;
    delete u.tD3;
    delete u.tM;
    return u;
  }
  const talR = (u, id) => (u ? talNorm(u).tal[id] || 0 : 0);
  // onglets d'une unité : Attaque pour qui fait des dégâts, Défense, Métier selon le rôle
  function talTabs(u) {
    if (!u) return [];
    const D = U[baseOf(u.t)] || {};
    const k = [];
    if (D.dmg) k.push('a');
    k.push('d');
    if (talMetier(u)) k.push('m');
    return k;
  }
  // talents d'un onglet (Œil de lynx pour les tireurs à distance, Riposte brutale pour les autres)
  function talList(u, k) {
    const D = U[baseOf(u.t)] || {};
    const T = TAL_TREE[k === 'm' ? talMetier(u) : k];
    return T ? T.list.filter(x => !(x.far && !((D.rng || 0) > 1)) && !(x.near && (D.rng || 0) > 1)) : [];
  }
  const talSpentTab = (u, k) => talList(u, k).reduce((a, x) => a + talR(u, x.id), 0);
  const talSpent = u => talTabs(u).reduce((a, k) => a + talSpentTab(u, k), 0);
  const talDef = (u, id) => {
    for (const k of talTabs(u)) {
      const x = talList(u, k).find(y => y.id === id);
      if (x) return { k, x };
    }
    return null;
  };
  // pourquoi un talent n'est pas encore accessible (null s'il l'est, points mis à part)
  function talLock(u, id) {
    const f = talDef(u, id);
    if (!f) return 'none';
    const { k, x } = f;
    if (talR(u, id) >= x.max) return 'max';
    const q = talReq(u, k, x);
    if (q && talR(u, q.id) < q.max) return 'req';
    return null;
  }
  // le talent à monter avant x (dans sa branche ; req peut lister plusieurs choix selon l'unité)
  function talReq(u, k, x) {
    if (!x.req) return null;
    const ids = [].concat(x.req);
    return talList(u, k).find(y => ids.includes(y.id)) || null;
  }
  const talAny = u => talTabs(u).some(k => talList(u, k).some(x => talR(u, x.id) < x.max));
  // v411 : les soignants et les réparateurs montent en travaillant : 5 PV soignés ou réparés comptent comme 1 zombie tué
  const CARE_PER_XP = 5;
  const xpOf = u => (u ? (u.kills || 0) + Math.floor((u.care || 0) / CARE_PER_XP) : 0);
  const lvPending = u => (u && talAny(u) ? Math.max(0, lvOf(xpOf(u)) - talSpent(u)) : 0);
  const lvReady = st => st.grid.findIndex(u => u && U[u.t].block && lvPending(u) > 0);
  // prend un rang (sans vérifier les points : le mode test s'en sert)
  function talTake(st, u, id) {
    u.tal[id] = (u.tal[id] || 0) + 1;
    u.lvA = u.tal.ap || 0;
    u.lvD = u.tal.end || 0;
    if (id === 'end') u.hp = maxHp(st, u);
  }
  // apprend un rang du talent id ('atk' et 'def' restent compris : Coup appuyé et Endurci)
  function levelUp(st, i, id) {
    const u = talNorm(st.grid[i]);
    id = id === 'atk' ? 'ap' : id === 'def' ? 'end' : id;
    if (!u || lvPending(u) <= 0 || talLock(u, id)) return false;
    talTake(st, u, id);
    return true;
  }
  // choix automatique (joueur automatique, mode test) : l'onglet le moins avancé, puis le premier talent accessible
  function talAuto(u) {
    const ks = talTabs(u).sort((a, b) => talSpentTab(u, a) - talSpentTab(u, b));
    for (const k of ks) {
      const x = talList(u, k).find(y => !talLock(u, y.id));
      if (x) return x.id;
    }
    for (const k of talTabs(u)) {
      const x = talList(u, k).find(y => !talLock(u, y.id));
      if (x) return x.id;
    }
    return null;
  }
  // énergie : chaque jour on a ENERGY points, chaque carte coûte de 0 à 3 selon sa puissance
  const ENERGY = 4,
    HAND_MAX = 8;
  'bar fen sand trap fire smoke bait food dog med roadmap kit flare'.split(' ').forEach(t => (COST[t] = 1));
  'gun axe cop tire spike mine radio mech butch monk flame xbow rep gas'.split(' ').forEach(t => (COST[t] = 2));
  'car door snp sht mg molo siren lead solar dyn'.split(' ').forEach(t => (COST[t] = 3));
  // équilibrage v63 : constructions à tracer plus chères, épave moins chère, chiens plus chers, arbalète plus chère
  Object.assign(COST, { bar: 2, sand: 2, fen: 2, car: 2, dog: 2, dogs: 3, xbow: 3 });
  Object.assign(COST, {
    handler: 2,
    welder: 2,
    assassin: 3,
    fieldnurse: 2,
    genmech: 2,
    gear: 1,
    binoc: 1,
    bandage: 1,
    medkit: 2,
    torch: 1,
    pills: 1,
    tape: 1,
    keys: 3,
    tower: 2,
    trench: 2,
    pump: 2,
    flood: 2,
    palis: 2,
    gate: 2,
    gabion: 3,
    shell: 1,
    log: 2,
    pit: 2,
    glass: 1,
    rocks: 2,
    supply: 1,
    airdrop: 2,
    jerry: 1,
    rest: 0,
    radioop: 3,
    talkie: 1,
    storm: 2,
    bomber: 2,
    noise: 1,
  });
  Object.assign(COST, { hertz: 2, redsmoke: 2, shell2: 2, laughdog: 2, mutagen: 3 });
  Object.assign(COST, { rangers: 2, skater: 3, ruban: 2, wagon: 2, marabout: 3, sauteur: 2, blade: 2, ronin: 3 });
  // v407 : la puissance suit la rareté (décision d’Amine) : communes trop rentables plus chères, épiques faibles moins chères
  Object.assign(COST, { firetrap: 2, k9: 2, dogs: 2, dyn: 2 });
  const cost = t => COST[t] ?? 2;
  const ZK = Object.keys(ZT);
  // nuits 1 à 10, puis chaque nuit ajoute GROW zombies de chaque type (survie sans fin)
  let WAVES = {
    walk: [2, 2, 4, 4, 4, 4, 5, 5, 5, 5],
    run: [0, 0, 1, 1, 1, 1, 2, 2, 2, 2],
    fat: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    zdog: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
    crawl: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    spit: [0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
    armor: [0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
    howl: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
    sap: [0, 0, 0, 1, 1, 1, 1, 2, 2, 2],
  };
  // moins de zombies en plus chaque nuit (v73) : la horde grandit surtout en PV et en dégâts (frénésie), pas en nombre
  let GROW = {
    walk: 0.6,
    run: 0.36,
    fat: 0.24,
    zdog: 0.24,
    crawl: 0.24,
    spit: 0.18,
    armor: 0.24,
    howl: 0.15,
    sap: 0.2,
  };
  // le Colosse arrive toutes les 10 nuits (1 la nuit 10, 2 la nuit 20…)
  const bossCount = n => (n % 10 === 0 ? n / 10 : 0);
  // le boss qui mène la horde : Colosse (10, 40…), Mère (20, 50…), Patient Zéro (30, 60…) ; les autres boss de la nuit sont des Colosses
  const BOSSES = ['boss', 'mere', 'zero'],
    leadBoss = n => (n % 10 === 0 && n > 0 ? BOSSES[(n / 10 - 1) % 3] : null);
  const bossOf = (k, n) => {
    const c = bossCount(n);
    if (!c) return 0;
    const L = leadBoss(n);
    return k === 'boss' ? (L === 'boss' ? c : c - 1) : k === L ? 1 : 0;
  };
  // au-delà de la nuit 10, la horde grossit de façon logarithmique (de plus en plus lentement)
  function waveCount(k, n) {
    if (ZT[k].boss) return bossOf(k, n);
    const t = WAVES[k] || [];
    if (n <= t.length) return t[n - 1] || 0;
    return Math.round((t[t.length - 1] || 0) + (GROW[k] || 0) * 6 * Math.log(1 + (n - t.length) / 6));
  }
  // nuit de répit : la nuit qui suit un Colosse (11, 21, 31…) a 30 % de zombies en moins
  const respite = (n, st) => !men(st, 3) && n > 10 && n % 10 === 1;
  const hasR = (st, r) => !!(st && st.relics && st.relics.includes(r));
  // reliques débloquées par les victoires : st.relicPool (rempli par le jeu à partir de la sauvegarde du joueur)
  const relicOpen = (st, r) => RELICS[r].lock == null || (st.relicPool || []).includes(r);
  const VICTORY_RELICS = Object.keys(RELICS).filter(r => RELICS[r].lock != null);
  const ammoMax = st => AMMO_MAX + (hasR(st, 'cartouches') ? 1 : 0);
  // une relique toutes les 5 nuits
  const relicNight = n => n % 5 === 0;
  /* ---------- synergies entre cartes (remplacent les factions, décision d'Amine, 24/12/2026) ----------
    Chaque effet est écrit sur sa carte (data-cartes.js) :
    - renfort : actif tant que la carte est sur le plateau (renfort, meute, cibleFixe, ciblePiege, binome, braise, alcool) ;
    - à la pose (`pose`) : quand la carte est posée depuis la main, une seule fois ;
    - dernier souffle (`souffle`) : quand l'unité tombe pendant la nuit, même si elle va en réserve. */
  const TOURELLES = ['turret', 'sentry', 'tesla'];
  const BOUCLIER_VIDEUR = 4,
    PIECES_PV = 5,
    SOUDURE_PV = 4,
    BENEDICTION_PV = 4,
    MUR_TOURS = 3,
    SABRE_TOUS = 4,
    BRAISES_TOURS = 2,
    TRAIN_DEGATS = 4;
  const estChien = t => DOGS.includes(baseOf(t)),
    estTourelle = t => TOURELLES.includes(baseOf(t)),
    estSoigneur = t => roleOf(t) === 'heal',
    estFeu = t => {
      const D = U[baseOf(t)] || {};
      return !!(D.burn || D.ignite || D.molo || D.firetrap || D.aura);
    };
  // un groupe d'unités nommé dans les données (renfort des cartes, défis)
  const duGroupe = (t, groupe) => {
    const D = U[baseOf(t)];
    if (!D) return false;
    if (groupe === 'chien') return estChien(t);
    if (groupe === 'tourelle') return estTourelle(t);
    if (groupe === 'feu') return estFeu(t);
    if (groupe === 'unite') return isUnit(baseOf(t));
    return D.cat === groupe && isUnit(baseOf(t));
  };
  // étourdit un zombie n tours : la Lanceuse de couteaux vise d'abord les zombies étourdis ou empoignés
  const etourdir = (st, z, n) => {
    z.cd += n;
    z.etourdiT = Math.max(z.etourdiT || 0, st.tick + n);
  };
  // les autres cases occupées par une pièce qui répond à la condition
  const casesDe = (st, i, ok) =>
    st.grid.map((v, j) => (j !== i && v && v.hp > 0 && ok(v, j) ? j : -1)).filter(j => j >= 0);
  // les défenses (murs, y compris sous un tireur perché) des cases données
  const defensesDe = (st, cases) => cases.filter(j => wallAt(st, j));
  // le Rempart du 7 h 12 est tombé : ses défenses voisines ne perdent aucun PV pendant quelques tours
  const murTient = (st, w) => !!w && isWallU(w) && w.murN === st.night && w.murT >= (st.tick || 0);
  /* effets « À la pose » ; renvoie les cases touchées (pour l'animation), ou null si la condition n'est pas remplie */
  const POSES = {
    chien(st, i) {
      const amis = casesDe(st, i, v => estChien(v.t));
      if (!amis.length || st.chienN === st.night) return null;
      st.chienN = st.night;
      st.piocheChien = 1; // l'interface, qui tient la pioche, donne la carte
      return amis;
    },
    duel(st, i, u) {
      const amis = casesDe(st, i, v => duGroupe(v.t, 'shoot'));
      if (!amis.length) return null;
      u.duel = 1;
      return amis;
    },
    reseau(st, i, u) {
      const amis = casesDe(st, i, v => estTourelle(v.t));
      if (!amis.length) return null;
      u.reseau = 1;
      return amis;
    },
    soudure(st, i) {
      const cases = defensesDe(st, around(i)).filter(j => !wallAt(st, j).soudB);
      cases.forEach(j => {
        const w = wallAt(st, j);
        w.soudB = SOUDURE_PV;
        w.hp += SOUDURE_PV;
      });
      return cases.length ? cases : null;
    },
    urgence(st, i, u) {
      if (!casesDe(st, i, v => estSoigneur(v.t)).length) return null;
      const reste = j => st.grid[j].hp / maxHp(st, st.grid[j]);
      const j = casesDe(st, i, v => isUnit(v.t) && v.hp < maxHp(st, v)).sort((a, b) => reste(a) - reste(b))[0];
      if (j == null) return null;
      const v = st.grid[j],
        rendu = maxHp(st, v) - v.hp;
      v.hp += rendu;
      mtr(st, u, 'hg', rendu);
      return [j];
    },
  };
  function poser(st, i) {
    const u = st.grid[i],
      effet = u && POSES[U[u.t].pose];
    const cases = effet && effet(st, i, u);
    // lu puis effacé par l'interface : un trait part de la carte vers chaque case touchée
    if (cases) st.poseFx = { i, cells: cases };
  }
  /* effets « Dernier souffle » ; renvoie les cases touchées (pour l'animation) */
  const SOUFFLES = {
    chiens(st, i) {
      st.rireN = st.night;
      return casesDe(st, i, v => estChien(v.t));
    },
    sabre(st, i) {
      const j = casesDe(st, i, v => duGroupe(v.t, 'melee') && !!U[v.t].dmg).sort((a, b) => cheb(a, i) - cheb(b, i))[0];
      if (j == null) return [];
      st.grid[j].sabreN = st.night;
      return [j];
    },
    bouclier(st, i) {
      const cases = around(i).filter(j => st.grid[j] && st.grid[j].hp > 0 && isUnit(st.grid[j].t));
      cases.forEach(j => (st.grid[j].sh = (st.grid[j].sh || 0) + BOUCLIER_VIDEUR));
      return cases;
    },
    munitions(st, i) {
      const cases = around(i).filter(j => st.grid[j] && st.grid[j].hp > 0 && duGroupe(st.grid[j].t, 'shoot'));
      cases.forEach(j => (st.grid[j].munN = st.night));
      return cases;
    },
    pieces(st, i, u) {
      const cases = casesDe(st, i, (v, j) => estTourelle(v.t) || !!wallAt(st, j));
      cases.forEach(j => {
        if (estTourelle(st.grid[j].t)) cure(st, st.grid[j], PIECES_PV, u);
        if (wallAt(st, j)) cure(st, wallAt(st, j), PIECES_PV, u);
      });
      return cases;
    },
    mur(st, i) {
      const cases = defensesDe(st, around(i));
      cases.forEach(j => {
        const w = wallAt(st, j);
        w.murN = st.night;
        w.murT = (st.tick || 0) + MUR_TOURS;
      });
      return cases;
    },
    ressorts(st) {
      const cases = [];
      st.grid.forEach((v, j) => {
        if (!isDurableTrap(v) || !(v.off || v.pow != null)) return;
        rearmTrap(v);
        cases.push(j);
      });
      return cases;
    },
    benediction(st, i, u) {
      const cases = casesDe(st, i, v => isUnit(v.t) && wantsHeal(st, v));
      cases.forEach(j => cure(st, st.grid[j], BENEDICTION_PV, u));
      return cases;
    },
    braises(st) {
      st.braisesN = st.night;
      return [];
    },
  };
  function dernierSouffle(st, i, u, ev) {
    const effet = SOUFFLES[U[u.t].souffle];
    if (effet) ev.push({ i, k: 'souffle', t: u.t, cells: effet(st, i, u) });
  }
  // nombre de coups par attaque : la Meute bleue mord une fois de plus par autre Chien, la Tourelle-caméra en réseau tire
  // une fois de plus
  const coupsDe = (st, i, u, D) =>
    (D.hits || 1) + (D.meute ? Math.min(D.meute, casesDe(st, i, v => estChien(v.t)).length) : 0) + (u.reseau ? 1 : 0);
  // portée gagnée grâce à d'autres cartes : Miss One-Colt en duel, Cracheur de feu et Barmaid collés au Brasero
  const porteeLiee = (st, i, u) =>
    (u.duel && (U[u.t].rng || 0) > 1 ? 1 : 0) +
    ((u.t === 'flame' || u.t === 'molo') && i >= 0 && around(i).some(j => st.grid[j] && U[st.grid[j].t].braise)
      ? 1
      : 0);
  // dégâts en plus à chaque coup (et non une fois par attaque) : dernier souffle du Chien rieur et de la Tondeuse
  const bonusParCoup = (st, u) =>
    (st.rireN === st.night && estChien(u.t) ? 1 : 0) + (u.munN === st.night && U[u.t].cat === 'shoot' ? 1 : 0);
  // Nid d'aiguillage : +1 dégât par attaque aux zombies sur les routes
  const bonusRoute = (st, z) => (onRoad(z.pos) && abriOn(st, 'nid') ? 1 : 0);
  /* liens entre cartes : quelles cartes cette carte aide-t-elle, ou de quelles cartes a-t-elle besoin ?
    Sert à l'aube (« Va avec… ») et au succès « Équipe complète ». */
  const etourdit = t => {
    const D = U[t];
    return !!(D.stun || D.stunShot || D.grip || D.whistle || D.stunHit || D.pulse);
  };
  function aide(a, b) {
    const D = U[a];
    if (D.renfort) return duGroupe(b, D.renfort);
    if (D.meute || D.dogBoost || D.pose === 'chien' || D.souffle === 'chiens') return estChien(b);
    if (D.souffle === 'sabre') return duGroupe(b, 'melee');
    if (D.pose === 'duel' || D.souffle === 'munitions') return duGroupe(b, 'shoot');
    if (D.cibleFixe) return etourdit(b);
    if (D.pose === 'reseau' || D.souffle === 'pieces') return estTourelle(b);
    if (D.pose === 'soudure' || D.souffle === 'mur' || D.rebuild) return U[b].cat === 'wall';
    if (D.ciblePiege) return !!(U[b].net || U[b].bait);
    if (D.souffle === 'ressorts' || D.rearmNear) return !!trapKind(b);
    if (D.binome || D.pose === 'urgence' || D.healWalls) return estSoigneur(b);
    if (D.braise) return b === 'flame' || b === 'molo';
    if (D.alcool || D.souffle === 'braises') return estFeu(b);
    return false;
  }
  // deux exemplaires de la même carte ne comptent pas comme un lien : c'est une fusion
  function lienAvec(a, b) {
    a = baseOf(a);
    b = baseOf(b);
    return a !== b && !!U[a] && !!U[b] && (aide(a, b) || aide(b, a));
  }
  // les cartes de la liste liées à t, les plus rares d'abord (le lien le plus parlant)
  const RANG = { leg: 0, epic: 1, rare: 2, com: 3 };
  const liensDe = (t, liste) =>
    [...new Set(liste.map(baseOf))]
      .filter(v => lienAvec(t, v))
      .sort((a, b) => (RANG[RAR[a]] ?? 4) - (RANG[RAR[b]] ?? 4));
  // unités du plateau liées à au moins une autre unité du plateau
  function unitesLiees(st) {
    const us = st.grid.filter(u => u && isUnit(u.t));
    return us.filter(u => us.some(v => v !== u && lienAvec(u.t, v.t))).length;
  }
  // murs reliés : des murs voisins forment un rempart ; le mur le plus solide du groupe encaisse les coups
  function wallGroup(st, n) {
    const isW = j => {
      const v = st.grid[j];
      return !!(v && U[v.t].cat === 'wall' && U[v.t].block);
    };
    if (!isW(n)) return [];
    const seen = new Set([n]),
      q = [n];
    while (q.length) {
      const j = q.pop();
      for (const k of around(j))
        if (!seen.has(k) && isW(k)) {
          seen.add(k);
          q.push(k);
        }
    }
    return [...seen];
  }
  // v276 : enclos. Une case que la horde ne peut pas atteindre depuis les routes sans casser un mur est dans un enclos :
  // les unités qui s'y trouvent perdent 1 PV de moins par coup. Les zombies ne passent pas en diagonale entre deux murs.
  function enclosed(st) {
    const isW = j => !!wallAt(st, j);
    const seen = new Set(ROADS.filter(j => !isW(j))),
      q = [...seen];
    while (q.length) {
      const j = q.pop();
      if (j === C) continue; // la maison arrête la marche
      const [r, c] = rc(j);
      for (const k of around(j)) {
        if (seen.has(k) || isW(k) || isForest(k)) continue;
        const [kr, kc] = rc(k);
        if (kr !== r && kc !== c && isW(idx(r, kc)) && isW(idx(kr, c))) continue;
        seen.add(k);
        q.push(k);
      }
    }
    return INNER.filter(j => !seen.has(j) && !isW(j));
  }
  /* v459 : plans de construction (demande d'Amine : donner plus de place à la construction).
    Certaines formes de murs et de pièges portent un nom et donnent un bonus pendant la nuit ; le joueur les découvre
    en construisant (carnet, onglet Plans). Les formes sont relues à chaque tour : un mur qui tombe peut casser un plan. */
  const PLAN_REMPART_MIN = 4, // défenses alignées pour faire un rempart
    CHICANE_DMG = 3; // dégâts en plus d'un piège en chicane
  const PLANS = {
    rempart: {
      n: _t('Rempart'),
      d: _t('Au moins 4 défenses en ligne droite : chacune perd 1 PV de moins par coup (pas contre les boss).'),
      piste: _t('Des défenses bien alignées…'),
      pal: [3, 10, 25],
    },
    fortin: {
      n: _t('Fortin'),
      d: _t('Un tireur que la horde ne peut pas atteindre sans casser une défense : +1 portée.'),
      piste: _t('Un tireur bien à l’abri…'),
      pal: [3, 10, 25],
    },
    chicane: {
      n: _t('Chicane'),
      d: _t('Un piège entre deux défenses face à face : +3 dégâts.'),
      piste: _t('Un piège bien encadré…'),
      pal: [3, 10, 25],
    },
    nid: {
      n: _t('Nid de tireur'),
      d: _t('Un tireur perché sur un rempart : +1 dégât.'),
      piste: _t('Un tireur en hauteur, sur une longue ligne…'),
      pal: [3, 10, 25],
    },
  };
  const PLAN_KEYS = Object.keys(PLANS);
  // médaille d'un plan : nombre de nuits où il a tenu (r = { fois } du carnet)
  const planMedal = (id, r) => PLANS[id].pal.filter(p => ((r && r.fois) || 0) >= p).length;
  // lignes droites d'au moins PLAN_REMPART_MIN défenses (un tireur perché garde son mur dessous)
  function rempartLines(st) {
    const out = [];
    for (const horiz of [true, false])
      for (let a = 0; a < N; a++) {
        let run = [];
        for (let b = 0; b <= N; b++) {
          const j = b < N ? (horiz ? idx(a, b) : idx(b, a)) : -1;
          if (j >= 0 && wallAt(st, j)) run.push(j);
          else {
            if (run.length >= PLAN_REMPART_MIN) out.push(run);
            run = [];
          }
        }
      }
    return out;
  }
  // un piège (qui ne bloque pas) avec une défense de chaque côté, à gauche et à droite ou en haut et en bas
  function isChicane(st, j) {
    const v = st.grid[j];
    if (!v || !U[v.t] || U[v.t].cat !== 'trap' || U[v.t].block) return false;
    const [r, c] = rc(j),
      w = (rr, cc) => rr >= 0 && cc >= 0 && rr < N && cc < N && !!wallAt(st, idx(rr, cc));
    return (w(r, c - 1) && w(r, c + 1)) || (w(r - 1, c) && w(r + 1, c));
  }
  const isShooter = v => !!(v && U[v.t] && U[v.t].cat === 'shoot' && isUnit(v.t));
  // les plans présents sur le plateau : [{ id, cells }] (cells = les cases qui le forment, pour l'affichage)
  function planList(st) {
    const out = [],
      lines = rempartLines(st),
      inRempart = new Set(lines.flat());
    lines.forEach(cells => out.push({ id: 'rempart', cells }));
    // fortin : chaque enclos (cases reliées) qui abrite au moins un tireur
    const encl = new Set(enclosed(st)),
      vu = new Set();
    for (const j of encl) {
      if (vu.has(j)) continue;
      const zone = [j];
      vu.add(j);
      for (let q = 0; q < zone.length; q++)
        for (const k of around(zone[q]))
          if (encl.has(k) && !vu.has(k)) {
            vu.add(k);
            zone.push(k);
          }
      const tireurs = zone.filter(k => isShooter(st.grid[k]));
      if (tireurs.length) out.push({ id: 'fortin', cells: tireurs, zone });
    }
    INNER.forEach(j => {
      if (isChicane(st, j)) out.push({ id: 'chicane', cells: [j] });
      const v = st.grid[j];
      if (inRempart.has(j) && v && v.perch && isShooter(v)) out.push({ id: 'nid', cells: [j] });
    });
    return out;
  }
  // les cases qui profitent de chaque plan : { rempart, fortin, chicane, nid } (Sets)
  function planSets(st) {
    const P = {};
    PLAN_KEYS.forEach(k => (P[k] = new Set()));
    planList(st).forEach(p => p.cells.forEach(j => P[p.id].add(j)));
    return P;
  }
  // la nuit, les plans sont relus au début de chaque tour (st._plans) ; le jour, à la demande
  const plansNow = st =>
    st._plans && st._plans.rempart instanceof Set && st._plansT === st.tick ? st._plans : planSets(st);
  // v276 : courant. Un Grillage électrifié alimenté électrifie tous les murs de métal reliés à lui (de proche en proche).
  function electrified(st) {
    const out = new Set(),
      q = [];
    st.grid.forEach((v, j) => {
      if (v && v.t === 'fen') q.push(j);
    });
    while (q.length) {
      const j = q.pop();
      for (const k of around(j)) {
        const w = wallAt(st, k);
        // v430 : Ligne à haute tension, la ferraille (Ronces de fer, Croc-de-loup, Croc-d'ours) conduit aussi
        if (!out.has(k) && ((w && matOf(w.t) === 'metal' && w.t !== 'fen') || isFerraille(st.grid[k]))) {
          out.add(k);
          q.push(k);
        }
      }
    }
    return out;
  }
  // dégâts du courant (Grillage électrifié et murs de métal reliés) ; la pluie le renforce
  const shockDmg = st =>
    (st.relics.includes('groupe') || has(st, 'solar') || has(st, 'genmech') ? 2 : 1) +
    (st.event.id === 'pluie' ? 1 : 0);
  // v276 : un mur en bois prend feu (3 tours, 1 dégât par tour), une seule fois par nuit ; jamais sous la pluie
  const WALL_FIRE = 3;
  function igniteWall(st, j, w, ev) {
    if (!w || matOf(w.t) !== 'bois' || st.event.id === 'pluie' || w.fireN === st.night) return;
    w.fireT = WALL_FIRE;
    w.fireN = st.night;
    ev.push({ i: j, k: 'wallfire' });
  }
  // un mur détruit : seul, il tombe ; sous un tireur perché, le tireur chute
  function breakWall(st, j, w, ev) {
    if (st.grid[j] === w) return lose(st, j, w, ev);
    const u = st.grid[j];
    if (!u || u.perch !== w) return false;
    delete u.perch;
    u.hp -= PERCH_FALL;
    ev.push({ i: j, txt: _t('chute') + ' −' + PERCH_FALL, k: 'bite' });
    if (u.hp <= 0) lose(st, j, u, ev);
    return true;
  }
  // v276 : chaque tour, un mur en feu perd 1 PV ; quand son feu s'éteint, il passe aux murs en bois voisins
  function burnWalls(st, ev) {
    const burning = [];
    st.grid.forEach((v, j) => {
      const w = wallAt(st, j);
      if (w && w.fireT > 0) burning.push([j, w]);
    });
    for (const [j, w] of burning) {
      if (st.event.id === 'pluie') {
        w.fireT = 0;
        continue;
      }
      w.fireT--;
      if (murTient(st, w)) continue;
      w.hp -= 1;
      ev.push({ i: j, txt: '−1', k: 'wallburn' });
      if (w.hp <= 0) breakWall(st, j, w, ev);
      else if (w.fireT === 0) around(j).forEach(k => igniteWall(st, k, wallAt(st, k), ev));
    }
  }
  // solidarité : chaque voisin de la même faction donne +1 (dégât, soin ou réparation), au plus +2
  // solidarité supprimée (v82) : doublon avec les factions et l'escouade
  function sol() {
    return 0;
  }
  // choisir sa nuit : à l'aube, 2 nuits au choix, l'une prudente, l'autre risquée mais payante
  const TIERS = {
    base: { n: _t('Nuit'), d: _t('Horde normale.'), count: 1 },
    calm: { n: _t('Nuit tranquille'), d: _t('Horde −30 %. Aucun bonus.'), count: 0.7, safe: 1 },
    normal: { n: _t('Nuit ordinaire'), d: _t('Horde normale. +6 ferraille à l’aube.'), count: 1, scrap: 6, safe: 1 },
    raid: { n: _t('Nuit de pillage'), d: _t('Horde +40 %. +15 ferraille à l’aube.'), count: 1.4, scrap: 15 },
    blood: { n: _t('Nuit sanglante'), d: _t('Horde +70 %. Une relique à l’aube.'), count: 1.7, relic: 1 },
  };
  // le choix de la nuit est rare : 1 aube sur 4 environ, à partir de la nuit 3
  // plus de choix de la nuit à affronter (v65) : la nuit suivante est toujours imposée
  const nightChoice = () => false;
  function nightOffers(st, rnd = Math.random) {
    const ev = () => (rnd() < 0.2 ? EVENTS[0] : EVENTS[1 + Math.floor(rnd() * (EVENTS.length - 1))]).id;
    const e1 = ev();
    let e2 = ev();
    for (let k = 0; k < 5 && e2 === e1; k++) e2 = ev();
    return [
      { tier: rnd() < 0.5 ? 'calm' : 'normal', event: e1 },
      { tier: rnd() < 0.6 ? 'raid' : 'blood', event: e2 },
    ];
  }
  // événements de l'aube : une petite histoire et un choix. Chaque choix renvoie un texte et ses effets.
  // Les effets sur le deck (cartes gagnées) sont rendus dans res.cards : c'est le jeu qui les ajoute au deck.
  const freeCells = st => INNER.filter(i => !st.grid[i]);
  const randUnit = (st, rnd) => {
    const us = st.grid.map((u, i) => (u && U[u.t].block ? i : -1)).filter(i => i >= 0);
    return us.length ? us[Math.floor(rnd() * us.length)] : -1;
  };
  const pickR = (a, rnd) => a[Math.floor(rnd() * a.length)];
  function hurt(st, j, d) {
    const u = st.grid[j];
    if (!u) return '';
    u.hp -= d;
    const nm = u.name || U[u.t].n;
    if (u.hp <= 0) {
      lose(st, j, u, []);
      return st.grid[j] ? _t`${nm} s’en sort de justesse.` : _t`${nm} n’a pas survécu.`;
    }
    return _t`${nm} perd ${d} PV.`;
  }
  function recruit(st, t, rnd) {
    const fc = freeCells(st);
    if (!fc.length) return null;
    const i = pickR(fc, rnd);
    place(st, t, i, rnd, true);
    st.grid[i].gen = 1;
    return st.grid[i];
  }
  const DAWN = {
    stranger: {
      n: _t('Un inconnu à la porte'),
      d: _t('Quelqu’un frappe, à bout de forces. Son bras est caché sous sa veste.'),
      ch: [
        {
          n: _t('L’accueillir'),
          d: _t('Un survivant gratuit… s’il n’est pas mordu.'),
          go: (st, rnd) => {
            if (rnd() < 0.3) {
              st.shelter = Math.max(1, st.shelter - 2);
              return {
                txt: _t(
                  'L’inconnu était mordu. La transformation a lieu dans la nuit : l’abri perd 2 PV avant que tout soit fini.',
                ),
              };
            }
            const u = recruit(st, pickR(['gun', 'axe', 'cop', 'med'], rnd), rnd);
            return {
              txt: u
                ? _t`${U[u.t].n} rejoint l’abri.`
                : _t('Il n’y a plus de place autour de l’abri. L’inconnu repart dans la nuit.'),
            };
          },
        },
        {
          n: _t('Lui fermer la porte'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Ses coups contre la porte cessent au bout d’une heure.') }),
        },
      ],
    },
    raiders: {
      n: _t('Des pillards'),
      d: _t('Trois hommes armés exigent ta ferraille.'),
      ch: [
        {
          n: _t('Payer 8 ferraille'),
          d: _t('Ils partent sans histoire.'),
          ok: st => st.scrap >= 8,
          go: st => {
            st.scrap -= 8;
            return { txt: _t('Ils empochent la ferraille et disparaissent.') };
          },
        },
        {
          n: _t('Les repousser'),
          d: _t('+6 ferraille, mais un de tes défenseurs est blessé.'),
          go: (st, rnd) => {
            st.scrap += 6;
            const j = randUnit(st, rnd);
            return { txt: _t('Tu récupères leurs affaires (+6 ferraille). ') + (j >= 0 ? hurt(st, j, 3) : '') };
          },
        },
      ],
    },
    market: {
      n: _t('Le supermarché'),
      d: _t('Un supermarché à moitié pillé, à dix minutes de marche.'),
      ch: [
        {
          n: _t('Fouiller'),
          d: _t('12 ferraille… ou une embuscade.'),
          go: (st, rnd) => {
            if (rnd() < 0.6) {
              st.scrap += 12;
              return { txt: _t('Butin : 12 ferraille.') };
            }
            st.shelter = Math.max(1, st.shelter - 2);
            return { txt: _t('Une embuscade ! Tu rentres en courant, la horde sur les talons : l’abri perd 2 PV.') };
          },
        },
        {
          n: _t('Rester à l’abri'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Tu passes la matinée à renforcer les planches.') }),
        },
      ],
    },
    radio: {
      n: _t('Un message radio'),
      d: _t('Des survivants donnent leur position et demandent de l’aide.'),
      ch: [
        {
          n: _t('Y aller'),
          d: _t('Un survivant gratuit, mais −1 énergie demain (fatigue).'),
          go: (st, rnd) => {
            st.nextE = (st.nextE || 0) - 1;
            const u = recruit(st, pickR(['gun', 'axe', 'med'], rnd), rnd);
            return {
              txt: u
                ? _t`${U[u.t].n} te suit jusqu’à l’abri. Le retour est épuisant.`
                : _t('Il n’y a plus de place autour de l’abri. Le retour est épuisant pour rien.'),
            };
          },
        },
        {
          n: _t('Ignorer'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Le message se répète jusqu’au soir, puis plus rien.') }),
        },
      ],
    },
    dog: {
      n: _t('Un chien errant'),
      d: _t('Un chien maigre rôde autour de l’abri.'),
      ch: [
        {
          n: _t('L’adopter'),
          d: _t('Un chien gratuit autour de l’abri.'),
          go: (st, rnd) => {
            const u = recruit(st, 'dog', rnd);
            return { txt: u ? _t`${u.name} monte la garde.` : _t('Pas de place pour lui. Il s’éloigne.') };
          },
        },
        { n: _t('Le chasser'), d: _t('Rien ne se passe.'), go: () => ({ txt: _t('Il disparaît dans les bois.') }) },
      ],
    },
    cache: {
      n: _t('Une caisse militaire'),
      d: _t('Une caisse scellée, peut-être piégée.'),
      ch: [
        {
          n: _t('L’ouvrir'),
          d: _t('Une amélioration gratuite… ou une explosion.'),
          go: (st, rnd, deck) => {
            if (rnd() < 0.5) {
              const ts = [...new Set(deck || [])].filter(t => UPGRADABLE.includes(t) && !st.upg[t]);
              if (ts.length) {
                const t = pickR(ts, rnd);
                upgrade(st, t);
                return { txt: _t`Du matériel de qualité : ${U[t].n} est amélioré.` };
              }
              st.scrap += 6;
              return { txt: _t('De la ferraille de qualité : +6.') };
            }
            const j = randUnit(st, rnd);
            return { txt: _t('Piégée ! ') + (j >= 0 ? hurt(st, j, 4) : _t('Personne n’était à côté.')) };
          },
        },
        {
          n: _t('La laisser'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Tu la recouvres de branches et tu l’oublies.') }),
        },
      ],
    },
    mechanic: {
      n: _t('Un mécanicien de passage'),
      d: _t('Il propose de réparer tes défenses contre de la ferraille.'),
      ch: [
        {
          n: _t('Payer 6 ferraille'),
          d: _t('Toutes tes unités récupèrent tous leurs PV.'),
          ok: st => st.scrap >= 6,
          go: st => {
            st.scrap -= 6;
            st.grid.forEach(u => {
              if (u && U[u.t].block) u.hp = maxHp(st, u);
            });
            return { txt: _t('En une matinée, tout est comme neuf.') };
          },
        },
        {
          n: _t('Refuser'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Il hausse les épaules et reprend la route.') }),
        },
      ],
    },
    wounded: {
      n: _t('Un blessé dans le fossé'),
      d: _t('Une personne blessée appelle à l’aide.'),
      ch: [
        {
          n: _t('Soigner la personne'),
          d: _t('L’abri perd 1 PV (provisions), toutes tes unités récupèrent 3 PV.'),
          go: st => {
            st.shelter = Math.max(1, st.shelter - 1);
            st.grid.forEach(u => {
              if (u && U[u.t].block) u.hp = Math.min(maxHp(st, u), u.hp + 3);
            });
            return { txt: _t('C’était une infirmière. Avant de repartir, elle soigne tout le monde.') };
          },
        },
        {
          n: _t('Passer ton chemin'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Ses appels s’éteignent dans ton dos.') }),
        },
      ],
    },
    // v111 : 17 nouveaux événements (25 au total)
    convoy: {
      n: _t('Un convoi abandonné'),
      d: _t('Trois camions militaires en travers de la route, portières ouvertes.'),
      ch: [
        {
          n: _t('Fouiller les camions'),
          d: _t('+10 ferraille, mais −1 énergie demain (fatigue).'),
          go: st => {
            st.scrap += 10;
            st.nextE = (st.nextE || 0) - 1;
            return { txt: _t('Tu reviens chargé : +10 ferraille. Tes jambes te le feront payer demain.') };
          },
        },
        {
          n: _t('Passer ton chemin'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Les camions disparaissent derrière toi dans la brume.') }),
        },
      ],
    },
    pharmacy: {
      n: _t('La pharmacie'),
      d: _t('La vitrine est intacte. Quelque chose bouge dans l’arrière-boutique.'),
      ch: [
        {
          n: _t('Forcer la porte'),
          d: _t('Une Boîte à pharmacie… ou un défenseur blessé.'),
          go: (st, rnd) => {
            if (rnd() < 0.6) return { txt: _t('Les étagères ne sont pas vides.'), cards: ['kit'] };
            const j = randUnit(st, rnd);
            return { txt: _t('Un rôdeur t’attendait. ') + (j >= 0 ? hurt(st, j, 3) : _t('Tu t’en sors de justesse.')) };
          },
        },
        {
          n: _t('Repartir'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Tu laisses la pharmacie à ce qui l’habite.') }),
        },
      ],
    },
    child: {
      n: _t('Un enfant seul'),
      d: _t('Un gamin, une fronde à la main, te suit de loin depuis l’aube.'),
      ch: [
        {
          n: _t('L’accueillir'),
          d: _t('Un Petit Lance-Pierre rejoint l’abri, mais l’abri perd 1 PV (une bouche de plus).'),
          go: (st, rnd) => {
            st.shelter = Math.max(1, st.shelter - 1);
            const u = recruit(st, 'gun', rnd);
            return {
              txt: u
                ? _t`${u.name} s’installe près de la porte, sa fronde chargée.`
                : _t('Pas de place autour de l’abri : il repart avec tes provisions.'),
            };
          },
        },
        {
          n: _t('Lui indiquer la route'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Il hoche la tête et disparaît vers le sud.') }),
        },
      ],
    },
    gunshop: {
      n: _t('L’armurerie'),
      d: _t('Le rideau de fer est à moitié levé.'),
      ch: [
        {
          n: _t('Se glisser dessous'),
          d: _t('Deux Grenades… ou une embuscade.'),
          go: (st, rnd) => {
            if (rnd() < 0.55) return { txt: _t('Une caisse oubliée sous le comptoir.'), cards: ['grenade', 'grenade'] };
            st.shelter = Math.max(1, st.shelter - 2);
            return { txt: _t('Une embuscade ! Tu rentres en courant, la horde sur les talons : l’abri perd 2 PV.') };
          },
        },
        {
          n: _t('Ne pas tenter le diable'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Le rideau grince dans le vent derrière toi.') }),
        },
      ],
    },
    generator: {
      n: _t('Un groupe électrogène'),
      d: _t('Il tourne encore, dans un garage. Il faut du carburant pour le ramener.'),
      ch: [
        {
          n: _t('Le ramener (4 ferraille)'),
          d: _t('+1 énergie demain.'),
          ok: st => st.scrap >= 4,
          go: st => {
            st.scrap -= 4;
            st.nextE = (st.nextE || 0) + 1;
            return { txt: _t('Le moteur ronronne derrière l’abri. Demain, tu iras plus vite.') };
          },
        },
        {
          n: _t('Le laisser'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Son bruit finira par attirer quelqu’un d’autre.') }),
        },
      ],
    },
    trader: {
      n: _t('Une marchande ambulante'),
      d: _t('Une charrette, une vieille femme et un fusil sur les genoux.'),
      ch: [
        {
          n: _t('Échanger 10 ferraille'),
          d: _t('Une carte rare au hasard rejoint ton deck.'),
          ok: st => st.scrap >= 10,
          go: (st, rnd) => {
            const ts = (st.pool || KEYS).filter(t => RAR[t] === 'rare' && U[t] && !U[t].chief);
            if (!ts.length) return { txt: _t('Elle n’a rien qui t’intéresse.') };
            st.scrap -= 10;
            const t = pickR(ts, rnd);
            return { txt: _t`Elle te tend ${U[t].n} sans un mot.`, cards: [t] };
          },
        },
        { n: _t('Refuser'), d: _t('Pas de risque.'), go: () => ({ txt: _t('Elle repart en sifflotant.') }) },
      ],
    },
    church: {
      n: _t('L’église en ruine'),
      d: _t('Le clocher tient encore debout. Le toit est en plomb.'),
      ch: [
        {
          n: _t('Prier un moment'),
          d: _t('Toutes tes unités récupèrent 2 PV.'),
          go: st => {
            st.grid.forEach(u => {
              if (u && U[u.t].block) u.hp = Math.min(maxHp(st, u), u.hp + 2);
            });
            return { txt: _t('Le silence fait du bien à tout le monde.') };
          },
        },
        {
          n: _t('Arracher le plomb du toit'),
          d: _t('+8 ferraille.'),
          go: st => {
            st.scrap += 8;
            return { txt: _t('Les cloches ne sonneront plus : +8 ferraille.') };
          },
        },
      ],
    },
    deserter: {
      n: _t('Un soldat déserteur'),
      d: _t('Il a encore son arme et son uniforme, mais plus de chef.'),
      ch: [
        {
          n: _t('L’engager (10 ferraille)'),
          d: _t('Une Lanceuse de couteaux rejoint l’abri.'),
          ok: st => st.scrap >= 10,
          go: (st, rnd) => {
            st.scrap -= 10;
            const u = recruit(st, 'swat', rnd);
            return {
              txt: u
                ? _t`${u.name} prend position sans un mot.`
                : _t('Pas de place autour de l’abri : il garde ta ferraille et s’en va.'),
            };
          },
        },
        {
          n: _t('Le désarmer'),
          d: _t('+5 ferraille, mais un de tes défenseurs est blessé.'),
          go: (st, rnd) => {
            st.scrap += 5;
            const j = randUnit(st, rnd);
            return { txt: _t('Il se défend avant de fuir (+5 ferraille). ') + (j >= 0 ? hurt(st, j, 2) : '') };
          },
        },
      ],
    },
    blaze: {
      n: _t('Un incendie au loin'),
      d: _t('Une maison brûle de l’autre côté du champ.'),
      ch: [
        {
          n: _t('Sauver ce qui peut l’être'),
          d: _t('+6 ferraille, mais −1 énergie demain.'),
          go: st => {
            st.scrap += 6;
            st.nextE = (st.nextE || 0) - 1;
            return { txt: _t('Tu rentres couvert de suie, les bras chargés : +6 ferraille.') };
          },
        },
        {
          n: _t('Regarder brûler'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Au moins, les zombies iront voir là-bas.') }),
        },
      ],
    },
    diary: {
      n: _t('Un carnet de survie'),
      d: _t('Trouvé sur un banc, plein de notes et de schémas.'),
      ch: [
        {
          n: _t('Le lire'),
          d: _t('Tu pioches 2 cartes tout de suite.'),
          go: st => {
            st.drawNow = (st.drawNow || 0) + 2;
            return { txt: _t('Des idées plein la tête pour aujourd’hui.') };
          },
        },
        {
          n: _t('Brûler les pages'),
          d: _t('+1 PV à l’abri (un peu de chaleur).'),
          go: st => {
            st.shelter = Math.min(maxS(st), st.shelter + 1);
            return { txt: _t('Le feu crépite. Les mots partent en fumée.') };
          },
        },
      ],
    },
    wolves: {
      n: _t('Des loups affamés'),
      d: _t('Une meute tourne autour de l’abri depuis la nuit.'),
      ch: [
        {
          n: _t('Leur jeter des provisions'),
          d: _t('L’abri perd 1 PV.'),
          go: st => {
            st.shelter = Math.max(1, st.shelter - 1);
            return { txt: _t('Ils emportent la viande et s’éloignent.') };
          },
        },
        {
          n: _t('Les chasser'),
          d: _t('+4 ferraille (fourrures), mais un défenseur est blessé.'),
          go: (st, rnd) => {
            st.scrap += 4;
            const j = randUnit(st, rnd);
            return { txt: _t('La meute recule (+4 ferraille). ') + (j >= 0 ? hurt(st, j, 3) : '') };
          },
        },
      ],
    },
    crash: {
      n: _t('Un hélicoptère écrasé'),
      d: _t('La carcasse fume encore dans la clairière.'),
      ch: [
        {
          n: _t('Fouiller l’épave'),
          d: _t('Un Obus anti-Colosse… ou une explosion.'),
          go: (st, rnd) => {
            if (rnd() < 0.5) return { txt: _t('Dans la soute : une munition de gros calibre.'), cards: ['shell'] };
            const j = randUnit(st, rnd);
            return { txt: _t('Le réservoir explose ! ') + (j >= 0 ? hurt(st, j, 4) : _t('Personne n’était à côté.')) };
          },
        },
        {
          n: _t('Ne pas s’approcher'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('La fumée monte toute la journée.') }),
        },
      ],
    },
    library: {
      n: _t('La bibliothèque'),
      d: _t('Des manuels techniques, intacts, sur une étagère.'),
      ch: [
        {
          n: _t('Étudier'),
          d: _t('Une carte de ton deck est améliorée, mais −1 énergie demain.'),
          go: (st, rnd, deck) => {
            const ts = [...new Set(deck || [])].filter(t => UPGRADABLE.includes(t) && !st.upg[t]);
            st.nextE = (st.nextE || 0) - 1;
            if (!ts.length) return { txt: _t('Rien d’utile cette fois. La journée est perdue.') };
            const t = pickR(ts, rnd);
            upgrade(st, t);
            return { txt: _t`Tu as compris comment mieux utiliser ${U[t].n} : la carte est améliorée.` };
          },
        },
        {
          n: _t('Emporter du papier'),
          d: _t('+3 ferraille.'),
          go: st => {
            st.scrap += 3;
            return { txt: _t('Ça servira à allumer le feu, et à troquer : +3 ferraille.') };
          },
        },
      ],
    },
    couple: {
      n: _t('Deux survivants armés'),
      d: _t('Un frère et une sœur, prêts à se battre, mais affamés.'),
      ch: [
        {
          n: _t('Les nourrir'),
          d: _t('Miss One-Colt et Fend-la-Bûche rejoignent l’abri, mais l’abri perd 3 PV.'),
          go: (st, rnd) => {
            st.shelter = Math.max(1, st.shelter - 3);
            const a = recruit(st, 'gun', rnd),
              b = recruit(st, 'axe', rnd);
            const ns = [a, b].filter(Boolean).map(u => u.name);
            return {
              txt: ns.length
                ? _t`${ns.join(_t(' et '))} rejoignent l’abri.`
                : _t('Pas de place autour de l’abri : ils mangent et repartent.'),
            };
          },
        },
        {
          n: _t('Refuser'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Ils te regardent longtemps avant de partir.') }),
        },
      ],
    },
    storm: {
      n: _t('Un orage se prépare'),
      d: _t('Le ciel noircit à l’ouest. Le toit ne tiendra pas.'),
      ch: [
        {
          n: _t('Renforcer le toit (5 ferraille)'),
          d: _t('+1 PV max et +1 PV à l’abri.'),
          ok: st => st.scrap >= 5,
          go: st => {
            st.scrap -= 5;
            st.maxS = maxS(st) + 1;
            st.shelter = Math.min(maxS(st), st.shelter + 1);
            return { txt: _t('Le toit tient bon sous la pluie.') };
          },
        },
        {
          n: _t('Prier pour que ça passe'),
          d: _t('L’abri perd 1 PV.'),
          go: st => {
            st.shelter = Math.max(1, st.shelter - 1);
            return { txt: _t('Une gouttière cède dans la nuit : l’abri perd 1 PV.') };
          },
        },
      ],
    },
    scavengers: {
      n: _t('Des fouilleurs'),
      d: _t('Deux silhouettes fouillent les poubelles derrière l’abri.'),
      ch: [
        {
          n: _t('Partager le butin'),
          d: _t('+5 ferraille.'),
          go: st => {
            st.scrap += 5;
            return { txt: _t('Ils connaissent les bons coins : +5 ferraille.') };
          },
        },
        {
          n: _t('Les chasser'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Ils filent sans demander leur reste.') }),
        },
      ],
    },
    farm: {
      n: _t('Une ferme abandonnée'),
      d: _t('Le potager a poussé tout seul.'),
      ch: [
        {
          n: _t('Remplir les sacs'),
          d: _t('Un Garde-manger rejoint ton deck.'),
          go: () => ({ txt: _t('Carottes, pommes de terre et un bocal de confiture.'), cards: ['food'] }),
        },
        {
          n: _t('Ne pas s’attarder'),
          d: _t('Pas de risque.'),
          go: () => ({ txt: _t('Un épouvantail te regarde partir.') }),
        },
      ],
    },
  };
  // événements de l'aube (v111) : rares (15 % des aubes), au moins 3 nuits entre deux événements,
  // et jamais deux fois le même tant que tous n'ont pas été vus dans la partie
  // v372 : coupés à la demande d'Amine (moins de choix à l'aube) ; le jeu ne les tire plus
  const DAWN_EV_ON = false;
  const EV_CHANCE = 0.15,
    EV_GAP = 3;
  function dawnEvent(st, rnd = Math.random) {
    if (st.night < 2 || tutoOn(st) || st.night - (st.lastEv || -99) < EV_GAP || rnd() >= EV_CHANCE) return null;
    let ks = Object.keys(DAWN).filter(k => !(st.seenEv || []).includes(k));
    if (!ks.length) {
      st.seenEv = [];
      ks = Object.keys(DAWN);
    }
    const k = pickR(ks, rnd);
    st.seenEv = [...(st.seenEv || []), k];
    st.lastEv = st.night;
    return k;
  }
  function resolveDawn(st, id, k, rnd = Math.random, deck) {
    const c = DAWN[id].ch[k];
    if (c.ok && !c.ok(st)) return { txt: _t('Impossible.') };
    const r = c.go(st, rnd, deck) || {};
    touch(st);
    return r;
  }
  const mutNight = n => n % 5 === 0;
  const mc = (st, m) => (st.muts || []).filter(x => x === m).length;
  // frénésie meurtrière : à partir de la nuit 4, chaque nuit multiplie les PV (et non plus les dégâts depuis la v131) des zombies par 1,08 (cumulatif :
  // +8 % nuit 4, +17 % nuit 5, +71 % nuit 10, +151 % nuit 15, +270 % nuit 20)
  const FRENZY_FROM = HP_FROM,
    FRENZY = HP_STEP;
  // frénésie meurtrière supprimée (v67) : la difficulté vient du nombre, des mutations et des brèches, pas d'un multiplicateur infini
  // v73 : la frénésie revient en douceur, intégrée aux PV (hpMult) et aux dégâts (dmgBonus) ; frenzy donne le bonus de PV en %
  const frenzy = st => Math.round((hpMult((st && st.night) || 1, st) - 1) * 100),
    frenzyMult = st => hpMult((st && st.night) || 1, st);
  // mutation = affixe : toutes les 5 nuits, une nouvelle mutation remplace la précédente (une seule à la fois)
  // mode test (v134) : départ à la nuit N avec ce qu'une vraie partie aurait accumulé : 1 relique et la mutation instable par nuit rouge passée, niveaux des survivants (N/6)
  function testProgress(st, N, rnd = Math.random) {
    st.night = N;
    let k = 0;
    for (let n = 1; n < N; n++)
      if (relicNight(n)) {
        const r = relicChoices(st, rnd);
        if (r.length) {
          addRelic(st, r[Math.floor(rnd() * r.length)]);
          k++;
        }
      }
    if (N > 5) mutate(st, rnd);
    st.testLv = Math.floor(N / 6);
    return k;
  }
  function mutate(st, rnd = Math.random) {
    const cur = (st.muts || [])[0],
      pool = Object.keys(MUTS).filter(m => m !== cur);
    const m = pool[Math.floor(rnd() * pool.length)];
    st.muts = [m];
    return m;
  }
  const zspd = (st, k) => {
    const s = ZT[k].spd;
    return s > 1 && !ZT[k].boss ? Math.max(1, s - mc(st, 'frenesie')) : s;
  };
  const CUREE_MAX = 2,
    RUSH_MAX = 40;
  const zdmg = (st, k) => ZT[k].dmg + (k === 'walk' || k === 'run' ? mc(st, 'enrage') : 0) + dmgBonus(st.night || 1);
  // dégâts réels d'un coup (v188, décision d'Amine) : la frénésie multiplie aussi les dégâts, comme les PV (+10 % par niveau).
  // Les fractions s'accumulent coup après coup pour chaque zombie (1 dégât à +50 % : un coup sur deux à 2).
  const fzHit = (st, z, d) => {
    if (d <= 0) return d;
    const m = frenzyMult(st);
    if (m <= 1) return d;
    const x = d * m + (z.fa || 0),
      w = Math.floor(x + 1e-9);
    z.fa = x - w;
    return w;
  };
  const zDmgAvg = (st, k) => (ZT[k].boss ? bossHit(st) : Math.round(zdmg(st, k) * frenzyMult(st) * 10) / 10); // le Colosse garde ses dégâts fixes (+2 toutes les 10 nuits) : sinon il raserait un mur d'un coup
  // le Colosse frappe une défense ou une unité : 10 dégâts à la nuit 10, +2 toutes les 10 nuits (il ne tue plus d'un coup, v85)
  const bossHit = st => 10 + 2 * Math.max(0, Math.floor((st.night || 10) / 10) - 1);
  function zhit(st, z) {
    return fzHit(st, z, zdmg(st, z.k));
  }
  const shopCost = (st, k) =>
    (k === 'store' && men(st, 4) ? 5 : 0) -
    (k === 'upgrade' && hasR(st, 'troc') ? 10 : 0) +
    SHOP[k].cost +
    (SHOP[k].more || 0) * Object.keys(st.upg || {}).length;
  // rareté : les cartes puissantes sortent rarement à l'aube et au troc
  const RARITY = {
    com: { n: _t('Commune'), w: 67 },
    rare: { n: _t('Rare'), w: 27 },
    epic: { n: _t('Épique'), w: 6 },
    leg: { n: _t('Légendaire'), w: 0 },
  };
  const RAR = {};
  'bar fen sand gun axe dog cop med trap fire wire smoke bait food rep'.split(' ').forEach(t => (RAR[t] = 'com'));
  'car tire snp xbow flame butch monk radio mech mine spike kit flare roadmap'
    .split(' ')
    .forEach(t => (RAR[t] = 'rare'));
  // v437 (Amine) : 9 légendaires seulement, les 7 chefs + Pluie de caisses et Terre brûlée ; les 6 autres cartes de victoire passent épiques
  'v_heli v_napalm'.split(' ').forEach(t => (RAR[t] = 'leg'));
  'v_hmg v_radio v_medic v_sniper v_mines v_apc'.split(' ').forEach(t => (RAR[t] = 'epic'));
  'door sht mg molo siren lead solar gas dyn coffee rush'.split(' ').forEach(t => (RAR[t] = 'epic'));
  'grenade shot patch'.split(' ').forEach(t => (RAR[t] = 'com'));
  'k9 barrier clay firetrap net hunter pitch scare turret modwall market amb doc nailer ranger'
    .split(' ')
    .forEach(t => (RAR[t] = 'com'));
  'riot mortar sentry bunker pharma priest brasero bear dogs workshop carp napalm orderly'
    .split(' ')
    .forEach(t => (RAR[t] = 'rare'));
  'swat hospital tesla air rocket'.split(' ').forEach(t => (RAR[t] = 'epic'));
  'gear bandage torch trench glass supply jerry rest talkie noise palis'.split(' ').forEach(t => (RAR[t] = 'com'));
  'binoc medkit pills tape tower pump flood gate gabion log pit rocks airdrop storm'
    .split(' ')
    .forEach(t => (RAR[t] = 'rare'));
  'keys radioop bomber'.split(' ').forEach(t => (RAR[t] = 'epic'));
  'welder fieldnurse'.split(' ').forEach(t => (RAR[t] = 'com'));
  'handler genmech'.split(' ').forEach(t => (RAR[t] = 'rare'));
  RAR.assassin = 'epic';
  RAR.shell = 'rare';
  'rempart coupsif'.split(' ').forEach(t => (RAR[t] = 'com'));
  'bielle hirond veuve fourgon draisine billets'.split(' ').forEach(t => (RAR[t] = 'rare'));
  'aiguille nid'.split(' ').forEach(t => (RAR[t] = 'epic'));
  KEYS.filter(t => U[t].chief).forEach(t => (RAR[t] = 'leg'));
  'molotov horn'.split(' ').forEach(t => (RAR[t] = 'rare'));
  'rangers sauteur wagon'.split(' ').forEach(t => (RAR[t] = 'com'));
  'skater ruban blade'.split(' ').forEach(t => (RAR[t] = 'rare'));
  'marabout ronin'.split(' ').forEach(t => (RAR[t] = 'epic'));
  'hertz redsmoke laughdog shell2'.split(' ').forEach(t => (RAR[t] = 'rare'));
  RAR.mutagen = 'epic';
  RAR.hydrant = 'com';
  RAR.oil = 'com';
  RAR.extinct = 'rare';
  const SIDES = [_t('le nord'), _t('le sud'), _t('l’ouest'), _t('l’est')];
  const rc = i => [Math.floor(i / N), i % N],
    idx = (r, c) => r * N + c;
  const isEdge = i => {
    const [r, c] = rc(i);
    return r === 0 || r === N - 1 || c === 0 || c === N - 1;
  };
  // portée : au contact (1), les 8 cases autour ; au-delà, un losange (on compte les pas en ligne droite), plus étroit qu'un carré
  const manh = (a, b) => {
    const [ar, ac] = rc(a),
      [br, bc] = rc(b);
    return Math.abs(ar - br) + Math.abs(ac - bc);
  };
  const inRange = (p, i, r) => (r <= 1 ? cheb(p, i) <= 1 : manh(p, i) <= r);
  const cheb = (a, b) => {
    const [ar, ac] = rc(a),
      [br, bc] = rc(b);
    return Math.max(Math.abs(ar - br), Math.abs(ac - bc));
  };
  const around = i => {
    const [r, c] = rc(i),
      o = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const R = r + dr,
          K = c + dc;
        if (R >= 0 && R < N && K >= 0 && K < N) o.push(idx(R, K));
      }
    return o;
  };
  // les routes : les zombies sortent de la forêt uniquement par les 4 routes (le milieu de chaque bord).
  // Le reste du bord est la forêt : les zombies ne peuvent pas y marcher, ils doivent passer par l'intérieur.
  const ROADS = [idx(0, MID), idx(N - 1, MID), idx(MID, 0), idx(MID, N - 1)];
  const isForest = i => isEdge(i) && !ROADS.includes(i);
  const EDGES = ROADS.slice();
  const INNER = [...Array(N * N).keys()].filter(i => !isEdge(i) && i !== C);
  const sideOf = i => {
    const [r, c] = rc(i);
    return r === 0 ? 0 : r === N - 1 ? 1 : c === 0 ? 2 : 3;
  };
  // les pas possibles vers la cible (la maison par défaut), du préféré au moins préféré.
  // Chaque zombie a un style de marche (z.style) : 0 réduit d'abord l'écart en ligne, 1 l'écart en colonne, 2 coupe en diagonale.
  // Tous ces pas rapprochent de la cible ; les zombies arrivent ainsi de tous les côtés et par les 8 cases autour de l'abri.
  function moves(p, t = C, style = 0) {
    const [r, c] = rc(p),
      [tr, tc] = rc(t),
      sr = Math.sign(tr - r),
      sc = Math.sign(tc - c),
      ar = Math.abs(tr - r),
      ac = Math.abs(tc - c);
    const row = sr ? idx(r + sr, c) : -1,
      col = sc ? idx(r, c + sc) : -1,
      diag = sr && sc ? idx(r + sr, c + sc) : -1;
    const order =
      style === 2
        ? [diag, ar >= ac ? row : col, ar >= ac ? col : row]
        : style === 1
          ? [ac >= ar ? col : row, diag, ac >= ar ? row : col]
          : [ar >= ac ? row : col, diag, ar >= ac ? col : row];
    return order.filter((m, k) => m >= 0 && order.indexOf(m) === k);
  }
  const next = (p, t, style) => moves(p, t, style)[0];
  // pas d'un boss : en ligne droite, sans entrer dans la forêt
  const bossStep = (p, t, style) => {
    const m = moves(p, t, style);
    // cible au bord (ex. un bruit lancé sur la forêt) : il rentre vers la maison plutôt que de longer la forêt
    return m.find(j => !isForest(j)) ?? moves(p, C, style).find(j => !isForest(j)) ?? m[0];
  };
  /* ---------- chemins des zombies ----------
    Chaque tour, une carte des distances jusqu'à la cible (l'abri ou un leurre) est calculée pour toute la carte.
    Entrer sur une case libre coûte 1 ; une case occupée par un obstacle coûte en plus ses PV (pour un rempart, les PV de tout le rempart).
    Les zombies contournent donc tant que le détour est plus court que de casser, sinon ils attaquent le point le plus faible.
    En diagonale, on ne passe pas entre deux obstacles. Les rampants passent sous les murs. Le Colosse, lui, fonce tout droit. */
  // mode : 'crawl' (rampant : passe sous les murs), 'sap' (sapeur : les murs ne l'arrêtent pas, il fonce dedans) ou rien
  function blockCosts(st, t, crawl) {
    const bc = new Array(N * N).fill(0),
      gs = {};
    for (let j = 0; j < N * N; j++) {
      if (j === t) continue;
      if (j === C) {
        bc[j] = 999;
        continue;
      }
      const v = st.grid[j];
      if (!v || !U[v.t].block) continue;
      if (U[v.t].cat === 'wall') {
        if (crawl === 'crawl') continue;
        if (crawl === 'sap') {
          bc[j] = 1;
          continue;
        }
        if (gs[j] === undefined) {
          const g = wallGroup(st, j),
            sum = g.reduce((a, k) => a + Math.max(1, st.grid[k].hp), 0);
          g.forEach(k => (gs[k] = sum));
        }
        bc[j] = gs[j];
      } else bc[j] = Math.max(1, v.hp);
    }
    return bc;
  }
  const diagOK = (a, b, bc) => {
    const [ra, ca] = rc(a),
      [rb, cb] = rc(b);
    return ra === rb || ca === cb || !(bc[idx(ra, cb)] > 0 && bc[idx(rb, ca)] > 0);
  };
  function field(st, t, crawl) {
    const key = t + (crawl || ''),
      cache = st._df || (st._df = {});
    if (cache[key]) return cache[key];
    const bc = blockCosts(st, t, crawl),
      D = new Array(N * N).fill(Infinity),
      done = new Array(N * N).fill(false);
    D[t] = 0;
    for (;;) {
      let u = -1,
        b = Infinity;
      for (let j = 0; j < N * N; j++)
        if (!done[j] && D[j] < b) {
          b = D[j];
          u = j;
        }
      if (u < 0) break;
      done[u] = true;
      for (const x of around(u)) {
        if (done[x] || isForest(x) || !diagOK(x, u, bc)) continue;
        const nd = D[u] + 1 + bc[u];
        if (nd < D[x]) D[x] = nd;
      }
    }
    return (cache[key] = { D, bc });
  }
  // le pas suivant d'un zombie : la case voisine qui minimise (coût d'entrée + distance restante) ; à égalité, son style de marche décide
  const zmode = T => (T.crawl ? 'crawl' : T.sap ? 'sap' : '');
  // explosion du sapeur : les unités (et les zombies) autour prennent des dégâts
  const STONE_SAP = 5; // v276 : un mur en pierre ne perd que 5 PV face à un Sapeur
  const MEDITATION_MAX = 3; // v358 : bonus de Méditation du Moine plafonné
  // v421 : en mode infini (après la nuit 30), les bonus du joueur n'ont plus de plafond : il peut casser le jeu
  const sansPlafond = st => st.night > WIN_NIGHT;
  const SAP_WALL = 8, // v358 : 15 avant, un mur ordinaire encaisse maintenant un Sapeur
    SAP_AROUND = 3;
  // v358 : une unité en diagonale de l'explosion est à l'abri si l'une des deux cases entre elles porte un mur
  function abriteParUnMur(st, pos, j) {
    const r = Math.floor(pos / N),
      c = pos % N,
      rj = Math.floor(j / N),
      cj = j % N;
    if (r === rj || c === cj) return false;
    return [r * N + cj, rj * N + c].some(k => wallAt(st, k));
  }
  function sapBlast(st, pos, ev) {
    around(pos)
      .concat(pos)
      .forEach(j => {
        const u = st.grid[j];
        if (u && U[u.t].block && (isWallU(u) || !abriteParUnMur(st, pos, j))) {
          if (murTient(st, u)) return;
          ouch(st, u, SAP_AROUND, u.hp);
          u.hp -= SAP_AROUND;
          ev.push({ i: j, txt: '−' + SAP_AROUND, k: 'bite' });
          if (u.hp <= 0) lose(st, j, u, ev);
        }
      });
    st.z.filter(o => o.hp > 0 && cheb(o.pos, pos) <= 1).forEach(o => hit(st, o, SAP_AROUND, ev, -1, 1));
    if (cheb(pos, C) <= 1) {
      st.shelter -= 1;
      ev.push({ i: C, txt: '−1', k: 'bite' });
    }
    ev.push({ i: pos, k: 'boom' });
  }
  function pathStep(st, p, t, crawl, style) {
    const { D, bc } = field(st, t, crawl),
      pref = moves(p, t, style);
    let best = -1,
      bv = Infinity;
    const cand = [...pref, ...around(p).filter(j => !pref.includes(j))];
    for (const j of cand) {
      if (isForest(j) || !diagOK(p, j, bc)) continue;
      const v = 1 + bc[j] + D[j];
      if (v < bv - 1e-9) {
        bv = v;
        best = j;
      }
    }
    return best < 0 ? pref[0] : best;
  }
  // v166 : couloirs de mort (affichage seulement) : les cases du chemin probable des zombies couvertes par au moins 2 unités qui attaquent
  // min : nombre d'unités minimum qui couvrent une case pour qu'elle soit retenue (0 : toutes les cases du chemin, pour repérer les trous)
  function killZones(st, min = 2) {
    const sv = st._df,
      path = new Set(),
      edges = st.side >= 0 ? EDGES.filter(i => sideOf(i) === st.side) : EDGES;
    st._df = {};
    try {
      for (const r of edges) {
        let p = r;
        for (let k = 0; k < N * N && p !== C && p >= 0; k++) {
          const u = st.grid[p];
          if (!isEdge(p) && !(u && U[u.t].block)) path.add(p);
          const n = pathStep(st, p, C, '', 0);
          if (n === p) break;
          p = n;
        }
      }
    } finally {
      st._df = sv || {};
    }
    const atk = [];
    st.grid.forEach((u, i) => {
      if (!u || !U[u.t] || U[u.t].cat === 'wall' || U[u.t].cat === 'trap') return;
      const D = stat(st, u.t);
      if (D.dmg > 0) atk.push([i, D.rng || 1]);
    });
    const out = {};
    for (const j of path) {
      let n = 0;
      for (const [i, r] of atk) if (i !== j && inRange(j, i, r)) n++;
      if (n >= min) out[j] = n;
    }
    return out;
  }
  // un pas en s'éloignant de la maison (recul)
  // (jamais dans la forêt : contre la lisière, le zombie reste sur place)
  function back(p) {
    let [r, c] = rc(p);
    const dr = r - MID,
      dc = c - MID;
    if (Math.abs(dr) >= Math.abs(dc)) r += Math.sign(dr);
    else c += Math.sign(dc);
    const b = idx(Math.max(0, Math.min(N - 1, r)), Math.max(0, Math.min(N - 1, c)));
    return isForest(b) ? p : b;
  }
  function shuffle(a, rnd = Math.random) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- état d'une partie ---------- */
  // v181 : les cartes spéciales existent dans U, RAR et COST sans apparaître dans les listes (propriétés non énumérables)
  KEYS.forEach(t =>
    ED_IDS.forEach(e => {
      if (!edOk(t, e)) return;
      const k = t + '~' + e,
        hide = (o, v) =>
          Object.defineProperty(o, k, { value: v, enumerable: false, configurable: true, writable: true });
      hide(U, { ...U[t], base: t, ed: e });
      if (RAR[t]) hide(RAR, RAR[t]);
      if (COST[t] != null) hide(COST, COST[t]);
    }),
  );
  const edCards = t => ED_IDS.filter(e => edOk(t, e)).map(e => t + '~' + e);
  /* v439 (décision d’Amine, 19/12/2026) : plus de choix du survivant ni du lieu. Toute partie se joue avec « Le survivant »
    à « La maison des bois », sans bonus ni malus ; ch et pl restent dans la signature pour les appels existants. */
  function newState(ch, pl, rnd = Math.random, pool) {
    const st = {
      grid: Array(N * N).fill(null),
      shelter: MAXS,
      maxS: MAXS,
      place: 'bois',
      pool: pool || KEYS.slice(),
      night: 1,
      event: EVENTS[0],
      z: [],
      pending: [],
      tick: 0,
      zid: 0,
      kills: 0,
      scrap: 0,
      relics: [],
      upg: {},
      muts: [],
      energy: ENERGY,
      moved: 0,
      bench: [],
      side: -1,
      char: 'surv',
    };
    return st;
  }
  const maxS = st => st.maxS || MAXS;
  // un seul lieu depuis la v439 (nom affiché seulement)
  const PLACES = {
    bois: { n: _t('La maison des bois'), d: _t('Le lieu d’origine. Ni bonus, ni malus.') },
  };
  // progression entre les parties : cartes débloquées selon le total de nuits survécues
  const UNLOCK = { cards: {} };
  /* démo publique (v153) : réglage activé seulement dans la version démo envoyée sur itch.io (Z.setDemo).
    Elle s'arrête après la nuit DEMO_N (le Colosse), sans carte épique, légendaire ni de chef. */
  let DEMO = 0;
  const DEMO_N = 10;
  const setDemo = v => {
      DEMO = v ? 1 : 0;
    },
    isDemo = () => !!DEMO;
  const demoOk = t => !DEMO || (!!U[t] && RAR[t] !== 'epic' && RAR[t] !== 'leg' && !U[t].chief);
  function unlocks(meta) {
    const m = meta || {};
    return {
      pool: (m.cards && m.cards.length ? m.cards : STARTER_CARDS).filter(k => U[k] && demoOk(k)),
    };
  }
  /* ---------- collection et deck (entre les parties) ----------
    La collection : les types de cartes débloqués, pour toujours. On en débloque avec les points de survie gagnés en fin de partie.
    Le deck : préparé avant la partie, 20 à 30 cartes, avec un nombre limité d'exemplaires selon la rareté. */
  const DECK_MIN = 20,
    DECK_MAX = 30,
    COPY_MAX = { com: 3, rare: 2, epic: 1, leg: 1 };
  const CARD_PRICE = { com: 20, rare: 45, epic: 90, leg: 130 }; // v150 : +30 % environ, car chaque partie offre aussi des cartes
  /* v150 : cartes offertes en fin de partie (hors défi du jour). 5 nuits survécues ou plus : 1 carte à choisir parmi 3 ;
    10 ou plus : 2 parmi 3 ; 20 ou plus : les 3. Tirées parmi les cartes achetables pas encore débloquées. */
  const giftCount = n => (n >= 20 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0);
  function giftOffer(cards, r) {
    const own = new Set(cards && cards.length ? cards : STARTER_CARDS),
      R = r || Math.random;
    const pool = KEYS.filter(k => !own.has(k) && U[k].vic == null && CARD_PRICE[RAR[k]] && demoOk(k) && !aDefi(k)),
      out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
    return out;
  }
  /* v421 : défis de déblocage des épiques et légendaires (données DEFIS, data-partie.js). Une carte à défi ne
    s'achète pas et n'est pas offerte en fin de partie : elle se gagne quand son défi est réussi.
    `extra` vient de l'interface : coup (record de zombies tués d'un coup dans la partie), nuit (zombies tués cette nuit),
    boss (au moins un boss tué dans la partie). */
  const aDefi = t => !!DEFIS[t];
  function defiProgres(st, t, extra = {}) {
    const d = DEFIS[t];
    if (!d || !st) return 0;
    const [genre, p] = d,
      lignes = Object.values(st.mtR || {}),
      somme = (f, k) => lignes.reduce((n, r) => n + (U[r.t] && f(r.t) ? r[k] || 0 : 0), 0),
      grille = st.grid.filter(Boolean);
    switch (genre) {
      case 'nuits':
        return st.shelter > 0 ? st.night : st.night - 1;
      case 'tuesGroupe':
        // les brûlures ont leur propre ligne (x_burn), sans carte
        return (
          somme(x => duGroupe(x, p), 'kills') +
          (p === 'feu' ? lignes.reduce((n, r) => n + (r.t === 'x_burn' ? r.kills || 0 : 0), 0) : 0)
        );
      case 'tuesCat':
        return somme(x => U[x].cat === p, 'kills');
      case 'soins':
        return somme(() => true, 'hg');
      case 'groupe':
        return grille.filter(u => duGroupe(u.t, p)).length;
      case 'heros':
        return Math.max(0, ...lignes.filter(r => U[r.t] && isUnit(r.t)).map(r => r.kills || 0));
      case 'fusion':
        return grille.some(u => (u.gold || 0) >= 1) ? 1 : 0;
      case 'reliques':
        return (st.relics || []).length;
      case 'ferraille':
        return st.scrap || 0;
      case 'coup':
        return extra.coup || 0;
      case 'nuit':
        return extra.nuit || 0;
      case 'boss':
        return extra.boss ? 1 : 0;
    }
    return 0;
  }
  // les cartes à défi pas encore débloquées dont le défi est réussi dans la partie `st`
  const defisReussis = (st, owned, extra) =>
    Object.keys(DEFIS).filter(
      t => U[t] && !(owned || []).includes(t) && demoOk(t) && defiProgres(st, t, extra) >= DEFIS[t][2],
    );
  const STARTER_CARDS =
    'bar car fen sand gun snp axe dog cop med trap fire hydrant mine wire spike food rep grenade shot patch'.split(' ');
  const STARTER_DECK = [
    'bar',
    'bar',
    'bar',
    'fen',
    'car',
    'gun',
    'gun',
    'gun',
    'snp',
    'axe',
    'axe',
    'dog',
    'med',
    'trap',
    'trap',
    'mine',
    'food',
    'rep',
    'grenade',
    'grenade',
  ];
  // v389 : une carte Poste est unique (1 exemplaire par deck) : elle s'installe une fois pour toutes sur l'abri
  const copyMax = t => (U[t] && U[t].cat === 'post' ? 1 : COPY_MAX[RAR[t] || 'com']);
  const runPoints = (nights, kills) => nights * 10 + Math.floor(kills / 4);
  // ferraille d'un zombie tué : 15 pour le Colosse, 1 sinon ; en Menace 4, un zombie ordinaire sur deux seulement en rapporte
  // v181 : un zombie tué par une unité. Compte pour la Dorée (500 victimes par type, toutes parties) ; Holographique : +1 ferraille ; Ensanglantée : +1 PV
  function edKill(st, u) {
    if (!u || !isUnit(u.t)) return;
    if (!U[u.t].evo) (st.edK = st.edK || {})[u.t] = (st.edK[u.t] || 0) + 1;
    if (u.ed === 'holo') st.scrap += 1;
    if (u.ed === 'sang' && u.hp > 0) cure(st, u, 1, u);
  }
  function killScrap(st, boss) {
    let v = boss ? 15 : 1;
    if (!boss && men(st, 4)) {
      st.kacc = (st.kacc || 0) + 1;
      v = st.kacc % 2;
    }
    if (hasR(st, 'appat')) {
      st.bacc = (st.bacc || 0) + v * 0.5;
      const x = Math.floor(st.bacc);
      st.bacc -= x;
      v += x;
    }
    return v;
  }
  // victoire (v116) : survivre à la nuit 30 (le Colosse final) ; on peut ensuite partir (victoire) ou rester (infini)
  const VICTORY_CARDS = Object.keys(U)
    .filter(t => U[t].vic != null)
    .sort((a, b) => U[a].vic - U[b].vic);
  const WIN_NIGHT = 30,
    winPoints = m => 100 + 50 * m;
  const MENACE_MAX = 10;
  // à appeler juste après newState : applique les règles de départ de la Menace choisie
  function applyMenace(st, m, rnd = Math.random) {
    st.menace = Math.max(0, Math.min(MENACE_MAX, m | 0));
    if (men(st, 2)) st.energy = Math.min(st.energy, ENERGY - 1);
    if (men(st, 5) && !(st.muts || []).length) mutate(st, rnd);
    if (men(st, 10)) {
      st.maxS = Math.max(1, (st.maxS || MAXS) - 3);
      st.shelter = Math.min(st.shelter, st.maxS);
    }
    return st;
  }
  function deckError(deck, owned) {
    if (deck.length < DECK_MIN) return _t`Il faut au moins ${DECK_MIN} cartes (${deck.length} pour l’instant).`;
    if (deck.length > DECK_MAX) return _t`${DECK_MAX} cartes au maximum.`;
    // v181 : une carte spéciale compte dans la limite d'exemplaires de sa carte ; 1 seule spéciale par carte, ED_MAX par deck
    const c = {},
      sp = {};
    let ns = 0;
    for (const t of deck) {
      if (!U[t]) return _t`Carte inconnue.`;
      const b = baseOf(t);
      c[b] = (c[b] || 0) + 1;
      if (owned && !owned.includes(t)) return _t`${U[t].n} n’est pas dans ta collection.`;
      if (c[b] > copyMax(b)) return _t`${U[b].n} : ${copyMax(b)} exemplaire(s) au maximum.`;
      if (U[t].ed) {
        if (sp[b]) return _t`${U[b].n} : une seule carte spéciale par carte.`;
        sp[b] = 1;
        if (++ns > ED_MAX) return _t`${ED_MAX} cartes spéciales au maximum.`;
      }
    }
    return '';
  }
  function newDay(st, rnd, offer) {
    st.night++;
    (st.bench || []).forEach(u => {
      if (u.koUntil && st.night > u.koUntil) {
        delete u.koUntil;
        u.hp = maxHp(st, u);
      }
    });
    st.charges = {};
    st.energy = ENERGY + (st.nextE || 0) + (hasR(st, 'pacte') ? 1 : 0) + (hasR(st, 'fanion') ? 1 : 0);
    st.freeCard = 0;
    st.nextE = 0;
    st.moved = 0;
    st.rushT = 0;
    if (st.test) st.energy = 99;
    if (offer) {
      st.event = EVENTS.find(e => e.id === offer.event) || EVENTS[0];
      st.tier = offer.tier;
    } else {
      st.event = rnd() < 0.2 ? EVENTS[0] : EVENTS[1 + Math.floor(rnd() * (EVENTS.length - 1))];
      st.tier = 'base';
    }
    if (tutoOn(st)) {
      st.event = EVENTS[0];
      st.tier = 'base';
    }
  }
  const has = (st, t) => st.grid.some(u => u && u.t === t) || abriOn(st, t);
  // v406 : Pluie de caisses, la prochaine carte jouée du jour est gratuite (pas une pose répétée de la même carte)
  const costOf = (st, t) => (st && st.freeCard ? 0 : cost(t));
  const canPay = (st, t) => costOf(st, t) <= (st.energy ?? ENERGY);
  const drawCount = st =>
    5 + (has(st, 'radio') ? 1 : 0) + (has(st, 'teacher') ? 1 : 0) + (st.relics.includes('sac') ? 1 : 0);

  /* ---------- améliorations et reliques : statistiques réelles d'une carte ---------- */
  const TRAPF = ['trap', 'mine', 'spike', 'gas', 'dyn'];
  function upgDesc(t) {
    const b = U[t];
    if (b.dmg) return _t('+1 dégât');
    if (TRAPF.some(k => b[k])) return _t('+2 dégâts');
    if (b.burn) return _t('+1 dégât de feu');
    if (b.smoke || b.bait) return _t('+1 tour');
    if (b.wire) return _t('+1 dégât');
    if (b.cat === 'wall') return _t('+4 PV');
    if (b.buff) return _t('+1 au bonus');
    if (b.heal) return _t('soigne 2 PV');
    if (b.gain) return _t('+2 PV soignés');
    if (b.cat === 'help' || b.cat === 'post') return _t('+2 PV');
    return null;
  }
  const UPGRADABLE = KEYS.filter(upgDesc);
  const cache = new WeakMap();
  const touch = st => cache.delete(st);
  function stat(st, t) {
    const b = U[t];
    if (b && b.ed) {
      const d = { ...stat(st, b.base), base: b.base, ed: b.ed };
      if (b.ed === 'dor' && d.dmg) d.dmg++;
      if (b.ed === 'arm' && d.hp) d.hp = Math.ceil(d.hp * 1.5);
      return d;
    }
    if (!st) return b;
    const R = st.relics || [],
      up = st.upg && st.upg[t];
    if (!up && !R.length) return b;
    let m = cache.get(st);
    if (!m) {
      m = {};
      cache.set(st, m);
    }
    if (m[t]) return m[t];
    const d = { ...b };
    if (up) {
      d.n = b.n + '+';
      d.up = 1;
      if (b.dmg) d.dmg++;
      else if (TRAPF.some(k => b[k]))
        TRAPF.forEach(k => {
          if (b[k]) d[k] += 2;
        });
      else if (b.burn) d.burn++;
      else if (b.smoke) d.smoke++;
      else if (b.bait) d.bait++;
      else if (b.wire) d.wire++;
      else if (b.cat === 'wall') d.hp += 4;
      else if (b.buff) d.buff++;
      else if (b.heal) d.heal++;
      else if (b.gain) d.gain += 2;
      else if (b.cat === 'help' || b.cat === 'post') d.hp += 2;
    }
    if (R.includes('lunette') && b.cat === 'shoot') d.rng++;
    if (R.includes('pieges'))
      TRAPF.forEach(k => {
        if (b[k]) d[k] += 2;
      });
    if (R.includes('clous') && b.cat === 'wall') d.hp += 3;
    if (R.includes('rage') && b.cat === 'melee') d.dmg++;
    if (R.includes('sifflet') && DOGS.includes(t)) {
      d.hp = (d.hp || 0) + 2;
      if (d.dmg) d.dmg++;
    }
    return (m[t] = d);
  }
  function upgrade(st, t) {
    st.upg[t] = 1;
    touch(st);
  }
  function addRelic(st, r) {
    if (!st.relics.includes(r)) {
      st.relics.push(r);
      if (r === 'plan') {
        st.maxS = maxS(st) + 3;
        st.shelter += 3;
      }
    }
    touch(st);
  }
  function relicChoices(st, rnd = Math.random, n = 3) {
    return shuffle(
      Object.keys(RELICS).filter(r => !st.relics.includes(r) && relicOpen(st, r)),
      rnd,
    ).slice(0, n);
  }
  function draftChoices(rnd = Math.random, n = 3, pool = KEYS) {
    const out = [];
    while (out.length < n) {
      let r = rnd() * 100,
        rr = 'com';
      for (const k in RARITY) {
        if (r < RARITY[k].w) {
          rr = k;
          break;
        }
        r -= RARITY[k].w;
      }
      const cand = pool.filter(t => RAR[t] === rr && !out.includes(t));
      if (cand.length) out.push(cand[Math.floor(rnd() * cand.length)]);
      else if (!pool.some(t => !out.includes(t))) break;
    }
    return out;
  }
  /* ---------- mode Survie (v364) : le deck se construit pendant la partie ----------
    On part d'un petit kit tiré de son deck ; à chaque aube, 1 carte parmi 3 de toute la collection rejoint le deck.
    Verrous de puissance : exemplaires limités par rareté pour tout le deck, rareté selon la nuit, plafond d'épiques,
    chefs proposés seulement après une nuit de boss. */
  const SURVIE = {
    kit: 12, // cartes du kit de départ
    kitRare: 2, // rares au plus dans le kit
    pass: 4, // ferraille si on ne prend rien
    drawMin: 1, // nouvelles cartes piochées chaque matin, au moins (la main se garde) : 2 en v369, 1 depuis la v370
    handMax: 7, // v369 : cartes en main au plus
    spareUnits: 1, // unités en plus de la limite du plateau : au-delà, l'unité devient une chance par carte
    unitChance: 0.3, // v373 : plateau plein, chaque carte de l'aube a cette chance d'être une unité (pour remplacer une unité faible)
    unitPity: 2, // v373 : après ce nombre d'aubes sans unité, la suivante en propose une à coup sûr
    // poids des raretés [commune, rare, épique] à partir de la nuit indiquée
    rarity: [
      { from: 21, w: [5, 45, 50] },
      { from: 10, w: [15, 50, 35] },
      { from: 6, w: [55, 35, 10] },
      { from: 1, w: [75, 25, 0] },
    ],
  };
  // épiques au plus : 1, puis 2 à la nuit 10, puis +1 toutes les 4 nuits (7 à la nuit 30)
  const survieEpicCap = night => ((night || 1) < 10 ? 1 : 2 + Math.floor(((night || 1) - 10) / 4));
  const isChief = t => !!(U[t] && U[t].chief);
  // le kit de départ (v366 : sans doublons) : 12 cartes toutes différentes, sauf un mur à tracer en 2 exemplaires pour se défendre ;
  // communes du deck, 2 rares au plus, 1 carte de victoire au plus, ni épique ni chef, 6 unités au plus ;
  // un Tank, un Soin et un DPS d'abord s'il y en a, puis les autres cartes dans l'ordre du deck, complété par les cartes de base
  function survieKit(deck) {
    const kit = [],
      maxUnits = 5 + SURVIE.spareUnits;
    let rares = 0,
      vic = 0,
      wall2 = null; // le mur qui a droit à 2 exemplaires
    const copies = t => kit.filter(x => baseOf(x) === baseOf(t)).length;
    const units = () => kit.filter(t => isUnit(baseOf(t))).length;
    // une carte peut-elle entrer dans le kit ?
    const fits = t => {
      const b = baseOf(t),
        r = RAR[b] || 'com';
      if (!U[b] || kit.length >= SURVIE.kit) return false;
      if (U[b].vic != null) return vic < 1;
      if (r === 'epic' || r === 'leg' || isChief(b)) return false;
      if (r === 'rare' && rares >= SURVIE.kitRare) return false;
      if (isUnit(b) && units() >= maxUnits) return false;
      const n = copies(t);
      return n === 0 || (n === 1 && isTrace(b) && (wall2 === null || wall2 === b));
    };
    const add = t => {
      const b = baseOf(t);
      if (copies(t) === 1) wall2 = b;
      if (U[b].vic != null) vic++;
      else if (RAR[b] === 'rare') rares++;
      kit.push(t);
    };
    const src = (deck || []).slice();
    for (const role of ['tank', 'heal', 'dps']) {
      const t = src.find(x => roleOf(x) === role && fits(x));
      if (t) add(t);
    }
    for (const t of src) if (fits(t)) add(t);
    for (const t of STARTER_DECK.concat(STARTER_CARDS)) if (fits(t)) add(t);
    return kit;
  }
  /* v368 : le deck du mode Survie (seul mode). Chaque carte débloquée a un état : titulaire (les 12 cartes du départ),
    aube (proposable à l'aube, état par défaut) ou bannie (jamais proposée). L'aube garde au moins 30 cartes
    (moins si la collection est trop petite pour en avoir autant). */
  const SV_TIT = 12,
    SV_AUBE_MIN = 30;
  // les cartes de la collection utilisables : cartes de base, ni évolution ni édition spéciale
  const svOwned = owned => [...new Set((owned || []).map(baseOf))].filter(t => U[t] && !U[t].evo && demoOk(t));
  const svAube = (owned, tit, ban) => svOwned(owned).filter(t => !tit.includes(t) && !ban.includes(t));
  const svAubeMin = owned => Math.min(SV_AUBE_MIN, Math.max(0, svOwned(owned).length - SV_TIT));
  // pourquoi une carte ne peut pas devenir titulaire ('' si elle le peut) : mêmes règles que le kit de départ
  function svTitWhy(tit, t) {
    const b = baseOf(t),
      r = RAR[b] || 'com';
    if (!U[b]) return _t('Carte inconnue.');
    if (tit.length >= SV_TIT) return _t`${SV_TIT} titulaires au maximum.`;
    if (U[b].vic != null)
      return tit.some(x => U[x].vic != null) ? _t('Une seule carte de victoire parmi les titulaires.') : '';
    if (r === 'epic' || r === 'leg' || isChief(b)) return _t('Ni épique ni chef parmi les titulaires.');
    if (r === 'rare' && tit.filter(x => RAR[x] === 'rare').length >= SURVIE.kitRare)
      return _t`${SURVIE.kitRare} rares au plus parmi les titulaires.`;
    if (isUnit(b) && tit.filter(x => isUnit(x)).length >= 5 + SURVIE.spareUnits)
      return _t`${5 + SURVIE.spareUnits} unités au plus parmi les titulaires.`;
    return '';
  }
  // le deck est-il prêt ? ('' si oui)
  function svError(owned, tit, ban) {
    if (tit.length !== SV_TIT) return _t`Choisis ${SV_TIT} titulaires (${tit.length} pour l’instant).`;
    const n = svAube(owned, tit, ban).length,
      min = svAubeMin(owned);
    if (n < min) return _t`Il faut au moins ${min} cartes pour l’aube (${n} pour l’instant).`;
    return '';
  }
  // titulaires par défaut : le kit tiré d'un deck, sans doublon, complété par les cartes de base de la collection
  function svDefault(deck, owned) {
    const own = svOwned(owned),
      tit = [];
    for (const t of survieKit(deck).map(baseOf).concat(STARTER_DECK, STARTER_CARDS, own))
      if (own.includes(t) && !tit.includes(t) && !svTitWhy(tit, t)) tit.push(t);
    return tit;
  }
  // les cartes que l'aube peut proposer : toute la collection sauf les bannies (les titulaires aussi, en 2ᵉ exemplaire)
  const svPool = (owned, ban) => svOwned(owned).filter(t => !ban.includes(t));
  // les 3 cartes de l'aube, chacune avec sa raison (why) : une qui va avec ton deck, une pour ce qui te manque,
  // et une 3ᵉ qui dépend du moment : trouvaille au début, évolution possible après la nuit 10, chef après un boss.
  // Après la nuit 10, les cartes proposées sont plus fortes (rares et épiques d'abord).
  function survieOffer(st, deck, rnd = Math.random) {
    const n = {};
    (deck || []).forEach(t => {
      const b = baseOf(t);
      n[b] = (n[b] || 0) + 1;
    });
    const night = st.night || 1,
      late = night >= 10,
      boss = night % 10 === 0;
    const epics = Object.keys(n).filter(t => RAR[t] === 'epic').length,
      epicOk = epics < survieEpicCap(night);
    const free = t => U[t] && !U[t].evo && U[t].vic == null && demoOk(t) && RAR[t] && (n[t] || 0) < copyMax(t);
    const pool = (st.pool || KEYS).filter(t => free(t) && (epicOk || RAR[t] !== 'epic'));
    const lie = t => liensDe(t, Object.keys(n));
    // assez d'unités (posées, en main ou en réserve) pour remplir le plateau, plus une de rechange :
    // plus d'unité proposée, sauf un chef après un boss ou une carte qui fait évoluer (deux unités n'en font plus qu'une)
    const units = (deck || []).filter(t => isUnit(baseOf(t))).length,
      unitsFull = units >= unitCap(st) + SURVIE.spareUnits;
    const normal = pool.filter(t => !isChief(t) && !(unitsFull && isUnit(t)));
    const w = SURVIE.rarity.find(x => night >= x.from).w;
    const rollRarity = () => {
      const r = rnd() * (w[0] + w[1] + (epicOk ? w[2] : 0));
      return r < w[0] ? 'com' : r < w[0] + w[1] ? 'rare' : 'epic';
    };
    const strong = t => !late || RAR[t] !== 'com';
    // v367 : les cartes proposées aux 2 dernières aubes sont évitées tant qu'il y a d'autres choix
    const recent = new Set(st.svRecent || []);
    const fresh = a => {
      const f = a.filter(t => !recent.has(t));
      return f.length ? f : a;
    };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const out = [],
      why = [];
    // choisit dans la liste en respectant la rareté tirée, puis en gardant les cartes fortes après la nuit 10
    const take = (list, reason) => {
      const left = fresh(list.filter(t => !out.includes(t))),
        rr = rollRarity();
      const c = [left.filter(t => RAR[t] === rr), left.filter(strong), left].find(a => a.length);
      if (!c) return false;
      out.push(pick(c));
      why.push(reason(out[out.length - 1]));
      return true;
    };
    // v373 : plateau plein, chaque carte a une chance d'être une unité, et une unité est garantie après quelques aubes sans
    const unitsAll = pool.filter(t => !isChief(t) && isUnit(t)),
      unitSlot = [0, 1, 2].map(() => unitsFull && rnd() < SURVIE.unitChance);
    if (unitsFull && unitsAll.length && (st.svNoUnit || 0) >= SURVIE.unitPity && !unitSlot.some(Boolean))
      unitSlot[Math.floor(rnd() * 3)] = true;
    // la liste d'un emplacement : ses unités (ou toutes les unités s'il n'y en a pas) si l'emplacement est tiré en unité
    const slotList = (k, keep) => {
      if (!unitSlot[k]) return normal.filter(keep);
      const u = unitsAll.filter(keep).filter(t => !out.includes(t));
      return u.length ? u : unitsAll;
    };
    // 1. une carte dont l'effet va avec une carte du deck
    take(
      slotList(0, t => lie(t).length > 0),
      t => (lie(t).length ? { k: 'lien', v: lie(t)[0] } : { k: 'any' }),
    );
    // 2. ce qui te manque : le rôle le moins présent, ou la catégorie hors unités la moins présente si le plateau est plein
    const roles = { tank: 0, heal: 0, dps: 0 };
    Object.keys(n).forEach(t => roleOf(t) && (roles[roleOf(t)] += n[t]));
    const role = Object.keys(roles).sort((a, b) => roles[a] - roles[b])[0];
    const catN = c => (deck || []).filter(t => U[baseOf(t)] && U[baseOf(t)].cat === c).length,
      cat = ['wall', 'trap', 'post', 'item', 'react'].sort((a, b) => catN(a) - catN(b))[0];
    if (unitSlot[1])
      take(
        slotList(1, t => roleOf(t) === role),
        t => (roleOf(t) === role ? { k: 'role', v: role } : { k: 'any' }),
      );
    else if (unitsFull)
      take(
        normal.filter(t => U[t].cat === cat),
        () => ({ k: 'cat', v: cat }),
      );
    else
      take(
        normal.filter(t => roleOf(t) === role),
        () => ({ k: 'role', v: role }),
      );
    // 3. chef après un boss, évolution possible après la nuit 10, sinon une trouvaille
    const chiefs = pool.filter(isChief);
    const evo = [];
    for (const k in EVO) {
      const [a, b] = EVO[k];
      if (n[a] && !n[b] && pool.includes(b) && !isChief(b)) evo.push([b, a]);
      if (n[b] && !n[a] && pool.includes(a) && !isChief(a)) evo.push([a, b]);
    }
    const evoNew = evo.filter(([t]) => !out.includes(t) && !recent.has(t));
    if (boss && chiefs.length && night > 0) {
      const best = fresh(chiefs.filter(t => lie(t).length));
      out.push(pick(best.length ? best : fresh(chiefs)));
      why.push({ k: 'chief' });
    } else if (late && evoNew.length) {
      const [t, with_] = pick(evoNew);
      out.push(t);
      why.push({ k: 'evo', v: with_ });
    } else
      take(
        slotList(2, () => true),
        () => ({ k: 'any' }),
      );
    // une liste vide (collection trop petite) se complète au hasard
    while (out.length < 3 && take(normal, () => ({ k: 'any' })));
    out.why = why;
    st.svNoUnit = out.some(t => isUnit(t)) ? 0 : (st.svNoUnit || 0) + 1;
    st.svRecent = out.concat(st.svRecent || []).slice(0, 6);
    return out;
  }
  // défi du jour (v151) : une seule nuit contre une horde tirée au sort, à la force d'une nuit 20 (PV et dégâts de frénésie),
  // mais réglée pour un deck de DAILY.picks cartes (survivants posés au niveau DAILY.lv, comme vers la nuit 20) tirées « 1 parmi 3 » dans toutes les cartes, sans limite d'énergie.
  // Tout vient de rnd (graine du jour) : tout le monde a la même horde et les mêmes tirages.
  const DAILY = { night: 20, picks: 8, scale: 0.5, lv: 4, score: { kill: 10, hp: 100, win: 1000 } };
  function dailyPlan(rnd = Math.random) {
    const pick = a => a[Math.floor(rnd() * a.length)];
    // v439 : survivant et lieu uniques, mais les deux tirages restent consommés pour que la graine du jour donne la même horde
    rnd();
    rnd();
    const ch = 'surv',
      pl = 'bois',
      event = rnd() < 0.4 ? 'calme' : pick(EVENTS.slice(1)).id,
      mut = rnd() < 0.7 ? pick(Object.keys(MUTS)) : null;
    const n = DAILY.night,
      norm = ZK.filter(k => !ZT[k].boss);
    let budget = DAILY.scale * norm.reduce((s, k) => s + waveCount(k, n) * ZT[k].hp, 0);
    const w = {};
    ZK.forEach(k => (w[k] = 0));
    const boss = rnd() < 0.35 ? pick(BOSSES) : null;
    if (boss) {
      w[boss] = 1;
      budget -= ZT[boss].hp * 3;
    }
    const types = shuffle(norm.slice(), rnd).slice(0, 3 + Math.floor(rnd() * 3)),
      wt = types.map(() => 1 + rnd() * 2),
      tw = wt.reduce((a, b) => a + b, 0);
    types.forEach((k, j) => (w[k] = Math.max(1, Math.round((budget * wt[j]) / tw / ZT[k].hp))));
    const offers = [],
      seen = [];
    for (let j = 0; j < DAILY.picks; j++) {
      const pool = KEYS.filter(t => !seen.includes(t)),
        o = draftChoices(rnd, 3, pool.length >= 3 ? pool : KEYS);
      seen.push(...o);
      offers.push(o);
    }
    return { night: n, ch, pl, event, mut, w, offers };
  }
  // la partie du défi : l'état de la nuit, le deck tiré, énergie illimitée et assez de place pour les 8 cartes
  function dailyState(plan, deck, rnd = Math.random) {
    const st = newState(plan.ch, plan.pl, rnd);
    st.night = plan.night;
    st.event = EVENTS.find(e => e.id === plan.event) || EVENTS[0];
    st.muts = plan.mut ? [plan.mut] : [];
    st.fixedW = { ...plan.w };
    st.oneNight = 1;
    st.energy = 99;
    st.testLv = DAILY.lv;
    st.capD = Math.max(0, deck.length - unitCap(st));
    return st;
  }
  // score du défi : zombies tués, plus un bonus de victoire et les PV restants de l'abri
  const dailyScore = (st, won) =>
    st.kills * DAILY.score.kill + (won ? DAILY.score.win + Math.max(0, st.shelter) * DAILY.score.hp : 0);
  // boutique (v111) : on paie pour l'ouvrir ; elle propose 5 objets (objets et réactions, jamais d'unité), même pas encore débloqués
  // absents du deck, chacun achetable une fois, plus des munitions anti-Colosse (AMMO_MAX au plus en ta possession)
  const STORE_N = 5,
    AMMO_COST = 20,
    STORE_PRICE = { com: 8, rare: 14, epic: 22, leg: 30 };
  const storePrice = t => STORE_PRICE[RAR[t] || 'com'];
  function storeOffer(st, deckTypes, rnd = Math.random) {
    const pool = KEYS.filter(
      t =>
        U[t] &&
        (U[t].cat === 'item' || U[t].cat === 'react') &&
        !U[t].antiboss &&
        !U[t].chief &&
        U[t].vic == null &&
        demoOk(t) &&
        !(deckTypes || []).includes(t),
    );
    return shuffle(pool.slice(), rnd).slice(0, STORE_N + (hasR(st, 'coffre') ? 1 : 0));
  }
  function buyStore(st, t) {
    const c = t === 'shell' ? AMMO_COST : storePrice(t);
    if (st.scrap < c) return false;
    st.scrap -= c;
    return true;
  }
  function pay(st, k) {
    const c = shopCost(st, k);
    if (st.scrap < c) return false;
    st.scrap -= c;
    if (k === 'heal') st.shelter = Math.min(maxS(st), st.shelter + 3);
    return true;
  }
  // munitions anti-Colosse : achetées au troc, tirées pendant la nuit sur le Colosse (ignorent l'armure)
  const AMMO_MAX = 2,
    AMMO_DMG = 30;
  const bossAlive = st => st.z.some(z => z.hp > 0 && ZT[z.k].boss && !isEdge(z.pos));
  const ammoDmg = z => 15 + Math.ceil(0.25 * z.max);
  function fireAmmo(st) {
    if (!(st.ammo > 0)) return null;
    const z = st.z.filter(z => z.hp > 0 && ZT[z.k].boss && !isEdge(z.pos)).sort((a, b) => a.hp - b.hp)[0];
    if (!z) return null;
    st.ammo--;
    const ev = [];
    hit(st, z, ammoDmg(z), ev, -1, 1);
    ev.push({ i: C, k: 'shot', zid: z.id });
    for (const o of st.z)
      if (o.hp <= 0 && !o.dead) {
        o.dead = 1;
        st.kills++;
        st.scrap += killScrap(st, ZT[o.k].boss);
        ev.push({ i: o.pos, k: 'die', zid: o.id, boss: !!ZT[o.k].boss });
        if (ZT[o.k].brood) broodDeath(st, o, ev);
      }
    st.z = st.z.filter(z => z.hp > 0);
    return ev;
  }

  /* ---------- pose des cartes ---------- */
  // limite d'unités sur le terrain : 5, puis +1 toutes les 10 nuits. Murs et pièges illimités.
  const unitCap = st =>
    5 +
    Math.floor(((st && st.night) || 1) / 10) +
    ((st && st.capB) || 0) +
    ((st && st.capD) || 0) +
    (hasR(st, 'insigne') ? 1 : 0);
  // v181 : une unité Fantôme ne compte pas dans la limite (2 jusqu'à la v353, 1 depuis la v354)
  const fanN = st => st.grid.filter(u => u && u.ed === 'fan' && isUnit(u.t)).length;
  const unitCount = st =>
    Math.max(
      0,
      st.grid.reduce((n, u) => n + (u && isUnit(u.t) && !hasEq(u, 'keys') ? 1 : 0), 0) - Math.min(FAN_MAX, fanN(st)),
    );
  // une pose qui déclenche une fusion ou une évolution ne prend pas de place en plus : elle reste permise à la limite
  function frees(st, t, i) {
    t = baseOf(t);
    if (!U[t].evo && evoAt(st, t, i)) return true;
    if (!canFuse(t)) return false;
    return st.grid.filter((v, j) => j !== i && v && v.t === t && !(v.gold || 0)).length >= 2;
  }
  const evoAt = (st, t, i) => around(i).some(j => basic(st.grid[j]) && evoOf(t, st.grid[j].t));
  const capFull = (st, t, i) =>
    isUnit(t) &&
    !(edOf(t) === 'fan' && fanN(st) < FAN_MAX) &&
    unitCount(st) >= unitCap(st) &&
    !(i != null && frees(st, t, i));
  // déplacer ses cartes posées : librement pendant le jour, vers une case libre où elles pourraient être posées
  function canMove(st, a, b) {
    const u = st.grid[a];
    return !!u && a !== b && (!st.grid[b] || perchOk(st, u.t, b)) && canPlace(st, u.t, b, 1);
  }
  function move(st, a, b) {
    if (!canMove(st, a, b)) return false;
    const u = st.grid[a],
      dest = st.grid[b],
      w0 = wallLinks(st);
    vacate(st, a);
    st.grid[b] = u;
    if (dest) u.perch = dest;
    fixLinks(st, w0);
    return merge(st, b) || true;
  }
  // murs reliés : après un déplacement ou un rappel, chaque mur garde ses PV propres et recalcule son bonus de liaison
  function wallLinks(st) {
    const m = new Map();
    st.grid.forEach((v, j) => {
      if (isWallU(v)) m.set(v, linkB(st, j));
    });
    return m;
  }
  function fixLinks(st, m) {
    st.grid.forEach((v, j) => {
      if (isWallU(v) && m.has(v)) v.hp = Math.max(1, v.hp + linkB(st, j) - m.get(v));
    });
  }
  // rappeler une unité : elle quitte le terrain et attend dans la réserve, avec ses PV, niveaux, étoiles, prénom et trait.
  // On la repose gratuitement quand on veut. En réserve, elle ne compte pas dans la limite.
  const canRecall = (st, i) => !!(st.grid[i] && isUnit(st.grid[i].t));
  function recall(st, i) {
    if (!canRecall(st, i)) return false;
    const u = st.grid[i];
    vacate(st, i);
    (st.bench = st.bench || []).push(u);
    return true;
  }
  const canPlaceBench = (st, k, i) => {
    const u = (st.bench || [])[k];
    return !!u && !u.koUntil && (!st.grid[i] || perchOk(st, u.t, i)) && canPlace(st, ck(u), i);
  };
  function placeBench(st, k, i) {
    if (!canPlaceBench(st, k, i)) return false;
    const u = st.bench.splice(k, 1)[0],
      under = st.grid[i];
    st.grid[i] = u;
    if (under) u.perch = under;
    return merge(st, i) || true;
  }
  // constructions à tracer (barricade, clôture, sacs de sable, pneus, barrage, mur modulaire, barbelés) : une carte = 4 cases pour la journée, pour le prix de la carte.
  // Les cases se posent comme on veut : une par une, ou en ligne droite (1 à 4 cases d'un glissé), tant qu'il en reste.
  // La carte est payée à la 1ʳᵉ pose ; les cases suivantes sont gratuites. Elle part à la défausse quand ses 4 cases sont posées,
  // ou le soir. Plusieurs exemplaires de la même carte additionnent leurs cases.
  // v422 : la Flaque d'essence se trace aussi, pour faire de grandes flaques reliées (demande d'Amine)
  const LINE = ['bar', 'fen', 'sand', 'tire', 'barrier', 'modwall', 'wire', 'palis', 'fourgon', 'fire', 'oil'],
    LINE_MAX = 4,
    TRACE = LINE,
    CHARGES = 4;
  const isTrace = t => TRACE.includes(t);
  // cases encore disponibles aujourd'hui pour une carte à tracer (déjà payée si reuse, sinon une nouvelle carte : 4 cases)
  // nombre de cases par carte : 4, sauf les murs les plus solides (3)
  const CHG = { tire: 3, barrier: 3, modwall: 3, fourgon: 2, oil: 3 },
    chargesOf = t => CHG[t] || CHARGES;
  const charges = (st, t, reuse) => (reuse ? (st.charges || {})[t] || 0 : chargesOf(t));
  function useCharges(st, t, n, reuse) {
    if (!isTrace(t)) return;
    const c = st.charges || (st.charges = {});
    if (!reuse) c[t] = (c[t] || 0) + chargesOf(t);
    c[t] = Math.max(0, c[t] - n);
  }
  // autres cartes de construction (pièges) : après la 1ʳᵉ pose, la carte reste en main pour la journée et se repose à son prix normal.
  // Les constructions ne rendent pas de carte en tombant : la carte part à la défausse à la fin du jour.
  const isBuild = t => !!U[t] && !U[t].evo && (U[t].cat === 'wall' || U[t].cat === 'trap' || U[t].cat === 'post');
  const buildCost = (st, t, reuse) => (reuse ? (isTrace(t) ? 0 : U[t].cat === 'wall' ? 1 : cost(t)) : costOf(st, t));
  const lineCost = (st, t, n, reuse) => buildCost(st, t, reuse);
  function lineCells(st, t, a, b, reuse) {
    if (!LINE.includes(t) || !canPlace(st, t, a)) return [a];
    const [ar, ac] = rc(a),
      [br, bc] = rc(b);
    const max = Math.min(LINE_MAX, charges(st, t, reuse));
    const horiz = Math.abs(bc - ac) >= Math.abs(br - ar),
      d = horiz ? Math.sign(bc - ac) : Math.sign(br - ar),
      len = Math.min(max, 1 + Math.abs(horiz ? bc - ac : br - ar)),
      out = [a];
    for (let k = 1; k < len && d; k++) {
      const j = horiz ? idx(ar, ac + d * k) : idx(ar + d * k, ac);
      if (!canPlace(st, t, j)) break;
      out.push(j);
    }
    return out;
  }
  function placeLine(st, t, cells, rnd = Math.random, reuse) {
    if (cells.length < 2) return place(st, t, cells[0], rnd, false, { reuse });
    const c = lineCost(st, t, cells.length, reuse);
    if (c > (st.energy ?? ENERGY)) return null;
    cells.forEach(j => {
      place(st, t, j, rnd, true);
      st.grid[j].gen = 1;
    });
    st.energy -= c;
    useCharges(st, t, cells.length, reuse);
    if (!reuse) st.freeCard = 0;
    return null;
  }
  function canPlace(st, t, i, moving) {
    const D = U[t];
    if (D.react) return false;
    if (D.cat === 'post') return !moving && i === C && canInstall(st, baseOf(t));
    if (!moving && capFull(st, t, i)) return false;
    if (D.equip) {
      if (t === 'keys' && st.keysUsed) return false; // v283 : une seule fois par partie
      const u = st.grid[i];
      return !!(
        u &&
        isUnit(u.t) &&
        !hasEq(u, t) &&
        (!D.far || (U[u.t].rng || 0) > 1) &&
        (!D.att || !!U[u.t].dmg) &&
        (!D.melee || U[u.t].cat === 'melee') &&
        (!D.gold || (u.gold || 0) > 0)
      );
    }
    if (D.onUnit) return !!(st.grid[i] && isUnit(st.grid[i].t) && st.grid[i].hp < maxHp(st, st.grid[i]));
    if (t === 'radioop' && st.capB) return false;
    if (D.instant) return i === C;
    if (isEdge(i) || i === C) return false;
    if (D.near) return cheb(i, C) === 1;
    if (D.road) return onRoad(i);
    return true;
  }
  function place(st, t, i, rnd = Math.random, free, opt) {
    const ed = edOf(t),
      card = t;
    const D = stat(st, t);
    if (ed) t = baseOf(t);
    if (!free) {
      st.energy = (st.energy ?? ENERGY) - buildCost(st, t, opt && opt.reuse);
      useCharges(st, t, 1, opt && opt.reuse);
      if (!(opt && opt.reuse)) {
        st.freeCard = 0;
      }
    }
    // v388 : un poste s'installe sur l'abri ; sa carte y reste (c) et revient à la défausse quand on le démonte
    if (D.cat === 'post') {
      // v390 : le joueur choisit le côté (opt.slot) dans l'écran de l'abri ; sinon le premier emplacement libre
      const want = opt && opt.slot,
        k = want != null && want < abriSlots(st) && !abriOf(st)[want] ? want : abriFree(st);
      if (k >= 0) abriOf(st)[k] = { t, c: card };
      return null;
    }
    if (D.instant) {
      applyItem(st, t, i, rnd);
      // v378 : la carte d'un équipement durable reste sur l'unité (une pose gratuite n'est pas une carte du deck)
      if (!free && eqKept(t) && st.grid[i]) (st.grid[i].eqC = st.grid[i].eqC || []).push(t);
      return;
    }
    const u = { t, hp: D.hp };
    if (ed) {
      u.ed = ed;
      u.hp = maxHp(st, u);
    }
    if (named(t)) {
      u.name = U[t].n;
      if (!D.chief) rnd(); // l'ancien tirage du prénom : la suite du hasard (défi du jour, tests) reste la même
      const tr = Object.keys(TRAITS).filter(
        k => (!TRAITS[k].att || D.dmg) && (!TRAITS[k].far || (D.rng || 0) > 1) && !(tutoOn(st) && TRAITS[k].hpB),
      ); // tutoriel : PV prévisibles
      u.trait = tr[Math.floor(rnd() * tr.length)];
      u.kills = 0;
      // mode test, progression simulée : le survivant arrive avec les niveaux d'une vraie partie (offensif d'abord pour ceux qui attaquent)
      if (st.testLv) {
        const L = st.testLv;
        u.kills = lvKills(L);
        u.tal = {};
        // v375 : les points sont répartis dans l'arbre de talents comme le ferait le joueur automatique
        for (let k = 0; k < L; k++) {
          const id = talAuto(u);
          if (!id) break;
          talTake(st, u, id);
        }
      }
      u.hp = maxHp(st, u);
    }
    if (!free && isTrace(t)) u.gen = 1;
    const lg = (st.legacy || []).find(l => l.t === t && !l.used);
    if (lg && D.block) {
      lg.used = 1;
      u.leg = lg.name;
      u.hp = maxHp(st, u);
    }
    // un mur posé : lui et ses murs voisins gagnent leur bonus de liaison (+1 PV par voisin relié, jusqu'à +3)
    const wn = isWallU(u)
      ? around(i)
          .filter(k => wallAt(st, k))
          .map(k => [k, linkB(st, k)])
      : [];
    // v276 : un tireur léger posé sur un mur simple monte dessus (le mur reste, sous lui)
    const under = st.grid[i];
    if (under && canPerch(t)) {
      if (perchWall(under.t)) u.perch = under;
      else if (under.perch) u.perch = under.perch;
    }
    st.grid[i] = u;
    if (isWallU(u)) {
      u.hp += linkB(st, i);
      wn.forEach(([k, b]) => {
        const v = wallAt(st, k);
        v.hp += linkB(st, k) - b;
      });
    }
    if (free) return null;
    poser(st, i); // effets « À la pose » : seulement depuis la main
    return merge(st, i);
  }
  /* ---------- fusion et évolutions ----------
    Fusion : 3 unités du même type et du même nombre d'étoiles fusionnent en une unité avec une étoile de plus
    (chaque étoile : +120 % des PV de base, +1 dégât ou +1 soin). Les fusions s'enchaînent (3 ★ donnent ★★, etc.).
    Les 2 unités absorbées rendent leur carte à la défausse : elles pourront être tirées de nouveau.
    Évolution : deux cartes précises posées côte à côte deviennent une unité unique (EVO), une nouvelle carte ; les 2 cartes repartent aussitôt en défausse. */
  const basic = u => !!u && !u.gold && !U[u.t].evo;
  const evoOf = (a, b) =>
    EVO_KEYS.find(k => {
      const [x, y] = EVO[k];
      return (a === x && b === y) || (a === y && b === x);
    });
  const canFuse = t => {
    const D = U[t];
    return !!D.block && !D.evo && !D.chief && D.cat !== 'trap' && D.cat !== 'wall' && D.cat !== 'post';
  };
  // l'unité qui reste garde le trait et les niveaux du plus aguerri, et cumule les victimes
  function absorb(u, others) {
    const all = [u, ...others],
      best = all.filter(v => v.name).sort((a, b) => (b.kills || 0) - (a.kills || 0))[0];
    if (best && best !== u) {
      u.name = best.name;
      u.trait = best.trait;
      u.saved = best.saved;
    }
    u.kills = all.reduce((s, v) => s + (v.kills || 0), 0);
    // v378 : les équipements des unités absorbées sont perdus, leurs cartes repartent en défausse
    others.forEach(v => {
      if (v.eqC && v.eqC.length) u.fbk = (u.fbk || []).concat(v.eqC);
    });
    // v375 : l'unité fusionnée garde le meilleur rang de chaque talent
    u.tal = {};
    all.forEach(v => {
      const t = talNorm(v).tal;
      for (const id in t) u.tal[id] = Math.max(u.tal[id] || 0, t[id]);
    });
    u.lvA = u.tal.ap || 0;
    u.lvD = u.tal.end || 0;
    u.leg = all.map(v => v.leg).find(Boolean);
    // les bonus gagnés à la pose restent sur l'unité fusionnée
    if (all.some(v => v.duel)) u.duel = 1;
    if (all.some(v => v.reseau)) u.reseau = 1;
    const e = u.ed || all.map(v => v.ed).find(Boolean);
    if (e) u.ed = e;
  }
  function merge(st, i) {
    const u = st.grid[i];
    if (!u || U[u.t].evo) return null;
    if (basic(u))
      for (const j of around(i)) {
        const v = st.grid[j];
        if (!basic(v)) continue;
        const k = evoOf(u.t, v.t);
        if (!k) continue;
        const from = [u.t, v.t];
        // v118 : l'évolution crée une nouvelle carte ; les 2 cartes de la recette repartent aussitôt en défausse (u.fbk).
        // La carte évoluée ne va jamais dans le deck : blessée elle va en réserve, détruite elle disparaît.
        u.fbk = (u.fbk || []).concat([u, v].flatMap(w => w.src || (w.gen ? [] : [ck(w)])));
        u.src = [];
        delete u.gen;
        absorb(u, [v]);
        v.absorbed = 1;
        vacate(st, j);
        u.t = k;
        u.hp = maxHp(st, u);
        return { k: 'evo', i, j, t: k, from };
      }
    if (!canFuse(u.t)) return null;
    const from = [];
    for (;;) {
      const g = u.gold || 0,
        same = st.grid
          .map((v, j) => (j !== i && v && v.t === u.t && (v.gold || 0) === g ? j : -1))
          .filter(j => j >= 0)
          .sort((a, b) => cheb(a, i) - cheb(b, i));
      const need = hasR(st, 'recettes') ? 1 : 2;
      if (same.length < need) break;
      const js = same.slice(0, need);
      // v111 : la fusion crée une nouvelle carte ★ ; les cartes qui la composent repartent toutes en défausse
      // (u.fbk : cartes à rendre, que le rendu verse dans la défausse ; u.src=[] : la nouvelle carte ne revient pas quand l'unité tombe)
      if (!u.src || u.src.length) {
        u.fbk = (u.fbk || []).concat(u.src || (u.gen ? [] : [ck(u)]));
        u.src = [];
      }
      absorb(
        u,
        js.map(j => st.grid[j]),
      );
      js.forEach(j => vacate(st, j));
      u.gold = g + 1;
      u.hp = maxHp(st, u);
      from.push(...js);
    }
    return from.length ? { k: 'fuse', i, t: u.t, from, gold: u.gold } : null;
  }
  // v126 : tableau des combats (comme Details! dans WoW) : dégâts infligés, encaissés, soins donnés et reçus, zombies tués, morts.
  // st.mtN : la nuit en cours ; st.mtR : toute la partie ; st.mtD : les morts. Les survivants ont chacun leur ligne (u.mid),
  // les murs, pièges et cartes sont regroupés par type ; les sources sans unité (brûlure, saignement, réactions) ont une ligne à part.
  function mkey(st, u) {
    if (!u) return null;
    if (u.mid) return u.mid;
    if (isUnit(u.t) && !u.gen) return (u.mid = 'u' + (st.midN = (st.midN || 0) + 1));
    return 't:' + u.t;
  }
  function mtr(st, u, k, v) {
    if (!(v > 0) || !u || !st.mtN) return;
    const id = mkey(st, u);
    if (!id) return;
    st.mtR = st.mtR || {};
    for (const m of [st.mtN, st.mtR]) {
      const r = m[id] || (m[id] = { id, t: u.t, name: '', dmg: 0, tak: 0, hg: 0, hr: 0, kills: 0 });
      r[k] += v;
      if (u.name) r.name = u.name;
      r.t = u.t;
    }
  }
  // soin compté : renvoie les PV réellement rendus
  function cure(st, v, a, by) {
    if (!v || !(a > 0)) return 0;
    a *= chefSoinMult(st, v, by); // v421
    // v352 : Sœur Mêlée reçoit des soins doublés ; le soin en trop devient un bouclier (jusqu'à l'aube)
    if (U[v.t] && U[v.t].overheal) {
      a *= 2;
      const room = Math.max(0, maxHp(st, v) - v.hp);
      // v353 : bouclier limité à ses PV max
      if (a > room) v.sh = Math.min(maxHp(st, v), (v.sh || 0) + a - room);
    }
    const b = v.hp;
    v.hp = Math.min(maxHp(st, v), v.hp + a);
    const g = v.hp - b;
    if (g > 0 && by && by !== v && st.grid && st.grid.includes(by)) by.care = (by.care || 0) + g;
    if (g > 0) {
      mtr(st, v, 'hr', g);
      mtr(st, by || v, 'hg', g);
    }
    return g;
  }
  // v352 : l'Illuminé sauve un voisin et libère une onde : soin des unités et dégâts aux zombies autour de lui
  function blessWave(st, k, ev) {
    const s = st.grid[k],
      W = s && U[s.t].blessWave;
    if (!W) return;
    [k, ...around(k)].forEach(m => {
      const v = st.grid[m];
      if (v && isUnit(v.t) && v.hp > 0 && cure(st, v, W, s)) ev.push({ i: m, k: 'heal', src: k });
    });
    (st.z || []).filter(o => o.hp > 0 && cheb(o.pos, k) <= 1).forEach(o => hit(st, o, W, ev, k, 1));
    ev.push({ i: k, k: 'skill', txt: _t('Onde de lumière'), c: '#f2d36b' });
  }
  const ouch = (st, u, d, hp0) => mtr(st, u, 'tak', Math.max(0, Math.min(d, hp0)));
  // v406 : Toubib des secours, une fois par nuit, relève une unité qui tombe près de lui avec la moitié de ses PV
  function reviveFall(st, j, u, ev) {
    if (!isUnit(u.t)) return false;
    const k = st.grid.findIndex(
      (m, i) => m && m !== u && m.hp > 0 && U[m.t].revive && m.reviveN !== st.night && cheb(i, j) <= U[m.t].revive,
    );
    if (k < 0) return false;
    st.grid[k].reviveN = st.night;
    u.hp = Math.max(1, Math.ceil(maxHp(st, u) / 2));
    ev.push({ i: j, k: 'saved', name: u.name || U[u.t].n });
    ev.push({ i: k, k: 'skill', txt: _t('Relevé !'), c: '#7fe08a' });
    return true;
  }
  // v411 : Roi de la casse, une fois par nuit, une défense voisine détruite se relève avec la moitié de ses PV
  function rebuildWall(st, j, w, ev) {
    if (!isWallU(w)) return false;
    const k = around(j).find(
      m => st.grid[m] && st.grid[m].hp > 0 && U[st.grid[m].t].rebuild && st.grid[m].rebuildN !== st.night,
    );
    if (k == null) return false;
    st.grid[k].rebuildN = st.night;
    w.hp = Math.max(1, Math.ceil(maxHp(st, w) / 2));
    ev.push({ i: j, k: 'skill', txt: _t('Reconstruit !'), c: '#e0b44a' });
    return true;
  }
  // une unité tombe : un survivant nommé rejoint le mémorial (sauf s'il est Increvable et n'a pas encore utilisé sa chance)
  function lose(st, j, u, ev) {
    if (hasEq(u, 'mutagen')) {
      u.hp = 1; // v284 : Mutation génétique, ne tombe pas avant l’aube
      return false;
    }
    if (u.trait === 'increvable' && !u.saved) {
      u.hp = 1;
      u.saved = 1;
      ev.push({ i: j, k: 'saved', name: u.name });
      return false;
    }
    if (hasEq(u, 'pills') && u.pillN !== st.night) {
      u.pillN = st.night;
      u.hp = Math.min(4, maxHp(st, u));
      ev.push({ i: j, k: 'saved', name: u.name });
      return false;
    }
    if (reviveFall(st, j, u, ev)) return false;
    if (rebuildWall(st, j, u, ev)) return false;
    if (U[u.t].block && !u.blessed && around(j).some(k => st.grid[k] && U[st.grid[k].t].bless)) {
      u.hp = 1;
      u.blessed = 1;
      ev.push({ i: j, k: 'saved', name: u.name || U[u.t].n });
      blessWave(
        st,
        around(j).find(k => st.grid[k] && U[st.grid[k].t].bless),
        ev,
      );
      return false;
    }
    // v426 : une Bouche d'incendie détruite laisse son eau jusqu'à l'aube
    if (U[u.t].wet) (st.wetLeft = st.wetLeft || []).push(j);
    // convalescence : une unité qui tombe pour la 1ʳᵉ fois part blessée en réserve (elle garde tout) et se repose 3 nuits.
    // Elle garde une cicatrice : la fois suivante, elle tombe pour de bon.
    const dlog = ko => {
      if (isUnit(u.t) && st.mtN)
        (st.mtD = st.mtD || []).push({
          name: u.name || '',
          t: u.t,
          night: st.night,
          ko,
          by: st._zk || null,
          tick: st.tick || 0,
        });
    };
    if (isUnit(u.t) && !u.scar) {
      dlog(1);
      u.nts = 0;
      if (!U[u.t].evo) (st.edKO = st.edKO || {})[u.t] = (st.edKO[u.t] || 0) + 1;
      vacate(st, j);
      u.scar = 1;
      u.hp = 0;
      u.koUntil = st.night + (men(st, 7) ? 4 : 3) - (hasR(st, 'serum') ? 1 : 0);
      (st.bench = st.bench || []).push(u);
      ev.push({ i: j, k: 'ko', t: u.t, name: u.name });
      dernierSouffle(st, j, u, ev);
      return true;
    }
    dlog(0);
    u.nts = 0;
    vacate(st, j);
    ev.push({ i: j, k: 'lost', t: u.t, name: u.name });
    dernierSouffle(st, j, u, ev);
    if (isWallU(u))
      around(j).forEach(k => {
        const v = st.grid[k];
        if (isWallU(v)) v.hp = Math.min(v.hp, maxHp(st, v));
      });
    if (u.name)
      (st.fallen = st.fallen || []).push({
        name: u.name,
        t: u.t,
        trait: u.trait,
        kills: u.kills || 0,
        night: st.night,
      });
    return true;
  }
  function applyItem(st, t, i, rnd) {
    const D = stat(st, t);
    if (t === 'food') st.shelter = Math.min(maxS(st), st.shelter + D.gain);
    if (t === 'rep')
      st.grid.forEach(u => {
        if (u && U[u.t].block) u.hp = Math.min(maxHp(st, u), u.hp + D.gain);
      });
    if (t === 'kit' && st.grid[i]) st.grid[i].hp = maxHp(st, st.grid[i]);
    if (t === 'coffee') st.energy += 2;
    if (D.equip && st.grid[i]) {
      const u = st.grid[i];
      (u.eq = u.eq || []).push(t);
      if (t === 'keys') st.keysUsed = 1;
      if (t === 'gear') u.hp += 4;
    }
    if (t === 'supply') st.scrap += 6;
    if (t === 'airdrop') st.drawNow = (st.drawNow || 0) + 3;
    if (t === 'billets') st.drawNow = (st.drawNow || 0) + 2;
    if (t === 'v_heli') {
      st.energy += 2;
      st.drawNow = (st.drawNow || 0) + 2;
      st.freeCard = 1;
    }
    if (t === 'jerry') st.nextE = (st.nextE || 0) + 2;
    if (t === 'rest')
      (st.bench || []).forEach(u => {
        delete u.koUntil;
        u.hp = maxHp(st, u);
      });
    if (t === 'radioop') st.capB = 1;
    if (t === 'flare') st.side = Math.floor(rnd() * 4);
  }

  /* ---------- la nuit ---------- */
  // nuits de pression : toutes les 5 nuits, +15 % de zombies pour la nuit (v132 : calculé sur le total, avant on arrondissait type par type et le pic montait à +40 %)
  const pressure = n => n % 5 === 0,
    PRESSURE = 0.15;
  /* tutoriel guidé (v163, revu en v164) : à la toute première partie (st.tuto), les nuits 1 à 4 sont calmes et réglées d'avance
    (petite horde fixe, par les 4 routes) ; la nuit 5 est une vraie nuit rouge, mais sans événement. */
  const TUTO_N = 5,
    TUTO_W = [{ walk: 2 }, { walk: 3 }, { walk: 3 }, { walk: 4 }];
  const tutoOn = st => !!(st && st.tuto && st.night <= TUTO_N);
  // v291 (demande d'Amine, jeu trop facile) : +20 % de zombies ordinaires à chaque nuit (hors tutoriel, sa nuit rouge comprise, et défi du jour)
  const WAVE_MULT = 1.2;
  function waveList(st) {
    const e = st.event.id,
      w = {};
    if (tutoOn(st) && TUTO_W[st.night - 1]) {
      for (const k of ZK) w[k] = TUTO_W[st.night - 1][k] || 0;
      return w;
    }
    for (const k of ZK) {
      let v = st.fixedW ? st.fixedW[k] || 0 : waveCount(k, st.night);
      if (!ZT[k].boss) {
        if (e === 'lune') v *= 1.5;
        v = Math.round(
          v *
            (st.fixedW || tutoOn(st) ? 1 : WAVE_MULT) *
            (1 + 0.15 * mc(st, 'nombre')) *
            (respite(st.night, st) ? 0.7 : 1) *
            (TIERS[st.tier] || TIERS.base).count *
            (hasR(st, 'appat') ? 1.15 : 1),
        );
      }
      w[k] = v;
    }
    if (pressure(st.night)) {
      const ks = ZK.filter(k => !ZT[k].boss && w[k] > 0),
        p = men(st, 8) ? 0.4 : PRESSURE,
        tot = ks.reduce((a, k) => a + w[k], 0);
      let extra = Math.round(tot * p);
      // le surplus se répartit selon la part de chaque type (plus grands restes d'abord)
      const sh = ks.map(k => ({ k, x: w[k] * p }));
      sh.forEach(o => {
        const f = Math.floor(o.x);
        w[o.k] += f;
        extra -= f;
      });
      sh.sort((a, b) => (b.x % 1) - (a.x % 1));
      for (let i = 0; extra > 0 && sh.length; i++, extra--) w[sh[i % sh.length].k]++;
    }
    if (e === 'sprint') {
      w.run += w.walk;
      w.walk = 0;
    }
    if (w.boss && men(st, 9)) w.boss++;
    return w;
  }
  // les zombies ordinaires ont +20 % de PV (ils mouraient trop vite en début de partie) ; le Colosse n'est pas concerné
  const ZHP = 1; // ancien bonus de PV des zombies, désormais intégré aux PV de base (v64)
  // la Mère libère 2 rampants en mourant (sauf dans la forêt)
  function broodDeath(st, z, ev) {
    if (isEdge(z.pos)) return;
    for (let k = 0; k < 2; k++) spawn(st, 'crawl', z.pos);
    ev.push({ i: z.pos, k: 'howl' });
  }
  // PV d'un zombie de ce type cette nuit (frénésie, mutations, lieu) : sert au moteur et au panneau « Horde »
  function zMaxHp(st, k) {
    return Math.ceil(ZT[k].hp * hpMult(st.night, st) * (men(st, 1) ? 1.1 : 1) * (1 + 0.15 * mc(st, 'peau')));
  }
  // zombies absents cette nuit qui apparaissent la nuit suivante (hors défi du jour)
  function newcomers(st) {
    if (st.daily || st.fixedW) return [];
    const n = st.night;
    return ZK.filter(k => waveCount(k, n + 1) > 0 && !(waveCount(k, n) > 0));
  }
  function spawn(st, k, pos) {
    const hp = zMaxHp(st, k);
    const z = { id: ++st.zid, k, pos, hp, max: hp, cd: zspd(st, k), style: st.zid % 3 };
    st.z.push(z);
    st.spawned = (st.spawned || 0) + 1;
    return z;
  }
  // v434 (Amine) : les nuits de boss se jouent d'un seul tenant, sans pause ni déplacement. Le boss sort par la route
  // du côté du Tank le plus solide (le joueur choisit donc pendant le jour où il arrive) ; sans Tank, par une route tirée
  // au sort et annoncée dès le jour.
  const WAVES_N = 2;
  function bigNight(st, w) {
    w = w || waveList(st);
    return BOSSES.some(k => w[k] > 0);
  }
  // routes par où la horde peut entrer cette nuit (Fusée de détresse)
  function nightEdges(st) {
    return st.side >= 0 ? EDGES.filter(i => sideOf(i) === st.side) : EDGES;
  }
  // v435 (Amine) : un boss par Tank. Le chef sort par la route la plus proche du Tank qui a le plus de PV, chaque
  // renfort par celle du Tank suivant ; un boss sans Tank prend une route tirée au sort une fois par nuit (de préférence
  // une route libre), gardée dans la sauvegarde pour que l'annonce du jour et la nuit concordent.
  function bossRoads(st, n, rnd) {
    const edges = nightEdges(st),
      tanks = [];
    st.grid.forEach((u, i) => {
      if (u && isUnit(u.t) && roleOf(u.t) === 'tank') tanks.push(i);
    });
    tanks.sort((a, b) => st.grid[b].hp - st.grid[a].hp || a - b);
    const roads = tanks.slice(0, n).map(t => edges.reduce((a, e) => (cheb(e, t) < cheb(a, t) ? e : a)));
    if (!st.bossAlea || st.bossAlea.n !== st.night || !Array.isArray(st.bossAlea.pos))
      st.bossAlea = { n: st.night, pos: [] };
    for (let j = roads.length; j < n; j++) {
      let p = st.bossAlea.pos[j];
      if (!edges.includes(p)) {
        const libres = edges.filter(e => !roads.includes(e));
        const pool = libres.length ? libres : edges;
        p = st.bossAlea.pos[j] = pool[Math.floor((rnd || Math.random)() * pool.length)];
      }
      roads.push(p);
    }
    return roads;
  }
  const bossRoad = (st, rnd) => bossRoads(st, 1, rnd)[0];
  // les boss de la nuit, dans leur ordre d'arrivée : le chef d'abord, puis les renforts
  function bossList(st, w) {
    w = w || waveList(st);
    const bl = [],
      L = leadBoss(st.night);
    if (L && w[L]) for (let j = 0; j < w[L]; j++) bl.push(L);
    BOSSES.forEach(k => {
      if (k !== L) for (let j = 0; j < (w[k] || 0); j++) bl.push(k);
    });
    return bl;
  }
  function nextWave(st) {
    st.wave = (st.wave || 1) + 1;
    st.wtick = 0;
    st.freeMove = 0;
  }
  // v352 : ce que les habiletés des tanks accumulent pendant une nuit (bouclier, Méditation, Arène)
  function resetTankNight(u) {
    u.sh = 0;
    u.zen = 0;
    u.arena = 0;
  }
  function startNight(st, rnd) {
    st.k0 = st.kills || 0;
    st.mtN = {};
    st.mtT = 0;
    st.mtR = st.mtR || {};
    st._su = null;
    st._zk = null;
    const w = waveList(st),
      list = [],
      big = bigNight(st, w);
    st.grid.forEach(u => {
      if (u) {
        u.nk = 0;
        u.lu = 0;
        resetTankNight(u);
      }
    });
    st.noise = null;
    st.chainN = 0;
    st.comboN = 0;
    st.gasC = {};
    st.smokeC = {};
    st.bloodC = {};
    st.wetLeft = [];
    st.alarmT = 0;
    for (const k of ZK) if (!ZT[k].boss) for (let j = 0; j < w[k]; j++) list.push(k);
    shuffle(list, rnd);
    const edges = nightEdges(st);
    st.waves = 0;
    st.freeMove = 0;
    st.wave = 1;
    st.wtick = 0;
    st.rush = 0;
    st.pending = list.map((k, j) => ({
      k,
      wave: 1,
      at: 1 + Math.floor(j * 1.3),
      pos: edges[Math.floor(rnd() * edges.length)],
    }));
    const bl = bossList(st, w);
    // le boss arrive quand la seconde moitié de la horde entre (là où commençait l'ancienne 2ᵉ vague)
    const bossAt = big ? 10 + Math.floor((Math.ceil(list.length / WAVES_N) || 1) * 1.3) : 10,
      roads = bossRoads(st, bl.length, rnd);
    bl.forEach((k, j) => st.pending.push({ k, wave: 1, at: bossAt + j * 12, pos: roads[j] }));
    st.cap = Math.max(90, st.pending.reduce((m, p) => Math.max(m, p.at), 0) + 60);
    st.wend = st.pending.filter(p => (p.wave || 1) === 1).reduce((m, p) => Math.max(m, p.at), 0) + 60;
    st.z = [];
    st.tick = 0;
  }
  const power = st =>
    st.event.id !== 'coupure' || st.relics.includes('groupe') || has(st, 'solar') || has(st, 'genmech');
  const lampB = (st, i, pow) =>
    pow ? around(i).reduce((s, j) => s + (st.grid[j] && st.grid[j].t === 'lamp' ? stat(st, 'lamp').buff : 0), 0) : 0;
  // un zombie encore dans la forêt (anneau extérieur) ne peut pas être touché : il faut qu'il entre sur la carte
  /* v421 : les légendaires qui multiplient (décision d'Amine, 13/12/2026 : « laisser le joueur casser le jeu »).
    Chaque chef en jeu double quelque chose ; les doublements se cumulent entre eux et avec la Mutation génétique. */
  const CHEFS_X2 = ['chief_police', 'chief_trap', 'chief_farm', 'chief_comm', 'chief_care', 'chief_tech'];
  const AKELA_PORTEE = 2,
    REINE_MARQUES = 3,
    ABBESSE_PORTEE = 3,
    ROI_PORTEE = 2;
  // case de chaque chef vivant sur le plateau (pas de cache : le plateau change le jour comme la nuit, et 121 cases se lisent vite)
  function chefsEnJeu(st) {
    const c = {};
    st.grid.forEach((u, j) => {
      if (u && u.hp > 0 && CHEFS_X2.includes(baseOf(u.t)) && c[baseOf(u.t)] == null) c[baseOf(u.t)] = j;
    });
    return c;
  }
  // multiplicateur de dégâts sur un zombie : 1, 2, 4… selon les chefs en jeu
  function chefMult(st, z, a, src) {
    const c = chefsEnJeu(st);
    if (!Object.keys(c).length) return 1;
    let m = 1;
    const pos = a ? (src >= 0 && st.grid[src] === a ? src : st.grid.indexOf(a)) : -1;
    // La Dompteuse : un zombie qu'elle vient d'étourdir prend double dégâts
    if (c.chief_police != null && z.dazeT >= st.tick) m *= 2;
    // Akela : les pièges à 2 cases ou moins de lui font double dégâts
    if (
      c.chief_trap != null &&
      a &&
      U[a.t] &&
      U[a.t].cat === 'trap' &&
      pos >= 0 &&
      cheb(pos, c.chief_trap) <= AKELA_PORTEE
    )
      m *= 2;
    // La Reine du rodéo : un zombie marqué 3 fois au fer rouge prend double dégâts
    if (c.chief_farm != null && (z.brand || 0) >= REINE_MARQUES) m *= 2;
    // La Présidente : les unités collées à elle font double dégâts
    if (c.chief_comm != null && a && isUnit(a.t) && pos >= 0 && pos !== c.chief_comm && cheb(pos, c.chief_comm) <= 1)
      m *= 2;
    return m;
  }
  // multiplicateur de soin : la Mère Abbesse double les soins donnés près d'elle, le Roi de la casse les réparations près de lui
  function chefSoinMult(st, v, by) {
    if (!st.grid) return 1;
    const c = chefsEnJeu(st);
    let m = 1;
    if (c.chief_care != null && by && isUnit(by.t)) {
      const j = st.grid.indexOf(by);
      if (j >= 0 && cheb(j, c.chief_care) <= ABBESSE_PORTEE) m *= 2;
    }
    if (c.chief_tech != null && repairable(v.t)) {
      const j = st.grid.indexOf(v);
      if (j >= 0 && cheb(j, c.chief_tech) <= ROI_PORTEE) m *= 2;
    }
    return m;
  }
  function hit(st, z, d, ev, src, fire) {
    if (isEdge(z.pos)) return false;
    if (d > 0 && z.markT > 0) d++;
    // tir de soutien (v136) : un DPS fait +1 dégât (une fois par tour) sur un zombie au contact d'un Tank
    if (d > 0) {
      const a = st._su || (src >= 0 ? st.grid[src] : null);
      if (
        a &&
        a._sup !== st.tick &&
        roleOf(a.t) === 'dps' &&
        st.grid.some((v, j) => v && roleOf(v.t) === 'tank' && cheb(j, z.pos) <= 1)
      ) {
        a._sup = st.tick;
        d++;
      }
    }
    if (d > 0 && st._flood && st._flood.some(j => cheb(j, z.pos) <= 2)) d++;
    // v352 : Fer rouge (marques de la Reine du rodéo) et Provocation du Clown (tireurs +2)
    if (d > 0 && (z.brand || z.provT >= st.tick)) {
      const a = st._su || (src >= 0 ? st.grid[src] : null);
      if (a && U[a.t] && isUnit(a.t)) {
        d += z.brand || 0;
        if (z.provT >= st.tick && U[a.t].cat === 'shoot') d += 1; // v407 : +2 → +1
      }
    }
    if (d > 0) d *= chefMult(st, z, st._su || (src >= 0 ? st.grid[src] : null), src);
    if (d > 0 && st.bossX2 && ZT[z.k].boss) d *= 2; // v284 : Obus anti-Colosse V2
    if (d > 0) {
      const m = st._su || (src >= 0 ? st.grid[src] : null);
      if (m && hasEq(m, 'mutagen')) d *= 2; // v284 : Mutation génétique
    }
    // v473 : un coup entièrement arrêté par l'armure (Blindé, Carapace) s'affiche « Blindé ! » au lieu de « 0 »
    let arrete = false;
    if (!fire) {
      const a = (ZT[z.k].armor || 0) + (z.k === 'walk' ? Math.min(3, mc(st, 'carapace')) : 0);
      if (a) {
        arrete = d > 0 && d <= a;
        d = Math.max(0, d - a);
      }
    }
    // v428 : un zombie gelé (Extincteur) se brise au premier gros coup
    if (z.gelT > 0 && d >= GEL_BRIS) {
      d *= 2;
      z.gelT = 0;
      ev.push({ i: z.pos, k: 'bris', zid: z.id });
      comboTxt(st, ev, z.pos, _t('Bris de glace !'), '#bfe8ff', 'gel', 'bris');
    }
    const was = z.hp;
    z.hp -= d;
    if (was > 0 && z.hp <= 0) saigne(st, z.pos); // v430 : un zombie tué laisse du sang
    if (d > (st.coupFort || 0)) st.coupFort = d; // v421 : plus gros coup de la partie (fiche de fin)
    ev.push({ i: z.pos, txt: d ? '−' + d : arrete ? _t('Blindé !') : '0', k: 'hit', zid: z.id, src });
    const su = st._su || (src >= 0 ? st.grid[src] : null);
    if (su && was > 0) {
      mtr(st, su, 'dmg', Math.min(d, was));
      if (z.hp <= 0) mtr(st, su, 'kills', 1);
    }
    return was > 0 && z.hp <= 0;
  }
  // v347 : réactions en chaîne. Une explosion fait sauter les pièges explosifs voisins (cascade, `dp` = rang dans
  // la chaîne pour l'affichage) et, si elle touche du feu (Nappe de feu, mur en feu), enflamme les zombies soufflés.
  const CHAIN_BURN = 3;
  function explode(st, i, d, ev, dp = 0) {
    // v387 : une chaîne ne fait sauter chaque piège qu'une fois (un piège émoussé reste armé)
    if (!dp) {
      st.chainId = (st.chainId || 0) + 1;
      if (st.grid[i]) st.grid[i].chainId = st.chainId;
    }
    const cells = [i, ...around(i)];
    const fiery = cells.some(j => {
      const u = st.grid[j],
        w = wallAt(st, j);
      return (u && (isFuel(u) ? fuelLit(u) : stat(st, u.t).burn)) || (w && w.fireT > 0);
    });
    // v418 : Boule de feu, une explosion sur de l'essence porte une case plus loin et enflamme tout
    const fuel = !noFire(st) && cells.some(j => fuelReady(st, st.grid[j]));
    const souffles = st.z.filter(o => o.hp > 0 && cheb(o.pos, i) <= (fuel ? 2 : 1));
    souffles.forEach(o => {
      hit(st, o, d, ev, i, 1);
      if ((fiery || fuel) && st.event.id !== 'pluie') o.burnT = Math.max(o.burnT || 0, CHAIN_BURN);
    });
    ev.push({ i, k: 'boom', dp });
    if (fuel) {
      // v427 : gouttes enflammées projetées vers l'essence voisine
      ev.push({ i, k: 'fireball', cells: cells.filter(j => fuelReady(st, st.grid[j])) });
      comboTxt(st, ev, i, _t('Boule de feu !'), '#ff6a1a', 'feu', 'boule', souffles.length);
    }
    if (fiery && st.event.id !== 'pluie') ev.push({ i, k: 'chainfire', dp });
    for (const j of around(i)) if (isBlastTrap(st, st.grid[j])) blastTrap(st, j, ev, dp + 1);
    st._fb = fuel;
    blastSurfaces(st, i, 1, ev);
    st._fb = false;
  }
  const isBlastTrap = (st, u) => {
    if (!u || u.off || u.chainId === st.chainId) return false;
    const D = stat(st, u.t);
    return !!(D.mine || D.gas || D.dyn || D.clay || D.rocks || D.firetrap);
  };
  // un piège explosif soufflé par une explosion voisine saute à son tour, avec ses propres dégâts
  function blastTrap(st, j, ev, dp) {
    const u = st.grid[j],
      D = stat(st, u.t),
      tb = plansNow(st).chicane.has(j) ? CHICANE_DMG : 0,
      su = st._su;
    // puissance lue avant que le piège s'émousse (le Réveil-matin et le Butane gardent leurs dégâts fixes)
    const pw = trapKind(u.t) === 'decay' ? trapPower(st, u) : 0;
    u.chainId = st.chainId;
    if (D.gas) st.grid[j] = null;
    else if (pw) dullTrap(st, j, u, 0);
    else spendTrap(st, j, u);
    st._su = u;
    st.chainN = (st.chainN || 0) + 1;
    ev.push({ i: j, k: 'chain', dp });
    if (D.clay || D.firetrap) {
      const r = D.clay ? 2 : 1;
      st.z
        .filter(o => o.hp > 0 && cheb(o.pos, j) <= r)
        .forEach(o => {
          hit(st, o, pw + tb, ev, j, 1);
          if (D.firetrap) o.burnT = Math.max(o.burnT || 0, 3);
        });
      ev.push({ i: j, k: 'boom', dp });
      for (const k of around(j)) if (isBlastTrap(st, st.grid[k])) blastTrap(st, k, ev, dp + 1);
      blastSurfaces(st, j, r, ev);
    } else explode(st, j, D.gas ? D.gas : D.dyn ? D.dyn + tb : pw + tb, ev, dp);
    st._su = su;
  }
  // v347 : un zombie qui brûle fort (au moins 2 tours de feu restants) enflamme les zombies de sa case et des cases
  // voisines en croix, pour 2 tours : le feu se propage d'une génération, sans embraser toute la horde.
  const SPREAD_BURN = 2;
  function spreadFire(st, ev) {
    if (st.event.id === 'pluie') return;
    const src = st.z.filter(z => z.hp > 0 && z.burnT >= SPREAD_BURN);
    if (!src.length) return;
    for (const z of st.z) {
      if (z.hp <= 0 || z.burnT > 0 || isEdge(z.pos)) continue;
      const [r, c] = rc(z.pos);
      const s = src.find(o => {
        const [R, K] = rc(o.pos);
        return Math.abs(R - r) + Math.abs(K - c) <= 1;
      });
      if (s) {
        z.burnT = SPREAD_BURN;
        ev.push({ i: z.pos, k: 'catch', zid: z.id, from: s.pos });
      }
    }
  }
  /* v418 : combos d'éléments (demande d'Amine : des interactions actives entre pièges, unités et réactions).
    Des surfaces au sol réagissent aux éléments :
    - Flaque d'essence (piège 'fire', `fuel`) : ralentit ; au premier feu elle s'embrase (Embrasement), puis brûle
      jusqu'à la fin de la nuit, puis elle a disparu à l'aube (v426). Une explosion dessus devient une Boule de feu.
    - Eau (Bouche d'incendie : sa case et autour ; toutes les cases sous la Pluie) : le courant électrocute les
      zombies dans l'eau reliée (Électrocution), le feu s'y change en vapeur qui désoriente (Vapeur).
    - Gaz (fuite de la Butane frappée) : le feu ou une explosion fait sauter tout le nuage (Déflagration).
    Le feu passe par les zombies en feu (n'importe quelle source), les flaques allumées et les tirs de feu. */
  // v426 (Amine) : une flaque allumée brûle jusqu'à la fin de la nuit, puis elle a disparu à l'aube
  const FUEL_BURN = 9999,
    EMBRASE_DMG = 6,
    DEFLAG_DMG = 12,
    GAS_TURNS = 5,
    ZAP_DMG = 3,
    ZAP_RANGE = 2,
    STORM_ZAP = 4,
    SMOKE_TURNS = 3, // v428 : nuage de la Fumée verte
    TOXIC_DMG = 2, // fumée toxique : dégâts par tour
    GEL_BRIS = 4, // coup qui brise un zombie gelé
    CUREE_DMG = 2, // v430 : morsure en plus d'un chien sur un zombie qui saigne
    VOLTS_EVERY = 2; // v430 : Professeur Volts met le courant dans l'eau tous les 2 tours
  // v430 : les chiens font curée sur le sang ; la ferraille conduit le courant du Grillage électrifié
  const CHIENS = new Set(['dog', 'dogs', 'k9', 'k9squad', 'laughdog']),
    FERRAILLE = new Set(['wire', 'trap', 'bear']);
  const isFerraille = u => !!u && !u.off && FERRAILLE.has(u.t);
  const bloody = (st, z) => z.bleedT > 0 || !!(st.bloodC && st.bloodC[z.pos]);
  const saigne = (st, i) => {
    if (!isEdge(i) && i !== C) (st.bloodC || (st.bloodC = {}))[i] = 1;
  };
  // un combo ne s'annonce qu'une fois par tour (les chiens mordent souvent)
  const comboUneFois = (st, cle, ev, i, txt, c, el, id) => {
    st._cmb = st._cmb && st._cmb.t === st.tick ? st._cmb : { t: st.tick, s: new Set() };
    if (st._cmb.s.has(cle)) return;
    st._cmb.s.add(cle);
    comboTxt(st, ev, i, txt, c, el, id);
  };
  const isFuel = u => !!u && !!(U[u.t] || {}).fuel;
  const fuelLit = u => isFuel(u) && !u.off && (!!u.blaze || u.litT > 0);
  const fuelReady = (st, u) => isFuel(u) && !u.blaze && !u.off && !(u.litT > 0) && u.burntN !== st.night;
  const noFire = st => st.event.id === 'pluie';
  const gasAt = (st, i) => !!(st.gasC && st.gasC[i] > 0);
  const smokeAt = (st, i) => !!(st.smokeC && st.smokeC[i] && st.smokeC[i].t > 0);
  const isOil = u => !!u && !!(U[u.t] || {}).oil;
  // cases mouillées par les Bouches d'incendie : sa case et autour. Une seule bouche par carte (v423, Amine : en
  // tracer plusieurs, c'était trop) ; la Pluie mouille tout, voir isWet
  function wetCells(st) {
    const s = new Set();
    st.grid.forEach((u, i) => {
      if (u && !u.off && (U[u.t] || {}).wet) [i, ...around(i)].forEach(j => j !== C && s.add(j));
    });
    (st.wetLeft || []).forEach(i => [i, ...around(i)].forEach(j => j !== C && s.add(j)));
    return s;
  }
  const isWet = (st, i) => st.event.id === 'pluie' || !!(st._wet || wetCells(st)).has(i);
  // cases reliées (8 voisins) qui vérifient ok, depuis i
  function zoneFrom(i, ok, max = 40) {
    const seen = new Set([i]),
      pile = [i];
    while (pile.length && seen.size < max) {
      const a = pile.pop();
      for (const k of around(a)) if (!seen.has(k) && ok(k)) seen.add(k), pile.push(k);
    }
    return [...seen];
  }
  // nombre de pas (8 voisins) de chaque case de la zone depuis i : l'animation se propage dans cet ordre
  function distZone(zone, i) {
    const dans = new Set(zone),
      d = new Map([[i, 0]]),
      file = [i];
    while (file.length) {
      const a = file.shift();
      for (const k of around(a)) if (dans.has(k) && !d.has(k)) d.set(k, d.get(a) + 1), file.push(k);
    }
    return d;
  }
  // nom du combo à l'écran ; el (feu, gaz, eau, courant) choisit le son
  // v448 : id = le combo du carnet (Z.COMBOS), n = son ampleur (zombies ou cases touchés) pour les records
  // v452 : src = la case de la carte qui a déclenché le combo (-1 si inconnue : piège marché, réaction…)
  function comboTxt(st, ev, i, txt, c, el, id, n) {
    st.comboN = (st.comboN || 0) + 1;
    const src = st._src >= 0 && st._src !== i ? st._src : -1;
    ev.push({ i, k: 'combo', txt, c, el, id, n: n || 1, src });
  }
  // le feu atteint la case i
  function igniteCell(st, i, ev) {
    if (noFire(st) || isEdge(i)) return;
    if (gasAt(st, i)) deflagrate(st, i, ev);
    if (smokeAt(st, i) && !st.smokeC[i].tox) toxify(st, i, ev);
    const u = st.grid[i];
    if (fuelReady(st, u)) embrase(st, i, ev);
    else if (isWet(st, i) && !(u && fuelLit(u))) vapeur(st, i, ev);
  }
  // Embrasement : toute la flaque d'essence reliée prend feu d'un coup
  function embrase(st, i, ev) {
    const zone = zoneFrom(i, k => fuelReady(st, st.grid[k])),
      pas = distZone(zone, i);
    zone.forEach(j => {
      const u = st.grid[j];
      u.litT = FUEL_BURN;
      u.burntN = st.night;
      // v427 : dp = pas depuis la case touchée, pour que le feu coure dans la flaque à l'écran
      ev.push({ i: j, k: 'embrase', dp: pas.get(j), fb: st._fb ? 1 : 0 });
    });
    const su = st._su;
    st._su = { t: 'x_burn' };
    st.z
      .filter(z => z.hp > 0 && zone.some(j => cheb(z.pos, j) <= 1))
      .forEach(z => {
        hit(st, z, EMBRASE_DMG * (pyromane(st) ? 2 : 1), ev, -1, 1);
        z.burnT = Math.max(z.burnT || 0, 3);
      });
    st._su = su;
    comboTxt(
      st,
      ev,
      i,
      zone.length > 1 ? _t`Embrasement ×${zone.length} !` : _t('Embrasement !'),
      '#ff8a2a',
      'feu',
      'embrase',
      zone.length,
    );
    // le feu gagne les nuages de gaz voisins
    zone.forEach(j => around(j).forEach(k => gasAt(st, k) && deflagrate(st, k, ev)));
  }
  // Déflagration : tout le nuage de gaz relié explose
  function deflagrate(st, i, ev) {
    const cloud = zoneFrom(i, k => gasAt(st, k));
    cloud.forEach(k => delete st.gasC[k]);
    const su = st._su;
    st._su = { t: 'x_burn' };
    const dansLeGaz = st.z.filter(z => z.hp > 0 && cloud.includes(z.pos));
    dansLeGaz.forEach(z => {
      hit(st, z, DEFLAG_DMG, ev, -1, 1);
      if (!noFire(st)) z.burnT = Math.max(z.burnT || 0, 3);
    });
    st._su = su;
    const pasG = distZone(cloud, i);
    ev.push({ i, k: 'deflag', cells: cloud });
    cloud.forEach(k => ev.push({ i: k, k: 'boom', dp: Math.min(3, pasG.get(k) || 0) }));
    comboTxt(st, ev, i, _t('Déflagration !'), '#ffd23a', 'gaz', 'deflag', dansLeGaz.length);
    // le souffle fait sauter les pièges explosifs et allume l'essence autour du nuage
    st.chainId = (st.chainId || 0) + 1;
    cloud.forEach(k =>
      [k, ...around(k)].forEach(j => {
        if (isBlastTrap(st, st.grid[j])) blastTrap(st, j, ev, 1);
        if (!noFire(st) && fuelReady(st, st.grid[j])) embrase(st, j, ev);
      }),
    );
  }
  // Vapeur : le feu touche l'eau, les zombies autour sont éteints et désorientés
  function vapeur(st, i, ev) {
    st._vap = st._vap || {};
    if (st._vap[i] === st.tick) return;
    st._vap[i] = st.tick;
    const zs = st.z.filter(z => z.hp > 0 && cheb(z.pos, i) <= 1);
    if (!zs.length) return;
    zs.forEach(z => {
      z.burnT = 0;
      if (!ZT[z.k].boss) etourdir(st, z, 2);
    });
    ev.push({ i, k: 'vapeur' });
    comboTxt(st, ev, i, _t('Vapeur !'), '#cfe6f2', 'eau', 'vapeur', zs.length);
  }
  // Électrocution : le courant arrive dans l'eau en i et frappe les zombies de l'eau reliée (à ZAP_RANGE cases)
  function electrocute(st, i, ev) {
    if (!isWet(st, i)) return;
    st._zap = st._zap && st._zap.t === st.tick ? st._zap : { t: st.tick, c: new Set() };
    if (st._zap.c.has(i)) return;
    const zone = zoneFrom(i, k => cheb(k, i) <= ZAP_RANGE && isWet(st, k) && !st._zap.c.has(k));
    zone.forEach(k => st._zap.c.add(k));
    const zs = st.z.filter(z => z.hp > 0 && zone.includes(z.pos));
    if (!zs.length) return;
    const su = st._su;
    st._su = { t: 'x_zap' };
    // v427 : l'onde part de i et traverse l'eau ; chaque zombie est frappé quand elle l'atteint
    ev.push({ i, k: 'zapwave', cells: zone });
    zs.forEach(z => {
      hit(st, z, ZAP_DMG, ev, -1, 1);
      if (!ZT[z.k].boss) etourdir(st, z, 2);
      ev.push({ i: z.pos, k: 'zap', zid: z.id, dp: cheb(z.pos, i) });
    });
    st._su = su;
    comboTxt(
      st,
      ev,
      i,
      zs.length > 1 ? _t`Électrocution ×${zs.length} !` : _t('Électrocution !'),
      '#7fd8ff',
      'courant',
      'elec',
      zs.length,
    );
  }
  // v448 : le carnet des combos. a et b = les deux éléments ; par = ce qui fait le record (n : ampleur d'un seul
  // combo, fois : nombre total de déclenchements) ; pal = paliers bronze, argent, or
  const COMBOS = {
    embrase: {
      n: _t('Embrasement'),
      a: 'feu',
      b: 'essence',
      d: _t('Toute la flaque reliée prend feu.'),
      par: 'n',
      pal: [4, 8, 12],
    },
    boule: {
      n: _t('Boule de feu'),
      a: 'explosion',
      b: 'essence',
      d: _t('L’explosion porte plus loin et enflamme.'),
      par: 'n',
      pal: [2, 4, 6],
    },
    deflag: {
      n: _t('Déflagration'),
      a: 'feu',
      b: 'gaz',
      d: _t('Le nuage de gaz explose : 12 dégâts.'),
      par: 'n',
      pal: [2, 4, 7],
    },
    elec: {
      n: _t('Électrocution'),
      a: 'courant',
      b: 'eau',
      d: _t('Le courant frappe chaque zombie dans l’eau.'),
      par: 'n',
      pal: [3, 5, 8],
    },
    vapeur: {
      n: _t('Vapeur'),
      a: 'feu',
      b: 'eau',
      d: _t('Les zombies autour sont éteints et désorientés.'),
      par: 'n',
      pal: [2, 3, 5],
    },
    foudre: {
      n: _t('Foudre'),
      a: 'orage',
      b: 'eau',
      d: _t('La foudre tombe sur les zombies mouillés.'),
      par: 'n',
      pal: [3, 6, 10],
    },
    toxique: {
      n: _t('Fumée toxique'),
      a: 'feu',
      b: 'fumee',
      d: _t('La fumée verte brûle les zombies dedans.'),
      par: 'fois',
      pal: [3, 10, 25],
    },
    glisse: {
      n: _t('Glissade'),
      a: 'poussee',
      b: 'huile',
      d: _t('Le zombie glisse et déclenche le piège au bout.'),
      par: 'fois',
      pal: [3, 10, 25],
    },
    bris: {
      n: _t('Bris de glace'),
      a: 'gel',
      b: 'coup',
      d: _t('Un gros coup brise le zombie gelé : dégâts doublés.'),
      par: 'fois',
      pal: [3, 10, 25],
    },
    curee: {
      n: _t('Curée'),
      a: 'chiens',
      b: 'sang',
      d: _t('Les chiens mordent plus fort les zombies qui saignent.'),
      par: 'fois',
      pal: [5, 20, 50],
    },
    tension: {
      n: _t('Haute tension'),
      a: 'ferraille',
      b: 'grillage',
      d: _t('La ferraille reliée au Grillage électrifié électrocute.'),
      par: 'fois',
      pal: [3, 10, 25],
    },
  };
  const COMBO_KEYS = Object.keys(COMBOS);
  // record d'un combo selon sa règle (r = { fois, best } du carnet)
  const comboRecord = (id, r) => (!r ? 0 : COMBOS[id].par === 'n' ? r.best || 0 : r.fois || 0);
  // médaille : 0 = trouvé, 1 = bronze, 2 = argent, 3 = or
  const comboMedal = (id, r) => COMBOS[id].pal.filter(p => comboRecord(id, r) >= p).length;
  // v429 : ce qu'une carte déclenche sur les surfaces (pour l'afficher sur la carte)
  function comboTags(t) {
    const D = U[t];
    if (!D) return [];
    const g = [];
    if (D.ignite || D.molo || ['napalm', 'molotov', 'firetrap'].includes(t)) g.push('feu');
    if (D.elec || t === 'fen' || t === 'storm') g.push('courant');
    if (D.blast || D.mine || D.clay || D.dyn || D.rocks || ['grenade', 'air'].includes(t)) g.push('explosion');
    if (D.push) g.push('poussee');
    if (t === 'extinct') g.push('gel');
    if (CHIENS.has(t)) g.push('curee');
    if (D.bleed || D.bait) g.push('sang');
    if (FERRAILLE.has(t)) g.push('ferraille');
    if (t === 'genmech') g.push('volts');
    return g;
  }
  // v430 : Professeur Volts, l'eau qui touche un Grillage électrifié (ou la ferraille sous tension) électrocute
  function voltsEau(st, ev) {
    const sous = j => (st.grid[j] && st.grid[j].t === 'fen') || (st._elec && st._elec.has(j));
    for (const z of st.z) {
      if (z.hp <= 0 || !st._wet.has(z.pos)) continue;
      const touche = zoneFrom(z.pos, k => st._wet.has(k)).some(w => around(w).some(sous));
      if (touche) electrocute(st, z.pos, ev);
    }
  }
  // v431 (choix d'Amine) : le Géant de feu est le pyromane : flaques en feu +2 par tour, Embrasement doublé
  const PYRO_FLAQUE = 2;
  const pyromane = st => (has(st, 'heavyflame') ? PYRO_FLAQUE : 0);
  // v428 : Fumée toxique, le feu prend dans le nuage de la Fumée verte : il brûle les zombies dedans
  function toxify(st, i, ev) {
    const cloud = zoneFrom(i, k => smokeAt(st, k) && !st.smokeC[k].tox);
    cloud.forEach(k => (st.smokeC[k].tox = 1));
    ev.push({ i, k: 'toxic', cells: cloud });
    comboTxt(st, ev, i, _t('Fumée toxique !'), '#c6e04a', 'feu', 'toxique');
  }
  // v428 : la Fumée verte laisse un nuage sur sa case et autour
  function smokeCloud(st, n) {
    st.smokeC = st.smokeC || {};
    [n, ...around(n)].forEach(k => {
      if (k !== C && !isEdge(k)) st.smokeC[k] = { t: SMOKE_TURNS, tox: st.smokeC[k] ? st.smokeC[k].tox : 0 };
    });
  }
  // v428 : Glissade, un zombie repoussé sur l'huile glisse jusqu'au bout de la flaque, puis d'une case
  function glisse(st, z, ev) {
    if (!isOil(st.grid[z.pos]) || ZT[z.k].boss) return;
    const libre = p => {
      const u = st.grid[p];
      return p !== z.pos && !(u && U[u.t].block) && !st.z.some(o => o !== z && o.hp > 0 && o.pos === p);
    };
    const depart = z.pos;
    let n = 0;
    while (n < N && isOil(st.grid[z.pos])) {
      const b = back(z.pos);
      if (!libre(b)) break;
      z.pos = b;
      n++;
    }
    if (!n) return;
    ev.push({ i: z.pos, k: 'glisse', zid: z.id, from: depart });
    comboTxt(st, ev, z.pos, _t('Glissade !'), '#e0b84a', 'huile', 'glisse');
    const u = st.grid[z.pos];
    if (u && !isOil(u)) enter(st, z, z.pos, u, ev);
  }
  // une explosion (ou un souffle de feu) de rayon r en i allume l'essence et fait sauter le gaz
  function blastSurfaces(st, i, r, ev) {
    if (noFire(st)) return;
    st.grid.forEach((u, j) => {
      if (cheb(i, j) > r) return;
      if (gasAt(st, j)) deflagrate(st, j, ev);
      if (smokeAt(st, j) && !st.smokeC[j].tox) toxify(st, j, ev);
      if (fuelReady(st, st.grid[j])) embrase(st, j, ev);
    });
  }
  // la Butane frappée fuit : un nuage de gaz sur sa case et autour
  function leakGas(st, n, ev) {
    st.gasC = st.gasC || {};
    [n, ...around(n)].forEach(k => {
      if (k !== C && !isEdge(k)) st.gasC[k] = GAS_TURNS;
    });
    ev.push({ i: n, k: 'smoke' });
    comboTxt(st, ev, n, _t('Fuite de gaz'), '#c9d86a', 'gaz');
  }
  // chaque tour : les flaques allumées s'usent, le gaz se dissipe, puis le feu passe aux surfaces
  function surfaceTick(st, ev) {
    st.grid.forEach(u => {
      if (isFuel(u) && u.litT > 0) u.litT--;
    });
    if (st.gasC) for (const k in st.gasC) if (--st.gasC[k] <= 0) delete st.gasC[k];
    // v428 : la fumée toxique brûle, le nuage se dissipe ; le gel fond, le feu dégèle
    if (st.smokeC) {
      const su = st._su;
      st._su = { t: 'x_burn' };
      for (const z of st.z) {
        const s = st.smokeC[z.pos];
        if (z.hp > 0 && s && s.tox && !isEdge(z.pos)) hit(st, z, TOXIC_DMG, ev, -1, 1);
      }
      st._su = su;
      for (const k in st.smokeC) if (--st.smokeC[k].t <= 0) delete st.smokeC[k];
    }
    for (const z of st.z) if (z.gelT > 0) z.gelT = z.burnT > 0 ? 0 : z.gelT - 1;
    if (noFire(st)) return;
    for (const z of st.z) if (z.hp > 0 && z.burnT > 0 && !isEdge(z.pos)) igniteCell(st, z.pos, ev);
    st.grid.forEach((u, i) => {
      if (fuelLit(u)) around(i).forEach(k => (fuelReady(st, st.grid[k]) || gasAt(st, k)) && igniteCell(st, k, ev));
    });
  }
  // la cible d'un zombie : le leurre (Sirène, Épouvantail) ou le Tank le plus proche à portée de provocation, sinon l'abri
  // v280 : un zombie provoqué garde sa cible (z.lk) tant qu'elle attire encore : sans ce verrou, un détour autour d'un mur
  // le faisait sortir de portée, il revisait l'abri, revenait, et faisait des allers-retours sans jamais attaquer.
  const lureRange = u =>
    u ? (U[u.t].lure || (roleOf(u.t) === 'tank' ? TAUNT : 0)) + (talR(u, 'provoc') && U[u.t].block ? 1 : 0) : 0;
  function lureTarget(st, p, z) {
    if (st.rush) return C;
    if (st.noise && st.noise.until >= st.tick && !(st.noise.lure && z && ZT[z.k].boss)) return st.noise.i;
    if (z && z.provT >= st.tick && st.grid[z.provI] && U[st.grid[z.provI].t].taunt) return z.provI;
    // v445 : Mur humain (Rempart du 7 h 12), un zombie à côté de lui doit l'abattre avant d'avancer (pas les boss)
    if (z && !(ZT[z.k] || {}).boss) {
      const mur = around(p).find(j => st.grid[j] && U[st.grid[j].t].humanWall);
      if (mur != null) return mur;
    }
    // v441 (Amine) : l'épouvantail prime sur les tanks. Un zombie à sa portée le vise même si un tank est plus près,
    // et lâche le tank auquel il était accroché ; il garde ensuite l'épouvantail (même verrou que pour les tanks).
    if (z && z.lk != null && isEpouv(st.grid[z.lk])) return z.lk;
    const epouv = nearestLure(st, p, isEpouv);
    if (epouv !== C) {
      if (z) z.lk = epouv;
      return epouv;
    }
    if (z && z.lk != null && lureRange(st.grid[z.lk])) return z.lk;
    const best = nearestLure(st, p);
    if (z) z.lk = best === C ? null : best;
    return best;
  }
  // les épouvantails : Monsieur Paille et le Bal des épouvantails
  const EPOUVANTAILS = ['scare', 'balpaille'];
  const isEpouv = u => !!u && EPOUVANTAILS.includes(u.t);
  // l'attirant le plus proche qui a le zombie à sa portée (seulement parmi ceux que garde le filtre, s'il y en a un)
  function nearestLure(st, p, filtre) {
    let best = C,
      bd = 99;
    for (let j = 0; j < st.grid.length; j++) {
      const u = st.grid[j];
      if (!u || (filtre && !filtre(u))) continue;
      const r = lureRange(u);
      if (!r) continue;
      const d = cheb(p, j);
      if (d <= r && d < bd) {
        bd = d;
        best = j;
      }
    }
    return best;
  }
  const nbRoles = (st, i) => {
    const r = new Set();
    for (const j of around(i)) {
      const v = st.grid[j];
      if (v) r.add(roleOf(v.t));
    }
    return r;
  };
  function squad(st, i) {
    const u = st.grid[i];
    if (!u) return false;
    const me = roleOf(u.t);
    if (!me) return false;
    const r = nbRoles(st, i);
    r.add(me);
    return r.has('tank') && r.has('heal') && r.has('dps');
  }
  // v189 : détail des bonus de dégâts d'une unité posée en i. La nuit, le calcul des dégâts utilise cette même liste :
  // ce que le joueur voit est exactement ce qui est appliqué. s:1 = déjà compris dans stat().dmg (amélioration, reliques).
  // Chaque bonus : k (famille, pour la couleur), v (valeur), n (nom affiché), from (cases qui le donnent, pour tracer un lien).
  function dmgParts(st, i, pow) {
    const u = st.grid[i],
      P = [];
    if (!u || !U[u.t]) return P;
    const b = U[u.t],
      D = stat(st, u.t);
    if (!D.dmg) return P;
    if (pow == null) pow = power(st);
    const R = st.relics || [],
      T = TRAITS[u.trait] || {};
    const add = (k, v, n, from, s) => {
        if (v) P.push({ k, v, n, from: from || [], s: s ? 1 : 0 });
      },
      cells = f => around(i).filter(j => st.grid[j] && f(st.grid[j]));
    if (st.upg && st.upg[u.t] && b.dmg) add('upg', 1, _t('Carte améliorée'), 0, 1);
    if (R.includes('rage') && b.cat === 'melee') add('relic', 1, RELICS.rage.n, 0, 1);
    if (R.includes('sifflet') && DOGS.includes(u.t) && b.dmg) add('relic', 1, RELICS.sifflet.n, 0, 1);
    add('lvl', u.lvA || 0, (u.lvA || 0) > 1 ? _t`Niveau ×${u.lvA}` : _t('Niveau'));
    add('gold', u.gold || 0, _t('Version dorée'));
    if (hasEq(u, 'tape')) add('eq', u.gold || 0, U.tape.n);
    add('trait', T.dmgB || 0, T.n);
    if (u.trait === 'aguerri' && (u.kills || 0) >= 10) add('trait', 1, T.n);
    if (u.leg) add('gold', 1, _t('Légendaire'));
    if (u.ed === 'dor') add('gold', 1, _t('Édition dorée'));
    if (pow) {
      const L = cells(v => v.t === 'lamp');
      if (L.length) add('lamp', lampB(st, i, pow), U.lamp.n, L);
    }
    if (D.cat === 'shoot' && abriOn(st, 'v_radio')) add('radio', 1, U.v_radio.n);
    if (D.cat === 'shoot' && plansNow(st).nid.has(i)) add('plan', 1, PLANS.nid.n); // v459 : Nid de tireur
    add('sol', sol(st, i, u), _t('Bonus'));
    if (D.cat === 'melee' && abriOn(st, 'draisine')) add('lamp', 1, U.draisine.n);
    // renfort d'une carte voisine (Gros Couperet, Papy Ball-trap, Mécano) : deux cartes identiques ne se cumulent pas
    for (const t of new Set(cells(v => U[v.t].renfort && duGroupe(u.t, U[v.t].renfort)).map(j => st.grid[j].t)))
      add(
        'syn',
        1,
        U[t].n,
        cells(v => v.t === t),
      );
    if (D.binome) {
      const S = cells(v => estSoigneur(v.t));
      if (S.length) add('syn', 1, U[st.grid[S[0]].t].n, S);
    }
    if (squad(st, i))
      add(
        'squad',
        1,
        _t('Escouade'),
        cells(v => !!roleOf(v.t) && roleOf(v.t) !== roleOf(u.t)),
      );
    if (DOGS.includes(u.t)) {
      const H = cells(v => U[v.t].dogBoost);
      if (H.length) add('dog', 1, U[st.grid[H[0]].t].n, H);
    }
    if (D.cat === 'shoot' && st.alarmT >= st.tick) add('alarm', 1, _t('Alerte'));
    add('trait', u.zen || 0, _t('Méditation'));
    {
      const Ar = [i, ...around(i)].filter(j => st.grid[j] && U[st.grid[j].t].arena && st.grid[j].arena);
      add(
        'squad',
        Ar.reduce((a, j) => a + st.grid[j].arena, 0),
        _t('L’arène'),
        Ar.filter(j => j !== i),
      );
    }
    return P;
  }
  const BRAND_BOSS = 5; // marques du Fer rouge au plus sur un boss
  // v352 : un zombie repoussé par une unité (v445 : la Projection, le Contre-choc et le Bowling sont remplacés
  // par de vraies capacités, voir tankSkills ; la poussée ne déclenche plus les pièges)
  function pushZombie(st, z, i, D, ev) {
    for (let k = 0; k < (D.push > 1 ? D.push : 1) && z.hp > 0; k++) {
      const b = back(z.pos),
        bu = st.grid[b],
        wall = b === z.pos || !!(bu && U[bu.t].block);
      if (wall) continue;
      z.pos = b;
      glisse(st, z, ev);
    }
  }
  // v445 : Numéro de dressage (Grand Numéro). Tous les D.charm attaques, le zombie à 3 cases ou moins qui a le plus
  // de voisins se retourne contre eux pendant 2 de ses tours (même effet que la Fumée rouge, feudT).
  const CHARM_RNG = 3,
    CHARM_TOURS = 2;
  function charmZombie(st, i, u, D, ev) {
    if ((u.chN = (u.chN || 0) + 1) % D.charm !== 0) return;
    const voisins = z => st.z.filter(o => o !== z && o.hp > 0 && !isEdge(o.pos) && cheb(o.pos, z.pos) <= 1).length;
    const ts = st.z.filter(
      z => z.hp > 0 && !isEdge(z.pos) && !ZT[z.k].boss && !(z.feudT > 0) && cheb(z.pos, i) <= CHARM_RNG,
    );
    if (!ts.length) return;
    ts.sort((a, b) => voisins(b) - voisins(a) || cheb(a.pos, i) - cheb(b.pos, i) || a.id - b.id);
    ts[0].feudT = CHARM_TOURS;
    ev.push({ i: ts[0].pos, k: 'skill', txt: _t('Dressé !'), c: '#e98bd8' });
  }
  // v445 : Tombé (Géant du ring). Après son attaque, il achève les zombies à côté de lui qui ont D.pin PV ou moins
  // (pas les boss) et récupère PIN_SOIN PV par tombé.
  const PIN_SOIN = 3;
  function pinZombies(st, i, u, D, ev, got) {
    st.z
      .filter(z => z.hp > 0 && z.hp <= D.pin && !isEdge(z.pos) && !ZT[z.k].boss && cheb(z.pos, i) <= 1)
      .forEach(z => {
        got(hit(st, z, z.hp + 9, ev, i, 1));
        cure(st, u, PIN_SOIN, u);
        ev.push({ i: z.pos, k: 'skill', txt: _t('Tombé !'), c: '#ffcf5c' });
      });
  }
  // v406 : L'Œil des secours, dégâts multipliés contre les boss et les Sapeurs
  // v406 : Radio des secours, tous les N tours, tir en plus pour les tireurs collés à l'abri
  const radioSalvo = st => abriOn(st, 'v_radio') && st.tick % U.v_radio.salvo === 0;
  const huntMult = (D, z) => (D.hunt && (ZT[z.k].boss || z.k === 'sap') ? D.hunt : 1);
  // v406 : Calibre 50, le zombie vivant sur la case juste derrière la cible, dans l'axe du tir
  function zombieBehind(st, from, at) {
    const [fr, fc] = rc(from),
      [ar, ac] = rc(at),
      r = ar + Math.sign(ar - fr),
      c = ac + Math.sign(ac - fc);
    if (r < 0 || c < 0 || r >= N || c >= N) return null;
    const b = idx(r, c);
    return st.z.find(o => o.hp > 0 && o.pos === b && !isEdge(o.pos)) || null;
  }
  function attack(st, i, u, D, rng, dmg, ev) {
    // v373 : talent Coup critique, 1 attaque sur 4 au double
    if (talR(u, 'crit') && (u.critN = (u.critN || 0) + 1) % 4 === 0) {
      dmg *= 2;
      ev.push({ i, k: 'skill', txt: _t('Critique !'), c: '#ffcf4a' });
    }
    const inR = () => st.z.filter(z => z.hp > 0 && !isEdge(z.pos) && inRange(z.pos, i, rng));
    const got = k => {
      if (k) {
        u.kills = (u.kills || 0) + 1;
        u.nk = (u.nk || 0) + 1;
        edKill(st, u);
        if (hasEq(u, 'bandage')) cure(st, u, 1, u);
        if (talR(u, 'sang')) cure(st, u, 1, u);
        if (D.healKill)
          around(i).forEach(j => {
            const v = st.grid[j];
            if (v && U[v.t].block && v.hp < maxHp(st, v)) {
              cure(st, v, 1, u);
              ev.push({ i: j, k: 'heal', src: i });
            }
          });
      }
    };
    const parCoup = bonusParCoup(st, u);
    if (D.aoe) {
      let ts = inR();
      if (D.aoeMax)
        ts = ts.sort((a, b) => cheb(a.pos, i) - cheb(b.pos, i) || cheb(a.pos, C) - cheb(b.pos, C)).slice(0, D.aoeMax);
      if (ts.length) {
        // v445 : Fosse (Roi du pogo), plus la foule est dense, plus il frappe fort, et il se soigne sur chaque zombie touché
        if (D.fosse) dmg += Math.min(D.fosse, ts.filter(z => cheb(z.pos, i) <= 1).length);
        ts.forEach(z => {
          got(hit(st, z, dmg + parCoup + bonusRoute(st, z), ev, i));
          // v418 : le Géant de feu enflamme vraiment ses cibles (annoncé sur la carte, jamais appliqué)
          if (D.ignite) {
            if (z.hp > 0) z.burnT = Math.max(z.burnT || 0, D.ignite);
            igniteCell(st, z.pos, ev);
          }
        });
        ev.push({ i, k: 'fire' });
        if (D.fosse) cure(st, u, ts.length, u);
      }
      return;
    }
    if (D.molo || D.blast) {
      const ts = inR();
      if (!ts.length) return;
      let best = null,
        bc = -1;
      for (const z of ts) {
        const c = st.z.filter(o => o.hp > 0 && cheb(o.pos, z.pos) <= 1).length;
        if (c > bc) {
          bc = c;
          best = z;
        }
      }
      const at = best.pos;
      ev.push({ i, k: 'fire' }, D.blast ? { i: at, k: 'boom' } : { i: at, k: 'molo', src: i });
      st.z
        .filter(o => o.hp > 0 && cheb(o.pos, at) <= 1)
        .forEach(o => {
          const coup = D.heavy && (ZT[o.k].boss || o.k === 'fat') ? dmg * D.heavy : dmg;
          got(hit(st, o, coup + parCoup + bonusRoute(st, o), ev, i, 1));
          if (D.molo) o.burnT = Math.max(o.burnT || 0, 2);
        });
      // v418 : le cocktail allume l'essence et le gaz là où il tombe ; la roquette les fait sauter
      if (D.molo) [at, ...around(at)].forEach(j => igniteCell(st, j, ev));
      else blastSurfaces(st, at, 1, ev);
      return;
    }
    // le bonus (dmg − dégâts de base) compte une fois par attaque : il est réparti entre les tirs ou morsures
    const H = coupsDe(st, i, u, D),
      bonus = Math.max(0, dmg - D.dmg),
      dh = h => D.dmg + Math.floor(bonus / H) + (h < bonus % H ? 1 : 0);
    const done = new Set();
    if (D.charm) charmZombie(st, i, u, D, ev);
    for (let h = 0; h < H; h++) {
      let ts = inR();
      if (D.distinct) ts = ts.filter(z => !done.has(z.id));
      if (!ts.length) break;
      const chien = CHIENS.has(baseOf(u.t));
      // v430 : Curée, un chien va d'abord sur un zombie qui saigne
      // la Lanceuse de couteaux va d'abord sur un zombie étourdi ou empoigné
      const fixe = z => (z.etourdiT >= st.tick ? 1 : 0);
      ts.sort(
        (a, b) =>
          (chien ? bloody(st, b) - bloody(st, a) : 0) ||
          (D.cibleFixe ? fixe(b) - fixe(a) : 0) ||
          cheb(a.pos, C) - cheb(b.pos, C) ||
          a.hp - b.hp,
      );
      const z = ts[0];
      done.add(z.id);
      const curee = chien && bloody(st, z) ? CUREE_DMG : 0;
      if (curee) comboUneFois(st, 'curee', ev, z.pos, _t('Curée !'), '#d8343a', 'sang', 'curee');
      const xb =
        (hasEq(u, 'binoc') && manh(z.pos, i) > 2 ? 1 : 0) +
        (hasEq(u, 'torch') && z.hp >= z.max ? 1 : 0) +
        (D.cibleFixe && fixe(z) ? D.cibleFixe : 0) +
        (D.ciblePiege && z.retenuT >= st.tick ? D.ciblePiege : 0) +
        (h === 0 ? bonusRoute(st, z) : 0) +
        parCoup;
      const exK = D.exec
        ? D.exec - (hasEq(u, 'ronin') ? 1 : 0)
        : hasEq(u, 'ronin')
          ? 4
          : u.sabreN === st.night
            ? SABRE_TOUS
            : 0; // v283 : Le Ronin ; ou le sabre du Samouraï tombé
      const ex = exK && !ZT[z.k].boss && (u.exN = (u.exN || 0) + 1) % exK === 0;
      const shot = (D.heavy && (ZT[z.k].boss || z.k === 'fat') ? dh(h) * D.heavy : dh(h)) * huntMult(D, z) + xb + curee;
      const killed = ex ? hit(st, z, z.hp + 9, ev, i, 1) : hit(st, z, shot, ev, i);
      ev.push({ i, k: 'fire' });
      got(killed);
      if (D.pierceBehind) {
        const zb = zombieBehind(st, i, z.pos);
        if (zb) got(hit(st, zb, shot, ev, i));
      }
      if (D.stunShot && z.hp > 0 && !ZT[z.k].boss) {
        etourdir(st, z, D.stunShot);
        z.dazeT = st.tick + D.stunShot; // v421 : étourdi par la Dompteuse, il prend double dégâts
      }
      if (D.mark && z.hp > 0) z.markT = Math.max(z.markT || 0, D.mark + 1);
      if (D.taunt && z.hp > 0 && !ZT[z.k].boss) {
        z.provI = i;
        z.provT = st.tick + D.taunt;
      }
      if (D.brand && z.hp > 0)
        z.brand = Math.min(ZT[z.k].boss && !sansPlafond(st) ? BRAND_BOSS : 99, (z.brand || 0) + 1);
      if (D.ignite && z.hp > 0) z.burnT = Math.max(z.burnT || 0, D.ignite);
      // v418 : un tir de feu allume la surface sous sa cible, un arc électrique passe dans l'eau
      if (D.ignite) igniteCell(st, z.pos, ev);
      if (D.elec) electrocute(st, z.pos, ev);
      // v445 : Clé de bras (Hercule), une attaque sur deux, le zombie empoigné perd D.grip tours (pas les boss)
      if (D.grip && z.hp > 0 && !ZT[z.k].boss && (u.gripN = (u.gripN || 0) + 1) % 2 === 1) {
        etourdir(st, z, D.grip);
        ev.push({ i: z.pos, k: 'skill', txt: _t('Clé de bras'), c: '#ffb35c' });
      }
      if (D.stun && z.hp > 0 && (u.t !== 'k9' || u.stunT !== st.tick)) {
        etourdir(st, z, D.stun);
        u.stunT = st.tick;
      }
      if (D.push && z.hp > 0 && !ZT[z.k].boss) pushZombie(st, z, i, D, ev);
      if (D.feed && killed) cure(st, u, 1, u);
    }
    if (D.pin) pinZombies(st, i, u, D, ev, got);
  }
  // soin d'un soigneur posé : bonus communs à tous les soins (relique, dorée, escouade, talent)
  const healBonus = (st, i, u) =>
    (hasR(st, 'chirurgien') ? 1 : 0) + (u.gold || 0) + (squad(st, i) ? 1 : 0) + (talR(u, 'mains') ? 1 : 0);
  // v411 : rôles des soigneurs : zone ou groupe (toutes les unités proches), urgence, tanks, polyvalent (unités et défenses)
  function healTurn(st, i, u, D, ev) {
    const bonus = healBonus(st, i, u);
    if (D.zoneHeal) {
      const every = Math.max(1, (D.zoneEvery || 2) - (talR(u, 'secours') ? 1 : 0));
      if (st.tick % every) return;
      st.grid.forEach((v, j) => {
        if (j === i || !v || !isUnit(v.t) || cheb(i, j) > D.zoneHeal || !wantsHeal(st, v)) return;
        cure(st, v, D.heal + bonus, u);
        ev.push({ i: j, k: 'heal', src: i });
      });
      return;
    }
    if (!(D.hfast || talR(u, 'secours') || st.tick % 2 === 0)) return;
    // les cases des blessés (pas les unités) : l'affichage relie le soigneur à sa cible
    const near = D.hrng > 1 ? st.grid.map((v, j) => j).filter(j => j !== i && inRange(j, i, D.hrng)) : around(i);
    let ns = near.filter(
      j =>
        st.grid[j] &&
        isUnit(st.grid[j].t) &&
        wantsHeal(st, st.grid[j]) &&
        (!D.urgent || st.grid[j].hp * 2 < maxHp(st, st.grid[j])),
    );
    const lack = j => healTarget(st, j).hp - maxHp(st, healTarget(st, j));
    // les unités d'abord : la Mère Abbesse ne répare une défense que s'il n'y a aucun blessé à soigner
    if (D.healWalls && !ns.length)
      ns = ns.concat(
        near.filter(j => repTarget(st, j) && repTarget(st, j).hp < maxHp(st, repTarget(st, j)) && repOK(st, j)),
      );
    if (!ns.length) return;
    if (D.tankHeal) {
      const tanks = ns.filter(j => roleOf(st.grid[j].t) === 'tank' && st.grid[j].hp < maxHp(st, st.grid[j]));
      if (tanks.length) {
        tanks.sort((a, b) => lack(a) - lack(b));
        cure(st, st.grid[tanks[0]], D.tankHeal + bonus, u);
        ev.push({ i: tanks[0], k: 'heal', src: i });
        return;
      }
    }
    ns.sort((a, b) => lack(a) - lack(b));
    const j = ns[0],
      w = isUnit((st.grid[j] || {}).t) && wantsHeal(st, st.grid[j]) ? st.grid[j] : repTarget(st, j);
    if (w !== st.grid[j]) repDone(st, j);
    cure(st, w, D.heal + bonus, u);
    ev.push({ i: j, k: 'heal', src: i, rep: w !== st.grid[j] ? 1 : undefined });
  }
  // ce que soigne un soigneur polyvalent sur une case : l'unité blessée, sinon la défense
  const healTarget = (st, j) =>
    st.grid[j] && isUnit(st.grid[j].t) && st.grid[j].hp < maxHp(st, st.grid[j])
      ? st.grid[j]
      : repTarget(st, j) || st.grid[j];
  // v352 : un soigneur soigne un blessé, ou Sœur Mêlée même en pleine forme (le surplus devient un bouclier)
  const wantsHeal = (st, v) => v.hp < maxHp(st, v) || !!U[v.t].overheal;
  // réparateurs (Mécanicien, Atelier, Charpentier, L'Ingénieur) : ils réparent les murs et les postes de soutien ; les soigneurs, eux, soignent les unités
  const repairable = t => !!(U[t] && U[t].block && (U[t].cat === 'wall' || U[t].cat === 'post'));
  // v276 : ce qu'un réparateur répare sur une case : la défense ou le poste, ou le mur sous un tireur perché
  const repTarget = (st, j) => {
    const v = st.grid[j];
    return !v ? null : repairable(v.t) ? v : v.perch || null;
  };
  const woodRep = w => (matOf(w.t) === 'bois' ? 1 : 0); // le bois se répare mieux
  // réparations : une même case de défense ne reçoit qu'une réparation par tour
  const repOK = (st, j) => (st._rep || {})[j] !== st.tick,
    repDone = (st, j) => {
      (st._rep || (st._rep = {}))[j] = st.tick;
    };
  const SPITS = 3;
  // un zombie frappe une unité qui bloque (au contact, ou à distance pour le cracheur)
  function strike(st, z, n, u, ev, ranged, pow) {
    st._zk = z.k;
    if (!z.reach) {
      z.reach = 1;
      st.reached = (st.reached || 0) + 1;
    }
    // v276 : un tireur perché est protégé par son mur au contact (les crachats le visent, lui)
    if (u.perch && !ranged) u = u.perch;
    // v352 : Garde du corps (Videur) : il prend le coup à la place de son voisin
    if (isUnit(u.t) && !U[u.t].guard) {
      const g = around(n).find(j => st.grid[j] && st.grid[j].hp > 0 && U[st.grid[j].t].guard);
      // v353 : il couvre un coup sur deux
      if (g != null && (st.grid[g].gN = (st.grid[g].gN || 0) + 1) % 2 === 1) {
        n = g;
        u = st.grid[g];
        ev.push({ i: g, k: 'skill', txt: _t('Je te couvre !'), c: '#7cc7ff' });
      }
    }
    const T = ZT[z.k],
      D = stat(st, u.t);
    if (T.sap) {
      z.hp = 0;
      z.bit = 1;
      let left = D.cat === 'wall' ? D.antiSap || (matOf(u.t) === 'pierre' ? STONE_SAP : SAP_WALL) : 6;
      // 8 dégâts au mur frappé (le surplus passe aux murs reliés les plus proches), 6 à une unité, puis 3 autour
      const cells =
        D.cat === 'wall'
          ? [
              n,
              ...wallGroup(st, n)
                .filter(j => j !== n)
                .sort((a, b) => cheb(a, n) - cheb(b, n)),
            ]
          : [n];
      for (const j of cells) {
        const v = j === n ? u : st.grid[j];
        if (!v || left <= 0) continue;
        const d = murTient(st, v) ? 0 : Math.min(left, v.hp);
        v.hp -= d;
        ouch(st, v, d, d);
        left -= d;
        ev.push({ i: j, txt: '−' + d, k: 'bite', zid: z.id });
        if (v.hp <= 0) breakWall(st, j, v, ev);
      }
      sapBlast(st, z.pos, ev);
      return;
    }
    // v375 : talent Esquive, 1 coup sur 5 évité
    if (isUnit(u.t) && talR(u, 'esq') && (u.esqN = (u.esqN || 0) + 1) % 5 === 0) {
      ev.push({ i: n, k: 'skill', txt: _t('Esquive !'), c: '#9be37a' });
      return;
    }
    let d = T.boss ? bossHit(st) : zhit(st, z);
    if (roleOf(u.t) === 'tank') {
      u.blk = (u.blk || 0) + 1;
      if (u.blk % (hasEq(u, 'gear') || hasR(st, 'gilet') ? 2 : 3) === 0) {
        // v352 : les Chiens farceurs esquivent au lieu de bloquer, et le zombie se blesse
        if (D.dodge) {
          hit(st, z, D.dodge, ev, n);
          ev.push({ i: n, k: 'skill', txt: _t('Esquive !'), c: '#9be37a' });
        } else ev.push({ i: n, txt: _t('bloqué'), k: 'block', zid: z.id });
        return;
      }
    }
    if (
      !T.boss &&
      isUnit(u.t) &&
      (abriOn(st, 'trench') || st.grid.some((v, j) => v && U[v.t].ward && j !== n && cheb(j, n) <= U[v.t].ward))
    )
      d = Math.max(1, d - 1);
    if (!T.boss && isUnit(u.t) && st._encl && st._encl.has(n)) d = Math.max(1, d - 1);
    if (!T.boss && isWallU(u) && plansNow(st).rempart.has(n)) d = Math.max(1, d - 1); // v459 : Rempart
    // v373 : talents Peau dure (tank) et Ange gardien (soigneur voisin)
    if (isUnit(u.t) && talR(u, 'peau')) d = Math.max(1, d - 1);
    if (isUnit(u.t) && around(n).some(j => j !== n && st.grid[j] && st.grid[j].hp > 0 && talR(st.grid[j], 'ange')))
      d = Math.max(1, d - 1);
    // curée (v114) : une unité encerclée prend +1 dégât par autre zombie à son contact (+2 au plus). v132 : les Tanks l'ignorent (ils sont faits pour être encerclés)
    if (!T.boss && isUnit(u.t) && roleOf(u.t) !== 'tank')
      d += Math.min(
        CUREE_MAX + (men(st, 6) ? 1 : 0),
        st.z.filter(o => o !== z && o.hp > 0 && !ZT[o.k].boss && cheb(o.pos, n) <= 1).length,
      );
    // plafond par coup (Agent anti-émeute, Sacs de sable) : appliqué en dernier, après tous les bonus (v133)
    if (D.cap && !T.boss) d = Math.min(d, D.cap);
    if (murTient(st, u)) d = 0; // dernier souffle du Rempart du 7 h 12
    const tn = n,
      tu = u;
    if (d > 0) tu.hitT = st.tick; // v352 : Méditation du Moine
    // v352 : le bouclier (Sœur Mêlée, Brancard blindé) prend les coups en premier
    if (tu.sh > 0 && d > 0) {
      const a = Math.min(tu.sh, d);
      tu.sh -= a;
      d -= a;
    }
    ouch(st, tu, d, tu.hp);
    tu.hp -= d;
    // v373 : talent Increvable, une fois par nuit
    if (tu.hp <= 0 && talR(tu, 'inc') && tu.incN !== st.night) {
      tu.incN = st.night;
      tu.hp = 1;
      ev.push({ i: tn, k: 'skill', txt: _t('Increvable !'), c: '#9fd86b' });
    }
    ev.push({ i: tn, txt: '−' + d, k: ranged ? 'spit' : 'bite', zid: z.id, from: z.pos });
    tankRetort(st, z, tn, tu, D, ev, ranged);
    // v276 : matières. Un mur en feu enflamme le zombie qui le frappe ; un zombie en feu enflamme le bois ;
    // un mur de métal relié à un Grillage électrifié alimenté électrocute.
    if (!ranged && D.cat === 'wall') {
      if (u.fireT > 0) z.burnT = Math.max(z.burnT || 0, WALL_FIRE);
      else if (z.burnT > 0) igniteWall(st, n, u, ev);
      if (pow && st._elec && st._elec.has(n)) {
        hit(st, z, shockDmg(st), ev, n);
        electrocute(st, z.pos, ev);
      }
    }
    if (!ranged && u.t === 'fen' && pow) {
      hit(st, z, shockDmg(st), ev, n);
      electrocute(st, z.pos, ev);
    }
    if (!ranged && D.thorns && u.t !== 'fen') hit(st, z, D.thorns, ev, n);
    if (!ranged && D.stunHit && u.stunN !== st.night && !T.boss) {
      u.stunN = st.night;
      etourdir(st, z, D.stunHit);
      ev.push({ i: n, k: 'smoke' });
    }
    // riposte : une unité de corps à corps frappée au contact rend le coup aussitôt
    // v358 : une seule riposte par tour, même frappée par plusieurs zombies (le corps à corps écrasait le reste)
    const tourDeRiposte = st.night + ':' + (st.tick || 0);
    if (!ranged && D.cat === 'melee' && D.dmg && u.hp > 0 && z.hp > 0 && u.ripT !== tourDeRiposte) {
      u.ripT = tourDeRiposte;
      if (hit(st, z, D.dmg + unitDmg(u) + (talR(u, 'rip') ? 2 : 0) + sol(st, n, u), ev, n)) {
        u.kills = (u.kills || 0) + 1;
        u.nk = (u.nk || 0) + 1;
        edKill(st, u);
      }
    }
    // v418 : la Butane frappée fuit (nuage de gaz) ; un zombie en feu la fait sauter aussitôt
    if (D.gas) {
      st.grid[n] = null;
      st._su = u;
      leakGas(st, n, ev);
      if (z.burnT > 0) igniteCell(st, n, ev);
      st._su = null;
      return;
    }
    if (tu.hp <= 0 && breakWall(st, tn, tu, ev) && stat(st, tu.t).tire && !st.grid[tn])
      st.grid[tn] = { t: 'fire', hp: 1, gen: 1, blaze: 1 };
  }
  // v352 : ripostes des tanks après un coup reçu (chiens de Madame Pompon, Blindage du Mastodonte, piquants du Skateur)
  // et Brancard blindé du Convoi des secours
  function tankRetort(st, z, n, u, D, ev, ranged) {
    if (!ranged && D.dogGuard)
      around(n).forEach(j => {
        const v = st.grid[j];
        if (v && DOGS.includes(v.t) && z.hp > 0) hit(st, z, stat(st, v.t).dmg || 1, ev, j);
      });
    if (!ranged && D.ram && z.hp > 0) hit(st, z, 1 + Math.floor(Math.max(0, u.hp) / 10), ev, n);
    if (!ranged && u.spk && z.hp > 0) hit(st, z, 1, ev, n);
    if (u.hp > 0 && u.hp < 3 && isUnit(u.t) && u.cvN !== st.night) {
      const c = around(n).find(j => st.grid[j] && st.grid[j].hp > 0 && U[st.grid[j].t].stretcher);
      if (c != null) {
        u.cvN = st.night;
        u.sh = (u.sh || 0) + U[st.grid[c].t].stretcher;
        ev.push({ i: n, k: 'skill', txt: _t('Bouclier') + ' +' + U[st.grid[c].t].stretcher, c: '#7cc7ff' });
      }
    }
  }
  // v386 : pièges durables (décision d'Amine). Un piège déclenché se bloque au lieu de disparaître. À l'aube, chaque
  // technicien (réparateurs : Mécano, Soudeuse, Bielle, Volts, Roi de la casse, Bricoleur) en réarme 3 ; sinon le joueur
  // le réarme pour 1 énergie. Après quelques nuits de service, le piège casse et sa carte part à la défausse.
  // Chaque technicien (3 au plus) donne +1 nuit de service.
  // v387 : les pièges s'émoussent (idée d'Amine). Le 1er zombie prend toute la puissance du piège ; ensuite, chaque
  // passage la fait tomber au hasard entre la moitié (deux tiers avec un technicien) et la valeur précédente moins 1.
  // Sous le quart de sa puissance de départ, le piège se bloque. Le réarmement le remet à neuf.
  const TECH_REARM = 3,
    TECH_MAX = 3,
    REARM_COST = 1,
    TRAP_LIFE = { once: 4, decay: 4, flow: 15 },
    FLOW_PER_TECH = 3,
    DULL_FLOOR = 1 / 2,
    TECH_DULL_FLOOR = 2 / 3,
    JAM_AT = 1 / 4;
  // la valeur qui s'émousse : dégâts (pièges qui blessent ou explosent) ou durée (pièges de contrôle)
  const TRAP_POWER = ['trap', 'spike', 'log', 'mine', 'rocks', 'clay', 'firetrap', 'net', 'smoke', 'feud', 'bait'];
  const powerField = t => TRAP_POWER.find(f => U[t][f]);
  // genre de piège durable : 'decay' (s'émousse à chaque zombie), 'once' (une fois par nuit : Réveil-matin, Trou de loup),
  // 'flow' (agit en continu, s'use au passage des zombies). Butane (il bloque et saute) et Ronces de fer (mur tracé) restent à part.
  function trapKind(t) {
    const D = U[t];
    if (!D || D.cat !== 'trap' || D.gas || D.wire || D.alarm || D.wet) return null;
    if (D.burn || D.bleed) return 'flow';
    if (powerField(t)) return 'decay';
    return 'once';
  }
  // les flaques en feu offertes (pneus en feu) restent comme avant : elles s'éteignent à l'aube
  const isDurableTrap = u => !!u && !u.gen && !!trapKind(u.t);
  const isTechU = u => !!u && u.hp > 0 && !!(U[u.t] || {}).tech;
  const techCount = st => st.grid.filter(isTechU).length;
  const techBonus = st => (sansPlafond(st) ? techCount(st) : Math.min(TECH_MAX, techCount(st)));
  // puissance d'un piège qui s'émousse : de départ (améliorations comprises), puis actuelle
  const trapBase = (st, u) => stat(st, u.t)[powerField(u.t)];
  const trapPower = (st, u) => (isDurableTrap(u) && u.pow != null ? u.pow : trapBase(st, u));
  // durée de service : nuits pour 'once' et 'decay', passages de zombies pour 'flow'
  function trapLife(st, u) {
    const k = trapKind(u.t),
      b = techBonus(st);
    return k === 'flow' ? TRAP_LIFE.flow + FLOW_PER_TECH * b : TRAP_LIFE[k] + b;
  }
  // tirage sans Math.random : une nuit se rejoue à l'identique (défi du jour, reprise de sauvegarde)
  function trapRoll(st, n, zid) {
    let h = ((st.night || 0) * 374761393 + (st.tick || 0) * 668265263 + n * 2246822519 + (zid || 0) * 3266489917) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // un piège qui ne s'émousse pas se déclenche : bloqué s'il est durable, retiré sinon
  function spendTrap(st, n, u) {
    if (!isDurableTrap(u)) {
      if (st.grid[n] === u) st.grid[n] = null;
      return;
    }
    u.off = 1;
    u.fired = 1;
  }
  // un piège vient de servir : il s'émousse, et se bloque quand il est trop faible
  function dullTrap(st, n, u, zid) {
    if (!isDurableTrap(u)) {
      // pièges offerts : comme avant la v386 (charges sur les PV, sinon retiré)
      if (U[u.t].log) return;
      if (stat(st, u.t).hp > 1 && --u.hp > 0) return;
      if (st.grid[n] === u) st.grid[n] = null;
      return;
    }
    const cur = trapPower(st, u),
      lo = Math.ceil(cur * (techCount(st) ? TECH_DULL_FLOOR : DULL_FLOOR)),
      hi = cur - 1,
      next = hi <= lo ? hi : lo + Math.floor(trapRoll(st, n, zid) * (hi - lo + 1));
    u.fired = 1;
    if (next <= 0 || next < trapBase(st, u) * JAM_AT) {
      u.off = 1;
      delete u.pow;
    } else u.pow = next;
  }
  // un zombie passe sur un piège continu : il s'use, et casse tout de suite quand il est usé
  function wearFlowTrap(st, n, u) {
    if (!isDurableTrap(u)) return;
    u.wear = (u.wear || 0) + 1;
    if (u.wear >= trapLife(st, u) && st.grid[n] === u) st.grid[n] = null;
  }
  function rearmTrap(u) {
    delete u.off;
    delete u.pow;
  }
  // v406 : Akela, une fois par nuit pour chaque piège, réarme les pièges bloqués ou émoussés autour de lui
  function rearmNearTraps(st, i, range, ev) {
    st.grid.forEach((v, j) => {
      if (!isDurableTrap(v) || cheb(i, j) > range || v.akN === st.night || !(v.off || v.pow != null)) return;
      rearmTrap(v);
      v.akN = st.night;
      ev.push({ i: j, k: 'skill', txt: _t('Réarmé'), c: '#c9e36b' });
    });
  }
  // à l'aube : usure des pièges qui ont servi, casse des pièges usés, puis réarmement par les techniciens
  function serviceTraps(st) {
    const out = { broke: 0, rearmed: 0, blocked: 0 };
    st.grid.forEach((u, i) => {
      if (!isDurableTrap(u) || trapKind(u.t) === 'flow') return;
      if (u.fired) u.wear = (u.wear || 0) + 1;
      delete u.fired;
      if ((u.wear || 0) >= trapLife(st, u)) {
        st.grid[i] = null;
        out.broke++;
      }
    });
    // v406 : Champ de mines, retrouve toute sa puissance à chaque aube (sans compter dans les réarmements des techniciens)
    st.grid.forEach(u => {
      if (isDurableTrap(u) && U[u.t].dawnRearm) rearmTrap(u);
    });
    let free = TECH_REARM * techCount(st);
    st.grid.forEach(u => {
      if (!isDurableTrap(u) || !u.off) return;
      if (free > 0) {
        rearmTrap(u);
        free--;
        out.rearmed++;
      } else out.blocked++;
    });
    st.trapDawn = out;
    return out;
  }
  // le jour : réarmer un piège bloqué à la main (1 énergie), ou désamorcer un piège pour libérer sa case
  const canRearm = (st, i) => {
    const u = st.grid[i];
    return !st.z.length && isDurableTrap(u) && !!u.off && (st.energy ?? ENERGY) >= REARM_COST;
  };
  function rearm(st, i) {
    if (!canRearm(st, i)) return false;
    st.energy -= REARM_COST;
    rearmTrap(st.grid[i]);
    return true;
  }
  const canDisarm = (st, i) => !st.z.length && !!st.grid[i] && U[st.grid[i].t].cat === 'trap';
  function disarm(st, i) {
    if (!canDisarm(st, i)) return false;
    st.grid[i] = null;
    return true;
  }
  // un zombie entre sur une case sans obstacle
  function enter(st, z, n, u, ev) {
    if (!u || U[u.t].block) return;
    const D = stat(st, u.t),
      tb = plansNow(st).chicane.has(n) ? CHICANE_DMG : 0; // v459 : Chicane
    // un piège bloqué ne fait plus rien (le Trou de loup ouvert ralentit encore)
    if (u.off && !D.pit) return;
    // v430 : Ligne à haute tension, la ferraille reliée au Grillage électrifié électrocute qui marche dessus
    if (FERRAILLE.has(u.t) && st._elec && st._elec.has(n)) {
      hit(st, z, shockDmg(st), ev, n);
      ev.push({ i: n, k: 'zap', zid: z.id });
      electrocute(st, z.pos, ev);
      comboUneFois(st, 'ht' + n, ev, n, _t('Haute tension !'), '#7fd8ff', 'courant', 'tension');
    }
    // v418 : une flaque d'essence pas encore allumée ralentit sans s'user
    const dryFuel = isFuel(u) && !fuelLit(u);
    if (trapKind(u.t) === 'flow' && !dryFuel) wearFlowTrap(st, n, u);
    if (dryFuel) z.cd += 1;
    // puissance du piège à ce passage (dégâts ou durée), lue avant qu'il s'émousse
    const pw = trapKind(u.t) === 'decay' ? trapPower(st, u) : 0;
    if (D.trap) {
      hit(st, z, pw + tb, ev, n);
      dullTrap(st, n, u, z.id);
    }
    if (D.mine) {
      dullTrap(st, n, u, z.id);
      explode(st, n, pw + tb, ev);
    }
    if (D.spike) {
      hit(st, z, pw + tb, ev, n);
      dullTrap(st, n, u, z.id);
    }
    if (D.wire) {
      hit(st, z, D.wire + tb, ev, n);
      z.cd += ZT[z.k].spd;
    }
    if (D.clay) {
      dullTrap(st, n, u, z.id);
      st.z.filter(o => o.hp > 0 && cheb(o.pos, n) <= 2).forEach(o => hit(st, o, pw + tb, ev, n, 1));
      ev.push({ i: n, k: 'boom' });
      blastSurfaces(st, n, 2, ev);
    }
    if (D.firetrap) {
      dullTrap(st, n, u, z.id);
      st.z
        .filter(o => o.hp > 0 && cheb(o.pos, n) <= 1)
        .forEach(o => {
          hit(st, o, pw + tb, ev, n, 1);
          o.burnT = Math.max(o.burnT || 0, 3);
        });
      ev.push({ i: n, k: 'boom' });
      blastSurfaces(st, n, 1, ev);
    }
    if (D.net) {
      z.cd += pw;
      z.retenuT = st.tick + pw;
      ev.push({ i: n, k: 'eat', zid: z.id });
      dullTrap(st, n, u, z.id);
    }
    if (D.feud) {
      st.z.filter(o => o.hp > 0 && cheb(o.pos, n) <= 1).forEach(o => (o.feudT = pw));
      ev.push({ i: n, k: 'smoke' });
      dullTrap(st, n, u, z.id);
    }
    if (D.smoke) {
      st.z.filter(o => o.hp > 0 && cheb(o.pos, n) <= 1).forEach(o => (o.cd += pw));
      smokeCloud(st, n);
      ev.push({ i: n, k: 'smoke' });
      dullTrap(st, n, u, z.id);
    }
    if (D.bait) {
      z.cd += pw;
      z.retenuT = st.tick + pw;
      saigne(st, n); // v430 : la viande crue laisse du sang : les chiens font curée
      ev.push({ i: n, k: 'eat', zid: z.id });
      dullTrap(st, n, u, z.id);
    }
    // le Bélier offert garde sa limite de 3 coups par nuit ; le Bélier posé s'émousse
    if (D.log && (isDurableTrap(u) || (u.lu || 0) < 3)) {
      u.lu = (u.lu || 0) + 1;
      dullTrap(st, n, u, z.id);
      hit(st, z, pw + tb, ev, n);
      if (z.hp > 0 && !ZT[z.k].boss)
        for (let k = 0; k < 2; k++) {
          const b = back(z.pos),
            bu = st.grid[b];
          if (!(bu && U[bu.t].block)) z.pos = b;
        }
    }
    if (D.pit) {
      if (!u.off && !ZT[z.k].boss) {
        if (isDurableTrap(u)) spendTrap(st, n, u);
        else u.off = 1;
        hit(st, z, z.hp, ev, n, 1);
        ev.push({ i: n, k: 'boom' });
      } else z.cd += 1;
    }
    if (D.bleed) z.bleedT = Math.max(z.bleedT || 0, D.bleed);
    if (D.alarm) {
      st.alarmT = st.tick + D.alarm;
      st.grid[n] = null;
      ev.push({ i: n, k: 'howl' });
    }
    if (D.rocks) {
      dullTrap(st, n, u, z.id);
      explode(st, n, pw + tb, ev);
    }
  }
  function step(st) {
    const ev = [];
    st.tick++;
    st.mtT = (st.mtT || 0) + 1;
    st.mtRT = (st.mtRT || 0) + 1;
    st._df = {};
    st._src = -1;
    st.wtick = (st.wtick || 0) + 1;
    const e = st.event.id,
      pow = power(st);
    if (st.rushT > 0) st.rushT--;
    st.pending = st.pending.filter(p => {
      if ((p.wave || 1) === (st.wave || 1) && p.at <= st.wtick) {
        spawn(st, p.k, p.pos);
        return false;
      }
      return true;
    });
    const alive = () => st.z.filter(z => z.hp > 0);
    for (const z of alive()) {
      z.inFire = 0;
    }
    // v388 : le Projo de chantier éclaire la case visée par son coup, pendant quelques tours
    st._flood = pow && st.spot && st.spot.until >= st.tick ? [st.spot.i] : [];
    st._encl = new Set(enclosed(st));
    st._plans = planSets(st);
    st._plansT = st.tick;
    st._elec = pow ? electrified(st) : null;
    st._wet = wetCells(st);
    if (pow && st.tick % VOLTS_EVERY === 0 && has(st, 'genmech')) voltsEau(st, ev);
    burnWalls(st, ev);
    st._su = { t: 'x_burn' };
    for (const z of alive())
      if (z.burnT > 0) {
        // dernier souffle du Cracheur de feu : chaque brûlure dure 2 tours de plus (une fois par brûlure)
        if (st.braisesN === st.night && !z.braises) {
          z.braises = 1;
          z.burnT += BRAISES_TOURS;
        }
        z.burnT--;
        z.bruleT = st.tick; // brûlé ce tour-ci, même si la flamme vient de s'éteindre
        hit(st, z, 1, ev, -1, 1);
      } else z.braises = 0;
    spreadFire(st, ev);
    abriTick(st, ev);
    st._su = { t: 'x_bleed' };
    for (const z of alive())
      if (z.bleedT > 0) {
        z.bleedT--;
        saigne(st, z.pos);
        hit(st, z, 2, ev, -1, 1); // v283 : Tessons renforcés
      }
    st._su = null;
    for (const z of alive()) if (z.markT > 0) z.markT--;
    if (mc(st, 'regen') && st.tick % 3 === 0)
      for (const z of alive()) if (z.hp < z.max) z.hp = Math.min(z.max, z.hp + mc(st, 'regen'));
    for (let i = 0; i < st.grid.length; i++) {
      const u = st.grid[i];
      if (!u) continue;
      // v452 : la carte qui agit, notée comme cause d'un combo (l'interface montre le geste de la cause à la zone)
      st._src = i;
      const D = stat(st, u.t);
      // v352 : Méditation, +1 dégât par tour de combat (un zombie au contact) sans avoir été touché
      if (D.zen) {
        if (u.hitT === st.tick - 1) u.zen = 0;
        else if (alive().some(z => !isEdge(z.pos) && cheb(z.pos, i) <= 1))
          u.zen = sansPlafond(st) ? (u.zen || 0) + 1 : Math.min(MEDITATION_MAX, (u.zen || 0) + 1);
      }
      // v352 : le Bal des épouvantails enflamme les zombies qui dansent vers lui depuis 2 tours
      if (D.dance && e !== 'pluie')
        alive()
          .filter(z => !isEdge(z.pos) && cheb(z.pos, i) <= (D.lure || 3))
          .forEach(z => {
            z.dnc = (z.dnc || 0) + 1;
            if (z.dnc % D.dance === 0) {
              z.burnT = Math.max(z.burnT || 0, 3);
              ev.push({ i: z.pos, k: 'catch', zid: z.id, from: i });
            }
          });
      if (D.rng && st.tick % D.every === 0 && !(D.jam && st.tick % D.jam === 0) && !(D.needPow && !pow)) {
        const reps =
          1 +
          (around(i).some(j => {
            const L = st.grid[j] && U[st.grid[j].t];
            return L && L.lead && st.tick % 2 === 0; // v437 : la Présidente a le rythme du Coach
          })
            ? 1
            : 0) +
          (st.rushT > 0 ? 1 : 0) +
          (D.cat === 'shoot' && cheb(i, C) <= 1 && radioSalvo(st) ? 1 : 0) +
          (talR(u, 'rafale') && st.tick % (talR(u, 'furie') ? 2 : 3) === 0 ? 1 : 0);
        const rng = Math.max(
            1,
            D.rng -
              (e === 'brume' && D.cat === 'shoot' ? 1 : 0) +
              ((TRAITS[u.trait] || {}).rngB || 0) +
              porteeLiee(st, i, u) +
              (D.rng > 1 && hasEq(u, 'binoc') ? 1 : 0) +
              (D.cat === 'shoot' && D.rng > 1 && abriOn(st, 'tower') ? 1 : 0) +
              (D.railRng && onRoad(i) ? 1 : 0) +
              (u.perch && D.rng > 1 ? 1 : 0) +
              (D.cat === 'shoot' && st._plans && st._plans.fortin.has(i) ? 1 : 0) +
              (D.rng > 1 ? talR(u, 'lynx') : 0) +
              (e === 'brume' && D.cat === 'shoot' && hasEq(u, 'torch') ? 1 : 0),
          ),
          dmg = D.dmg + dmgParts(st, i, pow).reduce((a, p) => a + (p.s ? 0 : p.v), 0);
        // v136 : les tirs lents (Sniper…) reçoivent leurs bonus fixes multipliés par leur intervalle, pour ne pas perdre la moitié des bonus
        const bon = dmg - D.dmg,
          dmgF = D.every > 1 && bon > 0 ? D.dmg + bon * D.every : dmg;
        for (let r = 0; r < reps; r++) attack(st, i, u, D, rng, dmgF, ev);
      }
      if (D.rearmNear) rearmNearTraps(st, i, D.rearmNear, ev);
      // v373 : Inébranlable (tank), 1 PV tous les 2 tours
      if (talR(u, 'inebr') && st.tick % 2 === 0 && u.hp > 0 && u.hp < maxHp(st, u)) cure(st, u, 1, u);
      if (D.heal) healTurn(st, i, u, D, ev);
      if (D.mech && !D.mechAll) {
        // v411 : Mécano (blindage) : une défense pleine reste une cible tant que son bonus de PV max n'est pas atteint
        const wants = w => w.hp < maxHp(st, w) || (D.armorRep && (w.mhB || 0) < D.armorRep);
        const ns = around(i).filter(j => {
          const w = repTarget(st, j);
          return w && wants(w) && repOK(st, j);
        });
        // v411 : talent Double poste, deux défenses par tour
        ns.slice(0, talR(u, 'double') ? 2 : 1).forEach(j => {
          repDone(st, j);
          const w = repTarget(st, j),
            amt =
              (D.mech > 1 ? D.mech : 1) +
              (u.gold || 0) +
              (sol(st, i, u) ? 1 : 0) +
              (talR(u, 'cle') ? 1 : 0) +
              (D.mechRail && RAILW.includes(w.t) ? 1 : 0) +
              woodRep(w);
          const got = cure(st, w, amt, u);
          // v352 : le Skateur à clé pose des piquants, et sa réparation en trop donne des PV max (Mécano : blindage)
          if (D.spikeRep) w.spk = 1;
          const cap = D.spikeRep || D.armorRep;
          if (cap && amt > got) {
            const add = Math.min(cap - (w.mhB || 0), amt - got);
            if (add > 0) {
              w.mhB = (w.mhB || 0) + add;
              w.hp += add;
              u.care = (u.care || 0) + add;
            }
          }
          ev.push({ i: j, k: 'heal', src: i, rep: 1 });
        });
      }
      if (D.selfHeal && st.tick % 2 === 0 && u.hp < maxHp(st, u)) {
        cure(st, u, 1, u);
        ev.push({ i, k: 'heal' });
      }
      if (hasEq(u, 'medkit') && st.tick % 2 === 0) {
        const ns = around(i).filter(j => {
          const v = st.grid[j];
          return v && isUnit(v.t) && v.hp < maxHp(st, v);
        });
        if (ns.length) {
          const v = st.grid[ns[0]];
          cure(st, v, 1, u);
          ev.push({ i: ns[0], k: 'heal', src: i });
        }
      }
      if (D.regen && st.tick % D.regen === 0 && u.hp < maxHp(st, u)) {
        cure(st, u, 1, u);
        ev.push({ i, k: 'heal' });
      }
      if (D.healAll && st.tick % 2 === 0)
        around(i).forEach(j => {
          const v = st.grid[j];
          if (v && isUnit(v.t) && wantsHeal(st, v)) {
            cure(st, v, 1 + (hasR(st, 'chirurgien') ? 1 : 0), u);
            ev.push({ i: j, k: 'heal', src: i });
          }
        });
      if (D.mechAll)
        around(i).forEach(j => {
          const v = repTarget(st, j);
          if (v && v.hp < maxHp(st, v) && repOK(st, j)) {
            repDone(st, j);
            cure(st, v, 1 + woodRep(v), u);
            ev.push({ i: j, k: 'heal', src: i, rep: 1 });
          }
        });
      // v276 : le Brasero forain met le feu aux murs en bois collés à lui
      if (D.aura && st.tick % 2 === 0) around(i).forEach(k => igniteWall(st, k, wallAt(st, k), ev));
      if (D.pulse && st.tick % D.pulse === 0) {
        alive()
          .filter(z => cheb(z.pos, i) <= 2 && !ZT[z.k].boss)
          .forEach(z => etourdir(st, z, 1));
        ev.push({ i, k: 'smoke' });
      }
      if (D.aura && (D.auraFast || st.tick % 2 === 0))
        alive()
          .filter(z => cheb(z.pos, i) <= 1)
          .forEach(z => {
            hit(st, z, D.auraDmg || 1, ev, i, 1);
            z.burnT = Math.max(z.burnT || 0, 2);
          });
      // v276 : une flaque en feu enflamme les murs en bois voisins
      const burning = (isFuel(u) ? fuelLit(u) : D.burn) && e !== 'pluie' && !u.off;
      if (burning) around(i).forEach(k => igniteWall(st, k, wallAt(st, k), ev));
      if (burning)
        alive()
          .filter(z => z.pos === i)
          .forEach(z => {
            z.inFire = 1;
            hit(st, z, D.burn + (isFuel(u) ? pyromane(st) : 0), ev, i, 1);
          });
      if (D.whistle && st.tick % D.whistle === 0) {
        const zs = alive().filter(z => onRoad(z.pos) && !ZT[z.k].boss);
        zs.forEach(z => etourdir(st, z, 1));
        if (zs.length) ev.push({ i, k: 'horn' });
      }
      if (D.repel && st.tick % D.repel === 0) {
        const zs = alive().filter(z => !ZT[z.k].boss && !isEdge(z.pos) && cheb(z.pos, i) <= 2);
        zs.forEach(z => {
          const b = back(z.pos),
            bu = st.grid[b];
          if (!(bu && U[bu.t].block)) z.pos = b;
        });
        if (zs.length) ev.push({ i, k: 'horn' });
      }
      if (D.charge && u.chgN !== st.night) {
        const [r0, c0] = rc(i),
          zs = alive().filter(z => !isEdge(z.pos) && (rc(z.pos)[0] === r0 || rc(z.pos)[1] === c0));
        if (zs.length >= 3) {
          u.chgN = st.night;
          zs.forEach(z => hit(st, z, D.charge, ev, i, 1));
          ev.push({ i, k: 'boom' });
        }
      }
      if (D.dyn && st.tick === 8 && !u.off) {
        spendTrap(st, i, u);
        st._su = u;
        explode(st, i, D.dyn, ev);
        st._su = null;
      }
    }
    st._src = -1;
    // Monsieur Terminus : un train passe régulièrement sur la route la plus chargée
    const terminus = st.grid.find(u => u && u.hp > 0 && U[u.t].train);
    if (terminus && st.tick % U[terminus.t].train === 0) {
      const ligne = k => alive().filter(z => !isEdge(z.pos) && rc(z.pos)[k] === MID && z.pos !== C),
        rw = ligne(0),
        cl = ligne(1),
        zs = rw.length >= cl.length ? rw : cl;
      if (zs.length) {
        st._su = terminus;
        zs.forEach(z => hit(st, z, TRAIN_DEGATS, ev, -1, 1));
        st._su = null;
        ev.push({ i: C, k: 'horn' });
      }
    }
    // Patient Zéro : les zombies proches avancent 50 % plus vite ; la Mère pond des rampants
    const hasters = alive().filter(z => ZT[z.k].haste && !isEdge(z.pos));
    for (const z of alive())
      if (ZT[z.k].brood && !isEdge(z.pos) && (z.kids || 0) < 6 && st.tick % ZT[z.k].brood === 0) {
        z.kids = (z.kids || 0) + 1;
        const c = spawn(st, 'crawl', z.pos);
        c.cd = 2;
        ev.push({ i: z.pos, k: 'howl' });
      }
    for (const z of st.z) {
      if (z.hp <= 0) continue;
      z.cd--;
      if (z.cd > 0) continue;
      const T = ZT[z.k];
      z.cd = zspd(st, z.k);
      if (st.rush) z.cd = Math.max(1, Math.ceil(z.cd / 2));
      if (hasters.length && !T.boss && hasters.some(h => cheb(h.pos, z.pos) <= ZT[h.k].haste))
        z.cd = Math.max(1, Math.floor((z.cd * 2) / 3));
      // v284 : Fumée rouge, le zombie frappe un autre zombie voisin au lieu d’avancer
      if (z.feudT > 0) {
        z.feudT--;
        const o = st.z.find(v => v !== z && v.hp > 0 && !isEdge(v.pos) && cheb(v.pos, z.pos) <= 1);
        if (o) {
          hit(st, o, zhit(st, z), ev, -1, 1);
          continue;
        }
      }
      const tgt = lureTarget(st, z.pos, z);
      // un boss attiré par un leurre près de l'entrée ne coupe pas par la forêt
      let n = T.boss ? bossStep(z.pos, tgt, z.style) : pathStep(st, z.pos, tgt, zmode(T), z.style);
      if (n === C) {
        if (!z.reach) {
          z.reach = 1;
          st.reached = (st.reached || 0) + 1;
        }
        const dm = T.sap ? 3 : zhit(st, z);
        if (dm > 0 && st._breach !== st.tick) {
          st._breach = st.tick;
          st.z.forEach(o => {
            if (o !== z && o.hp > 0) o.cd = Math.min(o.cd, 1);
          });
          ev.push({ i: C, k: 'breach' });
        }
        if (T.sap) ev.push({ i: C, k: 'boom' });
        mtr(st, { t: 'x_shelter' }, 'tak', dm);
        st.shelter -= dm;
        ev.push({ i: C, txt: '−' + dm, k: 'bite', zid: z.id });
        cutAbri(st, z.pos, ev);
        if (!T.boss) {
          z.hp = 0;
          z.bit = 1;
        }
        continue;
      }
      const u = st.grid[n];
      if (u && U[u.t].block && !(T.crawl && U[u.t].cat === 'wall')) {
        strike(st, z, n, u, ev, false, pow);
        continue;
      }
      if (T.spit && !isEdge(z.pos)) {
        const n2 = pathStep(st, n, tgt, zmode(T), z.style);
        if (n2 === C) {
          if (!z.reach) {
            z.reach = 1;
            st.reached = (st.reached || 0) + 1;
          }
          const dm = zhit(st, z);
          mtr(st, { t: 'x_shelter' }, 'tak', dm);
          st.shelter -= dm;
          ev.push({ i: C, txt: '−' + dm, k: 'spit', zid: z.id, from: z.pos });
          cutAbri(st, z.pos, ev);
          continue;
        }
        // après 3 crachats sur la même défense, il avance au contact (sinon il reste hors de portée et bloque la vague)
        const u2 = st.grid[n2];
        if (u2 && U[u2.t].block && (z.spits || 0) < SPITS) {
          z.spits = (z.spits || 0) + 1;
          strike(st, z, n2, u2, ev, true, pow);
          continue;
        }
        z.spits = 0;
      }
      z.pos = n;
      st._su = u || null;
      enter(st, z, n, u, ev);
      st._su = null;
      // v424 : l'eau d'une Bouche d'incendie ralentit (perd 1 tour) ; pas sous la Pluie, où tout est mouillé
      if (st._wet && st._wet.has(n) && !T.boss) z.cd += 1;
    }
    surfaceTick(st, ev);
    for (const z of st.z)
      if (z.hp <= 0 && !z.dead) {
        z.dead = 1;
        if (!z.bit) {
          const T = ZT[z.k];
          st.kills++;
          st.scrap += killScrap(st, T.boss);
          ev.push({ i: z.pos, k: 'die', zid: z.id, boss: !!T.boss });
          // v352 : L'arène du Gladiateur punk, chaque zombie tué près de lui renforce ses voisins jusqu'à l'aube
          st.grid.forEach((v, j) => {
            if (v && U[v.t].arena && v.hp > 0 && cheb(j, z.pos) <= 1)
              v.arena = Math.min(U[v.t].arena, (v.arena || 0) + 1); // v353 : +5 au plus
          });
          // la Barmaid : un zombie qui meurt en brûlant explose
          const alcool = Math.max(0, ...st.grid.map(v => (v && v.hp > 0 && U[v.t].alcool) || 0));
          if (alcool && (z.burnT > 0 || z.inFire || z.bruleT === st.tick)) {
            st._su = { t: 'x_burn' };
            st.z
              .filter(o => o.hp > 0 && o !== z && cheb(o.pos, z.pos) <= 1)
              .forEach(o => hit(st, o, alcool, ev, -1, 1));
            st._su = null;
            ev.push({ i: z.pos, k: 'boom' });
          }
          st._zk = z.k;
          if (mc(st, 'putride'))
            around(z.pos).forEach(j => {
              const u = st.grid[j],
                pd = mc(st, 'putride');
              if (u && U[u.t].block && !murTient(st, u)) {
                ouch(st, u, pd, u.hp);
                u.hp -= pd;
                ev.push({ i: j, txt: '−' + pd, k: 'bite', zid: z.id });
                if (u.hp <= 0) lose(st, j, u, ev);
              }
            });
          if (T.howl) {
            ev.push({ i: z.pos, k: 'howl' });
            for (let k = 0; k < T.howl; k++) spawn(st, 'walk', z.pos);
          }
          if (T.brood) broodDeath(st, z, ev);
          if (T.sap) sapBlast(st, z.pos, ev);
        }
      }
    st._zk = null;
    st.z = st.z.filter(z => z.hp > 0);
    const boss = st.z.some(z => ZT[z.k].boss) || st.pending.some(p => ZT[p.k].boss);
    // v182 : ruée de l'aube. Le temps est écoulé et des zombies restent : ils ignorent les tanks et les leurres, vont 2× plus vite et foncent sur l'abri.
    // Après RUSH_MAX tours, ceux qui restent mordent l'abri et la nuit se termine (évite de gagner en bloquant la horde sans la tuer).
    const late = st.wtick > (st.cap || 90) + (boss ? 110 : 0);
    if (late && !st.rush && st.shelter > 0 && st.z.length) {
      st.rush = st.tick;
      st.pending = [];
      ev.push({ i: C, k: 'rush' });
    }
    if (st.rush && st.tick - st.rush >= RUSH_MAX && st.z.length && st.shelter > 0) {
      for (const z of st.z) {
        const dm = zhit(st, z);
        if (dm > 0) {
          mtr(st, { t: 'x_shelter' }, 'tak', dm);
          st.shelter -= dm;
          ev.push({ i: C, txt: '−' + dm, k: 'bite', zid: z.id });
        }
      }
      st.z = [];
    }
    const done = (!st.pending.length && !st.z.length) || st.shelter <= 0 || (late && !st.z.length);
    // fin d'une vague : pause (le joueur déplace librement ses unités et peut jouer ses réactions avant la suivante)
    if (!done && st.waves && !st.z.length && !st.pending.some(p => (p.wave || 1) === st.wave)) {
      st.freeMove = 1;
      return { ev, done: false, pause: st.wave };
    }
    // vague bloquée (ex. un cracheur qui crache sur un mur réparé sans que personne ne puisse l'atteindre) : la vague suivante arrive quand même, sans pause
    if (
      !done &&
      st.waves &&
      st.wave < st.waves &&
      st.wtick > (st.wend || 150) &&
      !st.pending.some(p => (p.wave || 1) === st.wave)
    )
      nextWave(st);
    return { ev, done };
  }
  // v432 (Amine) : une flaque d'essence ou d'huile qui a brûlé s'éteint à l'aube et perd une case (4, 3, 2, 1, puis
  // plus rien) ; on retire une case du bout pour que le reste de la flaque reste d'un seul tenant
  function reduireFlaques(st) {
    const brulee = j => isFuel(st.grid[j]) && st.grid[j].burntN === st.night,
      vues = new Set();
    st.grid.forEach((u, i) => {
      if (!brulee(i) || vues.has(i)) return;
      const zone = zoneFrom(i, k => brulee(k) && isOil(st.grid[k]) === isOil(u), 99);
      zone.forEach(k => vues.add(k));
      const voisins = k => around(k).filter(j => zone.includes(j)).length,
        bout = zone.reduce((a, k) => (voisins(k) < voisins(a) || (voisins(k) === voisins(a) && k > a) ? k : a));
      zone.forEach(k => (st.grid[k].litT = 0));
      st.grid[bout] = null;
    });
  }
  // l'aube : l'essence s'éteint, les soins et la ferraille de l'aube s'appliquent
  function endNight(st) {
    // historique pour le Journal : zombies tués et dégâts infligés de chaque nuit
    try {
      const d = Object.values(st.mtN || {}).reduce((a, r) => a + (r.dmg || 0), 0);
      (st.hist = st.hist || [])[st.night - 1] = { k: Math.max(0, (st.kills || 0) - (st.k0 || 0)), d: Math.round(d) };
    } catch (e) {}
    delete st._plans; // v459 : le jour, les plans se relisent à chaque pose
    delete st._plansT;
    reduireFlaques(st);
    st.grid.forEach((u, i) => {
      if (u) resetTankNight(u);
      if (u && u.t === 'fire' && u.blaze) st.grid[i] = null;
      else if (u && u.trait === 'coriace' && u.hp > 0) u.hp = Math.min(maxHp(st, u), u.hp + 1);
      const w = wallAt(st, i);
      if (w) w.fireT = 0; // v276 : le feu des murs s'éteint à l'aube
    });
    st.z = [];
    st.gasC = {};
    st.smokeC = {};
    st.bloodC = {};
    st.wetLeft = [];
    abriDawn(st);
    serviceTraps(st);
    st.side = -1;
    st.rush = 0;
    st.bossX2 = 0;
    // v284 : une unité mutée est détruite à la fin de la nuit (le mur sous un tireur perché reste)
    st.grid.forEach((u, i) => {
      if (u && hasEq(u, 'mutagen')) vacate(st, i);
    });
    if (st.shelter <= 0) return { heal: 0, scrap: 0 };
    // v181 : nuits d'affilée survécues sur le terrain (Blindée à 20)
    st.grid.forEach(u => {
      if (u && isUnit(u.t) && !U[u.t].evo) {
        u.nts = (u.nts || 0) + 1;
        if (u.nts >= ED_GOAL.arm && edOk(u.t, 'arm')) {
          const a = (st.edArm = st.edArm || []);
          if (!a.includes(u.t)) a.push(u.t);
        }
      }
    });
    const T = TIERS[st.tier] || TIERS.base;
    const h = st.grid.reduce((a, u) => a + ((u && U[u.t].cook) || 0), 0) + (st.relics.includes('soupe') ? 1 : 0),
      before = st.shelter;
    st.shelter = Math.min(maxS(st), st.shelter + h);
    if (hasR(st, 'pacte')) st.shelter = Math.max(1, st.shelter - 1);
    if (hasR(st, 'cloche'))
      st.grid.forEach(u => {
        if (u && isUnit(u.t)) u.hp = Math.min(maxHp(st, u), u.hp + 2);
      });
    // v411 : Bricoleur du dimanche, la maison récupère des PV à l'aube (compte pour son expérience)
    st.grid.forEach(u => {
      if (!u || !U[u.t].shelterDawn) return;
      const b = st.shelter;
      st.shelter = Math.min(maxS(st), st.shelter + U[u.t].shelterDawn + (talR(u, 'cle') ? 1 : 0));
      u.care = (u.care || 0) + Math.max(0, st.shelter - b);
    });
    // v388 : la Pompe du puits (amélioration de l'abri) rend la moitié de leurs PV à toutes les unités
    if (abriOn(st, 'pump'))
      st.grid.forEach(u => {
        if (u && isUnit(u.t)) u.hp = Math.min(maxHp(st, u), u.hp + Math.ceil(maxHp(st, u) / 2));
      });
    const bh = st.grid.reduce((a, u) => a + ((u && U[u.t].benchHeal) || 0), 0);
    if (bh)
      (st.bench || []).forEach(u => {
        if (!u.koUntil) u.hp = Math.min(maxHp(st, u), u.hp + bh);
      });
    const s =
      (st.relics.includes('aimant') ? 3 : 0) +
      (T.scrap || 0) +
      (abriOn(st, 'market') ? U.market.market : 0) +
      st.grid.reduce((a, u) => a + ((u && U[u.t].market) || 0) + (u && hasEq(u, 'pack') ? u.nk || 0 : 0), 0);
    st.scrap += s;
    return { heal: st.shelter - before, scrap: s, card: T.card || null, relic: !!T.relic, tier: st.tier || 'base' };
  }
  // réactions pendant la nuit
  function canReact(st, t, i) {
    const D = U[t];
    if (!D || !D.react || !canPay(st, t)) return false;
    if (D.antiboss || D.needBoss) return bossAlive(st);
    if (t === 'talkie')
      return !!(
        st.grid[i] &&
        isUnit(st.grid[i].t) &&
        st.grid[i].hp < maxHp(st, st.grid[i]) &&
        (st.bench || []).some(v => !v.koUntil)
      );
    if (D.react === 'unit') return !!(st.grid[i] && U[st.grid[i].t].block && st.grid[i].hp < maxHp(st, st.grid[i]));
    return D.react === 'any' || (i >= 0 && i < N * N);
  }
  // v347 : leurre au toucher, gratuit, une fois par nuit : la horde marche vers la case touchée pendant 3 tours.
  // Pour regrouper les zombies sur ses pièges et ses zones de feu. Les boss ne se laissent pas attirer (voir lureTarget).
  const LURE_TICKS = 3;
  const canLure = (st, i) => st.lureN !== st.night && i >= 0 && i < N * N && i !== C;
  function lure(st, i) {
    if (!canLure(st, i)) return null;
    st.lureN = st.night;
    st.noise = { i, until: st.tick + LURE_TICKS, lure: 1 };
    return [{ i, k: 'lure' }];
  }
  // v388 : améliorations de l'abri, suite. Un zombie qui frappe l'abri coupe l'amélioration de son côté jusqu'à l'aube.
  function cutAbri(st, from, ev) {
    const k = abriSideOf(from),
      s = (st.abri || [])[k];
    if (!s || s.off) return;
    s.off = 1;
    ev.push({ i: C, k: 'abriCut', side: k, t: s.t });
  }
  // à l'aube : améliorations rétablies, leurres de paille retirés, projecteur éteint
  function abriDawn(st) {
    (st.abri || []).forEach(s => s && delete s.off);
    st.grid.forEach((u, i) => {
      if (u && u.leurre) st.grid[i] = null;
    });
    st.spot = null;
  }
  // soins et réparations de l'abri, à chaque tour : l'unité la plus blessée, la défense la plus abîmée
  function abriTick(st, ev) {
    if (abriOn(st, 'hospital')) {
      const j = mostHurt(
        st,
        j => isUnit(st.grid[j].t) && wantsHeal(st, st.grid[j]),
        j => st.grid[j],
      );
      if (j >= 0) {
        cure(st, st.grid[j], 1 + (hasR(st, 'chirurgien') ? 1 : 0), { t: 'hospital' });
        ev.push({ i: j, k: 'heal', src: C });
      }
    }
    if (abriOn(st, 'workshop')) {
      const j = mostHurt(
        st,
        j => !!repTarget(st, j) && repOK(st, j),
        j => repTarget(st, j),
      );
      if (j >= 0) {
        repDone(st, j);
        const w = repTarget(st, j);
        cure(st, w, 1 + woodRep(w), { t: 'workshop' });
        ev.push({ i: j, k: 'heal', src: C, rep: 1 });
      }
    }
  }
  // la case dont la pièce a perdu la plus grande part de ses PV (-1 si aucune)
  function mostHurt(st, ok, pieceAt) {
    let best = -1,
      bestLack = 0;
    st.grid.forEach((u, j) => {
      if (!u || !ok(j)) return;
      const w = pieceAt(j),
        m = maxHp(st, w),
        lack = (m - w.hp) / m;
      if (lack > bestLack) {
        bestLack = lack;
        best = j;
      }
    });
    return best;
  }
  const COUP_TICKS = { siren: 4, flood: 5 };
  const abriSlot = (st, t) => (st.abri || []).find(s => s && s.t === t);
  const coupReady = (st, t) => {
    const s = abriSlot(st, t);
    return !!s && isCoup(t) && !s.off && s.usedN !== st.night && (t !== 'flood' || power(st));
  };
  function canCoup(st, t, i) {
    if (!coupReady(st, t) || !(i >= 0 && i < N * N) || i === C) return false;
    // l'épouvantail se pose sur une case vide : ni pièce, ni zombie (un zombie pris dessous perdait sa position)
    if (t === 'scare') return !isEdge(i) && !st.grid[i] && !st.z.some(z => z.hp > 0 && z.pos === i);
    return true;
  }
  // Porte-voix : la horde, boss compris, marche vers la case 4 tours. Monsieur Paille : un épouvantail jusqu'à l'aube
  // (à côté d'un Fermier à la fourche, ils deviennent Bal de paille). Projo : la zone est éclairée 5 tours, +1 dégât.
  function coup(st, t, i) {
    if (!canCoup(st, t, i)) return null;
    abriSlot(st, t).usedN = st.night;
    if (t === 'siren') {
      st.noise = { i, until: st.tick + COUP_TICKS.siren };
      return [{ i, k: 'lure', coup: t }];
    }
    if (t === 'flood') {
      st.spot = { i, until: st.tick + COUP_TICKS.flood };
      return [{ i, k: 'spot', coup: t }];
    }
    st.grid[i] = { t: 'scare', hp: U.scare.hp, gen: 1, leurre: 1 };
    const ev = [{ i, k: 'leurre', coup: t }];
    const mg = merge(st, i);
    if (mg) {
      delete st.grid[i].leurre;
      ev.push(mg);
    }
    return ev;
  }
  // démonter une amélioration (le jour) : renvoie sa carte, qui part à la défausse
  function abriRemove(st, k) {
    const s = (st.abri || [])[k];
    if (!s) return null;
    st.abri[k] = null;
    return s.c || s.t;
  }
  // anciennes sauvegardes : les postes posés sur le plateau passent sur l'abri ; ceux qui ne trouvent pas de place
  // rendent leur carte (renvoyée pour la défausse)
  function abriMigrate(st) {
    const back = [];
    st.grid.forEach((u, i) => {
      if (!u || u.leurre || !U[u.t] || U[u.t].cat !== 'post') return;
      st.grid[i] = null;
      const k = abriOf(st).findIndex(s => !s);
      if (k >= 0 && !abriOf(st).some(s => s && s.t === u.t)) st.abri[k] = { t: u.t, c: (u.src || [])[0] || ck(u) };
      else if (!u.gen) back.push(...(u.src || [ck(u)]));
    });
    return back;
  }
  function react(st, t, i) {
    if (!canReact(st, t, i)) return null;
    const ev = [];
    st._su = { t };
    st.energy -= costOf(st, t);
    st.freeCard = 0;
    const al = () => st.z.filter(z => z.hp > 0 && !isEdge(z.pos));
    if (t === 'grenade') explode(st, i, 10, ev);
    if (t === 'v_napalm') {
      // v283 : tous les zombies meurent, les boss tombent à 20 % de leurs PV
      al().forEach(z => {
        if (ZT[z.k].boss) z.hp = Math.min(z.hp, Math.max(1, Math.ceil(z.max * 0.2)));
        else hit(st, z, z.hp * 10 + 100, ev, -1, 1);
      });
      ev.push({ i: C, k: 'air' });
    }
    if (t === 'shot') {
      const z = al().sort((a, b) => cheb(a.pos, C) - cheb(b.pos, C) || a.hp - b.hp)[0];
      if (z) {
        hit(st, z, 20, ev, -1, 1);
        ev.push({ i: C, k: 'shot', zid: z.id });
      }
    }
    if (t === 'patch') {
      const u = st.grid[i];
      cure(st, u, maxHp(st, u), { t }); // v283 : tous ses PV
      ev.push({ i, k: 'heal' });
    }
    if (t === 'molotov') {
      al()
        .filter(z => cheb(z.pos, i) <= 1)
        .forEach(z => {
          hit(st, z, 10, ev, -1, 1);
          z.burnT = Math.max(z.burnT || 0, 4);
        });
      ev.push({ i, k: 'molo', src: C });
      [i, ...around(i)].forEach(j => igniteCell(st, j, ev));
    }
    if (t === 'horn') {
      // v283 : recul de 3 cases, arrêté par une défense
      al().forEach(z => {
        if (ZT[z.k].boss) return;
        for (let n = 0; n < 3; n++) {
          const b = back(z.pos),
            bu = st.grid[b];
          if (bu && U[bu.t].block) break;
          z.pos = b;
        }
      });
      ev.push({ i: C, k: 'horn' });
    }
    if (t === 'rush') {
      st.rushT = 3;
      ev.push({ i: C, k: 'rush' });
    }
    if (t === 'tear') {
      al()
        .filter(z => cheb(z.pos, i) <= 1)
        .forEach(z => etourdir(st, z, 3));
      ev.push({ i, k: 'smoke' });
    }
    if (t === 'talkie') {
      const b = st.bench;
      let k = -1;
      b.forEach((v, j) => {
        if (!v.koUntil && (k < 0 || v.hp > b[k].hp)) k = j;
      });
      const v = b.splice(k, 1)[0],
        out = st.grid[i];
      // le mur sous un tireur perché reste sous celui qui le remplace
      if (out.perch) v.perch = out.perch;
      delete out.perch;
      b.push(out);
      st.grid[i] = v;
      ev.push({ i, k: 'heal' });
    }
    if (U[t].antiboss) {
      const z = al()
        .filter(z => ZT[z.k].boss)
        .sort((a, b) => a.hp - b.hp)[0];
      if (z) {
        hit(st, z, ammoDmg(z), ev, -1, 1);
        ev.push({ i: C, k: 'shot', zid: z.id });
      }
    }
    if (t === 'shell2') {
      st.bossX2 = 1;
      ev.push({ i: C, k: 'horn' });
    }
    if (t === 'storm') {
      al().forEach(z => {
        etourdir(st, z, 3);
        z.burnT = 0;
      });
      // v418 : l'orage éteint les flammes (les flaques d'essence restent) et la foudre tombe dans l'eau
      st.grid.forEach((u, j) => {
        if (u && u.t === 'fire') {
          if (u.blaze) st.grid[j] = null;
          else u.litT = 0;
        }
        const w = wallAt(st, j);
        if (w) w.fireT = 0; // v276 : l'orage éteint aussi les murs en feu
      });
      st._wet = wetCells(st);
      const wet = al().filter(z => isWet(st, z.pos));
      if (wet.length) {
        st._su = { t: 'x_zap' };
        // v427 : l'éclair tombe du ciel au milieu de l'eau, puis l'onde la traverse
        const cible = wet[0].pos,
          eau = st.event.id === 'pluie' ? wet.map(z => z.pos) : [...st._wet];
        ev.push({ i: cible, k: 'foudre' });
        ev.push({ i: cible, k: 'zapwave', cells: eau, big: 1 });
        wet.forEach(z => {
          hit(st, z, STORM_ZAP, ev, -1, 1);
          ev.push({ i: z.pos, k: 'zap', zid: z.id, dp: cheb(z.pos, cible), big: 1 });
        });
        comboTxt(st, ev, wet[0].pos, _t`Foudre ×${wet.length} !`, '#7fd8ff', 'courant', 'foudre', wet.length);
      }
      ev.push({ i: C, k: 'horn' });
    }
    if (t === 'bomber') {
      const r = rc(i)[0];
      al()
        .filter(z => rc(z.pos)[0] === r)
        .forEach(z => hit(st, z, 16, ev, -1, 1));
      for (let c = 1; c < N - 1; c++) ev.push({ i: idx(r, c), k: 'boom' });
    }
    if (t === 'noise') {
      st.noise = { i, until: st.tick + 4 };
      ev.push({ i, k: 'howl' });
    }
    if (t === 'retard') {
      al().forEach(z => {
        if (!ZT[z.k].boss) etourdir(st, z, 2);
      });
      st.pending.forEach(p => {
        if (!ZT[p.k].boss) p.at += 2;
      });
      ev.push({ i: C, k: 'horn' });
    }
    if (t === 'coupsif') {
      al()
        .filter(z => cheb(z.pos, i) <= 2 && !ZT[z.k].boss)
        .forEach(z => etourdir(st, z, 2));
      ev.push({ i, k: 'smoke' });
    }
    // v428 : Extincteur, gèle et éteint la zone visée
    if (t === 'extinct') {
      al()
        .filter(z => cheb(z.pos, i) <= 1)
        .forEach(z => {
          z.gelT = ZT[z.k].boss ? 1 : 2;
          etourdir(st, z, z.gelT);
          z.burnT = 0;
        });
      [i, ...around(i)].forEach(j => {
        const u = st.grid[j];
        if (u && u.t === 'fire' && u.blaze) st.grid[j] = null;
        else if (fuelLit(u)) u.litT = 0;
        if (st.smokeC && st.smokeC[j]) st.smokeC[j].tox = 0;
      });
      ev.push({ i, k: 'gel' });
    }
    if (t === 'air') {
      al()
        .filter(z => cheb(z.pos, i) <= 2)
        .forEach(z => hit(st, z, 15, ev, -1, 1));
      ev.push({ i, k: 'air' });
      blastSurfaces(st, i, 2, ev);
    }
    // v418 : Allumette, enflamme la zone visée et toute l'essence et tout le gaz du plateau
    if (t === 'napalm') {
      [i, ...around(i)].forEach(j => igniteCell(st, j, ev));
      st.grid.forEach((u, j) => fuelReady(st, u) && igniteCell(st, j, ev));
      Object.keys(st.gasC || {}).forEach(k => igniteCell(st, +k, ev));
      Object.keys(st.smokeC || {}).forEach(k => igniteCell(st, +k, ev));
      al()
        .filter(z => cheb(z.pos, i) <= 1)
        .forEach(z => {
          hit(st, z, 1, ev, -1, 1);
          z.burnT = Math.max(z.burnT || 0, 3);
        });
      ev.push({ i, k: 'molo', src: C });
    }
    for (const z of st.z)
      if (z.hp <= 0 && !z.dead) {
        z.dead = 1;
        st.kills++;
        st.scrap += killScrap(st, ZT[z.k].boss);
        ev.push({ i: z.pos, k: 'die', zid: z.id, boss: !!ZT[z.k].boss });
        if (ZT[z.k].brood) broodDeath(st, z, ev);
      }
    st._su = null;
    st.z = st.z.filter(z => z.hp > 0);
    return ev;
  }
  function runNight(st, rnd) {
    startNight(st, rnd);
    let r;
    do {
      r = step(st);
      if (r.pause) nextWave(st);
    } while (!r.done);
  }
  return {
    dmgParts,
    unitDmg,
    edKill,
    EDS,
    ED_IDS,
    ED_MAX,
    FAN_MAX,
    ED_GOAL,
    baseOf,
    edOf,
    ck,
    edOk,
    edCards,
    fanN,
    zMaxHp,
    newcomers,
    TUTO_N,
    TUTO_W,
    tutoOn,
    DAILY,
    dailyPlan,
    dailyState,
    dailyScore,
    BOSSES,
    leadBoss,
    bossOf,
    inRange,
    manh,
    SAP_WALL,
    ROLES,
    roleOf,
    TAUNT,
    squad,
    nbRoles,
    lureTarget,
    pathStep,
    field,
    killZones,
    N,
    C,
    MID,
    LINE,
    LINE_MAX,
    TRACE,
    CHARGES,
    chargesOf,
    isTrace,
    charges,
    isBuild,
    buildCost,
    lineCost,
    lineCells,
    placeLine,
    MAXS,
    maxS,
    PLACES,
    UNLOCK,
    unlocks,
    costOf,
    xpOf,
    isRepairer,
    DECK_MIN,
    DECK_MAX,
    COPY_MAX,
    CARD_PRICE,
    DEFIS,
    aDefi,
    defiProgres,
    defisReussis,
    giftCount,
    giftOffer,
    STARTER_CARDS,
    STARTER_DECK,
    copyMax,
    runPoints,
    deckError,
    U,
    KEYS,
    ZT,
    ZK,
    EVENTS,
    RELICS,
    relicNight,
    MUTS,
    mutNight,
    mutate,
    zspd,
    mc,
    CHARS,
    SHOP,
    shopCost,
    RARITY,
    RAR,
    waveCount,
    WAVE_MULT,
    SIDES,
    UPGRADABLE,
    get HPS() {
      return HPS;
    },
    set HPS(v) {
      HPS = v;
    },
    hpMult,
    get WAVES() {
      return WAVES;
    },
    set WAVES(v) {
      WAVES = v;
    },
    get GROW() {
      return GROW;
    },
    set GROW(v) {
      GROW = v;
    },
    RUSH_MAX,
    DAWN,
    dawnEvent,
    DAWN_EV_ON,
    resolveDawn,
    CUREE_MAX,
    VICTORY_CARDS,
    VICTORY_RELICS,
    relicOpen,
    ammoMax,
    hasR,
    MENACES,
    MENACE_MAX,
    applyMenace,
    setDemo,
    isDemo,
    demoOk,
    DEMO_N,
    WIN_NIGHT,
    winPoints,
    killScrap,
    EV_CHANCE,
    EV_GAP,
    STORE_N,
    AMMO_COST,
    STORE_PRICE,
    storePrice,
    storeOffer,
    buyStore,
    rc,
    isEdge,
    isForest,
    ROADS,
    INNER,
    EDGES,
    around,
    cheb,
    newState,
    newDay,
    waveList,
    stat,
    upgDesc,
    upgrade,
    addRelic,
    relicChoices,
    draftChoices,
    SURVIE,
    survieKit,
    survieOffer,
    survieEpicCap,
    SV_TIT,
    SV_AUBE_MIN,
    svOwned,
    svAube,
    svAubeMin,
    svTitWhy,
    svError,
    svDefault,
    svPool,
    shuffle,
    pay,
    touch,
    canPlace,
    place,
    WALL_MAT,
    matOf,
    PERCH_SHOOTERS,
    PERCH_WALLS,
    canPerch,
    perchOk,
    wallAt,
    enclosed,
    electrified,
    startNight,
    step,
    endNight,
    runNight,
    drawCount,
    eqKept,
    TOURELLES,
    enter,
    POSES,
    SOUFFLES,
    lienChien: estChien,
    lienAvec,
    liensDe,
    unitesLiees,
    coupsDe,
    porteeLiee,
    murTient,
    TIERS,
    nightOffers,
    nightChoice,
    canReact,
    react,
    pushZombie,
    canLure,
    abriSlots,
    abriOn,
    canInstall,
    isCoup,
    COUPS,
    COUP_TICKS,
    coupReady,
    canCoup,
    coup,
    abriRemove,
    abriMigrate,
    lure,
    LURE_TICKS,
    TRAITS,
    named,
    maxHp,
    sol,
    isFuel,
    lose,
    fuelLit,
    fuelReady,
    wetCells,
    isWet,
    gasAt,
    smokeAt,
    isOil,
    comboTags,
    COMBOS,
    PLANS,
    PLAN_KEYS,
    planMedal,
    planList,
    planSets,
    COMBO_KEYS,
    comboRecord,
    comboMedal,
    wallGroup,
    LEGACY_KILLS,
    legacies,
    bigNight,
    bossRoad,
    bossRoads,
    bossList,
    nextWave,
    WAVES_N,
    AMMO_MAX,
    AMMO_DMG,
    bossAlive,
    fireAmmo,
    ZHP,
    EVO,
    EVO_KEYS,
    merge,
    frenzy,
    frenzyMult,
    zhit,
    testProgress,
    FRENZY,
    FRENZY_FROM,
    dmgBonus,
    pressure,
    PRESSURE,
    lvKills,
    lvOf,
    ammoDmg,
    LVL,
    lvPending,
    lvReady,
    levelUp,
    TAL_TREE,
    talMetier,
    talNorm,
    talR,
    talTabs,
    talList,
    talReq,
    talSpentTab,
    talSpent,
    talLock,
    talAuto,
    strike,
    ENERGY,
    HAND_MAX,
    cost,
    canPay,
    canMove,
    move,
    bossHit,
    frenzyLv,
    fzHit,
    zDmgAvg,
    respite,
    eqOf,
    hasEq,
    isUnit,
    unitCap,
    unitCount,
    capFull,
    canRecall,
    canRearm,
    rearm,
    canDisarm,
    disarm,
    trapKind,
    isDurableTrap,
    trapLife,
    trapPower,
    trapBase,
    techBonus,
    REARM_COST,
    TECH_REARM,
    recall,
    canPlaceBench,
    placeBench,
  };
})();
if (typeof module !== 'undefined') module.exports = Z;
