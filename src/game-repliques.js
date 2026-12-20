// v450 : les personnages parlent quand on les pose (demande d'Amine, comme dans les jeux de cartes à personnages).
// Choix d'Amine : une vraie voix, en anglais seulement quelle que soit la langue du jeu, et sans texte à l'écran.
// À partir de rare : 2 répliques enregistrées par personnage (ElevenLabs, modèle v3 en mode Créatif,
// assets/sounds/voix/<carte><1|2>.mp3), plus longues selon la rareté ; les communes restent muettes ; les chiens aboient.
// Son seulement, aucune règle ne change. Pour ne pas lasser : toujours à la 1re pose d'un personnage dans la partie,
// ensuite 1 fois sur 3 ; une évolution parle toujours ; une fusion ne dit rien.

// texte enregistré de chaque réplique (balise d'émotion v3 comprise), pour en refaire une avec la même voix ;
// l'ordre compte : la 1re va avec voix/<carte>1.mp3
const REPLIQUES_EN = {
  snp: ['[whispers] Target in sight.', '[calm, focused] Breathe… [sharp exhale] fire.'],
  sht: ['[menacing] Come closer, let me see you up close.', '[dark laugh] The closer you are, the more it hurts.'],
  xbow: ['[playful] Two bolts.', '[whispers] Nice and quiet.'],
  flame: ['[maniacal laugh] Who wants it hot?', '[shouting excitedly] Burn, baby!'],
  mg: ['[excited shout] Time to mow the lawn, boys!', '[nervous] Please don’t jam on me this time…'],
  molo: ['[flirty, laughing] This round’s on me, served hot!', '[smug] A house cocktail for my guests.'],
  butch: ['[growling, hungry] Fresh meat!', '[dark chuckle] Time to chop.'],
  monk: ['[calm, serene] I will not move.', '[deep breath] Calm…'],
  mech: ['[cheerful] One twist, done!', '[confident] I’ll armor it.'],
  lead: ['[shouting, motivating] Come on, move it, faster, harder!', '[stern] Nobody quits, understood?'],
  riot: ['[gruff, mocking] No ticket?', '[protective, firm] Get behind me.'],
  swat: ['[whispers, dangerous] Hold still… I never miss twice.', '[playful, menacing] One knife for each of you.'],
  mortar: ['[proud] Shells ready!', '[sighs] Bye, tomatoes.'],
  sentry: ['[robotic, flat] Target detected.', '[robotic, flat] Watching.'],
  pharma: ['[sweetly] A little drop?', '[giggles] Potion’s ready.'],
  priest: ['[defiant] Not today.', '[solemn] Light keep you.'],
  tesla: ['[robotic, ominous] High voltage. Come closer, go on.', '[robotic, amused] The puddles are gonna sizzle.'],
  carp: ['[humming, cheerful] One nail, two nails…', '[happy] Sunday job!'],
  orderly: ['[laughs] Ding, dong!', '[shouting] Next!'],
  chief_police: [
    '[commanding, cracking whip] Down, monsters! Whip and pistol, just like the circus.',
    '[proud] In my ring, I give the orders.',
  ],
  chief_care: [
    '[firm, motherly] Sisters, to your posts. No one dies without my leave.',
    '[gentle] Keep the faith, I watch over every one of you.',
  ],
  chief_trap: [
    '[growling, low] My traps are hungry, and the forest is mine.',
    '[cold] Every trap is reset. Let them come.',
  ],
  chief_farm: [
    '[whooping] Yee-haw! Eight seconds and they’re all down!',
    '[laughing] Time to brand this herd red-hot!',
  ],
  chief_tech: [
    '[gruff, proud] Nothing’s lost, everything’s fixed. My yard, my rules.',
    '[chuckles] Give me a wrench and I’ll rebuild your wall.',
  ],
  chief_comm: [
    '[rallying, megaphone] Citizens, to work! The people count on us tonight.',
    '[confident] I don’t promise you dawn. I guarantee it.',
  ],
  rocket: ['[shouting] Everybody back, it’s gonna blow!', '[laughs] One rocket for the whole group.'],
  handler: ['[cooing] Heel, doggies!', '[angry] Hands off my dogs.'],
  assassin: ['[calm, cold] One strike is enough. My blade waits.', '[whispers] Silence before the cut.'],
  genmech: ['[mad scientist laugh] Power!', '[excited] It’s crackling!'],
  v_hmg: ['[proud laugh] Now that’s a caliber. And it never jams.', '[confident] Rescue brought the heavy stuff.'],
  v_medic: ['[reassuring] Help has arrived, show me the wound.', '[gentle] Hang on, I’ve got you.'],
  v_sniper: [
    '[focused, quiet] From here I see everything. Big ones first.',
    '[cocky] One shot, and the boss goes down.',
  ],
  v_apc: ['[taunting laugh] Go on, hit me. Thirty tons of armor.', '[booming] Nothing gets past the Mastodon.'],
  k9squad: [
    '[showman, booming] Ladies and gentlemen, the Big Act!',
    '[excited] Go on, poodle, show them what you can do!',
  ],
  heavyflame: [
    '[maniacal] Everything will burn, and I want a front-row seat!',
    '[screaming with joy] More fire! Even more fire!',
  ],
  autogun: [
    '[laughing wildly] A free carousel ride, shooting every which way!',
    '[excited] It spins, it shoots, and it never stops!',
  ],
  saint: [
    '[serene, glowing] The light guards us. I can already see the end of the night.',
    '[solemn] None of you will fall while I pray.',
  ],
  bielle: ['[chuckles] Let Granny handle it.', '[amused] Seen worse.'],
  chief_rail: [
    '[booming] Last stop, everybody off! [dark chuckle] Not you, dead ones.',
    '[shouting] All aboard! This train stops for no one.',
  ],
  hirond: ['[determined] I see them coming.', '[fierce] Not to the shelter.'],
  veuve: ['[cold, menacing] Two at once.', '[whispers ominously] The tunnel never forgives.'],
  aiguille: ['[shouting] Back off, I’m switching the tracks!', '[grumpy] Track change for everyone.'],
  skater: ['[laughs] Too easy!', '[relaxed] Roll and fix.'],
  ruban: ['[warm] Need a bandage?', '[playful] Let me wrap that.'],
  marabout: ['[mystical] The spirits are with us, my children.', '[warm, chanting] Come closer, let me bless you.'],
  hertz: ['[nerdy, excited] One little wave.', '[satisfied] Frequency set.'],
  twocolts: [
    '[laughs] Two colts, twice the problems solved. Cheers!',
    '[flirty] The barmaid and the gunslinger, together tonight.',
  ],
  fauves: [
    '[commanding] Roar, my beauty! Show them who rules here.',
    '[purring, amused] My tiger’s hungry, and tonight it’s a buffet.',
  ],
  ringgiant: ['[roaring] Get in the ring, I’ll crush you all at once!', '[grim] Even down, I take them with me.'],
  gladiator: [
    '[shouting, rebellious] No gods, no zombies! Let the show begin!',
    '[mocking laugh] Hit hard, I barely feel a thing.',
  ],
  survolte: ['[crazed laugh] I’m fully charged, and everything’s sizzling!', '[excited] Two professors, one bolt.'],
  balpaille: [
    '[creepy, singing] Come dance, you dead! One, two, three, burn!',
    '[sinister chuckle] The ball begins, and nobody leaves.',
  ],
  convoi: [
    '[triumphant] The rescue convoy is here, nothing stops us!',
    '[cocky] Thirty tons and three machine guns. Good luck.',
  ],
  pogo: ['[yelling, hyped] Everybody in the pit, it’s gonna shake!', '[chanting] Jump, smash, repeat!'],
};

// voix ElevenLabs de chaque personnage, choisie selon le genre de l'illustration (MichelleC, Dolly : bibliothèque partagée) ;
// « chien » : l'aboiement vchien de src/audio.js ; absent : muet (communes)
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

// le personnage de la case i vient d'être posé (ou d'évoluer) : il dit une de ses répliques
function repliquePose(i, mg) {
  if (!G || !G.grid[i] || TTL || (mg && mg.k === 'fuse')) return;
  const t = G.grid[i].t,
    voix = VOIX_DE[t];
  if (!voix) return;
  // nouvelle partie : on oublie qui a déjà parlé
  if (REPL.g !== G) {
    REPL.g = G;
    REPL.vus.clear();
  }
  const premiere = !REPL.vus.has(t);
  REPL.vus.add(t);
  if (!premiere && !(mg && mg.k === 'evo') && Math.random() >= 1 / 3) return;
  // la voix part juste après le claquement de la carte et le geste de l'unité
  const k = Math.random() < 0.5 ? 1 : 2;
  setTimeout(() => (voix === 'chien' ? SFX.play('vchien') : SFX.parole('voix/' + t + k)), 260);
}
