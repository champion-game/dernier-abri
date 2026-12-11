// Données de la partie : reliques, personnages, boutique.
// Données pures (aucune règle) : lues par src/engine.js, qui doit être chargé après ce fichier.
// _t traduit les textes (src/i18n.js) ; ce fichier tourne aussi dans Node (tests).
(globalThis.ZDATA = globalThis.ZDATA || {}).partie = _t => {
  const RELICS = {
    lunette: { n: _t('Lunette de visée'), d: _t('Tes tireurs ont +1 portée') },
    pieges: { n: _t('Manuel du trappeur'), d: _t('Tes pièges font +2 dégâts') },
    soupe: { n: _t('Marmite de soupe'), d: _t('À chaque aube, l’abri récupère 1 PV') },
    sac: { n: _t('Grand sac à dos'), d: _t('Tu pioches 1 carte de plus chaque jour') },
    clous: { n: _t('Caisse de clous'), d: _t('Tes défenses ont +3 PV') },
    rage: { n: _t('Adrénaline'), d: _t('Tes unités au corps à corps font +1 dégât') },
    groupe: { n: _t('Groupe électrogène'), d: _t('Plus de coupure de courant, Grillages électrifiés à 2 dégâts') },
    aimant: { n: _t('Aimant'), d: _t('+3 ferraille à chaque aube') },
    // v119 : 8 nouvelles reliques disponibles tout de suite
    sifflet: { n: _t('Sifflet de dresseur'), d: _t('Tes chiens ont +2 PV et +1 dégât') },
    chirurgien: { n: _t('Trousse de chirurgien'), d: _t('Tes soins rendent 1 PV de plus') },
    gilet: { n: _t('Gilet pare-balles'), d: _t('Tes tanks bloquent 1 coup sur 2 au lieu de 1 sur 3') },
    coffre: { n: _t('Coffre de pillard'), d: _t('La boutique propose 6 cartes au lieu de 5') },
    troc: { n: _t('Carnet de troc'), d: _t('Améliorer une carte coûte 10 ferraille de moins') },
    cartouches: { n: _t('Ceinture de cartouches'), d: _t('Tu peux avoir 3 munitions anti-Colosse au lieu de 2') },
    pacte: { n: _t('Pacte du sang'), d: _t('+1 énergie chaque jour, mais l’abri perd 1 PV à chaque aube'), risk: 1 },
    appat: { n: _t('Appât vivant'), d: _t('+50 % de ferraille par zombie, mais +15 % de zombies'), risk: 1 },
    // v119 : 6 reliques débloquées par les victoires (lock : niveau de Mutation à vaincre)
    serum: { n: _t('Sérum expérimental'), d: _t('La convalescence ne dure que 2 nuits'), lock: 0 },
    cloche: { n: _t('Cloche d’église'), d: _t('À chaque aube, toutes tes unités récupèrent 2 PV'), lock: 2 },
    recettes: { n: _t('Carnet de recettes'), d: _t('Tes fusions ne demandent que 2 unités identiques'), lock: 4 },
    plan: { n: _t('Plan de l’abri'), d: _t('L’abri a +3 PV max'), lock: 6 },
    insigne: { n: _t('Insigne du sauveteur'), d: _t('+1 unité sur le terrain'), lock: 8 },
    fanion: { n: _t('Fanion des secours'), d: _t('+1 énergie chaque jour'), lock: 10 },
  };
  const CHARS = {
    surv: {
      n: _t('Le survivant'),
      d: _t('Aucun bonus. Idéal pour apprendre.'),
      deck: ['bar', 'bar', 'car', 'gun', 'gun', 'axe', 'trap', 'food', 'grenade'],
      relic: null,
    },
    cop: {
      n: _t('La policière'),
      d: _t('Commence avec la Lunette de visée : tes tireurs ont +1 portée.'),
      deck: ['bar', 'fen', 'gun', 'gun', 'snp', 'cop', 'radio', 'food', 'grenade'],
      relic: 'lunette',
    },
    farm: {
      n: _t('Le fermier'),
      d: _t('Commence avec le Manuel du trappeur : tes pièges font +2 dégâts.'),
      deck: ['bar', 'bar', 'trap', 'trap', 'mine', 'fire', 'spike', 'dog', 'grenade'],
      relic: 'pieges',
    },
    nurse: {
      n: _t('L’infirmière'),
      d: _t('Commence avec la Marmite de soupe : +1 PV à l’abri à chaque aube.'),
      deck: ['bar', 'car', 'gun', 'axe', 'med', 'food', 'rep', 'kit', 'grenade'],
      relic: 'soupe',
    },
  };
  const SHOP = {
    heal: { n: _t('Réparer l’abri'), d: _t('+3 PV à l’abri'), cost: 15 },
    store: {
      n: _t('La boutique'),
      d: _t('5 objets qui ne sont pas dans ton deck, et des munitions anti-Colosse. Elle change à chaque visite'),
      cost: 5,
    },
    upgrade: {
      n: _t('Améliorer une carte'),
      d: _t('Toutes tes cartes de ce type sont améliorées. Plus cher à chaque fois'),
      cost: 25,
      more: 15,
    },
    remove: { n: _t('Jeter une carte'), d: _t('Retire une carte de ton deck'), cost: 10 },
  };
  return { RELICS, CHARS, SHOP };
};
if (typeof module !== 'undefined') module.exports = globalThis.ZDATA.partie;
