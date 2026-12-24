// v200 : refonte du jeu dans le style artiste (html.artx seulement) : plateau dessiné d'Amine comme sol,
// grande carte au survol (PC), « Nuit rouge dans N » sur l'étiquette du jour. Chargé en dernier.
const AX = { plat: null };
// v263 : plateau d'Amine avec la forêt (plateau-foret.webp, 1254 × 1254 px) : ses 9 × 9 cases commencent à (248, 204) et mesurent 84,7 × 88,8 px ; calées sur les cases 1 à 9 du jeu
const AXIm = (w, h, cw, ch, x0, y0) => {
  const sx = T / cw,
    sy = T / ch;
  return { w, h, cw, ch, x0, y0, iw: w * sx, ih: h * sy, ox: T - x0 * sx, oy: T - y0 * sy };
};
const AXI = AXIm(1254, 1254, 84.7, 88.8, 248, 204);
// v292 : plateau à routes en croix d'Amine (plateau-herbe.webp, 1254 × 1254 px, cases de 87,2 × 90,4 px à partir de (235, 214)),
// sur téléphone et sur PC (html.axpal) ; les zombies qui arrivent se voient dans les buissons autour (axFarDraw)
const axPalWant = () => (ART_NEW.ui || []).includes('plateau-herbe.webp');
// v296 : sur téléphone (portrait, et paysage depuis la v298), plateau à palissade sans forêt (plateau-mur.webp, 1254 × 1254 px, cases de 120,2 × 116,1 px
// à partir de (88, 104)) : la palissade couvre l'anneau d'où arrivent les zombies, le plateau prend toute la largeur (html.axmur)
const axMurWant = () =>
  axPalWant() && (ART_NEW.ui || []).includes('plateau-mur.webp') && !DE.classList.contains('felton');
function axPalSet() {
  const on = axPalWant(),
    mur = on && axMurWant();
  if (on === DE.classList.contains('axpal') && mur === DE.classList.contains('axmur')) return false;
  DE.classList.toggle('axpal', on);
  DE.classList.toggle('axmur', mur);
  Object.assign(
    AXI,
    mur
      ? AXIm(1254, 1254, 120.2, 116.1, 88, 104)
      : on
        ? AXIm(1254, 1254, 87.2, 90.4, 235, 214)
        : AXIm(1254, 1254, 84.7, 88.8, 248, 204),
  );
  AX.plat = null;
  return true;
}
// sol du plateau : l'image d'Amine (9 × 9 cases + palissade) posée sur les 11 × 11 cases du jeu (la palissade couvre l'anneau de la forêt)
{
  const g0 = buildGround;
  buildGround = function (B) {
    g0.apply(this, arguments);
    try {
      if (!AX.plat) return;
      const g = ground.getContext('2d'),
        k = ground.width / L;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, ground.width, ground.height);
      g.drawImage(AX.plat, AXI.ox * k, AXI.oy * k, AXI.iw * k, AXI.ih * k);
      // v296 : sous le plateau à palissade, terre des routes dans les ouvertures (là où les zombies entrent)
      if (DE.classList.contains('axmur')) {
        g.globalCompositeOperation = 'destination-over';
        axMurRoads(g, k, '#5e3f24');
      }
      g.restore();
    } catch (e) {}
  };
}
function axGround() {
  try {
    setBiome.done = 0;
    setBiome(BIOME);
  } catch (e) {}
}
function axPlat() {
  const u = ART_NEW.ui || [];
  if (AX.plat || !u.includes('plateau.webp')) return axGround();
  const f = DE.classList.contains('axmur')
      ? 'plateau-mur.webp'
      : DE.classList.contains('axpal')
        ? 'plateau-herbe.webp'
        : u.includes('plateau-foret.webp')
          ? 'plateau-foret.webp'
          : 'plateau.webp',
    im = new Image();
  AX.want = f;
  im.onload = () => {
    if (AX.want !== f) return;
    AX.plat = im;
    axGround();
  };
  im.src = 'assets/art/ui/' + f;
}
apres('applyArt', function () {
  try {
    feltLayout();
    axPlat();
  } catch (e) {}
});
// la liste des images peut arriver avant le chargement de ce fichier : on refait la disposition ici
try {
  feltLayout();
} catch (e) {}
axPlat();
// étiquette du jour : nombre de jours avant la prochaine nuit rouge (lu sur la piste des nuits)
apres('render', function () {
  try {
    const r = $('#round');
    if (!r || !G || S.busy || G.oneNight) return;
    const cs = [...document.querySelectorAll('#horde .tc')],
      i = cs.findIndex(c => c.classList.contains('now')),
      j = cs.findIndex((c, k) => k > i && c.classList.contains('red'));
    if (i >= 0 && j > i && !r.querySelector('.axn')) {
      const n = j - i;
      r.insertAdjacentHTML(
        'beforeend',
        `<small class="axn">${n === 1 ? _t('Nuit rouge demain') : _t`Nuit rouge dans ${n}`}</small>`,
      );
    }
  } catch (e) {}
});
// PC : en haut du panneau de droite, la carte survolée en grand, sinon la carte choisie (la main est en bas du panneau)
let axHov = null;
function axBig() {
  try {
    let big = $('#axBig');
    const on = DE.classList.contains('felton') && G && S.hand;
    if (!on) {
      if (big) big.hidden = true;
      return;
    }
    if (!big) {
      big = document.createElement('div');
      big.id = 'axBig';
      big.className = 'axbig';
      big.setAttribute('aria-hidden', 'true');
      const i = $('#info');
      i.parentNode.insertBefore(big, i);
    }
    const k =
      axHov != null && S.hand[axHov] != null
        ? axHov
        : !DE.classList.contains('axmd') && S.sel != null && S.sel >= 0 && S.hand[S.sel] != null
          ? S.sel
          : null;
    if (k == null) {
      DE.classList.remove('axhov');
      big.hidden = true;
      big._t = null;
      return;
    }
    DE.classList.toggle('axhov', axHov != null);
    const t = S.hand[k];
    if (big._t !== t) {
      big.innerHTML = cardFace(t);
      hdArt(big);
      big._t = t;
    }
    big.hidden = false;
  } catch (e) {}
}
{
  const h = $('#hand');
  if (h) {
    h.addEventListener('mouseover', e => {
      const c = e.target.closest('.card');
      if (c && matchMedia('(hover:hover)').matches) {
        axHov = +c.dataset.k;
        axBig();
      }
    });
    h.addEventListener('mouseleave', () => {
      axHov = null;
      axBig();
    });
  }
}
apres('render', function () {
  axBig();
});
// v202 : fonds et logo d'Amine. L'accueil prend toujours le même fond (pas de tirage parmi les anciens fonds) et le nouveau logo ;
// ses lueurs suivent ce décor : feu de camp qui vacille, lanternes, soleil couchant qui pulse (les braises et la brume restent celles de v174).
const AXG = {
  l: { w: 1672, h: 941, fire: [[25.3, 73.5, 6]], lamp: [[5.9, 18.5, 2.4]], sun: [77.2, 39.3, 5] },
  p: {
    w: 941,
    h: 1672,
    fire: [],
    lamp: [
      [1.9, 35.3, 2.2],
      [7.6, 35.9, 2.2],
      [13.2, 70.1, 3.2],
    ],
    sun: [75.2, 39.2, 7],
  },
};
const AXH = {};
// v245 : accueil sur le modèle d'Amine (plateau sur la table, menu à gauche sur PC, sous le plateau en hauteur).
// Lueurs de ce décor : flamme de la lanterne qui vacille, étoiles qui scintillent, brume devant la forêt, lucioles au-dessus du plateau.
// Positions en % de l'image (accueil.webp 1672 × 941, accueil-portrait.webp 941 × 1672).
const AXG2 = {
  l: {
    w: 1672,
    h: 941,
    fire: [],
    lamp: [[90.3, 19.2, 5.5]],
    mist: [12.5, 15.5],
    stars: [
      [6, 3],
      [14, 7],
      [23, 2.5],
      [31, 6],
      [39, 3.5],
      [47, 8],
      [55, 2],
      [62, 5.5],
      [70, 3],
      [78, 7.5],
      [86, 2.5],
      [95, 5],
      [18, 11],
      [51, 12],
      [74, 10.5],
    ],
    flies: [
      [45, 30],
      [58, 26],
      [72, 34],
      [52, 52],
      [83, 46],
      [64, 60],
      [40, 44],
    ],
  },
  p: {
    w: 941,
    h: 1672,
    fire: [],
    lamp: [[85.6, 28.8, 11]],
    mist: [22.5, 26],
    stars: [
      [5, 3],
      [16, 9],
      [27, 2],
      [38, 15],
      [50, 1.5],
      [62, 16],
      [73, 2.5],
      [84, 8],
      [94, 3.5],
      [10, 18],
      [90, 17],
      [46, 19],
    ],
    flies: [
      [20, 36],
      [42, 32],
      [66, 35],
      [30, 48],
      [55, 50],
      [78, 44],
    ],
  },
};
// l'accueil et les menus ouverts depuis l'accueil (v246) ont ce décor, dans le calque #axbg (fixe depuis la v260 : il ne suit plus la souris)
const axNewHome = () => !!$('#ov.home');
// axGlow lance aussi les ajouts inscrits par avant('axGlow', …) et apres('axGlow', …)
function axGlow() {
  return avecAjouts('axGlow', axGlowBase, this, arguments);
}
function axGlowBase() {
  try {
    const ov = $('#ov');
    let g = $('#axglow');
    if (!ov) return;
    ['fond', 'fond-portrait2'].forEach(k => {
      if (HGLOW[k]) {
        AXH[k] = HGLOW[k];
        delete HGLOW[k];
      }
    });
    const og = $('#hglow');
    if (og) og.remove();
    const nw = axNewHome(),
      por = matchMedia('(max-aspect-ratio:3/4)').matches,
      d = nw ? (por ? AXG2.p : AXG2.l) : por ? AXG.p : AXG.l,
      k = (nw ? 'n' : '') + (por ? 'p' : 'l');
    let bg = $('#axbg');
    if (nw && !bg) {
      bg = document.createElement('div');
      bg.id = 'axbg';
      bg.setAttribute('aria-hidden', 'true');
      ov.insertBefore(bg, ov.firstChild);
    }
    const host = nw ? bg : ov;
    if (!g || g.dataset.k !== k || g.parentNode !== host) {
      if (g) g.remove();
      g = document.createElement('div');
      g.id = 'axglow';
      g.dataset.k = k;
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = axGlowHtml(d);
      host.insertBefore(g, host.firstChild);
    }
    const W = host.clientWidth,
      H = host.clientHeight,
      sc = nw && por ? W / d.w : Math.max(W / d.w, H / d.h),
      w = d.w * sc,
      hh = d.h * sc;
    g.style.cssText = `width:${w}px;height:${hh}px;left:${(W - w) / 2}px;top:${por ? 0 : (H - hh) * 0.6}px;--w:${w / 100}px`;
  } catch (e) {}
}
// les lueurs d'un décor (soleil, feux, lanternes, et pour l'accueil v245 : brume, étoiles, lucioles)
function axGlowHtml(d) {
  let h = d.sun ? `<i class="ax-sun" style="left:${d.sun[0]}%;top:${d.sun[1]}%;--r:${d.sun[2]}"></i>` : '';
  (d.stars || []).forEach((s, i) => {
    h += `<i class="ax-star" style="left:${s[0]}%;top:${s[1]}%;animation-delay:-${(i * 1.37) % 5}s;animation-duration:${2.4 + ((i * 0.73) % 2.6)}s"></i>`;
  });
  if (d.mist)
    d.mist.forEach((y, i) => {
      h += `<i class="ax-mist" style="top:${y}%;animation-duration:${38 + i * 17}s;animation-delay:-${i * 9}s"></i>`;
    });
  d.fire.forEach((f, i) => {
    h += `<i class="ax-fire" style="left:${f[0]}%;top:${f[1]}%;--r:${f[2]};animation-delay:-${i * 0.41}s"></i>`;
  });
  d.lamp.forEach((f, i) => {
    h += `<i class="ax-lamp${d.flies ? ' ax-lamp2' : ''}" style="left:${f[0]}%;top:${f[1]}%;--r:${f[2]};animation-delay:-${i * 0.53}s;animation-duration:${1.7 + i * 0.37}s"></i>`;
  });
  (d.flies || []).forEach((f, i) => {
    h += `<i class="ax-fly" style="left:${f[0]}%;top:${f[1]}%;--dx:${((i * 37) % 7) - 3}vw;--dy:${((i * 53) % 5) - 2.5}vw;animation-delay:-${(i * 1.9) % 9}s;animation-duration:${7 + ((i * 1.3) % 5)}s"></i>`;
  });
  return h;
}
// accueil : les lueurs du décor viennent de axGlow (hglowFit de game-menu.js ne sert qu'avant le chargement de ce fichier)
hglowFit = axGlow;
addEventListener('resize', axGlow);
// logo : la constante LOGO est fixée avant l'arrivée de la liste des images de l'artiste
avant('title', function () {
  if (typeof FOND_F !== 'undefined' && FOND_F !== 'fond.webp') {
    FOND_F = 'fond.webp';
    try {
      DE.style.setProperty('--fond', `url("${new URL(uiUrl(FOND_F), document.baseURI).href}")`);
    } catch (e) {}
  }
});
apres('title', function () {
  try {
    document.querySelectorAll('#panel .logo img').forEach(i => {
      i.src = uiUrl('barricard.webp');
    });
    axGlow();
  } catch (e) {}
});
function axHome() {
  try {
    if (typeof FOND_F !== 'undefined') {
      FOND_F = 'fond.webp';
      DE.style.setProperty('--fond', `url("${new URL(uiUrl(FOND_F), document.baseURI).href}")`);
    }
    document.querySelectorAll('#panel .logo img').forEach(i => {
      i.src = uiUrl('barricard.webp');
    });
    axGlow();
  } catch (e) {}
}
apres('applyArt', function () {
  axHome();
});
axHome();
// v204 : PC — nombre de cartes de la main, pour l'éventail
apres('render', function () {
  try {
    const h = $('#hand');
    if (h) h.style.setProperty('--hn', Math.max(1, h.querySelectorAll('.card').length));
  } catch (e) {}
});
// v205 : PC — l'image du plateau entière (palissade, miradors) derrière le canvas, calée sur ses cases ;
// le panneau de gauche commence à la hauteur du panneau « Abri » (symétrie)
// v211 : le canvas du jeu déborde jusqu'au cadre (PADU, game-draw.js) : nuit, lumières et aube calculées d'un seul bloc, plus de coupure ;
// getBoundingClientRect du canvas renvoie toujours les 11 × 11 cases, pour que clics et animations restent justes
const AXGB = Element.prototype.getBoundingClientRect;
cv.getBoundingClientRect = function () {
  const r = AXGB.call(this);
  if (!PADU) return r;
  const f = PADU / (L + 2 * PADU);
  return new DOMRect(r.left + r.width * f, r.top + r.height * f, r.width * (1 - 2 * f), r.height * (1 - 2 * f));
};
function axPad(v) {
  if (PADU === v) return;
  PADU = v;
  if (v) DE.style.setProperty('--axp', v / L);
  else DE.style.removeProperty('--axp');
  try {
    fit();
  } catch (e) {}
}
// le plateau dessiné de la v205 (#axPlat, cadre, brumes prolongées) a été remplacé par le plateau ax3 :
// il ne reste qu’à remettre le canvas à sa taille normale
function axLay() {
  try {
    axPad(0);
    const c = $('#map');
    if (c) c.style.clipPath = '';
    DE.style.removeProperty('--axlt');
  } catch (e) {}
}
apres('render', function () {
  axLay();
});
addEventListener('resize', () => setTimeout(axLay, 50));
// ax3 (toujours actif) : les nappes de brume du bord (ringFog) ne sont plus dessinées sur le canvas du jeu ;
// la forêt autour du plateau les reprend (axFarDraw, avec AX.rf)
{
  const rf = ringFog;
  AX.rf = rf;
  let E = null;
  ringFog = function () {
    if (DE.classList.contains('ax3')) {
      if (!E) {
        E = document.createElement('canvas');
        E.width = E.height = 2;
      }
      return E;
    }
    return rf.apply(this, arguments);
  };
}
// v296 : plateau à palissade (téléphone) : le canvas est découpé sur les 9 × 9 cases et les bouts des routes
// (les zombies y entrent), sinon sa lumière blanchit la palissade et les coins
// bouts des quatre routes, dans les ouvertures de la palissade (transparentes sur l'image), en px du canvas (k = px par unité)
function axMurRoads(g, k, color) {
  const mid = Math.floor(Z.N / 2) * T * k,
    x0 = AXI.ox * k,
    y0 = AXI.oy * k;
  g.fillStyle = color;
  g.fillRect(mid, y0, T * k, AXI.ih * k);
  g.fillRect(x0, mid, AXI.iw * k, T * k);
}
function axMurMask() {
  const k = cv.width / L,
    key = cv.width + 'x' + cv.height;
  if (AX.mask && AX.mask.key === key && AX.mask.plat === AX.plat) return AX.mask.c;
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d'),
    n = Z.N - 2;
  // v297 : la lumière du canvas (jour, soir, nuit) ne couvre que les 9 × 9 cases ; la palissade est celle de l'image dessous (#axBord)
  g.fillStyle = '#000';
  g.fillRect(T * k, T * k, n * T * k, n * T * k);
  axMurRoads(g, k, '#000');
  AX.mask = { key, plat: AX.plat, c };
  return c;
}
{
  const fm = frameInner;
  frameInner = function () {
    const r = fm.apply(this, arguments);
    try {
      if (AX.plat && DE.classList.contains('axmur')) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(axMurMask(), 0, 0);
        ctx.restore();
      }
    } catch (e) {}
    return r;
  };
}
// v469 : la nuit de l'intérieur (obscurité percée par les lumières, brume du bord) continue sur la palissade du téléphone.
// Avant, la palissade (#axBord) n'avait qu'un voile uni : la brume s'arrêtait net au bord des cases (vu par Amine).
// Le canvas reste coupé aux 9 × 9 cases pour cacher les zombies de l'anneau ; une toile à part, sous le canvas,
// reçoit la même couche de nuit, découpée à la forme de la palissade.
const NUIT_MUR = { toile: null };
function nuitMurToile() {
  let t = NUIT_MUR.toile;
  if (!t) {
    t = NUIT_MUR.toile = document.createElement('canvas');
    t.id = 'axNuitMur';
    t.setAttribute('aria-hidden', 'true');
  }
  // #map peut changer de parent (disposition téléphone / PC) : la toile le suit, juste en dessous
  if (t.parentNode !== cv.parentNode || t.nextSibling !== cv) cv.parentNode.insertBefore(t, cv);
  t.style.left = cv.offsetLeft + 'px';
  t.style.top = cv.offsetTop + 'px';
  t.style.width = cv.offsetWidth + 'px';
  t.style.height = cv.offsetHeight + 'px';
  if (t.width !== cv.width || t.height !== cv.height) {
    t.width = cv.width;
    t.height = cv.height;
  }
  return t;
}
function peindreNuitMur() {
  const actif = AX.plat && DE.classList.contains('axmur') && nightAmt >= 0.01;
  if (!actif) {
    if (NUIT_MUR.toile && NUIT_MUR.peinte) {
      NUIT_MUR.toile.getContext('2d').clearRect(0, 0, NUIT_MUR.toile.width, NUIT_MUR.toile.height);
      NUIT_MUR.peinte = false;
    }
    return;
  }
  const base = ctx.getTransform(),
    t = nuitMurToile(),
    g = t.getContext('2d'),
    k = cv.width / L;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, t.width, t.height);
  // même obscurité que l'intérieur (drawDark), même brume du bord (drawEdgeNight)
  g.save();
  g.setTransform(...CAMZ);
  g.drawImage(dark, 0, 0, t.width, t.height);
  g.restore();
  g.save();
  g.setTransform(base);
  g.globalAlpha = nightAmt * 0.75;
  g.drawImage(ringFog(), 0, 0, L, L);
  g.restore();
  // forme de la palissade : l'image du plateau, moins les cases que le canvas peint déjà
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(AX.plat, AXI.ox * k, AXI.oy * k, AXI.iw * k, AXI.ih * k);
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(axMurMask(), 0, 0);
  g.globalCompositeOperation = 'source-over';
  NUIT_MUR.peinte = true;
}
{
  const fm = frameInner;
  frameInner = function () {
    const r = fm.apply(this, arguments);
    try {
      peindreNuitMur();
    } catch (e) {}
    return r;
  };
}
// v219 : nouvelles illustrations de l'artiste (assets/art/cards) et cadres par rareté (style.css, fin du fichier)
// ===== v216 : nouvelle disposition du style artiste, d'après les maquettes d'Amine =====
// Ordinateur : à gauche le ciel du jour (jour, phrase, tampon), la piste, le camp, Deck / Réserve / Défausse, les onglets ;
// au centre le plateau sur toute la hauteur ; à droite le logo et les icônes, l'abri, l'énergie, le bac de cartes (v467)
// et « Affronter la nuit » ; la grande carte survolée s'affiche à gauche de la colonne, par-dessus le plateau.
// Téléphone en hauteur : les mêmes éléments, empilés. Les éléments sont déplacés dans #ax3 ; une marque reste à leur place
// d'origine pour les y remettre (style classique, téléphone tourné).
const AX3 = { el: null, mv: [] };
// v237 : aussi sur téléphone tourné (plateau encadré à gauche, bac à droite)
function ax3Build() {
  if (AX3.el) return AX3.el;
  const a = document.querySelector('.app');
  if (!a) return null;
  const e = document.createElement('div');
  e.id = 'ax3';
  e.innerHTML =
    '<div class="ax3-l"><div class="axsky" id="axSky"></div><div class="axpiles"><div class="axdk" id="axDk"></div><div class="axrd" id="axRd"></div></div></div>' +
    '<div class="ax3-c"><div class="axboard" id="axBoard"><div id="axBord" aria-hidden="true"><i class="t"></i><i class="d"></i></div><canvas id="axFar" aria-hidden="true"></canvas></div><div class="axbac" id="axBac"><i class="axbac-f"></i><i class="axbac-a"></i></div></div>' +
    '<div class="ax3-r"><div class="axtop" id="axTop"><div class="axicons" id="axIcons"></div></div><div class="axmain" id="axMain"></div></div>';
  a.appendChild(e);
  return (AX3.el = e);
}
// range les éléments de list (dans l'ordre) dans box ; un élément pas encore créé est simplement ignoré
function ax3Put1(box, list) {
  const ns = list.map(s => (typeof s === 'string' ? document.querySelector(s) : s));
  ns.forEach((n, i) => {
    if (!n || n.parentNode === box) return;
    if (!n._axPh) {
      const ph = document.createComment('ax3');
      n.parentNode.insertBefore(ph, n);
      n._axPh = ph;
      AX3.mv.push(n);
    }
    let ref = null;
    for (let j = i + 1; j < ns.length; j++)
      if (ns[j] && ns[j].parentNode === box) {
        ref = ns[j];
        break;
      }
    box.insertBefore(n, ref);
  });
}
function ax3Put() {
  try {
    const e = ax3Build();
    if (!e) return;
    DE.classList.add('ax3');
    ax3Put1($('#axSky'), ['#round', '#event']);
    ax3Put1(e.querySelector('.ax3-l'), ['#axSky', '#horde', '#fams', '.axpiles', '#ftabs']);
    ax3Put1($('#axDk'), ['#pDraw']);
    ax3Put1($('#axRd'), ['#pRes', '#pDisc']);
    ax3Put1($('#axBoard'), ['#map', '#axBord', '#lure', '#coups']); // v347 : leurre posé sur le plateau ; v388 : coups de l'abri au-dessus
    // v467 (validé par Amine) : sur ordinateur, le porte-cartes et la main passent dans la colonne de droite,
    // juste au-dessus de « Affronter la nuit », et le plateau prend toute la hauteur
    const mainDroite = DE.classList.contains('felton');
    DE.classList.toggle('axmd', mainDroite);
    ax3Put1($('#axBac'), [$('#axBac .axbac-f'), '#hand', $('#axBac .axbac-a')]);
    if (mainDroite) ax3Put1($('#axMain'), ['#axBac']);
    ax3Put1($('#axTop'), ['.top .brand', '#axIcons']);
    ax3Put1($('#axIcons'), ['#pz', '#mute', '#fs', '#mtb', '#troc', '#holes']);
    ax3Put1(e.querySelector('.ax3-r'), ['#axTop', '.shel', '#tip', '#meter', '#axBig', '#info', '#axMain', '#go']);
    ax3Phase();
  } catch (err) {}
}
function ax3Back() {
  if (!AX3.mv.length && !DE.classList.contains('ax3')) return;
  DE.classList.remove('ax3');
  for (let i = AX3.mv.length - 1; i >= 0; i--) {
    const n = AX3.mv[i],
      ph = n._axPh;
    if (ph && ph.parentNode) ph.parentNode.replaceChild(n, ph);
    n._axPh = null;
  }
  AX3.mv = [];
}
// ciel et décor : jour pendant la préparation, nuit (ou nuit rouge, et nuit du boss) pendant l'attaque
function ax3Phase() {
  try {
    let p = 'jour';
    if (typeof G !== 'undefined' && G && S.busy) p = Z.pressure(G.night) || G.night % 10 === 0 ? 'rouge' : 'nuit';
    if (DE.dataset.axph !== p) DE.dataset.axph = p;
  } catch (e) {}
}
avant('feltLayout', function () {
  ax3Back();
});
apres('feltLayout', function () {
  ax3Put();
  try {
    if (axPalSet()) axPlat();
  } catch (e) {}
});
apres('render', function () {
  ax3Put();
});
apres('applyArt', function () {
  try {
    feltLayout();
  } catch (e) {}
});
addEventListener('resize', () => {
  try {
    feltLayout();
    fit();
  } catch (e) {}
});
// Deck (dos noir au symbole biohazard), Réserve et Défausse : trois formes séparées
const AXBIO =
  '<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><mask id="axbm"><rect x="-50" y="-50" width="100" height="100" fill="#fff"/>' +
  [0, 120, 240]
    .map(
      a =>
        `<circle cx="${(Math.sin((a * Math.PI) / 180) * -22).toFixed(2)}" cy="${(Math.cos((a * Math.PI) / 180) * -22).toFixed(2)}" r="15" fill="#000"/><rect x="-2" y="-12" width="4" height="10" fill="#000" transform="rotate(${a + 180})"/>`,
    )
    .join('') +
  '<circle r="7" fill="#000"/></mask></defs><g mask="url(#axbm)">' +
  [0, 120, 240]
    .map(
      a =>
        `<circle cx="${(Math.sin((a * Math.PI) / 180) * -15).toFixed(2)}" cy="${(Math.cos((a * Math.PI) / 180) * -15).toFixed(2)}" r="22"/>`,
    )
    .join('') +
  '<circle r="14" fill="none" stroke-width="5"/></g></svg>';
const AXIC = {
  res: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="5" width="11" height="15" rx="1.5" transform="rotate(12 13 12)"/><rect x="5" y="5" width="11" height="15" rx="1.5"/></svg>',
  dis: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
};
apres('pilesHtml', function () {
  try {
    if (!DE.classList.contains('ax3') || !G || !S.draw) return;
    const pd = $('#pDraw'),
      px = $('#pDisc'),
      pr = $('#pRes'),
      b = G.bench || [];
    pd.innerHTML = `<span class="axdos"></span><span class="axdkt"><em>${_t('Deck')}</em><b>${S.draw.length}</b><small>${_t('cartes restantes')}</small></span>`;
    px.innerHTML = `${AXIC.dis}<span class="axpt"><em>${_t('Défausse')}</em><b class="pn">${S.discard.length}</b></span>`;
    pr.innerHTML = `${AXIC.res}<span class="axpt"><em>${_t('Réserve')}</em><b class="pn">${b.length}</b></span>`;
    pr.classList.toggle('empty', !b.length);
    if (!b.length) pr.disabled = true;
  } catch (e) {}
});
apres('render', function () {
  try {
    if (DE.classList.contains('ax3')) pilesHtml();
  } catch (e) {}
});
try {
  feltLayout();
} catch (e) {}
// v217 : le cadre du plateau (plateau-bord.webp) passe devant le canvas, qui est coupé sur le bord extérieur du cadre :
// la nuit (teinte bleue et voile, mêmes formules que drawSky et drawDark) est peinte sur le cadre, donc plus de démarcation
{
  let last = '';
  const loop = () => {
    try {
      const b = $('#axBord');
      if (b && DE.classList.contains('ax3')) {
        const t = b.firstChild,
          d = b.lastChild,
          n = Math.max(0, Math.min(1, nightAmt));
        const dq = (performance.now() - dawnT) / DAWN,
          dawn = dq >= 0 && dq < 1 && nightTarget === 0;
        let bg = 'none';
        if (dawn) {
          const fx = 1 - dq * 1.35,
            st = [];
          for (let k = 0; k <= 12; k++) {
            const x = k / 12,
              s = (x * AXI.w - AXI.x0 + AXI.cw) / (11 * AXI.cw);
            st.push(
              `rgba(4,7,18,${(0.8 * Math.min(1, Math.max(0, (fx + 0.3 - s) / 0.3))).toFixed(3)}) ${(x * 100).toFixed(1)}%`,
            );
          }
          bg = `linear-gradient(90deg,${st.join(',')})`;
        } else if (n >= 0.01) bg = `rgba(4,7,18,${(0.8 * n).toFixed(3)})`;
        const k = bg + '|' + (n > 0.03 ? (n * 0.7).toFixed(3) : 0);
        if (k !== last) {
          last = k;
          d.style.background = bg;
          t.style.opacity = n > 0.03 ? (n * 0.7).toFixed(3) : 0;
        }
      }
    } catch (e) {}
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
// v217 : sur grand écran, les colonnes grossissent avec la hauteur (zoom), sans dépasser leur largeur
function ax3Zoom() {
  try {
    const on = DE.classList.contains('ax3') && DE.classList.contains('felton');
    document.querySelectorAll('#ax3 .ax3-l,#ax3 .ax3-r').forEach(c => {
      if (!on) {
        c.style.zoom = '';
        c.style.height = '';
        return;
      }
      c.style.zoom = '';
      const w = c.getBoundingClientRect().width,
        k = Math.max(1, Math.min(1.6, innerHeight / 800, w / 290));
      c.style.zoom = k === 1 ? '' : k.toFixed(3);
      c.style.height = ((innerHeight - 12) / k).toFixed(1) + 'px';
    });
  } catch (e) {}
}
apres('feltLayout', function () {
  ax3Zoom();
});
try {
  feltLayout();
} catch (e) {}

/* v227 : onde au clic (choix d’Amine) : un cercle clair part de l’endroit touché et remplit le bouton.
   Style artiste seulement ; rien en Mode économie ni pour les joueurs qui demandent moins d’animations. Les cartes de la main ont leurs propres effets. */
document.addEventListener(
  'pointerdown',
  e => {
    try {
      if (OPT.eco || reduce || e.button > 0) return;
      const b = e.target.closest && e.target.closest('button');
      if (!b || b.disabled || b.classList.contains('card') || b.closest('#hand')) return;
      const r = b.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      const x = e.clientX - r.left,
        y = e.clientY - r.top,
        d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const w = document.createElement('rip-w'),
        i = document.createElement('rip-i');
      Object.assign(i.style, { left: x - 3 + 'px', top: y - 3 + 'px', width: d + 'px', height: d + 'px' });
      w.appendChild(i);
      b.appendChild(w);
      setTimeout(() => w.remove(), 560);
    } catch (x) {}
  },
  true,
);

/* v230 : les zombies qui arrivent, vus de loin dans la forêt (affichage seulement : lit G.pending, la liste du moteur).
   Silhouettes sombres aux yeux rouges qui marchent du bord du plateau vers la route ; elles passent sous le canvas
   juste avant que le moteur fasse entrer le zombie. Coupé en Mode économie (moins de silhouettes) et sans style artiste. */
const AXF = { t: 0, W: 6 };
{
  const s0 = syncZ;
  syncZ = function (now) {
    AXF.t = now;
    return s0.apply(this, arguments);
  };
}
{
  // v414 : la forêt autour du plateau (brume de nuit, silhouettes des zombies qui arrivent) est redessinée 30 fois par
  // seconde au plus, et pas du tout quand elle est vide (le jour) : c'était l'effet le plus coûteux du diagnostic
  // d'Amine (19 → 29 images/s sur téléphone sans elle)
  let dernierDessinForet = 0;
  const fl = now => {
    try {
      const cv = $('#axFar');
      if (cv && DE.classList.contains('ax3') && now - dernierDessinForet >= 30) {
        dernierDessinForet = now;
        axFarDraw(cv);
      }
    } catch (e) {}
    requestAnimationFrame(fl);
  };
  requestAnimationFrame(fl);
}
// v414 : brume du bord déjà découpée à la forme du plateau, préparée une fois par taille (avant : agrandie puis
// découpée à chaque image, deux passes sur toute la toile)
let BRUME_CACHE = null;
function brumeDecoupee(w, h) {
  const rf = AX.rf();
  if (
    BRUME_CACHE &&
    BRUME_CACHE.w === w &&
    BRUME_CACHE.h === h &&
    BRUME_CACHE.rf === rf &&
    BRUME_CACHE.plat === AX.plat
  )
    return BRUME_CACHE.c;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.drawImage(rf, -w * 0.02, -h * 0.02, w * 1.04, h * 1.04);
  if (AX.plat) {
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(AX.plat, 0, 0, w, h);
  }
  BRUME_CACHE = { w, h, rf, plat: AX.plat, c };
  return c;
}
function axFarDraw(cv) {
  const W = cv.clientWidth,
    H = cv.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(2, OPT.eco ? 1 : devicePixelRatio || 1),
    w = Math.round(W * dpr),
    h = Math.round(H * dpr);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const g = cv.getContext('2d');
  const brume = nightAmt > 0.03 && !!AX.rf,
    silhouettes = !!G && S.busy && !!G.pending && G.pending.length > 0 && nightAmt >= 0.2;
  if (!brume && !silhouettes) {
    // rien à montrer : vidée une seule fois, puis plus rien à envoyer à la carte graphique
    if (!cv.vide) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      cv.vide = true;
    }
    return;
  }
  cv.vide = false;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  // v230 : la brume du bord (ringFog) entoure tout le plateau, forêt comprise, au lieu du seul carré du canvas
  if (nightAmt > 0.03 && AX.rf) {
    const dx = reduce ? 0 : Math.sin(performance.now() / 2600) * 5 * dpr,
      dy = reduce ? 0 : Math.cos(performance.now() / 3100) * 4 * dpr;
    g.globalAlpha = nightAmt * 0.7;
    g.drawImage(brumeDecoupee(w, h), dx, dy);
    g.globalAlpha = 1;
  }
  if (!G || !S.busy || !G.pending || !G.pending.length || nightAmt < 0.2) return;
  const kx = w / AXI.w,
    ky = h / ((AXI.h * AXI.cw) / AXI.ch),
    now = performance.now(),
    fr = Math.max(0, Math.min(1, (now - AXF.t) / tickMs())),
    wt = (G.wtick || 0) + fr,
    wv = G.wave || 1;
  const cx = c => AXI.x0 + (c - 0.5) * AXI.cw,
    cy = r => ((AXI.y0 + (r - 0.5) * AXI.ch) * AXI.cw) / AXI.ch; // centre d'une case du jeu, en px de l'image (hauteur redressée)
  // intérieur du cadre, en px de l'image : forêt (v230) ou buissons du plateau à routes en croix (v293)
  // v296 : plateau à palissade (téléphone) : les silhouettes partent du bord de l'image
  const pal = DE.classList.contains('axpal'),
    mur = DE.classList.contains('axmur'),
    X0 = mur ? 0 : pal ? 78 : 72,
    X1 = mur ? 1254 : pal ? 1176 : 1242,
    Y0 = ((mur ? 0 : pal ? 78 : 64) * AXI.cw) / AXI.ch,
    Y1 = ((mur ? 1254 : pal ? 1176 : 1028) * AXI.cw) / AXI.ch;
  g.save();
  g.scale(kx, ky);
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  g.clip();
  let n = 0;
  for (const p of G.pending) {
    if ((p.wave || 1) !== wv) continue;
    const d = p.at - wt;
    if (d <= 0 || d > AXF.W) continue;
    if (++n > (OPT.eco ? 8 : 24)) break;
    const [r, c] = Z.rc(p.pos),
      ex = cx(c),
      ey = cy(r),
      ox = c === 0 ? -1 : c === 10 ? 1 : 0,
      oy = r === 0 ? -1 : r === 10 ? 1 : 0;
    const sx = ox < 0 ? X0 : ox > 0 ? X1 : ex,
      sy = oy < 0 ? Y0 : oy > 0 ? Y1 : ey; // départ : bord du cadre, dans l'axe de la route
    const q = 1 - d / AXF.W,
      hs = ((p.at * 7919 + p.pos * 31) % 100) / 100,
      lat = (hs - 0.5) * 34,
      bob = Math.sin(now / 260 + hs * 6) * 2.5;
    // v294 : sur le plateau à routes en croix, la silhouette finit sa marche sur la case où le zombie apparaît (continuité)
    const stop = DE.classList.contains('axpal') ? 0 : 46,
      dl = stop ? lat : lat * (1 - q),
      x = sx + (ex + ox * stop - sx) * q + (oy ? dl : 0) + (ox ? 0 : bob * 0.4),
      y = sy + (ey + oy * stop - sy) * q + (ox ? dl : 0) + (oy ? 0 : bob * 0.4);
    const big = Z.ZT && Z.ZT[p.k] && (Z.ZT[p.k].boss || Z.ZT[p.k].hp >= 20) ? 1.5 : 1,
      R = 24 * big,
      a = Math.min(1, q * 2.2) * Math.min(1, nightAmt);
    g.globalAlpha = a * 0.75;
    g.fillStyle = '#07090c';
    g.beginPath();
    g.ellipse(x, y, R, R * 0.9, 0, 0, 7);
    g.fill();
    const ang = Math.atan2(ey - sy, ex - sx),
      px = -Math.sin(ang),
      py = Math.cos(ang),
      fx = Math.cos(ang) * R * 0.45,
      fy = Math.sin(ang) * R * 0.45,
      bl = (now / 1000 + hs * 9) % 3.2 < 0.12;
    if (!bl) {
      g.globalAlpha = a;
      g.fillStyle = '#ff3a2a';
      if (!OPT.eco) {
        g.shadowColor = '#ff2a1a';
        g.shadowBlur = 8;
      }
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(x + fx + px * s * R * 0.3, y + fy + py * s * R * 0.3, 3.4 * big, 0, 7);
        g.fill();
      }
      g.shadowBlur = 0;
    }
  }
  g.restore();
}

// ===== v245 : accueil du style artiste sur le modèle d'Amine =====
// Logo, phrase entre deux filets, gros bouton « Jouer » (panneau noir rougi, lueur de braise), deux grands boutons avec icône,
// barre du bas (Règles, Bestiaire, Stats, Succès, Crédits) et engrenage des Options en haut à droite.
// Le mode test et les crédits passent aussi dans les Options (sur téléphone, la barre n'a pas la place pour « Crédits »).
let axhFirst = true; // l'entrée animée (logo qui tombe, boutons qui glissent) ne se joue qu'au premier affichage
function axPlayHtml() {
  const d = loadSave();
  if (!d) return `<button type="button" class="go axh-play" data-a="new">${_t('Jouer')}</button>`;
  return `<button type="button" class="go axh-play" data-a="load">${_t`Continuer · ${d.s.phase ? _t('Aube') : _t('Jour')} ${d.g.night}`}</button><button type="button" class="axh-new" data-a="new">${_t('Nouvelle partie')}</button>`;
}
function axBigBtn(act, icon, label, extra) {
  return `<button type="button" class="skip axh-big" data-a="${act}">${ii(icon)}<b>${label}${extra || ''}</b></button>`;
}
function axTitleHtml() {
  const intro = DEMO
    ? _t`<p class="demob">Démo</p><p>Tiens <b>${Z.DEMO_N} nuits</b> et repousse le Colosse. Dans le jeu complet : 30 nuits jusqu’aux secours, 3 boss et 10 Mutations.</p>${wishBtn()}`
    : `<p class="axh-tag"><i></i>${_t`Tiens ${Z.WIN_NIGHT} nuits jusqu’à l’arrivée des secours.`}<i></i></p>`;
  const won =
    META.menaceWon >= 0
      ? _t`<p class="mwon">${ii('trophy')} Mutation ${META.menaceWon} vaincue${META.wins > 1 ? _t` · ${META.wins} victoires` : ''}</p>`
      : '';
  const coll = novice()
    ? ''
    : axBigBtn(
        'coll',
        'cards',
        _t('Collection et decks'),
        seen('coll') ? '' : ` <span class="newb">${_t('Nouveau !')}</span>`,
      );
  const daily = DEMO
    ? `<button type="button" class="skip axh-big lockb" disabled title="${_t('Dans le jeu complet')}">${ii('lock')}<b>${_t('Défi du jour')}</b></button>`
    : axBigBtn('daily', 'cal', _t('Défi du jour'));
  const best = META.best
    ? `<p>${_t`Record : ${plural(META.best, _t('nuit survécue'), _t('nuits survécues'))}`}</p>`
    : '';
  const nAch = ACH.filter(a => (META.ach || {})[a[0]]).length;
  const tab = (act, icon, label, cls) =>
    `<button type="button" class="axh-tab${cls ? ' ' + cls : ''}" data-a="${act}">${icon ? ii(icon) : ''}<span>${label}</span></button>`;
  const cls = axhFirst ? ' axh-in' : '';
  axhFirst = false;
  return `<div class="axh-col${cls}"><h1 class="logo">${LOGO.replace(/src="[^"]*"/, 'src="' + uiUrl('barricard.webp') + '"')}</h1>${intro}${won}
  <div class="axh-menu">${axPlayHtml()}${coll}${daily}<div class="axh-info">${best}${nextUnlockTxt()}</div></div></div>
  <nav class="axh-bar${cls}">${tab('rules', 'book', _t('Règles'))}${tab('deck', 'skull', _t('Bestiaire'))}${tab('stats', 'chart', _t('Stats'))}${tab('achs', 'trophy', `${_t('Succès')} ${nAch}/${ACH.length}`)}${tab('credits', '', _t('Crédits'), 'cr')}</nav>
  <button type="button" class="axh-gear" data-a="options" aria-label="${_t('Options')}">${ii('cog')}</button>
  ${iosHint() ? _t('<p class="ver">Sur iPhone : Partager → « Sur l’écran d’accueil » pour jouer en plein écran.</p>') : ''}<p class="ver axh-ver">${VERSION}</p>`;
}
// crédits (sortis de l'accueil)
ACT.credits = () => {
  onTitle = true;
  show(
    `<h2 class="pw">${_t('Crédits')}</h2><p>${_t('Barricard : un jeu d’Amine.')}</p><p>${_t('Sons : Kenney (kenney.nl), artisticdude et saturn91 (OpenGameArt), sous licence CC0 ; La Sonothèque, Pixabay, Sound Fishing (détails dans CREDITS.md).')}</p><p>${_t('Polices : Special Elite, Atkinson Hyperlegible et Oswald (licence SIL Open Font).')}</p><button type="button" class="go" data-a="title">${_t('Retour')}</button>`,
  );
};
// Options ouvertes depuis l'accueil : boutons Crédits et Mode test (qui ne sont plus sur l'accueil du style artiste)
apres('optionsScreen', function () {
  try {
    const o = $('#panel .opts');
    if (optBack === 'title' && o)
      o.insertAdjacentHTML(
        'afterend',
        `<div class="bgrid axh-optx"><button type="button" class="skip" data-a="credits">${_t('Crédits')}</button><button type="button" class="skip" data-a="testmode">${_t('Mode test')}</button></div>`,
      );
  } catch (e) {}
});
// la liste des images de l'artiste arrive après le premier affichage de l'accueil : on le refait dans le bon style
apres('applyArt', function () {
  try {
    const home = onTitle && !ov.hidden && panel.classList.contains('ttl');
    if (home && !panel.querySelector('.axh-col')) title();
  } catch (e) {}
});
// v246 : le premier accueil est dessiné (game-menu.js) avant que ce fichier soit chargé : on le refait avec la mise en page artiste
try {
  if (onTitle && !ov.hidden && panel.classList.contains('ttl') && !panel.querySelector('.axh-col')) title();
} catch (e) {}
