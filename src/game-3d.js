/* v304 : personnages en 3D dans le vrai jeu. v394 : la 3D est la seule version (sauf Mode économie).
   v307 : les personnages 3D sont photographiés à l'avance (node tools/export-3d.js) en planches d'images vues du dessus
   (assets/3d/planches/, index assets/3d/planches.js). Le jeu les affiche comme des dessins : aucun calcul 3D en jeu.
   v309 : les zombies sont rendus en vraie 3D en direct (corps Mixamo, src/zombies-3d.js), comme dans la maquette :
   tous les zombies visibles sont dessinés ensemble à chaque image dans une grille (une case par zombie), puis le jeu
   recopie chaque case à sa place. Les planches servent de repli (trop de zombies, appareil trop lent, chargement).
   Maquettes : artifacts « Barricard test 3D » et « Barricard roster zombies 3D ». */
(function () {
  // v394 : la 3D est la seule version du jeu (décision d'Amine). Seul le Mode économie garde les dessins.
  // Pour les tests : ?3d=force (3D même si l'appareil est lent, mémorisé ; ?3d=1 l'efface).
  let actif = true,
    force = false; // ?3d=force : 3D en direct sans garde-fou (pour comparer)
  try {
    const q = new URLSearchParams(location.search).get('3d');
    if (q === 'force') localStorage.setItem('abri-3d', q);
    else if (q) localStorage.removeItem('abri-3d');
    force = localStorage.getItem('abri-3d') === 'force';
    localStorage.removeItem('abri-essai3d'); // anciens essais ?essai= (v383), tous gardés ou abandonnés en v394
    if (typeof OPT !== 'undefined' && OPT.eco) actif = false;
  } catch (e) {}
  if (!actif) return;

  // Garde-fou partagé (v318) : moyenne des images/s sur des fenêtres de 3 s ; deux fenêtres de suite sous 22 images/s
  // → l'appareil ne suit pas. Les à-coups ne comptent pas : habillage d'un modèle (calmeJusqua), onglet en arrière-plan.
  // Avant, chaque image lente s'additionnait et l'habillage des survivants suffisait à faire revenir les dessins.
  let calmeJusqua = 0;
  const calme = () => (calmeJusqua = performance.now() + 1500);
  // mesure les images/s du jeu par fenêtres de 3 s : rend la moyenne à la fin de chaque fenêtre, sinon null
  function creerGardeFou() {
    let images = 0,
      temps = 0;
    return reel => {
      if (force || reel > 1 || performance.now() < calmeJusqua) return null;
      images++;
      temps += reel;
      if (temps < 3) return null;
      const ips = images / temps;
      images = temps = 0;
      return ips;
    };
  }

  // message discret quand la 3D se coupe, pour savoir pourquoi on revoit les dessins
  // v416 : ces messages techniques allaient sur tous les menus, par-dessus les boutons. Ils vont maintenant
  // dans la console ; on les voit encore à l'écran avec ?3d=… dans l'adresse (tests).
  const annoncesVisibles = new URLSearchParams(location.search).has('3d');
  function annoncer(texte) {
    console.info('[3D] ' + texte);
    if (!annoncesVisibles) return;
    try {
      const d = document.createElement('div'),
        empiles = document.querySelectorAll('.annonce-3d').length; // plusieurs messages : l'un au-dessus de l'autre
      d.className = 'annonce-3d';
      d.textContent = texte;
      d.style.cssText =
        'position:fixed;left:50%;bottom:' +
        (16 + empiles * 44) +
        'px;transform:translateX(-50%);z-index:9999;max-width:90vw;padding:8px 12px;' +
        'border-radius:6px;background:rgba(20,16,12,.92);color:#f0e8d4;font:14px var(--f-body);pointer-events:none';
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 6000);
    } catch (e) {}
  }

  const ATLAS = {}; // clé du sprite -> { clips: { repos, marche, attaque, tir0, tir1, touche, mort }, echelle } ; un clip = { planche, taille, n, duree, boucle }
  let enCours = null; // personnage en train d'être dessiné (unité ou zombie), pour choisir son geste
  let DIRECT = null; // zombies en 3D en direct, une fois prêts

  // image d'un geste : en boucle selon l'horloge, ou jouée une fois depuis son début (puis figée sur la dernière)
  function imageClip(clip, t, boucle) {
    const n = clip.n,
      k = Math.floor((t / clip.duree) * n);
    return { clip, k: boucle ? ((k % n) + n) % n : Math.min(n - 1, Math.max(0, k)) };
  }
  // le geste à montrer selon ce que fait le personnage dans le jeu
  function choisirImage(A) {
    const C = A.clips,
      e = enCours,
      horloge = performance.now() / 1000 + (e ? e.decalage : 0);
    if (e && e.zombie) {
      const v = e.zombie,
        now = e.now;
      if (v.dying) return imageClip(C.mort, (now - v.dying) / 1000, false);
      if (C.touche && now - (v.flash || -1e9) < C.touche.duree * 1000)
        return imageClip(C.touche, (now - v.flash) / 1000, false);
      if (now - (v.atk || -1e9) < 600) return imageClip(C.attaque, horloge, true);
      return e.bouge ? imageClip(C.marche, horloge, true) : imageClip(C.repos, horloge, true);
    }
    if (e && e.unite != null) {
      const ta = (e.now - atkT[e.unite]) / 1000;
      if (C.tir0 && ta >= 0 && ta < C.tir0.duree)
        return imageClip(Math.round(atkT[e.unite]) % 2 ? C.tir1 : C.tir0, ta, false);
      if (C.attaque && !C.attaque.boucle && ta >= 0 && ta < C.attaque.duree) return imageClip(C.attaque, ta, false);
      if (C.attaque && C.attaque.boucle && ta >= 0 && ta < 0.9) return imageClip(C.attaque, horloge, true);
    }
    return imageClip(C.repos, horloge, true);
  }

  // drawSpr dessine le modèle animé quand il existe, sinon le dessin d'origine
  const drawSprDessin = drawSpr;
  drawSpr = function (k, x, y, a, out, mul) {
    if (DIRECT && enCours && enCours.zombie && DIRECT.dessiner(enCours, k, x, y, a, mul)) return true;
    const A = ATLAS[k];
    if (!A) return drawSprDessin.apply(this, arguments);
    const d = sprK(k)[1];
    if (!d) return drawSprDessin.apply(this, arguments);
    const [m, b, z] = d,
      sz = z * (mul || 1) * A.echelle;
    ctx.save();
    ctx.translate(x, y);
    if (m === 'rot') ctx.rotate(a - b);
    const { clip, k: case_ } = choisirImage(A);
    // toutes les images d'un geste sont sur une seule planche : une seule texture pour le navigateur
    ctx.drawImage(clip.planche, case_ * clip.taille, 0, clip.taille, clip.taille, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
    return true;
  };
  // chaque zombie et chaque unité a son propre temps d'animation, pour ne pas bouger tous ensemble
  const drawZombieDessin = drawZombie;
  drawZombie = function (v, now) {
    enCours = { zombie: v, now, decalage: ((v.id || 0) * 0.37) % 7, bouge: now - v.t0 < v.dur };
    try {
      return drawZombieDessin.apply(this, arguments);
    } finally {
      enCours = null;
    }
  };
  // yeux des zombies en 3D en direct : posés sur la tête animée plutôt qu'au point fixe du dessin
  const yeuxDessin = pushSpriteEyes;
  pushSpriteEyes = function (v, p, now, alpha) {
    if (DIRECT && DIRECT.yeux(v, p, now, alpha)) return;
    return yeuxDessin.apply(this, arguments);
  };
  const drawUnitDessin = drawUnit;
  drawUnit = function (i, u, now) {
    enCours = { unite: i, u, now, decalage: (i * 0.53) % 7 };
    try {
      return drawUnitDessin.apply(this, arguments);
    } finally {
      enCours = null;
    }
  };

  // survivants en 3D en direct : dessinés depuis leur case de la grille quand leur modèle est prêt
  let SURV = null;
  // v330 (Amine) : un survivant rendu en 3D bouge par ses animations : plus de respiration, d'élan, de sursaut ni de
  // petits gestes faits en code par-dessus. Restent le glissement d'une case à l'autre et le grossissement au toucher.
  const unitAnimDessin = unitAnim;
  unitAnim = function (i, u, now, sc) {
    if (!(SURV && SURV.gere(i))) return unitAnimDessin.apply(this, arguments);
    const sl = SLD[i];
    if (sl) {
      const q = (now - sl.t) / 240;
      if (q >= 1) SLD[i] = null;
      else {
        const k = (1 - q) * (1 - q);
        ctx.translate((sl.dx * k) / sc, (sl.dy * k) / sc);
      }
    }
    const tf = tapScale(i, now);
    if (tf !== 1) ctx.scale(tf, tf);
  };
  // pour les autres fichiers : cette case est-elle dessinée par un survivant 3D en direct ?
  window.unite3DEnDirect = i => !!(SURV && SURV.gere(i));
  // v401 : une carte tout juste posée attend son modèle 3D (jusqu'à 2 s) sans montrer son dessin 2D entre-temps
  // (avant, on voyait le dessin puis la 3D). Passé ce délai, ou si la 3D est coupée, le dessin revient.
  const ATTENTE_3D = 2000,
    premiereVue = new Map(); // case|type -> { debut, dernier }
  function enAttente3D(k, t) {
    const cle = k + '|' + t,
      now = performance.now();
    let v = premiereVue.get(cle);
    if (!v || now - v.dernier > 1000) premiereVue.set(cle, (v = { debut: now }));
    v.dernier = now;
    return now - v.debut < ATTENTE_3D;
  }
  const drawUnitInnerDessin = drawUnitInner;
  drawUnitInner = function (i, u, now) {
    if (SURV && SURV.dessiner(i, u, now)) return;
    if (OBJ && OBJ.dessiner(i, u, now)) return;
    const prevu3D = (SURV && SURV.prevu(u)) || (OBJ && OBJ.prevu(u));
    if (prevu3D && enAttente3D(i, u.t)) return;
    return drawUnitInnerDessin.apply(this, arguments);
  };

  // v331 : défenses, postes et pièges en 3D (src/objets-3d.js). Les murs raccordés et les barbelés sont dessinés à la
  // place du rempart et des barbelés en 2D, mais seulement quand toutes leurs cases ont leur image 3D (sinon : dessins).
  let OBJ = null;
  const drawRampartsDessin = drawRamparts;
  drawRamparts = function (ramp) {
    if (OBJ && OBJ.remparts(ramp)) return;
    return drawRampartsDessin.apply(this, arguments);
  };
  const drawWiresDessin = drawWires;
  drawWires = function () {
    if (OBJ && OBJ.barbeles()) return;
    return drawWiresDessin.apply(this, arguments);
  };

  // Qualité partagée par les deux grilles 3D (v322) : au lieu de couper d'un coup, on baisse d'abord la cadence du rendu
  // 3D (30, puis 15, puis 8 images 3D par seconde ; le jeu, lui, reste fluide et les personnages se déplacent toujours
  // au rythme du jeu). La 3D ne se coupe que si l'appareil ne suit toujours pas au plus bas.
  const TELEPHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; // sans lissage des contours : plus léger
  const CADENCES = [30, 15, 8];
  // v336 : netteté. Une case des grilles 3D est rendue à la taille où elle s'affiche en vrais pixels d'écran (et un peu
  // plus sur téléphone, sans lissage des contours : l'image réduite à l'affichage a des bords plus doux).
  // pxPlateau : taille de la case une fois posée sur le plateau (unités du jeu) ; base et max : bornes en pixels.
  function caseNette(base, pxPlateau, max) {
    let ech = 1.3;
    try {
      const dpr = Math.min(2, devicePixelRatio || 1), // v400 : retour à 2 après l'essai à 1,5 de la v399 (pixelisé)
        large = cv.clientWidth || Math.min(innerWidth, innerHeight);
      ech = (dpr * large) / (L + 2 * PADU);
    } catch (e) {}
    // pixel art : la case 3D est rendue à la taille exacte de ses gros pixels sur le plateau, puis posée sans lissage
    if (PIXEL_ART)
      return Math.max(
        16,
        Math.round((pxPlateau * pixelDpr(cv.clientWidth || 390) * ech) / Math.min(2, devicePixelRatio || 1) / 2) * 2,
      );
    const voulu = pxPlateau * ech * (TELEPHONE ? 1.2 : 1.05);
    return Math.round(Math.max(base, Math.min(max, voulu)) / 4) * 4;
  }
  // v397 : compteur de fluidité, avec ?perf=1 dans l'adresse (mémorisé, ?perf=0 pour l'enlever) : images/s du jeu,
  // pire image, cadence de la 3D et temps passé à rendre chaque grille 3D, pour mesurer sur un vrai appareil.
  // v404 : ?perf=diag — pendant une nuit, coupe un à un les effets suspects (2,5 s chacun) et mesure les images/s,
  // pour trouver ce qui ralentit un appareil précis. Le résultat reste affiché ; recharger la page remet tout.
  function diagnosticNuit() {
    const ESSAIS = [
      ['tel quel', ''],
      ['sans pluie ni brume (#axWx)', '#axWx{display:none!important}'],
      ['sans forêt animée (#axFar)', '#axFar{display:none!important}'],
      ['sans cartes en main', '#hand,#axBac{visibility:hidden!important}'],
      ['sans animations CSS', '*,*::before,*::after{animation-play-state:paused!important;transition:none!important}'],
      ['sans filtres ni flous', '*,*::before,*::after{filter:none!important;backdrop-filter:none!important}'],
      ['sans ombres CSS', '*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}'],
      ['sans fusions (blend)', '*,*::before,*::after{mix-blend-mode:normal!important}'],
      [
        'sans décor de fond',
        'body,html,#app{background:#000!important}html.artx body::before,html.artx body::after{display:none!important}',
      ],
      ['sans plateau (#map)', '#map{visibility:hidden!important}'],
      [
        'tout coupé',
        '*,*::before,*::after{animation-play-state:paused!important;transition:none!important;filter:none!important;backdrop-filter:none!important;box-shadow:none!important;mix-blend-mode:normal!important}#axWx,#axFar{display:none!important}',
      ],
    ];
    const style = document.createElement('style'),
      boite = document.createElement('div'),
      lignes = [];
    document.head.appendChild(style);
    boite.style.cssText =
      'position:fixed;right:4px;top:4px;z-index:99999;padding:6px 8px;border-radius:4px;background:rgba(0,0,0,.85);' +
      'color:#ff9;font:13px/1.35 var(--ax-head);pointer-events:none;white-space:pre';
    document.body.appendChild(boite);
    const afficher = t =>
      (boite.textContent = 'Diagnostic (pendant une nuit)\n' + lignes.join('\n') + (t ? '\n' + t : ''));
    const mesurer = ms =>
      new Promise(fin => {
        let n = 0;
        const debut = performance.now();
        (function f(now) {
          n++;
          if (now - debut < ms) requestAnimationFrame(f);
          else fin((n * 1000) / (now - debut));
        })(debut);
      });
    const attendre = ms => new Promise(r => setTimeout(r, ms));
    (async function () {
      afficher('lance une nuit…');
      while (!(typeof S !== 'undefined' && S.busy && !S.pause)) await attendre(500);
      await attendre(3000);
      for (const [nom, css] of ESSAIS) {
        style.textContent = css;
        afficher(nom + ' : mesure…');
        await attendre(1000);
        const ips = await mesurer(1500);
        if (!S.busy) {
          // la nuit s'est finie pendant la mesure : les chiffres ne seraient plus comparables
          style.textContent = '';
          return afficher('nuit finie trop tôt : recharge et relance une nuit plus longue');
        }
        lignes.push(Math.round(ips) + ' i/s · ' + nom);
      }
      style.textContent = '';
      afficher('terminé : envoie une capture');
    })();
  }
  const COMPTEUR = (function () {
    const temps = {};
    let visible = false;
    try {
      const q = new URLSearchParams(location.search).get('perf');
      if (q === '1' || q === 'diag') localStorage.setItem('abri-perf', '1');
      if (q === 'diag') setTimeout(diagnosticNuit, 0);
      if (q === '0') localStorage.removeItem('abri-perf');
      visible = localStorage.getItem('abri-perf') === '1';
    } catch (e) {}
    const ajouter = (nom, ms) => (temps[nom] = (temps[nom] || 0) + ms);
    const appels = {}; // appels de dessin du dernier rendu de chaque grille (coût processeur de la 3D)
    const noterAppels = (nom, n) => (appels[nom] = n);
    if (!visible) return { ajouter, noterAppels };
    window.MESURE_PLATEAU = ms => ajouter('plateau', ms);
    const boite = document.createElement('div');
    boite.style.cssText =
      'position:fixed;left:4px;top:4px;z-index:99999;padding:4px 6px;border-radius:4px;background:rgba(0,0,0,.75);' +
      'color:#9f9;font:12px/1.3 var(--ax-head);pointer-events:none;white-space:pre';
    document.body.appendChild(boite);
    // v402 : carte graphique, taille de l'écran et version, pour comparer les appareils
    let carteGraphique = '?';
    try {
      const gl = document.createElement('canvas').getContext('webgl'),
        ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      carteGraphique = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'sans WebGL';
      carteGraphique = carteGraphique.replace(/^ANGLE \(|\)$/g, '').slice(0, 70);
      const perdre = gl && gl.getExtension('WEBGL_lose_context');
      if (perdre) perdre.loseContext(); // ne pas garder ce contexte de test
    } catch (e) {}
    let images = 0,
      pire = 0,
      prec = performance.now(),
      debut = prec;
    (function boucle(now) {
      images++;
      pire = Math.max(pire, now - prec);
      prec = now;
      if (now - debut >= 1000) {
        const s = (now - debut) / 1000,
          ms = nom => ((temps[nom] || 0) / s / (images / s)).toFixed(1);
        const total3D = +ms('zombies') + +ms('survivants') + +ms('objets'),
          reste = Math.max(0, 1000 / (images / s) - total3D - +ms('plateau'));
        boite.textContent = [
          Math.round(images / s) + ' images/s · pire ' + Math.round(pire) + ' ms',
          '3D à ' +
            CADENCES[niveau3D] +
            ' i/s · zombies ' +
            ms('zombies') +
            ' · survivants ' +
            ms('survivants') +
            ' · objets ' +
            ms('objets') +
            ' ms',
          'plateau 2D ' +
            ms('plateau') +
            ' ms · reste du navigateur (page, cartes, affichage) ' +
            reste.toFixed(0) +
            ' ms',
          'appels 3D : zombies ' + (appels.zombies || 0) + ' · survivants ' + (appels.survivants || 0),
          carteGraphique +
            ' · ' +
            innerWidth +
            '×' +
            innerHeight +
            ' ×' +
            (devicePixelRatio || 1).toFixed(2) +
            ' · ' +
            (typeof VERSION === 'string' ? VERSION.split(' ')[0] : ''),
        ].join('\n');
        for (const k in temps) temps[k] = 0;
        images = pire = 0;
        debut = now;
      }
      requestAnimationFrame(boucle);
    })(prec);
    return { ajouter, noterAppels };
  })();
  // v397 : chaque grille 3D est recopiée UNE fois dans une toile 2D juste après son rendu ; le plateau puise ensuite
  // dans cette copie. Le navigateur n'a plus à garder l'image WebGL entre deux rendus (preserveDrawingBuffer coupé)
  // ni à la reprendre à chaque personnage dessiné.
  function creerCopie2D() {
    const copie = document.createElement('canvas'),
      g = copie.getContext('2d');
    copie.recopier = toile => {
      if (copie.width !== toile.width || copie.height !== toile.height) {
        copie.width = toile.width;
        copie.height = toile.height;
      } else g.clearRect(0, 0, copie.width, copie.height);
      g.drawImage(toile, 0, 0);
    };
    return copie;
  }
  // v382 : nuit éclairée en 3D (maquette tools/3d/maquette-nuit.html). Les modèles vivent chacun dans une case d'une
  // grille WebGL : de vraies lampes déborderaient sur les cases voisines. Chaque modèle reçoit donc SA lumière
  // principale (direction, couleur), tirée des lumières de la nuit du jeu (LAST_LIGHTS), et un flash blanc quand il
  // est touché ; le shader toon l'ajoute (onBeforeCompile), sans appel de dessin en plus. Ses matières sont copiées
  // une fois par modèle (les programmes WebGL restent partagés). La lumière de base passe du soleil à la lune.
  const COULEURS_NUIT = { warm: [1, 0.68, 0.36], cold: [0.72, 0.84, 1], red: [1, 0.25, 0.18], fire: [1, 0.5, 0.18] };
  function lumiereNuit(THREE) {
    // ex-essai 8 : taches de sang et habits ternis sur le corps d'un survivant blessé (nuitBlesse de 0 à 1). Les taches
    // suivent la position du corps au repos (vRepos, en cm sur le X Bot) : elles restent collées aux habits.
    const TACHES = `
      float bruit3(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n = dot(i, vec3(1.0, 57.0, 113.0));
        vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453);
        vec4 b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
        vec4 c = mix(a, b, f.z);
        vec2 d = mix(c.xy, c.zw, f.y);
        return mix(d.x, d.y, f.x);
      }`;
    // v419 (option B3, choix d'Amine) : « encre noire » des personnages, comme les illustrations très encrées des cartes.
    // Le côté opposé au soleil devient une ombre presque noire, à bord net. Seuil sur la direction du soleil (première
    // lumière directionnelle) et non sur son intensité : la nuit, quand le soleil devient la lune, l'encre reste la même.
    const ENCRE = `
      #if NUM_DIR_LIGHTS > 0
      {
        float soleilN = dot(normal, directionalLights[0].direction);
        float eclaire = smoothstep(0.26, 0.32, soleilN);
        float clarte = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        vec3 encre = mix(outgoingLight * 0.5, vec3(0.05, 0.035, 0.03) * (0.45 + 0.9 * clarte), 0.85);
        outgoingLight = mix(encre, outgoingLight, eclaire);
      }
      #endif
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`;
    const injecter = (shader, u, corps, encre) => {
      if (encre)
        shader.fragmentShader = shader.fragmentShader.replace(
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          ENCRE,
        );
      shader.uniforms.nuitDir = u.dir;
      shader.uniforms.nuitCouleur = u.couleur;
      shader.uniforms.nuitFlash = u.flash;
      shader.uniforms.nuitFlashC = u.flashC;
      shader.uniforms.nuitBlesse = u.blesse;
      if (corps) {
        shader.vertexShader = shader.vertexShader.replace(
          'void main() {',
          'varying vec3 vRepos;\nvoid main() {\n  vRepos = position;',
        );
        shader.fragmentShader = shader.fragmentShader
          .replace('void main() {', 'varying vec3 vRepos;\nuniform float nuitBlesse;\n' + TACHES + '\nvoid main() {')
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            if (nuitBlesse > 0.001) {
              float n = bruit3(vRepos / 6.0) * 0.65 + bruit3(vRepos / 2.5) * 0.35;
              float tache = smoothstep(0.66, 0.7, n) * nuitBlesse;
              diffuseColor.rgb *= 1.0 - 0.22 * nuitBlesse;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.38, 0.04, 0.03), tache * 0.9);
            }`,
          );
      }
      shader.fragmentShader = shader.fragmentShader
        .replace(
          'void main() {',
          'uniform vec3 nuitDir;\nuniform vec3 nuitCouleur;\nuniform float nuitFlash;\nuniform vec3 nuitFlashC;\nvoid main() {',
        )
        .replace(
          '#include <aomap_fragment>',
          // deux paliers, comme le dégradé toon : face éclairée, puis bord adouci
          `{ vec3 dirVue = normalize((viewMatrix * vec4(nuitDir, 0.0)).xyz);
            float nl = dot(normal, dirVue);
            float palier = 0.75 * smoothstep(0.05, 0.15, nl) + 0.25 * smoothstep(-0.35, -0.2, nl);
            reflectedLight.directDiffuse += diffuseColor.rgb * nuitCouleur * palier;
            totalEmissiveRadiance += nuitFlashC * nuitFlash; }
          #include <aomap_fragment>`,
        );
    };
    // sansEncre : les objets (défenses, postes, pièges) gardent leur rendu ; l'encre est pour les personnages
    function preparer(obj, sansEncre) {
      if (obj.userData.nuit) return obj.userData.nuit;
      const encre = !sansEncre;
      const u = {
        dir: { value: new THREE.Vector3(0, 1, 0) },
        couleur: { value: new THREE.Vector3() },
        flash: { value: 0 },
        flashC: { value: new THREE.Vector3(1, 1, 1) }, // v427 : couleur du flash (bleu quand il est électrocuté)
        blesse: { value: 0 },
      };
      const copier = m => {
        if (!m || !m.isMeshToonMaterial) return m;
        const c = m.clone();
        const corps = m.skinning;
        c.onBeforeCompile = shader => injecter(shader, u, corps, encre); // uniformes propres au modèle
        // programme à part : le corps a les taches, les personnages ont l'encre
        c.customProgramCacheKey = () => (corps ? 'nuit-corps' : 'nuit') + (encre ? '-encre' : '');
        return c;
      };
      obj.traverse(o => {
        if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(copier) : copier(o.material);
      });
      return (obj.userData.nuit = u);
    }
    // x, y : position sur le plateau ; rot : rotation de l'image de la case quand le jeu la recopie ; flash de 0 à 1
    const somme = new THREE.Vector3();
    function regler(obj, x, y, rot, flash, bleu) {
      const u = obj.userData.nuit;
      if (!u) return;
      const n = typeof nightAmt !== 'undefined' ? nightAmt : 0;
      u.flash.value = flash * 0.85;
      if (bleu === 'tir')
        u.flashC.value.set(1, 0.62, 0.25); // v432 : lueur orange de l'éclair de bouche
      else if (bleu === 'gel') u.flashC.value.set(0.7, 0.9, 1.3);
      else if (bleu) u.flashC.value.set(0.35, 0.75, 1.6);
      else u.flashC.value.set(1, 1, 1);
      u.couleur.value.set(0, 0, 0);
      if (n < 0.02 || typeof LAST_LIGHTS === 'undefined') return;
      somme.set(0, 0, 0);
      let r = 0,
        g = 0,
        b = 0;
      for (const l of LAST_LIGHTS) {
        const c = COULEURS_NUIT[l.c];
        if (!c) continue; // petite lumière neutre de chaque unité : pas de couleur
        const dx = l.x - x,
          dy = l.y - y,
          d = Math.hypot(dx, dy),
          f = 1 - d / (l.r * 1.15);
        if (f <= 0) continue;
        const w = f * f * (l.a || 0.3) * 2.4;
        // dans le repère de la case : l'image est tournée de rot à l'affichage
        const lx = dx * Math.cos(rot) + dy * Math.sin(rot),
          lz = -dx * Math.sin(rot) + dy * Math.cos(rot),
          k = d > 1 ? w / d : 0;
        somme.x += lx * k;
        somme.z += lz * k;
        somme.y += w * 0.7; // les lumières sont au-dessus du sol
        r += c[0] * w;
        g += c[1] * w;
        b += c[2] * w;
      }
      const plafond = Math.max(1, Math.max(r, g, b) / 0.95); // jamais blanc brûlé
      u.couleur.value.set(r / plafond, g / plafond, b / plafond).multiplyScalar(n);
      if (somme.lengthSq() > 1e-6) u.dir.value.copy(somme).normalize();
    }
    // lumière de base d'une grille : soleil le jour, lune froide la nuit (seulement couleurs et forces : aucun
    // programme WebGL à refaire)
    function ambiance(ciel, soleil, contre, jour) {
      const nuitCiel = new THREE.Color(0x8494c8),
        nuitSol = new THREE.Color(0x2a2a30),
        nuitSoleil = new THREE.Color(0x9fb4ff),
        c = {
          ciel: ciel.color.clone(),
          sol: ciel.groundColor.clone(),
          soleil: soleil.color.clone(),
          contre: contre.color.clone(),
        },
        posJour = soleil.position.clone(),
        posLune = new THREE.Vector3(5, 7, -5);
      let avant = -1;
      return () => {
        const n = typeof nightAmt !== 'undefined' ? Math.min(1, nightAmt) : 0;
        if (Math.abs(n - avant) < 0.01) return;
        avant = n;
        ciel.color.copy(c.ciel).lerp(nuitCiel, n);
        ciel.groundColor.copy(c.sol).lerp(nuitSol, n);
        ciel.intensity = jour.ciel * (1 - 0.15 * n);
        soleil.color.copy(c.soleil).lerp(nuitSoleil, n);
        soleil.intensity = jour.soleil * (1 - 0.3 * n);
        soleil.position.copy(posJour).lerp(posLune, n);
        contre.intensity = jour.contre * (1 + 1.2 * n); // liseré froid plus marqué la nuit
      };
    }
    return { preparer, regler, ambiance };
  }
  // flash blanc au coup : 1 à l'instant du coup, 0 après 120 ms
  const flashCoup = (now, t) => Math.max(0, 1 - (now - (t || -1e9)) / 120);
  // v428 : gelé par l'Extincteur (z.gelT dans le moteur) : il reste teinté de givre
  const zombieGele = v => {
    if (typeof G === 'undefined' || !G || !G.z) return false;
    const z = G.z.find(o => o.id === v.id);
    return !!(z && z.gelT > 0);
  };
  // v427 : électrocuté, il clignote en bleu pendant 600 ms (silhouette bleue de la démo)
  const ZAP_3D = 600;
  const flashZap = (now, t) => {
    const d = now - (t || -1e9);
    return d < 0 || d > ZAP_3D ? 0 : (Math.floor(d / 55) % 2 ? 1.1 : 0.45) * (1 - (d / ZAP_3D) * 0.6);
  };

  let niveau3D = 0;
  const coupures = []; // une fonction par grille 3D, appelée si l'appareil ne suit vraiment pas
  // un écran ouvert par-dessus le plateau (choix de carte, aube, menus, mode test) ou l'onglet caché : le téléphone
  // ralentit pour l'afficher, ce n'est pas la faute de la 3D. Pas de mesure, et la 3D se fige en attendant.
  const ecranOuvert = () =>
    (typeof document !== 'undefined' && document.hidden) || (typeof ov !== 'undefined' && ov && !ov.hidden);
  (function surveiller() {
    const garde = creerGardeFou();
    let prec = performance.now(),
      lentes = 0,
      fluides = 0;
    function mesure(now) {
      const reel = Math.min(2, (now - prec) / 1000);
      prec = now;
      if (ecranOuvert()) calmeJusqua = Math.max(calmeJusqua, now + 3000); // 3 s de répit après sa fermeture
      const ips = DIRECT || SURV ? garde(reel) : null;
      if (ips != null) {
        // au plus bas, on ne coupe que sous 15 images/s : le jeu seul tourne peut-être déjà vers 20 sur ce téléphone
        const seuil = niveau3D < CADENCES.length - 1 ? 22 : 15;
        lentes = ips < seuil ? lentes + 1 : 0;
        fluides = ips > 40 ? fluides + 1 : 0;
        if (lentes >= 2) {
          lentes = 0;
          if (niveau3D < CADENCES.length - 1) {
            niveau3D++;
            console.warn('Personnages 3D : rendu allégé à ' + CADENCES[niveau3D] + ' images par seconde');
          } else {
            coupures.forEach(couper => couper());
            return;
          }
        } else if (fluides >= 3 && niveau3D > 0) {
          // de nouveau fluide (un ralentissement passager l'avait fait baisser) : la qualité remonte d'un cran
          fluides = 0;
          niveau3D--;
        }
      }
      requestAnimationFrame(mesure);
    }
    requestAnimationFrame(mesure);
  })();

  // planches préparées à l'avance : un personnage passe en 3D dès que toutes ses planches sont chargées
  const index = document.createElement('script');
  index.src = 'assets/3d/planches.js';
  index.onload = () => {
    const P = window.PLANCHES_3D || {};
    for (const cle in P) {
      const A = { echelle: P[cle].echelle, clips: {} };
      let reste = 0;
      for (const nom in P[cle].clips) {
        const c = P[cle].clips[nom],
          image = new Image();
        reste++;
        image.onload = () => {
          if (--reste === 0) ATLAS[cle] = A;
        };
        image.src = 'assets/3d/planches/' + c.fichier;
        A.clips[nom] = Object.assign({ planche: image }, c);
      }
    }
  };
  document.head.appendChild(index);

  // ---------- Zombies en 3D en direct ----------
  // bibliothèques chargées l'une après l'autre (seulement avec ?3d=1), puis le corps Mixamo et ses animations
  const LIBS = [
    'three.min.js',
    'fflate.min.js',
    'FBXLoader.js',
    'BufferGeometryUtils.js',
    'SkeletonUtils.js',
    'GLTFLoader.js',
  ].map(f => 'assets/lib/' + f);
  LIBS.push('src/zombies-3d.js?v=' + (typeof VERSION === 'string' ? VERSION.split(' ')[0] : ''));
  LIBS.push('src/survivants-3d.js?v=' + (typeof VERSION === 'string' ? VERSION.split(' ')[0] : ''));
  // v329 : tourelles, chiens, groupes, véhicules et Chien zombie (maquette tools/3d/maquette-pack.html)
  LIBS.push('src/pack-3d.js?v=' + (typeof VERSION === 'string' ? VERSION.split(' ')[0] : ''));
  // v331 : défenses, postes et pièges (maquette tools/3d/maquette-objets.html)
  LIBS.push('src/objets-3d.js?v=' + (typeof VERSION === 'string' ? VERSION.split(' ')[0] : ''));
  // état de la 3D affiché au lancement, pour savoir pourquoi on verrait encore les dessins
  setTimeout(() => {
    if (typeof OPT !== 'undefined' && OPT.eco) annoncer(_t('Mode économie : personnages 3D coupés'));
    else annoncer(_t('Personnages 3D : chargement…'));
  }, 0);
  (function charger(k) {
    if (k >= LIBS.length) {
      // zombies et survivants chargés chacun de leur côté : si l'un échoue, l'autre s'affiche quand même
      const corps = fetch('assets/3d/xbot.fbx').then(r => r.arrayBuffer());
      Promise.all([corps, fetch('assets/3d/zombies-clips.json').then(r => r.json())])
        .then(([base, json]) => zombiesEnDirect(window.THREE, base, json))
        .catch(e => {
          console.warn('Zombies 3D en direct indisponibles :', e);
          annoncer(_t('Zombies 3D indisponibles') + ' (' + (e && e.message) + ')');
        });
      Promise.all([corps, fetch('assets/3d/survivants-clips-jeu.json').then(r => r.json())])
        .then(([base, json]) => {
          survivantsEnDirect(window.THREE, base, json);
          annoncer(_t('Survivants 3D prêts'));
        })
        .catch(e => {
          console.warn('Survivants 3D en direct indisponibles :', e);
          annoncer(_t('Survivants 3D indisponibles') + ' (' + (e && e.message) + ')');
        });
      return;
    }
    const s = document.createElement('script');
    s.src = LIBS[k];
    s.onload = () => charger(k + 1);
    s.onerror = () => {
      console.warn('Personnages 3D : fichier introuvable', LIBS[k]);
      annoncer(_t('Personnages 3D : fichier introuvable') + ' ' + LIBS[k]);
    };
    document.head.appendChild(s);
  })(0);

  function zombiesEnDirect(THREE, base, json) {
    const M = window.zombiesMixamo(THREE),
      CLIPS = {};
    for (const nom in json) {
      CLIPS[nom] = THREE.AnimationClip.parse(json[nom]);
      CLIPS[nom].uuid = THREE.MathUtils.generateUUID(); // sans identifiant, le moteur confond tous les clips
    }
    // la grille : une case par zombie, vue du dessus. CASE = pixels pour 1,24 m (MONDE), l'échelle des sprites.
    // v462 : case en rectangle, mesurée sur toutes les animations (tools/3d/mesure-cases.html) : un zombie occupe
    // 0,78 × 1,33 fois 1,24 m (bras et tête en avant, ventre du Gros). La case carrée de 1,24 m coupait mains, tête et
    // arme, et ces morceaux réapparaissaient en haut de la case voisine. Case de 0,86 × 1,45, recentrée de DECY.
    const CASE = caseNette(112, 34 * 1.3 * 1.5, 168),
      GRILLE = 8,
      MONDE = 1.24,
      CASE_L = Math.round(CASE * 0.86), // pixels de large d'une case
      CASE_H = Math.round(CASE * 1.45), // pixels de haut
      LARGE = (MONDE * CASE_L) / CASE, // mètres
      HAUT = (MONDE * CASE_H) / CASE,
      DECY = 0.095; // centre de la case sous le point d'ancrage du dessin, en fractions de MONDE (vers l'avant du zombie)
    const toile = document.createElement('canvas'),
      copie = creerCopie2D();
    const rendu = new THREE.WebGLRenderer({
      canvas: toile,
      antialias: !TELEPHONE && !PIXEL_ART,
      alpha: true,
      preserveDrawingBuffer: false,
    });
    rendu.setPixelRatio(1);
    rendu.setSize(CASE_L * GRILLE, CASE_H * GRILLE, false);
    rendu.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const ciel = new THREE.HemisphereLight(0xdfe6ff, 0x5a4a30, 0.75);
    scene.add(ciel);
    const soleil = new THREE.DirectionalLight(0xfff0d8, 0.8);
    soleil.position.set(-6, 6, 4); // v328 : soleil plus rasant, épaules et chapeaux prennent du volume vu du dessus
    scene.add(soleil);
    // contre-jour froid (v324) : détache la silhouette du plateau (bord des épaules et de la tête éclairé)
    const contreJour = new THREE.DirectionalLight(0xa8c4ff, 0.35);
    contreJour.position.set(3, 6, -8);
    scene.add(contreJour);
    const cam = new THREE.OrthographicCamera(
      (-LARGE * GRILLE) / 2,
      (LARGE * GRILLE) / 2,
      (HAUT * GRILLE) / 2,
      (-HAUT * GRILLE) / 2,
      0.1,
      50,
    );
    cam.position.set(0, 20, 0.001);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);

    // un modèle habillé par type de zombie, préparé quand le navigateur a du temps libre
    const corps = new THREE.FBXLoader().parse(base, ''),
      MODELES = {},
      aPreparer = M.ROSTER.slice();
    const auRepos = window.requestIdleCallback
      ? f => requestIdleCallback(f, { timeout: 2000 })
      : f => setTimeout(f, 50);
    (function preparer() {
      const Z = aPreparer.shift();
      if (!Z) return;
      try {
        const m = THREE.SkeletonUtils.clone(corps);
        m.traverse(o => {
          if (o.isSkinnedMesh) o.geometry = o.geometry.clone(); // chaque type a sa propre peinture
        });
        M.habiller(m, Z);
        M.fusionner(m);
        const cadre = Z.id === 'crawl' ? 1.45 : 1; // le rampant allongé a besoin de plus de place
        m.scale.setScalar(0.01 / cadre);
        MODELES[Z.id] = { m, Z, echelle: 1.3 * cadre, decale: 0.12 / cadre };
        calme();
      } catch (e) {
        console.warn(e);
      }
      auRepos(preparer);
    })();
    // v329 : Chien zombie modelé et animé dans Blender (tools/3d/blender/chien-zombie.py), rendu en aplats et contour
    if (THREE.GLTFLoader && window.packMixamo)
      fetch('assets/3d/chien-zombie.glb')
        .then(r => r.arrayBuffer())
        .then(b => new Promise((ok, ko) => new THREE.GLTFLoader().parse(b, '', ok, ko)))
        .then(glb => {
          const PK = window.packMixamo(THREE, M, null),
            roles = {};
          glb.animations.forEach(c => (CLIPS['chien_' + c.name] = c));
          const role = {
            mourir: 'mort',
            toucher: 'touche',
            attaquer: 'attaque',
            courir: 'course',
            attendre: 'attente',
          };
          for (const g in role) roles[g] = ['chien_' + role[g], 1];
          roles.marcher = ['chien_course', 0.7]; // trot boiteux : la course ralentie
          const m = glb.scene;
          PK.toonifier(m);
          m.scale.setScalar(0.9);
          // le dessin du chien est tourné vers le bas (DOWN) : le modèle 3D, lui, se tourne comme les autres zombies
          MODELES.zdog = { m, Z: { id: 'zdog', roles }, echelle: (34 * 1.3) / 30, decale: -0.05, sansBase: true };
        })
        .catch(e => console.warn('Chien zombie 3D indisponible :', e));

    const cases = new Array(GRILLE * GRILLE).fill(null),
      instances = new Map(),
      reserve = {};
    let creations = 0;
    // le zombie du jeu reçoit une case et un modèle 3D (repris de la réserve s'il y en a un)
    function instancePour(v, dist) {
      let inst = instances.get(v);
      if (inst) return inst;
      const mod = MODELES[v.k];
      let c = cases.indexOf(null);
      if (!mod || creations >= 2) return null; // pas plus de deux nouveaux par image, pour éviter les à-coups
      if (c < 0 && !v.dying) c = libererLePlusLoin(dist);
      if (c < 0) return null;
      creations++;
      const obj = (reserve[v.k] && reserve[v.k].pop()) || THREE.SkeletonUtils.clone(mod.m);
      NUIT.preparer(obj);
      obj.userData.mixer = obj.userData.mixer || new THREE.AnimationMixer(obj);
      obj.position.set(
        (-LARGE * GRILLE) / 2 + ((c % GRILLE) + 0.5) * LARGE,
        0,
        (-HAUT * GRILLE) / 2 + (Math.floor(c / GRILLE) + 0.5) * HAUT - mod.decale - DECY * MONDE,
      );
      scene.add(obj);
      inst = {
        v,
        obj,
        mixer: obj.userData.mixer,
        case: c,
        mod,
        vu: performance.now(),
        pret: false,
        geste: null,
        action: null,
      };
      cases[c] = inst;
      instances.set(v, inst);
      return inst;
    }
    // ex-essai 10 : grille pleine (64 zombies en 3D) : le zombie le plus loin de la maison rend sa case (il passe en
    // planche) à un zombie plus proche d'au moins une case ; rend la case libérée, ou -1
    function libererLePlusLoin(dist) {
      if (dist == null) return -1;
      let loin = null;
      instances.forEach(inst => {
        if (!inst.v.dying && inst.dist != null && (!loin || inst.dist > loin.dist)) loin = inst;
      });
      if (!loin || loin.dist < dist + T) return -1;
      const c = loin.case;
      liberer(loin);
      return c;
    }
    function liberer(inst) {
      scene.remove(inst.obj);
      inst.mixer.stopAllAction();
      (reserve[inst.v.k] = reserve[inst.v.k] || []).push(inst.obj);
      cases[inst.case] = null;
      instances.delete(inst.v);
    }
    // geste selon ce que fait le zombie dans le jeu, enchaîné en fondu comme dans la maquette
    function gesteDe(inst) {
      const v = inst.v,
        now = inst.nowJeu;
      if (v.dying) return 'mourir';
      if (now - (v.flash || -1e9) < 450) return 'toucher'; // touché : il encaisse le coup (animation Mixamo)
      if (now - (v.atk || -1e9) < 600) return 'attaquer';
      const bouge = now - v.t0 < v.dur;
      return bouge ? (v.k === 'run' || v.k === 'zero' ? 'courir' : 'marcher') : 'attendre';
    }
    function jouer(inst, geste) {
      // un nouveau coup pendant la réaction la relance depuis le début
      const nouveauCoup = geste === 'toucher' && inst.v.flash !== inst.coupJoue;
      if (inst.geste === geste && !nouveauCoup) return;
      if (geste === 'toucher') inst.coupJoue = inst.v.flash;
      const [nom, vitesse] = inst.mod.Z.roles[geste],
        clip = CLIPS[nom],
        a = inst.mixer.clipAction(clip),
        unique = geste === 'mourir' || geste === 'toucher';
      a.setLoop(unique ? THREE.LoopOnce : THREE.LoopRepeat);
      a.clampWhenFinished = unique;
      a.timeScale = vitesse;
      a.reset().play();
      if (inst.action && inst.action !== a) inst.action.crossFadeTo(a, geste === 'toucher' ? 0.08 : 0.25, false);
      else a.time = Math.random() * clip.duration; // chacun démarre à un moment différent de son pas
      inst.action = a;
      inst.geste = geste;
    }
    // position des yeux, en pixels (échelle CASE) depuis le point d'ancrage du dessin (les repères suivent la tête animée)
    const point = new THREE.Vector3();
    function reperesYeux(inst) {
      if (!inst.oeils) inst.oeils = ['oeilG', 'oeilD'].map(n => inst.obj.getObjectByName(n));
      if (!inst.oeils[0]) return;
      inst.yeux = inst.oeils.map(o => {
        o.getWorldPosition(point).project(cam); // coordonnées de -1 à 1 sur toute la grille
        const px = ((point.x + 1) / 2) * CASE_L * GRILLE,
          py = ((1 - point.y) / 2) * CASE_H * GRILLE;
        return [
          px - ((inst.case % GRILLE) + 0.5) * CASE_L,
          py - (Math.floor(inst.case / GRILLE) + 0.5) * CASE_H + DECY * CASE,
        ];
      });
    }
    // cadence du rendu selon la qualité partagée ; coupure si l'appareil ne suit vraiment pas
    let coupe = false,
      prec = performance.now(),
      cumul = 0;
    coupures.push(() => {
      coupe = true;
      console.warn('Zombies 3D en direct : appareil trop lent, retour aux images préparées');
      annoncer(_t('Zombies 3D coupés : l’appareil ne suit pas.'));
      [...instances.values()].forEach(liberer);
      DIRECT = null;
    });
    // v382 : lumière de nuit du zombie, depuis sa place sur le plateau et l'angle de son image (noté par dessiner)
    const NUIT = lumiereNuit(THREE),
      ambianceNuit = NUIT.ambiance(ciel, soleil, contreJour, { ciel: 0.75, soleil: 0.8, contre: 0.35 });
    function eclairer(inst) {
      try {
        const p = zpos(inst.v, inst.nowJeu);
        const zap = flashZap(performance.now(), inst.v.zapT),
          gel = zombieGele(inst.v);
        if (zap) NUIT.regler(inst.obj, p.x, p.y, inst.rot || 0, zap, true);
        else if (gel) NUIT.regler(inst.obj, p.x, p.y, inst.rot || 0, 0.55, 'gel');
        else NUIT.regler(inst.obj, p.x, p.y, inst.rot || 0, flashCoup(inst.nowJeu, inst.v.flash));
      } catch (e) {}
    }
    function image(now) {
      if (coupe) return;
      const reel = Math.min(0.5, (now - prec) / 1000);
      prec = now;
      cumul += reel;
      if (cumul < 1 / (CADENCES[niveau3D] + 1) || ecranOuvert()) {
        if (ecranOuvert()) cumul = 0;
        return requestAnimationFrame(image);
      }
      const dt = Math.min(0.15, cumul) * VITE_3D; // gestes 1,4 fois plus vite (VITE_3D, game.js)
      cumul = 0;
      creations = 0;
      try {
        for (const inst of [...instances.values()]) {
          if (now - inst.vu > 800) {
            liberer(inst);
            continue;
          }
          jouer(inst, gesteDe(inst));
          inst.mixer.update(dt);
          eclairer(inst);
        }
        ambianceNuit();
        if (instances.size) {
          const t3d = performance.now();
          rendu.render(scene, cam);
          copie.recopier(toile);
          COMPTEUR.ajouter('zombies', performance.now() - t3d);
          COMPTEUR.noterAppels('zombies', rendu.info.render.calls);
          instances.forEach(inst => {
            inst.pret = true;
            reperesYeux(inst);
          });
        }
      } catch (e) {
        console.warn(e);
      }
      requestAnimationFrame(image);
    }
    requestAnimationFrame(image);

    // ex-essai 5 : sous une balle, le zombie part un peu en arrière puis revient (image seulement, pas la position du
    // jeu). Le geste « touché » du modèle donne la bascule du corps ; les gros bougent moins.
    const RECUL_PX = 7,
      RECUL_MS = 260;
    function reculer(v, now, Zm) {
      const r = v.reculTir;
      if (!r || v.dying) return;
      const t = (now - r.t) / RECUL_MS;
      if (t < 0 || t > 1) return;
      const lourd = Zm && Zm.taille > 1.1 ? 0.45 : 1,
        d = RECUL_PX * (r.k || 1) * lourd * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t * 0.4);
      ctx.translate(Math.cos(r.a) * d, Math.sin(r.a) * d);
    }
    // ex-essai 4 : la même animation de mort, mais le corps tombe selon l'arme (game-fx3.js pose v.mortArme) :
    // balle → glisse en arrière ; explosion → projeté loin en tournoyant, soulevé puis retombé ; lame → s'affaisse
    // sur place en vacillant ; feu → se débat (secousses) avant de tomber. En attendant les animations Mixamo.
    function mortSelonArme(v, now, Zm) {
      const m = v.mortArme;
      if (!m || !v.dying) return;
      const t = (now - v.dying) / 1000;
      if (t < 0) return;
      const lourd = Zm && Zm.taille > 1.3 ? 0.35 : Zm && Zm.taille > 1.1 ? 0.7 : 1,
        sortie = u => 1 - (1 - Math.min(1, u)) ** 3,
        ca = Math.cos(m.a),
        sa = Math.sin(m.a);
      if (m.k === 'balle') {
        const d = 11 * lourd * sortie(t / 0.35);
        ctx.translate(ca * d, sa * d);
      } else if (m.k === 'boom') {
        const u = Math.min(1, t / 0.55),
          d = 26 * lourd * sortie(u),
          saut = 1 + 0.22 * lourd * Math.sin(Math.PI * u); // soulevé : plus près de la caméra
        ctx.translate(ca * d, sa * d);
        ctx.rotate((m.a > 0 ? 1 : -1) * 1.6 * lourd * sortie(u));
        ctx.scale(saut, saut);
      } else if (m.k === 'lame') {
        const u = Math.min(1, t / 0.5),
          s = 1 - 0.12 * sortie(u);
        ctx.rotate(Math.sin(t * 18) * 0.12 * (1 - u));
        ctx.scale(s, s);
      } else if (m.k === 'feu' && t < 0.7) {
        const f = 2.2 * (1 - t / 0.7);
        ctx.translate(Math.sin(t * 61) * f, Math.cos(t * 47) * f);
        ctx.rotate(Math.sin(t * 23) * 0.18 * (1 - t / 0.7));
      }
    }
    DIRECT = {
      // lueur des yeux posée sur les yeux du modèle 3D (même liste EYES que le jeu : couleur, clignement, nuit)
      yeux(v, p, now, alpha) {
        const inst = instances.get(v),
          spec = ZOMBIE_EYES[v.k];
        if (!inst || !inst.pret || !inst.yeux || !spec || !ctx.getTransform) return false;
        const d = sprK('z_' + v.k)[1];
        if (!d) return false;
        const sz = d[2] * inst.mod.echelle,
          b = d[0] === 'rot' && !inst.mod.sansBase ? d[1] : 0,
          m = ctx.getTransform(),
          // même rotation que drawSpr (-b), puis passage à l'écran
          versEcran = ([dx, dy]) => {
            const x = (dx / CASE) * sz,
              y = (dy / CASE) * sz,
              lx = x * Math.cos(b) + y * Math.sin(b),
              ly = -x * Math.sin(b) + y * Math.cos(b);
            return [m.a * lx + m.c * ly + m.e, m.b * lx + m.d * ly + m.f];
          };
        EYES.push({
          screen: true,
          left: versEcran(inst.yeux[0]),
          right: versEcran(inst.yeux[1]),
          r: 1.25 * Math.min(spec[3], 1.1) * Math.hypot(m.a, m.b), // taille plafonnée : un gros œil de boss faisait une torche
          color: spec[2],
          alpha,
          wx: p.x,
          wy: p.y,
          open: zombieBlinkOpen(v, now),
          point: true, // yeux du modèle 3D : deux points nets, sans flou lumineux autour
        });
        return true;
      },
      // dessine le zombie depuis sa case de la grille ; faux s'il n'a pas (encore) de modèle 3D
      dessiner(e, k, x, y, a, mul) {
        if (typeof OPT !== 'undefined' && OPT.eco) return false; // Mode économie : images préparées
        const dist = Math.hypot(x - CEN.x, y - CEN.y),
          inst = instancePour(e.zombie, dist);
        if (!inst) return false;
        inst.dist = dist;
        inst.vu = performance.now();
        inst.nowJeu = e.now;
        if (!inst.pret) return false;
        const d = sprK(k)[1];
        if (!d) return false;
        const [m, b, z] = d,
          sz = z * (mul || 1) * inst.mod.echelle;
        ctx.save();
        ctx.translate(x, y);
        reculer(e.zombie, e.now, inst.mod.Z);
        mortSelonArme(e.zombie, e.now, inst.mod.Z);
        inst.rot = m === 'rot' ? a - (inst.mod.sansBase ? 0 : b) : 0;
        if (m === 'rot') ctx.rotate(inst.rot);
        ctx.imageSmoothingQuality = 'medium'; // v400 : lissage moyen (v397 'low' : bords plus durs ; 'high' : plus coûteux)
        // sz = taille dessinée de 1,24 m : la case rectangulaire garde la même échelle, décalée de DECY
        ctx.drawImage(
          copie,
          (inst.case % GRILLE) * CASE_L,
          Math.floor(inst.case / GRILLE) * CASE_H,
          CASE_L,
          CASE_H,
          (-sz * CASE_L) / CASE / 2,
          -sz * (CASE_H / CASE / 2 - DECY),
          (sz * CASE_L) / CASE,
          (sz * CASE_H) / CASE,
        );
        ctx.restore();
        return true;
      },
    };
  }

  // ---------- Survivants en 3D en direct (v316) ----------
  // Même principe que les zombies : une grille WebGL à part, une case par survivant posé, rendue une fois par image,
  // puis recopiée à sa place. Habillage et gestes : src/survivants-3d.js (maquette « Barricard survivants 3D »).
  function survivantsEnDirect(THREE, base, json) {
    const MZ = window.zombiesMixamo(THREE),
      MS = window.survivantsMixamo(THREE, MZ),
      CLIPS = {},
      ROSTER = {};
    MS.ROSTER.forEach(Z => (ROSTER[Z.id] = Z));
    for (const nom in json) {
      CLIPS[nom] = THREE.AnimationClip.parse(json[nom]);
      CLIPS[nom].uuid = THREE.MathUtils.generateUUID();
    }
    // une case de 1,8 m (le survivant, ses bras et son arme : bâtons et bazooka débordent), vue du dessus
    // une case de 2,2 m : le survivant, ses bras et son arme (bâtons, bazooka, tir allongé débordent d'une case du plateau)
    const GRILLE = 6,
      MONDE = 2.2,
      DEMI = (MONDE * GRILLE) / 2,
      // échelle commune au plateau : une case (T = 64 px) fait 1,2 m, soit 53 px par mètre — celle des zombies 3D.
      // Les tailles des gabarits (enfant 0,8, Géant du ring 1,25…) sont dans le modèle : elles se voient d'une case à l'autre.
      M_PAR_CASE = 1.2,
      // v332 (Amine) : à l'échelle réelle, vus du dessus, les survivants faisaient moitié moins que les anciens dessins :
      // grossis de 1,3 pour remplir leur pastille (les défenses et les zombies 3D gardent l'échelle du plateau)
      GROSSIR_SURVIVANTS = 1.3,
      PX_M = (T / M_PAR_CASE) * GROSSIR_SURVIVANTS,
      ZOOM_PIECES = 1.45; // drawUnit grossit toutes les pièces de 1,45 : on l'annule pour rester à l'échelle du plateau // pixels du plateau par mètre (avant le grossissement des pièces), réglé sur la taille des sprites
    const CASE = caseNette(140, MONDE * PX_M, 256); // une case fait MONDE × PX_M unités du plateau une fois affichée
    const toile = document.createElement('canvas'),
      copie = creerCopie2D();
    const rendu = new THREE.WebGLRenderer({
      canvas: toile,
      antialias: !TELEPHONE && !PIXEL_ART,
      alpha: true,
      preserveDrawingBuffer: false,
    });
    rendu.setPixelRatio(1);
    rendu.setSize(CASE * GRILLE, CASE * GRILLE, false);
    rendu.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    // v338 : lumière baissée (0,7 → 0,55 et 1 → 0,8) : vus du dessus, les habits clairs (crème, rose) brûlaient en blanc
    // et perdaient leurs ombres, quand les sprites dessinés gardent leur modelé
    const ciel = new THREE.HemisphereLight(0xdfe6ff, 0x5a4a30, 0.55);
    scene.add(ciel);
    const soleil = new THREE.DirectionalLight(0xfff0d8, 0.8);
    soleil.position.set(-6, 6, 4); // v328 : soleil plus rasant, épaules et chapeaux prennent du volume vu du dessus
    scene.add(soleil);
    // contre-jour froid (v324) : détache la silhouette du plateau (bord des épaules et de la tête éclairé)
    const contreJour = new THREE.DirectionalLight(0xa8c4ff, 0.35);
    contreJour.position.set(3, 6, -8);
    scene.add(contreJour);
    const cam = new THREE.OrthographicCamera(-DEMI, DEMI, DEMI, -DEMI, 0.1, 50);
    cam.position.set(0, 20, 0.001);
    cam.up.set(0, 0, -1); // l'avant du modèle (+z) regarde vers le bas de l'écran
    cam.lookAt(0, 0, 0);

    // modèles habillés à la demande (seulement les survivants posés), quand le navigateur a du temps libre
    const corps = new THREE.FBXLoader().parse(base, ''),
      MODELES = {},
      demandes = [],
      auRepos = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 50);
    let enPreparation = false;
    function preparer() {
      const id = demandes.shift();
      if (!id) return (enPreparation = false);
      if (id.startsWith('pack:')) {
        fabriquerPack(id.slice(5));
        return auRepos(preparer);
      }
      try {
        const Z = ROSTER[id],
          m = THREE.SkeletonUtils.clone(corps);
        m.traverse(o => {
          if (o.isSkinnedMesh) o.geometry = o.geometry.clone();
        });
        MS.habiller(m, Z);
        MS.fusionner(m);
        m.scale.setScalar(0.01 * (Z.taille || 1));
        MODELES[id] = { m, Z };
        calme();
      } catch (e) {
        console.warn('Survivant 3D', id, e);
        MODELES[id] = null;
      }
      auRepos(preparer);
    }
    function demander(id) {
      if (id in MODELES || demandes.includes(id)) return;
      demandes.push(id);
      if (!enPreparation) {
        enPreparation = true;
        auRepos(preparer);
      }
    }

    // ---------- v329 : le pack 3D (tourelles, chiens-cowboys, groupes, véhicules) ----------
    // Chaque carte du pack est fabriquée à part (src/pack-3d.js : ses pièces bougent par code, ses humains ont leurs
    // propres gestes) puis gardée en réserve ; ses effets longs (balles, obus, éclairs, ondes) restent ceux du jeu en 2D.
    const PK = window.packMixamo ? window.packMixamo(THREE, MZ, MS) : null,
      PACK = {},
      HUMAINS_PACK = {},
      reservePack = {},
      enFabrication = {};
    if (PK) PK.LISTE.forEach(E => E.id !== 'zdog' && (PACK[E.id] = E));
    const fxPack = PK ? PK.effets(scene) : null;
    if (fxPack) ['balle', 'obus', 'eclair', 'onde', 'boum'].forEach(n => (fxPack[n] = () => {})); // ils déborderaient sur les cases voisines de la grille
    if (PK && window.objets3D)
      try {
        objetsEnDirect(THREE, MZ, PK);
      } catch (e) {
        console.warn('Objets 3D indisponibles :', e);
      }
    function humainPack(Z) {
      if (!HUMAINS_PACK[Z.id]) {
        const m = THREE.SkeletonUtils.clone(corps);
        m.traverse(o => {
          if (o.isSkinnedMesh) o.geometry = o.geometry.clone();
        });
        MS.habiller(m, Z);
        if (Z.apres) Z.apres(m);
        MS.fusionner(m);
        PK.fusionnerPieces(m);
        HUMAINS_PACK[Z.id] = m;
      }
      const obj = THREE.SkeletonUtils.clone(HUMAINS_PACK[Z.id]);
      obj.scale.setScalar(0.01 * (Z.taille || 1));
      return obj;
    }
    function fabriquerPack(id) {
      enFabrication[id] = (enFabrication[id] || 1) - 1;
      try {
        const persos = [],
          it = PACK[id].faire({
            fx: fxPack,
            glb: null,
            humain(Z) {
              const obj = humainPack(Z);
              persos.push({ obj, Z, mixer: new THREE.AnimationMixer(obj), action: null });
              return obj;
            },
          });
        PK.fusionnerPieces(it.racine);
        it.persos = persos;
        (reservePack[id] = reservePack[id] || []).push(it);
        calme();
      } catch (e) {
        console.warn('Carte 3D du pack', id, e);
        PACK[id] = null;
      }
    }
    function demanderPack(id) {
      if ((reservePack[id] && reservePack[id].length) || enFabrication[id]) return;
      enFabrication[id] = 1;
      demandes.push('pack:' + id);
      if (!enPreparation) {
        enPreparation = true;
        auRepos(preparer);
      }
    }
    // gestes d'un humain du pack : ceux de sa carte (Z.gestes), sinon ceux de sa façon de se battre
    const gestePack = (Z, geste) =>
      (Z.gestes && (Z.gestes[geste] || Z.gestes[geste.replace(/2$/, '')])) || MS.geste(Z, geste);
    function jouerPerso(p, geste) {
      const g = gestePack(p.Z, geste),
        clip = CLIPS[g[0]] || CLIPS.repos;
      if (!clip) return;
      const a = p.mixer.clipAction(clip),
        unique = ['toucher', 'victoire', 'agir', 'agir2'].includes(geste);
      a.setLoop(unique ? THREE.LoopOnce : THREE.LoopRepeat);
      a.clampWhenFinished = unique;
      a.timeScale = g[1];
      a.reset().play();
      if (p.action && p.action !== a) p.action.crossFadeTo(a, geste === 'toucher' ? 0.08 : 0.25, false);
      else if (!unique) a.time = Math.random() * clip.duration;
      p.action = a;
    }
    // le geste du jeu vaut pour toute la carte : ses humains le jouent, ses machines le traduisent en mouvement
    function jouerPack(inst, geste) {
      const relance = (geste === 'agir' || geste === 'agir2') && inst.geste === geste && !inst.action.isRunning();
      if (inst.geste === geste && !relance) return;
      inst.geste = geste;
      inst.gesteT = performance.now();
      inst.depuis = 0;
      inst.it.persos.forEach(p => jouerPerso(p, geste));
      const p0 = inst.it.persos[0];
      // une carte sans humain (camion) : le coup « dure » 1,2 s, comme une animation
      const fin = performance.now() + 1200;
      inst.action = p0 && p0.action ? p0.action : { isRunning: () => performance.now() < fin };
    }
    const ACTE_PACK = { agir2: 'agir', peur: 'viser', victoire: 'attendre', pause: 'attendre' };
    function animerPack(inst, now, dt) {
      inst.it.persos.forEach(p => p.mixer.update(dt));
      inst.depuis = (inst.depuis || 0) + dt;
      inst.it.maj(dt, now / 1000, ACTE_PACK[inst.geste] || inst.geste, inst.depuis);
    }

    const cases = new Array(GRILLE * GRILLE).fill(null),
      instances = new Map(), // case du plateau -> survivant 3D
      reserve = {};
    let creations = 0;
    function instancePour(i, u) {
      let inst = instances.get(i);
      if (inst && inst.id !== u.t) liberer(inst), (inst = null); // une autre carte a pris la place
      if (inst) return inst;
      if (PACK[u.t]) return instancePack(i, u);
      const mod = MODELES[u.t],
        c = cases.indexOf(null);
      if (!mod || c < 0 || creations >= 1) return null; // un nouveau par image au plus
      creations++;
      if (!(reserve[u.t] && reserve[u.t].length)) calme(); // copier un modèle prend un instant
      const obj = (reserve[u.t] && reserve[u.t].pop()) || THREE.SkeletonUtils.clone(mod.m);
      NUIT.preparer(obj);
      obj.userData.mixer = obj.userData.mixer || new THREE.AnimationMixer(obj);
      obj.position.set(
        -DEMI + ((c % GRILLE) + 0.5) * MONDE,
        mod.Z.hausse || 0,
        -DEMI + (Math.floor(c / GRILLE) + 0.5) * MONDE,
      );
      scene.add(obj);
      inst = {
        i,
        id: u.t,
        obj,
        mixer: obj.userData.mixer,
        case: c,
        mod,
        vu: performance.now(),
        pret: false,
        geste: null,
        action: null,
      };
      inst.siege = obj.getObjectByName('siege');
      cases[c] = inst;
      instances.set(i, inst);
      return inst;
    }
    // carte du pack : reprise de la réserve (fabriquée d'avance), sinon demandée pour plus tard
    function instancePack(i, u) {
      const c = cases.indexOf(null),
        it = reservePack[u.t] && reservePack[u.t].pop();
      if (!it) return demanderPack(u.t), null;
      if (c < 0 || creations >= 1) return reservePack[u.t].push(it), null;
      creations++;
      it.racine.position.set(-DEMI + ((c % GRILLE) + 0.5) * MONDE, 0, -DEMI + (Math.floor(c / GRILLE) + 0.5) * MONDE);
      NUIT.preparer(it.racine); // ex-essai 1 : le pack prend aussi la lumière de la nuit
      scene.add(it.racine);
      const inst = {
        i,
        id: u.t,
        pack: true,
        it,
        obj: it.racine,
        case: c,
        mod: { Z: { id: u.t } },
        vu: performance.now(),
        pret: false,
        geste: null,
        action: null,
      };
      cases[c] = inst;
      instances.set(i, inst);
      demanderPack(u.t); // une de plus en réserve, pour la prochaine carte identique
      return inst;
    }
    function liberer(inst) {
      scene.remove(inst.obj);
      cases[inst.case] = null;
      instances.delete(inst.i);
      if (inst.pack) {
        inst.it.persos.forEach(p => (p.mixer.stopAllAction(), (p.action = null)));
        (reservePack[inst.id] = reservePack[inst.id] || []).push(inst.it);
        return;
      }
      inst.mixer.stopAllAction();
      (reserve[inst.id] = reserve[inst.id] || []).push(inst.obj);
    }

    // aube : les survivants fêtent la nuit tenue pendant quelques secondes
    let nuitAvant = false,
      victoireT = -1e9;
    // un Colosse proche fait peur aux soutiens
    function colossePres(i, now) {
      if (typeof V === 'undefined' || !V.forEach) return false;
      const p = tc(i);
      let pres = false;
      V.forEach(v => {
        if (pres || v.k !== 'boss' || v.dying) return;
        const q = zpos(v, now);
        if (Math.hypot(q.x - p.x, q.y - p.y) < 150) pres = true;
      });
      return pres;
    }
    // geste en cours qui doit aller à son terme (coup, geste rare) : joué une fois, sans être relancé à chaque coup
    const enCoursDe = (inst, ...gestes) => gestes.includes(inst.geste) && inst.action && inst.action.isRunning();
    // geste selon ce que fait le survivant dans le jeu (v320 : plus de gestes relancés en rafale)
    function gesteDe(inst, now) {
      const nuit = typeof S !== 'undefined' && S.busy;
      if (now - victoireT < 4500) return (inst.pause = null), 'victoire';
      const g = gesteAction(inst, now, nuit);
      if (g) return (inst.pause = null), g;
      // geste de repos choisi par choisirPause : joué une fois jusqu'au bout, puis retour à l'attente
      if (inst.pause) {
        if (enCoursDe(inst, 'pause')) return 'pause';
        if (inst.geste !== 'pause') return 'pause';
        inst.pause = null;
      }
      const r = rechargement(inst);
      if (r) return r;
      const k = aGenou(inst, nuit);
      if (k) return k;
      return nuit ? 'viser' : 'attendre';
    }
    // ex-essai 6 : après 4 tirs, le tireur recharge dans le calme qui suit (un nouveau tir l'interrompt : la cadence ne
    // change pas). Fusil : fusilRecharge ; pistolet : pistoletRecharge, dès qu'il sera converti depuis Mixamo.
    const RECHARGES = { fusilTir: 'fusilRecharge', pistoletTir: 'pistoletRecharge' };
    function rechargement(inst) {
      const clip = RECHARGES[MS.geste(inst.mod.Z, 'agir')[0]];
      if (!clip || !CLIPS[clip]) return null;
      if (enCoursDe(inst, 'recharge')) return 'recharge';
      if (inst.geste === 'recharge') inst.tirs = 0; // rechargement fini
      return (inst.tirs || 0) >= 4 ? 'recharge' : null;
    }
    // ex-essai 7 : la nuit, les tireurs au pistolet passent à genou (Pistol Stand To Kneel) et y restent ; ils se
    // relèvent au jour. Seulement ceux qui tirent avec le geste de pistolet ordinaire.
    function aGenou(inst, nuit) {
      if (!nuit || MS.geste(inst.mod.Z, 'agir')[0] !== 'pistoletTir' || !CLIPS.pistoletVersGenou) {
        inst.aGenou = false;
        return null;
      }
      if (inst.aGenou) return 'genou';
      if (enCoursDe(inst, 'versGenou')) return 'versGenou';
      if (inst.geste === 'versGenou') return (inst.aGenou = true), 'genou';
      return 'versGenou';
    }
    // ce que le jeu impose (coup, touché, peur) ; rien au repos
    function gesteAction(inst, now, nuit) {
      const i = inst.i,
        Z = inst.mod.Z;
      // un coup commencé va jusqu'au bout ; le suivant alterne les deux variantes
      if (enCoursDe(inst, 'agir', 'agir2')) return inst.geste;
      // touché : au plus une réaction toutes les 2,5 s (les porteurs de bouclier encaissent sans arrêt)
      if (enCoursDe(inst, 'toucher')) return 'toucher';
      // ex-essai 7 : à genou, le tireur encaisse sans se relever
      if (now - (ouchT[i] || -1e9) < 450 && now - (inst.toucheT || -1e9) > 2500 && !inst.aGenou) {
        inst.toucheT = now;
        return 'toucher';
      }
      const ta = now - Math.max(atkT[i] || -1e9, castT[i] || -1e9);
      if (ta < 1100) {
        inst.nCoups = (inst.nCoups || 0) + 1;
        inst.tirs = (inst.tirs || 0) + 1;
        return inst.nCoups % 2 ? 'agir' : 'agir2';
      }
      if (nuit && MS.priseDe(Z) === 'soin' && colossePres(i, now)) return 'peur';
      return null;
    }
    // Gestes de repos (v324, plus rares en v330) : recharger, encourager, provoquer, s'étirer… Un seul survivant à la
    // fois sur tout le plateau, chacun au plus toutes les 40 s ; le jour un geste toutes les 12 à 20 s après la fin du
    // précédent, la nuit seulement les gestes calmes toutes les 25 à 40 s, jamais chez un survivant qui vient de se battre.
    let prochainePause = performance.now() + 8000;
    const existe = nom => !!CLIPS[nom];
    function choisirPause(now) {
      if (now < prochainePause) return;
      const nuit = typeof S !== 'undefined' && !!S.busy,
        tous = [...instances.values()];
      const attente = () => (nuit ? 25000 + Math.random() * 15000 : 12000 + Math.random() * 8000);
      // quelqu'un gesticule déjà : le prochain geste attendra la fin de celui-ci
      if (tous.some(inst => inst.pause)) return (prochainePause = now + attente());
      prochainePause = now + attente();
      const libres = tous.filter(inst => {
        const t = inst.nowJeu || now,
          calmeDepuis = t - Math.max(atkT[inst.i] || -1e9, castT[inst.i] || -1e9, ouchT[inst.i] || -1e9);
        return (
          !inst.pack &&
          inst.pret &&
          (inst.geste === 'attendre' || inst.geste === 'viser') &&
          now - (inst.pauseT || -1e9) > 40000 &&
          calmeDepuis > (nuit ? 5000 : 1500)
        );
      });
      if (!libres.length) return;
      const inst = libres[Math.floor(Math.random() * libres.length)],
        u = typeof G !== 'undefined' && G && G.grid ? G.grid[inst.i] : null,
        blesse = !!u && u.hp / Math.max(1, Z.maxHp(G, u)) < 0.34,
        choix = MS.pauses(inst.mod.Z, nuit, existe, blesse);
      if (!choix.length) return;
      inst.pause = choix[Math.floor(Math.random() * choix.length)];
      inst.pauseT = now;
    }
    // v330 : un survivant qui vient d'être posé réagit (salut, pouce, menace, son geste rare…) puis reste au repos
    const REACTIONS_EXCLUES = ['regarderAutour', 'etirer', 'pistoletGenouRepos', 'deception'];
    function reagirALaPose(inst) {
      const choix = MS.pauses(inst.mod.Z, false, existe, false).filter(g => !REACTIONS_EXCLUES.includes(g[0]));
      if (!choix.length) return;
      [...instances.values()].forEach(autre => autre !== inst && (autre.pause = null)); // jamais deux à la fois
      inst.pause = choix[Math.floor(Math.random() * choix.length)];
      inst.pauseT = performance.now();
      prochainePause = Math.max(prochainePause, inst.pauseT + 12000);
    }
    // v333 : arme lourde couchée vers la cible pendant le tir (fondu), et recul du corps à chaque coup (Bazooka)
    function armeEtRecul(inst, now, dt) {
      const tir = inst.geste === 'agir' || inst.geste === 'agir2';
      inst.wVise = (inst.wVise || 0) + ((tir ? 1 : 0) - (inst.wVise || 0)) * Math.min(1, dt * 8);
      MS.animerArmes(inst.obj, inst.wVise);
      const r = MS.reculDe(inst.mod.Z);
      if (!r) return;
      if (inst.z0 == null) inst.z0 = inst.obj.position.z;
      const t = (now - (inst.reculT || -1e9)) / 1000,
        k = t < 0 || t > 2 ? 0 : t < 0.07 ? t / 0.07 : Math.exp(-(t - 0.07) * 5); // à-coup en arrière, retour en douceur
      inst.obj.position.z = inst.z0 - r * k; // le modèle regarde vers +z : le recul l'emmène vers -z
    }
    // v432 : visée droite. Les animations Mixamo tiennent l'arme de travers (pistolet 12 à 23°, fusil à genou 30 à 39°,
    // fusils relevés de 18°) : le tir partait du canon mais pas dans son axe. Après l'animation, tout le corps tourne
    // pour que l'axe du canon passe par la cible (le modèle regarde vers +z, la cible est à CIBLE_M mètres devant), puis
    // le buste (Spine2) se penche pour le mettre à plat. Maquette : tools/3d/maquette-tirs.html.
    const GESTES_VISEE = { attendre: 1, viser: 1, agir: 1, agir2: 1, genou: 1 },
      vBout = new THREE.Vector3(),
      vArr = new THREE.Vector3(),
      vAxe = new THREE.Vector3(),
      HAUT = new THREE.Vector3(0, 1, 0),
      qPente = new THREE.Quaternion(),
      qParentSp = new THREE.Quaternion(),
      qInv = new THREE.Quaternion();
    // axe du canon (de l'arrière de l'arme vers le repère « bout »), dans la scène
    function axeCanon(bout) {
      bout.updateWorldMatrix(true, false);
      bout.getWorldPosition(vBout);
      vArr.set(0, -0.3, 0).add(bout.position);
      bout.parent.localToWorld(vArr);
      return vAxe.subVectors(vBout, vArr).normalize();
    }
    function viserDroit(inst, dt) {
      inst.obj.rotation.y = 0;
      if (inst.repereBout === undefined) inst.repereBout = inst.obj.getObjectByName('bout') || null;
      const bout = inst.repereBout;
      if (!bout || MS.reculDe(inst.mod.Z)) return; // pas d'arme à feu, ou bazooka (déjà pointé par animerArmes)
      const voulu = GESTES_VISEE[inst.geste] ? 1 : 0;
      inst.wDroit = (inst.wDroit || 0) + (voulu - (inst.wDroit || 0)) * Math.min(1, dt * 6);
      if (inst.wDroit < 0.01) return;
      const D = Math.max(1, inst.cibleM || 4),
        ox = inst.obj.position.x,
        oz = inst.obj.position.z;
      // lacet : la ligne du tir passe par la cible quand D·sin(cap) = s (s : décalage latéral du canon) ; deux passes
      let lacet = 0;
      for (let pass = 0; pass < 2; pass++) {
        const d = axeCanon(bout).setY(0).normalize(),
          s = d.x * (vBout.z - oz) - d.z * (vBout.x - ox),
          but = Math.asin(Math.max(-0.9, Math.min(0.9, s / D)));
        let e = but - Math.atan2(d.x, d.z);
        e = Math.atan2(Math.sin(e), Math.cos(e));
        lacet += e;
        inst.obj.rotation.y = lacet * inst.wDroit;
      }
      // tangage : lissé, pour garder le relevé bref du recul de l'animation
      if (inst.buste === undefined) {
        inst.buste = null;
        inst.obj.traverse(o => {
          if (!inst.buste && o.isBone && /Spine2$/.test(o.name)) inst.buste = o;
        });
      }
      const d = axeCanon(bout),
        pente = Math.asin(Math.max(-1, Math.min(1, d.y)));
      inst.pente = (inst.pente || 0) + (pente - (inst.pente || 0)) * Math.min(1, dt * 6);
      const sp = inst.buste;
      if (!sp) return;
      d.setY(0).normalize();
      vArr.crossVectors(d, HAUT).normalize(); // axe horizontal, à côté du canon
      qPente.setFromAxisAngle(vArr, -inst.pente * 0.9 * inst.wDroit);
      sp.parent.getWorldQuaternion(qParentSp);
      qInv.copy(qParentSp).invert();
      sp.quaternion.premultiply(qInv.multiply(qPente).multiply(qParentSp));
    }
    // gestes des ex-essais 6 et 7 (absents des tables de src/survivants-3d.js)
    function gesteEssai(inst, geste) {
      if (geste === 'recharge') return [RECHARGES[MS.geste(inst.mod.Z, 'agir')[0]], 1.1];
      if (geste === 'versGenou') return ['pistoletVersGenou', 1];
      if (geste === 'genou') return ['pistoletGenouRepos', 1];
      if (inst.aGenou && (geste === 'agir' || geste === 'agir2')) return ['pistoletGenou', 1.3]; // tir à genou
      return null;
    }
    function jouer(inst, geste) {
      const relance = (geste === 'agir' || geste === 'agir2') && inst.geste === geste && !inst.action.isRunning();
      if (inst.geste === geste && !relance) return;
      const g = geste === 'pause' ? inst.pause : gesteEssai(inst, geste) || MS.geste(inst.mod.Z, geste),
        clip = CLIPS[g[0]];
      if (!clip) return;
      const a = inst.mixer.clipAction(clip),
        unique = ['toucher', 'victoire', 'agir', 'agir2', 'pause', 'recharge', 'versGenou'].includes(geste);
      a.setLoop(unique ? THREE.LoopOnce : THREE.LoopRepeat);
      a.clampWhenFinished = unique;
      a.timeScale = g[1];
      a.reset().play();
      if (inst.action && inst.action !== a) inst.action.crossFadeTo(a, geste === 'toucher' ? 0.08 : 0.25, false);
      else if (!unique) a.time = Math.random() * clip.duration;
      inst.action = a;
      inst.geste = geste;
      inst.gesteT = performance.now();
      if (geste === 'agir' || geste === 'agir2') inst.reculT = performance.now();
      if (inst.siege) inst.siege.visible = /^assis/.test(g[0]); // fauteuil et chaise pliante seulement assis
    }

    // ex-essai 9 : personnage au repos depuis au moins 0,8 s, déjà affiché, sans geste en cours
    let calmeJour = false;
    const CADENCE_CALME = 12; // images 3D par seconde quand tout le monde attend le jour (ils respirent toujours)
    const estCalme = (inst, now) =>
      inst.pret && !inst.pause && inst.geste === 'attendre' && now - (inst.gesteT || 0) > 800;
    // cadence du rendu selon la qualité partagée (au plus 30 images 3D par seconde) ; coupure si l'appareil ne suit pas
    let coupe = false,
      prec = performance.now(),
      cumul = 0;
    coupures.push(() => {
      coupe = true;
      console.warn('Survivants 3D en direct : appareil trop lent, retour aux dessins');
      annoncer(_t('Survivants 3D coupés : l’appareil ne suit pas.'));
      [...instances.values()].forEach(liberer);
      SURV = null;
    });
    // v382 : lumière de nuit du survivant (le pack garde la lumière commune : ses matières sont partagées)
    const NUIT = lumiereNuit(THREE),
      ambianceNuit = NUIT.ambiance(ciel, soleil, contreJour, { ciel: 0.55, soleil: 0.8, contre: 0.35 });
    function eclairer(inst) {
      try {
        const { x, y } = tc(inst.i),
          a = facing[inst.i] ?? Math.atan2(y - CEN.y, x - CEN.x);
        // v432 : le survivant s'éclaire en orange au moment du tir (TIR_T, game-draw.js), sauf s'il est touché
        const coup = flashCoup(inst.nowJeu, ouchT[inst.i]),
          tir = typeof TIR_T !== 'undefined' && performance.now() - (TIR_T[inst.i] || -1e9) < 70 ? 0.6 : 0;
        if (tir > coup) NUIT.regler(inst.obj, x, y, a - Math.PI / 2, tir, 'tir');
        else NUIT.regler(inst.obj, x, y, a - Math.PI / 2, coup);
        blessure(inst);
      } catch (e) {}
    }
    // ex-essai 8 : sous 35 % de PV (comme le socle fissuré), le corps se salit en une demi-seconde ; soigné, il redevient propre
    function blessure(inst) {
      const u = inst.obj.userData.nuit,
        unite = typeof G !== 'undefined' && G.grid ? G.grid[inst.i] : null;
      if (!u || !unite) return;
      const voulu = unite.hp / Math.max(1, Z.maxHp(G, unite)) < 0.35 ? 1 : 0;
      u.blesse.value += Math.sign(voulu - u.blesse.value) * Math.min(Math.abs(voulu - u.blesse.value), 0.06);
    }
    function image(now) {
      if (coupe) return;
      const reel = Math.min(2, (now - prec) / 1000);
      prec = now;
      cumul += reel;
      const cadence = calmeJour ? Math.min(CADENCE_CALME, CADENCES[niveau3D]) : CADENCES[niveau3D];
      if (cumul < 1 / (cadence + 1) || ecranOuvert()) {
        if (ecranOuvert()) cumul = 0;
        return requestAnimationFrame(image);
      }
      const dt = Math.min(0.15, cumul) * VITE_3D; // gestes 1,4 fois plus vite (VITE_3D, game.js)
      cumul = 0;
      creations = 0;
      try {
        const nuit = typeof S !== 'undefined' && !!S.busy;
        if (nuitAvant && !nuit && typeof S !== 'undefined' && S.dawn) victoireT = now;
        nuitAvant = nuit;
        choisirPause(now);
        // ex-essai 9 : le jour, quand tous les personnages attendent, la 3D tourne moins vite (CADENCE_CALME) ; elle
        // repasse à pleine vitesse dès qu'un geste commence (pose, geste de repos, touché, aube). Une image figée
        // cassait le réalisme (Amine).
        calmeJour = !nuit && instances.size > 0 && [...instances.values()].every(inst => estCalme(inst, now));
        for (const inst of [...instances.values()]) {
          if (now - inst.vu > 800) {
            liberer(inst);
            continue;
          }
          if (inst.pack) {
            jouerPack(inst, gesteDe(inst, inst.nowJeu || now));
            animerPack(inst, now, dt);
            eclairer(inst);
            continue;
          }
          jouer(inst, gesteDe(inst, inst.nowJeu || now));
          inst.mixer.update(dt);
          MS.animerFlammes(inst.obj, now / 1000);
          armeEtRecul(inst, now, dt);
          viserDroit(inst, dt);
          eclairer(inst);
        }
        ambianceNuit();
        if (fxPack) fxPack.maj(dt);
        if (instances.size) {
          const t3d = performance.now();
          rendu.render(scene, cam);
          copie.recopier(toile);
          COMPTEUR.ajouter('survivants', performance.now() - t3d);
          COMPTEUR.noterAppels('survivants', rendu.info.render.calls);
          instances.forEach(inst => {
            inst.pret = true;
            reperesBout(inst);
          });
        }
      } catch (e) {
        console.warn(e);
      }
      requestAnimationFrame(image);
    }
    requestAnimationFrame(image);

    // v336 : bout du canon dans la case, en pixels depuis son centre (repère « bout » posé au bout de l'arme)
    const pointBout = new THREE.Vector3();
    function reperesBout(inst) {
      if (inst.repereBout === undefined) inst.repereBout = inst.obj.getObjectByName('bout') || null;
      if (!inst.repereBout) return;
      inst.repereBout.getWorldPosition(pointBout).project(cam);
      const px = ((pointBout.x + 1) / 2) * CASE * GRILLE,
        py = ((1 - pointBout.y) / 2) * CASE * GRILLE;
      inst.bout = [px - ((inst.case % GRILLE) + 0.5) * CASE, py - (Math.floor(inst.case / GRILLE) + 0.5) * CASE];
    }
    // v328 : ombre douce sous la figurine, décalée à l'opposé du soleil : les tenues claires se détachent du jeton crème
    let ombreCache = null;
    function ombrePortee(sz) {
      const r = sz * 0.2;
      if (!ombreCache || ombreCache.r !== r) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, 'rgba(20,14,8,.45)');
        g.addColorStop(0.6, 'rgba(20,14,8,.25)');
        g.addColorStop(1, 'rgba(20,14,8,0)');
        ombreCache = { r, g };
      }
      ctx.save();
      ctx.translate(r * 0.25, r * 0.2);
      ctx.fillStyle = ombreCache.g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    SURV = {
      // ce type de carte a un modèle 3D (survivant ou pack), même s'il n'est pas encore prêt
      prevu(u) {
        return !(typeof OPT !== 'undefined' && OPT.eco) && !!u && !!(ROSTER[u.t] || PACK[u.t]);
      },
      // vrai quand ce survivant est affiché en 3D (ses animations remplacent celles faites en code)
      gere(i) {
        const inst = instances.get(i);
        return !!inst && inst.pret && !(typeof OPT !== 'undefined' && OPT.eco);
      },
      // dessine le survivant depuis sa case ; faux tant que son modèle n'est pas prêt (le dessin d'origine reste)
      dessiner(i, u, now) {
        if (typeof OPT !== 'undefined' && OPT.eco) return false; // Mode économie : dessins
        if (!ROSTER[u.t] && !PACK[u.t]) return false;
        if (ROSTER[u.t]) demander(u.t);
        const inst = instancePour(i, u);
        if (!inst) return false;
        inst.vu = performance.now();
        inst.nowJeu = now;
        // v432 : distance de la cible en mètres du modèle (pour que la ligne du tir passe par elle)
        if (typeof TIR_CIBLE !== 'undefined' && TIR_CIBLE[i]) {
          const p = tc(i);
          inst.cibleM = Math.hypot(TIR_CIBLE[i].x - p.x, TIR_CIBLE[i].y - p.y) / PX_M;
        }
        if (inst.arrivee == null) {
          inst.arrivee = now - (bornT[i] || -1e9) < 4000; // carte tout juste posée (le modèle peut mettre un instant à se préparer)
          if (inst.arrivee && !inst.pack) reagirALaPose(inst);
        }
        if (!inst.pret) return false;
        const { x, y } = tc(i),
          a = facing[i] ?? Math.atan2(y - CEN.y, x - CEN.x),
          sz = (MONDE * PX_M) / ZOOM_PIECES;
        ctx.save();
        ctx.translate(x, y);
        ombrePortee(sz);
        ctx.rotate(a - Math.PI / 2); // le modèle regarde vers le bas de sa case
        ctx.imageSmoothingQuality = 'medium'; // v400 : lissage moyen (v397 'low' : bords plus durs ; 'high' : plus coûteux)
        ctx.drawImage(
          copie,
          (inst.case % GRILLE) * CASE,
          Math.floor(inst.case / GRILLE) * CASE,
          CASE,
          CASE,
          -sz / 2,
          -sz / 2,
          sz,
          sz,
        );
        // v336 : bout du canon du modèle animé, pour que les tirs en partent
        if (inst.bout && typeof noterBouche === 'function')
          noterBouche((inst.bout[0] * sz) / CASE, (inst.bout[1] * sz) / CASE);
        ctx.restore();
        return true;
      },
    };
  }
  // ---------- v331 : défenses, postes et pièges en 3D (src/objets-3d.js) ----------
  // Un objet ne bouge presque jamais : chaque case garde une image de son objet, rendue une fois puis refaite seulement
  // quand il change (usure, raccords avec les murs voisins, jour ou nuit). La 3D ne tourne en continu que pendant une
  // animation (coup reçu, riposte, poste qui agit, piège qui se déclenche) et pour le brasero.
  function objetsEnDirect(THREE, MZ, PK) {
    const OB = window.objets3D(THREE, MZ, PK),
      DEF = {};
    OB.LISTE.forEach(E => (DEF[E.id] = E));
    const GRILLE = 4,
      MONDE = 2.2, // mètres d'une case : l'objet (1,2 m), sa hauteur, ses halos et ses débris
      // vue inclinée : vu pile du dessus, un mur n'est qu'un trait. Le sol reste à plat (raccords calés sur la grille du
      // plateau) et la hauteur monte vers le haut de l'écran (HAUTEUR m d'écran par mètre). L'objet est posé plus bas
      // dans sa case (BAS) pour laisser la place à sa hauteur.
      HAUTEUR = 0.5,
      BAS = 0.38,
      DEMI = (MONDE * GRILLE) / 2,
      PX_M = T / 1.2, // une case du plateau (T px) fait 1,2 m
      ZOOM_PIECES = 1.45, // drawUnit grossit les pièces : annulé pour rester à l'échelle du plateau
      CASE = caseNette(160, MONDE * PX_M, 256), // pixels d'une case de la grille 3D
      DUREES = { agir: 1500, toucher: 650 },
      TOUJOURS = { brasero: true }; // objets animés en permanence
    const toile = document.createElement('canvas');
    const rendu = new THREE.WebGLRenderer({
      canvas: toile,
      antialias: !TELEPHONE && !PIXEL_ART,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    rendu.setPixelRatio(1);
    rendu.setSize(CASE * GRILLE, CASE * GRILLE, false);
    rendu.setClearColor(0x000000, 0);
    // deux scènes : les images fixes, sans effets, et les objets animés avec leurs effets (débris, fumée, flammes)
    function sceneEclairee() {
      const sc = new THREE.Scene();
      const ciel = new THREE.HemisphereLight(0xdfe6ff, 0x5a4a30, 0.5);
      sc.add(ciel);
      const soleil = new THREE.DirectionalLight(0xfff0d8, 0.85);
      soleil.position.set(-6, 6, 4);
      sc.add(soleil);
      const contreJour = new THREE.DirectionalLight(0xa8c4ff, 0.35);
      contreJour.position.set(3, 6, -8);
      sc.add(contreJour);
      sc.userData.ambiance = NUIT.ambiance(ciel, soleil, contreJour, { ciel: 0.5, soleil: 0.85, contre: 0.35 });
      // tout ce qui est posé dans `incline` est cisaillé : z' = z - HAUTEUR × y
      const incline = new THREE.Group();
      incline.matrixAutoUpdate = false;
      incline.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, 0, -HAUTEUR, 1, 0, 0, 0, 0, 1);
      sc.add(incline);
      sc.userData.incline = incline;
      return sc;
    }
    // ex-essai 1 : lune et lumières de la nuit sur les objets, comme sur les personnages (v382)
    const NUIT = lumiereNuit(THREE);
    const sceneFixe = sceneEclairee(),
      sceneAnim = sceneEclairee();
    const cam = new THREE.OrthographicCamera(-DEMI, DEMI, DEMI, -DEMI, 0.1, 50);
    cam.position.set(0, 20, 0.001);
    cam.up.set(0, 0, -1); // +z vers le bas de l'écran, comme les lignes du plateau
    cam.lookAt(0, 0, 0);
    const fx = OB.effets(sceneAnim.userData.incline);
    // effets qui partent loin (balles, obus, éclairs, ondes) : ils déborderaient sur les cases voisines de la grille
    ['balle', 'obus', 'eclair', 'onde'].forEach(n => fx[n] && (fx[n] = () => {}));
    // les objets gardent ce relais : leurs effets ne vont dans la scène que pendant une animation
    let effetsActifs = false;
    const relais = {};
    Object.keys(fx).forEach(n => {
      if (typeof fx[n] === 'function') relais[n] = (...a) => (effetsActifs ? fx[n](...a) : undefined);
    });
    let nuit = false;
    const ctxObjet = { fx: relais, nuit: () => nuit };

    const instances = new Map(), // case du plateau -> objet 3D
      reserve = {};
    let creations = 0;
    const centreCase = c => [-DEMI + ((c % GRILLE) + 0.5) * MONDE, -DEMI + (Math.floor(c / GRILLE) + 0.5) * MONDE];
    function fabriquer(id) {
      const pris = reserve[id] && reserve[id].pop();
      if (pris) return pris;
      if (creations >= 1) return null; // un nouvel objet par image au plus
      creations++;
      calme();
      try {
        const it = DEF[id].faire(ctxObjet);
        OB.fusionnerPieces(it.racine);
        return it;
      } catch (e) {
        console.warn('Objet 3D', id, e);
        DEF[id] = null;
        return null;
      }
    }
    function liberer(inst) {
      if (inst.it.racine.parent) inst.it.racine.parent.remove(inst.it.racine);
      instances.delete(inst.i);
      (reserve[inst.id] = reserve[inst.id] || []).push(inst.it);
    }
    const usureDe = u => {
      if (!Z.U[u.t].block) return 0;
      const f = Math.max(0, u.hp) / Math.max(1, Z.maxHp(G, u));
      return f > 0.66 ? 0 : f > 0.33 ? 1 : 2;
    };
    // état voulu de l'objet de la case i, d'après le jeu ; null tant que l'objet n'est pas fabriqué
    function suivre(i, u, liens, angle = 0) {
      let inst = instances.get(i);
      if (inst && inst.id !== u.t) liberer(inst), (inst = null);
      if (!inst) {
        const it = fabriquer(u.t);
        if (!it) return null;
        inst = { i, id: u.t, it, img: null, cleImg: '', usure: -1, liens: null, anim: null, angle: 0 };
        inst.atk = atkT[i];
        inst.coup = Math.max(UHIT[i] || 0, ouchT[i] || 0);
        instances.set(i, inst);
      }
      inst.vu = performance.now();
      const n = usureDe(u),
        lk = liens ? JSON.stringify(liens) : '';
      inst.usureVoulue = n;
      inst.liensVoulus = liens;
      inst.angleVoulu = angle;
      inst.cle = n + '|' + lk + '|' + (nuit ? 1 : 0) + '|' + angle.toFixed(2) + lumiereDe(inst);
      inst.cleLiens = lk;
      // le jeu signale une riposte, un effet ou un piège déclenché (atkT), ou un coup reçu (UHIT, ouchT)
      const t = performance.now(),
        coup = Math.max(UHIT[i] || 0, ouchT[i] || 0);
      if (atkT[i] !== inst.atk) {
        inst.atk = atkT[i];
        inst.anim = { act: 'agir', debut: t };
      } else if (coup !== inst.coup) {
        inst.coup = coup;
        if (!inst.anim || inst.anim.act !== 'agir') inst.anim = { act: 'toucher', debut: t };
      }
      return inst;
    }
    // ex-essai 1 : lumière de nuit de l'objet, résumée en clé grossière (couleur, direction en 8 secteurs, force de la
    // nuit) pour ne refaire son image que quand elle change vraiment, au plus toutes les 1,5 s
    function lumiereDe(inst) {
      const t = performance.now();
      if (inst.lumT && t - inst.lumT < 1500) return inst.lumCle;
      inst.lumT = t;
      NUIT.preparer(inst.it.racine, true);
      const { x, y } = tc(inst.i);
      NUIT.regler(inst.it.racine, x, y, 0, 0);
      const u = inst.it.racine.userData.nuit,
        c = u.couleur.value,
        d = u.dir.value,
        n = typeof nightAmt !== 'undefined' ? Math.round(Math.min(1, nightAmt) * 4) : 0;
      inst.lumCle =
        '|' +
        n +
        [c.x, c.y, c.z].map(v => Math.round(v * 4)).join('') +
        Math.round((Math.atan2(d.z, d.x) / Math.PI) * 4);
      return inst.lumCle;
    }
    // l'image de l'objet, posée à sa place (le pied de l'objet au centre de la case)
    function poser(inst, x, y, sz) {
      if (!inst || !inst.img) return false;
      const bas = (sz * BAS) / MONDE;
      ctx.drawImage(inst.img, x - sz / 2, y - sz / 2 - bas, sz, sz);
      return true;
    }
    // un objet seul regarde vers l'extérieur, droit ou à 45° (angle à l'écran, sens des aiguilles d'une montre)
    function angleSeul(i) {
      const { x, y } = tc(i),
        dehors = Math.atan2(y - CEN.y, x - CEN.x) - Math.PI / 2;
      return Math.round(dehors / (Math.PI / 4)) * (Math.PI / 4);
    }
    // liens des murs et des barbelés raccordables (règle de src/objets-3d.js : 8 voisins de la même famille, tous les murs ensemble)
    let cleLiens = '',
      liensCases = new Map();
    function liensDuPlateau() {
      const cases = [];
      G.grid.forEach((v, k) => {
        const w = Z.wallAt(G, k) || (v && v.t === 'wire' ? v : null);
        if (w && OB.FAMILLE[w.t]) {
          const [lig, col] = Z.rc(k);
          cases.push({ id: w.t, col, lig, k });
        }
      });
      const cle = cases.map(c => c.k + c.id).join(',');
      if (cle !== cleLiens) {
        cleLiens = cle;
        liensCases = new Map();
        OB.liensDuPlan(cases).forEach((l, c) => liensCases.set(c.k, l));
      }
      return liensCases;
    }
    const eco = () => typeof OPT !== 'undefined' && OPT.eco;

    // ---------- rendu : les animations d'abord, puis les images à refaire ----------
    let coupe = false,
      prec = performance.now(),
      cumul = 0;
    coupures.push(() => {
      coupe = true;
      [...instances.values()].forEach(liberer);
      OBJ = null;
    });
    function placer(inst, c, scene) {
      const [x, z] = centreCase(c);
      inst.it.racine.position.set(x, 0, z + BAS);
      inst.it.racine.rotation.y = -inst.angleVoulu; // tourner le modèle : la hauteur reste vers le haut de l'écran
      if (inst.it.racine.parent !== scene.userData.incline) scene.userData.incline.add(inst.it.racine);
      if (inst.usure !== inst.usureVoulue && inst.it.usure) inst.it.usure(inst.usureVoulue);
      inst.usure = inst.usureVoulue;
      if (inst.liens !== inst.cleLiens && inst.it.raccorder) inst.it.raccorder(inst.liensVoulus || []);
      inst.liens = inst.cleLiens;
    }
    function copier(inst, c) {
      if (!inst.img) {
        inst.img = document.createElement('canvas');
        inst.img.width = inst.img.height = CASE;
      }
      const g = inst.img.getContext('2d');
      g.clearRect(0, 0, CASE, CASE);
      g.drawImage(toile, (c % GRILLE) * CASE, Math.floor(c / GRILLE) * CASE, CASE, CASE, 0, 0, CASE, CASE);
    }
    function image(now) {
      if (coupe) return;
      const reel = Math.min(2, (now - prec) / 1000);
      prec = now;
      cumul += reel;
      if (cumul < 1 / (CADENCES[niveau3D] + 1) || ecranOuvert()) {
        if (ecranOuvert()) cumul = 0;
        return requestAnimationFrame(image);
      }
      const dt = Math.min(0.15, cumul) * VITE_3D; // gestes 1,4 fois plus vite (VITE_3D, game.js)
      cumul = 0;
      creations = 0;
      try {
        nuit = typeof S !== 'undefined' && !!S.busy;
        sceneFixe.userData.ambiance(), sceneAnim.userData.ambiance();
        const base = nuit ? 'viser' : 'attendre',
          t = now / 1000;
        const animes = [],
          aRefaire = [];
        for (const inst of [...instances.values()]) {
          if (now - inst.vu > 800) {
            liberer(inst);
            continue;
          }
          if (inst.anim && now - inst.anim.debut > DUREES[inst.anim.act]) inst.anim = null;
          if (inst.anim || TOUJOURS[inst.id]) animes.push(inst);
          else if (inst.cle !== inst.cleImg) aRefaire.push(inst);
        }
        // objets animés : chacun garde sa case de la grille tant qu'il bouge (ses effets y restent)
        const prises = new Set(animes.map(a => a.caseAnim).filter(c => c != null));
        animes.forEach(inst => {
          if (inst.caseAnim != null) return;
          let c = 0;
          while (prises.has(c)) c++;
          if (c >= GRILLE * GRILLE) return; // grille pleine : l'objet garde sa dernière image
          inst.caseAnim = c;
          prises.add(c);
        });
        instances.forEach(inst => {
          if (inst.caseAnim != null && !animes.includes(inst)) {
            inst.caseAnim = null; // fin de l'animation : l'image fixe sera refaite
            sceneAnim.userData.incline.remove(inst.it.racine);
            inst.cleImg = '';
            aRefaire.push(inst);
          }
        });
        const enCases = animes.filter(inst => inst.caseAnim != null);
        if (enCases.length) {
          effetsActifs = true;
          enCases.forEach(inst => {
            placer(inst, inst.caseAnim, sceneAnim);
            const a = inst.anim;
            inst.it.maj(dt, t, a ? a.act : base, a ? (now - a.debut) / 1000 : t);
          });
          fx.maj(dt);
          effetsActifs = false;
          const t3d = performance.now();
          rendu.render(sceneAnim, cam);
          COMPTEUR.ajouter('objets', performance.now() - t3d);
          enCases.forEach(inst => copier(inst, inst.caseAnim));
        } else if (fx.vider) fx.vider();
        // images fixes à refaire : jusqu'à une grille par image
        const lot = aRefaire.slice(0, GRILLE * GRILLE);
        if (lot.length) {
          lot.forEach((inst, c) => {
            placer(inst, c, sceneFixe);
            inst.it.maj(0.016, t, base, 0);
            inst.it.maj(0.016, t, base, 5);
          });
          const t3d = performance.now();
          rendu.render(sceneFixe, cam);
          COMPTEUR.ajouter('objets', performance.now() - t3d);
          lot.forEach((inst, c) => {
            copier(inst, c);
            inst.cleImg = inst.cle;
            sceneFixe.userData.incline.remove(inst.it.racine);
          });
        }
      } catch (e) {
        console.warn(e);
      }
      requestAnimationFrame(image);
    }
    requestAnimationFrame(image);

    OBJ = {
      // poste, piège ou objet seul, dessiné par drawUnit (pièces grossies de 1,45)
      prevu(u) {
        return !eco() && !!u && !!DEF[u.t];
      },
      dessiner(i, u, now) {
        if (eco() || !DEF[u.t]) return false;
        const inst = suivre(i, u, null, angleSeul(i));
        return poser(inst, tc(i).x, tc(i).y, (MONDE * PX_M) / ZOOM_PIECES);
      },
      // murs raccordables à la place du rempart en 2D ; faux (dessins) tant qu'une case n'a pas son image
      remparts(ramp) {
        if (eco()) return false;
        const liens = liensDuPlateau(),
          murs = [];
        G.grid.forEach((v, k) => {
          const w = Z.wallAt(G, k);
          const l = liens.get(k) || [];
          if (w && PLAIN.has(w.t) && DEF[w.t]) murs.push([k, w, suivre(k, w, l, l.length ? 0 : angleSeul(k))]);
          else if (w && PLAIN.has(w.t)) murs.push([k, w, null]);
        });
        // un mur sans image : dessins pour tous, sauf s'il vient d'être posé (il attend sa 3D sans rien montrer)
        if (murs.some(m => (!m[2] || !m[2].img) && !enAttente3D(m[0], m[1].t))) return false;
        const now = performance.now();
        murs.forEach(([k, w, inst]) => {
          const p = tc(k);
          if (!inst || !inst.img) return ramp.add(k);
          poser(inst, p.x + wallJit(now, k), p.y, MONDE * PX_M);
          ramp.add(k);
          if (w.gold) LABELS.push([p.x, p.y + 4, w.gold > 1 ? w.gold + '★' : '★']);
        });
        murs.forEach(([k, w]) => {
          const p = tc(k),
            f = Math.max(0, w.hp) / Z.maxHp(G, w);
          hpBar(p.x, p.y - 24, f, f > 0.4 ? HPC().ok : HPC().low);
        });
        return true;
      },
      // barbelés raccordés en une ligne de rouleaux, à la place du dessin 2D
      barbeles() {
        if (eco() || !DEF.wire) return false;
        const liens = liensDuPlateau(),
          cases = [];
        G.grid.forEach((u, k) => {
          const l = liens.get(k) || [];
          if (u && u.t === 'wire') cases.push([k, suivre(k, u, l, l.length ? 0 : angleSeul(k))]);
        });
        if (cases.some(c => (!c[1] || !c[1].img) && !enAttente3D(c[0], 'wire'))) return false;
        cases.forEach(([k, inst]) => poser(inst, tc(k).x, tc(k).y, MONDE * PX_M));
        return true;
      },
    };
  }
})();
