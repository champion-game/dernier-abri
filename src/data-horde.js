// Données de la horde : types de zombies, événements de la nuit, mutations, niveaux de Menace.
// Données pures (aucune règle) : lues par src/engine.js, qui doit être chargé après ce fichier.
// _t traduit les textes (src/i18n.js) ; ce fichier tourne aussi dans Node (tests).
(globalThis.ZDATA = globalThis.ZDATA || {}).horde = _t => {
  const ZT = {
    walk: { n: _t('Rôdeur'), hp: 17, spd: 2, dmg: 1, info: _t('lent') },
    run: { n: _t('Coureur'), hp: 12, spd: 1, dmg: 1, info: _t('rapide') },
    fat: { n: _t('Gonflé'), hp: 45, spd: 3, dmg: 2, info: _t('très lent, 2 dégâts par coup') },
    zdog: { n: _t('Chien zombie'), hp: 6, spd: 1, dmg: 1, info: _t('rapide et fragile') },
    crawl: {
      n: _t('Rampant'),
      hp: 12,
      spd: 2,
      dmg: 1,
      crawl: 1,
      info: _t('passe sous les défenses (barricades, épaves…)'),
    },
    spit: {
      n: _t('Cracheur'),
      hp: 17,
      spd: 2,
      dmg: 1,
      spit: 1,
      info: _t('crache sur ce qui est à 2 cases devant lui, puis avance après 3 crachats'),
    },
    armor: {
      n: _t('Blindé'),
      hp: 29,
      spd: 2,
      dmg: 1,
      armor: 1,
      info: _t('encaisse 1 dégât de moins par coup, sauf le feu'),
    },
    howl: { n: _t('Hurleur'), hp: 23, spd: 2, dmg: 1, howl: 2, info: _t('appelle 2 rôdeurs en mourant') },
    sap: {
      n: _t('Sapeur'),
      hp: 18,
      spd: 2,
      dmg: 3,
      sap: 1,
      info: _t('fonce sur les murs et explose : 8 dégâts au rempart, 3 autour, même s’il est tué avant'),
    },
    boss: {
      n: _t('Le Colosse'),
      hp: 58,
      spd: 3,
      dmg: 2,
      boss: 1,
      info: _t(
        'boss de la nuit 10, et renfort des nuits 20 et 30 : 10 dégâts par coup sur tes défenses et tes unités (+2 toutes les 10 nuits), fonce tout droit et frappe l’abri sans mourir',
      ),
    },
    // v128 : deux nouveaux boss. Toutes les 10 nuits, un boss mène la horde : le Colosse (10), la Mère (20), le Patient Zéro (30), puis on recommence.
    mere: {
      n: _t('La Mère'),
      hp: 50,
      spd: 3,
      dmg: 2,
      boss: 1,
      brood: 4,
      info: _t(
        'boss de la nuit 20 : fonce tout droit et frappe comme le Colosse, pond un rampant tous les 4 tours (6 au plus) et en libère 2 en mourant',
      ),
    },
    zero: {
      n: _t('Le Patient Zéro'),
      hp: 42,
      spd: 2,
      dmg: 2,
      boss: 1,
      haste: 2,
      info: _t(
        'boss final de la nuit 30 : plus rapide et plus fragile que le Colosse, frappe aussi fort ; les zombies à 2 cases de lui avancent bien plus vite (sauf les plus rapides)',
      ),
    },
  };
  const EVENTS = [
    { id: 'calme', n: _t('Nuit calme'), d: _t('Aucun effet'), p: _t('Le vent retient son souffle.') },
    { id: 'brume', n: _t('Brouillard'), d: _t('Portée des tireurs −1'), p: _t('La brume avale les silhouettes.') },
    { id: 'lune', n: _t('Pleine lune'), d: _t('+50 % de zombies'), p: _t('La lune pleine les appelle tous.') },
    { id: 'pluie', n: _t('Pluie'), d: _t("L'essence ne brûle pas"), p: _t('L’eau noie les flammes et les pas.') },
    {
      id: 'coupure',
      n: _t('Coupure de courant'),
      d: _t('La Poursuite, Grillage électrifié, Tour à éclairs et Projo de chantier inactifs'),
      p: _t('Plus une lueur. Rien que leurs râles.'),
    },
    {
      id: 'sprint',
      n: _t('Horde affamée'),
      d: _t('Les rôdeurs deviennent des coureurs'),
      p: _t('Ils ont faim. Ils courent.'),
    },
  ];
  // mutations : toutes les 5 nuits, une nouvelle mutation remplace la précédente (affixe de la horde)
  const MUTS = {
    peau: { n: _t('Peau épaisse'), d: _t('Les zombies ont +15 % de PV'), stack: 99 },
    nombre: { n: _t('Horde nombreuse'), d: _t('+15 % de zombies chaque nuit'), stack: 99 },
    enrage: { n: _t('Enragés'), d: _t('Les rôdeurs et les coureurs font +1 dégât par coup'), stack: 99 },
    carapace: {
      n: _t('Carapace'),
      d: _t('Les rôdeurs encaissent 1 dégât de moins par coup, sauf le feu et les explosions'),
      stack: 3,
    },
    regen: { n: _t('Régénération'), d: _t('Les zombies récupèrent 1 PV tous les 3 tours'), stack: 99 },
    putride: {
      n: _t('Putréfaction'),
      d: _t('En mourant, un zombie éclabousse les unités autour de lui : 1 dégât'),
      stack: 99,
    },
    frenesie: { n: _t('Pas pressés'), d: _t('Les zombies lents et très lents avancent d’un cran plus vite'), stack: 2 },
  };
  // les 10 niveaux de Menace : chacun ajoute une règle, et ils se cumulent ; on débloque le niveau suivant en gagnant
  const MENACES = [
    null,
    { n: _t('Horde coriace'), d: _t('Les zombies ont +10 % de PV dès la nuit 1') },
    { n: _t('Réveil difficile'), d: _t('Le premier jour, tu n’as que 3 énergies') },
    { n: _t('Sans répit'), d: _t('Plus de nuit de répit après le Colosse') },
    {
      n: _t('Pénurie'),
      d: _t('La boutique coûte 10 ferraille, et un zombie ordinaire sur deux seulement rapporte de la ferraille'),
    },
    { n: _t('Instabilité précoce'), d: _t('Une mutation instable est active dès la nuit 1') },
    { n: _t('Curée'), d: _t('La curée monte jusqu’à +3 dégâts au lieu de +2') },
    { n: _t('Blessures profondes'), d: _t('Les blessés restent 4 nuits en convalescence au lieu de 3') },
    { n: _t('Nuits de sang'), d: _t('Les nuits rouges amènent +40 % de zombies au lieu de +15 %') },
    { n: _t('Double Colosse'), d: _t('Chaque nuit du Colosse en amène un de plus') },
    { n: _t('Dernier Abri'), d: _t('L’abri perd 3 PV max, et la frénésie démarre dès la nuit 3') },
  ];
  return { ZT, EVENTS, MUTS, MENACES };
};
if (typeof module !== 'undefined') module.exports = globalThis.ZDATA.horde;
