// Maquette du pack 3D restant (essai, pas encore branché au jeu) : tourelles, chiens, groupes, véhicules et Chien zombie.
// Les humains reprennent le X Bot habillé par src/survivants-3d.js ; machines, chiens à quatre pattes, têtes de chien
// et effets sont faits ici en code, avec les mêmes aplats et le même contour sombre (O.piece).
// packMixamo(THREE, MZ, MS) → { LOTS, LISTE, effets(scene), fusionnerPieces, toonifier } ; chaque entrée de LISTE a
// faire(ctx) → { racine, maj(dt, t, act, k) }. Branché au jeu par src/game-3d.js (v329), maquette tools/3d/maquette-pack.html.
function packMixamo(THREE, MZ, MS) {
  const O = MZ.outils;
  // ---------- Palette des illustrations ----------
  const C = {
    creme: '#f0e8d4',
    creme2: '#d8caa8',
    encre: '#2a2420',
    encre2: '#463a32',
    orange: '#d8662c',
    orangeF: '#a84c22',
    rouge: '#b8342a',
    rougeF: '#7a2620',
    brun: '#7a4a2a',
    bois: '#8a5a32',
    kaki: '#7e7a4e',
    kakiF: '#55573a',
    acier: '#6a707a',
    acierC: '#a8aeb6',
    rouille: '#9a5a32',
    gris: '#8a8a84',
    chou: '#6a9a44',
    cuivre: '#c87a3a',
    bleuChien: '#5a7aa8',
    blanc: '#e8e2d6',
  };
  // ---------- Matières et formes ----------
  const cacheUni = {},
    cacheTissu = {};
  const uni = c => cacheUni[c] || (cacheUni[c] = O.texture((g, S) => O.fond(g, S, c), 8));
  const tissu = c => cacheTissu[c] || (cacheTissu[c] = O.tissu(c));
  const BOITE = new THREE.BoxGeometry(1, 1, 1),
    CYL = new THREE.CylinderGeometry(1, 1, 1, 20),
    CONE = new THREE.ConeGeometry(1, 1, 16),
    SPH = O.SPH;
  const G = () => new THREE.Group();
  // pièce peinte en aplat (métal, bois) ou en tissu (poil, toile), avec contour sombre
  const P = (geo, c, parent, pos, sc, rot) => O.piece(geo, uni(c), parent, pos, sc, rot);
  const T = (geo, c, parent, pos, sc, rot) => O.piece(geo, tissu(c), parent, pos, sc, rot);
  const lum = (c, op = 1) =>
    new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
  // roue couchée sur l'axe X
  function roue(parent, pos, r, l, jante = C.creme2) {
    const g = G();
    g.position.set(...pos);
    P(CYL, '#2a2826', g, [0, 0, 0], [r, l, r], [0, 0, Math.PI / 2]);
    P(CYL, jante, g, [0, 0, 0], [r * 0.55, l * 1.04, r * 0.55], [0, 0, Math.PI / 2]);
    parent.add(g);
    return g;
  }
  // éclair de bouche : allongé vers l'avant (+Z de son parent), caché au repos
  function eclairBouche(parent, pos, s) {
    const m = new THREE.Mesh(SPH, lum(0xffc050));
    m.position.set(...pos);
    m.scale.set(s, s, s * 2.2);
    const coeur = new THREE.Mesh(SPH, lum(0xfff4c8));
    coeur.scale.setScalar(0.5);
    m.add(coeur);
    m.visible = false;
    parent.add(m);
    // v336 : repère de la bouche du canon pour le jeu (les tirs 2D en partent)
    const bout = new THREE.Object3D();
    bout.name = 'bout';
    bout.position.set(...pos);
    parent.add(bout);
    return m;
  }
  const monde = (o, x = 0, y = 0, z = 0) => o.localToWorld(new THREE.Vector3(x, y, z));
  const avantDe = o => {
    const q = o.getWorldQuaternion(new THREE.Quaternion());
    return new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize();
  };

  // ---------- Effets : fumée, balles, explosions, étincelles, éclairs, onde d'attirance ----------
  function effets(scene) {
    const liste = [];
    const ajouter = (mesh, vie, maj) => {
      scene.add(mesh);
      liste.push({ mesh, vie, age: 0, maj });
    };
    const fx = {
      fumee(p, coul = 0x9a968c, taille = 0.25, monte = 0.6) {
        const m = new THREE.Mesh(SPH, lum(coul, 0.7));
        m.position.copy(p);
        m.scale.setScalar(taille * 0.5);
        const v = new THREE.Vector3((Math.random() - 0.5) * 0.3, monte, (Math.random() - 0.5) * 0.3);
        ajouter(m, 1.3, (e, dt) => {
          m.position.addScaledVector(v, dt);
          m.scale.multiplyScalar(1 + dt * 1.1);
          m.material.opacity = 0.7 * (1 - e.age / e.vie);
        });
      },
      balle(p, dir, vitesse = 20) {
        const m = new THREE.Mesh(BOITE, lum(0xffe080));
        m.scale.set(0.035, 0.035, 0.4);
        m.position.copy(p);
        m.lookAt(p.clone().add(dir));
        ajouter(m, 0.2, (e, dt) => m.position.addScaledVector(dir, vitesse * dt));
      },
      boum(p, taille = 1) {
        const m = new THREE.Mesh(SPH, lum(0xffa040, 0.9));
        m.position.copy(p);
        ajouter(m, 0.45, e => {
          const k = e.age / e.vie;
          m.scale.setScalar(taille * (0.2 + 0.8 * k));
          m.material.opacity = 0.9 * (1 - k);
        });
        for (let i = 0; i < 6; i++)
          fx.fumee(
            p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.1, (Math.random() - 0.5) * 0.7)),
            0x4e4a44,
            0.45 * taille,
            0.7,
          );
        fx.etincelles(p, 10);
      },
      etincelles(p, n = 8, coul = 0xffd070) {
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(BOITE, lum(coul));
          m.scale.setScalar(0.035);
          m.position.copy(p);
          const v = new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3);
          ajouter(m, 0.45, (e, dt) => {
            v.y -= 9 * dt;
            m.position.addScaledVector(v, dt);
          });
        }
      },
      // arc électrique en zigzag, refait à chaque apparition
      eclair(a, b, coul = 0x9ad8ff) {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const p = a.clone().lerp(b, i / 10);
          if (i && i < 10)
            p.add(
              new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.28),
            );
          pts.push(p);
        }
        const courbe = new THREE.CatmullRomCurve3(pts);
        const coeur = new THREE.Mesh(new THREE.TubeGeometry(courbe, 30, 0.018, 4), lum(0xffffff));
        const halo = new THREE.Mesh(new THREE.TubeGeometry(courbe, 30, 0.055, 6), lum(coul, 0.45));
        coeur.add(halo);
        ajouter(coeur, 0.14, () => {});
      },
      // onde au sol : la carte attire les zombies
      onde(p, coul = 0xd8662c, rayon = 1.6) {
        const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), lum(coul, 0.6));
        m.rotation.x = -Math.PI / 2;
        m.position.copy(p).setY(0.02);
        ajouter(m, 1.2, e => {
          const k = e.age / e.vie;
          m.scale.setScalar(0.2 + rayon * k);
          m.material.opacity = 0.6 * (1 - k);
        });
      },
      // obus en cloche du mortier, puis explosion
      obus(a, b, duree = 1.1) {
        const m = new THREE.Mesh(SPH, lum(0x3a3632));
        m.scale.set(0.05, 0.05, 0.09);
        const haut = 2.2;
        ajouter(m, duree, e => {
          const k = e.age / e.vie;
          m.position.lerpVectors(a, b, k);
          m.position.y += Math.sin(k * Math.PI) * haut;
          if (e.age + 0.02 >= e.vie) fx.boum(b, 1.1);
        });
      },
      maj(dt) {
        for (let i = liste.length - 1; i >= 0; i--) {
          const e = liste[i];
          e.age += dt;
          if (e.age >= e.vie) {
            scene.remove(e.mesh);
            liste.splice(i, 1);
          } else e.maj(e, dt);
        }
      },
      vider() {
        liste.forEach(e => scene.remove(e.mesh));
        liste.length = 0;
      },
    };
    return fx;
  }

  // ---------- Réactions communes des machines : touchée (secousse, étincelles), détruite (penche, fumée noire) ----------
  function reagir(m, ctx, act, k, dt) {
    const c = m.corps;
    c.rotation.set(0, 0, 0);
    c.position.x = 0;
    if (act === 'toucher') {
      c.position.x = Math.sin(k * 70) * 0.03 * Math.max(0, 1 - k * 2);
      if (k < dt * 1.5) ctx.fx.etincelles(monde(c, 0, m.haut || 0.6, 0), 10);
    }
    if (act === 'mourir') {
      c.rotation.z = Math.min(1, k * 3) * 0.22;
      c.rotation.x = Math.min(1, k * 3) * -0.08;
      m.fumeeT = (m.fumeeT || 0) - dt;
      if (m.fumeeT <= 0) {
        m.fumeeT = 0.12;
        ctx.fx.fumee(monde(c, (Math.random() - 0.5) * 0.3, m.haut || 0.6, 0), 0x2e2a28, 0.35, 0.9);
      }
      if (k < dt * 1.5) ctx.fx.boum(monde(c, 0, (m.haut || 0.6) * 0.7, 0), 0.8);
    }
  }
  // tir à cadence : renvoie vrai quand un coup part
  function cadence(m, dt, periode) {
    m.cd = (m.cd || 0) - dt;
    if (m.cd > 0) return false;
    m.cd = periode;
    return true;
  }
  function tirer(ctx, flash, bout, m) {
    m.flashT = 0.06;
    ctx.fx.balle(monde(bout), avantDe(bout));
  }
  function majFlash(flash, m, dt) {
    m.flashT = (m.flashT || 0) - dt;
    flash.visible = m.flashT > 0;
    if (flash.visible) flash.rotation.z = Math.random() * 6;
  }

  // ---------- Humains : tenues (format de src/survivants-3d.js) et gestes propres à la maquette ----------
  const assis = {
    attendre: ['assis2', 1],
    viser: ['assis2', 1],
    agir: ['assis2', 1],
    toucher: ['assis2', 1],
    mourir: ['assis2', 1],
    victoire: ['assis2', 1],
  };
  const SOLDAT = {
    peau: 'mate',
    h: C.kaki,
    b: C.kaki,
    ab: C.kaki,
    c: C.kakiF,
    j: C.kakiF,
    p: C.encre,
    chap: ['casque', C.kakiF],
    corps: [
      ['gilet', C.kakiF],
      ['gants', C.encre],
      ['ceinture', C.encre],
    ],
    arme: 'aucune',
  };
  const roster = id => MS.ROSTER.find(z => z.id === id);

  // ---------- Tête de chien-cowboy (posée sur l'os de la tête, réduit dans le crâne) ----------
  const TETE_CHIEN = 0.4; // l'os de la tête humaine est réduit à 40 % et caché dans le crâne du chien
  function teteChien(obj, o) {
    const t = O.accroche(obj, 'Head', [0, 0, 0]);
    t.scale.setScalar(100 / TETE_CHIEN);
    T(SPH, o.poil, t, [0, 0.11, 0.0], [0.13, 0.12, 0.14]);
    [-1, 1].forEach(s => T(SPH, o.poil2, t, [s * 0.065, 0.075, 0.07], [0.065, 0.06, 0.07]));
    T(SPH, o.poil2, t, [0, 0.085, 0.16], [0.068, 0.055, 0.13]);
    P(SPH, C.encre, t, [0, 0.105, 0.285], [0.036, 0.028, 0.024]);
    [-1, 1].forEach(s => P(CONE, C.blanc, t, [s * 0.04, 0.04, 0.2], [0.012, 0.035, 0.012], [Math.PI, 0, 0]));
    // mâchoire mobile : la gueule s'ouvre pour mordre ou rire
    const m = G();
    m.name = 'machoire';
    m.userData.ancre = true; // garde son propre repère quand les accessoires sont fusionnés par os
    m.position.set(0, 0.05, 0.06);
    t.add(m);
    P(SPH, '#a83a3a', m, [0, 0.008, 0.075], [0.05, 0.022, 0.09]);
    T(SPH, o.poil2, m, [0, -0.012, 0.08], [0.058, 0.026, 0.1]);
    [-1, 1].forEach(s => P(CONE, C.blanc, m, [s * 0.035, 0.022, 0.14], [0.012, 0.035, 0.012]));
    P(SPH, '#d86a7a', m, [0, 0.016, 0.1], [0.03, 0.01, 0.05]);
    // yeux et sourcils
    [-1, 1].forEach(s => {
      P(SPH, C.blanc, t, [s * 0.055, 0.15, 0.105], [0.032, 0.034, 0.025]);
      P(SPH, C.encre, t, [s * 0.052, 0.15, 0.125], [0.015, 0.018, 0.01]);
      P(BOITE, C.encre, t, [s * 0.055, 0.19, 0.11], [0.06, 0.014, 0.02], [0, 0, s * (o.rire ? -0.35 : 0.3)]);
    });
    // oreilles pointues qui sortent du chapeau
    [-1, 1].forEach(s => {
      T(CONE, o.poil, t, [s * 0.075, 0.31, 0.0], [0.045, 0.13, 0.03], [0, 0, -s * 0.25]);
      P(CONE, '#d88a8a', t, [s * 0.075, 0.305, 0.014], [0.025, 0.09, 0.01], [0, 0, -s * 0.25]);
    });
    // chapeau de cowboy
    const c = G();
    c.position.set(0, 0.225, -0.01);
    c.rotation.x = -0.18;
    t.add(c);
    P(CYL, o.chapeau, c, [0, 0, 0], [0.18, 0.014, 0.16]);
    [-1, 1].forEach(s => P(CYL, o.chapeau, c, [s * 0.155, 0.022, 0], [0.04, 0.012, 0.12], [0, 0, s * 0.5]));
    P(CYL, o.chapeau, c, [0, 0.06, 0], [0.1, 0.11, 0.09]);
    P(CYL, C.encre, c, [0, 0.02, 0], [0.103, 0.026, 0.093]);
    // queue sur le bassin
    const q = O.accroche(obj, 'Hips', [0, 4, -11]);
    q.name = 'queue';
    q.userData.ancre = true;
    T(CONE, o.poil, q, [0, 0.1, -0.04], [0.04, 0.22, 0.04], [-0.6, 0, 0]);
    T(SPH, o.poil2, q, [0, 0.2, -0.1], [0.035, 0.05, 0.035]);
  }
  function chienCowboy(id, nom, o) {
    return {
      id,
      nom,
      cat: 'Mêlée',
      peau: 'mate',
      tete: TETE_CHIEN,
      gabarit: o.gabarit || 'athletique',
      h: o.chemise,
      b: o.chemise,
      ab: o.chemise,
      motifs: [['carreaux', o.carreaux || C.encre, ['haut', 'bras', 'avantBras']]],
      c: o.pantalon || C.encre,
      j: o.pantalon || C.encre,
      p: C.brun,
      corps: [
        ['foulard', o.foulard || C.orange],
        ['gants', C.encre],
        ['ceinture', C.brun],
      ],
      arme: 'poings',
      gestes: o.gestes,
      apres: obj => teteChien(obj, o),
    };
  }
  // la gueule et la queue suivent le geste
  function animerChien(p, t, act, rire) {
    if (!p.mach) p.mach = p.obj.getObjectByName('machoire');
    if (!p.queue) p.queue = p.obj.getObjectByName('queue');
    let ouvert = 0.12;
    if (act === 'agir' || act === 'agir2') ouvert = 0.25 + Math.abs(Math.sin(t * 9)) * 0.45;
    if (rire) ouvert = 0.45 + Math.abs(Math.sin(t * 14)) * 0.3;
    if (act === 'mourir') ouvert = 0.5;
    if (p.mach) p.mach.rotation.x = -ouvert;
    if (p.queue) p.queue.rotation.y = Math.sin(t * (act === 'attendre' ? 9 : 14)) * 0.6;
  }

  // ---------- Chien à quatre pattes (caniche, Chien zombie) ----------
  function quadru(o) {
    const r = G(),
      corps = G(),
      s = o.taille;
    r.add(corps);
    const H = (o.caniche ? 0.42 : 0.34) * s; // hauteur du dos
    const pattes = [];
    [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].forEach(([x, z]) => {
      const g = G();
      g.position.set(x * 0.11 * s, H, z * 0.25 * s);
      corps.add(g);
      T(CYL, o.patte || o.poil, g, [0, -H / 2, 0], [(o.caniche ? 0.03 : 0.045) * s, H, (o.caniche ? 0.03 : 0.045) * s]);
      if (o.caniche) T(SPH, o.poil, g, [0, -H + 0.04 * s, 0], [0.07 * s, 0.07 * s, 0.07 * s]);
      else P(SPH, o.poil, g, [0, -H + 0.02 * s, 0.02 * s], [0.045 * s, 0.03 * s, 0.06 * s]);
      pattes.push(g);
    });
    if (o.caniche) {
      // tonte du caniche : poitrine et hanches en pompons, taille fine
      T(SPH, o.poil, corps, [0, H + 0.04 * s, 0.17 * s], [0.17 * s, 0.17 * s, 0.17 * s]);
      T(SPH, o.poil, corps, [0, H + 0.02 * s, -0.2 * s], [0.12 * s, 0.11 * s, 0.11 * s]);
      T(CYL, o.poil2, corps, [0, H + 0.02 * s, 0], [0.07 * s, 0.3 * s, 0.07 * s], [Math.PI / 2, 0, 0]);
    } else {
      T(SPH, o.poil, corps, [0, H + 0.03 * s, 0], [0.18 * s, 0.16 * s, 0.38 * s]);
      T(SPH, o.poil, corps, [0, H + 0.07 * s, 0.17 * s], [0.16 * s, 0.15 * s, 0.17 * s]);
      // côtes visibles et plaies
      [-1, 1].forEach(x =>
        [0, 1, 2].forEach(i =>
          P(
            BOITE,
            '#d8d0b8',
            corps,
            [x * 0.175 * s, H + 0.02 * s, (0.04 - i * 0.07) * s],
            [0.01, 0.12 * s, 0.025 * s],
            [0, 0, x * 0.25],
          ),
        ),
      );
      T(SPH, '#7a8a5a', corps, [0.08 * s, H + 0.1 * s, -0.12 * s], [0.07 * s, 0.04 * s, 0.08 * s]);
      T(SPH, '#6a2a24', corps, [-0.1 * s, H + 0.08 * s, 0.12 * s], [0.05 * s, 0.03 * s, 0.06 * s]);
    }
    // tête et gueule
    const tete = G();
    tete.position.set(0, H + 0.14 * s, 0.32 * s);
    corps.add(tete);
    T(SPH, o.poil, tete, [0, 0.03 * s, 0], [0.1 * s, 0.1 * s, 0.1 * s]);
    T(SPH, o.poil2 || o.poil, tete, [0, 0, 0.11 * s], [0.05 * s, 0.045 * s, 0.08 * s]);
    P(SPH, C.encre, tete, [0, 0.01 * s, 0.19 * s], [0.025 * s, 0.02 * s, 0.018 * s]);
    const mach = G();
    mach.position.set(0, -0.025 * s, 0.05 * s);
    tete.add(mach);
    P(SPH, '#8a2a2a', mach, [0, 0.004 * s, 0.07 * s], [0.035 * s, 0.012 * s, 0.07 * s]);
    T(SPH, o.poil2 || o.poil, mach, [0, -0.01 * s, 0.07 * s], [0.04 * s, 0.018 * s, 0.07 * s]);
    if (o.zombie) {
      [-1, 1].forEach(x =>
        P(CONE, '#e8dcc0', mach, [x * 0.025 * s, 0.02 * s, 0.12 * s], [0.008 * s, 0.03 * s, 0.008 * s]),
      );
      // yeux qui luisent, oreilles déchirées, collier à pointes
      [-1, 1].forEach(x => {
        const oeil = new THREE.Mesh(SPH, lum(0xff7a2a));
        oeil.position.set(x * 0.045 * s, 0.06 * s, 0.08 * s);
        oeil.scale.setScalar(0.018 * s);
        tete.add(oeil);
      });
      T(CONE, o.poil, tete, [-0.06 * s, 0.13 * s, -0.02 * s], [0.03 * s, 0.09 * s, 0.02 * s], [0, 0, 0.4]);
      T(CONE, o.poil, tete, [0.06 * s, 0.1 * s, -0.02 * s], [0.03 * s, 0.05 * s, 0.02 * s], [0, 0, -0.9]);
      const col = G();
      col.position.set(0, H + 0.1 * s, 0.24 * s);
      col.rotation.x = 1.1;
      corps.add(col);
      P(CYL, C.rouge, col, [0, 0, 0], [0.09 * s, 0.03 * s, 0.09 * s]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        P(
          CONE,
          C.acierC,
          col,
          [Math.cos(a) * 0.095 * s, 0, Math.sin(a) * 0.095 * s],
          [0.012 * s, 0.035 * s, 0.012 * s],
          [Math.sin(a) * 1.57, 0, -Math.cos(a) * 1.57],
        );
      }
    } else {
      [-1, 1].forEach(x => {
        P(SPH, C.encre, tete, [x * 0.04 * s, 0.06 * s, 0.085 * s], [0.016 * s, 0.018 * s, 0.01 * s]);
        T(SPH, o.poil, tete, [x * 0.1 * s, -0.01 * s, -0.01 * s], [0.045 * s, 0.08 * s, 0.045 * s]);
      });
      T(SPH, o.poil, tete, [0, 0.13 * s, -0.01 * s], [0.07 * s, 0.06 * s, 0.07 * s]);
      // nœud rouge sur le pompon
      [-1, 1].forEach(x =>
        P(CONE, C.rouge, tete, [x * 0.03 * s, 0.17 * s, -0.04 * s], [0.025 * s, 0.04 * s, 0.015 * s], [0, 0, x * 1.57]),
      );
    }
    // queue
    const queue = G();
    queue.position.set(0, H + 0.06 * s, -0.3 * s);
    corps.add(queue);
    T(CYL, o.poil2 || o.poil, queue, [0, 0.07 * s, -0.03 * s], [0.015 * s, 0.15 * s, 0.015 * s], [-0.5, 0, 0]);
    if (o.caniche) T(SPH, o.poil, queue, [0, 0.15 * s, -0.07 * s], [0.06 * s, 0.06 * s, 0.06 * s]);
    return { r, corps, pattes, tete, mach, queue, H };
  }
  // pas de trot : pattes en diagonale
  function trotter(q, phase, ampl) {
    q.pattes.forEach((p, i) => (p.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * ampl));
  }
  // caniche savant : trotte en rond au repos, bondit mordre devant pour agir
  // caniche savant : sautille sur sa place au repos, bondit mordre juste devant pour agir (sans quitter la case)
  function animerCaniche(q, t, act, k, place) {
    q.r.rotation.set(0, 0, 0);
    q.corps.rotation.x = 0;
    q.mach.rotation.x = 0;
    if (act === 'agir' || act === 'agir2') {
      const c = (k % 1.0) / 1.0,
        avance = Math.sin(c * Math.PI);
      q.r.position.set(place[0], avance * 0.22, place[2] + avance * 0.06);
      q.corps.rotation.x = c < 0.5 ? -0.35 : 0.2;
      q.mach.rotation.x = 0.6 * Math.abs(Math.sin(t * 12));
      trotter(q, t * 18, 0.9);
    } else if (act === 'mourir') {
      q.r.rotation.z = Math.min(1, k * 3) * 1.5;
      q.r.position.set(place[0], 0.1, place[2]);
      trotter(q, 0, 0);
    } else {
      // petits bonds sur place, tête tournée vers la dompteuse de temps en temps
      q.r.position.set(place[0], Math.abs(Math.sin(t * 6)) * 0.08, place[2]);
      q.r.rotation.y = Math.sin(t * 0.8) * 0.3;
      trotter(q, t * 6, 0.35);
    }
    q.queue.rotation.z = Math.sin(t * 16) * 0.5;
  }

  // ======================================================================
  // Les entrées du pack, dans l'ordre des lots
  // ======================================================================
  const LISTE = [];
  const ajouter = (lot, id, nom, texte, faire) => LISTE.push({ lot, id, nom, texte, faire });

  // ---------------- Lot 1 : tourelles ----------------
  // Règle (Amine) : chaque carte tient dans sa case de 1,2 m × 1,2 m (de -0,6 à +0,6 sur X et Z), personnages compris.
  ajouter(
    'Tourelles',
    'mg',
    'Tondeuse de guerre',
    'Tondeuse autoportée orange, canons à trois tubes qui tournent ; son pilote reste assis. 3 tirs par tour.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.6 };
      r.add(corps);
      P(BOITE, C.encre, corps, [0, 0.28, 0], [0.62, 0.08, 0.9]);
      P(BOITE, C.orange, corps, [0, 0.4, -0.06], [0.54, 0.18, 0.66]);
      P(BOITE, C.orange, corps, [0, 0.48, 0.28], [0.44, 0.14, 0.3]);
      P(BOITE, C.encre, corps, [0, 0.48, 0.435], [0.36, 0.08, 0.02]);
      P(BOITE, C.encre, corps, [0, 0.55, -0.2], [0.36, 0.06, 0.28]);
      P(BOITE, C.encre, corps, [0, 0.72, -0.35], [0.36, 0.3, 0.06], [-0.15, 0, 0]);
      P(CYL, C.encre, corps, [0, 0.68, 0.1], [0.014, 0.26, 0.014], [-0.5, 0, 0]);
      P(new THREE.TorusGeometry(0.09, 0.014, 8, 20), C.encre, corps, [0, 0.8, 0.05], [1, 1, 1], [-1.0, 0, 0]);
      [-1, 1].forEach(s => {
        roue(corps, [s * 0.32, 0.18, -0.26], 0.18, 0.12, C.orangeF);
        roue(corps, [s * 0.27, 0.12, 0.3], 0.12, 0.09, C.orangeF);
      });
      // canon à trois tubes sur le capot, court pour rester dans la case
      const canon = G();
      canon.position.set(0, 0.62, 0.26);
      corps.add(canon);
      P(BOITE, C.acier, canon, [0, 0, -0.04], [0.16, 0.12, 0.18]);
      const tubes = G();
      canon.add(tubes);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        P(
          CYL,
          C.encre2,
          tubes,
          [Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0.17],
          [0.02, 0.28, 0.02],
          [Math.PI / 2, 0, 0],
        );
      }
      P(CYL, C.acierC, tubes, [0, 0, 0.29], [0.06, 0.025, 0.06], [Math.PI / 2, 0, 0]);
      const bout = G();
      bout.position.set(0, 0, 0.32);
      canon.add(bout);
      const flash = eclairBouche(canon, [0, 0, 0.4], 0.07);
      // détails : coussin du siège, phares, pot d'échappement, filets crème, tambour de munitions
      P(BOITE, C.orangeF, corps, [0, 0.595, -0.2], [0.32, 0.03, 0.24]);
      [-1, 1].forEach(s => {
        const phare = new THREE.Mesh(SPH, lum(0xfff0b0));
        phare.position.set(s * 0.14, 0.5, 0.447);
        phare.scale.set(0.035, 0.03, 0.01);
        corps.add(phare);
        P(BOITE, C.creme, corps, [s * 0.272, 0.44, -0.06], [0.005, 0.035, 0.5]);
        P(BOITE, C.encre2, corps, [s * 0.312, 0.29, 0.1], [0.01, 0.03, 0.2]);
      });
      P(CYL, C.encre2, corps, [0.2, 0.62, -0.4], [0.02, 0.24, 0.02]);
      P(CYL, C.acier, corps, [0.2, 0.75, -0.4], [0.03, 0.03, 0.03]);
      P(CYL, C.kaki, canon, [0.12, 0, -0.06], [0.065, 0.05, 0.065], [0, 0, Math.PI / 2]);
      const pilote = ctx.humain({
        ...SOLDAT,
        id: 'mg_pilote',
        cat: 'Tireur',
        peau: 'claire',
        chap: ['casquette', C.orange],
        vis: [['lunettesFront']],
        gestes: assis,
      });
      pilote.position.set(0, 0.1, -0.24);
      corps.add(pilote);
      return {
        racine: r,
        maj(dt, t, act, k) {
          const tir = act === 'agir';
          tubes.rotation.z += dt * (tir ? 28 : 0);
          corps.position.y = tir ? Math.sin(t * 70) * 0.006 : Math.sin(t * 24) * 0.003;
          if (tir && cadence(m, dt, 0.3)) tirer(ctx, flash, bout, m);
          majFlash(flash, m, dt);
          reagir(m, ctx, act, k, dt);
          if (tir && Math.random() < dt * 6) ctx.fx.fumee(monde(corps, 0.25, 0.3, -0.45), 0x8a8a80, 0.12, 0.4);
        },
      };
    },
  );

  ajouter(
    'Tourelles',
    'mortar',
    'Mortier potager',
    'Tube de mortier planté dans un bac à légumes ; le soldat, derrière, glisse l’obus, qui part en cloche et éclate sur le groupe le plus dense.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.5 };
      r.add(corps);
      // bac à l'avant de la case, soldat à l'arrière
      const bac = G();
      bac.position.set(0.08, 0, 0.28);
      corps.add(bac);
      T(BOITE, C.bois, bac, [0, 0.14, 0], [0.66, 0.28, 0.5]);
      [-1, 1].forEach(s => P(BOITE, '#6a4426', bac, [0, 0.14, s * 0.255], [0.68, 0.05, 0.02]));
      T(BOITE, '#3a2a1e', bac, [0, 0.285, 0], [0.6, 0.02, 0.44]);
      [
        [-0.22, -0.14],
        [0.22, -0.14],
        [-0.22, 0.15],
        [0.22, 0.15],
      ].forEach(([x, z]) => {
        T(SPH, C.chou, bac, [x, 0.33, z], [0.075, 0.055, 0.075]);
        T(SPH, '#9ac06a', bac, [x, 0.37, z], [0.045, 0.03, 0.045]);
      });
      const tube = G();
      tube.position.set(0, 0.29, -0.04);
      tube.rotation.x = 0.4;
      bac.add(tube);
      P(CYL, C.acier, tube, [0, 0, 0], [0.13, 0.04, 0.13]);
      P(CYL, C.encre2, tube, [0, 0.3, 0], [0.075, 0.6, 0.075]);
      P(new THREE.TorusGeometry(0.08, 0.018, 8, 20), C.acierC, tube, [0, 0.6, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      P(CYL, '#151210', tube, [0, 0.605, 0], [0.062, 0.01, 0.062]);
      [-1, 1].forEach(s => P(CYL, C.acier, bac, [s * 0.11, 0.42, 0.14], [0.014, 0.32, 0.014], [-0.25, 0, s * 0.3]));
      const bouche = G();
      // sacs de sable à gauche, caisse d'obus à droite du soldat
      [0, 1].forEach(i => T(SPH, '#8a7a58', corps, [-0.42, 0.06 + i * 0.1, 0.18 - i * 0.02], [0.13, 0.06, 0.08]));
      T(SPH, '#8a7a58', corps, [-0.42, 0.06, 0.0], [0.13, 0.06, 0.08]);
      const caisse = G();
      caisse.position.set(0.34, 0, -0.32);
      corps.add(caisse);
      T(BOITE, C.bois, caisse, [0, 0.06, 0], [0.24, 0.12, 0.17]);
      P(BOITE, C.encre, caisse, [0, 0.075, 0.087], [0.12, 0.03, 0.005]);
      [-0.07, 0, 0.07].forEach(x => {
        P(CYL, '#5e6040', caisse, [x, 0.17, 0], [0.025, 0.1, 0.025]);
        P(CONE, '#c8a040', caisse, [x, 0.245, 0], [0.025, 0.05, 0.025]);
      });
      bouche.position.set(0, 0.62, 0);
      tube.add(bouche);
      const soldat = ctx.humain({
        ...SOLDAT,
        id: 'mortar_soldat',
        cat: 'Tireur',
        gestes: {
          attendre: ['repos', 1],
          viser: ['repos', 1],
          agir: ['lancer', 1],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
      });
      soldat.position.set(-0.1, 0, -0.22);
      r.add(soldat);
      return {
        racine: r,
        maj(dt, t, act, k) {
          // le coup part quand le soldat lâche l'obus (au milieu de « lancer »)
          const cycle = 2.2,
            avant = ((k - dt) % cycle) / cycle,
            apres = (k % cycle) / cycle;
          if (act === 'agir' && avant < 0.5 && apres >= 0.5) {
            const a = monde(bouche);
            for (let i = 0; i < 4; i++) ctx.fx.fumee(a, 0xc8c2b4, 0.22, 0.8);
            ctx.fx.obus(a, monde(r, (Math.random() - 0.5) * 0.8, 0.1, 2.6));
            m.recul = 0.15;
          }
          m.recul = Math.max(0, (m.recul || 0) - dt);
          tube.scale.y = 1 - m.recul * 0.8;
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );

  ajouter(
    'Tourelles',
    'sentry',
    'Tourelle-caméra',
    'Caméra de surveillance armée sur trépied : elle balaie le terrain, se fige sur sa cible et tire deux coups ; diode rouge. Le soldat attend à genou derrière, fusil prêt.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 1.0 };
      r.add(corps);
      const pied = G();
      pied.position.set(0.2, 0, 0.18);
      corps.add(pied);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        P(
          CYL,
          C.encre2,
          pied,
          [Math.cos(a) * 0.13, 0.42, Math.sin(a) * 0.13],
          [0.018, 0.88, 0.018],
          [-Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3],
        );
      }
      P(CYL, C.acier, pied, [0, 0.86, 0], [0.05, 0.08, 0.05]);
      const tete = G();
      tete.position.set(0, 0.98, 0);
      tete.scale.setScalar(1.3);
      pied.add(tete);
      P(BOITE, C.acierC, tete, [0, 0, -0.04], [0.22, 0.2, 0.36]);
      P(BOITE, C.acier, tete, [0, 0.12, -0.02], [0.26, 0.03, 0.42]);
      P(CYL, C.acier, tete, [0, 0, 0.17], [0.1, 0.06, 0.1], [Math.PI / 2, 0, 0]);
      P(new THREE.TorusGeometry(0.09, 0.02, 8, 24), C.orange, tete, [0, 0, 0.205], [1, 1, 1]);
      P(CYL, '#1a2430', tete, [0, 0, 0.21], [0.072, 0.01, 0.072], [Math.PI / 2, 0, 0]);
      const reflet = new THREE.Mesh(SPH, lum(0x9ad0ff, 0.8));
      reflet.position.set(0.03, 0.03, 0.218);
      reflet.scale.set(0.018, 0.018, 0.005);
      tete.add(reflet);
      P(CYL, C.encre2, tete, [0, -0.14, 0.1], [0.022, 0.26, 0.022], [Math.PI / 2, 0, 0]);
      P(BOITE, C.acier, tete, [0, -0.12, -0.03], [0.07, 0.05, 0.14]);
      const diode = new THREE.Mesh(SPH, lum(0xff2a1a));
      diode.position.set(0.08, 0.07, 0.16);
      diode.scale.setScalar(0.02);
      tete.add(diode);
      const bout = G();
      bout.position.set(0, -0.14, 0.24);
      tete.add(bout);
      const flash = eclairBouche(tete, [0, -0.14, 0.3], 0.05);
      // dessus de la caméra (c'est ce qu'on voit en jeu) : fentes d'aération, voyant d'enregistrement, bande orange
      [-0.12, -0.06, 0].forEach(z => P(BOITE, C.encre, tete, [0, 0.137, z - 0.06], [0.17, 0.006, 0.022]));
      P(BOITE, C.orange, tete, [0, 0.137, 0.1], [0.26, 0.006, 0.04]);
      const voyant = new THREE.Mesh(SPH, lum(0xff2a1a));
      voyant.position.set(0.08, 0.145, 0.0);
      voyant.scale.set(0.02, 0.008, 0.02);
      tete.add(voyant);
      // visière, antenne, patins du trépied, batterie au sol reliée par un câble
      P(BOITE, C.acier, tete, [0, 0.105, 0.2], [0.22, 0.015, 0.09]);
      P(CYL, C.encre, tete, [-0.09, 0.22, -0.16], [0.006, 0.2, 0.006]);
      const pointe = new THREE.Mesh(SPH, lum(0xff4a2a));
      pointe.position.set(-0.09, 0.32, -0.16);
      pointe.scale.setScalar(0.012);
      tete.add(pointe);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        P(SPH, C.encre, pied, [Math.cos(a) * 0.26, 0.01, Math.sin(a) * 0.26], [0.03, 0.015, 0.03]);
      }
      P(BOITE, '#3a3a2a', pied, [0.14, 0.07, -0.26], [0.16, 0.14, 0.1]);
      P(BOITE, '#e8c040', pied, [0.14, 0.1, -0.209], [0.12, 0.03, 0.004]);
      P(CYL, C.encre, pied, [0.07, 0.44, -0.12], [0.008, 0.84, 0.008], [-0.28, 0, 0.15]);
      const soldat = ctx.humain({
        ...SOLDAT,
        id: 'sentry_soldat',
        cat: 'Tireur',
        arme: 'fusil',
        gestes: {
          attendre: ['repos', 1],
          viser: ['repos', 1],
          agir: ['repos', 1], // c'est la caméra qui tire
          toucher: ['bouclierParade', 1],
          mourir: ['fusilMort', 1],
        },
      });
      soldat.position.set(-0.1, 0, -0.14);
      r.add(soldat);
      return {
        racine: r,
        maj(dt, t, act, k) {
          const tir = act === 'agir';
          const cible = tir ? Math.sin(k * 0.8) * 0.15 : Math.sin(t * 0.7) * 0.8;
          tete.rotation.y += (cible - tete.rotation.y) * Math.min(1, dt * 6);
          diode.visible = tir ? Math.sin(t * 30) > 0 : Math.sin(t * 4) > 0.3;
          if (tir && cadence(m, dt, 0.25)) tirer(ctx, flash, bout, m);
          majFlash(flash, m, dt);
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );

  ajouter(
    'Tourelles',
    'turret',
    'Tourelle à jante',
    'Tourelle rivetée posée sur une jante de voiture, canon à manchon percé qui pivote et recule à chaque tir ; le mécano reste accroupi dessus.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.7 };
      r.add(corps);
      P(new THREE.TorusGeometry(0.4, 0.06, 10, 32), C.acierC, corps, [0, 0.06, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      P(CYL, C.acier, corps, [0, 0.05, 0], [0.36, 0.04, 0.36]);
      for (let i = 0; i < 5; i++) P(BOITE, C.acierC, corps, [0, 0.08, 0], [0.06, 0.03, 0.7], [0, (i / 5) * Math.PI, 0]);
      P(CYL, C.rouille, corps, [0, 0.36, 0], [0.32, 0.52, 0.32]);
      P(CYL, C.orangeF, corps, [0, 0.63, 0], [0.34, 0.04, 0.34]);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        P(SPH, C.acierC, corps, [Math.cos(a) * 0.32, 0.55, Math.sin(a) * 0.32], [0.02, 0.02, 0.02]);
      }
      const tete = G();
      tete.position.set(0, 0.66, 0);
      corps.add(tete);
      P(BOITE, '#8a6a4a', tete, [0, 0.16, -0.04], [0.5, 0.3, 0.5]);
      P(BOITE, C.rouille, tete, [0, 0.32, -0.04], [0.44, 0.04, 0.46]);
      const canon = G();
      canon.position.set(0, 0.15, 0.2);
      tete.add(canon);
      // manchon percé, court : le bout du canon reste dans la case même quand la tête pivote
      P(CYL, C.acier, canon, [0, 0, 0.17], [0.075, 0.34, 0.075], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++) {
          const a = (j / 4) * Math.PI * 2 + 0.4;
          P(SPH, '#151210', canon, [Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0.07 + i * 0.1], [0.018, 0.018, 0.018]);
        }
      P(CYL, C.encre2, canon, [0, 0, 0.36], [0.035, 0.06, 0.035], [Math.PI / 2, 0, 0]);
      const bout = G();
      bout.position.set(0, 0, 0.39);
      canon.add(bout);
      const flash = eclairBouche(canon, [0, 0, 0.46], 0.07);
      // bouclier avant, trappe, rivets du toit, bande de cartouches qui pend
      P(BOITE, C.rouille, tete, [0, 0.2, 0.21], [0.44, 0.2, 0.03]);
      P(CYL, C.acier, tete, [0.12, 0.35, -0.14], [0.08, 0.03, 0.08]);
      P(new THREE.TorusGeometry(0.04, 0.008, 6, 12), C.acierC, tete, [0.12, 0.37, -0.14], [1, 1, 1]);
      for (let i = 0; i < 6; i++) {
        P(SPH, C.acierC, tete, [-0.2 + i * 0.08, 0.34, 0.17], [0.014, 0.014, 0.014]);
        P(SPH, C.acierC, tete, [-0.2 + i * 0.08, 0.34, -0.27], [0.014, 0.014, 0.014]);
      }
      for (let i = 0; i < 5; i++)
        P(BOITE, '#c8a040', tete, [0.26, 0.24 - i * 0.045, 0.02 - i * 0.012], [0.02, 0.03, 0.05]);
      const meca = ctx.humain({
        id: 'turret_meca',
        nom: 'Mécano',
        cat: 'Tireur',
        peau: 'claire',
        h: C.creme,
        b: C.creme,
        ab: 'peau',
        c: C.creme2,
        j: C.creme2,
        p: C.encre,
        coif: ['herisse', C.encre],
        corps: [
          ['gants', C.encre],
          ['ceintureOutils', C.brun],
        ],
        arme: 'cle',
        gestes: {
          attendre: ['soin2', 0.8],
          viser: ['soin2', 0.8],
          agir: ['soin', 1],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
      });
      meca.position.set(0, 0.34, -0.12);
      tete.add(meca);
      return {
        racine: r,
        maj(dt, t, act, k) {
          const tir = act === 'agir';
          const cible = tir ? Math.sin(k * 0.6) * 0.25 : Math.sin(t * 0.4) * 0.6;
          tete.rotation.y += (cible - tete.rotation.y) * Math.min(1, dt * 3);
          if (tir && cadence(m, dt, 0.55)) {
            tirer(ctx, flash, bout, m);
            m.recul = 0.12;
          }
          m.recul = Math.max(0, (m.recul || 0) - dt);
          canon.position.z = 0.2 - m.recul * 0.5;
          majFlash(flash, m, dt);
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );

  ajouter(
    'Tourelles',
    'tesla',
    'Tour à éclairs',
    'Bobine de cuivre et anneau d’orage, branchée sur un touret de câble ; tous les deux tours, un arc frappe trois zombies différents. L’ingénieur lance l’éclair à bout de bras.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.9 };
      r.add(corps);
      const tour = G();
      tour.position.set(0.2, 0, 0.18);
      corps.add(tour);
      P(BOITE, '#7a7468', tour, [0, 0.08, 0], [0.42, 0.16, 0.42]);
      P(CYL, C.cuivre, tour, [0, 0.52, 0], [0.11, 0.72, 0.11]);
      for (let i = 0; i < 11; i++)
        P(
          new THREE.TorusGeometry(0.115, 0.012, 6, 20),
          '#8a4a20',
          tour,
          [0, 0.2 + i * 0.065, 0],
          [1, 1, 1],
          [Math.PI / 2, 0, 0],
        );
      P(new THREE.TorusGeometry(0.18, 0.055, 10, 28), C.acierC, tour, [0, 0.95, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      P(SPH, C.acierC, tour, [0, 1.04, 0], [0.085, 0.085, 0.085]);
      const halo = new THREE.Mesh(SPH, lum(0x9ad8ff, 0.5));
      halo.position.set(0, 1.0, 0);
      halo.scale.setScalar(0.2);
      tour.add(halo);
      // touret de câble, à l'arrière droit
      const touret = G();
      touret.position.set(0.32, 0.22, -0.3);
      corps.add(touret);
      [-1, 1].forEach(s => T(CYL, C.bois, touret, [s * 0.11, 0, 0], [0.22, 0.03, 0.22], [0, 0, Math.PI / 2]));
      P(CYL, C.encre2, touret, [0, 0, 0], [0.13, 0.2, 0.13], [0, 0, Math.PI / 2]);
      P(CYL, C.encre2, corps, [0.26, 0.05, -0.05], [0.018, 0.42, 0.018], [Math.PI / 2 - 0.2, 0, 0]);
      const sommet = G();
      // isolateurs en céramique aux coins du socle, panneau « danger » jaune
      [-1, 1].forEach(x =>
        [-1, 1].forEach(z => {
          P(CYL, '#d8d0c0', tour, [x * 0.15, 0.22, z * 0.15], [0.025, 0.1, 0.025]);
          [0, 1, 2].forEach(i => P(CYL, '#e8e2d6', tour, [x * 0.15, 0.19 + i * 0.03, z * 0.15], [0.04, 0.008, 0.04]));
        }),
      );
      P(BOITE, '#e8c040', tour, [0, 0.09, 0.212], [0.16, 0.1, 0.005]);
      P(BOITE, C.encre, tour, [0, 0.09, 0.216], [0.02, 0.08, 0.004], [0, 0, 0.5]);
      sommet.position.set(0, 1.04, 0);
      tour.add(sommet);
      const inge = ctx.humain({
        id: 'tesla_inge',
        nom: 'Ingénieur',
        cat: 'Tireur',
        peau: 'claire',
        h: '#3a4658',
        b: '#3a4658',
        ab: '#3a4658',
        c: '#3a4658',
        j: '#3a4658',
        p: C.brun,
        coif: ['herisse', C.encre],
        vis: [['lunettesFront']],
        corps: [
          ['gants', C.encre],
          ['ceinture', C.encre],
        ],
        arme: 'aucune',
        gestes: {
          attendre: ['repos', 1],
          viser: ['repos', 1],
          agir: ['soinMagique', 1],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
      });
      inge.position.set(-0.2, 0, -0.16);
      r.add(inge);
      return {
        racine: r,
        maj(dt, t, act, k) {
          const tir = act === 'agir';
          halo.visible = act !== 'mourir' && (tir ? Math.sin(t * 25) > -0.3 : Math.sin(t * 3) > 0.6);
          halo.scale.setScalar(0.16 + Math.random() * 0.06);
          // petites décharges au repos, trois arcs vers trois cibles pour agir
          if (act === 'attendre' && Math.random() < dt * 1.5)
            ctx.fx.eclair(monde(sommet), monde(tour, (Math.random() - 0.5) * 0.36, 0.95, (Math.random() - 0.5) * 0.36));
          if (tir && cadence(m, dt, 1.0))
            [-1.3, 0, 1.3].forEach(x => {
              const b = monde(r, x + (Math.random() - 0.5) * 0.4, 0.3, 2.3 + Math.random() * 0.5);
              ctx.fx.eclair(monde(sommet), b);
              ctx.fx.etincelles(b, 6, 0x9ad8ff);
            });
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );

  ajouter(
    'Tourelles',
    'autogun',
    'Manège à balles',
    'Le Mécano stock-car debout au centre d’un manège de fête foraine : la plateforme tourne et il arrose tout autour, 3 tirs par tour. Carte d’évolution (Mécano + Miss One-Colt).',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.6 };
      r.add(corps);
      P(CYL, C.orange, corps, [0, 0.12, 0], [0.42, 0.24, 0.42]);
      P(CYL, C.orangeF, corps, [0, 0.02, 0], [0.5, 0.04, 0.5]);
      const plate = G();
      plate.position.set(0, 0.24, 0);
      corps.add(plate);
      P(CYL, C.creme, plate, [0, 0.03, 0], [0.5, 0.06, 0.5]);
      P(new THREE.TorusGeometry(0.5, 0.03, 8, 40), C.orange, plate, [0, 0.06, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const ampoule = new THREE.Mesh(SPH, lum(i % 2 ? 0xffe08a : 0xff9a4a));
        ampoule.position.set(Math.cos(a) * 0.5, 0.09, Math.sin(a) * 0.5);
        ampoule.scale.setScalar(0.028);
        ampoule.name = 'ampoule';
        plate.add(ampoule);
      }
      // mât rayé à l'arrière de la plateforme (le Mécano est au centre)
      for (let i = 0; i < 8; i++)
        P(CYL, i % 2 ? C.rouge : C.creme, plate, [0, 0.15 + i * 0.18, -0.36], [0.035, 0.18, 0.035]);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        P(CYL, C.acierC, plate, [Math.cos(a) * 0.44, 0.22, Math.sin(a) * 0.44], [0.014, 0.32, 0.014]);
      }
      P(
        new THREE.TorusGeometry(0.44, 0.016, 6, 24, Math.PI),
        C.acierC,
        plate,
        [0, 0.38, 0],
        [1, 1, 1],
        [-Math.PI / 2, 0, 0],
      );
      // boule dorée en haut du mât (un chapiteau, vu du dessus, n'était qu'un rond rouge illisible), fanions
      P(SPH, '#d8a840', plate, [0, 1.58, -0.36], [0.05, 0.05, 0.05]);
      // plancher à rayons rouges et crème : vu du dessus, on reconnaît un manège
      for (let i = 0; i < 12; i++)
        P(
          new THREE.CircleGeometry(0.47, 4, (i / 12) * Math.PI * 2, Math.PI / 6),
          i % 2 ? C.rouge : C.creme,
          plate,
          [0, 0.062, 0],
          [1, 1, 1],
          [-Math.PI / 2, 0, 0],
        );
      [-1, 1].forEach(s => {
        for (let i = 1; i <= 4; i++) {
          const k = i / 5;
          P(
            CONE,
            i % 2 ? C.orange : C.creme,
            plate,
            [s * 0.44 * k, 1.45 - 1.0 * k, -0.36 + 0.36 * k],
            [0.03, 0.06, 0.008],
            [Math.PI, 0, 0],
          );
        }
      });
      const meca = ctx.humain({
        ...roster('mech'),

        id: 'autogun_meca',
        arme: 'pistolet',
        prise: 'pistolet',
        gestes: {
          attendre: ['repos', 1],
          viser: ['repos', 1],
          agir: ['pistoletTir', 1],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
      });
      meca.position.set(0, 0.06, 0.02);
      plate.add(meca);
      let main = null;
      return {
        racine: r,
        maj(dt, t, act, k) {
          const tir = act === 'agir';
          plate.rotation.y += dt * (act === 'mourir' ? 0 : tir ? 2.4 : 0.5);
          plate.children.forEach((o, i) => o.name === 'ampoule' && (o.visible = Math.sin(t * 8 + i) > -0.4));
          if (!main) meca.traverse(o => !main && o.isBone && /RightHand$/.test(o.name) && (main = o));
          if (tir && main && cadence(m, dt, 0.33)) {
            const p = monde(main),
              d = avantDe(meca);
            ctx.fx.balle(p.addScaledVector(d, 0.2), d);
            ctx.fx.etincelles(p, 2, 0xffe080);
          }
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );

  // ---------------- Lot 2 : chiens ----------------
  const CHIENS = {
    dog: {
      poil: '#8a8a90',
      poil2: C.blanc,
      chapeau: C.orange,
      chemise: C.creme,
      carreaux: C.orangeF,
      foulard: C.orange,
    },
    laughdog: {
      poil: '#3a3a40',
      poil2: C.blanc,
      chapeau: C.orange,
      chemise: C.creme,
      carreaux: C.encre,
      foulard: C.orange,
      rire: true,
    },
    bleu: {
      gabarit: 'costaud',
      poil: C.bleuChien,
      poil2: '#c8d4e8',
      chapeau: C.orangeF,
      chemise: C.orange,
      carreaux: C.creme,
      foulard: C.rouge,
      pantalon: C.encre2,
    },
  };
  // cartes à deux personnages : 85 % de la taille normale pour tenir à deux dans la case
  const DUO = 0.85;
  const BAL = 0.8; // Bal des épouvantails : écartés en diagonale, ils doivent être un peu plus petits
  const boxeChien = rare => ({
    attendre: ['boxeGarde', 1],
    viser: ['boxeGarde', 1],
    agir: ['boxeCoup', 1],
    agir2: ['boxeCoup2', 1],
    toucher: ['bouclierParade', 1],
    mourir: ['mort', 1],
    victoire: ['victoire', 1],
    rare,
  });
  const rieur = {
    attendre: ['applaudir', 1],
    viser: ['applaudir', 1],
    agir: ['boxeCoup', 1],
    agir2: ['boxeCoup2', 1],
    toucher: ['bouclierParade', 1],
    mourir: ['mort', 1],
    victoire: ['victoire', 1],
  };
  function bandeChiens(ctx, membres) {
    const r = G(),
      persos = [];
    const taille = membres.length > 1 ? DUO : 1;
    membres.forEach(([cle, x, z, ry, gestes]) => {
      const o = CHIENS[cle];
      const obj = ctx.humain({
        ...chienCowboy('chien_' + cle + '_' + persos.length, 'Chien', { ...o, gestes }),
        taille,
      });
      obj.position.set(x, 0, z);
      obj.rotation.y = ry || 0;
      r.add(obj);
      persos.push({ obj, rire: !!o.rire });
    });
    return {
      racine: r,
      maj(dt, t, act, k) {
        persos.forEach((p, i) => {
          animerChien(p, t + i, act, p.rire && act !== 'mourir' && act !== 'agir');
          if (p.rire && Math.random() < dt * 0.8 && act === 'attendre') ctx.fx.onde(monde(p.obj), 0xd8662c, 1.4);
        });
      },
    };
  }
  ajouter(
    'Chiens',
    'dog',
    'Chien moqueur',
    'Chien-cowboy debout, chapeau, foulard et chemise à carreaux : il cogne des griffes en garde de boxe et mord, la gueule s’ouvre à chaque coup.',
    ctx => bandeChiens(ctx, [['dog', 0, 0, 0, boxeChien(['provoquer', 1.2])]]),
  );
  ajouter(
    'Chiens',
    'laughdog',
    'Chien rieur',
    'Chien-cowboy noir et blanc qui rit à gorge déployée : son rire attire les zombies (onde orange au sol).',
    ctx => bandeChiens(ctx, [['laughdog', 0, 0, 0, rieur]]),
  );
  ajouter(
    'Chiens',
    'farceurs',
    'Les Chiens farceurs',
    'Le Chien moqueur et le Chien rieur ensemble dans la même case. Carte d’évolution.',
    ctx =>
      bandeChiens(ctx, [
        ['dog', -0.17, 0.08, 0, boxeChien(['provoquer', 1.2])],
        ['laughdog', 0.17, -0.08, 0, rieur],
      ]),
  );
  ajouter(
    'Chiens',
    'dogs',
    'La Meute bleue',
    'Deux chiens-cowboys bleus, comme sur la carte : ils frappent en alternance (4 morsures par tour).',
    ctx =>
      bandeChiens(ctx, [
        ['bleu', -0.17, 0.08, 0, boxeChien(['cri', 1])],
        ['bleu', 0.17, -0.08, 0, { ...boxeChien(['cri', 1]), agir2: ['hacheCoupPied', 1] }],
      ]),
  );
  function avecCaniche(ctx, Z, pos) {
    const r = G();
    // dompteur à l'arrière gauche de la case, caniche à l'avant droit
    const humain = ctx.humain(Z);
    humain.position.set(-0.12, 0, -0.14);
    r.add(humain);
    const q = quadru({ taille: 0.75, poil: '#f2e6d0', poil2: '#e6d4b8', caniche: true });
    r.add(q.r);
    return {
      racine: r,
      maj(dt, t, act, k) {
        animerCaniche(q, t, act, k, [0.26, 0, 0.04]);
      },
    };
  }
  ajouter(
    'Chiens',
    'k9',
    'Caniche savant',
    'La dompteuse en tenue rayée fait tourner son caniche autour d’elle ; pour agir, il bondit mordre et étourdir, puis revient.',
    ctx =>
      avecCaniche(
        ctx,
        {
          id: 'k9_dompteuse',
          nom: 'Dompteuse',
          cat: 'Mêlée',
          peau: 'claire',
          gabarit: 'mince',
          h: C.creme,
          b: 'peau',
          ab: 'peau',
          peauNue: ['bras', 'avantBras'],
          motifs: [['rayures', C.orange, ['haut', 'cuisses', 'jambes']]],
          c: C.creme,
          j: C.creme,
          p: C.orangeF,
          coif: ['herisse', C.encre],
          corps: [
            ['col', C.creme],
            ['poignets', C.orange],
          ],
          arme: 'aucune',
          gestes: {
            attendre: ['repos', 1],
            viser: ['repos', 1],
            agir: ['soinMagique', 1],
            agir2: ['provoquer', 1.2],
            toucher: ['bouclierParade', 1],
            mourir: ['mort', 1],
            victoire: ['victoire', 1],
          },
        },
        [0, 0, 0],
      ),
  );
  ajouter(
    'Chiens',
    'zdog',
    'Chien zombie',
    'Modelé et animé dans Blender : poil noir pelé, marques feu, côtes qui percent, plaies, oreille déchirée, collier à clous, yeux qui luisent. Animations : attente (il grogne), course (bouton « En garde »), attaque (bond et deux morsures), touché, mort.',
    ctx => {
      if (ctx.glb && ctx.glb.chienZombie) return chienBlender(ctx, ctx.glb.chienZombie);
      // repli : l'ancien chien fait en code
      const q = quadru({ taille: 1.0, poil: '#3e3a3c', poil2: '#5a5250', patte: '#2e2a2c', zombie: true });
      const m = {};
      // q.r bouge à chaque image : parent posé sur la case, reculé de 6 cm pour centrer le corps (la tête dépasse devant)
      const centre = G();
      centre.position.z = -0.06;
      centre.add(q.r);
      return {
        racine: G().add(centre),
        maj(dt, t, act, k) {
          q.r.position.set(0, 0, 0);
          q.r.rotation.set(0, 0, 0);
          q.corps.rotation.set(0, 0, 0);
          q.tete.rotation.set(0, 0, 0);
          if (act === 'agir') {
            // bond et morsure
            const c = (k % 1.1) / 1.1;
            q.r.position.z = Math.sin(c * Math.PI) * 0.05; // bond court : la gueule fait le reste
            q.r.position.y = Math.max(0, Math.sin(c * Math.PI)) * 0.25;
            q.corps.rotation.x = c < 0.4 ? -0.35 : 0.15;
            q.mach.rotation.x = 0.7 * Math.abs(Math.sin(c * Math.PI * 2));
            trotter(q, c * 12, 0.6);
          } else if (act === 'toucher') {
            q.corps.rotation.z = Math.sin(k * 40) * 0.12 * Math.max(0, 1 - k * 2);
            q.r.position.z = -Math.min(k, 0.2) * 0.25;
          } else if (act === 'mourir') {
            q.r.rotation.z = Math.min(1, k * 3) * 1.45;
            q.r.position.y = Math.min(1, k * 3) * 0.12;
            q.mach.rotation.x = 0.4;
            trotter(q, 0, 0);
          } else {
            // trot sur place, tête basse qui grogne
            trotter(q, t * 11, 0.6);
            q.corps.position.y = Math.abs(Math.sin(t * 11)) * 0.03;
            q.tete.rotation.x = 0.25 + Math.sin(t * 2) * 0.05;
            q.mach.rotation.x = 0.15 + Math.abs(Math.sin(t * 20)) * 0.08;
          }
          q.queue.rotation.z = Math.sin(t * 6) * 0.25;
        },
      };
    },
  );

  // ---------- Chien zombie de Blender : même rendu que le reste (aplats, contour sombre) ----------
  // contour d'une peau qui se déforme : gonflé le long des normales après le calcul du squelette
  const contourPeau = new THREE.MeshLambertMaterial({
    color: 0x000000,
    emissive: 0x17110d,
    side: THREE.BackSide,
  });
  contourPeau.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <skinning_vertex>',
      '#include <skinning_vertex>\n transformed += normalize(objectNormal) * 0.007;',
    );
  };
  const contourRigide = new THREE.MeshBasicMaterial({ color: 0x17110d, side: THREE.BackSide });
  function toonifier(racine) {
    const maillages = [];
    racine.traverse(o => o.isMesh && maillages.push(o));
    maillages.forEach(o => {
      const vieux = o.material,
        brille = vieux.emissive && vieux.emissive.r + vieux.emissive.g > 0.5;
      o.material = brille
        ? new THREE.MeshBasicMaterial({ color: vieux.emissive })
        : new THREE.MeshToonMaterial({
            color: o.geometry.attributes.color ? 0xffffff : vieux.color,
            vertexColors: !!o.geometry.attributes.color,
            gradientMap: O.degrade,
          });
      o.castShadow = !brille;
      if (brille) return;
      if (o.isSkinnedMesh) {
        const c = new THREE.SkinnedMesh(o.geometry, contourPeau);
        c.bind(o.skeleton, o.bindMatrix);
        c.frustumCulled = false;
        o.parent.add(c);
        o.frustumCulled = false;
      } else {
        const c = new THREE.Mesh(o.geometry, contourRigide);
        c.scale.setScalar(1.18);
        o.add(c);
      }
    });
  }
  // gestes de la maquette → animations faites dans Blender
  const CLIPS_CHIEN = { attendre: 'attente', viser: 'course', agir: 'attaque', toucher: 'touche', mourir: 'mort' };
  function chienBlender(ctx, glb) {
    const r = G(),
      obj = THREE.SkeletonUtils.clone(glb.scene);
    toonifier(obj);
    // 90 % et avancé (la queue dépasse derrière) : il tient dans une case comme les cartes, même pendant son bond
    obj.scale.setScalar(0.9);
    obj.position.z = 0.05;
    r.add(obj);
    const mixer = new THREE.AnimationMixer(obj),
      clips = {};
    glb.animations.forEach(c => (clips[c.name] = c));
    let action = null,
      dernier = null;
    return {
      racine: r,
      maj(dt, t, act) {
        if (act !== dernier) {
          dernier = act;
          const a = mixer.clipAction(clips[CLIPS_CHIEN[act]] || clips.attente);
          a.setLoop(act === 'mourir' ? THREE.LoopOnce : THREE.LoopRepeat);
          a.clampWhenFinished = act === 'mourir';
          a.reset().play();
          if (action && action !== a) action.crossFadeTo(a, 0.2, false);
          action = a;
        }
        mixer.update(dt);
      },
    };
  }

  // ---------------- Lot 3 : groupes ----------------
  ajouter(
    'Groupes',
    'k9squad',
    'Le Grand Numéro',
    'L’Hercule (déjà en 3D) et le caniche savant : il cogne et étourdit, le caniche bondit mordre. Carte d’évolution.',
    ctx =>
      avecCaniche(
        ctx,
        {
          ...roster('cop'),
          id: 'k9squad_cop',
          gestes: {
            attendre: ['boxeGarde', 1],
            viser: ['boxeGarde', 1],
            agir: ['boxeCoup', 1],
            agir2: ['boxeCoup2', 1],
            toucher: ['bouclierParade', 1],
            mourir: ['mort', 1],
            rare: ['torse', 1],
          },
        },
        [0, 0, 0],
      ),
  );
  ajouter(
    'Groupes',
    'rangers',
    'Rangers d’Acier',
    'Le punk de la carte, pantalon rouge et grosses rangers coquées d’acier : coups de pied qui repoussent le zombie d’une case.',
    ctx => {
      const r = G();
      const punk = ctx.humain({
        id: 'rangers_punk',
        nom: 'Ranger',
        cat: 'Mêlée',
        peau: 'claire',
        h: C.creme,
        b: 'peau',
        ab: 'peau',
        peauNue: ['bras', 'avantBras'],
        c: C.rouge,
        j: C.rouge,
        p: C.orangeF,
        coif: ['crete', C.orange],
        corps: [
          ['foulard', C.rouge],
          ['gants', C.encre],
          ['ceinture', C.encre],
        ],
        arme: 'poings',
        gestes: {
          attendre: ['attente', 1],
          viser: ['boxeGarde', 1],
          agir: ['coupPied', 1],
          agir2: ['hacheCoupPied', 1],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
          victoire: ['victoire', 1],
          rare: ['provoquer', 1.2],
        },
        apres: obj =>
          ['LeftFoot', 'RightFoot'].forEach(n => {
            // grosses rangers : tige orange, coque d'acier sur le bout
            const b = O.accroche(obj, n, [0, 4, 3]);
            T(BOITE, C.orangeF, b, [0, 0.0, 0.0], [0.13, 0.14, 0.13]);
            T(BOITE, C.orangeF, b, [0, 0.06, -0.02], [0.135, 0.08, 0.2]);
            P(SPH, C.acierC, b, [0, 0.1, -0.02], [0.07, 0.05, 0.06]);
            P(BOITE, C.encre, b, [0, 0.11, -0.065], [0.15, 0.03, 0.22]);
          }),
      });
      r.add(punk);
      return { racine: r, maj() {} };
    },
  );
  ajouter(
    'Groupes',
    'balpaille',
    'Le Bal des épouvantails',
    'Monsieur Paille (tête en toile de sac, chapeau de paille, touffes de paille) danse avec le Clown de rodéo. Monsieur Paille ne frappe pas : il nargue et attire les zombies (onde au sol). Le Clown frappe à la fourche et repousse d’un coup de pied. Carte d’évolution.',
    ctx => {
      const r = G(),
        couple = G();
      r.add(couple);
      const paille = ctx.humain({
        taille: BAL,
        id: 'balpaille_paille',
        nom: 'Monsieur Paille',
        cat: 'Mêlée',
        peau: 'claire',
        tete: 0.7,
        h: C.creme2,
        b: C.creme2,
        ab: C.creme2,
        c: C.creme2,
        j: C.creme2,
        p: C.brun,
        motifs: [['carreaux', C.brun, ['haut']]],
        corps: [
          ['manteau', C.creme],
          ['ceinture', C.brun],
        ],
        arme: 'aucune',
        gestes: {
          attendre: ['repos', 1],
          viser: ['repos', 1],
          agir: ['soinMagique', 1], // Monsieur Paille fait signe aux zombies de venir, il ne frappe pas
          agir2: ['soinMagique', 0.8],
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
        apres: obj => {
          // tête en toile de sac cousue, chapeau de paille, touffes de paille aux poignets et au cou
          const t = O.accroche(obj, 'Head', [0, 9, 1]);
          t.scale.setScalar(100 / 0.7);
          T(SPH, '#d8c8a0', t, [0, 0.0, 0], [0.12, 0.13, 0.12]);
          [-1, 1].forEach(s => P(SPH, C.encre, t, [s * 0.045, 0.02, 0.11], [0.022, 0.022, 0.01]));
          for (let i = 0; i < 5; i++) P(BOITE, C.encre, t, [-0.04 + i * 0.02, -0.05, 0.112], [0.006, 0.025, 0.006]);
          P(BOITE, C.encre, t, [0, -0.05, 0.11], [0.1, 0.006, 0.006]);
          P(CYL, '#e0c060', t, [0, 0.1, 0], [0.18, 0.015, 0.18]); // bord modéré : vu du dessus, il cachait le couple
          P(CYL, '#e0c060', t, [0, 0.15, 0], [0.1, 0.1, 0.1]);
          P(CYL, C.rouge, t, [0, 0.115, 0], [0.102, 0.022, 0.102]);
          [
            ['LeftHand', [0, 2, 0]],
            ['RightHand', [0, 2, 0]],
            ['Neck', [0, 2, 0]],
            ['LeftFoot', [0, 8, 0]],
            ['RightFoot', [0, 8, 0]],
          ].forEach(([n, p]) => {
            const g = O.accroche(obj, n, p);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              P(
                CONE,
                '#e0c060',
                g,
                [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04],
                [0.015, 0.1, 0.015],
                [Math.sin(a) * 2.6, 0, -Math.cos(a) * 2.6],
              );
            }
          });
        },
      });
      const clown = ctx.humain({
        taille: BAL,
        ...roster('pitch'),
        id: 'balpaille_clown',
        arme: 'fourche',
        // fourche raccourcie : tenue pendant la ronde, la grande fourche sortait de la case
        apres: obj =>
          obj.traverse(
            o =>
              o.isBone &&
              /RightHand$/.test(o.name) &&
              o.children.forEach(c => !c.isBone && c.scale.multiplyScalar(0.65)),
          ),
        gestes: {
          attendre: ['epeeRepos', 1],
          viser: ['epeeRepos', 1],
          agir: ['epeeFrappe', 1], // coup de fourche
          agir2: ['hacheCoupPied', 1], // coup de pied qui repousse
          toucher: ['bouclierParade', 1],
          mourir: ['mort', 1],
        },
      });
      // Monsieur Paille accroché à son poteau au fond de la case, bras écartés (une croix vue du dessus) ;
      // le Clown danse devant lui. Silhouettes différentes : on les distingue de dessus comme de côté.
      const PLACE_PAILLE = [0, 0.12, -0.3],
        PLACE_CLOWN = [-0.2, 0, 0.3]; // devant à gauche : il ne cache pas Paille vu de 3/4
      paille.position.set(...PLACE_PAILLE);
      clown.position.set(...PLACE_CLOWN);
      couple.add(paille, clown);
      // poteau et traverse en bois juste derrière lui
      T(CYL, C.bois, r, [0, 0.85, PLACE_PAILLE[2] - 0.11], [0.03, 1.7, 0.03]);
      T(BOITE, C.bois, r, [0, 1.26, PLACE_PAILLE[2] - 0.11], [0.56, 0.05, 0.05]);
      // bras de l'épouvantail : pose de départ du mannequin (bras à l'horizontale), baissés de 54° pour tenir dans la case
      let peauPaille = null;
      const axe = new THREE.Vector3(),
        q = new THREE.Quaternion(),
        pq = new THREE.Quaternion(),
        a1 = new THREE.Vector3(),
        a2 = new THREE.Vector3();
      function brasEnCroix() {
        if (!peauPaille) paille.traverse(o => !peauPaille && o.isSkinnedMesh && (peauPaille = o));
        if (!peauPaille) return;
        peauPaille.skeleton.pose();
        paille.updateMatrixWorld(true);
        peauPaille.skeleton.bones
          .filter(b => /(Left|Right)Arm$/.test(b.name))
          .forEach(b => {
            const enfant = b.children.find(c => c.isBone);
            b.getWorldPosition(a1);
            enfant.getWorldPosition(a2);
            // rotation autour de l'axe avant du personnage, exprimée dans le repère du parent de l'os
            axe.set(0, 0, 1).applyQuaternion(paille.getWorldQuaternion(q));
            axe.applyQuaternion(b.parent.getWorldQuaternion(pq).invert());
            const vers = a2.sub(a1).dot(new THREE.Vector3(1, 0, 0).applyQuaternion(q)) > 0 ? -1 : 1;
            b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axe.normalize(), vers * Math.PI * 0.3));
          });
        // la tête penche un peu, comme un sac de paille
        const tete = peauPaille.skeleton.bones.find(b => /Head$/.test(b.name));
        if (tete) tete.rotation.z += 0.25;
      }
      return {
        racine: r,
        maj(dt, t, act) {
          if (act === 'attendre' || act === 'viser') {
            // Paille se balance sur son poteau, le Clown danse face à lui
            paille.position.set(...PLACE_PAILLE);
            paille.rotation.y = Math.sin(t * 1.4) * 0.12;
            clown.position.set(...PLACE_CLOWN);
            clown.rotation.y = Math.PI - 0.6 + Math.sin(t * 1.6 + 1) * 0.4; // tourné vers Paille
            brasEnCroix();
          } else if (act !== 'mourir') {
            // Paille, descendu de son poteau, fait signe aux zombies ; le Clown se décale et frappe vers la horde
            paille.position.set(0.2, 0, -0.29);
            paille.rotation.y = 0;
            clown.position.set(-0.13, 0, 0.05);
            clown.rotation.y = 0;
          }
          // Monsieur Paille attire les zombies tant qu'il tient debout
          if (act !== 'mourir' && cadence(this, dt, act === 'agir' ? 0.9 : 1.3))
            ctx.fx.onde(monde(paille), 0xd8662c, 2.2);
        },
      };
    },
  );

  // ---------------- Lot 4 : véhicules ----------------
  function minigun(obj) {
    // mitrailleuse rotative dans le repère du poing droit (l'axe Y pointe vers l'avant), assez courte pour la case
    const g = O.accroche(obj, 'RightHand', [0, 8, 2]);
    g.scale.multiplyScalar(1.3);
    P(BOITE, C.encre2, g, [0.05, 0.06, 0], [0.11, 0.22, 0.1]);
    P(CYL, C.acier, g, [0.05, 0.2, 0], [0.05, 0.07, 0.05]);
    const tubes = G();
    tubes.name = 'tubes';
    tubes.userData.ancre = true;
    tubes.position.set(0.05, 0.38, 0);
    g.add(tubes);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      P(CYL, C.encre, tubes, [Math.cos(a) * 0.032, 0, Math.sin(a) * 0.032], [0.012, 0.32, 0.012]);
    }
    P(CYL, C.acierC, tubes, [0, 0.12, 0], [0.05, 0.025, 0.05]);
    P(CYL, C.acierC, tubes, [0, -0.1, 0], [0.05, 0.025, 0.05]);
    const bout = G();
    bout.name = 'bout';
    bout.userData.ancre = true;
    bout.position.set(0.05, 0.56, 0);
    g.add(bout);
    // bande de cartouches jusqu'au sac
    for (let i = 0; i < 6; i++)
      P(BOITE, '#c8a040', g, [0.02 - i * 0.025, 0.04 - i * 0.035, -0.06 - i * 0.03], [0.03, 0.02, 0.05]);
  }
  const ARTILLEUR = {
    ...SOLDAT,
    id: 'hmg_soldat',
    nom: 'Artilleur',
    cat: 'Tireur',
    corps: [
      ['gilet', C.kakiF],
      ['gants', C.encre],
      ['ceinture', C.encre],
      ['sacDos', C.kakiF],
      ['brassardsCroix', C.orange],
    ],
    prise: 'fusil',
    gestes: {
      attendre: ['fusilRepos', 1],
      viser: ['fusilRepos', 1],
      agir: ['fusilTir', 0.6],
      toucher: ['bouclierParade', 1],
      mourir: ['fusilMort', 1],
    },
    apres: minigun,
  };
  function artilleur(ctx) {
    const obj = ctx.humain(ARTILLEUR),
      a = { obj };
    a.maj = (dt, t, act) => {
      if (!a.tubes) {
        a.tubes = obj.getObjectByName('tubes');
        a.bout = obj.getObjectByName('bout');
      }
      const tir = act === 'agir';
      if (a.tubes) a.tubes.rotation.y += dt * (tir ? 30 : 0);
      if (tir && a.bout && cadence(a, dt, 0.12)) ctx.fx.balle(monde(a.bout), avantDe(obj), 24);
      if (tir && Math.random() < dt * 10) ctx.fx.etincelles(monde(obj, 0, 120, 0), 1, 0xc8a040);
    };
    return a;
  }
  ajouter(
    'Véhicules',
    'v_hmg',
    'Calibre 50',
    'L’artilleur des secours debout sur une caisse blindée, mitrailleuse à six tubes qui tournent : 3 tirs par tour, sans s’enrayer.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.4 };
      r.add(corps);
      P(BOITE, '#5a5e4a', corps, [0, 0.18, -0.04], [0.7, 0.36, 0.6]);
      P(BOITE, '#4a4e3a', corps, [0, 0.37, -0.04], [0.73, 0.03, 0.63]);
      P(BOITE, C.orange, corps, [0, 0.2, 0.262], [0.56, 0.06, 0.01]);
      for (let i = 0; i < 4; i++)
        P(SPH, C.acierC, corps, [(i % 2 ? 1 : -1) * 0.31, 0.33, -0.04 + (i < 2 ? 1 : -1) * 0.27], [0.02, 0.02, 0.02]);
      // caisses de munitions empilées devant la caisse blindée
      [0, 1].forEach(i => {
        P(BOITE, C.kakiF, corps, [0.2 - i * 0.03, 0.06 + i * 0.1, 0.37], [0.18, 0.1, 0.12]);
        P(BOITE, '#c8a040', corps, [0.2 - i * 0.03, 0.07 + i * 0.1, 0.432], [0.08, 0.02, 0.004]);
      });
      const a = artilleur(ctx);
      a.obj.position.set(0, 0.385, -0.23);
      corps.add(a.obj);
      return {
        racine: r,
        maj(dt, t, act, k) {
          a.maj(dt, t, act, k);
          reagir(m, ctx, act, k, dt);
        },
      };
    },
  );
  // camion blindé compact (1,1 m × 0,8 m) : en jeu il tient dans une case, comme toutes les cartes
  function camion(ctx, m) {
    const corps = m.corps;
    const gris = '#5e646c',
      grisF = '#474c54';
    P(BOITE, '#2a2826', corps, [0, 0.3, 0], [0.66, 0.12, 1.04]);
    // cabine avancée et caisse blindée
    P(BOITE, gris, corps, [0, 0.6, 0.33], [0.76, 0.46, 0.4]);
    P(BOITE, gris, corps, [0, 0.47, 0.5], [0.74, 0.2, 0.08]);
    P(BOITE, grisF, corps, [0, 0.68, -0.2], [0.8, 0.62, 0.66]);
    P(BOITE, gris, corps, [0, 1.0, -0.2], [0.72, 0.04, 0.6]);
    // pare-brise en fentes, calandre, phares, bélier
    [-1, 1].forEach(s => P(BOITE, '#1a2228', corps, [s * 0.18, 0.72, 0.532], [0.26, 0.09, 0.02]));
    for (let i = 0; i < 5; i++) P(BOITE, C.encre, corps, [-0.2 + i * 0.1, 0.47, 0.545], [0.04, 0.14, 0.02]);
    [-1, 1].forEach(s => {
      const phare = new THREE.Mesh(SPH, lum(0xfff0b0));
      phare.position.set(s * 0.29, 0.52, 0.548);
      phare.scale.set(0.045, 0.045, 0.015);
      corps.add(phare);
    });
    P(BOITE, C.acier, corps, [0, 0.32, 0.555], [0.78, 0.08, 0.05]);
    [-1, 0, 1].forEach(s => P(BOITE, C.acier, corps, [s * 0.28, 0.42, 0.56], [0.06, 0.22, 0.05]));
    // blindage riveté, trappe, roue de secours, échappement
    [-1, 1].forEach(s => {
      P(BOITE, grisF, corps, [s * 0.405, 0.66, -0.2], [0.02, 0.44, 0.6]);
      for (let i = 0; i < 4; i++) P(SPH, C.acierC, corps, [s * 0.418, 0.84, -0.44 + i * 0.16], [0.015, 0.015, 0.015]);
    });
    P(CYL, grisF, corps, [0, 1.05, -0.3], [0.15, 0.06, 0.15]);
    roue(corps, [0, 0.7, -0.52], 0.16, 0.07).rotation.y = Math.PI / 2;
    P(CYL, C.encre2, corps, [0.36, 0.95, 0.2], [0.022, 0.36, 0.022]);
    const roues = [];
    [0.32, -0.32].forEach(z => [-1, 1].forEach(s => roues.push(roue(corps, [s * 0.36, 0.2, z], 0.2, 0.14))));
    [-1, 1].forEach(s => T(BOITE, '#5a4a3a', corps, [s * 0.4, 0.42, -0.2], [0.02, 0.1, 0.62]));
    m.echappement = [0.36, 1.14, 0.2];
    // bandes orange des secours, croix rouge sur le toit, rétroviseurs, jerricanes, galerie
    [-1, 1].forEach(s => {
      P(BOITE, C.orange, corps, [s * 0.417, 0.76, -0.2], [0.004, 0.06, 0.6]);
      P(BOITE, C.encre, corps, [s * 0.43, 0.82, 0.47], [0.02, 0.07, 0.05]);
      P(CYL, C.encre, corps, [s * 0.4, 0.82, 0.47], [0.006, 0.06, 0.006], [0, 0, Math.PI / 2]);
      P(BOITE, '#4a5a30', corps, [s * 0.43, 0.56, -0.42], [0.05, 0.15, 0.1]);
      P(BOITE, '#4a5a30', corps, [s * 0.43, 0.65, -0.42], [0.02, 0.02, 0.05]);
      P(CYL, C.acier, corps, [s * 0.33, 1.06, -0.2], [0.01, 0.56, 0.01], [Math.PI / 2, 0, 0]);
    });
    P(CYL, C.creme, corps, [0, 1.024, 0.0], [0.1, 0.01, 0.1]);
    P(BOITE, C.rouge, corps, [0, 1.031, 0.0], [0.13, 0.008, 0.04]);
    P(BOITE, C.rouge, corps, [0, 1.031, 0.0], [0.04, 0.008, 0.13]);
    m.toit = 1.02;
    return roues;
  }
  function animerCamion(m, ctx, dt, t, act, k) {
    const c = m.corps;
    c.position.z = 0;
    c.position.y = Math.sin(t * 30) * 0.005;
    if (act === 'agir') {
      // coup de bélier : petit élan sur place, il repousse sans quitter sa case
      const cy = (k % 1.6) / 1.6;
      c.position.z = cy < 0.2 ? -(cy / 0.2) * 0.04 : cy < 0.3 ? -0.04 + ((cy - 0.2) / 0.1) * 0.04 : 0;
      m.roues.forEach(w => (w.rotation.x = c.position.z * 20));
      if (cy > 0.29 && cy < 0.29 + dt / 1.6 + 0.01) {
        ctx.fx.etincelles(monde(c, 0, 0.35, 0.62), 12);
        for (let i = 0; i < 4; i++) ctx.fx.fumee(monde(c, (Math.random() - 0.5) * 0.8, 0.1, 0.6), 0xb0a080, 0.3, 0.3);
      }
    }
    if (act !== 'mourir' && cadence(m, dt, 0.45)) ctx.fx.fumee(monde(c, ...m.echappement), 0x4a4644, 0.12, 0.7);
    if (act === 'attendre' && cadence((m.taunt = m.taunt || {}), dt, 1.6))
      ctx.fx.onde(monde(c, 0, 0, 0), 0xd8662c, 2.4);
  }
  ajouter(
    'Véhicules',
    'v_apc',
    'Le Mastodonte',
    'Camion blindé compact des secours, bélier à l’avant : il attire les zombies (onde au sol), donne un coup de bélier qui repousse. Moteur qui tremble et fume.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.9 };
      r.add(corps);
      m.roues = camion(ctx, m);
      return {
        racine: r,
        maj(dt, t, act, k) {
          reagir(m, ctx, act, k, dt);
          animerCamion(m, ctx, dt, t, act, k);
        },
      };
    },
  );
  ajouter(
    'Véhicules',
    'convoi',
    'Le Convoi des secours',
    'Le Mastodonte avec le Calibre 50 sur le toit : le camion repousse et attire, l’artilleur arrose. Carte d’évolution.',
    ctx => {
      const r = G(),
        corps = G(),
        m = { corps, haut: 0.9 };
      r.add(corps);
      m.roues = camion(ctx, m);
      const a = artilleur(ctx);
      a.obj.position.set(0, m.toit, -0.22);
      corps.add(a.obj);
      return {
        racine: r,
        maj(dt, t, act, k) {
          reagir(m, ctx, act, k, dt);
          animerCamion(m, ctx, dt, t, act, k);
          a.maj(dt, t, act, k);
        },
      };
    },
  );

  // ---------- Fusion des pièces fixes : une forme par couleur et par groupe, un seul contour ----------
  // (sans elle, « Tout le pack » demande plus de 2 000 appels de dessin par image : trop pour un téléphone)
  const matContour = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader:
      'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * 0.012, 1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.09,0.065,0.05,1.0); }',
  });
  const estPiece = m =>
    m.isMesh &&
    !m.isSkinnedMesh &&
    m.material.isMeshToonMaterial &&
    m.material.map &&
    m.children.every(c => c.isMesh && c.material.isShaderMaterial);
  function fusionnerPieces(racine) {
    const groupes = new Set();
    racine.traverse(o => o.children.some(estPiece) && groupes.add(o));
    groupes.forEach(g => {
      const parTex = new Map();
      g.children.filter(estPiece).forEach(m => {
        const cle = m.material.map.uuid;
        if (!parTex.has(cle)) parTex.set(cle, { mat: m.material, geos: [] });
        m.updateMatrix();
        let geo = m.geometry.index ? m.geometry.clone() : null;
        if (!geo) return;
        geo.applyMatrix4(m.matrix);
        ['position', 'normal', 'uv'].forEach(n => !geo.attributes[n] && (geo = null));
        if (!geo) return;
        Object.keys(geo.attributes).forEach(n => !['position', 'normal', 'uv'].includes(n) && geo.deleteAttribute(n));
        geo.clearGroups();
        parTex.get(cle).geos.push(geo);
        g.remove(m);
      });
      parTex.forEach(({ mat, geos }) => {
        if (!geos.length) return;
        const geo = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, false);
        if (!geo) return;
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = true;
        m.add(new THREE.Mesh(geo, matContour));
        g.add(m);
      });
    });
    racine.traverse(o => o.isMesh && o.material.isShaderMaterial && (o.castShadow = false));
  }

  // cadrage d'une carte seule (1 = un survivant debout)
  const CADRES = { convoi: 1.3 };
  LISTE.forEach(E => (E.cadre = CADRES[E.id] || 1));
  const LOTS = ['Tourelles', 'Chiens', 'Groupes', 'Véhicules'];
  return { LOTS, LISTE, effets, fusionnerPieces, toonifier, CLIPS_CHIEN, C };
}
