// v450 : répliques à la pose (demande d'Amine, comme dans les jeux de cartes à personnages).
// Chaque personnage posé dit une de ses deux phrases dans la bulle du camp (game-fx5.js) et pousse une petite voix
// sans paroles (ElevenLabs, el-v*.mp3), la même en français et en anglais. Affichage seulement, aucune règle ne change.
// Pour ne pas lasser : toujours à la 1re pose d'un personnage dans la partie, ensuite 1 fois sur 3.

// deux répliques par personnage (clé = carte du moteur)
const REPLIQUES = {
  gun: [_t('Six balles, six problèmes réglés.'), _t('Une seule, mais elle vise bien.')],
  snp: [_t('Je respire… et je tire.'), _t('Cible repérée, à cinq cases.')],
  sht: [_t('Approchez, que je vous voie.'), _t('Plus c’est près, mieux c’est.')],
  xbow: [_t('Deux carreaux, deux têtes.'), _t('Silencieux et efficace.')],
  flame: [_t('Qui veut du chaud ?'), _t('Ça va sentir le roussi !')],
  mg: [_t('On va tondre la pelouse.'), _t('Pourvu qu’elle s’enraye pas…')],
  molo: [_t('C’est ma tournée !'), _t('Un cocktail maison, servi chaud.')],
  axe: [_t('Du bois ou des zombies, je fends tout.'), _t('Ma hache a soif.')],
  dog: [_t('Wouf !'), _t('Wouf wouf, hé hé !')],
  cop: [_t('Viens là que je t’empoigne.'), _t('Un bras de fer, quelqu’un ?')],
  butch: [_t('Qui veut de la viande fraîche ?'), _t('Ça va trancher.')],
  monk: [_t('Le calme avant la tempête.'), _t('Je ne bougerai pas.')],
  med: [_t('Je pédale, je soigne, je prie.'), _t('Personne ne tombe sous mes yeux.')],
  mech: [_t('Un coup de clé, et ça repart.'), _t('Ce mur, je le blinde.')],
  lead: [_t('Allez, on se bouge !'), _t('Plus vite, plus fort !')],
  riot: [_t('Pas de ticket, pas d’entrée.'), _t('Derrière moi, les amis.')],
  k9: [_t('Wouf wouf !'), _t('Grrr… wouf !')],
  swat: [_t('Ne bougez pas…'), _t('Je ne rate jamais deux fois.')],
  mortar: [_t('Les tomates, c’est fini.'), _t('Obus prêts, potager armé.')],
  sentry: [_t('Cible détectée.'), _t('Surveillance activée.')],
  pharma: [_t('Une petite goutte pour tout le monde.'), _t('Ma potion soigne tout.')],
  priest: [_t('Pas aujourd’hui, la mort.'), _t('Que la lumière vous garde.')],
  hunter: [_t('Rapide comme l’éclair !'), _t('Je grimpe et je tire.')],
  dogs: [_t('Wouf wouf wouf !'), _t('Grrr !')],
  pitch: [_t('Par ici, les moches !'), _t('Regardez-moi, rien que moi !')],
  turret: [_t('Bip. Armée.'), _t('Rotation… prête.')],
  tesla: [_t('Bzzzt !'), _t('Haute tension. Ne pas toucher.')],
  carp: [_t('J’ai mes outils et mon dimanche.'), _t('Un clou, deux clous…')],
  amb: [_t('Soignez-moi, je cogne pour deux.'), _t('Bénie et bagarreuse.')],
  doc: [_t('Une balle, une prière.'), _t('Je soigne aussi à ma façon.')],
  orderly: [_t('Ding, dong, au suivant !'), _t('Les cloches sonnent pour eux.')],
  nailer: [_t('Je vais vous clouer le bec.'), _t('Du toit au zombie, même travail.')],
  ranger: [_t('De mon temps, on visait mieux.'), _t('Pull !')],
  chief_police: [_t('Couché, les monstres !'), _t('Au fouet et au pistolet.')],
  chief_care: [_t('Mes sœurs, à vos postes.'), _t('Nul ne meurt sans ma permission.')],
  chief_trap: [_t('Mes pièges ont faim.'), _t('La forêt est à moi.')],
  chief_farm: [_t('Yi-ha ! On marque le bétail !'), _t('Huit secondes, et ils sont à terre.')],
  chief_tech: [_t('Rien ne se perd, tout se répare.'), _t('Ma casse, mes règles.')],
  chief_comm: [_t('Le peuple compte sur nous.'), _t('Au travail, citoyens !')],
  rocket: [_t('Reculez, ça va souffler !'), _t('Une roquette pour le groupe.')],
  handler: [_t('Mes toutous, au pied !'), _t('Qui touche mes chiens me touche.')],
  welder: [_t('Baissez les yeux, ça brille.'), _t('Je soude, ça tient.')],
  assassin: [_t('Un seul coup suffit.'), _t('Ma lame attend.')],
  fieldnurse: [_t('Pas de panique, je suis là.'), _t('Respirez, ça va piquer.')],
  genmech: [_t('Du courant pour tout le monde !'), _t('Mes grillages vont crépiter.')],
  v_hmg: [_t('Ça, c’est du calibre.'), _t('Je ne m’enraye jamais.')],
  v_medic: [_t('Les secours sont là.'), _t('Montrez-moi la blessure.')],
  v_sniper: [_t('Je vois tout d’ici.'), _t('Les gros d’abord.')],
  v_apc: [_t('Frappez-moi, pour voir.'), _t('Trente tonnes de blindage.')],
  k9squad: [_t('Mesdames et messieurs, le Grand Numéro !'), _t('Allez, mon caniche !')],
  heavyflame: [_t('Tout va brûler !'), _t('Plus de feu !')],
  autogun: [_t('Un tour de manège, gratuit !'), _t('Ça tourne et ça tire !')],
  saint: [_t('La lumière nous protège.'), _t('Je vois la fin de la nuit.')],
  rempart: [_t('Prochain arrêt : moi.'), _t('Personne ne me contourne.')],
  bielle: [_t('Les jeunes, laissez faire Mamie.'), _t('J’ai réparé des locos plus têtues.')],
  chief_rail: [_t('Terminus, tout le monde descend !'), _t('En voiture !')],
  hirond: [_t('Je les vois venir de loin.'), _t('Aucun n’atteindra l’abri.')],
  veuve: [_t('Mon carreau en traverse deux.'), _t('Le tunnel ne pardonne pas.')],
  aiguille: [_t('Reculez, je change l’aiguillage.'), _t('Changement de voie !')],
  rangers: [_t('En formation !'), _t('On repousse, on tient.')],
  skater: [_t('Je roule, je répare.'), _t('Trop facile !')],
  ruban: [_t('Un bandage pour les costauds.'), _t('Je vous emballe ça.')],
  marabout: [_t('Les esprits sont avec nous.'), _t('Approchez, je vais vous bénir.')],
  sauteur: [_t('Vue imprenable d’ici !'), _t('J’ai sauté plus haut que ça.')],
  hertz: [_t('Une petite onde, et ils dorment.'), _t('Fréquence réglée.')],
  laughdog: [_t('Hi hi hi, wouf !'), _t('Wouf ! Hé hé hé !')],
  twocolts: [_t('Deux colts, deux fois plus de problèmes réglés.'), _t('À la vôtre !')],
  fauves: [_t('Mon tigre a faim.'), _t('Rugis, mon beau !')],
  ringgiant: [_t('Montez sur le ring !'), _t('Je les écrase tous.')],
  gladiator: [_t('Ni dieu ni zombie !'), _t('Que le spectacle commence !')],
  survolte: [_t('Je suis chargé à bloc !'), _t('Ça grésille !')],
  balpaille: [_t('Venez danser, les morts !'), _t('Un, deux, trois, on brûle !')],
  convoi: [_t('Le convoi est arrivé !'), _t('Rien ne nous arrête.')],
  pogo: [_t('Tout le monde dans la fosse !'), _t('Ça va secouer !')],
  farceurs: [_t('Wouf ! Hi hi !'), _t('Wouf wouf, ha ha !')],
};
// après une fusion ★ : une phrase commune
const REPLIQUES_FUSION = [_t('On est plus forts à deux !'), _t('Ça, c’est du renfort !'), _t('Je me sens plus fort.')];

// la petite voix de chaque personnage (sons vhomme, vfemme… de src/audio.js) ; sans entrée : la voix d'homme
const VOIX_UNITE = {
  femme:
    'gun snp molo swat nailer chief_police chief_farm chief_comm welder hirond veuve ruban twocolts fauves fieldnurse handler',
  vieux: 'ranger aiguille marabout chief_rail',
  vieille: 'bielle chief_care',
  soeur: 'med pharma amb doc v_medic',
  moine: 'monk priest orderly saint',
  fou: 'pitch balpaille k9squad flame heavyflame survolte genmech hertz autogun',
  chien: 'dog k9 dogs laughdog farceurs',
  machine: 'sentry turret tesla mortar',
  samourai: 'assassin',
  jeune: 'skater hunter sauteur',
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
  const u = G.grid[i],
    t = u.t,
    fusion = mg && mg.k === 'fuse';
  const lignes = fusion ? REPLIQUES_FUSION : REPLIQUES[t];
  if (!lignes) return;
  const premiere = !REPL.vus.has(t);
  REPL.vus.add(t);
  // une évolution ✦ parle toujours (c'est un moment rare) ; sinon 1re pose, puis 1 fois sur 3
  if (!premiere && !(mg && mg.k === 'evo') && Math.random() >= 1 / 3) return;
  if (!fx5Say(i, fx5Pick(lignes), { force: 1, dur: 2600 })) return;
  // la voix part juste après le claquement de la carte et le geste de l'unité
  setTimeout(() => SFX.play('v' + (VOIX_DE[t] || 'homme')), 260);
}
