/* v448 : le carnet des combos et des évolutions (maquette validée par Amine le 20/12/2026).
   - Chaque combo d'éléments (Z.COMBOS) est noté la première fois qu'il se déclenche : +10 points de survie et un indice
     d'évolution. Ses records donnent ensuite des médailles (bronze, argent, or), et chaque médaille un indice de plus.
   - Pas de total affiché pour les combos (Amine : un « 11/11 » donnerait l'impression d'un jeu limité) ; les évolutions
     gardent le leur (une collection à compléter).
   - Une évolution reste cachée tant qu'aucun indice ne l'a révélée : silhouette et une des deux cartes, puis les deux.
   META.combos = { id: { fois, best } } ; META.evoIndice = { évolution: 0 | 1 (une carte connue) | 2 (les deux) }.
   Chargé après game-coll.js ; appelé par comboFx (game-ui.js) et evoScreen (game-screens.js). */
const CARNET_PTS = 10, // points de survie pour un combo découvert
  CARNET_PISTES = 2, // combos pas encore trouvés dont on montre le premier élément
  CARNET_SAUVE_MS = 2000; // délai avant d'enregistrer un record qui ne change rien d'autre
// éléments d'un combo : nom et couleur de la pastille (contraste suffisant avec le texte blanc)
const CARNET_ELEM = {
  feu: [_t('Feu'), '#c2481f'],
  essence: [_t('Essence'), '#8f6f10'],
  explosion: [_t('Explosion'), '#a8650f'],
  gaz: [_t('Gaz'), '#5b8226'],
  courant: [_t('Courant'), '#1d7fa3'],
  eau: [_t('Eau'), '#2a6fb0'],
  orage: [_t('Orage'), '#4b5a8c'],
  fumee: [_t('Fumée verte'), '#5f7a2c'],
  poussee: [_t('Poussée'), '#6e665a'],
  huile: [_t('Huile'), '#6b5636'],
  gel: [_t('Gel'), '#3b7f9e'],
  coup: [_t('Gros coup'), '#7a4a3a'],
  chiens: [_t('Chiens'), '#835a32'],
  sang: [_t('Sang'), '#9a2328'],
  ferraille: [_t('Ferraille'), '#5e5e5e'],
  grillage: [_t('Grillage électrifié'), '#2f6f86'],
};
const CARNET_MEDAILLES = [_t('Trouvé'), _t('Bronze'), _t('Argent'), _t('Or')];

const carnetCombos = () => (META.combos = META.combos || {});
const carnetIndices = () => (META.evoIndice = META.evoIndice || {});
const carnetTrouves = () => Z.COMBO_KEYS.filter(id => (carnetCombos()[id] || {}).fois > 0);

// révèle un indice : d'abord une évolution encore inconnue, sinon la 2ᵉ carte d'une évolution à moitié connue
function carnetNouvelIndice() {
  const vues = META.evo || [],
    ind = carnetIndices(),
    restantes = Z.EVO_KEYS.filter(k => !vues.includes(k));
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const neuves = restantes.filter(k => ind[k] == null);
  if (neuves.length) {
    const k = pick(neuves);
    ind[k] = Math.random() < 0.5 ? 0 : 1;
    return k;
  }
  const moitie = restantes.filter(k => ind[k] === 0 || ind[k] === 1);
  if (!moitie.length) return null;
  const k = pick(moitie);
  ind[k] = 2;
  return k;
}
// recette d'une évolution selon l'indice : « L'Hercule + ? », « ? + Calibre 50 » ou les deux cartes
function carnetRecette(k) {
  const [a, b] = Z.EVO[k],
    i = (META.evo || []).includes(k) ? 2 : carnetIndices()[k];
  return `${i === 0 || i === 2 ? Z.U[a].n : '?'} + ${i === 1 || i === 2 ? Z.U[b].n : '?'}`;
}

let carnetSauveT = 0;
function carnetSauverPlusTard() {
  clearTimeout(carnetSauveT);
  carnetSauveT = setTimeout(() => saveMeta(META), CARNET_SAUVE_MS);
}
// un combo vient de se déclencher pendant la nuit (événement 'combo' du moteur, avec id et n)
function carnetCombo(e) {
  if (!e || !e.id || !Z.COMBOS[e.id]) return;
  const C = carnetCombos(),
    r = C[e.id] || (C[e.id] = { fois: 0, best: 0 }),
    neuf = !r.fois,
    avant = Z.comboMedal(e.id, r);
  r.fois++;
  r.best = Math.max(r.best || 0, e.n || 1);
  const med = Z.comboMedal(e.id, r);
  if (!neuf && med <= avant) return carnetSauverPlusTard();
  if (neuf) META.points = (META.points || 0) + CARNET_PTS;
  const k = carnetNouvelIndice();
  saveMeta(META);
  carnetAnnonce(e.id, neuf, med, k);
}
// bandeau des succès (non bloquant, la nuit continue) : nouveau combo ou nouvelle médaille
function carnetAnnonce(id, neuf, med, k) {
  const D = Z.COMBOS[id],
    indice = k ? _t` Indice d’évolution : ${carnetRecette(k)}.` : '';
  const txt = neuf
    ? _t`${CARNET_ELEM[D.a][0]} + ${CARNET_ELEM[D.b][0]}. +${CARNET_PTS} points de survie.${indice}`
    : _t`Record : ${carnetRecordTxt(id)}.${indice}`;
  ACHQ.push([
    'carnet',
    neuf ? 'fire' : 'medal',
    D.n,
    txt,
    neuf ? _t('Nouveau combo') : _t`Médaille : ${CARNET_MEDAILLES[med]}`,
  ]);
  showAch();
}
// « ×6 » (ampleur d'un seul combo) ou « 12 fois » (déclenchements)
function carnetRecordTxt(id) {
  const n = Z.comboRecord(id, carnetCombos()[id]);
  return Z.COMBOS[id].par === 'n' ? `×${n}` : carnetFois(n);
}
function carnetSuivantTxt(id) {
  const D = Z.COMBOS[id],
    med = Z.comboMedal(id, carnetCombos()[id]);
  if (med >= D.pal.length) return _t('maîtrisé');
  const p = D.pal[med];
  return _t`${CARNET_MEDAILLES[med + 1]} à ${D.par === 'n' ? '×' + p : carnetFois(p)}`;
}
const carnetFois = n => (n === 1 ? _t('1 fois') : _t`${n} fois`);
const carnetElements = D => `${CARNET_ELEM[D.a][0]} + ${CARNET_ELEM[D.b][0]}`;

// onglets du carnet : mêmes onglets que les Options (opt-onglets)
function carnetOnglets(o) {
  const nEvo = (META.evo || []).filter(k => Z.EVO[k]).length;
  const b = (a, on, txt) =>
    `<button type="button" role="tab" data-a="${a}" aria-selected="${on}" class="${on ? 'on' : ''}">${txt}</button>`;
  return `<div class="opt-onglets" role="tablist">${b('carnet', o === 'combos', _t`Combos (${carnetTrouves().length})`)}${b('evo', o === 'evo', _t`Évolutions ${nEvo}/${Z.EVO_KEYS.length}`)}${b('carnetplans', o === 'plans', _t`Plans (${planTrouves().length})`)}</div>`;
}
// lignes et tuiles des Succès (achi, stile) pour rester dans le style du jeu
const carnetTuile = (v, l) => `<div class="stile"><b>${v}</b><span>${l}</span></div>`;
function carnetCombosHtml() {
  const C = carnetCombos(),
    trouves = carnetTrouves(),
    pistes = Z.COMBO_KEYS.filter(id => !trouves.includes(id)).slice(0, CARNET_PISTES),
    medailles = trouves.filter(id => Z.comboMedal(id, C[id]) > 0).length,
    ors = trouves.filter(id => Z.comboMedal(id, C[id]) >= 3).length;
  const ligne = id => {
    const D = Z.COMBOS[id],
      med = Z.comboMedal(id, C[id]);
    return `<div class="achi on cn-m${med}"><span class="ach-ic">${ii(med ? 'medal' : 'fire')}</span><span><b>${D.n} · ${CARNET_MEDAILLES[med]}</b><em>${carnetElements(D)}. ${D.d} ${_t`Record ${carnetRecordTxt(id)}, ${carnetSuivantTxt(id)}.`}</em></span></div>`;
  };
  const piste = id =>
    `<div class="achi"><span class="ach-ic">${ii('lock')}</span><span><b>? ? ?</b><em>${CARNET_ELEM[Z.COMBOS[id].a][0]} + ?</em></span></div>`;
  const fin = pistes.length ? _t('D’autres combos restent à découvrir…') : _t('Tu as tout trouvé… pour l’instant.');
  return `<div class="stiles">${carnetTuile(trouves.length, _t('trouvés'))}${carnetTuile(medailles, _t('médailles'))}${carnetTuile(ors, _t('en or'))}</div>
  <p>${_t`Chaque nouveau combo : <b>+${CARNET_PTS} points de survie</b> et un indice d’évolution. Bats tes records pour gagner bronze, argent puis or : chaque médaille révèle un indice de plus.`}</p>
  ${trouves.length ? `<h3>${_t('Trouvés')}</h3><div class="achs">${trouves.map(ligne).join('')}</div>` : `<p class="tipin">${ii('bulb')} ${_t('Aucun combo pour l’instant. Mets le feu à une flaque d’essence, ou du courant dans l’eau…')}</p>`}
  ${pistes.length ? `<h3>${_t('Pistes')}</h3><div class="achs">${pistes.map(piste).join('')}</div>` : ''}
  <p class="tipin">${ii('spark')} ${fin}</p>`;
}
function carnetEvoHtml() {
  const vues = META.evo || [],
    ind = carnetIndices(),
    trouvees = Z.EVO_KEYS.filter(k => vues.includes(k)),
    indices = Z.EVO_KEYS.filter(k => !vues.includes(k) && ind[k] != null),
    inconnues = Z.EVO_KEYS.length - trouvees.length - indices.length;
  return `<div class="stiles">${carnetTuile(trouvees.length, _t('trouvées'))}${carnetTuile(indices.length, _t('indices'))}${carnetTuile(inconnues, _t('inconnues'))}</div>
  <p>${_t('Deux cartes précises posées <b>côte à côte</b> sur le plateau fusionnent en une unité unique (les deux cartes repartent dans ta défausse). Chaque combo trouvé révèle <b>une des deux cartes</b> d’une évolution.')}</p>
  ${trouvees.length ? `<h3>${_t('Trouvées')}</h3><div class="cgrid">${trouvees.map(k => `<div class="citem in">${cardFace(k, { base: 1 })}<span class="qty recipe">${carnetRecette(k)}</span></div>`).join('')}</div>` : ''}
  ${indices.length ? `<h3>${_t('Indices')}</h3><div class="cgrid">${indices.map(k => _t`<div class="citem evo-x"><span class="cf"><span class="cf-art"><i class="evo-sil" style="background-image:url('${sprUrl(k)}')"></i></span><span class="cf-vig"></span><span class="cf-name">???</span><span class="cf-txt"><span>Pas encore découverte</span></span></span><span class="qty recipe">${carnetRecette(k)}</span></div>`).join('')}</div>` : ''}
  ${inconnues > 0 ? `<p class="tipin">${ii('lock')} ${_t`${inconnues} évolutions encore inconnues : trouve des combos pour les révéler.`}</p>` : ''}`;
}
// le carnet : o = 'combos' ou 'evo'
function carnetScreen(o) {
  show(`<h2 class="pw">${_t('Le carnet')}</h2>${carnetOnglets(o)}${o === 'evo' ? carnetEvoHtml() : o === 'plans' ? carnetPlansHtml() : carnetCombosHtml()}
  <button type="button" class="go" data-a="coll">${_t('Collection')}</button><button type="button" class="skip" data-a="title">${_t('Accueil')}</button>`);
}
ACT.carnet = () => carnetScreen('combos');

/* v459 : plans de construction (Z.PLANS). Le jour, une forme nommée qui apparaît sur le plateau s'annonce sur ses cases ;
   la première fois, elle entre au carnet (+10 points de survie et un indice d'évolution, comme un combo). Chaque nuit
   commencée avec un plan compte pour sa médaille. META.plans = { id: { fois } } (fois = nuits tenues). */
const PLAN_COULEUR = '#e0b070';
const carnetPlans = () => (META.plans = META.plans || {});
const planTrouves = () => Z.PLAN_KEYS.filter(id => carnetPlans()[id]);
let planVu = { g: null, cles: new Set(), nuit: 0 };
const planCle = p => p.id + ':' + p.cells.join(',');
// après chaque affichage du plateau : nouveaux plans le jour, nuits tenues au début de la nuit
function planVerif() {
  if (!G || !G.grid || !Z.planList) return;
  const liste = Z.planList(G),
    cles = new Set(liste.map(planCle)),
    memePartie = planVu.g === G;
  if (S.busy) {
    if (memePartie && planVu.nuit !== G.night) planNuitTenue(liste);
    planVu = { g: G, cles, nuit: G.night, liste: [], nes: new Map() };
    return;
  }
  if (memePartie) liste.filter(p => !planVu.cles.has(planCle(p))).forEach(planAnnonce);
  // date de formation de chaque plan, pour faire briller son cadre quelques instants
  const nes = new Map(),
    maintenant = performance.now();
  liste.forEach(p => nes.set(planCle(p), memePartie ? (planVu.nes && planVu.nes.get(planCle(p))) || maintenant : 0));
  planVu = { g: G, cles, nuit: memePartie ? planVu.nuit : G.night, liste, nes };
}
apres('render', planVerif);
// le jour : un cadre doré autour des cases de chaque plan, et son nom sur une étiquette (le Nid sous sa case,
// pour ne pas couvrir celle du Rempart). Le cadre brille PLAN_BRILLE ms après la formation du plan.
const PLAN_BRILLE = 2500;
function plansJour(now) {
  if (planVu.g !== G || !planVu.liste || !planVu.liste.length) return;
  ctx.save();
  ctx.font = `600 13px ${FONT_CHIFFRE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of planVu.liste) {
    const pts = p.cells.map(tc),
      x0 = Math.min(...pts.map(q => q.x)) - T * 0.47,
      x1 = Math.max(...pts.map(q => q.x)) + T * 0.47,
      y0 = Math.min(...pts.map(q => q.y)) - T * 0.47,
      y1 = Math.max(...pts.map(q => q.y)) + T * 0.47,
      age = now - (planVu.nes.get(planCle(p)) || 0),
      eclat = age < PLAN_BRILLE ? 1 - age / PLAN_BRILLE : 0;
    ctx.strokeStyle = PLAN_COULEUR;
    ctx.shadowColor = PLAN_COULEUR;
    ctx.shadowBlur = 6 + 14 * eclat;
    ctx.lineWidth = 5 + 3 * eclat;
    ctx.fillStyle = `rgba(224,176,112,${0.14 + 0.2 * eclat})`;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.globalAlpha = 1;
    ctx.setLineDash(p.id === 'rempart' ? [] : [12, 7]);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    const nom = Z.PLANS[p.id].n.toUpperCase(),
      w = ctx.measureText(nom).width + 10,
      cx = (x0 + x1) / 2,
      cy = p.id === 'nid' ? y1 : y0;
    ctx.fillStyle = 'rgba(28,20,10,.9)';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - w / 2, cy - 10, w, 20);
    ctx.strokeRect(cx - w / 2, cy - 10, w, 20);
    ctx.fillStyle = PLAN_COULEUR;
    ctx.fillText(nom, cx, cy + 1);
  }
  ctx.restore();
}
// un plan vient de se former : son nom sur ses cases, et la découverte au carnet la première fois
function planAnnonce(p) {
  const D = Z.PLANS[p.id];
  p.cells.forEach(j => caseClignote(j, PLAN_COULEUR, 0));
  try {
    SFX.play('lvl');
  } catch (e) {}
  const C = carnetPlans();
  if (C[p.id]) return;
  C[p.id] = { fois: 0 };
  META.points = (META.points || 0) + CARNET_PTS;
  const k = carnetNouvelIndice(),
    indice = k ? _t` Indice d’évolution : ${carnetRecette(k)}.` : '';
  saveMeta(META);
  ACHQ.push(['carnet', 'post', D.n, _t`${D.d} +${CARNET_PTS} points de survie.${indice}`, _t('Nouveau plan')]);
  showAch();
}
// début de nuit : chaque plan présent compte une nuit tenue (une fois par nuit et par plan), médaille éventuelle
function planNuitTenue(liste) {
  const C = carnetPlans();
  [...new Set(liste.map(p => p.id))].forEach(id => {
    const r = C[id] || (C[id] = { fois: 0 }),
      avant = Z.planMedal(id, r);
    r.fois++;
    const med = Z.planMedal(id, r);
    if (med > avant) {
      const k = carnetNouvelIndice(),
        indice = k ? _t` Indice d’évolution : ${carnetRecette(k)}.` : '';
      ACHQ.push([
        'carnet',
        'medal',
        Z.PLANS[id].n,
        _t`${carnetNuits(r.fois)} tenues.${indice}`,
        _t`Médaille : ${CARNET_MEDAILLES[med]}`,
      ]);
      showAch();
    }
  });
  saveMeta(META);
}
const carnetNuits = n => (n === 1 ? _t('1 nuit') : _t`${n} nuits`);
function carnetPlansHtml() {
  const C = carnetPlans(),
    trouves = planTrouves(),
    pistes = Z.PLAN_KEYS.filter(id => !C[id]),
    medailles = trouves.filter(id => Z.planMedal(id, C[id]) > 0).length;
  const ligne = id => {
    const D = Z.PLANS[id],
      med = Z.planMedal(id, C[id]),
      suite = med >= D.pal.length ? _t('maîtrisé') : _t`${CARNET_MEDAILLES[med + 1]} à ${carnetNuits(D.pal[med])}`;
    return `<div class="achi on cn-m${med}"><span class="ach-ic">${ii(med ? 'medal' : 'post')}</span><span><b>${D.n} · ${CARNET_MEDAILLES[med]}</b><em>${D.d} ${_t`Tenu ${carnetNuits(C[id].fois || 0)}, ${suite}.`}</em></span></div>`;
  };
  const piste = id =>
    `<div class="achi"><span class="ach-ic">${ii('lock')}</span><span><b>? ? ?</b><em>${Z.PLANS[id].piste}</em></span></div>`;
  return `<div class="stiles">${carnetTuile(trouves.length, _t('trouvés'))}${carnetTuile(medailles, _t('médailles'))}</div>
  <p>${_t`Certaines formes de défenses et de pièges forment un <b>plan</b> : il prend un nom sur le plateau et donne un bonus la nuit. Chaque nouveau plan : <b>+${CARNET_PTS} points de survie</b> et un indice d’évolution. Chaque nuit tenue avec un plan compte pour sa médaille.`}</p>
  ${trouves.length ? `<h3>${_t('Trouvés')}</h3><div class="achs">${trouves.map(ligne).join('')}</div>` : ''}
  ${pistes.length ? `<h3>${_t('Pistes')}</h3><div class="achs">${pistes.map(piste).join('')}</div>` : ''}`;
}
ACT.carnetplans = () => carnetScreen('plans');
