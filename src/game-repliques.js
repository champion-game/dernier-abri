// v450 : répliques à la pose (demande d'Amine, comme dans les jeux de cartes à personnages).
// Chaque personnage posé dit une de ses deux phrases dans la bulle du camp (game-fx5.js). Choix d'Amine :
// la longueur dépend de la rareté (communes très courtes, légendaires et évolutions plus longues) ;
// à partir de rare, la phrase est dite par une vraie voix, en anglais seulement (ElevenLabs, assets/sounds/voix/<carte><1|2>.mp3),
// quelle que soit la langue du jeu ; les communes restent muettes ; les chiens aboient. Affichage et son seulement, aucune règle ne change.
// Pour ne pas lasser : toujours à la 1re pose d'un personnage dans la partie, ensuite 1 fois sur 3.

// deux répliques par personnage (clé = carte du moteur) ; l'ordre compte : la 1re va avec voix/<carte>1.mp3
const REPLIQUES = {
  // Communes : très courtes, sans voix
  gun: [_t('Zéro pitié.'), _t('Suivant !')],
  axe: [_t('Ma hache !'), _t('Je fends.')],
  dog: [_t('Wouf !'), _t('Wouf wouf !')],
  cop: [_t('Viens là !'), _t('Bras de fer ?')],
  med: [_t('Je soigne.'), _t('En selle !')],
  k9: [_t('Wouf !'), _t('Grrr…')],
  hunter: [_t('Trop rapide !'), _t('Je grimpe !')],
  pitch: [_t('Par ici !'), _t('Regardez-moi !')],
  turret: [_t('Bip.'), _t('Armée.')],
  amb: [_t('Je cogne !'), _t('Bénie !')],
  doc: [_t('Une prière.'), _t('Je tire.')],
  nailer: [_t('Je cloue.'), _t('Bec cloué.')],
  ranger: [_t('Pull !'), _t('De mon temps…')],
  welder: [_t('Ça tient.'), _t('Les yeux !')],
  fieldnurse: [_t('Respirez.'), _t('Pas de panique.')],
  rempart: [_t('Stop.'), _t('On ne passe pas.')],
  rangers: [_t('En formation !'), _t('On tient !')],
  sauteur: [_t('Quelle vue !'), _t('Hop !')],
  // Rares : courtes
  snp: [_t('Cible en vue.'), _t('Je respire… feu.')],
  xbow: [_t('Deux carreaux.'), _t('En silence.')],
  flame: [_t('Qui veut du chaud ?'), _t('Ça va cramer !')],
  butch: [_t('Viande fraîche !'), _t('Ça va trancher.')],
  monk: [_t('Je ne bouge pas.'), _t('Le calme…')],
  mech: [_t('Un coup de clé !'), _t('Je blinde ça.')],
  riot: [_t('Pas de ticket ?'), _t('Derrière moi.')],
  mortar: [_t('Obus prêts !'), _t('Adieu les tomates.')],
  sentry: [_t('Cible détectée.'), _t('Surveillance.')],
  pharma: [_t('Une petite goutte ?'), _t('Potion prête.')],
  priest: [_t('Pas aujourd’hui.'), _t('Que la lumière vous garde.')],
  dogs: [_t('Wouf wouf wouf !'), _t('Grrr !')],
  carp: [_t('Un clou, deux clous…'), _t('Boulot du dimanche !')],
  orderly: [_t('Ding, dong !'), _t('Au suivant !')],
  handler: [_t('Au pied, mes toutous !'), _t('Touche pas mes chiens.')],
  genmech: [_t('Du courant !'), _t('Ça crépite !')],
  bielle: [_t('Laissez faire Mamie.'), _t('J’en ai vu d’autres.')],
  hirond: [_t('Je les vois venir.'), _t('Pas jusqu’à l’abri.')],
  veuve: [_t('Deux d’un coup.'), _t('Le tunnel ne pardonne pas.')],
  skater: [_t('Trop facile !'), _t('Je roule, je répare.')],
  ruban: [_t('Un bandage ?'), _t('Je vous emballe ça.')],
  hertz: [_t('Une petite onde.'), _t('Fréquence réglée.')],
  laughdog: [_t('Hi hi hi, wouf !'), _t('Wouf ! Hé hé !')],
  // Épiques : une phrase
  sht: [_t('Approchez, que je vous voie de près.'), _t('Plus c’est près, plus ça fait mal.')],
  mg: [_t('On va tondre la pelouse, les gars !'), _t('Pourvu qu’elle s’enraye pas cette fois…')],
  molo: [_t('C’est ma tournée, et c’est servi chaud !'), _t('Un cocktail maison pour mes invités.')],
  lead: [_t('Allez, on se bouge, plus vite, plus fort !'), _t('Personne ne lâche, c’est compris ?')],
  swat: [_t('Ne bougez pas… je ne rate jamais deux fois.'), _t('Un couteau pour chacun de vous.')],
  tesla: [_t('Haute tension. Approchez, pour voir.'), _t('Ça va grésiller dans les flaques.')],
  rocket: [_t('Reculez tous, ça va souffler !'), _t('Une roquette pour tout le groupe.')],
  assassin: [_t('Un seul coup suffit. Ma lame attend.'), _t('Le silence avant la coupe.')],
  v_hmg: [_t('Ça, c’est du calibre. Et ça ne s’enraye jamais.'), _t('Les secours ont apporté du lourd.')],
  v_medic: [_t('Les secours sont là, montrez-moi la blessure.'), _t('Tenez bon, je m’occupe de vous.')],
  v_sniper: [_t('D’ici, je vois tout. Les gros d’abord.'), _t('Un tir, et le boss tombe.')],
  v_apc: [_t('Frappez-moi, pour voir. Trente tonnes de blindage.'), _t('Rien ne passe le Mastodonte.')],
  aiguille: [_t('Reculez, je change l’aiguillage !'), _t('Changement de voie pour tout le monde.')],
  marabout: [_t('Les esprits sont avec nous, mes enfants.'), _t('Approchez, que je vous bénisse.')],
  // Légendaires : deux phrases, du caractère
  chief_police: [
    _t('Couché, les monstres ! Au fouet et au pistolet, comme au cirque.'),
    _t('Dans ma piste, c’est moi qui donne les ordres.'),
  ],
  chief_care: [
    _t('Mes sœurs, à vos postes. Nul ne meurt sans ma permission.'),
    _t('Gardez la foi, je veille sur chacun de vous.'),
  ],
  chief_trap: [_t('Mes pièges ont faim, et la forêt m’appartient.'), _t('Chaque piège est réarmé. Qu’ils viennent.')],
  chief_farm: [_t('Yi-ha ! Huit secondes, et ils sont tous à terre !'), _t('On va marquer ce troupeau au fer rouge !')],
  chief_tech: [
    _t('Rien ne se perd, tout se répare. Ma casse, mes règles.'),
    _t('Donnez-moi une clé et je vous refais un mur.'),
  ],
  chief_comm: [
    _t('Citoyens, au travail ! Le peuple compte sur nous ce soir.'),
    _t('Je ne vous promets pas l’aube. Je vous la garantis.'),
  ],
  chief_rail: [
    _t('Terminus, tout le monde descend ! Sauf vous, les morts.'),
    _t('En voiture ! Ce train ne s’arrête pour personne.'),
  ],
  // Évolutions ✦ : comme les légendaires
  k9squad: [
    _t('Mesdames et messieurs, voici le Grand Numéro !'),
    _t('Allez, mon caniche, montre-leur ce que tu sais faire !'),
  ],
  heavyflame: [_t('Tout va brûler, et je veux voir ça de près !'), _t('Plus de feu ! Encore plus de feu !')],
  autogun: [
    _t('Un tour de manège gratuit, et ça tire dans tous les sens !'),
    _t('Ça tourne, ça tire, et ça ne s’arrête plus !'),
  ],
  saint: [
    _t('La lumière nous garde. Je vois déjà la fin de la nuit.'),
    _t('Aucun de vous ne tombera tant que je prie.'),
  ],
  twocolts: [
    _t('Deux colts, deux fois plus de problèmes réglés. À la vôtre !'),
    _t('La barmaid et la tireuse, réunies pour la soirée.'),
  ],
  fauves: [_t('Rugis, mon beau ! Montre-leur qui règne ici.'), _t('Mon tigre a faim, et ce soir, c’est buffet.')],
  ringgiant: [_t('Montez sur le ring, je vous écrase tous ensemble !'), _t('Même tombé, je les emporte avec moi.')],
  gladiator: [_t('Ni dieu ni zombie ! Que le spectacle commence !'), _t('Frappez fort, je ne sens presque rien.')],
  survolte: [_t('Je suis chargé à bloc, et ça grésille de partout !'), _t('Deux professeurs, un seul éclair.')],
  balpaille: [
    _t('Venez danser, les morts ! Un, deux, trois, on brûle !'),
    _t('Le bal commence, et personne ne repart.'),
  ],
  convoi: [
    _t('Le convoi des secours est arrivé, rien ne nous arrête !'),
    _t('Trente tonnes et trois mitrailleuses. Bonne chance.'),
  ],
  pogo: [_t('Tout le monde dans la fosse, ça va secouer !'), _t('Sautez, cognez, recommencez !')],
  farceurs: [_t('Wouf ! Hi hi !'), _t('Wouf wouf, ha ha !')],
};
// après une fusion ★ : une phrase commune, sans voix
const REPLIQUES_FUSION = [_t('Plus forts à deux !'), _t('Ça, c’est du renfort !')];

// voix ElevenLabs de chaque personnage, choisie selon le genre de l'illustration (MichelleC, Dolly : voix de la bibliothèque partagée) ;
// enregistrées avec le modèle v3 en mode Créatif et une émotion par phrase ([whispers], [laughs]…) ;
// « chien » : l'aboiement vchien de src/audio.js ; absent : pas de voix (communes)
const VOIX_UNITE = {
  Adam: 'sht riot v_hmg',
  Alex: 'flame genmech heavyflame survolte',
  Anthony: 'k9squad balpaille',
  Bella: 'ruban',
  Benjamin: 'orderly chief_rail',
  Bill: 'lead aiguille',
  Brian: 'monk assassin',
  Bruce: 'mg rocket v_apc convoi',
  Callum: 'chief_trap gladiator',
  Charlie: 'pogo',
  Chris: 'mech hertz',
  Clara: 'pharma',
  Daniel: 'sentry tesla',
  Dolly: 'bielle',
  George: 'priest v_medic saint',
  Harry: 'butch ringgiant',
  Jennifer: 'handler',
  Kirsten: 'chief_farm',
  Kristen: 'xbow',
  Laura: 'hirond twocolts',
  Liam: 'autogun',
  Lily: 'molo chief_police veuve fauves',
  MichelleC: 'chief_care',
  Oliver: 'skater marabout',
  Roger: 'chief_tech',
  Sarah: 'snp chief_comm',
  Suzanne: 'swat v_sniper',
  Will: 'mortar carp',
  chien: 'dogs laughdog farceurs',
};
const VOIX_DE = {};
for (const v in VOIX_UNITE) for (const t of VOIX_UNITE[v].split(' ')) VOIX_DE[t] = v;

const REPL = { g: null, vus: new Set() };

// le personnage de la case i vient d'être posé (ou fusionné, ou d'évoluer) : réplique et voix
function repliquePose(i, mg) {
  if (!G || !G.grid[i]) return;
  // nouvelle partie : on oublie qui a déjà parlé
  if (REPL.g !== G) {
    REPL.g = G;
    REPL.vus.clear();
  }
  const t = G.grid[i].t,
    fusion = mg && mg.k === 'fuse';
  const lignes = fusion ? REPLIQUES_FUSION : REPLIQUES[t];
  if (!lignes) return;
  const premiere = !REPL.vus.has(t);
  REPL.vus.add(t);
  // une évolution ✦ parle toujours (c'est un moment rare) ; sinon 1re pose, puis 1 fois sur 3
  if (!premiere && !(mg && mg.k === 'evo') && Math.random() >= 1 / 3) return;
  const k = Math.floor(Math.random() * lignes.length);
  if (!fx5Say(i, lignes[k], { force: 1, dur: 2200 + lignes[k].length * 40 })) return;
  const voix = VOIX_DE[t];
  if (fusion || !voix) return;
  // la voix part juste après le claquement de la carte et le geste de l'unité
  setTimeout(() => (voix === 'chien' ? SFX.play('vchien') : SFX.parole('voix/' + t + (k + 1))), 260);
}
