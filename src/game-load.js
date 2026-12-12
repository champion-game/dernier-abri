/* v244 : chargement des images (v254 : étape, pourcentage et astuces sur l'écran de chargement).
   1. Au lancement, l'écran de chargement (#boot, dans index.html) attend l'essentiel : la page et ses images,
      les sprites du plateau, les cadres de cartes et les cartes du deck. Il ne s'affiche qu'au bout de 0,4 s
      (style.css), donc pas du tout quand tout est déjà sur l'appareil ; il disparaît au plus tard après 12 s.
   2. Ensuite, en arrière-plan : les miniatures de toutes les cartes, le reste de l'interface, puis les grandes images
      (seulement sur une bonne connexion). Pause pendant la nuit et quand le jeu n'est pas à l'écran.
   Les images déjà gardées par le service worker (sw.js) sont sautées. Chargé en dernier. */
// v405 : keep garde les images chargées (miniatures des cartes, deck) pour que le navigateur ne les jette pas :
// sans ça, une carte redessinée (la main est reconstruite à chaque action) restait noire le temps de la recharger
const PRELOAD = { done: new Set(), bootOver: false, keep: [] };

// charge une image ; la promesse est toujours tenue (même en cas d'erreur ou après 15 s)
// garder : l'image reste en mémoire, déjà décodée, pour s'afficher sans délai
function preloadImg(url, garder) {
  return new Promise(res => {
    if (!url || PRELOAD.done.has(url)) return res();
    PRELOAD.done.add(url);
    const im = new Image();
    const end = () => res();
    im.onload = () => {
      if (!garder) return end();
      PRELOAD.keep.push(im);
      if (im.decode) im.decode().then(end, end);
      else end();
    };
    im.onerror = end;
    setTimeout(end, 15000);
    im.src = url;
  });
}

// l'image est-elle déjà dans le cache du service worker ?
async function inCache(url) {
  try {
    return typeof caches !== 'undefined' && !!(await caches.match(url, { ignoreSearch: true }));
  } catch (e) {
    return false;
  }
}

const preloadArtOn = () => !!(ART_DEV && OPT.art);

// images de l'interface du style artiste (vide en style cartoon : ses fonds sont déjà gardés par sw.js)
function preloadUi(filter) {
  if (!preloadArtOn()) return filter ? ['assets/ui/cadre.webp', 'assets/ui/dos.webp'] : [];
  return (ART_NEW.ui || []).filter(f => !filter || filter(f)).map(f => 'assets/art/ui/' + f);
}

// toutes les cartes du jeu (cartes de base et zombies), petites ou grandes
function preloadCards(big) {
  const out = [];
  for (const t of Z.KEYS) {
    if (Z.baseOf(t) !== t) continue;
    out.push(artUrl(t, big), popUrl(t, big));
  }
  for (const k in Z.ZT) out.push(zArt(k, big));
  return out.filter(Boolean);
}

// l'essentiel du lancement
function bootUrls() {
  // SPRDA : sprites qui n'existent qu'en style artiste
  const spr = [...Object.keys(SPRDC), ...(preloadArtOn() ? Object.keys(SPRDA) : [])].map(sprUrl);
  let deck = [];
  try {
    deck = (META.decks[META.slot] || Z.STARTER_DECK).map(t => artUrl(Z.baseOf(t)));
  } catch (e) {}
  return [...spr, ...preloadUi(f => /^cadre-/.test(f)), ...deck].filter(Boolean);
}

// v254 : étape affichée sous la barre, selon l'avancement
function bootStepLabel(r) {
  if (r < 0.3) return _t('Fouille des ruines…');
  if (r < 0.6) return _t('Barricades…');
  if (r < 0.9) return _t('Mélange des cartes…');
  return _t('Dernières planches…');
}

function bootBar(r) {
  const b = document.getElementById('bootBar');
  if (b) b.style.width = Math.round(r * 100) + '%';
  const pct = document.getElementById('bootPct');
  if (pct) pct.textContent = Math.round(r * 100) + ' %';
  const step = document.getElementById('bootStep');
  if (step) step.textContent = bootStepLabel(r);
}

// v254 : astuces de l'écran de chargement (règles vérifiées dans docs/GAME_DESIGN.md)
const BOOT_TIPS = [
  () => _t('Les cartes que tu ne joues pas restent en main pour les jours suivants.'),
  () => _t('Glisse un mur sur 1 à 4 cases en ligne droite : chaque case en plus coûte 1 énergie.'),
  () => _t('Après sa première pose, une carte de construction reste en main toute la journée.'),
  () => _t('Trois unités du même type et du même nombre d’étoiles fusionnent en une unité plus forte.'),
  () => _t('Certaines cartes posées côte à côte se transforment en une unité unique.'),
  () => _t('Des murs voisins se soudent en un rempart avec une seule barre de PV.'),
  () => _t('Toutes les 4 nuits, la horde mute et devient plus dangereuse.'),
  () => _t('Toutes les 5 nuits, tu choisis une relique parmi trois.'),
  () => _t('Le Colosse attaque toutes les 10 nuits : prépare-toi.'),
  () => _t('Touche une unité qui tire pour voir sa zone de tir.'),
  () => _t('Plus tu poses d’unités d’une même faction, plus la faction devient forte.'),
  () => _t('Au troc, la ferraille sert à réparer, acheter et améliorer.'),
  () => _t('Le Café brûlant ne coûte rien et donne 2 énergies de plus.'),
  () => _t('Un Radio-cintre en jeu ajoute une carte à ta main chaque jour.'),
  () => _t('Les unités posées restent en place d’une nuit à l’autre et gardent leurs dégâts.'),
];

// affiche une astuce au hasard, puis une autre toutes les 4,5 s (fondu entre deux)
function bootTips() {
  const el = document.getElementById('bootTip');
  if (!el) return;
  let i = Math.floor(Math.random() * BOOT_TIPS.length);
  const show = () => {
    el.innerHTML = '<em>' + _t('ASTUCE') + '</em>' + BOOT_TIPS[i]();
    el.classList.remove('fade');
  };
  show();
  const timer = setInterval(() => {
    if (!document.getElementById('bootTip')) return clearInterval(timer);
    el.classList.add('fade');
    setTimeout(() => {
      i = (i + 1) % BOOT_TIPS.length;
      show();
    }, 300);
  }, 4500);
}

function bootEnd() {
  if (PRELOAD.bootOver) return;
  PRELOAD.bootOver = true;
  const el = document.getElementById('boot');
  if (!el) return;
  bootBar(1);
  el.classList.add('out');
  setTimeout(() => el.remove(), 400);
  setTimeout(preloadBackground, 300);
}

async function preloadBoot() {
  setTimeout(bootEnd, 12000); // jamais bloqué plus de 12 s
  try {
    bootTips();
    bootBar(0);
  } catch (e) {}
  try {
    await ART_READY;
    const urls = bootUrls();
    const total = urls.length + 1;
    let n = 0;
    const tick = () => bootBar(++n / total);
    const page = new Promise(res =>
      document.readyState === 'complete' ? res() : addEventListener('load', () => res(), { once: true }),
    ).then(tick);
    await Promise.all([page, ...urls.map(u => preloadImg(u, true).then(tick))]);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (e) {
    console.warn(e);
  }
  bootEnd();
}

// les grandes images seulement sur une bonne connexion (pas d'économie de données, pas de 2G/3G)
function preloadBigOk() {
  const c = navigator.connection;
  return !c || (!c.saveData && (!c.effectiveType || c.effectiveType === '4g'));
}

// attend que le jeu soit à l'écran et pas en pleine nuit
function preloadIdle() {
  return new Promise(res => {
    const check = () => {
      let busy = false;
      try {
        busy = !!(S && S.busy);
      } catch (e) {}
      if (!document.hidden && !busy) res();
      else setTimeout(check, 2000);
    };
    check();
  });
}

async function preloadBackground() {
  try {
    // v405 : les miniatures de toutes les cartes (178 images, 4,4 Mo) sont ouvertes et gardées en mémoire,
    // même si elles sont déjà sur l'appareil : avant, celles du cache n'étaient pas ouvertes et chaque carte vue
    // pour la première fois de la session restait noire le temps d'aller la chercher
    // v407 : elles passent en premier, 6 à la fois, sans attendre (la collection peut être ouverte tout de suite)
    await preloadQueue(preloadCards(false), 6, u => preloadImg(u, true));
    // ensuite, 3 à la fois et en pause la nuit : le reste de l'interface, puis les grandes images (déjà gardées : sautées)
    const list = [...preloadUi()];
    if (preloadBigOk()) list.push(...preloadCards(true));
    await preloadQueue(list, 3, async u => {
      await preloadIdle();
      if (await inCache(u)) PRELOAD.done.add(u);
      else await preloadImg(u);
    });
  } catch (e) {
    console.warn(e);
  }
}

// charge une liste d'adresses, n à la fois, avec la fonction charger
async function preloadQueue(urls, n, charger) {
  const queue = [];
  for (const u of urls) if (!PRELOAD.done.has(u) && !queue.includes(u)) queue.push(u);
  const worker = async () => {
    while (queue.length) await charger(queue.shift());
  };
  await Promise.all(Array.from({ length: n }, worker));
}

// v408 : ligne du compteur ?perf=1 sur les illustrations des cartes (cartes noires sur téléphone) :
// miniatures gardées en mémoire, cartes à l'écran déjà prêtes, temps moyen d'une image, copie locale active ou non
function diagImagesCartes() {
  try {
    const minis = preloadCards(false),
      gardees = new Set(PRELOAD.keep.map(im => im.src)),
      nGardees = minis.filter(u => gardees.has(new URL(u, document.baseURI).href)).length;
    let pretes = 0,
      vues = 0;
    document.querySelectorAll('.cf-art').forEach(el => {
      const m = el.style.backgroundImage.match(/url\(["']?([^"')]+)/);
      if (!m || !el.getClientRects().length) return;
      vues++;
      const im = new Image();
      im.src = m[1];
      if (im.complete) pretes++;
    });
    const lus = performance.getEntriesByType('resource').filter(e => /cards\//.test(e.name)),
      recents = lus.slice(-20),
      moy = recents.length ? recents.reduce((a, e) => a + e.duration, 0) / recents.length : 0;
    const copie = navigator.serviceWorker && navigator.serviceWorker.controller ? 'oui' : 'non';
    return `cartes : ${nGardees}/${minis.length} gardées · à l'écran ${pretes}/${vues} prêtes · image ${Math.round(moy)} ms (${lus.length}) · copie ${copie}`;
  } catch (e) {
    return 'cartes : ?';
  }
}
try {
  if (/perf=/.test(location.search)) performance.setResourceTimingBufferSize(3000); // garder la trace de toutes les images
} catch (e) {}

preloadBoot();
