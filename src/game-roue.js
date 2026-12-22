// v461 : roue d'actions (choix d'Amine, maquette A). Quand on touche un élément posé (unité, piège, mur),
// une petite roue de boutons ronds s'ouvre autour de lui : Talents, Rappeler, Réarmer, Désamorcer, Déplacer, Fiche.
// Elle remplace les boutons de la fiche (bande d'info, ou bas du plateau sur téléphone) pendant un déplacement.
// Les boutons passent par clicBoutonsAction (game-ui.js), comme les anciens ; le reste de la roue laisse passer
// les touchers vers le plateau : toucher une case bleue déplace toujours l'élément directement.

// icônes au trait de la roue (pas d'emoji)
const ROUE_ICONES = {
  talents: '<path d="m6 13 6-6 6 6"/><path d="m6 19 6-6 6 6"/>',
  recall: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  move: '<path d="M12 2v20M2 12h20"/><path d="m9 5 3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
  fiche: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.5"/>',
  rearm: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  disarm: '<circle cx="12" cy="12" r="8"/><path d="m8 8 8 8"/>',
};
const roueIcone = k =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ROUE_ICONES[k]}</svg>`;

// la roue (une seule, posée sur la page au-dessus du plateau)
const roueEl = document.createElement('div');
roueEl.id = 'roue';
roueEl.hidden = true;
document.body.appendChild(roueEl);
// élément dont la roue est ouverte, et roue repliée par « Déplacer » (les cases bleues restent)
let roueCase = null,
  roueRepliee = false;

// vrai si la roue a sa place maintenant : un élément choisi pour être déplacé, le jour ou pendant la pause de la nuit
function roueVisible() {
  if (typeof G === 'undefined' || !G || !G.grid) return false;
  if (S.moveFrom == null || !G.grid[S.moveFrom] || S.sel !== null || S.dawnWait) return false;
  if (S.busy && !S.pause) return false;
  if (!$('#ov').hidden || !zoomEl.hidden) return false;
  return !!$('#map') && !!$('#map').offsetWidth;
}

// les actions de l'élément de la case i, dans l'ordre où elles prennent place autour de lui
function roueActions(i) {
  const u = G.grid[i],
    jour = !S.busy,
    out = [];
  if (jour && Z.U[u.t].block && Z.talTabs(u).length && (Z.lvPending(u) || Z.talSpent(u)))
    out.push({ a: 'talents', txt: _t('Talents'), dore: !!Z.lvPending(u), badge: Z.lvPending(u) || 0 });
  if (jour && Z.isDurableTrap(u) && u.off)
    out.push({
      a: 'rearm',
      txt: _t`Réarmer · ${Z.REARM_COST} énergie`,
      dore: Z.canRearm(G, i),
      off: !Z.canRearm(G, i),
    });
  out.push({ a: 'move', txt: _t('Déplacer') });
  if (jour && Z.canRecall(G, i)) out.push({ a: 'recall', txt: _t('Rappeler') });
  if (jour && Z.canDisarm(G, i)) out.push({ a: 'disarm', txt: _t('Désamorcer'), rouge: true });
  out.push({ a: 'fiche', txt: _t('Fiche') });
  return out;
}

// place de chaque action autour de l'élément (toujours la même, pour que le pouce la retrouve) :
// en haut l'action du moment, à droite Déplacer, en bas Fiche, à gauche ce qui retire l'élément
const ROUE_PLACE = { talents: -90, rearm: -90, move: 0, fiche: 90, recall: 180, disarm: 180 };
const ROUE_ANGLES = [-90, 0, 90, 180, -45, 45, 135, -135];
// un bouton qui sortirait de l'écran (élément au bord) prend la première place libre
function rouePlaces(cx, cy, acts, rayon) {
  const marge = 26,
    libre = a => {
      const x = cx + rayon * Math.cos((a * Math.PI) / 180),
        y = cy + rayon * Math.sin((a * Math.PI) / 180);
      return x > marge && x < innerWidth - marge && y > marge && y < innerHeight - marge;
    };
  const prises = new Set();
  const voulu = acts.map(b => {
    const a = ROUE_PLACE[b.a];
    if (a == null || prises.has(a) || !libre(a)) return null;
    prises.add(a);
    return a;
  });
  return voulu.map(a => {
    if (a != null) return a;
    const r = ROUE_ANGLES.find(x => !prises.has(x) && libre(x)) ?? ROUE_ANGLES.find(x => !prises.has(x));
    prises.add(r);
    return r;
  });
}

// centre de la case i à l'écran, d'après la place réelle du plateau
function roueCentre(i) {
  const r = $('#map').getBoundingClientRect(),
    [l, c] = Z.rc(i);
  return {
    x: r.left + ((c + 0.5) * r.width) / Z.N,
    y: r.top + ((l + 0.5) * r.height) / Z.N,
    cell: r.width / Z.N,
    plateau: r,
  };
}

// (re)construit la roue : appelée après chaque render, à l'ouverture et à la fermeture d'un écran
function roueSync() {
  if (S.moveFrom !== roueCase) roueRepliee = false;
  roueCase = S.moveFrom;
  if (!roueVisible() || roueRepliee) {
    roueEl.hidden = true;
    roueEl.innerHTML = '';
    roueEl._cle = '';
    return;
  }
  const i = S.moveFrom,
    acts = roueActions(i),
    p = roueCentre(i),
    // boutons collés à la case de l'élément (demande d'Amine : la première roue était trop loin)
    rayon = p.cell / 2 + 22,
    angles = rouePlaces(p.x, p.y, acts, rayon);
  // rien n'a changé : on ne reconstruit pas (render repasse souvent)
  const cle = JSON.stringify([i, acts, Math.round(p.x), Math.round(p.y), innerWidth]);
  if (roueEl._cle === cle && !roueEl.hidden) return;
  roueEl._cle = cle;
  const nouvelle = roueEl.hidden;
  roueEl.innerHTML =
    roueFond(p, rayon) +
    acts
      .map((b, k) => {
        const a = angles[k],
          x = p.x + rayon * Math.cos((a * Math.PI) / 180),
          y = p.y + rayon * Math.sin((a * Math.PI) / 180),
          cote = Math.abs(a) < 60 ? 'd' : Math.abs(a) > 120 ? 'g' : a < 0 ? 'h' : 'b',
          cls = (b.dore ? ' dore' : '') + (b.rouge ? ' rouge' : '');
        return (
          `<button type="button" class="roue-b${cls}" data-a="${b.a}" style="left:${x}px;top:${y}px;--d:${k * 25}ms"` +
          `${b.off ? ' disabled' : ''} aria-label="${b.txt}">${roueIcone(b.a)}` +
          `${b.badge ? `<span class="roue-n">${b.badge}</span>` : ''}<span class="roue-t ${cote}${cls}">${b.txt}</span></button>`
        );
      })
      .join('');
  roueEl.hidden = false;
  roueEl.classList.toggle('ouvre', nouvelle);
  roueGarderNomsVisibles();
}

// le fond de la roue (choix d'Amine) : le reste du plateau est légèrement flouté et assombri, l'élément est entouré d'un anneau doré
function roueFond(p, rayon) {
  const r = p.plateau,
    net = rayon + 24,
    trou = p.cell / 2 + 2,
    masque = `radial-gradient(circle at ${p.x - r.left}px ${p.y - r.top}px,transparent ${net}px,#000 ${net + 10}px)`;
  return (
    `<div class="roue-voile" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;` +
    `-webkit-mask-image:${masque};mask-image:${masque}"></div>` +
    `<div class="roue-sel" style="left:${p.x}px;top:${p.y}px;width:${trou * 2 + 2}px;height:${trou * 2 + 2}px"></div>`
  );
}

// un nom d'action qui sortirait de l'écran est ramené contre le bord.
// Calcul à partir de la place du bouton : pendant l'animation d'ouverture, les mesures à l'écran sont réduites.
function roueGarderNomsVisibles() {
  roueEl.querySelectorAll('.roue-b').forEach(b => {
    const t = b.querySelector('.roue-t'),
      x = parseFloat(b.style.left),
      w = t.offsetWidth,
      bord = 4;
    // à gauche ou à droite : le nom reste du même côté, collé au bord de l'écran
    if (t.classList.contains('g') && x - 28 - w < bord) {
      t.style.right = 'auto';
      t.style.left = bord - (x - 20) + 'px';
    }
    if (t.classList.contains('d') && x + 28 + w > innerWidth - bord) {
      t.style.left = 'auto';
      t.style.right = bord - (innerWidth - (x + 20)) + 'px';
    }
    if (t.classList.contains('h') || t.classList.contains('b')) {
      const gauche = x - w / 2,
        droite = x + w / 2;
      if (gauche < bord) t.style.marginLeft = bord - gauche + 'px';
      else if (droite > innerWidth - bord) t.style.marginLeft = innerWidth - bord - droite + 'px';
    }
  });
}

// boutons propres à la roue ; les autres (talents, rappel, pièges) passent par clicBoutonsAction
roueEl.addEventListener('click', e => {
  const b = e.target.closest('.roue-b');
  if (!b || b.disabled) return;
  e.stopPropagation();
  if (b.dataset.a === 'move') {
    roueRepliee = true;
    SFX.play('ui');
    return roueSync();
  }
  if (b.dataset.a === 'fiche') return roueFiche();
  clicBoutonsAction(e);
});

// « Fiche » : la carte de l'élément en grand, comme un appui long sur une carte de la main
function roueFiche() {
  const u = S.moveFrom != null && G.grid[S.moveFrom];
  if (!u) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = cardFace(u.t);
  const cf = tmp.querySelector('.cf') || tmp.firstElementChild;
  if (!cf) return;
  zoomCf(cf);
  roueSync();
}
zoomEl.addEventListener('click', () => setTimeout(roueSync, 0));

apres('render', roueSync);
apres('show', roueSync);
apres('hide', roueSync);
addEventListener('resize', () => requestAnimationFrame(roueSync));
addEventListener('scroll', () => requestAnimationFrame(roueSync), true);
