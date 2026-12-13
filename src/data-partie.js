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
  /* v421 : défis de déblocage (décision d’Amine, 13/12/2026). Les épiques et les légendaires ne s’achètent plus :
    chacune se gagne en réussissant son défi, qui annonce son style. [genre, paramètre, seuil, texte]
    Genres : nuits (nuits tenues), tuesFam (zombies tués par une faction en une partie), tuesCat (par une catégorie),
    soins (PV soignés ou réparés en une partie), faction (survivants d’une faction en même temps),
    coup (zombies tués d’un seul coup), nuit (zombies tués en une seule nuit), fusion, boss (tuer un boss),
    reliques, ferraille (en même temps), heros (zombies tués par un même survivant en une partie). */
  const DEFIS = {
    door: ['nuits', '', 8, _t('Tenir 8 nuits.')],
    coffee: ['nuits', '', 12, _t('Tenir 12 nuits.')],
    radioop: ['nuits', '', 20, _t('Tenir 20 nuits.')],
    rocket: ['boss', '', 1, _t('Tuer un boss.')],
    rush: ['fusion', '', 1, _t('Réussir une fusion.')],
    keys: ['reliques', '', 3, _t('Avoir 3 reliques dans une partie.')],
    mutagen: ['ferraille', '', 30, _t('Avoir 30 ferraille en même temps.')],
    dyn: ['coup', '', 5, _t('Tuer 5 zombies d’un seul coup.')],
    air: ['nuit', '', 40, _t('Tuer 40 zombies en une seule nuit.')],
    bomber: ['nuit', '', 60, _t('Tuer 60 zombies en une seule nuit.')],
    ronin: ['heros', '', 40, _t('Un survivant tue 40 zombies dans la même partie.')],
    mg: ['tuesCat', 'shoot', 150, _t('Tuer 150 zombies avec des tireurs en une partie.')],
    gas: ['tuesCat', 'trap', 40, _t('Tuer 40 zombies avec des pièges en une partie.')],
    assassin: ['tuesCat', 'melee', 80, _t('Tuer 80 zombies au corps à corps en une partie.')],
    sht: ['tuesFam', 'mil', 60, _t('Tuer 60 zombies avec les Militaires en une partie.')],
    molo: ['tuesFam', 'pyro', 40, _t('Tuer 40 zombies avec les Pyromanes en une partie.')],
    swat: ['tuesFam', 'police', 60, _t('Tuer 60 zombies avec la Police en une partie.')],
    tesla: ['tuesFam', 'tech', 50, _t('Tuer 50 zombies avec les Bricoleurs en une partie.')],
    nid: ['tuesFam', 'rail', 60, _t('Tuer 60 zombies avec les Cheminots en une partie.')],
    hospital: ['soins', '', 60, _t('Soigner ou réparer 60 PV en une partie.')],
    siren: ['faction', 'police', 3, _t('Avoir 3 survivants de la Police en même temps.')],
    lead: ['faction', 'comm', 3, _t('Avoir 3 survivants de la Communauté en même temps.')],
    solar: ['faction', 'tech', 3, _t('Avoir 3 Bricoleurs en même temps.')],
    aiguille: ['faction', 'rail', 3, _t('Avoir 3 Cheminots en même temps.')],
    marabout: ['faction', 'care', 3, _t('Avoir 3 Soignants en même temps.')],
    chief_police: ['tuesFam', 'police', 120, _t('Tuer 120 zombies avec la Police en une partie.')],
    chief_farm: ['tuesFam', 'farm', 120, _t('Tuer 120 zombies avec les Fermiers en une partie.')],
    chief_tech: ['tuesFam', 'tech', 120, _t('Tuer 120 zombies avec les Bricoleurs en une partie.')],
    chief_rail: ['tuesFam', 'rail', 120, _t('Tuer 120 zombies avec les Cheminots en une partie.')],
    chief_trap: ['tuesCat', 'trap', 120, _t('Tuer 120 zombies avec des pièges en une partie.')],
    chief_care: ['soins', '', 200, _t('Soigner ou réparer 200 PV en une partie.')],
    chief_comm: ['faction', 'comm', 4, _t('Avoir 4 survivants de la Communauté en même temps.')],
  };
  return { RELICS, CHARS, SHOP, DEFIS };
};
if (typeof module !== 'undefined') module.exports = globalThis.ZDATA.partie;
