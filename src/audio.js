// Sons du jeu : générés en code avec Web Audio, plus des grognements de zombies enregistrés (assets/sounds, licence CC0, voir CREDITS.md).
// Expose l'objet global SFX : SFX.play('shot', écart mini, pan -1..1), SFX.night(0..1) (ambiance de nuit), SFX.music('day') (musique en boucle), SFX.sting('dawn'), SFX.toggle().
// Tout est protégé : si l'audio n'est pas disponible, le jeu continue sans son.
// v456 : vrai seulement dans la copie envoyée sur itch.io (zip limité à 1000 fichiers) : les sons y sont regroupés
// en deux paquets par tools/paquet-sons.js (.github/workflows/itch.yml)
var SONS_PAQUET = false;
const SFX = (() => {
  let ac = null,
    master = null,
    sfxG = null,
    musG = null,
    BUS = null,
    noiseBuf = null,
    amb = null,
    muted = false,
    VOL = { sfx: 1, mus: 1 };
  try {
    muted = localStorage.getItem('abri-mute') === '1';
  } catch (e) {}
  const last = {};
  function init() {
    if (ac) return ac;
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ac = new A();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ac.destination);
      // deux bus : effets sonores et musique/ambiance, réglables séparément dans les options
      sfxG = ac.createGain();
      sfxG.gain.value = VOL.sfx;
      // v-son : compresseur sur les effets, pour que les grosses nuits (dizaines de tirs) ne saturent pas
      // et que les petits sons restent audibles à côté des explosions
      try {
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.22;
        sfxG.connect(comp);
        comp.connect(master);
      } catch (e) {
        sfxG.connect(master);
      }
      musG = ac.createGain();
      musG.gain.value = VOL.mus;
      musG.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) {
      ac = null;
    }
    return ac;
  }
  // le navigateur n'autorise le son qu'après un geste du joueur
  const unlock = () => {
    if (init()) {
      loadAll();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      primeMusic();
    }
  };
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  // sons enregistrés (assets/sounds, CC0 : voir CREDITS.md), chargés au premier geste du joueur.
  // Lecture par Web Audio (léger, même avec beaucoup de tirs) ; si le chargement échoue (fichier ouvert en local), lecteur audio classique ;
  // si le son n'est pas prêt, on retombe sur le son généré.
  // [fichiers, volume, variation de hauteur, hauteur de base]
  const R3 = (p, n, s = 1) =>
    Array.from({ length: n }, (_, k) => p + String(k + s).padStart(p.endsWith('0') ? 1 : 2, '0'));
  const SAMP = {
    // v446 : bruitages générés avec ElevenLabs (demande d'Amine), préfixe el- ; voir CREDITS.md
    zgroan: [R3('zombie-', 33).concat(R3('el-zgroan', 8)), 0.5, 0.2],
    zscream: [R3('el-zscream', 4), 0.45, 0.08],
    // v450 : aboiement des chiens posés (game-repliques.js)
    vchien: [R3('el-vchien', 3), 0.4, 0.05],
    // v125 : sons trouvés par Amine (Pixabay, Sound Fishing)
    relic: [['ui-relic'], 0.55, 0],
    heli: [['fx-heli'], 0.6, 0],
    horn: [['fx-horn'], 0.55, 0],
    zdie: [R3('el-zdie', 6), 0.35, 0.12],
    mutate: [R3('el-mutate', 4), 0.6, 0],
    bow: [['fx-bow1', 'fx-bow2'], 0.45, 0.08],
    roar: [['fx-roar1', 'fx-roar2'].concat(R3('el-roar', 2)), 0.7, 0.05],
    flame: [['fx-flame'], 0.38, 0.1],
    dawn: [['amb-dawn'], 0.5, 0],
    cannon: [['fx-cannon'], 0.5, 0.08],
    bark: [['fx-bark'], 0.4, 0.12],
    weather: [['amb-rain', 'amb-storm'], 0, 0],
    ui: [['ui-select_001', 'ui-select_002', 'ui-click_001'], 0.5, 0.06],
    place: [R3('el-place', 4), 0.7, 0.06],
    fuse: [['ui-confirmation_002'], 0.7, 0],
    lvl: [['ui-confirmation_001'], 0.7, 0],
    evo: [['ui-maximize_006'], 0.7, 0],
    back: [['ui-back_001'], 0.6, 0.05],
    shot: [R3('el-shot', 4), 0.32, 0.08],
    owl: [['amb-owl1', 'amb-owl2'], 0.5, 0.04],
    bed: [['amb-crickets', 'amb-insects'], 0, 0],
    card: [R3('el-card', 3), 0.55, 0.08],
    shuffle: [R3('el-shuffle', 2), 0.5, 0.05],
    page: [['ui-page'], 0.75, 0.12, 0.92],
    cock: [['fx-cock'], 0.55, 0.05],
    mg: [R3('el-mg', 3), 0.24, 0.08, 1.1],
    snp: [R3('el-snp', 2), 0.5, 0.05],
    sht: [R3('el-sht', 3), 0.42, 0.06],
    boom: [R3('el-boom', 3), 0.7, 0.08],
    melee: [R3('el-melee', 3).concat(['fx-melee-tomahawk']), 0.5, 0.1],
    hit: [['fx-hit000', 'fx-hit001', 'fx-hit002', 'fx-hit-arrow'], 0.28, 0.12],
    bite: [R3('el-bite', 4), 0.42, 0.1],
    death: [R3('el-death', 2), 0.5, 0.04],
    breach: [R3('el-breach', 2), 0.7, 0.05],
    zap: [R3('el-zap', 2), 0.4, 0.1],
    ignite: [R3('el-ignite', 2), 0.45, 0.08],
    hammer: [R3('el-hammer', 2), 0.5, 0.05],
    // v447 : 2e lot ElevenLabs (combos, pièges, soin, ambiance) ; validé par Amine
    smoke: [R3('el-smoke', 2), 0.45, 0.08],
    shatter: [R3('el-shatter', 2), 0.5, 0.08],
    gel: [R3('el-gel', 1), 0.5, 0.05],
    toxic: [R3('el-toxic', 1), 0.45, 0.06],
    glisse: [R3('el-glisse', 1), 0.45, 0.08],
    heal: [R3('el-heal', 1), 0.45, 0.05],
    burn: [R3('el-burn', 1), 0.4, 0.08],
    snap: [R3('el-snap', 1), 0.5, 0.06],
    spike: [R3('el-spike', 1), 0.5, 0.08],
    clank: [R3('el-clank', 1), 0.5, 0.06],
    unsheathe: [R3('el-unsheathe', 1), 0.5, 0.06],
    coin: [R3('el-coin', 1), 0.45, 0.1],
    pack: [R3('el-pack', 1), 0.55, 0.04],
    wolf: [R3('el-wolf', 2), 0.45, 0.05],
    saved: [R3('el-saved', 1), 0.5, 0.04],
    air: [R3('el-air', 1), 0.55, 0.03],
    spot: [R3('el-spot', 1), 0.5, 0.03],
    shelter: [['fx-shelter000', 'fx-shelter001', 'fx-shelter002'], 0.6, 0.06],
    lost: [['fx-lost000', 'fx-lost001', 'fx-lost002'], 0.55, 0.06],
    // un zombie dévore un appât : morsure plus grave et plus discrète
    eat: [['fx-bite000', 'fx-bite001', 'fx-bite002'], 0.24, 0.1, 0.72],
  };
  const BUF = {},
    EL = {};
  let loaded = false;
  function loadAll() {
    if (loaded || !ac) return;
    loaded = true;
    for (const n in SAMP) SAMP[n][0].forEach(f => loadFile(f));
    // version itch.io : le paquet des voix arrive d'avance, sinon la première réplique tomberait à contretemps
    if (SONS_PAQUET) paquetDe('voix/').catch(() => {});
  }
  // charge un fichier de assets/sounds (décodé si possible, sinon lecteur HTML) ; la promesse se résout quand il est prêt
  const LOADING = {};
  // paquet de sons (version itch.io) : chargé une fois, index nom → [début, longueur]
  const PAQUETS = {};
  function paquetDe(f) {
    const nom = f.startsWith('voix/') ? 'paquet-voix' : 'paquet-sons';
    const lire = (ext, type) =>
      fetch('assets/sounds/' + nom + ext).then(r => {
        if (!r.ok) throw 0;
        return r[type]();
      });
    if (!PAQUETS[nom]) PAQUETS[nom] = Promise.all([lire('.json', 'json'), lire('.bin', 'arrayBuffer')]);
    return PAQUETS[nom];
  }
  // octets d'un son : son fichier, ou sa part du paquet (copie : decodeAudioData vide le tampon qu'on lui donne)
  function octetsDuSon(f, url) {
    if (!SONS_PAQUET)
      return fetch(url).then(r => {
        if (!r.ok) throw 0;
        return r.arrayBuffer();
      });
    return paquetDe(f).then(([index, tout]) => {
      const part = index[f];
      if (!part) throw 0;
      return tout.slice(part[0], part[0] + part[1]);
    });
  }
  function loadFile(f) {
    if (LOADING[f]) return LOADING[f];
    let url = 'assets/sounds/' + f + '.mp3';
    EL[f] = null;
    const html = () =>
      new Promise(res => {
        try {
          const a = new Audio();
          a.preload = 'auto';
          a.oncanplaythrough = () => res();
          a.src = url;
          EL[f] = a;
        } catch (e) {
          res();
        }
      });
    // décodage impossible dans un paquet : le lecteur classique lit la même part, recopiée dans un fichier en mémoire
    const htmlDuPaquet = () =>
      octetsDuSon(f, url)
        .then(b => {
          url = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }));
          return html();
        })
        .catch(() => {});
    if (location.protocol === 'file:' && !SONS_PAQUET) return (LOADING[f] = html());
    return (LOADING[f] = octetsDuSon(f, url)
      .then(b => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
      .then(buf => {
        BUF[f] = buf;
      })
      .catch(() => (SONS_PAQUET ? htmlDuPaquet() : html())));
  }
  // v450 : réplique parlée d'un personnage (assets/sounds/voix/), chargée à la première demande ;
  // trop tard (plus de 1,5 s), elle ne part pas, pour ne pas parler à contretemps
  function parole(f, vol = 0.75) {
    if (muted || !init()) return;
    const t0 = performance.now();
    loadFile(f).then(() => {
      if (!muted && performance.now() - t0 < 1500) playFile(f, vol, 1);
    });
  }
  function playFile(f, vol, rate) {
    if (BUF[f]) {
      const s = ac.createBufferSource();
      s.buffer = BUF[f];
      s.playbackRate.value = rate;
      const g = ac.createGain();
      g.gain.value = vol;
      s.connect(g);
      g.connect(BUS || sfxG);
      voice(BUF[f].duration / rate);
      s.start(ac.currentTime);
      return true;
    }
    const a0 = EL[f];
    if (!a0 || a0.readyState < 2) return false;
    try {
      const a = a0.cloneNode();
      voice((a0.duration || 0.5) / rate);
      a.volume = Math.max(0, Math.min(1, vol * (BUS === musG ? VOL.mus : VOL.sfx)));
      a.playbackRate = rate;
      a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = false;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      return true;
    } catch (e) {
      return false;
    }
  }
  function sample(name, vol, rate) {
    const d = SAMP[name];
    if (!d || muted || !ac) return false;
    const f = d[0][Math.floor(Math.random() * d[0].length)];
    return playFile(f, vol ?? d[1], rate ?? (d[3] || 1) * (1 + (Math.random() * 2 - 1) * d[2]));
  }
  const zombie = (vol, rate) => sample('zgroan', vol, rate);
  function noise(t, dur, { f = 1200, q = 1, type = 'bandpass', vol = 0.5, attack = 0.002, f2 } = {}) {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    fl.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(BUS || sfxG);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.05);
  }
  function tone(t, dur, { f = 220, f2, type = 'sine', vol = 0.4, attack = 0.005 } = {}) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(BUS || sfxG);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const S = {
    shot: t => {
      noise(t, 0.09, { f: 2400, q: 0.8, vol: 0.35 });
      tone(t, 0.06, { f: 180, f2: 60, vol: 0.25 });
    },
    snp: t => {
      noise(t, 0.25, { f: 1600, q: 0.6, vol: 0.55 });
      tone(t, 0.18, { f: 140, f2: 40, vol: 0.4 });
    },
    sht: t => {
      noise(t, 0.22, { f: 900, q: 0.5, vol: 0.6, type: 'lowpass' });
      tone(t, 0.12, { f: 110, f2: 40, vol: 0.4 });
    },
    mg: t => {
      for (let k = 0; k < 3; k++) noise(t + k * 0.05, 0.05, { f: 2600, q: 1, vol: 0.25 });
    },
    bow: t => {
      noise(t, 0.12, { f: 500, f2: 2500, q: 2, vol: 0.25 });
    },
    flame: t => {
      noise(t, 0.3, { f: 700, q: 0.4, vol: 0.3, type: 'lowpass', attack: 0.03 });
    },
    melee: t => {
      noise(t, 0.07, { f: 600, q: 1.5, vol: 0.35 });
      tone(t, 0.08, { f: 90, f2: 50, vol: 0.3 });
    },
    hit: t => {
      tone(t, 0.07, { f: 120, f2: 70, vol: 0.18 });
      noise(t, 0.05, { f: 400, q: 1, vol: 0.12 });
    },
    bite: t => {
      noise(t, 0.12, { f: 300, q: 2, vol: 0.4 });
      tone(t, 0.15, { f: 70, f2: 40, vol: 0.35, type: 'triangle' });
    },
    shelter: t => {
      tone(t, 0.35, { f: 60, f2: 30, vol: 0.6, type: 'triangle' });
      noise(t, 0.25, { f: 200, type: 'lowpass', vol: 0.5 });
    },
    boom: t => {
      noise(t, 1.1, { f: 900, f2: 80, type: 'lowpass', vol: 0.9, attack: 0.005 });
      tone(t, 0.8, { f: 80, f2: 25, vol: 0.7 });
    },
    lost: t => {
      noise(t, 0.25, { f: 350, q: 3, vol: 0.45 });
      noise(t + 0.05, 0.2, { f: 900, q: 4, vol: 0.25 });
    },
    zdie: t => {
      zombie(0.32, 0.95 + Math.random() * 0.4);
    },
    groan: t => {
      if (zombie(0.5, 0.7 + Math.random() * 0.35)) return;
      const f = 70 + Math.random() * 40;
      tone(t, 0.9, { f, f2: f * 0.7, type: 'sawtooth', vol: 0.08, attack: 0.15 });
      tone(t, 0.9, { f: f * 1.01, f2: f * 0.69, type: 'sawtooth', vol: 0.06, attack: 0.2 });
    },
    place: t => {
      tone(t, 0.08, { f: 220, f2: 140, vol: 0.25, type: 'triangle' });
      noise(t, 0.04, { f: 1500, vol: 0.1 });
    },
    ui: t => tone(t, 0.05, { f: 660, vol: 0.12, type: 'triangle' }),
    dawn: t => {
      [392, 494, 587, 784].forEach((f, k) => tone(t + k * 0.12, 0.6, { f, vol: 0.12, type: 'triangle' }));
    },
    mutate: t => {
      tone(t, 1.2, { f: 110, f2: 70, type: 'sawtooth', vol: 0.12, attack: 0.2 });
      tone(t, 1.2, { f: 117, f2: 73, type: 'sawtooth', vol: 0.1, attack: 0.2 });
    },
    fuse: t => {
      [330, 440, 554, 660, 880].forEach((f, k) => tone(t + k * 0.06, 0.35, { f, vol: 0.13, type: 'triangle' }));
      noise(t + 0.25, 0.4, { f: 5000, q: 2, vol: 0.08 });
    },
    evo: t => {
      [262, 330, 392].forEach(f => {
        tone(t, 1.1, { f, f2: f * 2, vol: 0.09, type: 'sawtooth', attack: 0.3 });
        tone(t, 1.1, { f: f * 1.01, f2: f * 2.02, vol: 0.07, type: 'triangle', attack: 0.3 });
      });
      noise(t + 0.8, 0.6, { f: 6000, q: 3, vol: 0.1 });
    },
    lvl: t => {
      [523, 659, 784, 1047].forEach((f, k) => tone(t + k * 0.09, 0.4, { f, vol: 0.13, type: 'square' }));
    },
    // mort d’un survivant nommé : chute sourde puis trois notes graves qui s’éteignent
    death: t => {
      tone(t, 0.4, { f: 90, f2: 34, vol: 0.45, type: 'triangle' });
      noise(t, 0.25, { f: 380, type: 'lowpass', vol: 0.3 });
      [330, 277, 220].forEach((f, k) => {
        tone(t + 0.15 + k * 0.28, 0.9, { f, vol: 0.09, type: 'triangle', attack: 0.02 });
        tone(t + 0.15 + k * 0.28, 0.9, { f: f / 2, vol: 0.05, type: 'sine', attack: 0.02 });
      });
    },
    // v-son : nouveaux sons de combat (armes qui n’avaient que le son générique, événements muets)
    // ruée de l’aube : la horde hurle (rugissement aigu + grognements)
    howl: t => {
      if (!sample('zscream')) sample('roar', 0.5, 1.28 + Math.random() * 0.08);
      setTimeout(() => zombie(0.3, 0.8), 180);
      setTimeout(() => zombie(0.25, 1.05), 420);
      if (!BUF['fx-roar1'] && !BUF['fx-roar2'])
        [0, 0.15].forEach(d => tone(t + d, 1.1, { f: 180, f2: 90, type: 'sawtooth', vol: 0.08, attack: 0.12 }));
    },
    // décharge électrique (Tour à éclairs, Survolté)
    zap: t => {
      for (let k = 0; k < 4; k++) noise(t + k * 0.022, 0.03, { f: 3000 + Math.random() * 3000, q: 5, vol: 0.2 });
      tone(t, 0.16, { f: 1200, f2: 140, type: 'sawtooth', vol: 0.06 });
    },
    // lame qui tranche (Samouraï)
    slash: t => {
      noise(t, 0.12, { f: 3200, f2: 900, q: 2.5, vol: 0.3, attack: 0.01 });
      tone(t + 0.05, 0.2, { f: 2600, f2: 2400, vol: 0.025, type: 'sine' });
      sample('hit', 0.18);
    },
    // coup de fouet ou de lasso (Dompteuse, Reine du rodéo)
    whip: t => {
      noise(t, 0.07, { f: 700, f2: 4500, q: 1.5, vol: 0.16, attack: 0.03 });
      noise(t + 0.07, 0.025, { f: 5200, q: 2, vol: 0.38 });
    },
    // mâchoire de piège qui se referme (Croc-de-loup, Croc-d’ours, filet)
    snap: t => {
      noise(t, 0.04, { f: 2600, q: 3, vol: 0.32 });
      tone(t, 0.18, { f: 1450, vol: 0.05, type: 'triangle' });
      tone(t, 0.14, { f: 1930, vol: 0.035, type: 'triangle' });
      tone(t, 0.1, { f: 130, f2: 60, vol: 0.3 });
    },
    // pieux, ronces, tessons : on s’empale
    spike: t => {
      noise(t, 0.09, { f: 650, type: 'lowpass', vol: 0.35 });
      tone(t, 0.1, { f: 170, f2: 60, vol: 0.25, type: 'triangle' });
      noise(t + 0.02, 0.05, { f: 1800, q: 2, vol: 0.12 });
    },
    // soin : petit carillon doux (joué souvent, donc discret)
    heal: t => {
      tone(t, 0.3, { f: 988, vol: 0.035, type: 'sine', attack: 0.02 });
      tone(t + 0.07, 0.4, { f: 1319, vol: 0.03, type: 'sine', attack: 0.02 });
    },
    // fumigène qui se libère
    smoke: t => {
      noise(t, 1.1, { f: 3500, type: 'highpass', vol: 0.16, attack: 0.06 });
      noise(t, 0.5, { f: 600, type: 'lowpass', vol: 0.12, attack: 0.03 });
    },
    // un mur en bois s’embrase
    ignite: t => {
      noise(t, 0.5, { f: 220, f2: 1800, q: 0.8, vol: 0.3, attack: 0.08 });
      sample('flame', 0.3, 0.8);
    },
    // le bois brûle : crépitements
    burn: t => {
      for (let k = 0; k < 6; k++)
        noise(t + Math.random() * 0.45, 0.015 + Math.random() * 0.02, {
          f: 1800 + Math.random() * 2500,
          q: 3,
          vol: 0.07 + Math.random() * 0.05,
        });
    },
    // brèche : le bois cède, la maison encaisse
    breach: t => {
      noise(t, 0.08, { f: 2000, q: 2.5, vol: 0.35 });
      noise(t + 0.06, 0.3, { f: 700, q: 1, vol: 0.3 });
      tone(t, 0.5, { f: 75, f2: 32, vol: 0.5, type: 'triangle' });
      sample('shelter', 0.55, 0.82);
    },
    // « Increvable ! » : un survivant échappe à la mort
    saved: t => {
      [392, 523, 784].forEach((f, k) => tone(t + k * 0.07, 0.35, { f, vol: 0.07, type: 'square' }));
      tone(t + 0.21, 0.8, { f: 1568, vol: 0.04, type: 'sine' });
    },
    // pose d’un mur : deux coups de marteau
    hammer: t => {
      [0, 0.12].forEach((d, k) => {
        noise(t + d, 0.07, { f: 900 - k * 200, type: 'lowpass', vol: 0.35 });
        tone(t + d, 0.09, { f: 150 - k * 20, f2: 70, vol: 0.3, type: 'triangle' });
        noise(t + d, 0.02, { f: 3000, q: 3, vol: 0.12 });
      });
    },
    // pose d’un piège : cliquetis métallique qu’on arme
    clank: t => {
      noise(t, 0.03, { f: 3200, q: 4, vol: 0.2 });
      tone(t, 0.12, { f: 1100, vol: 0.05, type: 'triangle' });
      noise(t + 0.09, 0.03, { f: 2600, q: 4, vol: 0.22 });
      tone(t + 0.09, 0.2, { f: 1650, vol: 0.04, type: 'triangle' });
    },
    // pose d’un combattant de mêlée : arme qu’on dégaine
    unsheathe: t => {
      noise(t, 0.28, { f: 2400, f2: 6500, q: 2.5, vol: 0.14, attack: 0.04 });
      tone(t + 0.22, 0.45, { f: 3100, vol: 0.022, type: 'sine' });
      tone(t + 0.22, 0.35, { f: 4650, vol: 0.012, type: 'sine' });
    },
    // v170 : sons des animations de cartes
    no: t => {
      tone(t, 0.09, { f: 180, f2: 150, vol: 0.14, type: 'square' });
      tone(t + 0.1, 0.12, { f: 150, f2: 120, vol: 0.14, type: 'square' });
    },
    thud: t => {
      tone(t, 0.16, { f: 95, f2: 38, vol: 0.45, type: 'triangle' });
      noise(t, 0.12, { f: 420, type: 'lowpass', vol: 0.3 });
    },
    coin: t => {
      tone(t, 0.09, { f: 1320, vol: 0.08, type: 'square' });
      tone(t + 0.06, 0.16, { f: 1760, vol: 0.07, type: 'square' });
    },
    shuffle: t => {
      for (let k = 0; k < 7; k++) noise(t + k * 0.045, 0.035, { f: 2600 + k * 120, q: 1.2, vol: 0.14 });
    },
    whoosh: t => {
      noise(t, 0.25, { f: 400, f2: 2400, q: 1, vol: 0.18, attack: 0.06 });
    },
    pack: t => {
      noise(t, 0.5, { f: 5000, f2: 600, type: 'lowpass', vol: 0.45, attack: 0.005 });
      [523, 659, 784].forEach((f, k) => tone(t + 0.05 + k * 0.07, 0.5, { f, vol: 0.1, type: 'triangle' }));
    },
    tick: t => {
      noise(t, 0.018, { f: 3200, q: 2, vol: 0.12 });
    },
    bell: t => {
      [1047, 1319, 1568].forEach((f, k) => {
        tone(t + k * 0.05, 1.1, { f, vol: 0.08, type: 'sine' });
        tone(t + k * 0.05, 0.6, { f: f * 2.76, vol: 0.025, type: 'sine' });
      });
    },
    crack: t => {
      noise(t, 0.06, { f: 2400, q: 3, vol: 0.3 });
      noise(t + 0.05, 0.09, { f: 900, q: 2, vol: 0.25 });
      tone(t, 0.4, { f: 90, f2: 60, vol: 0.12, type: 'sawtooth', attack: 0.02 });
    },
    rare: t => {
      [392, 523, 659, 784, 1047].forEach((f, k) => tone(t + k * 0.07, 0.7, { f, vol: 0.11, type: 'triangle' }));
      noise(t + 0.3, 0.6, { f: 7000, q: 3, vol: 0.09 });
    },
    // déblocage d’une carte (collection) : grondement qui monte pendant que la carte tremble
    rumble: t => {
      noise(t, 1.7, { f: 90, f2: 420, type: 'lowpass', vol: 0.35, attack: 1.4 });
    },
    // déblocage d’une carte : la coque grise vole en éclats
    shatter: t => {
      noise(t, 0.55, { f: 3200, f2: 1200, q: 1.2, vol: 0.4 });
      tone(t, 0.5, { f: 80, f2: 35, vol: 0.35 });
      for (let k = 0; k < 8; k++)
        tone(t + Math.random() * 0.35, 0.08 + Math.random() * 0.12, {
          f: 2200 + Math.random() * 3000,
          vol: 0.05,
          type: 'triangle',
        });
    },
  };
  // v115 : nombre de sons joués en même temps plafonné (10, ou 5 en mode économie) : au-delà, on n'entend plus rien de plus,
  // mais chaque son coûte du calcul, surtout sur un petit téléphone pendant les grosses nuits
  let voices = 0,
    maxVoices = 10;
  const voice = d => {
    voices++;
    setTimeout(
      () => {
        voices = Math.max(0, voices - 1);
      },
      Math.min(3000, Math.max(80, d * 1000)),
    );
  };
  // v-son : les sons importants (explosion, mort, maison touchée…) passent même quand le plafond est atteint par les tirs
  const PRIO = new Set([
    'boom',
    'death',
    'lost',
    'shelter',
    'roar',
    'horn',
    'howl',
    'breach',
    'saved',
    'heli',
    'mutate',
  ]);
  // son placé à gauche ou à droite selon l’endroit de la carte (pan de -1 à 1)
  function panBus(pan) {
    if (!pan || !ac.createStereoPanner) return null;
    const n = ac.createStereoPanner();
    n.pan.value = Math.max(-1, Math.min(1, pan));
    n.connect(sfxG);
    return n;
  }
  function play(name, gap = 0.06, pan) {
    if (muted || !init() || !(S[name] || SAMP[name])) return;
    if (voices >= maxVoices && !(PRIO.has(name) && voices < maxVoices + 4)) return;
    const prevBus = BUS;
    try {
      const t = ac.currentTime;
      if (last[name] && t - last[name] < gap) return;
      last[name] = t;
      BUS = panBus(pan) || prevBus;
      if (sample(name)) return;
      // un son sans version de secours générée (voix des personnages) : rien tant que le fichier n'est pas prêt
      if (!S[name]) return;
      voice(0.3);
      S[name](t + 0.01);
    } catch (e) {
    } finally {
      BUS = prevBus;
    }
  }
  // ambiance de nuit : vent filtré + grondement sourd + nappe musicale sombre, dont le volume suit l'obscurité ;
  // par-dessus, des bruits lointains au hasard : hiboux, loups, grognements de zombies, et quelques notes de musique.
  let music = null,
    nextEvt = 0,
    nextNote = 0,
    weather = null;
  const bed = {};
  // un son qui glisse d'une fréquence à l'autre en suivant une courbe, avec un léger vibrato (loup, hibou)
  function glide(t, pts, { type = 'sine', vol = 0.08, vib = 0, vibF = 5, lp = 1800 } = {}) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(pts[0][1], t);
    pts.slice(1).forEach(([dt, f]) => o.frequency.linearRampToValueAtTime(f, t + dt));
    const dur = pts[pts.length - 1][0];
    let lfo = null;
    if (vib) {
      lfo = ac.createOscillator();
      lfo.frequency.value = vibF;
      const lg = ac.createGain();
      lg.gain.value = vib;
      lfo.connect(lg);
      lg.connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.25, dur * 0.2));
    g.gain.setValueAtTime(vol, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(fl);
    fl.connect(g);
    g.connect(musG);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const AMB = {
    // hibou : « hou… hou-hou-houuu »
    owl: t => {
      const f = 360 + Math.random() * 40,
        v = 0.05;
      [
        [0, 0.45],
        [0.75, 0.22],
        [1.02, 0.22],
        [1.3, 0.7],
      ].forEach(([d, l]) =>
        glide(
          t + d,
          [
            [0, f * 1.04],
            [l * 0.3, f],
            [l, f * 0.9],
          ],
          { vol: v, lp: 900 },
        ),
      );
    },
    // loup au loin : un long hurlement qui monte puis redescend, parfois deux loups
    wolf: t => {
      const f = 260 + Math.random() * 60;
      glide(
        t,
        [
          [0, f],
          [0.6, f * 1.9],
          [2.2, f * 1.75],
          [3.2, f * 1.3],
        ],
        { type: 'triangle', vol: 0.045, vib: 9, vibF: 5.5, lp: 1300 },
      );
      if (Math.random() < 0.5) {
        const g2 = f * 1.12;
        glide(
          t + 1.1,
          [
            [0, g2],
            [0.5, g2 * 1.8],
            [2, g2 * 1.6],
            [2.8, g2 * 1.2],
          ],
          { type: 'triangle', vol: 0.03, vib: 8, vibF: 6, lp: 1100 },
        );
      }
    },
    // grognement de zombie lointain
    groan: t => {
      if (zombie(0.16, 0.6 + Math.random() * 0.3)) return;
      const f = 60 + Math.random() * 35;
      glide(
        t,
        [
          [0, f],
          [0.5, f * 1.15],
          [1.4, f * 0.75],
        ],
        { type: 'sawtooth', vol: 0.035, vib: 4, vibF: 9, lp: 420 },
      );
      glide(
        t + 0.08,
        [
          [0, f * 1.5],
          [0.6, f * 1.6],
          [1.3, f * 1.1],
        ],
        { type: 'sawtooth', vol: 0.02, lp: 380 },
      );
    },
    // craquement de branche
    crack: t => {
      noise(t, 0.06, { f: 2200, q: 3, vol: 0.08 });
      noise(t + 0.07, 0.04, { f: 1800, q: 3, vol: 0.05 });
    },
  };
  // notes de musique : gamme mineure grave, sons doux et longs (comme un piano étouffé)
  const SCALE = [110, 123.5, 130.8, 146.8, 164.8, 174.6, 196, 220, 246.9, 261.6];
  function note(t, f, vol) {
    tone(t, 3.2, { f, vol, type: 'sine', attack: 0.02 });
    tone(t, 2.4, { f: f * 2, vol: vol * 0.25, type: 'triangle', attack: 0.02 });
  }
  function night(k) {
    if (!ac || muted) return;
    try {
      if (!amb) {
        const s = ac.createBufferSource();
        s.buffer = noiseBuf;
        s.loop = true;
        const fl = ac.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.value = 380;
        const g = ac.createGain();
        g.gain.value = 0;
        const o = ac.createOscillator();
        o.type = 'sine';
        o.frequency.value = 48;
        const og = ac.createGain();
        og.gain.value = 0.5;
        s.connect(fl);
        fl.connect(g);
        o.connect(og);
        og.connect(g);
        g.connect(musG);
        s.start();
        o.start();
        amb = { g };
      }
      amb.g.gain.setTargetAtTime(0.16 * k, ac.currentTime, 0.3);
      // v124 : grillons et insectes enregistrés, en boucle, qui montent avec la nuit
      ['amb-crickets', 'amb-insects', 'amb-rain', 'amb-storm'].forEach((f, i) => {
        const L = bed[f];
        if (!L && BUF[f]) {
          const s = ac.createBufferSource();
          s.buffer = BUF[f];
          s.loop = true;
          const g = ac.createGain();
          g.gain.value = 0;
          s.connect(g);
          g.connect(musG);
          s.start();
          bed[f] = { g };
        } else if (!L && EL[f] && EL[f].readyState >= 2 && !EL[f].loop) {
          const a = EL[f];
          a.loop = true;
          a.volume = 0;
          const pr = a.play();
          if (pr && pr.catch) pr.catch(() => {});
          bed[f] = { a };
        }
        const B = bed[f];
        if (!B) return;
        const v = i < 2 ? (i ? 0.22 : 0.38) * k * (weather ? 0.4 : 1) : weather === f ? 0.55 * Math.max(k, 0.3) : 0;
        if (B.g) B.g.gain.setTargetAtTime(v, ac.currentTime, 0.8);
        else B.a.volume = Math.max(0, Math.min(1, v * VOL.mus));
      });
      // nappe : accord de la mineur très grave qui respire lentement
      if (!music) {
        const g = ac.createGain();
        g.gain.value = 0;
        const fl = ac.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.value = 600;
        fl.connect(g);
        g.connect(musG);
        [55, 82.4, 110, 130.8].forEach((f, i) => {
          const o = ac.createOscillator();
          o.type = i % 2 ? 'triangle' : 'sawtooth';
          o.frequency.value = f * (1 + (i - 1.5) * 0.002);
          const og = ac.createGain();
          og.gain.value = i === 0 ? 0.35 : 0.18;
          const l = ac.createOscillator();
          l.frequency.value = 0.05 + i * 0.03;
          const lg = ac.createGain();
          lg.gain.value = og.gain.value * 0.6;
          l.connect(lg);
          lg.connect(og.gain);
          o.connect(og);
          og.connect(fl);
          o.start();
          l.start();
        });
        music = { g };
      }
      const real = mReal();
      music.g.gain.setTargetAtTime(real ? 0 : 0.07 * k, ac.currentTime, 0.8);
      const t = ac.currentTime;
      if (k < 0.6) {
        nextEvt = t + 3;
        nextNote = t + 2;
        return;
      }
      if (t > nextEvt) {
        const r = Math.random(),
          e = r < 0.32 ? 'owl' : r < 0.55 ? 'wolf' : r < 0.9 ? 'groan' : 'crack';
        BUS = musG;
        try {
          if (!((e === 'owl' || e === 'wolf') && sample(e, 0.35 + Math.random() * 0.25))) AMB[e](t + 0.05);
        } finally {
          BUS = null;
        }
        nextEvt = t + 4 + Math.random() * 7;
      }
      if (t > nextNote && !real) {
        BUS = musG;
        try {
          const f = SCALE[Math.floor(Math.random() * SCALE.length)];
          note(t + 0.05, f, 0.035);
          if (Math.random() < 0.4) note(t + 0.9, SCALE[Math.floor(Math.random() * SCALE.length)], 0.025);
        } finally {
          BUS = null;
        }
        nextNote = t + 3.5 + Math.random() * 4;
      }
    } catch (e) {}
  }
  // v192 : vraies musiques (ElevenLabs, voir CREDITS.md) : menu, jour, nuit, boss en boucle ; aube, défaite, victoire jouées une fois.
  // Lues en streaming par 3 lecteurs audio réutilisés (léger en mémoire ; chaque morceau ne se télécharge que quand il joue),
  // branchés sur le bus « Musique et ambiance ». Deux lecteurs se relaient pour les boucles (fondu enchaîné), le 3ᵉ joue les morceaux courts.
  // [volume, durée du fondu de boucle en s]
  const MT = {
    menu: [0.5, 4],
    day: [0.45, 2.5],
    night: [0.55, 4],
    boss: [0.5, 2.5],
    dawn: [0.9],
    defeat: [0.8],
    victory: [0.65],
  };
  const MP = [];
  let mWant = null,
    mCur = null,
    mI = 0,
    loopG = null,
    duckT = null;
  const mUrl = n => 'assets/sounds/music-' + n + '.mp3';
  function players() {
    if (MP.length) return MP;
    for (let k = 0; k < 3; k++) {
      const a = new Audio();
      a.preload = 'none';
      const P = { a, g: null, v: 0, n: null };
      if (location.protocol !== 'file:' && ac.createMediaElementSource)
        try {
          if (!loopG) {
            loopG = ac.createGain();
            loopG.connect(musG);
          }
          const s = ac.createMediaElementSource(a);
          P.g = ac.createGain();
          P.g.gain.value = 0;
          s.connect(P.g);
          P.g.connect(k < 2 ? loopG : musG);
        } catch (e) {
          P.g = null;
        }
      if (!P.g) a.volume = 0;
      MP.push(P);
    }
    return MP;
  }
  function mVol(P, v, tc) {
    P.v = v;
    try {
      if (P.g) P.g.gain.setTargetAtTime(v, ac.currentTime, tc);
      else P.a.volume = Math.max(0, Math.min(1, v * VOL.mus));
    } catch (e) {}
  }
  function mStart(P, n, tc) {
    clearTimeout(P.st);
    try {
      if (P.n !== n) {
        P.n = n;
        P.a.src = mUrl(n);
      } else P.a.currentTime = 0;
      const pr = P.a.play();
      if (pr && pr.catch) pr.catch(() => {});
    } catch (e) {}
    mVol(P, MT[n][0], tc);
  }
  function mStop(P, tc) {
    mVol(P, 0, tc);
    clearTimeout(P.st);
    P.st = setTimeout(
      () => {
        if (!P.v)
          try {
            P.a.pause();
          } catch (e) {}
      },
      tc * 4000 + 200,
    );
  }
  // appelé à chaque image : morceau voulu (ou null pour le silence)
  function mTick() {
    if (!ac || !primed || document.hidden) return;
    const L = players();
    if (mWant !== mCur) {
      if (mCur) mStop(L[mI], 0.6);
      mCur = mWant;
      if (mCur) {
        mStop(L[mI], 0.6);
        mI ^= 1;
        mStart(L[mI], mCur, 0.8);
      }
    }
    if (!mCur) return;
    const P = L[mI],
      a = P.a,
      X = MT[mCur][1];
    if (a.duration && a.currentTime > a.duration - X) {
      mStop(P, X / 4);
      mI ^= 1;
      mStart(L[mI], mCur, X / 4);
    } else if (a.paused && !a.ended && a.readyState >= 2)
      try {
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) {}
  }
  const mReal = () => !!(mCur && MP[mI] && MP[mI].a.readyState >= 2);
  // iPhone : un lecteur ne peut jouer que s’il a été lancé une fois pendant un toucher du joueur, d’où ce lancement-arrêt au premier geste
  let primed = false;
  function primeMusic() {
    if (primed) return;
    primed = true;
    try {
      players().forEach((P, k) => {
        try {
          P.n = k ? 'dawn' : 'menu';
          P.a.src = mUrl(P.n);
          const pr = P.a.play(),
            off = () => {
              if (!P.v)
                try {
                  P.a.pause();
                } catch (e) {}
            };
          if (pr && pr.then) pr.then(off, () => {});
          else off();
        } catch (e) {}
      });
    } catch (e) {}
  }
  function setMusic(n) {
    if (muted) n = null;
    mWant = n;
    try {
      mTick();
    } catch (e) {}
  }
  // morceau joué une fois ; la boucle en cours baisse pendant ce temps
  function sting(n) {
    if (muted || !init() || !primed || !MT[n]) return;
    try {
      const P = players()[2];
      mStart(P, n, 0.05);
      if (loopG) {
        loopG.gain.setTargetAtTime(0.2, ac.currentTime, 0.3);
        clearTimeout(duckT);
        duckT = setTimeout(
          () => {
            try {
              loopG.gain.setTargetAtTime(1, ac.currentTime, 1.2);
            } catch (e) {}
          },
          Math.max(2, (P.a.duration || 9) - 1.5) * 1000,
        );
      }
    } catch (e) {}
  }
  // jeu en arrière-plan (téléphone verrouillé, autre onglet) : on coupe tout
  document.addEventListener('visibilitychange', () => {
    try {
      if (!ac) return;
      if (document.hidden) {
        MP.forEach(P => {
          try {
            P.a.pause();
          } catch (e) {}
        });
        ac.suspend().catch(() => {});
      } else if (!muted) {
        ac.resume().catch(() => {});
        if (mCur && MP[mI]) {
          const a = MP[mI].a;
          try {
            const pr = a.play();
            if (pr && pr.catch) pr.catch(() => {});
          } catch (e) {}
        }
      }
    } catch (e) {}
  });
  function toggle() {
    muted = !muted;
    for (const f in bed)
      if (bed[f].a) {
        try {
          muted ? bed[f].a.pause() : bed[f].a.play();
        } catch (e) {}
      }
    try {
      localStorage.setItem('abri-mute', muted ? '1' : '0');
    } catch (e) {}
    if (init()) {
      master.gain.setTargetAtTime(muted ? 0 : 0.55, ac.currentTime, 0.05);
      if (!muted) unlock();
    }
    if (muted) setMusic(null);
    return muted;
  }
  // volumes des options (0 à 1)
  function setVol(sfx, mus) {
    VOL.sfx = sfx;
    VOL.mus = mus;
    if (sfxG) {
      sfxG.gain.setTargetAtTime(sfx, ac.currentTime, 0.05);
      musG.gain.setTargetAtTime(mus, ac.currentTime, 0.05);
    }
    MP.forEach(P => {
      if (!P.g) mVol(P, P.v);
    });
  }
  return {
    play,
    parole,
    night,
    music: setMusic,
    sting,
    toggle,
    setVol,
    setWeather: w => {
      weather = w;
    },
    setMaxVoices: n => {
      maxVoices = n;
    },
    get muted() {
      return muted;
    },
  };
})();
