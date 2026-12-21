// Rendu canvas, interface et boucle de jeu. Dépend de src/engine.js (global Z).
_tPage();
// Ajouts aux fonctions de l'interface (v394). Un fichier chargé plus tard ne recouvre plus une fonction
// (const f0 = f; f = function…) : il inscrit son ajout avec avant('nom', fn) ou apres('nom', fn), et la fonction
// de base les lance avec avecAjouts. Les « avant » tournent du dernier inscrit au premier, les « après » du premier
// au dernier : le même ordre que les anciennes enveloppes. Liste : docs/CARTE_CODE.md, « Ajouts ».
const AJOUTS_AVANT = {},
  AJOUTS_APRES = {};
function avant(nom, ajout) {
  (AJOUTS_AVANT[nom] = AJOUTS_AVANT[nom] || []).unshift(ajout);
}
function apres(nom, ajout) {
  (AJOUTS_APRES[nom] = AJOUTS_APRES[nom] || []).push(ajout);
}
// une erreur dans un ajout ne bloque ni la fonction de base, ni les autres ajouts
function lancerAjouts(liste, self, args) {
  for (const ajout of liste || [])
    try {
      ajout.apply(self, args);
    } catch (e) {
      console.error(e);
    }
}
function avecAjouts(nom, base, self, args) {
  lancerAjouts(AJOUTS_AVANT[nom], self, args);
  const r = base.apply(self, args);
  lancerAjouts(AJOUTS_APRES[nom], self, args);
  return r;
}
const ICON = {
  bar: '<path d="M4 6l16 4M4 14l16 4M7 4v17M17 4v17"/>',
  car: '<path d="M3 15l2-5h12l3 5v3H3zM6 10l1.5-3h8l1.5 3"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  fen: '<path d="M5 4v16M12 4v16M19 4v16M5 9h14M5 15h14"/>',
  sand: '<path d="M4 19h16M5 19c0-3 3-4 7-4s7 1 7 4M7 15c0-3 2-4 5-4s5 1 5 4"/>',
  door: '<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M9 7h6M9 11h6M9 15h6"/>',
  tire: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  gun: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  snp: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/>',
  sht: '<path d="M6 7h5v13H6zM13 7h5v13h-5zM6 11h5M13 11h5M7 4h3M14 4h3"/>',
  xbow: '<path d="M4 7c5 2.5 11 2.5 16 0M12 8v13M9 18l3 3 3-3M4 7l8 2 8-2"/>',
  flame: '<path d="M3 15h8l3-3h2M5 15v-4h5v4"/><path d="M18 8c1 1.5 3 2 3 4a2.5 2.5 0 0 1-5 0c0-1 .8-1.6 1.3-2.3z"/>',
  mg: '<path d="M3 10h14M3 14h14M17 9v6h3M7 14l-3 6M11 14l3 6"/>',
  molo: '<path d="M10 4h4v3l2 3v10H8V10l2-3z"/><path d="M12 1v3M8 14h8"/>',
  kid: '<path d="M8 3v6a4 4 0 0 0 8 0V3M12 13v8M8 3l4 6 4-6"/>',
  axe: '<path d="M13 4l7 7-4.5 1.5-4-4zM14.5 9.5 4 20"/>',
  dog: '<circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="17.5" cy="10" r="2"/><path d="M12 12c-3 0-5 3-5 5.5 0 1.5 1.5 2.5 5 2.5s5-1 5-2.5C17 15 15 12 12 12z"/>',
  cop: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  butch: '<path d="M3 5h12v9H3zM15 9h6"/><circle cx="6" cy="8" r="1"/>',
  monk: '<circle cx="12" cy="6" r="3"/><path d="M5 21c0-5 3-9 7-9s7 4 7 9M3 14l5-2M21 14l-5-2"/>',
  med: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  lamp: '<path d="M3 9l8-4v14l-8-4zM14 8l6-3M14 12h7M14 16l6 3"/>',
  radio:
    '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M8 9l10-6M14 13h3M14 16h3"/><circle cx="9" cy="14.5" r="2"/>',
  cook: '<path d="M7 11a4 4 0 1 1 3-6 4 4 0 0 1 7 2 3 3 0 0 1 0 4zM7 11v8h10v-8"/>',
  mech: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 18h14v3H5zM12 2v2M4 6l1.5 1.5M20 6l-1.5 1.5"/>',
  lead: '<path d="M5 21V4M5 4h12l-3 4 3 4H5"/>',
  solar: '<path d="M3 18l3-12h12l3 12zM4.5 12h15M9 6l-1 12M15 6l1 12"/>',
  trap: '<path d="M3 16h18M4 16l2-6 2 6 2-6 2 6 2-6 2 6 2-6 2 6"/>',
  fire: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2.5-5 .5 2 1.5 2.5 2.5 2.5C12 8 11.5 5.5 12 3z"/>',
  mine: '<circle cx="12" cy="14" r="5.5"/><path d="M12 8.5V5M9 4h6M16.5 9.5l1.8-1.8"/>',
  wire: '<path d="M3 12h18M5 9l2 6M10 9l2 6M15 9l2 6"/>',
  spike: '<path d="M3 20h18M6 20l2-12 2 12M12 20l2-14 2 14M17 20l1.5-8 1.5 8"/>',
  gas: '<rect x="7" y="6" width="10" height="15" rx="4"/><path d="M10 6V3h4v3"/>',
  smoke: '<path d="M8 21h8V11H8zM10 11V8h4v3M6 6c-2-2 0-4 2-3M12 4c0-2 3-2 3 0M18 6c2-1 3 1 1 3"/>',
  bait: '<path d="M6 9c2-4 9-5 12-1s0 9-5 9-8-4-7-8z"/><circle cx="16" cy="16" r="2.5"/><path d="M17.5 17.5L21 21"/>',
  dyn: '<path d="M5 9h4v12H5zM10 9h4v12h-4zM15 9h4v12h-4zM12 9c0-3 2-4 4-6"/>',
  food: '<path d="M6 5h12v15H6zM6 9h12M6 16h12"/>',
  rep: '<path d="M14.5 5.5a4 4 0 0 0-5 5L3 17l4 4 6.5-6.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z"/>',
  kit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M12 10v7M8.5 13.5h7"/>',
  coffee:
    '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11h2a2 2 0 0 1 0 4h-2M8 3c-1 2 1 3 0 5M12 3c-1 2 1 3 0 5"/>',
  roadmap: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  flare: '<path d="M10 21V11h4v10M12 11V8M12 3l1 3h-2zM6 6l2 2M18 6l-2 2"/>',
  grenade: '<circle cx="11" cy="14" r="6.5"/><path d="M9 7.5h4M11 7.5V5l5-2"/>',
  shot: '<path d="M4 20l7-7M11 13l2-6 6-2-2 6zM15 9l5-5"/>',
  patch: '<path d="M5 9l4-4 10 10-4 4zM9 9l2 2M12 6l2 2M9 12l2 2"/>',
  molotov: '<path d="M10 5h4v3l2 3v9H8v-9l2-3z"/><path d="M12 1c1 2 2 2.5 2 4"/>',
  horn: '<path d="M3 10h4l8-5v14l-8-5H3zM18 8c1.5 1 1.5 7 0 8M20.5 6c2.5 2 2.5 10 0 12"/>',
  rush: '<path d="M13 2L5 13h6l-1 9 8-12h-6z"/>',
  riot: '<path d="M6 4h12v9c0 4-3 6-6 7-3-1-6-3-6-7z"/><path d="M9 9h6"/>',
  k9: '<circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="17.5" cy="10" r="2"/><path d="M8 15h8l-1 5H9z"/>',
  barrier: '<path d="M3 9h18v6H3zM6 9l-3 6M12 9l-3 6M18 9l-3 6M5 15v5M19 15v5"/>',
  swat: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><path d="M12 12h.01"/>',
  mortar: '<path d="M9 20l2-12h4l1 12zM8 20h10M11 8l2-5 2 5"/>',
  sentry: '<circle cx="12" cy="14" r="6"/><path d="M12 14l8-8M17 6l3 3"/>',
  clay: '<path d="M4 15c4-5 12-5 16 0v3H4zM8 18v3M16 18v3M12 9V6"/>',
  bunker: '<path d="M3 17l3-8h12l3 8zM8 13h8"/>',
  pharma: '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M12 8v8M8 12h8"/>',
  hospital: '<path d="M2 20L12 6l10 14zM12 11v6M9 14h6"/>',
  priest: '<path d="M12 3v18M7 8h10"/>',
  stretch: '<path d="M3 15h18M5 15v4M19 15v4M6 11h12v4H6z"/>',
  brasero: '<path d="M6 12h12l-2 8H8zM12 3c1 3 4 4 4 7H8c0-3 3-4 4-7z"/>',
  firetrap: '<rect x="7" y="7" width="10" height="14" rx="2"/><path d="M12 7c0-2 2-3 3-5"/>',
  net: '<path d="M4 4l16 16M20 4L4 20M4 12h16M12 4v16M4 4h16v16H4z"/>',
  bear: '<path d="M2 15h20M3 15l2-7 2 7 2-7 2 7 2-7 2 7 2-7 2 7 2-7"/>',
  hunter: '<path d="M3 13l14-4M14 7l5 2-3 3M6 13l-1 6"/>',
  dogs: '<circle cx="7" cy="9" r="3"/><circle cx="16" cy="12" r="3"/><path d="M4 17c1-3 5-3 6 0M13 20c1-3 5-3 6 0"/>',
  pitch: '<path d="M12 22V8M7 3v5c0 2 2 3 5 3s5-1 5-3V3M12 3v5"/>',
  scare: '<path d="M12 3v18M4 9h16"/><circle cx="12" cy="6" r="2.5"/><path d="M7 4h10"/>',
  turret: '<rect x="6" y="12" width="12" height="8" rx="2"/><path d="M12 12V7h8"/>',
  workshop: '<path d="M3 12h18M5 12v8M19 12v8M7 8l3-4 3 4M15 5v7"/>',
  modwall:
    '<rect x="3" y="5" width="8" height="14"/><rect x="13" y="5" width="8" height="14"/><path d="M5 9h4M15 9h4"/>',
  tesla: '<path d="M9 21h6M10 21V9M14 21V9M8 9h8M12 9V3M7 5l3 2M17 5l-3 2"/>',
  teacher: '<path d="M3 7l9-4 9 4-9 4zM7 9v5c0 2 10 2 10 0V9"/>',
  market: '<path d="M3 9l2-5h14l2 5zM4 9v11h16V9M9 20v-6h6v6"/>',
  vigile: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8M12 13v4"/>',
  carp: '<path d="M14 4l6 6-3 3-6-6zM12 9L3 18l3 3 9-9"/>',
  tear: '<path d="M7 21h10V11H7zM9 11V8h6v3M5 6c-2-2 1-4 3-2M12 4c0-2 3-2 3 0M19 6c2-1 2 2 0 3"/>',
  napalm: '<path d="M4 20c2-5 5-3 4-9 4 2 5 5 4 9 1-4 3-5 5-4-1 2 1 3 3 4z"/>',
  air: '<path d="M2 12h20M12 2l3 10-3 10-3-10z"/>',
  relic: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  mut: '<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5V3a6 6 0 0 1 5 9.5M14.2 13.2l5.6 3.3a6 6 0 0 1-10 0M9.8 13.2l-5.6 3.3A6 6 0 0 1 7 6"/>',
  scrap:
    '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
};
// évolutions : icônes provisoires tirées des cartes d'origine
Object.assign(ICON, {
  rocket: '<path d="M3 15l12-8 3 3-8 12zM15 7l3-3 2 2-3 3M6 14l-3 1 1-3"/>',
  ammo: '<path d="M9 3h6v4l1 2v12H8V9l1-2zM8 13h8"/>',
  amb: ICON.stretch,
  doc: ICON.pharma,
  orderly: ICON.med,
  nailer: ICON.turret,
  ranger: ICON.hunter,
  k9squad: ICON.k9,
  nightsnp: ICON.snp + '<path d="M2 2l3 3M22 2l-3 3"/>',
  heavyflame: ICON.flame,
  fortin: ICON.bunker,
  autogun: ICON.sentry,
  slaughter: ICON.butch,
  canteen: ICON.cook,
  gang: ICON.kid,
  saint: '<circle cx="12" cy="5" r="3"/><path d="M12 9v12M7 13h10"/>',
  tracker: ICON.xbow,
});
const stars = u => '★'.repeat(u.gold || 0);
// v362 : diagnostic sur téléphone (pas de console) : une erreur du jeu s'affiche en petit en haut de l'écran,
// avec le fichier et la ligne, pour qu'Amine puisse l'envoyer en capture. Un toucher la ferme.
function signalerErreur(e, fichier, ligne) {
  try {
    const pile = String((e && e.stack) || '')
      .split('\n')
      .find(l => /\.js/.test(l));
    const ou = pile ? (pile.match(/([\w-]+\.js)[^:]*:(\d+)/) || []).slice(1).join(':') : '';
    const texte = `${(e && e.message) || e} ${ou || (fichier ? String(fichier).split('/').pop().split('?')[0] + ':' + ligne : '')}`;
    let boite = document.getElementById('diagErr');
    if (!boite) {
      boite = document.createElement('div');
      boite.id = 'diagErr';
      boite.addEventListener('click', () => (boite.hidden = true));
      document.body.appendChild(boite);
    }
    boite.textContent = _t('Erreur : ') + texte;
    boite.hidden = false;
    clearTimeout(signalerErreur.t);
    signalerErreur.t = setTimeout(() => (boite.hidden = true), 15000);
  } catch (x) {}
}
addEventListener('error', ev => {
  if (ev && ev.message) signalerErreur(ev.error || ev.message, ev.filename, ev.lineno);
});
const relicIc = r =>
  `<img class="relic-ic" src="${artP('relics', r + '.webp', 'assets/relics/' + r + '.webp')}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:svg('relic')}))">`;
const svg = t => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[t] || ICON.relic}</svg>`;
/* illustrations des cartes : une image sans texte par carte, dans assets/cards/<identifiant>.webp.
   Le jeu écrit lui-même le nom, le coût, les stats et le texte par-dessus (mises à jour et traduction faciles).
   ART_FILES : les cartes qui ont déjà leur image. ART_TEST : si rempli, cette image sert à TOUTES les cartes (essai du rendu).
   Sans image, la carte garde son icône. */
// ART_POP : les cartes qui ont aussi leur personnage détouré (<identifiant>_pop.webp, fond transparent) : il déborde du cadre
const ART_DIR = 'assets/cards/',
  ART_TEST = '';
const ART_FILES =
  'air amb axe bar barrier brasero bunker butch car carp chief_care chief_comm chief_farm chief_police chief_tech chief_trap coffee cop doc dog dogs door fen flame flare food grenade gun hospital hunter k9 kit lead market mech med mg modwall molo monk mortar nailer napalm orderly patch pharma pitch priest radio ranger rep riot roadmap rocket sand scare sentry shot sht siren snp solar swat tesla tire turret workshop xbow trap fire mine wire spike gas smoke bait dyn clay firetrap net bear horn rush molotov k9squad heavyflame fortin autogun saint'.split(
    ' ',
  );
const ART_POP = ART_FILES.filter(t => t.startsWith('chief_')).concat(
  'k9squad heavyflame fortin autogun saint'.split(' '),
);
/* sprites du plateau (assets/sprites/<id>.webp, fond transparent) : remplacent le dessin en code dès que l'image est chargée.
   [mode, angle, taille] : rot = vu du dessus, tourné vers la cible (angle = direction regardée dans l'image) ;
   up = vu de 3/4 face caméra, reste droit et se retourne vers la gauche ou la droite ; flip = objet de 3/4 qui se retourne ;
   wall = mur dont le côté long est vertical dans l'image, posé en travers de la route ; wallh = côté long horizontal ; fix = ne bouge pas. */
const SPRD = {},
  SPR = {};
[
  ['rot', 0, 40, 'gun'],
  ['rot', 0, 46, 'snp chief_trap chief_care'],
  ['rot', 0.5, 44, 'chief_farm'],
  ['rot', 0.6, 44, 'chief_tech'],
  ['rot', -0.4, 44, 'chief_comm'],
  ['rot', 0.1, 48, 'heavyflame'],
  ['up', 0, 38, 'cop butch med nailer ranger rocket priest flame pharma'],
  ['up', 0, 34, 'dog dogs'],
  ['up', 0, 44, 'k9squad'],
  ['up', 0, 50, 'saint'],
  ['rot', 0, 34, 'z_walk'],
  ['up', 0, 30, 'z_crawl z_howl z_spit z_armor z_fat z_run'],
  ['wall', 0, 54, 'bar'],
  ['wall', 0, 52, 'car barrier sand door modwall'],
  ['wall', 0, 44, 'tire'],
  ['wallh', 0, 46, 'wire'],
  ['flip', 0, 52, 'fortin'],
  ['flip', 0, 38, 'sentry autogun turret'],
  ['flip', 0, 36, 'mortar'],
  ['fix', 0, 48, 'bunker hospital'],
  ['fix', 0, 44, 'workshop market fire'],
  ['fix', 0, 40, 'scare spike net'],
  ['fix', 0, 36, 'solar'],
  ['fix', 0, 34, 'radio tesla bear'],
  ['fix', 0, 30, 'trap brasero smoke'],
  ['fix', 0, 28, 'siren dyn clay firetrap'],
  ['fix', 0, 26, 'gas mine'],
  ['fix', 0, 22, 'bait'],
].forEach(([m, b, z, ids]) =>
  ids.split(' ').forEach(k => {
    SPRD[k] = [m, b, z];
  }),
); // v93 : les sprites réalistes ne sont plus chargés (archivés), seuls les cartoon servent
/* sprites cartoon (assets/sprites_cartoon/<id>.webp) : utilisés quand le style cartoon est choisi.
   Vus strictement du dessus, personnages et zombies tournés vers le BAS (angle π/2) ; murs dessinés à l'horizontale. */
const SPRDC = {},
  SPRC = {},
  SPRQ = [], // sprites en attente de chargement
  DOWN = Math.PI / 2;
[
  ['rot', DOWN, 44, 'gun snp sht xbow flame mg molo swat hunter doc nailer ranger rocket'],
  ['rot', DOWN, 46, 'mortar sentry turret'],
  ['fix', 0, 40, 'tesla'],
  ['rot', DOWN, 46, 'axe cop butch monk riot pitch amb orderly med radio mech lead pharma priest carp'],
  ['rot', DOWN, 40, 'dog k9'],
  ['rot', DOWN, 46, 'dogs'],
  ['rot', DOWN, 50, 'chief_police chief_trap chief_farm chief_care chief_tech chief_comm k9squad heavyflame saint'],
  ['rot', DOWN, 52, 'autogun'],
  ['fix', 0, 50, 'hospital market workshop'],
  ['fix', 0, 42, 'siren solar scare'],
  ['wallh', 0, 54, 'sand bar barrier modwall fen'],
  ['fix', 0, 46, 'bunker'],
  ['fix', 0, 40, 'tire'],
  ['fix', 0, 40, 'fire spike net bear wire'],
  ['fix', 0, 32, 'trap mine clay gas smoke bait dyn firetrap'],
  ['fix', 0, 48, 'tower'],
  ['rot', DOWN, 46, 'handler welder assassin fieldnurse genmech'],
  ['fix', 0, 40, 'brasero'],
  ['fix', 0, 40, 'trench rocks'],
  ['fix', 0, 36, 'pump flood'],
  ['fix', 0, 42, 'pit'],
  ['wallh', 0, 50, 'gate gabion'],
  ['rot', DOWN, 48, 'v_hmg v_medic v_sniper'],
  ['rot', DOWN, 56, 'v_apc'],
  ['fix', 0, 46, 'v_radio'],
  ['fix', 0, 40, 'v_mines'],
  ['rot', DOWN, 34, 'z_walk z_run z_sap z_armor z_howl z_crawl z_spit z_boss z_mere z_zero'],
  ['rot', DOWN, 40, 'z_fat'],
  ['rot', DOWN, 30, 'z_zdog'],
].forEach(([m, b, z, ids]) =>
  ids.split(' ').forEach(k => {
    SPRDC[k] = [m, b, z];
    SPRQ.push(k);
  }),
);
// les sprites (1,6 Mo) se chargent une fois la page affichée, pour ne pas ralentir l'accueil
function loadSprites() {
  SPRQ.splice(0).forEach(k => {
    if (artNew('sprites', k + '.webp')) return; // v246 : sprite de l'artiste (chargé par applyArt), l'ancien n'existe plus
    const im = new Image();
    im.onload = () => (SPRC[k] = im);
    im.src = 'assets/sprites_cartoon/' + k + '.webp';
  });
}
if (document.readyState === 'complete') loadSprites();
else addEventListener('load', loadSprites);
// le sprite à utiliser selon le style choisi (cartoon si disponible, sinon réaliste)
// cheminots : sprites de l'artiste seulement (pas d'image cartoon), v238
const SPRDA = {};
[
  ['rot', DOWN, 46, 'rempart bielle hirond veuve aiguille'],
  ['rot', DOWN, 50, 'chief_rail'],
].forEach(([m, b, z, ids]) => ids.split(' ').forEach(k => (SPRDA[k] = [m, b, z])));
function sprK(k) {
  const dn = SPRDC[k] || SPRD[k] || SPRDA[k];
  if (SPRN[k] && ART_DEV && OPT.art && dn) return [SPRN[k], dn];
  if ((ART_STYLE === 'cartoon' || !SPRD[k]) && SPRC[k]) return [SPRC[k], SPRDC[k]];
  return [SPR[k], SPRD[k]];
}
function drawSpr(k, x, y, a, out, mul) {
  const [im, d] = sprK(k);
  if (!im || !d) return false;
  const [m, b, z] = d,
    sz = z * (mul || 1),
    r = im.width / im.height,
    w = r >= 1 ? sz : sz * r,
    h = r >= 1 ? sz / r : sz;
  ctx.save();
  ctx.translate(x, y);
  if (m === 'rot') ctx.rotate(a - b);
  else if (m === 'wall') ctx.rotate(out);
  else if (m === 'wallh') ctx.rotate(out + Math.PI / 2);
  else if ((m === 'up' || m === 'flip') && Math.cos(a) < -0.1) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  if (boucheRef) noterBoucheImage(im, m, w, h, b, a); // v336 : bout de l'arme d'une unité qui tire
  ctx.restore();
  return true;
}
// seules les cartes très puissantes (chefs légendaires et évolutions secrètes) débordent du cadre
const popOK = t => Z.RAR[t] === 'leg' || !!(Z.U[t] && Z.U[t].evo);
/* style des illustrations (essai) : « cartoon » utilise assets/cards_cartoon/ pour les cartes qui y ont une image, les autres gardent l'illustration actuelle */
// style graphique : cartoon pour tout le monde (v77). Les cartes sans image cartoon gardent leur image réaliste.
let ART_STYLE = 'cartoon';
const CART_FILES = (
  'chief_police chief_trap chief_farm chief_care chief_tech chief_comm k9squad ' +
  'chief_rail rempart bielle hirond veuve aiguille fourgon nid draisine billets coupsif express ' +
  'gun snp sht xbow flame mg molo swat mortar sentry hunter turret tesla doc nailer ranger rocket axe dog cop butch monk riot k9 dogs pitch amb orderly ' +
  'med radio mech siren lead solar pharma hospital priest scare workshop market carp ' +
  'fortin autogun brasero dyn bear food kit rep roadmap gas molotov grenade shot flare bait patch napalm rush horn air trap wire mine spike firetrap fen fire clay sand bar modwall barrier bunker door car ' +
  'tire smoke coffee net heavyflame saint handler welder assassin fieldnurse genmech shell gear binoc bandage medkit torch pills tape keys tower trench pump flood palis gate gabion log pit glass rocks supply airdrop jerry rest radioop talkie storm bomber noise v_heli v_hmg v_radio v_medic v_sniper v_mines v_napalm v_apc'
).split(' ');
const CART_ZOMB = 'walk fat sap armor zdog crawl run howl spit boss mere zero'.split(' ');
const CART_POP = CART_FILES.slice(0, 7); // chefs et Grand Numéro (v283 : liste raccourcie)
const cartoon = t => CART_FILES.includes(t) && (ART_STYLE === 'cartoon' || !ART_FILES.includes(t));
/* style artiste (v193, style officiel depuis la v246) : les images de l'artiste sont dans assets/art/<cards|sprites|relics|ui>/,
   avec le même nom de fichier que l'ancienne image. src/art-liste.js (node tools/art-liste.js) dit lesquelles existent ;
   une image absente du dossier artiste garde l'ancienne image (assets/cards_cartoon, sprites_cartoon, ui). */
const ART_DEV = true; // nom gardé de l'essai : le style artiste est toujours actif
let ART_NEW = Object.assign(
  { cards: [], sprites: [], relics: [], ui: [] },
  typeof ART_LIST !== 'undefined' ? ART_LIST : {},
);
const SPRN = {};
const artNew = (d, f) => !!(ART_DEV && OPT.art && ART_NEW[d] && ART_NEW[d].includes(f));
const artP = (d, f, old) => (artNew(d, f) ? 'assets/art/' + d + '/' + f : old);
const uiUrl = f => artP('ui', f, 'assets/ui/' + f);
const sprUrl = k => artP('sprites', k + '.webp', 'assets/sprites_cartoon/' + k + '.webp');
// illustration d'une carte (fichier f) : miniature de 320 px pour les petites cartes, image complète si big
// (cartoon : assets/cards_min et assets/cards_cartoon ; artiste : assets/art_min/cards et assets/art/cards)
const cardSrc = (f, big) =>
  artNew('cards', f)
    ? (big ? 'assets/art/cards/' : 'assets/art_min/cards/') + f
    : (big ? 'assets/cards_cartoon/' : 'assets/cards_min/') + f;
const zArt = (k, big) => cardSrc('z_' + k + '.webp', big);
const popUrl = (t, big) => {
  if (!popOK(t)) return '';
  if (artNew('cards', t + '.webp')) return artNew('cards', t + '_pop.webp') ? cardSrc(t + '_pop.webp', big) : '';
  return CART_POP.includes(t) ? cardSrc(t + '_pop.webp', big) : '';
};
const artUrl = (t, big) => (artNew('cards', t + '.webp') || CART_FILES.includes(t) ? cardSrc(t + '.webp', big) : '');
// adresse de l'image complète d'une miniature
const fullSrc = u =>
  u.replace('assets/cards_min/', 'assets/cards_cartoon/').replace('assets/art_min/cards/', 'assets/art/cards/');
// carte affichée en grand : remplace les miniatures par les images complètes, une fois celles-ci chargées
// (la miniature reste visible pendant le chargement)
function hdArt(root) {
  if (!root) return;
  try {
    root.querySelectorAll('[style*="cards_min/"], [style*="art_min/"]').forEach(el => {
      const m = el.style.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
      if (!m) return;
      const full = fullSrc(m[1]);
      const im = new Image();
      im.onload = () => (el.style.backgroundImage = `url('${full}')`);
      im.src = full;
    });
  } catch (e) {}
}
// applique le style choisi : fonds et cadres (variables CSS --ui-<nom>), sprites du plateau, maison fortifiée, puis redessine l'écran
// applyArt lance aussi les ajouts inscrits par avant('applyArt', …) et apres('applyArt', …)
function applyArt() {
  return avecAjouts('applyArt', applyArtBase, this, arguments);
}
function applyArtBase() {
  try {
    const on = ART_DEV && OPT.art,
      DE = document.documentElement; // applyArt tourne dès le chargement de game.js, avant la définition de DE (game-menu.js)
    DE.classList.toggle('artx', !!(on && (ART_NEW.ui || []).includes('plateau.webp')));
    (ART_NEW.ui || []).forEach(f => {
      const v = '--ui-' + f.replace(/\.\w+$/, '');
      if (on) DE.style.setProperty(v, `url("${new URL('assets/art/ui/' + f, document.baseURI).href}")`);
      else DE.style.removeProperty(v);
    });
    if (on)
      (ART_NEW.sprites || []).forEach(f => {
        const k = f.replace(/\.\w+$/, '');
        if (!SPRN[k]) {
          SPRN[k] = 0;
          const im = new Image();
          im.onload = () => (SPRN[k] = im);
          im.src = 'assets/art/sprites/' + f;
        }
      });
    if (typeof FORT !== 'undefined') FORT.src = uiUrl('shelter_fort.webp');
    if (typeof FOND_F !== 'undefined')
      DE.style.setProperty('--fond', `url("${new URL(uiUrl(FOND_F), document.baseURI).href}")`);
    if ($('#ov.home .logo img')) $('#ov.home .logo img').src = uiUrl('barricard.webp');
    if (typeof render === 'function' && typeof G !== 'undefined' && G) render();
  } catch (e) {
    console.warn(e);
  }
}
/* face de carte complète (style Hearthstone) : illustration dans une fenêtre arrondie, gemme de coût, bandeau du nom,
   texte d'effet, gemmes d'attaque et de PV, faction, rôle et rareté. Tout est écrit par le jeu.
   o.mini : version de la main (sans le texte d'effet) ; o.base : stats de base (collection), sinon celles de la partie (améliorations). */
const CATL = {
  post: _t('Poste de soutien'),
  wall: _t('Défense'),
  shoot: _t('Tireur'),
  melee: _t('Corps à corps'),
  help: _t('Soutien'),
  trap: _t('Piège'),
  item: _t('Objet'),
  react: _t('Réaction'),
};
const TRAPK = ['trap', 'mine', 'spike', 'gas', 'clay', 'firetrap', 'dyn', 'burn', 'wire'];
function cardStats(D) {
  const o = {};
  if (D.dmg) o.atk = D.dmg + (D.hits > 1 ? '×' + D.hits : '');
  else {
    const k = TRAPK.find(k => D[k]);
    if (k) o.atk = D[k];
    else if (D.heal || D.mech) o.heal = D.heal || D.mech;
  }
  if (D.block && D.hp) o.hp = D.hp;
  return o;
}
// pictogrammes à l'encre (factions, rôles, stats) : monochromes, pour se fondre dans le parchemin
const INKI = {
  rail: '<path d="M8 3 5 21M16 3l3 18M7.3 7h9.4M6.6 12h10.8M5.9 17h12.2"/>',
  police: ICON.cop,
  mil: ICON.relic,
  care: ICON.med,
  pyro: ICON.fire,
  trap: ICON.trap,
  farm: ICON.dog,
  tech: ICON.rush,
  comm: '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  tank: ICON.riot,
  heal: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  dps: '<path d="M4 4l10 10M14 14l2-2M14 14l-2 2M20 4L10 14M10 14l-2-2M10 14l2 2M5 17l2 2M19 17l-2 2"/>',
  atk: '<path d="M4 20l9-9M13 11l2-6 4-1-1 4-6 2zM6 14l4 4"/>',
};
INKI.cap =
  '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-4 2.7-6 6-6s6 2 6 6M15.5 4.8a3.2 3.2 0 0 1 0 6.4M17.5 14.3c2 .7 3.5 2.6 3.5 5.7"/>';
// v122 : icônes à l'encre à la place des émojis (même style que les pictogrammes des cartes) ; GLY = chemins SVG
const GLY = {
  skull:
    'M12 3a7 7 0 0 0-7 7v3l2 2v4h10v-4l2-2v-3a7 7 0 0 0-7-7z M7.5 11a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0 M13.3 11a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0 M10 19v2 M14 19v2',
  drop: 'M12 3c-3 4.5-6 8-6 11a6 6 0 0 0 12 0c0-3-3-6.5-6-11z',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  // v448 : flamme du carnet des combos
  fire: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4.5 3-6.5.5 2.5 2 3.5 3 3.5 0-3.5-1-6 0-9z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  medal: 'M8 2l4 6 4-6 M12 21a5.5 5.5 0 1 0 0-11a5.5 5.5 0 1 0 0 11z M12 13v5 M9.5 15.5h5',
  post: 'M4 21h16 M6 21V10l6-6 6 6v11 M10 21v-5h4v5 M9 12h6',
  pack: 'M7 9a5 5 0 0 1 10 0v12H7z M9 6.5V5a3 3 0 0 1 6 0v1.5 M9 14h6v4H9z',
  band: 'M4.6 14.4l9.8-9.8a3.2 3.2 0 0 1 4.6 4.6l-9.8 9.8a3.2 3.2 0 0 1-4.6-4.6z M9.5 9.5l5 5',
  cross: 'M12 3v18 M7 8h10',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c1 1 1.5 2 1.5 3.5h5c0-1.5.5-2.5 1.5-3.5A6 6 0 0 0 12 3z',
  spark: 'M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  unlock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 7.6-1.8',
  lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',
  card: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M12 8.5l2.5 3.5-2.5 3.5-2.5-3.5z',
  gift: 'M4 9h16v4H4z M6 13h12v8H6z M12 9v12 M12 9C10 5 6 5 6 7.5S12 9 12 9 M12 9c2-4 6-4 6-1.5S12 9 12 9',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9L7 7 M17 17l2.1 2.1 M4.9 19.1L7 17 M17 7l2.1-2.1',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0z M8 6H5c0 2 1 3.5 3 4 M16 6h3c0 2-1 3.5-3 4 M12 13v4 M8 21h8 M9.5 17h5v4h-5z',
  back: 'M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3',
  hand: 'M9 11V5a1.5 1.5 0 0 1 3 0v6 M12 10V8.5a1.5 1.5 0 0 1 3 0V11 M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.6-1.4L9 14',
  vest: 'M8 3l4 3 4-3 3 3v15H5V6z M12 6v15 M8 12h2 M14 12h2',
  binoc:
    'M6 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z M18 14a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z M3 17V8l3-4h3v10 M21 17V8l-3-4h-3v10 M9 11h6',
  medkit: 'M4 8h16v12H4z M9 8V5h6v3 M12 11v6 M9 14h6',
  torch: 'M8 3h8l-2 6v12h-4V9z M8 3l-.5-1 M12 12v3',
  pills: 'M5 13l8-8a4 4 0 0 1 6 6l-8 8a4 4 0 0 1-6-6z M9 9l6 6',
  tape: 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z M19 12h3v4',
  keys: 'M8 9a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M12 13h9 M18 13v3 M21 13v2',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  sword: 'M4 20l9-9M13 11l2-6 4-1-1 4-6 2zM6 14l4 4',
  chart: 'M4 20h16M7 20v-6M12 20V8M17 20v-11',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  book: 'M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z',
  cal: 'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5 M8 14h1 M12 14h1 M16 14h1 M8 17h1 M12 17h1',
  cards: 'M4 7l8-2 2 13-8 2z M14 5l6 2-3 13',
  cog: 'M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4z',
};
const ii = (k, cls) =>
  `<svg class="ink${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLY[k]}"/></svg>`;
// v261 : énergie en cartouches de fusil (rouges et laiton, contour noir, grain) ; une cartouche dépensée devient une douille vide.
// Les dégradés et filtres sont posés une seule fois dans la page (ajouterDefsCartouches).
const CARTOUCHE_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="ctg-grain" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.15"/><feComposite in2="SourceGraphic" operator="in" result="n"/><feBlend in="SourceGraphic" in2="n" mode="multiply"/></filter>
<pattern id="ctg-hach" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="4" stroke="#140d08" stroke-width="1.3" opacity=".55"/></pattern>
<linearGradient id="ctg-rouge" x1="0" x2="1"><stop offset="0" stop-color="#5a0f0a"/><stop offset=".3" stop-color="#a5231a"/><stop offset=".42" stop-color="#d6553f"/><stop offset=".55" stop-color="#9c2118"/><stop offset="1" stop-color="#4a0b07"/></linearGradient>
<linearGradient id="ctg-laiton" x1="0" x2="1"><stop offset="0" stop-color="#5c4013"/><stop offset=".35" stop-color="#b78a33"/><stop offset=".48" stop-color="#f0d27e"/><stop offset=".62" stop-color="#a87a28"/><stop offset="1" stop-color="#4a320d"/></linearGradient>
<linearGradient id="ctg-terne" x1="0" x2="1"><stop offset="0" stop-color="#2d2416"/><stop offset=".45" stop-color="#5d4c2e"/><stop offset="1" stop-color="#241c10"/></linearGradient>
</defs></svg>`;
function ajouterDefsCartouches() {
  if (!document.getElementById('ctg-grain')) document.body.insertAdjacentHTML('beforeend', CARTOUCHE_DEFS);
}
// une cartouche (pleine) ou une douille vide, dessinée dans une case de 18 × 60
function cartoucheSvg(pleine) {
  const contour = 'stroke="#140d08" stroke-width="2.2"';
  const corps = pleine
    ? `<path d="M2 10q0-5 3-6h9q3 1 3 6v34H2z" fill="url(#ctg-rouge)" ${contour}/><path d="M13 8v34" stroke="url(#ctg-hach)" stroke-width="5"/><rect x="5" y="12" width="2" height="28" rx="1" fill="#f19b84" opacity=".6"/>`
    : `<ellipse cx="9.5" cy="44" rx="7.5" ry="2.5" fill="#0a0604" stroke="#140d08" stroke-width="1.5"/>`;
  const culot = pleine ? 'url(#ctg-laiton)' : 'url(#ctg-terne)';
  return `<svg viewBox="0 0 19 64" aria-hidden="true"><g filter="url(#ctg-grain)">${corps}<rect x="2" y="44" width="15" height="16" fill="${culot}" ${contour}/><rect x=".5" y="58" width="18" height="5" rx="1" fill="${culot}" stroke="#140d08" stroke-width="2"/>${pleine ? '<path d="M13 45v13" stroke="url(#ctg-hach)" stroke-width="5"/>' : ''}</g></svg>`;
}
// v258 : points de la collection en ferraille (écrou dessiné) sur le panneau noir du jeu
const ECROU_SVG =
  '<svg class="ecrou" viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,2 28,9 28,23 16,30 4,23 4,9" fill="#8f969b" stroke="#1d2022" stroke-width="2"/><polygon points="16,6 25,11 25,21 16,26 7,21 7,11" fill="#6a7176"/><circle cx="16" cy="16" r="5.5" fill="#15110d" stroke="#c7cdd1" stroke-width="1.5"/></svg>';
const ptsBadge = pts => `<span class="cpts ferr" title="${_t('Points')}">${ECROU_SVG}<b>${pts}</b></span>`;
const P2D = {};
const glyph = (k, x, y, sz, col, lw) => {
  const p = P2D[k] || (P2D[k] = new Path2D(GLY[k]));
  ctx.save();
  ctx.translate(x - sz / 2, y - sz / 2);
  ctx.scale(sz / 24, sz / 24);
  ctx.lineWidth = lw || 2.2;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.stroke(p);
  ctx.restore();
};
/* révélation progressive (v129) : factions, niveaux et menus restent cachés tant que le joueur ne les a pas rencontrés.
   Les règles s'appliquent quand même ; seul l'affichage attend. Option « Tout afficher » pour les habitués. */
function seen(k) {
  try {
    return !!(OPT.all || (META.hints && META.hints[k]));
  } catch (e) {
    return true;
  }
}
function novice() {
  try {
    return !OPT.all && !META.runs;
  } catch (e) {
    return false;
  }
}
// bouclier des PV d'un tank (v249) : acier, reflet à gauche, ombre en bas
const SHIELD_SVG =
  '<svg class="shd" viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1.5 22 5v8.5c0 6.3-4.3 10.6-10 13-5.7-2.4-10-6.7-10-13V5z" fill="#4f6b84" stroke="#16222d" stroke-width="1.2"/><path d="M2.6 13.5h18.8c-.4 5.8-4.4 9.8-9.4 12-5-2.2-9-6.2-9.4-12z" fill="rgba(10,20,30,.35)"/><path d="M12 4 4.5 6.7v6.8c0 4.8 3.1 8.2 7.5 10.2" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1"/></svg>';
const ink = k => `<svg class="ink" viewBox="0 0 24 24" aria-hidden="true">${INKI[k]}</svg>`;
// v264 : identité visuelle de chaque carte (choix d'Amine) : couleur du rôle (couleurs de l'artiste), forme de la pierre de coût,
// emblème de la bande (= faction) en filigrane sur le parchemin, petite vie selon le rôle (grandes cartes seulement),
// reflet arc-en-ciel des Holographiques et braises des Légendaires.
const BANDE_EMB = {
  police: '<path d="M3 20h18M5 20V11l7-7 7 7v9M12 4v16M8.5 20v-6h7v6"/>',
  care: '<path d="M12 3v2M8 9a4 4 0 0 1 8 0v6l2 3H6l2-3zM10.5 20a1.5 1.5 0 0 0 3 0"/>',
  pyro: '<circle cx="12" cy="10" r="6.5"/><path d="M12 3.5v13M5.5 10h13M7.4 5.4l9.2 9.2M16.6 5.4l-9.2 9.2M8 21l4-4.5 4 4.5"/>',
  trap: '<path d="M2 20 12 4l10 16zM12 4v16M8 20l4-6 4 6"/>',
  farm: '<path d="M7 4c-3 2-4 6-3 10 1 3 3 5 5 6M17 4c3 2 4 6 3 10-1 3-3 5-5 6M6 8h2M5.5 12h2M16 8h2M16.5 12h2"/>',
  tech: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  comm: '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  mil: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6zM8 12l3 3 5-6"/>',
  rail: '<path d="M8 3 5 21M16 3l3 18M7.3 7h9.4M6.6 12h10.8M5.9 17h12.2"/>',
};
function cardLook(t, mini) {
  const U0 = Z.U[Z.baseOf(t)] || {},
    cat = U0.cat,
    ro = Z.roleOf(t);
  const rk =
    cat === 'trap'
      ? 'piege'
      : cat === 'wall'
        ? 'def'
        : cat === 'item'
          ? 'objet'
          : cat === 'post'
            ? 'poste'
            : cat === 'react'
              ? 'react'
              : ro === 'tank'
                ? 'tank'
                : ro === 'heal' || cat === 'help'
                  ? 'soin'
                  : 'dps';
  const cs =
    cat === 'wall' || cat === 'post'
      ? 'sq'
      : cat === 'trap'
        ? 'hex'
        : cat === 'item' || cat === 'react'
          ? 'dia'
          : 'rond';
  // v267 (option B d'Amine) : faction et rôle en un seul filigrane dans le parchemin : l'emblème de la bande,
  // avec le pictogramme du rôle en petit dans son coin (le rôle seul pour une carte sans bande)
  const f = Z.famOf(t),
    emb = f && BANDE_EMB[f] ? BANDE_EMB[f] : '',
    roleIc = ro && INKI[ro] ? INKI[ro] : '',
    svgWm = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,
    wm =
      emb || roleIc
        ? `<span class="cf-wm"${f ? ` title="${Z.FAM[f].n}"` : ''}>${svgWm(emb || roleIc)}${emb && roleIc ? `<i class="cf-wm-role">${svgWm(roleIc)}</i>` : ''}</span>`
        : '';
  const pts = n =>
    Array.from(
      { length: n },
      () =>
        `<i style="left:${(6 + Math.random() * 88).toFixed(0)}%;--d:${(3 + Math.random() * 3).toFixed(1)}s;--w:${(-Math.random() * 6).toFixed(1)}s;--dx:${(Math.random() * 12 - 6).toFixed(0)}cqw"></i>`,
    ).join('');
  const fx = mini || rk === 'tank' ? '' : pts(6);
  const holo = Z.edOf(t) === 'holo' ? '<span class="cf-foil"></span><span class="cf-spark"></span>' : '';
  const leg = rar(t) === 'leg' && !mini ? `<span class="cf-embers">${pts(8)}</span>` : '';
  return {
    // v286 : couleur du cadre selon le rôle, comme le fond des illustrations (DPS orange, Tank rouge, soutien vert…)
    cls: ` rk-${rk} cs-${cs} ck-${{ dps: 'shoot', tank: 'melee', soin: 'help', def: 'wall', poste: 'post', piege: 'trap', objet: 'item' }[rk] || 'react'}`,
    // v266 : reflet sur le métal du cadre (cf-met) et lumière de la scène (cf-lum, jour, nuit ou nuit rouge)
    html: `<span class="cf-tint"></span><span class="cf-fx">${fx}</span><span class="cf-rim"></span>${holo}${leg}<span class="cf-met"></span><span class="cf-lum"></span>`,
    wm,
  };
}
// v266 : bonus visibles : une pièce (coût, dégâts, soin, PV) meilleure que celle de la carte de base passe en vert
// avec une petite flèche ; elle grossit seulement la première fois qu'on voit ce bonus (la main est redessinée souvent).
const BONUS_VUS = new Set();
function bonusCoins(t, st, cost) {
  const out = {};
  try {
    if (!G) return out;
    const st0 = cardStats(Z.stat(null, t)),
      gain = (k, a, b) => {
        if (parseFloat(a) > parseFloat(b)) {
          const cle = t + k + a;
          out[k] = ' bonus' + (BONUS_VUS.has(cle) ? '' : ' bonus-new');
          BONUS_VUS.add(cle);
        }
      };
    if (st.atk != null && st0.atk != null) gain('atk', st.atk, st0.atk);
    if (st.heal && st0.heal) gain('heal', st.heal, st0.heal);
    if (st.hp && st0.hp) gain('hp', st.hp, st0.hp);
    const c0 = Z.cost(t);
    if (cost < c0) gain('cost', -cost, -c0);
  } catch (e) {}
  return out;
}
// v266 : carte nouvelle : obtenue mais jamais vue (ni dans la collection, ni posée) ; META.seenC garde les cartes déjà vues
function isNewCard(t) {
  try {
    return !!(META.seenC && !META.seenC.includes(t) && ownAll().includes(t));
  } catch (e) {
    return false;
  }
}
function markCardSeen(t) {
  try {
    if (!isNewCard(t)) return;
    META.seenC.push(t);
    saveMeta(META);
  } catch (e) {}
}
// v276 : mots-clés des murs (matière) et des tireurs qui grimpent sur un mur, avec leur explication
const KEYWORDS = {
  bois: [_t('Bois'), _t('prend feu (et brûle les zombies qui le frappent), se répare mieux')],
  metal: [_t('Métal'), _t('conduit le courant d’un Grillage électrifié à tous les murs de métal reliés')],
  pierre: [_t('Pierre'), _t('ne brûle pas, un Sapeur ne lui fait que 5 dégâts')],
  perch: [_t('Grimpe'), _t('peut monter sur un mur simple : +1 portée, le mur encaisse les coups au contact')],
  // v386 : pièges durables et techniciens
  tech: [
    _t('Technicien'),
    _t(
      'à l’aube, réarme 3 pièges bloqués ; les pièges s’émoussent moins vite et durent 1 nuit de plus (3 techniciens au plus)',
    ),
  ],
  piege: [
    _t('Durable'),
    _t(
      'reste posé : s’émousse à chaque zombie puis se bloque, réarmé à neuf à l’aube par un technicien (ou 1 énergie), cassé après quelques nuits',
    ),
  ],
};
const cardKeyword = t => {
  const B = Z.baseOf(t),
    k =
      Z.matOf(B) ||
      (Z.canPerch(B) ? 'perch' : null) ||
      ((Z.U[B] || {}).tech ? 'tech' : null) ||
      (Z.trapKind(B) ? 'piege' : null);
  return k ? KEYWORDS[k] : null;
};
// v429 : ce que la carte déclenche sur les surfaces (essence, huile, eau, gaz, fumée)
const COMBO_TXT = {
  feu: _t('allume l’essence, l’huile, le gaz et la fumée'),
  courant: _t('électrocute les zombies dans l’eau'),
  explosion: _t('fait sauter le gaz, embrase l’essence et l’huile'),
  poussee: _t('fait glisser les zombies sur l’huile'),
  gel: _t('brise les zombies gelés au gros coup suivant'),
  curee: _t('mord +2 les zombies qui saignent'),
  sang: _t('laisse du sang : les chiens y mordent +2'),
  ferraille: _t('reliée à un Grillage électrifié, elle électrocute'),
  volts: _t('met le courant dans l’eau qui touche un Grillage'),
};
const comboText = t => {
  const g = Z.comboTags(Z.baseOf(t)).filter(k => k !== 'gel');
  return g.length ? _t('Combo') + ' : ' + g.map(k => COMBO_TXT[k]).join(', ') : '';
};
// v452 (nuit épurée) : une couleur par élément, la même sur la carte, au sol et dans l'effet du combo
const ELEM_COULEUR = {
  feu: '#ff8a2a',
  explosion: '#ff8a2a',
  essence: '#ff8a2a',
  huile: '#e0b84a',
  poussee: '#e0b84a',
  eau: '#4aa8ff',
  courant: '#4aa8ff',
  volts: '#4aa8ff',
  ferraille: '#4aa8ff',
  gaz: '#9ad94a',
  fumee: '#9ad94a',
  gel: '#bfe8ff',
  curee: '#e5484d',
  sang: '#e5484d',
};
// la surface que pose la carte (essence, huile, eau, gaz, fumée), sinon null
function surfaceDe(t) {
  const D = Z.U[Z.baseOf(t)] || {};
  return D.oil ? 'huile' : D.fuel ? 'essence' : D.wet ? 'eau' : D.gas ? 'gaz' : D.smoke ? 'fumee' : null;
}
// l'élément de la carte pour sa pastille : la surface qu'elle pose, sinon ce qu'elle déclenche
function elemDe(t) {
  return surfaceDe(t) || Z.comboTags(Z.baseOf(t))[0] || null;
}
// v452 : ce que chaque élément déclenche, pour le halo du jour (cases qui feraient un combo avec la carte tenue)
const ELEM_CIBLES = {
  feu: ['essence', 'huile', 'gaz', 'fumee'],
  explosion: ['gaz', 'essence', 'huile'],
  courant: ['eau'],
  volts: ['eau'],
  poussee: ['huile'],
};
// les cases du plateau dont la carte ferait un combo avec la carte t (dans les deux sens)
function casesCombo(t) {
  const tags = Z.comboTags(Z.baseOf(t)),
    cibles = new Set(tags.flatMap(g => ELEM_CIBLES[g] || [])),
    surf = surfaceDe(t),
    out = [];
  G.grid.forEach((u, i) => {
    if (!u || i === Z.C) return;
    const s2 = surfaceDe(u.t);
    if ((s2 && cibles.has(s2)) || (surf && Z.comboTags(Z.baseOf(u.t)).some(g => (ELEM_CIBLES[g] || []).includes(surf))))
      out.push(i);
  });
  return out;
}
const comboLine = t => (comboText(t) ? ` <b class="cf-combo">${comboText(t)}</b>.` : '');
// la ligne d'explication d'un mot-clé, pour la fiche et l'aide
const keywordLine = t => {
  const kw = cardKeyword(t);
  return kw ? ` <b>${kw[0]}</b> : ${kw[1]}.` : '';
};
function cardFace(t, o = {}) {
  const E = Z.edOf(t),
    B = Z.baseOf(t),
    U0 = Z.U[t],
    D = o.base ? (E ? Z.stat(null, t) : U0) : Z.stat(G, t),
    r = rar(t),
    st = cardStats(D),
    ro = Z.roleOf(t),
    u = artUrl(B, o.big),
    cost = o.cost ?? (o.base ? Z.cost(t) : Z.costOf(G, t)),
    look = cardLook(t, o.mini),
    bonus = o.base ? {} : bonusCoins(t, st, cost);
  const atk =
    st.atk != null
      ? `<span class="cf-atk${bonus.atk || ''}" title="${_t('Dégâts')}">${ink('atk')}<b>${st.atk}</b></span>`
      : st.heal
        ? `<span class="cf-atk heal${bonus.heal || ''}" title="${_t('Soin')}">${ink('heal')}<b>+${st.heal}</b></span>`
        : '';
  // v249 : les PV d'un tank sont dans un bouclier, pour le reconnaître d'un coup d'œil
  const hp = !st.hp
    ? ''
    : ro === 'tank'
      ? `<span class="cf-hp shield${bonus.hp || ''}" title="PV">${SHIELD_SVG}<b>${st.hp}</b></span>`
      : `<span class="cf-hp${bonus.hp || ''}" title="PV"><b>${st.hp}</b></span>`;
  const neuf = !o.base && isNewCard(t);
  // texte de la carte : pour un chef, la faction est déjà indiquée par le pictogramme, on raccourcit
  const txt = U0.chief
    ? U0.d
        .replace(/^Che(?:f|ffe) d[^:]*: /, '')
        .replace(/\. (?:Les?|La) [^.]* gagne(?:nt)? un palier$/, _t('. Faction : +1 palier'))
    : U0.d;
  const combo = comboText(t);
  return `<span class="cf r-${r}${look.cls}${combo ? ' combo' : ''}${neuf ? ' neuf' : ''}${o.mini ? ' mini' : ''}${D.up ? ' up' : ''}${o.gold ? ' gold' : ''}${E ? ' ed ed-' + E : ''}">${o.gold ? _t`<span class="cf-stars" title="Fusionnée">${'★'.repeat(o.gold)}</span>` : ''}
  <span class="cf-art"${u ? ` style="background-image:url('${u}')"` : ''}>${u ? '' : svg(B)}</span><span class="cf-vig"></span>${look.html}${u && popUrl(B) ? `<span class="cf-pop" style="background-image:url('${popUrl(B, o.big)}')"></span>` : ''}${E ? `<span class="cf-ed"></span><span class="cf-edb">${Z.EDS[E].n}</span>` : ''}
  ${r !== 'com' ? `<span class="cf-rar" title="${Z.RARITY[r].n}"></span>` : ''}<span class="cf-cost${bonus.cost || ''}">${cost}</span>${o.mini && elemDe(t) ? `<span class="cf-el" style="--k:${ELEM_COULEUR[elemDe(t)]}"></span>` : ''}${neuf ? `<span class="cf-neuf">${_t('Nouveau')}</span>` : ''}
  ${look.wm}<span class="cf-name">${D.n}</span>
  ${o.mini ? (atk || hp ? `<span class="cf-txt"><span>${txt}</span></span>` : `<span class="cf-v">${o.v || (U0.react ? _t('Nuit') : U0.v)}</span>`) + (o.tag ? `<span class="cf-tag">${o.tag}</span>` : '') : `<span class="cf-rule"></span><span class="cf-txt${txt.length + combo.length > 80 ? ' xlong' : txt.length + combo.length > 55 ? ' long' : ''}"><span>${txt}${cardKeyword(t) ? `. <b class="cf-kw">${cardKeyword(t)[0]}</b>` : ''}${combo ? `. <b class="cf-combo">${combo}</b>` : ''}${D.rng > 1 && !/portée|range/i.test(U0.d) ? _t`. <b>Portée ${D.rng}</b>` : ''}${E ? `. <b class="cf-edt">${Z.EDS[E].d}</b>` : ''}</span></span>`}
  <span class="cf-foot">${atk || '<span></span>'}<span class="cf-marks">${o.mini ? '' : `<em>${CATL[U0.cat] || ''}</em>`}</span>${hp || '<span></span>'}</span></span>`;
}
const art = t => {
  t = Z.baseOf(t);
  const u = Z.U[t] && artUrl(t);
  return u ? `<span class="art" style="background-image:url('${u}')"></span>` : svg(t);
};
const cc = t => `var(--k-${Z.U[t].cat})`;
// à changer à chaque mise en ligne : permet de vérifier sur le téléphone qu'on a la dernière version
const VERSION = 'v458 · 21/12';
// Police des chiffres et étiquettes dessinés sur la carte (même que les boutons : Oswald)
const FONT_CHIFFRE = '"Oswald", "Arial Narrow", sans-serif';
/* démo publique (v153) : DEMO_BUILD passe à true seulement dans la copie envoyée sur la page itch.io de la démo
   (.github/workflows/itch.yml). « ?demo » dans l'adresse l'active aussi, pour essayer. Règles : Z.setDemo (engine.js). */
var DEMO_BUILD = false;
const DEMO = DEMO_BUILD || /[?&]demo\b/.test(location.search);
try {
  Z.setDemo(DEMO);
} catch (e) {}
const STEAM_URL = ''; // page Steam (liste de souhaits) : à remplir quand elle est en ligne, le bouton apparaît alors
/* mise à jour automatique : version.txt (à la racine) contient le numéro de la dernière version publiée.
   Si la page chargée est plus ancienne (cache du site ou du téléphone), on la recharge avec une adresse neuve,
   ce qui contourne les deux caches. Une seule tentative par version, pour ne jamais boucler. */
(() => {
  try {
    if (location.protocol === 'file:' || navigator.onLine === false) return;
    const cur = VERSION.split(' ')[0];
    fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })
      .then(r => (r.ok ? r.text() : ''))
      .then(t => {
        const v = (t || '').trim();
        if (!/^v\d+$/.test(v) || v === cur) return;
        const k = 'abri-upd-' + v;
        try {
          if (sessionStorage.getItem(k)) return;
          sessionStorage.setItem(k, '1');
        } catch (e) {}
        location.replace(location.pathname + '?v=' + v.slice(1) + location.hash);
      })
      .catch(() => {});
  } catch (e) {}
})();
// v139 : jeu jouable sans internet une fois chargé (sw.js), seulement en ligne (pas en fichier local)
try {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
} catch (e) {}
// options du joueur (enregistrées sur l'appareil)
const OPT = (() => {
  const d = {
    sfx: 1,
    mus: 1,
    speed: 1,
    shake: 1,
    vib: 1,
    text: 0,
    eco: 0,
    all: 0,
    back: '',
    shelter: '',
    cur: 'a',
    lang: LANG,
    art: 1,
  };
  try {
    return Object.assign(d, JSON.parse(localStorage.getItem('abri-opts')) || {}, { art: 1 }); // v246 : style artiste toujours actif
  } catch (e) {
    return d;
  }
})();
function saveOpt() {
  try {
    localStorage.setItem('abri-opts', JSON.stringify(OPT));
  } catch (e) {}
}
// style artiste : la liste des images est connue dès le lancement (src/art-liste.js) ; ART_READY reste pour l'écran de chargement (game-load.js)
const ART_READY = Promise.resolve();
applyArt();
function applyOpt() {
  try {
    SFX.setVol(OPT.sfx, OPT.mus);
    SFX.setMaxVoices(OPT.eco ? 5 : 10);
  } catch (e) {}
  document.documentElement.classList.toggle('bigtext', !!OPT.text);
  document.documentElement.classList.toggle('eco', !!OPT.eco);
  document.documentElement.classList.toggle('goldback', OPT.back === 'gold');
  if (typeof fit === 'function' && cv) {
    fit.w0 = 0;
  }
  document.documentElement.lang = OPT.lang;
  applyCur();
}
// curseurs PC (souris seulement) : a Survivant, b Rouille, c Zombie, sys = curseur du système. Point actif [x,y] de chaque image 32 px.
const CUR_HS = {
  a: { n: [1, 1], c: [12, 0], i: [1, 2], g: [16, 16] },
  b: { n: [1, 1], c: [13, 0], i: [1, 1], g: [16, 16] },
  c: { n: [1, 1], c: [11, 0], i: [1, 1], g: [16, 16] },
};
function applyCur() {
  try {
    const r = document.documentElement,
      s = OPT.cur || 'a',
      on = CUR_HS[s] && matchMedia('(pointer: fine)').matches;
    r.classList.toggle('cur', !!on);
    if (!on) return;
    const N = { n: 'normal', c: 'clic', i: 'interdit', g: 'glisser' },
      F = { n: 'default', c: 'pointer', i: 'not-allowed', g: 'grabbing' };
    for (const k in N) {
      const h = CUR_HS[s][k];
      r.style.setProperty(
        '--cu-' + k,
        `url("${new URL(`assets/cursors/${s}-${N[k]}.png`, location.href).href}") ${h[0]} ${h[1]}, ${F[k]}`,
      );
    }
  } catch (e) {}
}
// plein écran (option et touche F) : passe par le bouton #fs (game-menu.js)
function toggleFs(on) {
  const b = document.getElementById('fs'),
    cur = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (b && !b.hidden && (on === undefined || on !== cur)) b.click();
}
const TICK = 650;
// v-nuit fluide (Amine) : jamais de ralenti ni de gel pendant la nuit, le rythme ne casse pas
let SPEED = 1;
const tickMs = () => TICK / SPEED;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// v381 : les gestes des personnages 3D sont joués 1,4 fois plus vite (choix d'Amine après essai, plus vivant)
const VITE_3D = 1.4;
const wait = ms => new Promise(r => setTimeout(r, ms));
// v139 : pause du joueur (menu) ; RUN change quand on abandonne la nuit en cours, ce qui arrête sa boucle
let USERP = false,
  RUN = 0;
const pauseQ = [];
const nwait = async ms => {
  await wait(ms);
  while (USERP) await new Promise(r => pauseQ.push(r));
};
function unpause() {
  USERP = false;
  pauseQ.splice(0).forEach(f => f());
}
const $ = s => document.querySelector(s);
// hasard de la partie, à graine : la graine est sauvegardée, et le défi quotidien utilise la même pour tout le monde.
// Les effets visuels (particules, sang…) gardent Math.random.
let RS = 1;
function R() {
  RS = (RS * 16807) % 2147483647;
  return (RS - 1) / 2147483646;
}
const seedFrom = str => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (Math.abs(h) % 2147483646) + 1;
};
const shuffle = a => Z.shuffle(a, R);
const plural = (n, s, p) => n + ' ' + (n > 1 || (n === 0 && LANG !== 'fr') ? p : s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ZN = {
  walk: [_t('rôdeur'), _t('rôdeurs')],
  run: [_t('coureur'), _t('coureurs')],
  fat: [_t('gonflé'), _t('gonflés')],
  zdog: [_t('chien zombie'), _t('chiens zombies')],
  crawl: [_t('rampant'), _t('rampants')],
  spit: [_t('cracheur'), _t('cracheurs')],
  armor: [_t('blindé'), _t('blindés')],
  howl: [_t('hurleur'), _t('hurleurs')],
  sap: [_t('sapeur'), _t('sapeurs')],
  boss: [_t('Colosse'), _t('Colosses')],
  mere: [_t('Mère'), _t('Mères')],
  zero: [_t('Patient Zéro'), _t('Patients Zéro')],
};
// v128 : le boss qui mène la nuit (Colosse, Mère, Patient Zéro)
const bossName = n =>
  ({ boss: _t('le Colosse'), mere: _t('la Mère'), zero: _t('le Patient Zéro') })[Z.leadBoss(n)] || _t('le Colosse');
const capF = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- state ---------- */
let S, G;
/* ---------- progression entre les parties (localStorage) ---------- */
// v389 : retire d'un deck les exemplaires en trop (les postes sont devenus uniques)
function trimCopies(deck) {
  const n = {};
  return deck.filter(t => {
    const b = Z.baseOf(t);
    n[b] = (n[b] || 0) + 1;
    return n[b] <= Z.copyMax(b);
  });
}
function loadMeta() {
  let m = {};
  try {
    m = JSON.parse(localStorage.getItem('abri-meta')) || {};
  } catch (e) {}
  if (m.cards) m.cards = m.cards.filter(t => Z.U[t]);
  // v418 : les cartes de départ ajoutées après coup (Bouche d'incendie) rejoignent les collections existantes
  if (m.cards && m.cards.length) Z.STARTER_CARDS.forEach(t => m.cards.includes(t) || m.cards.push(t));
  if (m.eds) m.eds = m.eds.filter(t => Z.U[t] && Z.edOf(t));
  if (m.decks)
    for (const k in m.decks) if (Array.isArray(m.decks[k])) m.decks[k] = trimCopies(m.decks[k].filter(t => Z.U[t]));
  if (!m.best) {
    try {
      m.best = +localStorage.getItem('abri-best-nuits') || 0;
    } catch (e) {}
  }
  m.best = m.best || 0;
  m.total = m.total || m.best || 0;
  m.runs = m.runs || 0;
  return m;
}
var TEST = false,
  TEST_N = 1,
  TEST_P = true; // mode test : rien n'est enregistré (record, points, succès, sauvegarde)
function endTest() {
  if (!TEST) return;
  TEST = false;
  META = loadMeta();
}
function saveMeta(m) {
  if (TEST) return;
  try {
    localStorage.setItem('abri-meta', JSON.stringify(m));
  } catch (e) {}
}
/* v128 : succès. Débloqués pour toujours (META.ach), annoncés par un bandeau, listés dans une page depuis l'accueil et les statistiques.
   Ils ne changent pas les règles : ce sont des objectifs pour guider le joueur (et préparer ceux de Steam). */
const ACH = [
  ['n5', 'spark', _t('Premiers pas'), _t('Tenir 5 nuits.')],
  ['n10', 'spark', _t('Le cap des dix'), _t('Tenir 10 nuits.')],
  ['n20', 'spark', _t('Vétéran'), _t('Tenir 20 nuits.')],
  ['win', 'trophy', _t('Les secours sont là'), _t('Gagner une partie : tenir 30 nuits.')],
  ['m5', 'trophy', _t('Souche instable'), _t('Gagner en Mutation 5.')],
  ['m10', 'trophy', _t('Dernière souche'), _t('Gagner en Mutation 10.')],
  ['n40', 'moon', _t('Gardien de la vallée'), _t('Rester après la victoire et tenir 40 nuits.')],
  ['daily', 'medal', _t('Défi relevé'), _t('Finir un défi du jour.')],
  ['colosse', 'skull', _t('Abattre le Colosse'), _t('Tuer le Colosse.')],
  ['mere', 'skull', _t('Matricide'), _t('Tuer la Mère.')],
  ['zero', 'skull', _t('Fin de l’épidémie'), _t('Tuer le Patient Zéro.')],
  ['ammo', 'skull', _t('Gros calibre'), _t('Achever un boss avec un Obus anti-Colosse.')],
  ['bossclean', 'vest', _t('Pas une égratignure'), _t('Finir une nuit de boss sans que l’abri perde de PV.')],
  ['carnage', 'drop', _t('Carnage'), _t('Tuer 5 zombies d’un coup.')],
  ['night50', 'drop', _t('Marée noire'), _t('Tuer 50 zombies en une seule nuit.')],
  ['k100', 'drop', _t('Cent de plus'), _t('Tuer 100 zombies au total.')],
  ['k1000', 'drop', _t('Mille morts'), _t('Tuer 1 000 zombies au total.')],
  ['hero', 'medal', _t('Légende vivante'), _t('Un survivant tue 100 zombies dans la même partie.')],
  ['nolos', 'heart', _t('Personne ne reste derrière'), _t('Tenir 10 nuits sans perdre ni blesser un survivant.')],
  ['fuse', 'star', _t('Ensemble'), _t('Réussir une fusion.')],
  ['fuse2', 'star', _t('Élite'), _t('Obtenir une unité ★★.')],
  ['evo', 'star', _t('Évolution'), _t('Découvrir une évolution secrète.')],
  ['evoall', 'star', _t('Naturaliste'), _t('Découvrir les 10 évolutions secrètes.')],
  ['chief', 'medal', _t('Le chef est là'), _t('Poser un chef de faction.')],
  ['fam5', 'medal', _t('Équipe complète'), _t('Avoir 5 survivants de la même faction.')],
  ['relic5', 'gift', _t('Collectionneur'), _t('Avoir 5 reliques dans une partie.')],
  ['rich', 'post', _t('Ferrailleur'), _t('Avoir 50 ferraille en même temps.')],
  ['coll', 'card', _t('Tout le paquet'), _t('Débloquer toutes les cartes de la collection.')],
];
const ACHQ = [];
let achEl = null,
  achT = 0;
function ach(id) {
  try {
    META.ach = META.ach || {};
    if (META.ach[id]) return;
    const a = ACH.find(x => x[0] === id);
    if (!a) return;
    META.ach[id] = Date.now();
    saveMeta(META);
    ACHQ.push(a);
    showAch();
  } catch (e) {}
}
// showAch lance aussi les ajouts inscrits par avant('showAch', …) et apres('showAch', …)
function showAch() {
  return avecAjouts('showAch', showAchBase, this, arguments);
}
function showAchBase() {
  if (achEl && !achEl.hidden) return;
  const a = ACHQ.shift();
  if (!a) return;
  if (!achEl) {
    achEl = document.createElement('div');
    achEl.className = 'achtoast';
    achEl.setAttribute('role', 'status');
    document.body.appendChild(achEl);
    achEl.addEventListener('click', () => {
      achEl.hidden = true;
      clearTimeout(achT);
      setTimeout(showAch, 200);
    });
  }
  achEl.innerHTML = _t`<span class="ach-ic">${ii(a[1])}</span><span><small>${a[4] || _t('Succès débloqué')}</small><b>${a[2]}</b><em>${a[3]}</em></span>`;
  achEl.hidden = false;
  try {
    SFX.play('relic', 0.5);
  } catch (e) {}
  vib(80);
  clearTimeout(achT);
  achT = setTimeout(() => {
    achEl.hidden = true;
    setTimeout(showAch, 300);
  }, 3800);
}
/* v181 : cartes spéciales (éditions). META.eds : spéciales gagnées (« butch~dor »…) ; META.edp : progression (victimes, convalescences) ;
   META.edMiss : parties finies sans spéciale tirée (garantie à 10). Pas de spéciale ni de progression en défi du jour, en démo ni en mode test. */
const ownAll = () => META.cards.concat(META.eds || []);
// liste avec, juste après chaque carte, ses spéciales gagnées (les autres restent cachées)
const withEds = ts => ts.flatMap(t => [t, ...Z.edCards(t).filter(v => (META.eds || []).includes(v))]);
// une carte peut-elle entrer dans le deck ? (limite partagée avec ses spéciales, 1 spéciale par carte, ED_MAX spéciales)
function deckCanAdd(d, v) {
  if (d.length >= Z.DECK_MAX || !ownAll().includes(v)) return false;
  const b = Z.baseOf(v);
  if (d.filter(t => Z.baseOf(t) === b).length >= Z.copyMax(b)) return false;
  if (Z.edOf(v) && (d.some(t => Z.edOf(t) && Z.baseOf(t) === b) || d.filter(t => Z.edOf(t)).length >= Z.ED_MAX))
    return false;
  return true;
}
// v368 : le deck du mode Survie (seul mode) pour un emplacement : 12 titulaires et les cartes bannies ; les autres vont à l'aube
function svDeck(slot = META.slot) {
  META.sv = META.sv || [];
  let d = META.sv[slot];
  if (!d || !Array.isArray(d.tit) || !Array.isArray(d.ban))
    d = META.sv[slot] = { tit: Z.svDefault(META.decks[slot] || Z.STARTER_DECK, META.cards), ban: [] };
  const own = Z.svOwned(META.cards);
  d.tit = d.tit.filter(t => own.includes(t));
  d.ban = d.ban.filter(t => own.includes(t) && !d.tit.includes(t));
  return d;
}
const svState = (d, t) => (d.tit.includes(t) ? 'tit' : d.ban.includes(t) ? 'ban' : 'aube');
const svDeckError = (slot = META.slot) => {
  const d = svDeck(slot);
  return Z.svError(META.cards, d.tit, d.ban);
};
const edName = t => {
  const b = Z.baseOf(t),
    e = Z.edOf(t);
  return e ? Z.U[b].n + ' · ' + Z.EDS[e].n : Z.U[t].n;
};
const edOn = () => !(G && (G.daily || G.oneNight || G.tuto)) && !(Z.isDemo && Z.isDemo()) && !TEST;
// v438 (Amine) : en mode Survie, une spéciale gagnée remplace automatiquement sa carte normale (titulaire ou carte de
// l'aube), ED_MAX au plus par partie et une seule par carte ; la plus forte édition possédée passe d'abord.
// v440 (Amine) : une seule Fantôme à la fois dans le deck (une seule compte hors limite sur le plateau) ; les autres
// cartes prennent leur édition suivante. Si la Fantôme est jetée, une nouvelle peut revenir à l'aube.
const ED_ORDRE = ['fan', 'dor', 'arm', 'sang', 'holo'];
function edSwap(t, deck) {
  if (!edOn() || !Z.U[t]) return t;
  const base = Z.baseOf(t),
    eds = META.eds || [],
    specs = deck.filter(v => Z.edOf(v)),
    fantomePrise = specs.some(v => Z.edOf(v) === 'fan');
  if (Z.edOf(t) && !(Z.edOf(t) === 'fan' && fantomePrise)) return t;
  if (specs.length >= Z.ED_MAX || specs.some(v => Z.baseOf(v) === base)) return base;
  const e = ED_ORDRE.find(e => !(e === 'fan' && fantomePrise) && eds.includes(base + '~' + e));
  return e ? base + '~' + e : base;
}
// toute une liste (deck de départ) : chaque carte voit les spéciales déjà prises avant elle
const edSwapAll = ts => ts.reduce((d, t) => (d.push(edSwap(t, d)), d), []);
function edGain(t) {
  const E = (META.eds = META.eds || []);
  if (!Z.U[t] || E.includes(t)) return false;
  E.push(t);
  ACHQ.push([t, 'trophy', edName(t), Z.EDS[Z.edOf(t)].d, _t('Carte spéciale gagnée')]);
  showAch();
  return true;
}
// à l'aube (ok = nuit survécue) : les victimes comptent toujours, les convalescences et les nuits d'affilée seulement si la nuit est tenue
function edCommit(ok) {
  if (!G) return;
  if (edOn()) {
    const P = (META.edp = META.edp || {}),
      K = (P.k = P.k || {}),
      O = (P.ko = P.ko || {});
    let ch = 0;
    for (const t in G.edK || {}) {
      K[t] = (K[t] || 0) + G.edK[t];
      ch = 1;
      if (K[t] >= Z.ED_GOAL.dor && Z.edOk(t, 'dor')) edGain(t + '~dor');
    }
    if (ok) {
      for (const t in G.edKO || {}) {
        O[t] = (O[t] || 0) + G.edKO[t];
        ch = 1;
        if (O[t] >= Z.ED_GOAL.sang && Z.edOk(t, 'sang')) edGain(t + '~sang');
      }
      (G.edArm || []).forEach(t => {
        if (edGain(t + '~arm')) ch = 1;
      });
    }
    if (ch) saveMeta(META);
  }
  G.edK = {};
  G.edKO = {};
  G.edArm = [];
}
// fin de partie : 1 % de chance par nuit survécue d'obtenir une Fantôme ou une Holographique, sur une unité jouée ; garantie après 10 parties sans.
// La carte tirée prend la place d'une des 3 cartes de l'écran de récompense (META.gift.ed) ; elle est gagnée si le joueur la choisit.
function edDrop(nights) {
  if (!edOn() || !G) return null;
  const E = (META.eds = META.eds || []);
  const pool = (G.pl || []).flatMap(b =>
    ['fan', 'holo'].filter(e => Z.edOk(b, e) && !E.includes(b + '~' + e)).map(e => b + '~' + e),
  );
  if (!pool.length) return null;
  const miss = META.edMiss || 0;
  if (miss < 10 && Math.random() >= Math.min(1, Math.max(0, nights) * 0.01)) {
    META.edMiss = miss + 1;
    saveMeta(META);
    return null;
  }
  const t = pool[Math.floor(Math.random() * pool.length)];
  META.edMiss = 0;
  const g = META.gift || (META.gift = { c: [], n: 1, got: [], up: [] });
  if (g.ed == null) {
    const k = g.c.length >= 3 ? Math.floor(Math.random() * g.c.length) : g.c.length;
    g.c[k] = t;
    g.ed = k;
    g.n = Math.max(1, Math.min(g.n, g.c.length));
  }
  saveMeta(META);
  return t;
}
// vérifications à l'aube, à la fin d'une partie, et après une pose
function achCheck() {
  try {
    if (!G) return;
    const n = G.won ? G.night : G.night - (S.busy ? 0 : 0);
    const nights = G.shelter > 0 ? G.night : G.night - 1;
    if (nights >= 5) ach('n5');
    if (nights >= 10) ach('n10');
    if (nights >= 20) ach('n20');
    if (G.won && nights >= 40) ach('n40');
    const tot = (META.kills || 0) + (G.kills || 0);
    if (tot >= 100) ach('k100');
    if (tot >= 1000) ach('k1000');
    if (G.grid.concat(G.bench || []).some(u => u && (u.kills || 0) >= 100)) ach('hero');
    if (G.grid.some(u => u && (u.gold || 0) >= 2)) ach('fuse2');
    if (G.grid.some(u => u && u.t.startsWith('chief_'))) ach('chief');
    const fc = Z.famCounts(G);
    if (Object.values(fc).some(v => v >= 5)) ach('fam5');
    if ((G.relics || []).length >= 5) ach('relic5');
    if ((G.scrap || 0) >= 50) ach('rich');
    if ((META.evo || []).filter(k => Z.EVO[k]).length >= 1) ach('evo');
    if ((META.evo || []).filter(k => Z.EVO[k]).length >= Z.EVO_KEYS.length) ach('evoall');
    if (Z.KEYS.filter(t => Z.U[t].vic == null).every(t => META.cards.includes(t))) ach('coll');
    defiCheck();
  } catch (e) {}
}
// v421 : défis de déblocage. Une carte dont le défi est réussi rejoint la collection, avec le même bandeau qu'un succès
function defiCheck(nightKills) {
  try {
    if (!G || G.daily || TEST || !META.cards) return;
    const extra = { coup: G.coupMax || 0, nuit: nightKills || 0, boss: G.bossTue || 0 };
    Z.defisReussis(G, META.cards, extra).forEach(t => {
      META.cards.push(t);
      ACHQ.push(['defi', 'unlock', Z.U[t].n, Z.DEFIS[t][3], _t('Carte débloquée')]);
    });
    saveMeta(META);
    showAch();
  } catch (e) {}
}
// après une nuit : succès liés à la nuit qui vient de finir
function achNight(kills) {
  try {
    defiCheck(kills);
    if (kills >= 50) ach('night50');
    if (Z.bigNight(G) && G.shelter > 0 && !((G.mtN || {})['t:x_shelter'] || {}).tak) ach('bossclean');
    if (G.night >= 10 && G.shelter > 0 && !(G.mtD || []).length) ach('nolos');
    achCheck();
  } catch (e) {}
}
function achScreen(back) {
  const got = META.ach || {},
    n = ACH.filter(a => got[a[0]]).length,
    pc = Math.round((n / ACH.length) * 100);
  const tile = (v, l) => `<div class="stile"><b>${v}</b><span>${l}</span></div>`,
    row = a =>
      `<div class="achi${got[a[0]] ? ' on' : ''}"><span class="ach-ic">${got[a[0]] ? ii(a[1]) : ii('lock')}</span><span><b>${a[2]}</b><em>${a[3]}</em></span></div>`;
  const on = ACH.filter(a => got[a[0]]),
    off = ACH.filter(a => !got[a[0]]);
  show(_t`<h2 class="pw">Succès</h2><div class="stiles">${tile(n, _t('obtenus'))}${tile(ACH.length - n, _t('à obtenir'))}${tile(pc + ' %', _t('complété'))}</div><div class="achbar"><i style="width:${pc}%"></i></div>
  ${on.length ? _t`<h3>Obtenus</h3><div class="achs">${on.map(row).join('')}</div>` : ''}${off.length ? _t`<h3>À obtenir</h3><div class="achs">${off.map(row).join('')}</div>` : ''}
  <button type="button" class="go" data-a="${back || 'title'}">Retour</button>`);
}
let META = loadMeta();
// tutoriel de la première partie : une bulle d'aide par étape (0 à 4 ; 5 = terminé)
let TUTO = 5;
try {
  TUTO = +(localStorage.getItem('abri-tuto') ?? (META.runs || META.best ? 5 : 0));
} catch (e) {}
function tuto(n) {
  if (TUTO === n) {
    TUTO = n + 1;
    try {
      localStorage.setItem('abri-tuto', TUTO);
    } catch (e) {}
  }
}
/* tutoriel guidé (v163, revu en v164 avec Amine) : la toute première partie (G.tuto) suit 4 journées guidées, puis la nuit rouge sans aide.
   La maison devient un fortin à une seule porte, au nord : la horde arrive par les 4 routes et fait le tour jusqu'à elle.
   Jour 1 : Fend-la-Bûche au nord de la maison, Planches clouées sur 4 cases (ouest, est et sud de la maison, et devant Fend-la-Bûche) : il est frappé.
   Jour 2 : Boîte à pharmacie sur Fend-la-Bûche, Fend-la-Bûche décalé à gauche, planches de devant déplacées à droite, L’Hercule dans la porte.
   Jour 3 (v452, demande d’Amine : un combo de cartes) : Chien moqueur devant L’Hercule, ils évoluent en Grand Numéro ✦ ;
   Miss One-Colt derrière lui.
   Jour 4 : planches de droite avancées (elles protègent Miss One-Colt), Miss One-Colt décalée à droite, Sœur Bicyclette derrière le Grand Numéro : Escouade ;
   puis Casque et plaques sur le Grand Numéro (au jour 3, l'énergie ne suffit pas).
   Jour 5 : nuit rouge. Flaque d’essence guidée devant le Grand Numéro, le reste est libre (en gardant l’énergie de L’Ananas) ;
   la nuit, dès que des zombies marchent dans l’essence, le guide demande de lancer L’Ananas sur la flaque (Embrasement).
   Les nuits du tutoriel sont réglées dans le moteur (Z.tutoOn).
   Pendant les jours guidés, seule l'action demandée est possible et seules les cases qui brillent l'acceptent. */
const TUTO_DECK = [...Z.STARTER_DECK, 'kit', 'cop', 'fire', 'gear'];
const TUTO_HAND = [[], ['axe', 'bar'], ['kit', 'cop'], ['dog', 'gun'], ['med', 'gear'], ['fire', 'grenade']]; // cartes garanties en main chaque jour
const TUTO_PICK = [null, 'cop', 'gun', 'med']; // carte conseillée à l'aube des nuits 1 à 3
const T9 = i => {
    const o = (Z.N - 9) / 2;
    return (Math.floor(i / 9) + o) * Z.N + (i % 9) + o;
  },
  TUTO_FLAQUE = [T9(12), T9(13), T9(14), T9(4)]; // l'essence du jour 5 : devant le Grand Numéro et sur la route du nord
const tutoDay = () => (G && G.tuto && !G.test && !G.daily && G.night <= Z.TUTO_N ? G.night : 0);
const posOf = t => G.grid.findIndex(u => u && u.t === t);
// essence encore prête à s'embraser (ni en feu, ni déjà brûlée)
const flaqueIntacte = i => {
  const u = G.grid[i];
  return !!u && u.t === 'fire' && !u.blaze && !(u.litT > 0) && u.burntN !== G.night;
};
let tutoBoomNuit = 0; // la nuit où le guide de L'Ananas s'est montré (il reste affiché ensuite, même si les zombies bougent)
// nuit 5 du tutoriel : dès que des zombies marchent dans l'essence, lancer L'Ananas sur la flaque
function guideNuitFlaque() {
  if (S.pause || !S.hand.includes('grenade') || !Z.canPay(G, 'grenade')) return null;
  const flaque = G.grid.map((u, i) => (flaqueIntacte(i) ? i : -1)).filter(i => i >= 0);
  if (!flaque.length) return null;
  if (tutoBoomNuit !== G.night) {
    if (!G.z.some(o => o.hp > 0 && flaque.includes(o.pos))) return null;
    tutoBoomNuit = G.night;
  }
  return selCard() === 'grenade'
    ? {
        lock: 'grenade',
        cells: flaque,
        on: 1,
        txt: _t('Lance-la sur la flaque qui brille !'),
      }
    : {
        lock: 'grenade',
        card: 'grenade',
        to: flaque,
        txt: _t('Zombies dans l’essence ! Touche L’Ananas.'),
      };
}
/* nuit rouge du tutoriel (v455, Amine : le joueur doit toujours pouvoir lancer L'Ananas sur l'essence) :
   de jour comme de nuit, une carte n'est pas jouable si elle prend l'énergie gardée pour L'Ananas ;
   la nuit, L'Ananas elle-même attend que le guide la demande (zombies dans l'essence) */
function tutoGardeAnanas(t) {
  if (tutoDay() !== Z.TUTO_N || !S.hand.includes('grenade')) return false;
  if (t === 'grenade') return S.busy && !guideStep();
  return Z.costOf(G, t) > G.energy - Z.costOf(G, 'grenade');
}
function guideStep() {
  const d = tutoDay();
  if (d === Z.TUTO_N && S.busy && !S.dawnWait) return guideNuitFlaque();
  if (!d || d > Z.TUTO_N || S.busy || S.pause || S.dawnWait) return null;
  const at = (i, t) => !!G.grid[i] && G.grid[i].t === t,
    inH = t => S.hand.includes(t) || (S.used || []).includes(t),
    sel = selCard();
  const ask = (t, cells, pick, put, on) =>
    sel === t ? { lock: t, cells, on, txt: put } : { lock: t, card: t, to: cells, txt: pick };
  // déplacement guidé : toucher l'unité, puis la case qui brille
  const mv = (a, b, t, pick) =>
    at(a, t) && !G.grid[b]
      ? S.moveFrom === a
        ? { from: a, cells: [b], txt: _t('Touche la case qui brille.') }
        : { from: a, cells: [a], on: 1, txt: pick }
      : null;
  const go = txt => ({ go: 1, txt });
  let m;
  if (d === 1) {
    if (!at(T9(31), 'axe') && inH('axe'))
      return ask(
        'axe',
        [T9(31)],
        _t(
          'Cette nuit, les zombies viendront par les 4 routes. Touche Fend-la-Bûche : il frappe fort au corps à corps.',
        ),
        _t('Pose-le juste au nord de ta maison.'),
      );
    const b = [T9(39), T9(41), T9(49), T9(22)].filter(i => !at(i, 'bar'));
    if (b.length && inH('bar'))
      return ask(
        'bar',
        b,
        _t('Touche les Planches clouées : une carte couvre 4 cases.'),
        b.length === 4
          ? _t(
              'Ferme les 3 autres côtés de la maison et protège Fend-la-Bûche : pose les Planches clouées sur les 4 cases qui brillent.',
            )
          : b.length > 1
            ? _t`Encore ${b.length} cases : touche les cases qui brillent.`
            : _t('Encore 1 case : touche la case qui brille.'),
      );
    return go(
      _t(
        'La maison n’a plus qu’une porte, gardée par Fend-la-Bûche : les zombies devront passer par lui. Touche « Affronter la nuit ».',
      ),
    );
  }
  if (d === 2) {
    const ax = posOf('axe'),
      u = G.grid[ax];
    if (u && inH('kit') && u.hp < Z.maxHp(G, u))
      return ask(
        'kit',
        [ax],
        _t`Les zombies ont frappé Fend-la-Bûche : il lui reste ${u.hp} PV sur ${Z.maxHp(G, u)}. Touche la Boîte à pharmacie.`,
        _t('Touche Fend-la-Bûche pour le soigner.'),
        1,
      );
    if (!G.grid[T9(31)] || at(T9(31), 'axe')) {
      if (
        (m = mv(
          T9(31),
          T9(30),
          'axe',
          _t(
            'Fend-la-Bûche ne tiendra pas seul : il va laisser la porte à un Tank. Touche-le pour le décaler d’une case à gauche (déplacer est gratuit le jour).',
          ),
        ))
      )
        return m;
      if ((m = mv(T9(22), T9(32), 'bar', _t('Touche les planches de devant pour les déplacer à droite de la porte.'))))
        return m;
    }
    if (!at(T9(31), 'cop') && inH('cop'))
      return ask(
        'cop',
        [T9(31)],
        _t('Touche l’Hercule : c’est un Tank. Il attire sur lui les zombies à 3 cases et les repousse.'),
        _t('Pose-le dans la porte, à côté de Fend-la-Bûche : à côté d’un Tank, un DPS fait +1 dégât.'),
      );
    return go(_t('L’Hercule encaisse, Fend-la-Bûche frappe. Touche « Affronter la nuit ».'));
  }
  if (d === 3) {
    // v452 : le combo du tutoriel, une évolution (L'Hercule + Chien moqueur = Le Grand Numéro)
    if (at(T9(31), 'cop') && !G.grid[T9(22)] && inH('dog'))
      return ask(
        'dog',
        [T9(22)],
        _t(
          'Certaines cartes posées côte à côte se transforment en une unité unique : c’est une évolution. Touche le Chien moqueur.',
        ),
        _t('Pose-le devant l’Hercule, sur la case qui brille.'),
      );
    if (!at(T9(31), 'gun') && !G.grid[T9(31)] && inH('gun'))
      return ask(
        'gun',
        [T9(31)],
        _t(
          'L’Hercule et son chien sont devenus Le Grand Numéro ✦ : 2 morsures de 3 dégâts, et il retourne des zombies contre la horde. Touche Miss One-Colt : un DPS à distance, elle tire à 2 cases.',
        ),
        _t('Pose-la juste derrière le Grand Numéro, à l’abri.'),
      );
    return go(
      _t(
        'Il existe d’autres évolutions : à toi de trouver quelles cartes vont ensemble. Touche « Affronter la nuit ».',
      ),
    );
  }
  if (d === 5) {
    const f = TUTO_FLAQUE.filter(i => !G.grid[i]);
    if (f.length && inH('fire'))
      return ask(
        'fire',
        f,
        _t(
          'Ce soir, nuit rouge : la horde est plus nombreuse. Touche la Flaque d’essence : elle ralentit les zombies, et le feu l’embrase.',
        ),
        f.length === 4
          ? _t('Verse l’essence devant le Grand Numéro : touche les 4 cases qui brillent.')
          : f.length > 1
            ? _t`Encore ${f.length} cases : touche les cases qui brillent.`
            : _t('Encore 1 case : touche la case qui brille.'),
      );
    return null; // le reste de la journée est libre
  }
  if (
    (m = mv(
      T9(32),
      T9(23),
      'bar',
      _t(
        'Miss One-Colt va passer à droite : touche d’abord les planches de droite pour les avancer, elles la protégeront.',
      ),
    ))
  )
    return m;
  if (
    (m = mv(
      T9(31),
      T9(32),
      'gun',
      _t('Touche Miss One-Colt pour la décaler à droite : la place derrière le Grand Numéro sera libre.'),
    ))
  )
    return m;
  if (!at(T9(31), 'med') && !G.grid[T9(31)] && inH('med'))
    return ask(
      'med',
      [T9(31)],
      _t('Touche Sœur Bicyclette : elle soigne à 2 cases, et deux fois plus un Tank.'),
      _t('Pose-la derrière le Grand Numéro.'),
    );
  const kp = posOf('k9squad'),
    k = G.grid[kp];
  if (k && inH('gear') && !(k.eq || []).includes('gear'))
    return ask(
      'gear',
      [kp],
      _t(
        'Le Grand Numéro va prendre des coups en première ligne. Touche le Casque et plaques : +4 PV, et un Tank équipé bloque 1 coup sur 2.',
      ),
      _t('Touche le Grand Numéro pour l’équiper.'),
      1,
    );
  return go(_t('Ton escouade est prête. Demain soir, c’est la nuit rouge. Touche « Affronter la nuit ».'));
}
// pendant le tutoriel : une case peut-elle être touchée ? (le reste est bloqué pour garder le plan intact)
function guideOk(g, i) {
  if (g.go) return false;
  if (g.from != null) return S.sel === null && (S.moveFrom === g.from ? g.cells.includes(i) : i === g.from);
  return selCard() === g.lock && g.cells.includes(i);
}
const TUTO_NIGHT = [
  null,
  _t('Les zombies arrivent par les 4 routes et font le tour jusqu’à Fend-la-Bûche. Le bouton du bas accélère la nuit.'),
  _t('L’Hercule attire les zombies et les repousse ; Fend-la-Bûche frappe à côté de lui.'),
  _t('Le Grand Numéro mord deux fois et retourne des zombies contre leurs voisins ; Miss One-Colt tire de derrière.'),
  _t('Escouade : Tank, Soin et DPS côte à côte gagnent chacun +1 dégât (ou +1 soin).'),
  _t('Nuit rouge ! Garde L’Ananas pour l’essence.'),
];
const TUTO_DAWN = [
  null,
  _t('Fend-la-Bûche a tenu la porte, mais il est blessé. Prends l’Hercule : demain, il encaissera à sa place.'),
  _t('L’Hercule a pris les coups à la place de Fend-la-Bûche. Prends Miss One-Colt : elle tirera de derrière.'),
  _t(
    'Ta première évolution ! Prends Sœur Bicyclette : avec le Grand Numéro et Miss One-Colt, elle formera une escouade.',
  ),
  _t('Ton escouade a tenu. Demain soir, c’est la nuit rouge : tu vas préparer un piège de feu.'),
  _t(
    'Tutoriel terminé ! Le Grand Numéro et l’Embrasement ne sont qu’un début : 15 autres évolutions et bien d’autres combos se cachent dans tes cartes. Essaie-les côte à côte, et retrouve tes découvertes dans le carnet de la Collection. À toi de jouer !',
  ),
];
function tutoTip() {
  const d = tutoDay();
  if (!d || S.dawnWait) return null;
  const g = guideStep();
  if (S.busy) return (g && g.txt) || TUTO_NIGHT[d];
  if (d === Z.TUTO_N && !g)
    return _t(
      'Le reste est libre : renforce ta défense avec tes cartes, mais garde l’énergie de L’Ananas pour la nuit.',
    );
  return g && g.txt;
}
// le début de chaque journée guidée : les cartes du jour sont dans la main, en premier
function tutoHand() {
  const d = tutoDay(),
    need = TUTO_HAND[d];
  if (!need || !need.length) return;
  for (const t of need) {
    if (S.hand.includes(t)) continue;
    let k = S.draw.lastIndexOf(t);
    if (k >= 0) S.draw.splice(k, 1);
    else {
      k = S.discard.lastIndexOf(t);
      if (k >= 0) S.discard.splice(k, 1);
      else if (t !== 'grenade') continue; // v455 : L'Ananas de la nuit rouge arrive en main même si le joueur a jeté les siennes
    }
    if (S.hand.length >= Math.min(Z.HAND_MAX, Z.drawCount(G))) {
      const j = S.hand.findIndex(x => !need.includes(x));
      if (j >= 0) S.draw.unshift(...S.hand.splice(j, 1));
    }
    S.hand.push(t);
  }
  const rk = t => (need.includes(t) ? need.indexOf(t) : 9);
  S.hand.sort((a, b) => rk(a) - rk(b));
}
// l'aube des nuits 1 à 3 : la carte conseillée fait partie des 3 propositions
function tutoPicks() {
  const t = G && G.tuto && !G.test ? TUTO_PICK[G.night] : null;
  if (!t || !S.draw.includes(t)) return null;
  return [t, ...shuffle([...new Set(S.draw)].filter(x => x !== t)).slice(0, 2)];
}
function tutoEnd() {
  G.tuto = 0;
  TUTO = 5;
  try {
    localStorage.setItem('abri-tuto', 5);
  } catch (e) {}
}
const TIPS = [
  _t('Touche une carte en bas pour la choisir. Le chiffre jaune est son coût en énergie.'),
  _t('Touche une case en pointillés jaunes pour la poser.'),
  _t(
    'Bien ! Les points jaunes sous la carte sont ton énergie. Pose d’autres cartes, puis touche « Affronter la nuit ».',
  ),
  _t('Tes survivants se défendent tout seuls. Touche le bouton du bas pour accélérer.'),
];
function newGame(ch, pl, daily, deck, plan) {
  onTitle = false;
  musEnd = false;
  endTest();
  try {
    UNDO = [];
  } catch (e) {}
  const tut = TUTO === 0 && !daily && !plan;
  RS = daily ? seedFrom('abri-' + daily) : 1 + Math.floor(Math.random() * 2147483645);
  G = plan ? Z.dailyState(plan, deck, R) : Z.newState(ch, pl, R, daily ? Z.KEYS.slice() : Z.unlocks(META).pool);
  if (daily) G.daily = daily;
  if (tut) G.tuto = 1;
  G.biome = BIOMES[daily ? RS % BIOMES.length : Math.floor(Math.random() * BIOMES.length)];
  setBiome(G.biome); // terrain purement graphique
  S = {
    // v453 : le tutoriel garde les cartes normales (le guide attend 'axe', 'cop'… et non leurs éditions spéciales)
    draw: shuffle(
      tut
        ? [...TUTO_DECK]
        : edSwapAll(
            [...(deck || META.decks[META.slot] || Z.STARTER_DECK)].map(t =>
              edOn() && (META.eds || []).includes(t) ? t : Z.baseOf(t),
            ),
          ),
    ),
    board: G.grid.filter(Boolean),
    discard: [],
    bsel: null,
    hand: [],
    used: [],
    sel: null,
    moveFrom: null,
    inspect: null,
    busy: false,
    next: null,
    phase: null,
    picks: null,
    dawn: null,
  };
  V.clear();
  FX.length = 0;
  PT.length = 0;
  facing.fill(null);
  resetMarks();
  rebuildPos();
  DISC0 = -1;
  if (plan) {
    S.hand = S.draw.splice(0);
  } else fillHand();
}
// la carte choisie à l'aube arrive d'office dans la main, le reste est pioché
// la main se garde d'un jour à l'autre : on la complète jusqu'au nombre de cartes du jour (au moins 1 nouvelle), sans dépasser HAND_MAX
function fillHand() {
  // mode Survie : la main se garde ; chaque matin on la complète jusqu'à 5 cartes, avec au moins 1 nouvelle carte (7 en main au plus) :
  // plus on a joué de cartes, plus on pioche
  if (G && G.survie) {
    const room = Math.max(0, Z.SURVIE.handMax - S.hand.length);
    drawCards(Math.min(room, Math.max(Z.SURVIE.drawMin, Z.drawCount(G) - S.hand.length)));
    return tutoHand();
  }
  if (S.next) {
    S.hand.push(S.next);
    S.next = null;
  }
  drawCards(Math.min(Z.HAND_MAX - S.hand.length, Math.max(1, Z.drawCount(G) - S.hand.length)));
  tutoHand();
}
function drawCards(n) {
  for (let k = 0; k < n; k++) {
    if (!S.draw.length && S.discard.length) {
      S.draw = shuffle(S.discard);
      S.discard = [];
      S.reshuf = 1;
    }
    if (!S.draw.length) break;
    S.hand.push(S.draw.pop());
    S.newDraw = (S.newDraw || 0) + 1;
  }
}
// le deck de la partie : pioche, défausse, main, et les unités posées (qui reviennent dans la défausse quand elles tombent)
const pileList = () => [...S.draw, ...S.discard, ...S.hand, ...(S.used || [])];
// carte choisie : S.sel ≥ 0 désigne une carte de la main, S.sel < 0 une carte de construction déjà utilisée aujourd'hui (S.used)
const selCard = () => (S.sel === null ? null : S.sel >= 0 ? S.hand[S.sel] : (S.used || [])[-1 - S.sel]);
const selReuse = () => S.sel !== null && S.sel < 0;
const selCost = () => {
  const t = selCard();
  return t ? Z.buildCost(G, t, selReuse()) : 0;
};
// v276 : les cartes posées, y compris le mur sous un tireur perché (il reste une carte du deck)
const boardUnits = () => G.grid.flatMap(u => (!u ? [] : u.perch ? [u, u.perch] : [u])).concat(G.bench || []);
// les cartes d'une unité posée : une évolution porte ses 2 cartes d'origine (u.src), une unité offerte (gen) aucune
// v378 : plus les cartes d'équipement qu'elle porte (u.eqC)
const cardsOf = u => [...(u.src || (u.gen ? [] : [Z.ck(u)])), ...(u.eqC || [])];
// v388 : plus les cartes installées sur l'abri
const abriCards = () => ((G && G.abri) || []).filter(Boolean).map(s => s.c || s.t);
const deckList = () => [...pileList(), ...(S.board || []).flatMap(cardsOf), ...abriCards()];
// une unité posée qui a disparu de la carte (détruite, piège déclenché, fusionnée…) : sa carte revient dans la défausse.
// Une unité absorbée par une évolution ne revient pas : ses cartes reviendront quand l'évolution tombera.
// Un mur tracé en ligne n'a qu'une carte : si la case qui la porte tombe, une autre case du même mur la reprend.
function syncBoard() {
  const live = new Set(boardUnits());
  // fusion : les cartes qui composent la nouvelle carte ★ repartent en défausse
  for (const u of live)
    if (u.fbk) {
      const j = POS.get(u) ?? G.grid.indexOf(u);
      u.fbk.forEach(() => {
        if (j >= 0) FLYSRC.push(cellRect(j));
      });
      S.discard.push(...u.fbk);
      delete u.fbk;
    }
  for (const u of S.board || [])
    if (!live.has(u) && !u.absorbed) {
      if (u.line && !u.gen) {
        const heir = [...live].find(v => v.line === u.line);
        if (heir) {
          delete heir.gen;
          continue;
        }
      }
      const cs = cardsOf(u),
        j = POS.get(u);
      if (j != null) cs.forEach(() => FLYSRC.push(cellRect(j)));
      S.discard.push(...cs);
    }
  S.board = [...live];
  rebuildPos();
}
// table de jeu : animations des cartes entre la pioche, la main et la défausse
let POS = new Map();
// positions des cartes posées sur la carte (le mur sous un tireur perché a la même case que lui)
function rebuildPos() {
  POS = new Map();
  G.grid.forEach((u, j) => {
    if (u) POS.set(u, j);
    if (u && u.perch) POS.set(u.perch, j);
  });
}
const FLYSRC = [];
let LASTRECT = null,
  DISC0 = -1,
  HOLDT = 0;
function cellRect(i) {
  const r = cv.getBoundingClientRect(),
    c = r.width / Z.N;
  return { left: r.left + (i % Z.N) * c, top: r.top + Math.floor(i / Z.N) * c, width: c, height: c };
}
function fly(t, a, b, delay, back, done, o) {
  o = o || {};
  if (reduce || !a || !b) {
    done && done();
    return;
  }
  const g = document.createElement('div');
  g.className = 'flyc' + (back ? ' back' : '') + (o.flip ? ' flip' : '');
  if (!back && t)
    g.innerHTML = o.flip
      ? `<span class="fl-in"><span class="fl-b"></span><span class="fl-f">${cardFace(t, { mini: 1 })}</span></span>`
      : cardFace(t, { mini: 1 });
  document.body.appendChild(g);
  const W = 56,
    H = 75,
    x0 = a.left + a.width / 2 - W / 2,
    y0 = a.top + a.height / 2 - H / 2,
    x1 = b.left + b.width / 2 - W / 2,
    y1 = b.top + b.height / 2 - H / 2;
  // v161 : la carte décrit un arc en tournant (éventail), au lieu d’une ligne droite
  const r0 = x1 > x0 ? -22 : 22,
    xm = (x0 + x1) / 2,
    ym = Math.min(y0, y1) - 28;
  const s1 = o.s1 || 1,
    dur = o.dur || 400;
  const an = g.animate(
    [
      { transform: `translate(${x0}px,${y0}px) rotate(${r0}deg) scale(${o.s0 || 0.8})`, opacity: 0.9 },
      {
        transform: `translate(${xm}px,${ym}px) rotate(${-r0 * 0.35}deg) scale(${Math.max(s1, 1.08)})`,
        opacity: 1,
        offset: 0.55,
      },
      ...(o.lay
        ? // v266 : pose : la carte plane au-dessus de la case puis se couche à plat dessus avant de laisser place à la figurine
          [
            { transform: `translate(${x1}px,${y1 - 14}px) rotate(0deg) scale(${s1 * 1.15})`, opacity: 1, offset: 0.78 },
            {
              transform: `translate(${x1}px,${y1}px) perspective(260px) rotateX(62deg) scale(${s1 * 0.95})`,
              opacity: 0.35,
            },
          ]
        : [{ transform: `translate(${x1}px,${y1}px) rotate(0deg) scale(${s1})`, opacity: 1 }]),
    ],
    { duration: dur, delay, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' },
  );
  // v170 : la carte piochée arrive face cachée et se retourne en vol
  if (o.flip && g.firstChild)
    g.firstChild.animate(
      [
        { transform: 'perspective(300px) rotateY(180deg)' },
        { transform: 'perspective(300px) rotateY(180deg)', offset: 0.3 },
        { transform: 'perspective(300px) rotateY(0deg)' },
      ],
      { duration: dur, delay, easing: 'ease-out', fill: 'both' },
    );
  an.onfinish = () => {
    g.remove();
    done && done();
  };
  an.oncancel = an.onfinish;
}
function animPiles() {
  const pd = $('#pDraw'),
    px = $('#pDisc');
  if (!pd || !px) return;
  // un écran (accueil, aube…) couvre le plateau : on garde les animations pour quand il se ferme
  {
    const o = document.getElementById('ov');
    if (o && !o.hidden) return;
  }
  const rd = pd.getBoundingClientRect(),
    rx = px.getBoundingClientRect();
  if (S.reshuf) {
    S.reshuf = 0;
    for (let k = 0; k < 5; k++) fly(null, rx, rd, k * 60, 1);
    px.classList.add('pulse');
    setTimeout(() => px.classList.remove('pulse'), 600);
  }
  if (S.newDraw) {
    const n = S.newDraw;
    S.newDraw = 0;
    const cs = [...document.querySelectorAll('#hand .card[data-k]')].slice(-n);
    const hd = Math.max(0, HOLDT - performance.now());
    cs.forEach((c, k) => {
      c.style.visibility = 'hidden';
      fly(
        S.hand[+c.dataset.k],
        rd,
        c.getBoundingClientRect(),
        120 + k * 110 + hd,
        0,
        () => {
          c.style.visibility = '';
          try {
            c.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], {
              duration: 220,
              easing: 'cubic-bezier(.3,1.6,.5,1)',
            });
          } catch (e) {}
        },
        { flip: 1 },
      );
    });
    if (n) setTimeout(() => SFX.play('card'), 120);
  }
  const n = S.discard.length;
  if (DISC0 < 0 || n < DISC0) DISC0 = n;
  if (n > DISC0) {
    const h = $('#hand').getBoundingClientRect();
    S.discard
      .slice(DISC0)
      .slice(-5)
      .forEach((t, k) => fly(t, FLYSRC.shift() || LASTRECT || h, rx, k * 90));
    DISC0 = n;
  }
  FLYSRC.length = 0;
  LASTRECT = null;
}
const backHtml = n => `<span class="pb"><b>${n}</b></span>`;
// pilesHtml lance aussi les ajouts inscrits par avant('pilesHtml', …) et apres('pilesHtml', …)
function pilesHtml() {
  return avecAjouts('pilesHtml', pilesHtmlBase, this, arguments);
}
function pilesHtmlBase() {
  const pd = $('#pDraw'),
    px = $('#pDisc'),
    pr = $('#pRes');
  if (!pd) return;
  pd.innerHTML = _t`${backHtml(S.draw.length)}<em>Pioche</em>`;
  pd.disabled = S.busy;
  const top = S.discard[S.discard.length - 1];
  px.innerHTML =
    (top
      ? `<span class="pt" style="background-image:url('${artUrl(top)}')"></span>`
      : '<span class="pt empty"></span>') + _t`<b class="pn">${S.discard.length}</b><em>Défausse</em>`;
  px.disabled = S.busy;
  const b = G.bench || [];
  pr.hidden = !b.length;
  if (b.length) {
    pr.innerHTML = _t`<span class="pt${b[0].gold ? ' gold' : ''}" style="background-image:url('${artUrl(b[0].t)}')">${b[0].gold ? `<i class="pstars">${'★'.repeat(b[0].gold)}</i>` : ''}</span><b class="pn">${b.length}</b><em>Réserve</em>`;
    pr.disabled = S.busy;
    pr.classList.toggle('sel', S.bsel != null);
  }
  try {
    feltTabs();
  } catch (e) {}
}
// voir le contenu d'un tas
const pileView = (ts, ordered) => {
  if (!ts.length) return _t('<p>Vide.</p>');
  if (ordered)
    return `<div class="plist">${ts.map(t => `<div class="pl"><span class="pt" style="background-image:url('${artUrl(t)}')"></span>${cardName(t)}</div>`).join('')}</div>`;
  const c = {};
  ts.forEach(t => (c[t] = (c[t] || 0) + 1));
  return `<div class="plist">${Object.keys(c)
    .sort((a, b) => cardName(a).localeCompare(cardName(b)))
    .map(
      t =>
        `<div class="pl"><span class="pt" style="background-image:url('${artUrl(t)}')"></span>${cardName(t)}${c[t] > 1 ? ` <b>×${c[t]}</b>` : ''}</div>`,
    )
    .join('')}</div>`;
};
$('#pDraw').addEventListener('click', () => {
  if (S.busy) return;
  SFX.play('ui');
  show(
    _t`<h2 class="pw">Pioche : ${plural(S.draw.length, _t('carte'), _t('cartes'))}</h2><p>Les cartes que tu vas piocher, dans le désordre (l’ordre reste secret). Quand la pioche est vide, la défausse est mélangée pour la remplir.</p>${pileView(S.draw)}<button type="button" class="go" data-a="closeov">Fermer</button>`,
  );
});
$('#pDisc').addEventListener('click', () => {
  if (S.busy) return;
  SFX.play('ui');
  show(
    _t`<h2 class="pw">Défausse : ${plural(S.discard.length, _t('carte'), _t('cartes'))}</h2><p>Les cartes jouées, utilisées ou tombées, de la plus récente à la plus ancienne. Elles reviendront quand la pioche sera vide.</p>${pileView(S.discard.slice().reverse(), 1)}<button type="button" class="go" data-a="closeov">Fermer</button>`,
  );
});
$('#pRes').addEventListener('click', () => {
  if (S.busy) return;
  SFX.play('ui');
  const b = G.bench || [];
  if (b.length === 1 && !b[0].koUntil) {
    S.bsel = S.bsel === 0 ? null : 0;
    S.sel = null;
    S.moveFrom = null;
    S.inspect = null;
    render();
    return;
  }
  show(
    _t`<h2 class="pw">Réserve</h2><p>Tes unités rappelées. Choisis-en une, puis touche une case en vert pour la reposer gratuitement.</p><div class="picks">${b.map((u, k) => `<button type="button" class="pick" data-a="bpick" data-v="${k}" ${u.koUntil ? 'disabled' : ''}>${cardFace(u.t, { mini: 1, cost: 0, gold: u.gold, tag: u.koUntil ? _t`Blessé · jour ${u.koUntil + 1}` : u.name || '' })}</button>`).join('')}</div><button type="button" class="skip" data-a="closeov">Fermer</button>`,
  );
});

/* ---------- sauvegarde (localStorage, marche aussi dans Electron/Tauri) ---------- */
const SAVE_KEY = 'abri-save',
  SAVE_V = 4; // v4 : carte 11×11 ; une sauvegarde v3 (9×9) est recentrée sur la nouvelle carte
function save() {
  if (TEST) return;
  try {
    G.rs = RS;
    const g = { ...G, event: G.event.id, z: [], pending: [], tick: 0 };
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: SAVE_V,
        g,
        m: MARKS,
        s: {
          draw: S.draw,
          discard: S.discard,
          hand: S.hand,
          used: S.used,
          next: S.next,
          phase: S.phase,
          picks: S.picks,
          store: S.store,
        },
      }),
    );
  } catch (e) {}
}
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (d && d.v === 3 && d.g && Array.isArray(d.g.grid) && d.g.grid.length === 81) {
      const g = Array(Z.N * Z.N).fill(null);
      d.g.grid.forEach((u, i) => {
        if (u) g[T9(i)] = u;
      });
      d.g.grid = g;
      d.v = SAVE_V;
    }
    if (d && d.v === SAVE_V && d.g && d.s) {
      ['draw', 'discard', 'hand', 'used'].forEach(k => {
        if (Array.isArray(d.s[k])) d.s[k] = d.s[k].filter(t => Z.U[t]);
      });
      if (d.s.next && !Z.U[d.s.next]) d.s.next = null;
      // v283 : des cartes ont été retirées du jeu ; on les enlève de la boutique et des choix en attente
      // v458 : au choix de la relique, les choix sont des reliques, pas des cartes (le filtre les effaçait tous)
      const choixValide = k => t =>
        typeof t !== 'string' || (k === 'picks' && d.s.phase === 'relic' ? Z.RELICS[t] : Z.U[t]);
      ['store', 'picks'].forEach(k => {
        if (Array.isArray(d.s[k])) d.s[k] = d.s[k].filter(choixValide(k));
      });
      if (Array.isArray(d.g.grid)) d.g.grid = d.g.grid.map(u => (u && Z.U[u.t] ? u : null));
      if (Array.isArray(d.g.bench)) d.g.bench = d.g.bench.filter(u => u && Z.U[u.t]);
      return d;
    }
  } catch (e) {}
  return null;
}
function clearSave() {
  if (TEST) return;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
}
function resume(d) {
  onTitle = false;
  musEnd = false;
  try {
    UNDO = [];
  } catch (e) {}
  newGame(d.g.char, d.g.place);
  Object.assign(G, d.g, { event: Z.EVENTS.find(e => e.id === d.g.event) || Z.EVENTS[0] });
  resetMarks(d.m);
  if (!d.g.tuto) G.tuto = 0;
  Z.touch(G);
  setBiome(G.biome);
  RS = d.g.rs || RS;
  Object.assign(S, d.s, { sel: null, busy: false });
  // v388 : les postes d'une ancienne sauvegarde passent sur l'abri
  S.discard = (S.discard || []).concat(Z.abriMigrate(G));
  if (G.ammo > 0) {
    for (let k = 0; k < G.ammo; k++) S.hand.push('shell');
    G.ammo = 0;
  }
  S.used = S.used || [];
  G.bench = G.bench || [];
  S.bsel = null;
  // v375 : les unités des anciennes sauvegardes passent au nouvel arbre de talents
  [...G.grid, ...G.bench].forEach(u => u && Z.talNorm(u));
  S.board = boardUnits();
  rebuildPos();
  DISC0 = -1;
  hide();
  render();
  if (S.phase) dawnStep(S.phase, S.picks);
}
