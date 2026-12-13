// Objets 3D de Barricard (maquette, pas encore branchés au jeu) : les 51 cartes posées qui ne sont pas des personnages,
// 18 défenses, 14 postes et 19 pièges. Tout est fait en pièces de code (aplats + contour sombre, comme src/pack-3d.js),
// sans mannequin ni fichier à télécharger.
// objets3D(THREE, MZ, PK) → { LOTS, LISTE, effets(scene), fusionnerPieces } ; chaque entrée de LISTE a
// faire(ctx) → { racine, maj(dt, t, act, k), usure(n) } (n : 0 intact, 1 abîmé, 2 en ruine).
// Actions : attendre (jour), viser (nuit), agir (fonctionne, riposte ou se déclenche), toucher (coup reçu),
// mourir (détruit, ou piège usé). Règle d'Amine : chaque objet tient dans sa case de 1,2 m (de -0,6 à +0,6).
// On n'anime ou ne cache que des groupes (G) : fusionnerPieces réunit les pièces fixes de chaque groupe.
// Maquette : tools/3d/maquette-objets.html.
window.objets3D = function (THREE, MZ, PK) {
  const O = MZ.outils;
  const R = (a, b) => a + Math.random() * (b - a);
  const G = () => new THREE.Group();

  // ---------- Palette (celle du pack, plus quelques matières) ----------
  const C = Object.assign({}, PK.C, {
    sang: '#9e2016',
    boisF: '#5a3a20',
    boisC: '#a8794a',
    jaune: '#e0b030',
    paille: '#e0c060',
    vert: '#5a7a3a',
    vertF: '#3d5a2a',
    bleu: '#3a6aa8',
    beton: '#a39e92',
    pierre: '#8c8880',
    terre: '#5a4630',
    sable: '#c8b088',
    toile: '#d8caa8',
    pneu: '#2a2826',
    verre: '#9ac8d0',
    olive: '#6a6a3a',
  });

  // ---------- Matières peintes (mises en cache) ----------
  const cache = {};
  const enCache = (cle, f) => cache[cle] || (cache[cle] = f());
  // patine commune : haut des faces éclairci, bas assombri (fausse occlusion), comme une peinture vieillie
  function patine(g, S, force = 1) {
    const d = g.createLinearGradient(0, 0, 0, S);
    d.addColorStop(0, 'rgba(255,240,210,' + 0.1 * force + ')');
    d.addColorStop(0.45, 'rgba(0,0,0,0)');
    d.addColorStop(1, 'rgba(28,18,10,' + 0.32 * force + ')');
    g.fillStyle = d;
    g.fillRect(0, 0, S, S);
  }
  // coulures (rouille, crasse) qui descendent du haut de la face
  function coulures(g, S, n, coul, a) {
    for (let i = 0; i < n; i++) {
      const x = R(0, S),
        l = R(S * 0.2, S * 0.7),
        w = R(1, 3.5);
      const d = g.createLinearGradient(0, 0, 0, l);
      d.addColorStop(0, coul);
      d.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = R(a * 0.4, a);
      g.fillStyle = d;
      g.fillRect(x, R(-5, S * 0.3), w, l);
    }
    g.globalAlpha = 1;
  }
  // rayures claires (métal frotté)
  function griffures(g, S, n) {
    g.strokeStyle = 'rgba(235,235,225,.5)';
    g.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const x = R(0, S),
        y = R(0, S),
        a = R(0, 6.3),
        l = R(4, 14);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }
  const uni = c =>
    enCache('u' + c, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        O.taches(g, S, 10, '#000', 2, 6, 0.06);
        patine(g, S, 0.8);
      }, 32),
    );
  const bois = c =>
    enCache('b' + c, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        // veines ondulées dans le sens de la planche
        g.strokeStyle = 'rgba(40,24,12,.55)';
        for (let i = 0; i < 16; i++) {
          const y0 = R(0, S),
            amp = R(1, 4),
            per = R(20, 50);
          g.lineWidth = R(0.6, 1.6);
          g.beginPath();
          for (let x = 0; x <= S; x += 4) g.lineTo(x, y0 + Math.sin(x / per + i) * amp);
          g.stroke();
        }
        O.fibres(g, S, 40, 'rgba(255,230,190,.5)', 0.25, S * 0.5, 0);
        // nœuds
        for (let i = 0; i < 2; i++) {
          const x = R(10, S - 10),
            y = R(10, S - 10);
          g.strokeStyle = 'rgba(40,24,12,.7)';
          g.lineWidth = 1.2;
          [3, 6, 9].forEach(rr => {
            g.beginPath();
            g.ellipse(x, y, rr * 1.8, rr * 0.7, 0, 0, 6.3);
            g.stroke();
          });
        }
        coulures(g, S, 3, 'rgba(30,18,10,.8)', 0.4);
        patine(g, S, 1);
      }, 128),
    );
  const metal = (c, rouille = 0.35) =>
    enCache('m' + c + rouille, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        O.taches(g, S, 22, '#000', 4, 14, 0.08);
        griffures(g, S, 26);
        O.taches(g, S, 10, '#9a5a32', 3, 9, rouille);
        coulures(g, S, 7, 'rgba(140,72,34,.9)', rouille * 1.6);
        patine(g, S, 1);
      }, 128),
    );
  const toile = c =>
    enCache('t' + c, () =>
      O.tissu(c, (g, S) => {
        O.taches(g, S, 8, '#3a2a1a', 8, 22, 0.12);
        patine(g, S, 0.9);
      }),
    );
  const roche = c =>
    enCache('r' + c, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        O.taches(g, S, 40, '#3a3630', 3, 10, 0.35);
        O.taches(g, S, 30, '#d8d2c4', 2, 7, 0.3);
      }, 128),
    );
  // texture dessinée à la main (rayures, crâne, cadran…), mise en cache par nom
  const dessin = (cle, peindre, taille = 128) => enCache('d' + cle, () => O.texture(peindre, taille));
  const M = t => (typeof t === 'string' ? uni(t) : t);

  // ---------- Formes ----------
  const BOITE = new THREE.BoxGeometry(1, 1, 1),
    CYL = new THREE.CylinderGeometry(1, 1, 1, 20),
    CYL6 = new THREE.CylinderGeometry(1, 1, 1, 7),
    CONE = new THREE.ConeGeometry(1, 1, 16),
    CONE4 = new THREE.ConeGeometry(1, 1, 4),
    SPH = O.SPH,
    DEMI = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    CAILLOU = new THREE.DodecahedronGeometry(1, 0),
    ECLAT = new THREE.TetrahedronGeometry(1, 0);
  // langue de flamme : goutte arrondie en bas, pointue en haut (centrée comme un cône de hauteur 1)
  const FLAMME = O.tour([
    [0, 0],
    [0.55, 0.06],
    [0.8, 0.2],
    [0.78, 0.38],
    [0.55, 0.6],
    [0.28, 0.82],
    [0, 1],
  ]);
  FLAMME.translate(0, -0.5, 0);
  const tores = {};
  const TORE = (e, arc = Math.PI * 2) =>
    tores[e + '/' + arc] || (tores[e + '/' + arc] = new THREE.TorusGeometry(1, e, 8, 28, arc));
  // tonneau : profil tourné (unité : rayon 1, hauteur 1)
  const TONNEAU = O.tour([
    [0, 0],
    [0.88, 0],
    [0.92, 0.04],
    [1, 0.3],
    [1.03, 0.5],
    [1, 0.7],
    [0.92, 0.96],
    [0.88, 1],
    [0, 1],
  ]);

  // pièce peinte avec contour sombre ; t : couleur (aplat) ou texture
  const P = (geo, t, parent, pos, sc, rot) => O.piece(geo, M(t), parent, pos, sc, rot);
  // pièce dans son propre groupe (pour l'animer ou la cacher sans gêner la fusion)
  function PG(geo, t, parent, pos, sc, rot) {
    const g = G();
    g.position.set(...pos);
    parent.add(g);
    P(geo, t, g, [0, 0, 0], sc, rot);
    return g;
  }
  const lum = (c, op = 1) =>
    new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
  // grillage, filet : texture ajourée, vue des deux côtés, sans contour
  function ajoure(geo, tex, parent, pos, sc, rot) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.scale.set(...sc);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    return m;
  }
  // tache plate au sol (cratère, flaque, ombre de trou)
  function tache(parent, pos, r, c, op = 1, sy = 1) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), lum(c, op));
    m.rotation.x = -Math.PI / 2;
    m.position.set(...pos);
    m.scale.set(r, r * sy, 1);
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  // ---------- Lumières : ampoule (aplat vif) + halo additif ; aucune vraie lampe (le jeu les rend en image) ----------
  const texHalo = enCache('halo', () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, 'rgba(255,255,255,1)');
    d.addColorStop(0.35, 'rgba(255,255,255,.4)');
    d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });
  // tache de fumée floue et irrégulière
  const texFumee = enCache('fumee', () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
      const x = 32 + R(-10, 10),
        y = 32 + R(-10, 10),
        r = R(10, 20),
        d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, 'rgba(255,255,255,.55)');
      d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d;
      g.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(c);
  });
  function halo(parent, pos, coul, taille) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texHalo,
        color: coul,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    s.position.set(...pos);
    s.scale.setScalar(taille);
    parent.add(s);
    return s;
  }
  // lampe : allumée (couleur vive + halo) ou éteinte (verre sombre)
  function lampe(parent, pos, coul, r, tailleHalo = r * 7, eteinte = 0x3a3830) {
    const m = new THREE.Mesh(SPH, lum(coul));
    m.position.set(...pos);
    m.scale.setScalar(r);
    parent.add(m);
    const h = halo(parent, pos, coul, tailleHalo);
    const allumee = new THREE.Color(coul),
      noire = new THREE.Color(eteinte);
    return {
      m,
      h,
      regler(f) {
        m.material.color.copy(noire).lerp(allumee, Math.min(1, f));
        h.material.opacity = Math.max(0, f);
        h.visible = f > 0.02;
      },
    };
  }
  // faisceau de projecteur : cône clair ouvert, posé sur l'axe +Z de son parent
  function faisceau(parent, longueur, rayon, coul = 0xfff1b0, op = 0.16) {
    const geo = new THREE.ConeGeometry(rayon, longueur, 24, 1, true);
    geo.translate(0, -longueur / 2, 0);
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: coul,
        transparent: true,
        opacity: op,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    parent.add(m);
    return m;
  }

  // ---------- Flammes : brins coniques qui dansent, cœur jaune, halo orange ----------
  function flammes(parent, pos, taille = 1, n = 4, etale = 0.3) {
    const g = G();
    g.position.set(...pos);
    parent.add(g);
    const brins = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + R(-0.3, 0.3),
        d = i ? etale * taille * R(0.5, 1) : 0;
      const ext = new THREE.Mesh(FLAMME, lum(0xe8641c, 0.9));
      const coeur = new THREE.Mesh(FLAMME, lum(0xffd860));
      coeur.scale.set(0.55, 0.6, 0.55);
      coeur.position.y = -0.18;
      ext.add(coeur);
      ext.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      g.add(ext);
      brins.push({
        m: ext,
        ph: R(0, 6),
        h: taille * (i ? R(0.16, 0.24) : 0.3),
        r: taille * (i ? R(0.05, 0.07) : 0.085),
      });
    }
    const h = halo(g, [0, 0.12 * taille, 0], 0xff8a30, taille * 1.3);
    // le halo ne doit pas être coupé net par le sol
    h.material.depthTest = false;
    h.renderOrder = 2;
    let force = 1;
    return {
      g,
      maj(t, f = 1) {
        force += (f - force) * 0.15;
        g.visible = force > 0.03;
        brins.forEach(b => {
          const v = force * (0.85 + 0.2 * Math.sin(t * 13 + b.ph) + 0.1 * Math.sin(t * 31 + b.ph * 2));
          b.m.scale.set(b.r * (0.8 + 0.4 * force), b.h * v, b.r * (0.8 + 0.4 * force));
          b.m.position.y = (b.h * v) / 2;
          b.m.rotation.z = Math.sin(t * 7 + b.ph) * 0.14;
          b.m.rotation.x = Math.sin(t * 5 + b.ph) * 0.1;
        });
        h.material.opacity = Math.min(1, force) * (0.32 + 0.1 * Math.sin(t * 17));
        h.scale.setScalar(taille * (1 + 0.5 * force));
      },
    };
  }

  // ---------- Effets : ceux du pack (fumée, explosion, étincelles, éclair, onde, balle) + débris, nuage, jet, croix ----------
  function effets(scene) {
    const fx = PK.effets(scene);
    const liste = [];
    const ajouter = (mesh, vie, maj) => {
      scene.add(mesh);
      liste.push({ mesh, vie, age: 0, maj });
    };
    const majPack = fx.maj,
      viderPack = fx.vider;
    const matDebris = {};
    Object.assign(fx, {
      // morceaux qui volent, rebondissent et s'arrêtent au sol
      debris(p, coul, n = 8, force = 1, taille = 0.045, dir) {
        const mat = matDebris[coul] || (matDebris[coul] = new THREE.MeshLambertMaterial({ color: coul }));
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(CAILLOU, mat);
          const s = taille * R(0.6, 1.3);
          m.scale.set(s, s * R(0.5, 1), s);
          m.position.copy(p);
          m.castShadow = true;
          const v = new THREE.Vector3(R(-1.6, 1.6), R(1.2, 2.6), R(-1.6, 1.6)).multiplyScalar(force);
          if (dir) v.addScaledVector(dir, 1.8 * force);
          const rot = new THREE.Vector3(R(-9, 9), R(-9, 9), R(-9, 9));
          ajouter(m, R(1.2, 1.8), (e, dt) => {
            v.y -= 9.8 * dt;
            m.position.addScaledVector(v, dt);
            if (m.position.y < s * 0.5) {
              m.position.y = s * 0.5;
              v.y *= -0.3;
              v.x *= 0.55;
              v.z *= 0.55;
              rot.multiplyScalar(0.6);
            }
            m.rotation.x += rot.x * dt;
            m.rotation.z += rot.z * dt;
            const k = e.age / e.vie;
            if (k > 0.75) m.scale.setScalar(s * (1 - (k - 0.75) * 4));
          });
        }
      },
      // nuage bas et coloré qui s'étale (fumigènes, poussière d'effondrement)
      nuage(p, coul, rayon = 1, duree = 3, op = 0.6) {
        for (let i = 0; i < 14; i++) {
          const m = new THREE.Mesh(SPH, lum(coul, op));
          const a = R(0, Math.PI * 2),
            d = R(0.2, 1) * rayon;
          const but = new THREE.Vector3(Math.cos(a) * d, R(0.05, 0.35) * rayon, Math.sin(a) * d);
          const s = R(0.18, 0.32) * rayon;
          m.position.copy(p);
          ajouter(m, duree * R(0.75, 1), e => {
            const k = e.age / e.vie,
              o = 1 - Math.pow(1 - Math.min(1, k * 2.5), 2);
            m.position.set(p.x + but.x * o, p.y + but.y * o + k * 0.25, p.z + but.z * o);
            m.scale.setScalar(s * (0.3 + o * 0.9 + k * 0.4));
            m.material.opacity = op * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
          });
        }
      },
      // gouttes (eau, essence, sang) lancées dans une direction
      jet(p, dir, coul = 0x7ab8e8, n = 10, vitesse = 2.2, taille = 0.025) {
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(SPH, lum(coul, 0.9));
          m.scale.setScalar(taille * R(0.7, 1.3));
          m.position.copy(p);
          const v = dir
            .clone()
            .multiplyScalar(vitesse * R(0.7, 1.2))
            .add(new THREE.Vector3(R(-0.4, 0.4), R(0, 0.6), R(-0.4, 0.4)));
          ajouter(m, R(0.5, 0.8), (e, dt) => {
            v.y -= 9.8 * dt;
            m.position.addScaledVector(v, dt);
            if (m.position.y < 0.01) m.visible = false;
          });
        }
      },
      // croix de soin verte qui monte et s'efface
      croix(p, coul = 0x6ad06a) {
        const g = G();
        const a = new THREE.Mesh(BOITE, lum(coul, 0.95)),
          b = new THREE.Mesh(BOITE, lum(coul, 0.95));
        a.scale.set(0.16, 0.05, 0.05);
        b.scale.set(0.05, 0.16, 0.05);
        g.add(a, b);
        g.position.copy(p);
        ajouter(g, 1.3, (e, dt) => {
          const k = e.age / e.vie;
          g.position.y += dt * 0.5;
          g.rotation.y += dt * 2;
          a.material.opacity = b.material.opacity = 0.95 * (1 - k);
        });
      },
      // éclat lumineux bref (reflet, flash)
      eclat(p, coul = 0xffffff, taille = 0.4, vie = 0.25) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: texHalo, color: coul, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        s.position.copy(p);
        ajouter(s, vie, e => {
          const k = e.age / e.vie;
          s.scale.setScalar(taille * (0.4 + k));
          s.material.opacity = 1 - k;
        });
      },
      // anneau d'onde qui part d'un point dans une direction (porte-voix, radio)
      anneau(p, dir, coul = 0xeedeb8, vie = 0.9) {
        const m = new THREE.Mesh(TORE(0.06), lum(coul, 0.8));
        m.position.copy(p);
        m.lookAt(p.clone().add(dir));
        ajouter(m, vie, (e, dt) => {
          const k = e.age / e.vie;
          m.position.addScaledVector(dir, dt * 0.9);
          m.scale.setScalar(0.08 + k * 0.3);
          m.material.opacity = 0.8 * (1 - k);
        });
      },
      maj(dt) {
        majPack(dt);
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
        viderPack();
        liste.forEach(e => scene.remove(e.mesh));
        liste.length = 0;
      },
    });
    // fumée douce : taches floues en image (plus de boules), qui tournent, gonflent et montent
    const matFumee = coul =>
      new THREE.SpriteMaterial({ map: texFumee, color: coul, transparent: true, depthWrite: false });
    fx.fumee = (p, coul = 0x9a968c, taille = 0.25, monte = 0.6) => {
      const s = new THREE.Sprite(matFumee(coul));
      s.position.copy(p);
      const v = new THREE.Vector3(R(-0.15, 0.15), monte, R(-0.15, 0.15)),
        tourne = R(-1.5, 1.5),
        op = R(0.55, 0.8);
      s.material.rotation = R(0, 6.3);
      ajouter(s, R(1.2, 1.7), (e, dt) => {
        const k = e.age / e.vie;
        s.position.addScaledVector(v, dt);
        v.multiplyScalar(1 - dt * 0.6);
        s.material.rotation += tourne * dt;
        s.scale.setScalar(taille * (0.7 + k * 2));
        s.material.opacity = op * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      });
    };
    fx.nuage = (p, coul, rayon = 1, duree = 3, op = 0.6) => {
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Sprite(matFumee(coul));
        const a = R(0, Math.PI * 2),
          d = R(0.15, 1) * rayon,
          but = new THREE.Vector3(Math.cos(a) * d, R(0.05, 0.3) * rayon, Math.sin(a) * d),
          taille = R(0.5, 0.8) * rayon,
          tourne = R(-0.8, 0.8);
        s.material.rotation = R(0, 6.3);
        s.position.copy(p);
        ajouter(s, duree * R(0.75, 1), (e, dt) => {
          const k = e.age / e.vie,
            o = 1 - Math.pow(1 - Math.min(1, k * 2.5), 2);
          s.material.rotation += tourne * dt;
          s.scale.setScalar(taille * (0.35 + o * 0.8 + k * 0.4));
          // le centre reste assez haut pour que le sol ne coupe pas le nuage
          s.position.set(p.x + but.x * o, Math.max(p.y + but.y * o + k * 0.2, s.scale.x * 0.38), p.z + but.z * o);
          s.material.opacity = op * (k < 0.1 ? k / 0.1 : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
        });
      }
    };
    // explosion : éclair blanc, boule de feu, fumée noire, onde au sol, débris de terre, brûlure
    fx.boum = (p, taille = 1) => {
      fx.eclat(p, 0xfff4d0, 1.6 * taille, 0.18);
      for (let i = 0; i < 7; i++) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: texFumee,
            color: i % 2 ? 0xff9a30 : 0xffd060,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        const dir = new THREE.Vector3(R(-1, 1), R(0.2, 1), R(-1, 1)).normalize();
        s.position.copy(p);
        s.material.rotation = R(0, 6.3);
        ajouter(s, R(0.35, 0.55), (e, dt) => {
          const k = e.age / e.vie;
          s.position.addScaledVector(dir, dt * 1.2 * taille * (1 - k));
          s.scale.setScalar(taille * (0.25 + k * 0.45));
          s.material.opacity = 1 - k * k;
        });
      }
      for (let i = 0; i < 7; i++)
        fx.fumee(
          p.clone().add(new THREE.Vector3(R(-0.25, 0.25), R(0, 0.2), R(-0.25, 0.25)).multiplyScalar(taille)),
          0x3a3632,
          0.4 * taille,
          0.8,
        );
      fx.onde(p.clone().setY(0.02), 0xffc070, 1.3 * taille);
      fx.etincelles(p, 14);
      fx.debris(p.clone().setY(0.1), '#4a3a28', 8, 1.2 * taille, 0.035);
    };
    return fx;
  }

  // ---------- Outils de mouvement ----------
  const monde = (o, x = 0, y = 0, z = 0) => {
    o.updateWorldMatrix(true, false);
    return o.localToWorld(new THREE.Vector3(x, y, z));
  };
  const HAUT = new THREE.Vector3(0, 1, 0);
  const avantDe = (o, x = 0, y = 0, z = 1) => {
    const q = o.getWorldQuaternion(new THREE.Quaternion());
    return new THREE.Vector3(x, y, z).applyQuaternion(q).normalize();
  };
  // vrai au premier instant d'une action (ou quand elle recommence)
  function suivi() {
    let a = null,
      kk = 0;
    return (act, k) => {
      const d = act !== a || k < kk;
      a = act;
      kk = k;
      return d;
    };
  }
  // vrai une fois par période (cadence d'un geste qui se répète)
  function rythme(periode) {
    let reste = 0;
    return dt => {
      reste -= dt;
      if (reste > 0) return false;
      reste += periode;
      if (reste < 0) reste = periode;
      return true;
    };
  }
  // secousse d'un coup reçu
  function secouer(g, k, fort = 1) {
    const a = Math.max(0, 1 - k * 2.2) * fort;
    g.position.x += Math.sin(k * 62) * 0.022 * a;
    g.rotation.z += Math.sin(k * 47) * 0.035 * a;
  }
  const lisse = (k, d) => {
    const x = Math.min(1, Math.max(0, k / d));
    return x * x * (3 - 2 * x);
  };

  // ---------- Ancrage au sol : ombre douce sous l'objet, touffes d'herbe et cailloux autour ----------
  const texOmbre = enCache('ombre', () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      d = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    d.addColorStop(0, 'rgba(0,0,0,1)');
    d.addColorStop(0.6, 'rgba(0,0,0,.5)');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });
  function ombreDouce(r, taille) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.0015;
    m.scale.set(taille * 2.2, taille * 2.2, 1);
    m.renderOrder = -1;
    m.userData.ombreDouce = true;
    r.add(m);
  }
  // une seule forme par couleur (herbe, cailloux) : quelques appels de dessin seulement
  const matSol = {};
  function habillerSol(r, rayon) {
    const parCouleur = {};
    const ajouterForme = (geo, coul, pos, sc, rot) => {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...sc),
      );
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
      ['uv', 'uv2'].forEach(n => g.deleteAttribute(n));
      (parCouleur[coul] = parCouleur[coul] || []).push(g);
    };
    const place = () => {
      const a = R(0, Math.PI * 2),
        d = R(rayon * 0.85, rayon * 1.2);
      return [Math.max(-0.56, Math.min(0.56, Math.cos(a) * d)), Math.max(-0.56, Math.min(0.56, Math.sin(a) * d))];
    };
    const herbes = ['#6a8a3a', '#8aa04a', '#a8a858'];
    for (let t = 0; t < 4; t++) {
      const [x, z] = place();
      for (let i = 0; i < 6; i++) {
        const h = R(0.08, 0.14);
        ajouterForme(
          CONE,
          herbes[i % 3],
          [x + R(-0.03, 0.03), h / 2, z + R(-0.03, 0.03)],
          [0.011, h, 0.011],
          [R(-0.35, 0.35), 0, R(-0.35, 0.35)],
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const [x, z] = place(),
        s = R(0.015, 0.035);
      ajouterForme(CAILLOU, i % 2 ? '#8c8880' : '#6a645a', [x, s * 0.4, z], [s, s * 0.7, s], [R(0, 3), R(0, 3), 0]);
    }
    for (const coul in parCouleur) {
      const geo = THREE.BufferGeometryUtils.mergeBufferGeometries(parCouleur[coul]);
      if (!geo) continue;
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, matSol[coul] || (matSol[coul] = new THREE.MeshLambertMaterial({ color: coul })));
      m.castShadow = true;
      r.add(m);
    }
  }

  // ---------- Comportement commun d'un objet ----------
  // o : { haut, fort, debris: [couleurs], piege, usure(n), anim(t, dt, act, k, debut, nuit), agir(...) → true si géré,
  //       toucher(...), mourir(...) → true si géré, ruine: couleur de la poussière }
  function objet(ctx, r, corps, o) {
    const debut = suivi();
    const cogne = rythme(0.75);
    let usure = 0;
    const haut = o.haut || 0.6,
      cols = o.debris || [C.bois];
    const pousse = (n, f) => cols.forEach(c => ctx.fx.debris(monde(corps, R(-0.2, 0.2), haut * 0.6, 0.2), c, n, f));
    ombreDouce(r, o.ombre || 0.5);
    if (!o.sansSol) habillerSol(r, o.sol || 0.46);
    return {
      racine: r,
      usure(n) {
        usure = n;
        if (o.usure) o.usure(n);
      },
      maj(dt, t, act, k) {
        const d = debut(act, k);
        const nuit = act !== 'attendre' || (ctx.nuit && ctx.nuit());
        corps.position.set(0, 0, 0);
        corps.rotation.set(...(corps.userData.base || [0, 0, 0]));
        // l'usure sans réglage propre penche un peu l'objet
        if (!o.usure && usure) corps.rotation.z = usure * 0.035;
        if (o.anim) o.anim(t, dt, act, k, d, nuit);
        if (act === 'agir' && !(o.agir && o.agir(t, dt, k, d, nuit)) && !o.piege) {
          // une défense qui n'a pas de geste propre encaisse les coups de la horde
          const c = cogne(dt);
          secouer(corps, (k % 0.75) * 1.4, 0.5);
          if (c) {
            ctx.fx.fumee(monde(corps, R(-0.3, 0.3), 0.08, 0.35), 0x8a7a64, 0.18, 0.25);
            if (Math.random() < 0.6) pousse(2, 0.6);
          }
        }
        if (act === 'toucher' && !(o.toucher && o.toucher(t, dt, k, d))) {
          secouer(corps, k, o.fort || 1);
          if (d && !o.piege) pousse(4, 0.8);
        }
        if (act === 'mourir' && !(o.mourir && o.mourir(t, dt, k, d))) {
          if (o.piege) return;
          // effondrement : débris, poussière, l'objet penche et s'enfonce (le sol cache ce qui est dessous)
          if (d) {
            pousse(7, 1.1);
            ctx.fx.nuage(monde(r, 0, 0.1, 0), o.ruine || 0x8a7a64, 0.7, 1.8, 0.55);
          }
          const e = lisse(k, 0.8);
          corps.rotation.z += e * 0.22;
          corps.rotation.x = -e * 0.1;
          corps.position.y = -e * haut * 0.6;
        }
      },
    };
  }

  // ======================================================================
  // Les objets, par lot
  // ======================================================================
  const LISTE = [];
  const ajouter = (lot, id, nom, texte, faire) => LISTE.push({ lot, id, nom, texte, faire });
  // chaque entrée commence par : const r = G(), c = G(); r.add(c);
  const base = () => {
    const r = G(),
      c = G();
    r.add(c);
    return [r, c];
  };

  // ---------- Textures dessinées ----------
  const texRayures = (a, b) =>
    dessin('ray' + a + b, (g, S) => {
      O.fond(g, S, a);
      g.fillStyle = b;
      for (let x = -S; x < S * 2; x += S / 3) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + S / 6, 0);
        g.lineTo(x + S / 6 + S / 2, S);
        g.lineTo(x + S / 2, S);
        g.fill();
      }
      O.taches(g, S, 10, '#3a3028', 2, 6, 0.35);
    });
  // grillage en losanges (transparent entre les fils)
  const texLosanges = dessin(
    'losanges',
    (g, S) => {
      g.clearRect(0, 0, S, S);
      g.strokeStyle = '#c8ccd0';
      g.lineWidth = 3;
      for (let i = -S; i < S * 2; i += S / 8) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + S, S);
        g.moveTo(i, S);
        g.lineTo(i + S, 0);
        g.stroke();
      }
    },
    256,
  );
  // grille carrée (cages, filet)
  const texGrille = (coul, n, ep) =>
    dessin(
      'grille' + coul + n,
      (g, S) => {
        g.clearRect(0, 0, S, S);
        g.strokeStyle = coul;
        g.lineWidth = ep;
        for (let i = 0; i <= S; i += S / n) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, S);
          g.moveTo(0, i);
          g.lineTo(S, i);
          g.stroke();
        }
      },
      256,
    );
  // tête de mort blanche sur fond de couleur (barils, panneaux)
  const texCrane = (fond, rep = 1) =>
    dessin('crane' + fond + rep, (g, S) => {
      O.fond(g, S, fond);
      O.taches(g, S, 16, '#000', 3, 12, 0.15);
      const w = S / rep;
      for (let i = 0; i < rep; i++) {
        const x = w * i + w / 2,
          y = S * 0.48,
          r = Math.min(w, S) * 0.2;
        g.fillStyle = '#efe8d8';
        g.save();
        g.translate(x, y + r * 1.15);
        [-1, 1].forEach(s => {
          g.save();
          g.rotate(s * 0.7);
          g.fillRect(-r * 1.5, -r * 0.13, r * 3, r * 0.26);
          g.restore();
        });
        g.restore();
        g.beginPath();
        g.arc(x, y, r, 0, 6.3);
        g.fill();
        g.fillRect(x - r * 0.55, y + r * 0.5, r * 1.1, r * 0.55);
        g.fillStyle = fond;
        g.beginPath();
        g.arc(x - r * 0.38, y, r * 0.26, 0, 6.3);
        g.arc(x + r * 0.38, y, r * 0.26, 0, 6.3);
        g.fill();
      }
    });
  const texCarreaux = (a, b) =>
    dessin('carreaux' + a + b, (g, S) => {
      O.fond(g, S, a);
      g.fillStyle = b;
      g.globalAlpha = 0.55;
      for (let i = 0; i < S; i += S / 6) {
        g.fillRect(i, 0, S / 16, S);
        g.fillRect(0, i, S, S / 16);
      }
      g.globalAlpha = 1;
    });
  // vitre fêlée
  const texVitre = dessin('vitre', (g, S) => {
    O.fond(g, S, '#5a7a84');
    g.fillStyle = 'rgba(220,240,245,.55)';
    g.beginPath();
    g.moveTo(S * 0.1, 0);
    g.lineTo(S * 0.35, 0);
    g.lineTo(S * 0.05, S * 0.6);
    g.fill();
    g.strokeStyle = 'rgba(240,250,250,.8)';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(S * 0.7, S * 0.4);
      const a = (i / 6) * 6.3;
      g.lineTo(S * 0.7 + Math.cos(a) * S * 0.4, S * 0.4 + Math.sin(a) * S * 0.4);
      g.stroke();
    }
  });

  // ---------- Pièces partagées ----------
  // planche clouée (dans un groupe dont le centre est l'extrémité gauche, pour la faire pendre)
  function planche(parent, x, y, z, long, rotZ, c = C.bois) {
    const g = G();
    g.position.set(x, y, z);
    g.rotation.z = rotZ;
    parent.add(g);
    P(BOITE, bois(c), g, [long / 2, 0, 0], [long, 0.12, 0.035]);
    P(CYL, C.acierC, g, [0.05, 0, 0.022], [0.016, 0.012, 0.016], [Math.PI / 2, 0, 0]);
    P(CYL, C.acierC, g, [long - 0.05, 0, 0.022], [0.016, 0.012, 0.016], [Math.PI / 2, 0, 0]);
    return g;
  }
  function roueAuto(parent, pos, r, l, aPlat = 1) {
    const g = G();
    g.position.set(...pos);
    parent.add(g);
    P(CYL, C.pneu, g, [0, 0, 0], [r, l, r * aPlat], [0, 0, Math.PI / 2]);
    P(CYL, C.acier, g, [0, 0, 0], [r * 0.5, l * 1.05, r * 0.5 * aPlat], [0, 0, Math.PI / 2]);
    return g;
  }
  // vieille berline vue de 3/4, ramenée à la case ; renvoie ses parties pour l'usure
  function voiture(parent, coul) {
    const v = { carrosserie: G(), cabine: G(), vitres: G(), vitresCassees: G() };
    parent.add(v.carrosserie);
    const k = v.carrosserie,
      tole = metal(coul, 0.55);
    P(BOITE, tole, k, [0, 0.26, 0], [0.62, 0.2, 1.08]);
    P(BOITE, tole, k, [0, 0.36, 0.36], [0.6, 0.06, 0.34], [-0.06, 0, 0]);
    P(BOITE, tole, k, [0, 0.36, -0.4], [0.6, 0.06, 0.26], [0.05, 0, 0]);
    P(BOITE, C.encre2, k, [0, 0.19, 0.55], [0.64, 0.08, 0.04]);
    P(BOITE, C.encre2, k, [0, 0.19, -0.55], [0.64, 0.08, 0.04]);
    P(BOITE, C.acierC, k, [0, 0.24, 0.56], [0.5, 0.03, 0.02]);
    // plaques, rétroviseurs, antenne, poignées et lignes des portières
    P(
      BOITE,
      dessin('plaque', (g, S) => {
        O.fond(g, S, '#e8e0c8');
        g.fillStyle = '#2a3a6a';
        g.fillRect(0, 0, S * 0.12, S);
        g.fillStyle = '#1a1612';
        g.font = 'bold ' + S * 0.42 + 'px monospace';
        g.textAlign = 'center';
        g.fillText('AB-13', S * 0.56, S * 0.66);
      }),
      k,
      [0, 0.19, 0.573],
      [0.16, 0.045, 0.006],
    );
    P(BOITE, '#e8e0c8', k, [0, 0.19, -0.573], [0.16, 0.045, 0.006]);
    [-1, 1].forEach(s => {
      P(BOITE, coul, k, [s * 0.33, 0.4, 0.17], [0.04, 0.03, 0.02]);
      P(BOITE, '#a8c8d0', k, [s * 0.35, 0.4, 0.165], [0.006, 0.026, 0.016]);
      P(BOITE, C.encre2, k, [s * 0.312, 0.3, 0.12], [0.004, 0.012, 0.05]);
      P(BOITE, C.encre2, k, [s * 0.312, 0.3, -0.18], [0.004, 0.012, 0.05]);
      P(BOITE, C.encre2, k, [s * 0.312, 0.26, -0.03], [0.004, 0.14, 0.006]);
    });
    P(CYL, C.encre, k, [0.24, 0.5, -0.46], [0.003, 0.22, 0.003], [0.3, 0, 0]);
    [-1, 1].forEach(s => {
      P(SPH, '#e8dca0', k, [s * 0.22, 0.29, 0.545], [0.05, 0.04, 0.015]);
      P(BOITE, C.rougeF, k, [s * 0.24, 0.29, -0.545], [0.08, 0.04, 0.012]);
      roueAuto(k, [s * 0.3, 0.12, 0.33], 0.12, 0.08, 0.8);
      roueAuto(k, [s * 0.3, 0.12, -0.33], 0.12, 0.08, 0.8);
      P(BOITE, C.encre2, k, [s * 0.312, 0.27, 0.02], [0.006, 0.012, 0.36]);
    });
    k.add(v.cabine);
    v.cabine.position.set(0, 0.36, -0.04);
    P(BOITE, tole, v.cabine, [0, 0.12, 0], [0.54, 0.035, 0.42]);
    [-1, 1].forEach(s => {
      P(BOITE, tole, v.cabine, [s * 0.25, 0.06, 0.2], [0.04, 0.12, 0.04], [0.35, 0, 0]);
      P(BOITE, tole, v.cabine, [s * 0.25, 0.06, -0.2], [0.04, 0.12, 0.04], [-0.3, 0, 0]);
    });
    P(BOITE, tole, v.cabine, [0.1, 0.143, 0.05], [0.18, 0.012, 0.12], [0.08, 0, 0.05]);
    v.cabine.add(v.vitres, v.vitresCassees);
    P(BOITE, texVitre, v.vitres, [0, 0.06, 0.21], [0.48, 0.12, 0.012], [0.35, 0, 0]);
    P(BOITE, texVitre, v.vitres, [0, 0.06, -0.21], [0.48, 0.12, 0.012], [-0.3, 0, 0]);
    [-1, 1].forEach(s => P(BOITE, texVitre, v.vitres, [s * 0.262, 0.06, 0], [0.012, 0.1, 0.36]));
    P(BOITE, C.encre, v.vitresCassees, [0, 0.06, 0.21], [0.48, 0.12, 0.012], [0.35, 0, 0]);
    [-1, 1].forEach(s => P(BOITE, C.encre, v.vitresCassees, [s * 0.262, 0.06, 0], [0.012, 0.1, 0.36]));
    for (let i = 0; i < 5; i++)
      P(
        ECLAT,
        C.verre,
        v.vitresCassees,
        [R(-0.2, 0.2), 0.02, R(0.18, 0.22)],
        [0.025, 0.04, 0.01],
        [R(0, 3), R(0, 3), 0],
      );
    v.vitresCassees.visible = false;
    // taches de rouille sur le capot
    P(SPH, '#6a3a22', k, [0.16, 0.392, 0.4], [0.05, 0.006, 0.035]);
    P(SPH, '#6a3a22', k, [-0.2, 0.296, -0.3], [0.035, 0.006, 0.05]);
    return v;
  }
  // sac de toile (muret de sacs, tranchée, bunker)
  function sac(parent, pos, rotY = 0, c = C.toile, s = 1) {
    const g = G();
    g.position.set(...pos);
    g.rotation.y = rotY;
    parent.add(g);
    P(SPH, toile(c), g, [0, 0, 0], [0.13 * s, 0.065 * s, 0.085 * s]);
    P(CYL, C.brun, g, [0.115 * s, 0, 0], [0.025 * s, 0.03 * s, 0.025 * s], [0, 0, Math.PI / 2]);
    return g;
  }
  const rivets = (parent, x0, x1, y, z, n, c = C.acierC) => {
    for (let i = 0; i < n; i++)
      P(SPH, c, parent, [x0 + ((x1 - x0) * i) / Math.max(1, n - 1), y, z], [0.012, 0.012, 0.008]);
  };
  // corbeille de brasero sur ses pieds, avec braises et flammes
  function corbeille(parent, pos, r = 0.2, h = 0.26) {
    const g = G();
    g.position.set(...pos);
    parent.add(g);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      P(
        CYL,
        C.encre,
        g,
        [Math.cos(a) * r * 0.75, 0.13, Math.sin(a) * r * 0.75],
        [0.015, 0.28, 0.015],
        [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      P(BOITE, C.encre2, g, [Math.cos(a) * r, 0.25 + h / 2, Math.sin(a) * r], [0.018, h, 0.018], [0, -a, 0]);
    }
    P(TORE(0.06), metal(C.encre2), g, [0, 0.27, 0], [r, r, r], [Math.PI / 2, 0, 0]);
    P(TORE(0.06), metal(C.encre2), g, [0, 0.25 + h, 0], [r * 1.02, r * 1.02, r], [Math.PI / 2, 0, 0]);
    P(CYL, C.encre, g, [0, 0.27, 0], [r * 0.95, 0.02, r * 0.95]);
    const braises = G();
    g.add(braises);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(CAILLOU, lum(i % 3 ? 0x8a2a10 : 0xff7a20));
      m.position.set(R(-r, r) * 0.7, 0.25 + h * 0.75 + R(0, 0.04), R(-r, r) * 0.7);
      m.scale.setScalar(R(0.03, 0.05));
      braises.add(m);
    }
    const f = flammes(g, [0, 0.25 + h * 0.85, 0], 0.95, 5, 0.12);
    return { g, f, braises, haut: 0.25 + h };
  }
  // tonneau peint (baril surprise, Grand Final)
  function baril(parent, pos, r, h, fond = C.rouge) {
    const g = G();
    g.position.set(...pos);
    parent.add(g);
    P(TONNEAU, texCrane(fond, 2), g, [0, 0, 0], [r, h, r]);
    [0.22, 0.78].forEach(y => P(TORE(0.08), C.encre2, g, [0, h * y, 0], [r * 1.03, r * 1.03, r], [Math.PI / 2, 0, 0]));
    P(CYL, C.encre2, g, [0, h, 0], [r * 0.9, 0.012, r * 0.9]);
    P(CYL, C.acierC, g, [r * 0.4, h + 0.012, 0], [0.03, 0.015, 0.03]);
    return g;
  }

  // ---------------- Défenses ----------------
  ajouter(
    'Défenses',
    'bar',
    'Planches clouées',
    'Trois planches clouées en X sur deux poteaux. Coup : la planche vibre ; abîmée, une planche pend ; en ruine, elle tombe.',
    ctx => {
      const [r, c] = base();
      const poteaux = [-1, 1].map(s => PG(BOITE, bois(C.boisF), c, [s * 0.46, 0.38, -0.03], [0.1, 0.76, 0.1]));
      poteaux.forEach(p => P(CONE4, bois(C.boisF), p, [0, 0.42, 0], [0.075, 0.08, 0.075], [0, Math.PI / 4, 0]));
      const p1 = planche(c, -0.53, 0.58, 0.04, 1.06, 0);
      const p2 = planche(c, -0.5, 0.2, 0.07, 1.12, 0.42, C.boisC);
      const p3 = planche(c, -0.5, 0.62, 0.1, 1.12, -0.42);
      const p4 = planche(c, -0.53, 0.14, 0.04, 1.06, 0, C.boisC);
      return objet(ctx, r, c, {
        haut: 0.7,
        debris: [C.bois, C.boisC],
        usure(n) {
          p2.rotation.z = n >= 1 ? -1.1 : 0.42;
          p3.visible = n < 2;
          p4.rotation.z = n >= 2 ? 0.25 : 0;
          poteaux[1].rotation.z = n >= 2 ? -0.12 : 0;
        },
        toucher(t, dt, k, d) {
          p1.position.y = 0.58 + Math.sin(k * 55) * 0.012 * Math.max(0, 1 - k * 2);
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'sand',
    'Mur de sacs',
    'Muret courbe de trois rangs de sacs de toile. Coup : un sac s’affaisse et du sable coule.',
    ctx => {
      const [r, c] = base();
      const sacs = [];
      const rangs = [
        [5, 0.07, 0],
        [4, 0.19, 0],
        [3, 0.31, 0],
      ];
      rangs.forEach(([n, y, dec], ri) => {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 0.23;
          const z = -0.12 * Math.pow(x / 0.5, 2) + ri * -0.015;
          const coul = (i + ri) % 3 === 0 ? '#c4b48c' : (i + ri) % 3 === 1 ? C.toile : '#b8a67c';
          sacs.push(sac(c, [x, y, z], -x * 0.35 + R(-0.06, 0.06), coul, ri === 1 ? 1.02 : 1));
        }
      });
      const tas = G();
      c.add(tas);
      P(DEMI, C.sable, tas, [0.15, 0, 0.22], [0.16, 0.06, 0.1]);
      tas.visible = false;
      const haut = sacs.slice(9);
      return objet(ctx, r, c, {
        haut: 0.38,
        debris: [C.sable],
        ruine: 0xc8b088,
        usure(n) {
          haut.forEach((s, i) => {
            s.visible = !(n >= 2 && i % 2 === 0);
            s.scale.y = n >= 1 && i === 1 ? 0.55 : 1;
          });
          tas.visible = n >= 1;
        },
        toucher(t, dt, k, d) {
          const s = haut[1];
          s.scale.y = 1 - lisse(k, 0.3) * 0.35;
          if (d) ctx.fx.jet(monde(s, 0, 0, 0.08), new THREE.Vector3(0, -0.2, 1), 0xc8b088, 14, 0.6, 0.018);
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'barrier',
    'Barrière de piste',
    'Tréteau rayé rouge et blanc, deux lampes orange qui clignotent la nuit.',
    ctx => {
      const [r, c] = base();
      const planchette = G();
      c.add(planchette);
      P(BOITE, texRayures('#efe8d8', C.rouge), planchette, [0, 0.5, 0], [1.08, 0.16, 0.04]);
      P(BOITE, texRayures('#efe8d8', C.rouge), planchette, [0, 0.26, 0], [1.0, 0.1, 0.035]);
      const pieds = [-1, 1].map(s => {
        const g = G();
        g.position.set(s * 0.42, 0, 0);
        c.add(g);
        [-1, 1].forEach(f => P(BOITE, bois('#d8d0c0'), g, [0, 0.29, f * 0.12], [0.05, 0.62, 0.04], [f * 0.42, 0, 0]));
        P(BOITE, C.encre2, g, [0, 0.03, 0], [0.08, 0.06, 0.34]);
        return g;
      });
      // catadioptres et pieds lestés de sacs
      [-0.18, 0.18].forEach(x =>
        P(CYL, '#e8a030', planchette, [x, 0.5, 0.022], [0.025, 0.006, 0.025], [Math.PI / 2, 0, 0]),
      );
      [-1, 1].forEach(s => sac(c, [s * 0.42, 0.04, 0.14], 0, '#b8a67c', 0.6));
      const lampes = [-1, 1].map(s => {
        P(CYL, C.encre, planchette, [s * 0.38, 0.62, 0], [0.04, 0.08, 0.04]);
        return lampe(planchette, [s * 0.38, 0.69, 0], 0xffa020, 0.045, 0.5, 0x6a4a20);
      });
      return objet(ctx, r, c, {
        haut: 0.7,
        debris: [C.rouge, '#efe8d8'],
        usure(n) {
          planchette.rotation.z = n === 1 ? 0.12 : n === 2 ? 0.5 : 0;
          planchette.position.y = n === 2 ? -0.22 : 0;
          pieds[1].rotation.z = n === 2 ? -1.2 : 0;
          pieds[1].position.y = n === 2 ? 0.06 : 0;
        },
        anim(t, dt, act, k, d, nuit) {
          lampes.forEach((l, i) => l.regler(nuit ? (Math.sin(t * 6 + i * Math.PI) > 0 ? 1 : 0.1) : 0));
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'modwall',
    'Mur de portières',
    'Portières de couleurs différentes soudées, un rétroviseur qui dépasse. Coup : une portière s’entrouvre et claque.',
    ctx => {
      const [r, c] = base();
      const couls = [C.rouge, '#3a6a98', C.creme2, '#5a7a48'];
      const portes = couls.map((coul, i) => {
        const g = G();
        const x = -0.42 + i * 0.28;
        g.position.set(x - 0.13, 0, (i % 2) * 0.03);
        g.rotation.y = R(-0.06, 0.06);
        c.add(g);
        const tole = metal(coul, 0.5);
        P(BOITE, tole, g, [0.14, 0.27, 0], [0.3, 0.42, 0.04]);
        P(BOITE, i === 2 ? C.encre : texVitre, g, [0.14, 0.58, 0], [0.26, 0.2, 0.02]);
        P(BOITE, tole, g, [0.14, 0.69, 0], [0.3, 0.025, 0.045]);
        [0.015, 0.275].forEach(xx => P(BOITE, tole, g, [xx, 0.58, 0], [0.025, 0.22, 0.045]));
        P(BOITE, C.acierC, g, [0.24, 0.4, 0.028], [0.07, 0.02, 0.015]);
        P(BOITE, C.encre2, g, [0.14, 0.18, 0.024], [0.26, 0.012, 0.01]);
        return g;
      });
      // soudures et étais
      for (let i = 1; i < 4; i++) P(BOITE, '#d8a040', c, [-0.42 + i * 0.28 - 0.14, 0.4, 0.04], [0.02, 0.5, 0.02]);
      [-1, 1].forEach(s => P(BOITE, bois(C.boisF), c, [s * 0.35, 0.3, -0.2], [0.05, 0.05, 0.5], [0.8, 0, 0]));
      // rétroviseur
      P(BOITE, C.encre, portes[1], [0.3, 0.5, 0.06], [0.04, 0.02, 0.06]);
      P(BOITE, '#a8c8d0', portes[1], [0.34, 0.52, 0.1], [0.08, 0.05, 0.02]);
      const roue = roueAuto(c, [0.4, 0.1, 0.18], 0.1, 0.07, 1);
      roue.rotation.y = 0.4;
      roue.visible = false;
      return objet(ctx, r, c, {
        haut: 0.7,
        debris: [C.acierC, C.rouge, C.verre],
        usure(n) {
          portes[3].rotation.z = n >= 1 ? -0.1 : 0;
          portes[0].rotation.x = n >= 2 ? 0.9 : 0;
          portes[0].position.y = n >= 2 ? -0.05 : 0;
          roue.visible = n >= 2;
        },
        toucher(t, dt, k, d) {
          portes[2].rotation.y = Math.sin(lisse(k, 0.25) * Math.PI) * -0.5;
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'palis',
    'Pieux taillés',
    'Cinq pieux pointus penchés vers l’extérieur, liés par une corde. Chaque zombie qui frappe se blesse.',
    ctx => {
      const [r, c] = base();
      P(BOITE, bois(C.boisF), c, [0, 0.05, -0.12], [1.1, 0.1, 0.1]);
      const pieux = [];
      for (let i = 0; i < 5; i++) {
        const g = G();
        g.position.set(-0.44 + i * 0.22, 0, -0.12);
        g.rotation.x = 0.42 + R(-0.05, 0.05);
        g.rotation.z = R(-0.06, 0.06);
        c.add(g);
        const h = 0.7 + R(-0.06, 0.06);
        P(CYL6, bois(i % 2 ? C.bois : C.boisC), g, [0, h / 2, 0], [0.05, h, 0.05]);
        const pointe = G();
        pointe.position.y = h;
        g.add(pointe);
        P(CONE, bois('#c8a070'), pointe, [0, 0.07, 0], [0.05, 0.14, 0.05]);
        P(TORE(0.25), C.brun, g, [0, 0.42, 0], [0.058, 0.058, 0.058], [Math.PI / 2, 0, 0]);
        pieux.push({ g, pointe });
      }
      // corde qui relie les pieux
      P(BOITE, C.brun, c, [0, 0.39, 0.05], [0.9, 0.018, 0.018]);
      return objet(ctx, r, c, {
        haut: 0.7,
        debris: [C.bois, '#c8a070'],
        usure(n) {
          pieux[1].g.rotation.x = n >= 1 ? 0.9 : 0.42;
          pieux[3].pointe.visible = n < 2;
          pieux[4].g.rotation.z = n >= 2 ? -0.5 : 0;
        },
        agir(t, dt, k, d) {
          // un zombie s'empale : le pieux touché vibre, éclats rouges
          const p = pieux[2].g;
          p.rotation.z = Math.sin(k * 40) * 0.05 * Math.max(0, 1 - (k % 1.2) * 2);
          if (d || Math.floor((k - dt) / 1.2) !== Math.floor(k / 1.2))
            ctx.fx.jet(monde(pieux[2].pointe), new THREE.Vector3(0, 0.3, 1), 0x8a1a10, 8, 1.2, 0.02);
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'tire',
    'Pneus peints',
    'Pile de pneus aux bandes de peinture vive. En tombant, les pneus roulent et laissent une flaque d’essence.',
    ctx => {
      const [r, c] = base();
      const couls = [C.jaune, C.rouge, '#5a8ad0', C.creme, C.orange];
      const pneus = [];
      const place = [
        [0, 0.06, 0],
        [0.03, 0.17, 0.02],
        [-0.02, 0.28, -0.01],
        [0.02, 0.39, 0.01],
        [-0.27, 0.06, 0.27],
      ];
      place.forEach((p, i) => {
        const g = G();
        g.position.set(...p);
        g.rotation.y = R(0, 3);
        c.add(g);
        P(TORE(0.55), C.pneu, g, [0, 0, 0], [0.2, 0.2, 0.1], [Math.PI / 2, 0, 0]);
        P(TORE(0.2), couls[i], g, [0, 0.045, 0], [0.2, 0.2, 0.06], [Math.PI / 2, 0, 0]);
        P(CYL, '#1a1816', g, [0, -0.02, 0], [0.095, 0.02, 0.095]);
        pneus.push(g);
      });
      pneus[4].rotation.z = 0;
      const flaque = G();
      c.add(flaque);
      tache(flaque, [0.12, 0.006, 0.12], 0.32, 0x1a1a24, 0.75, 0.8);
      tache(flaque, [0.05, 0.008, 0.08], 0.14, 0x6a5aa0, 0.35, 0.6);
      flaque.visible = false;
      const depart = pneus.map(p => p.position.clone());
      let roule = null;
      return objet(ctx, r, c, {
        haut: 0.55,
        debris: [C.pneu],
        usure(n) {
          pneus[3].position.x = n >= 1 ? 0.16 : depart[3].x;
          pneus[3].rotation.z = n >= 1 ? 0.25 : 0;
          pneus[3].visible = n < 2;
          pneus[2].position.x = n >= 2 ? -0.1 : depart[2].x;
        },
        mourir(t, dt, k, d) {
          if (d) {
            roule = pneus.slice(1, 4).map((p, i) => ({ p, a: -0.8 + i * 0.9 }));
            ctx.fx.nuage(monde(r, 0, 0.1, 0), 0x6a6460, 0.5, 1.2);
          }
          flaque.visible = true;
          flaque.scale.setScalar(Math.min(1, k * 1.5));
          roule.forEach(({ p, a }, i) => {
            const e = Math.min(1, k * 1.2);
            p.position.set(
              depart[i + 1].x + Math.cos(a) * e * 0.4,
              Math.max(0.12, depart[i + 1].y - e * 0.8),
              depart[i + 1].z + Math.sin(a) * e * 0.4 + 0.1,
            );
            p.rotation.x = Math.min(1, k * 3) * (Math.PI / 2);
          });
          return true;
        },
        anim(t, dt, act, k, d) {
          if (act !== 'mourir' && roule) {
            roule = null;
            pneus.forEach((p, i) => {
              p.position.copy(depart[i]);
              p.rotation.x = 0;
            });
            flaque.visible = false;
          }
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'fen',
    'Grillage électrifié',
    'Grillage en losanges entre deux poteaux, isolateurs jaunes, panneau de danger. Coup : arc électrique et étincelles.',
    ctx => {
      const [r, c] = base();
      const grillage = G();
      c.add(grillage);
      ajoure(new THREE.PlaneGeometry(1, 1), texLosanges, grillage, [0, 0.4, 0], [1.02, 0.66, 1]);
      P(CYL, C.acierC, grillage, [0, 0.74, 0], [0.01, 1.02, 0.01], [0, 0, Math.PI / 2]);
      P(CYL, C.acierC, grillage, [0, 0.07, 0], [0.01, 1.02, 0.01], [0, 0, Math.PI / 2]);
      const poteaux = [-1, 1].map(s => {
        const g = G();
        g.position.set(s * 0.52, 0, 0);
        c.add(g);
        P(CYL, metal(C.acier), g, [0, 0.42, 0], [0.025, 0.84, 0.025]);
        [0.2, 0.45, 0.7].forEach(y => P(CYL, C.jaune, g, [0, y, 0.03], [0.018, 0.04, 0.018], [Math.PI / 2, 0, 0]));
        P(BOITE, C.encre2, g, [0, 0.02, 0], [0.1, 0.04, 0.1]);
        return g;
      });
      // fils électriques tendus sur les isolateurs
      [0.2, 0.45, 0.7].forEach(y => P(CYL, '#d8a040', c, [0, y, 0.05], [0.004, 1.04, 0.004], [0, 0, Math.PI / 2]));
      const panneau = G();
      panneau.position.set(0.18, 0.42, 0.02);
      c.add(panneau);
      P(
        BOITE,
        dessin('danger', (g, S) => {
          O.fond(g, S, C.jaune);
          g.fillStyle = '#1a1612';
          g.beginPath();
          g.moveTo(S * 0.55, S * 0.12);
          g.lineTo(S * 0.3, S * 0.55);
          g.lineTo(S * 0.5, S * 0.55);
          g.lineTo(S * 0.4, S * 0.9);
          g.lineTo(S * 0.72, S * 0.42);
          g.lineTo(S * 0.52, S * 0.42);
          g.closePath();
          g.fill();
          g.lineWidth = 8;
          g.strokeStyle = '#1a1612';
          g.strokeRect(4, 4, S - 8, S - 8);
        }),
        panneau,
        [0, 0, 0],
        [0.16, 0.16, 0.012],
      );
      const lueur = halo(c, [0, 0.45, 0.05], 0x9ad8ff, 1.4);
      lueur.material.opacity = 0;
      const etincelle = rythme(0.13);
      const arc = () => {
        const y = [0.2, 0.45, 0.7][Math.floor(R(0, 3))],
          x = R(-0.4, 0.3);
        ctx.fx.eclair(monde(c, x, y, 0.05), monde(c, x + R(0.1, 0.3), R(0.1, 0.7), 0.05));
        ctx.fx.etincelles(monde(c, x, y, 0.08), 5, 0xbfe8ff);
        lueur.material.opacity = 0.9;
      };
      return objet(ctx, r, c, {
        haut: 0.75,
        debris: [C.acierC],
        usure(n) {
          grillage.rotation.x = n >= 1 ? 0.1 : 0;
          grillage.position.y = n >= 2 ? -0.12 : 0;
          grillage.rotation.z = n >= 2 ? 0.16 : 0;
          poteaux[1].rotation.z = n >= 2 ? 0.3 : 0;
          panneau.rotation.z = n >= 1 ? 0.6 : 0;
        },
        anim(t, dt, act, k, d, nuit) {
          lueur.material.opacity *= 0.82;
          if (nuit && act === 'viser' && Math.random() < dt * 0.6) arc();
        },
        agir(t, dt, k, d) {
          secouer(c, (k % 0.75) * 1.4, 0.4);
          if (etincelle(dt) && Math.random() < 0.5) arc();
          return true;
        },
        toucher(t, dt, k, d) {
          if (d) for (let i = 0; i < 3; i++) arc();
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'gate',
    'Grille cadenassée',
    'Grille à barreaux, chaîne enroulée et gros cadenas. Elle se répare : la chaîne se resserre.',
    ctx => {
      const [r, c] = base();
      const cadre = metal('#4a4e54', 0.5);
      [-1, 1].forEach(s => P(BOITE, cadre, c, [s * 0.52, 0.42, 0], [0.06, 0.84, 0.06]));
      [0.08, 0.5, 0.8].forEach(y => P(BOITE, cadre, c, [0, y, 0], [1.02, 0.04, 0.04]));
      const barreaux = [];
      for (let i = 0; i < 9; i++) {
        const x = -0.4 + i * 0.1;
        const g = G();
        g.position.set(x, 0, 0);
        c.add(g);
        P(CYL, cadre, g, [0, 0.44, 0], [0.013, 0.82, 0.013]);
        P(CONE, cadre, g, [0, 0.89, 0], [0.025, 0.07, 0.025]);
        barreaux.push(g);
      }
      // chaîne en anneaux alternés en diagonale, cadenas au centre
      const chaine = G();
      c.add(chaine);
      for (let i = 0; i < 14; i++) {
        const k = i / 13;
        P(
          TORE(0.28),
          metal('#8a8e94'),
          chaine,
          [-0.36 + k * 0.72, 0.62 - k * 0.32 + Math.sin(k * 6) * 0.01, 0.05],
          [0.032, 0.022, 0.032],
          [i % 2 ? 0 : Math.PI / 2, 0, 0.42],
        );
      }
      const cadenas = G();
      cadenas.position.set(0.02, 0.43, 0.08);
      c.add(cadenas);
      P(BOITE, metal('#c8a040', 0.2), cadenas, [0, 0, 0], [0.11, 0.1, 0.04]);
      P(TORE(0.18, Math.PI), C.acierC, cadenas, [0, 0.05, 0], [0.04, 0.05, 0.04]);
      P(CYL, C.encre, cadenas, [0, -0.01, 0.022], [0.01, 0.006, 0.01], [Math.PI / 2, 0, 0]);
      return objet(ctx, r, c, {
        haut: 0.85,
        debris: [C.acierC],
        usure(n) {
          barreaux[3].rotation.z = n >= 1 ? 0.12 : 0;
          barreaux[4].rotation.z = n >= 1 ? -0.1 : 0;
          barreaux[6].rotation.x = n >= 2 ? 0.35 : 0;
          c.userData.base = [n >= 2 ? 0.08 : 0, 0, 0];
          chaine.position.y = n >= 2 ? -0.04 : 0;
        },
        agir(t, dt, k, d) {
          // se répare : la chaîne se resserre d'un coup, petit éclat sur le cadenas
          const e = k % 1.6;
          cadenas.position.y = 0.43 + Math.max(0, Math.sin(Math.min(1, e / 0.35) * Math.PI)) * 0.04;
          chaine.scale.x = 1 - Math.max(0, Math.sin(Math.min(1, e / 0.35) * Math.PI)) * 0.04;
          if (Math.floor((k - dt) / 1.6) !== Math.floor(k / 1.6) || d)
            ctx.fx.eclat(monde(cadenas, 0, 0, 0.04), 0xfff0c0, 0.35, 0.4);
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'gabion',
    'Cages à cailloux',
    'Deux cages grillagées remplies de pierres. Un Sapeur fait sauter des pierres, mais la cage tient.',
    ctx => {
      const [r, c] = base();
      const pierres = [];
      const cages = [-1, 1].map(s => {
        const g = G();
        g.position.set(s * 0.27, 0, 0);
        c.add(g);
        for (let i = 0; i < 26; i++) {
          const p = PG(
            CAILLOU,
            roche(i % 3 ? C.pierre : '#a49a8a'),
            g,
            [R(-0.2, 0.2), R(0.06, 0.58), R(-0.17, 0.17)],
            [R(0.06, 0.09), R(0.05, 0.08), R(0.06, 0.09)],
            [R(0, 3), R(0, 3), R(0, 3)],
          );
          pierres.push(p);
        }
        ajoure(BOITE, texGrille('#c8ccd0', 6, 4), g, [0, 0.33, 0], [0.5, 0.64, 0.44]);
        [-1, 1].forEach(a =>
          [-1, 1].forEach(b => P(BOITE, metal(C.acier), g, [a * 0.25, 0.33, b * 0.22], [0.015, 0.66, 0.015])),
        );
        // cadre seulement : vu du dessus, on voit les pierres
        [0.01, 0.65].forEach(y =>
          [-1, 1].forEach(s2 => {
            P(BOITE, metal(C.acier), g, [0, y, s2 * 0.22], [0.51, 0.015, 0.015]);
            P(BOITE, metal(C.acier), g, [s2 * 0.25, y, 0], [0.015, 0.015, 0.45]);
          }),
        );
        return g;
      });
      const hauts = pierres.filter(p => p.position.y > 0.45);
      return objet(ctx, r, c, {
        haut: 0.66,
        debris: [C.pierre],
        ruine: 0x8c8880,
        usure(n) {
          hauts.forEach((p, i) => (p.visible = !(n >= 1 && i % 3 === 0) && !(n >= 2 && i % 3 === 1)));
          cages[1].rotation.z = n >= 2 ? -0.08 : 0;
          cages[1].scale.y = n >= 2 ? 0.9 : 1;
        },
        toucher(t, dt, k, d) {
          if (d) ctx.fx.debris(monde(c, R(-0.2, 0.2), 0.5, 0.2), C.pierre, 6, 1, 0.05);
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'door',
    'Porte de chambre forte',
    'Porte ronde en acier dans son cadre, volant à rayons. Coup : la porte résonne et le volant tourne d’un cran.',
    ctx => {
      const [r, c] = base();
      const beton = roche(C.beton);
      P(BOITE, beton, c, [0, 0.45, -0.06], [1.08, 0.9, 0.16]);
      P(BOITE, beton, c, [0, 0.03, 0.05], [1.12, 0.06, 0.32]);
      // charnières
      [0.3, 0.6].forEach(y => P(CYL, metal(C.acier), c, [-0.38, y, 0.06], [0.03, 0.1, 0.03]));
      const porte = G();
      porte.position.set(-0.36, 0.46, 0.04);
      c.add(porte);
      const battant = G();
      battant.position.x = 0.36;
      porte.add(battant);
      P(CYL, metal('#7a8088', 0.15), battant, [0, 0, 0], [0.36, 0.1, 0.36], [Math.PI / 2, 0, 0]);
      P(TORE(0.08), metal('#9aa0a8', 0.1), battant, [0, 0, 0.05], [0.33, 0.33, 0.3]);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        P(SPH, C.acierC, battant, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.055], [0.016, 0.016, 0.01]);
      }
      const volant = G();
      volant.position.z = 0.1;
      battant.add(volant);
      P(CYL, C.acierC, volant, [0, 0, -0.02], [0.05, 0.06, 0.05], [Math.PI / 2, 0, 0]);
      P(TORE(0.12), metal('#c8ccd0', 0.05), volant, [0, 0, 0.02], [0.17, 0.17, 0.17]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        P(
          CYL,
          C.acierC,
          volant,
          [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.02],
          [0.012, 0.17, 0.012],
          [0, 0, a + Math.PI / 2],
        );
        P(SPH, C.rouge, volant, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.02], [0.025, 0.025, 0.025]);
      }
      const bosses = G();
      battant.add(bosses);
      [
        [0.12, 0.1],
        [-0.15, -0.12],
        [0.05, -0.2],
      ].forEach(([x, y]) => P(SPH, '#4a4e54', bosses, [x, y, 0.05], [0.04, 0.04, 0.008]));
      bosses.visible = false;
      let cran = 0;
      return objet(ctx, r, c, {
        haut: 0.9,
        fort: 0.4,
        debris: [C.beton, C.acierC],
        ruine: 0xa39e92,
        usure(n) {
          bosses.visible = n >= 1;
          porte.rotation.y = n >= 2 ? -0.45 : 0;
        },
        anim(t, dt, act, k) {
          volant.rotation.z += (cran - volant.rotation.z) * Math.min(1, dt * 10);
        },
        toucher(t, dt, k, d) {
          if (d) {
            cran += Math.PI / 5;
            ctx.fx.anneau(monde(battant, 0, 0, 0.1), avantDe(c), 0xc8ccd0, 0.5);
          }
          battant.scale.setScalar(1 + Math.sin(k * 50) * 0.02 * Math.max(0, 1 - k * 2.5));
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'car',
    'Vieille guimbarde',
    'Carcasse de berline rouillée, toit cabossé, pneus à plat. Coup : éclats de vitre ; en ruine, toit enfoncé et fumée.',
    ctx => {
      const [r, c] = base();
      const v = voiture(c, '#8aa0a8');
      c.rotation.y = 0;
      let fumee = 0,
        niveau = 0;
      return objet(ctx, r, c, {
        haut: 0.55,
        fort: 0.6,
        debris: [C.verre, '#8aa0a8'],
        usure(n) {
          niveau = n;
          v.vitres.visible = n < 1;
          v.vitresCassees.visible = n >= 1;
          v.cabine.scale.y = n >= 2 ? 0.55 : 1;
          v.cabine.rotation.z = n >= 2 ? 0.08 : 0;
        },
        anim(t, dt, act) {
          if (niveau >= 2 && act !== 'mourir' && (fumee -= dt) < 0) {
            fumee = 0.25;
            ctx.fx.fumee(monde(c, 0, 0.42, 0.38), 0x3a3632, 0.16, 0.5);
          }
        },
        toucher(t, dt, k, d) {
          if (d) ctx.fx.debris(monde(c, 0, 0.45, 0.2), C.verre, 8, 0.8, 0.025);
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'bunker',
    'Bunker de jardin',
    'Abri de jardin blindé de plaques boulonnées, meurtrière d’où sort un canon. Tire sur les zombies au contact.',
    ctx => {
      const [r, c] = base();
      const planches = bois('#7a6a4a');
      P(BOITE, planches, c, [0, 0.3, -0.05], [0.8, 0.6, 0.66]);
      // toit à deux pans
      [-1, 1].forEach(s =>
        P(BOITE, metal('#5a5e64', 0.6), c, [s * 0.22, 0.7, -0.05], [0.5, 0.04, 0.78], [0, 0, s * -0.5]),
      );
      P(BOITE, planches, c, [0, 0.66, 0.28], [0.72, 0.1, 0.02]);
      // plaques de blindage rivetées
      const plaques = [
        [-0.22, 0.3, '#6a6e74'],
        [0.2, 0.42, '#5a6064'],
        [0.18, 0.15, '#787c80'],
      ];
      plaques.forEach(([x, y, col]) => {
        P(BOITE, metal(col, 0.6), c, [x, y, 0.285], [0.34, 0.22, 0.03]);
        rivets(c, x - 0.14, x + 0.14, y + 0.08, 0.305, 4);
        rivets(c, x - 0.14, x + 0.14, y - 0.08, 0.305, 4);
      });
      P(BOITE, C.encre, c, [0, 0.47, 0.3], [0.32, 0.06, 0.02]);
      // sacs à la base
      for (let i = 0; i < 4; i++) sac(c, [-0.33 + i * 0.22, 0.05, 0.36], 0, i % 2 ? C.toile : '#b8a67c', 0.85);
      const canon = G();
      canon.position.set(0, 0.47, 0.3);
      c.add(canon);
      P(CYL, metal(C.encre2), canon, [0, 0, 0.1], [0.025, 0.2, 0.025], [Math.PI / 2, 0, 0]);
      P(CYL, C.encre, canon, [0, 0, 0.2], [0.032, 0.03, 0.032], [Math.PI / 2, 0, 0]);
      const flash = new THREE.Mesh(SPH, lum(0xffc050));
      flash.position.set(0, 0, 0.27);
      flash.scale.set(0.05, 0.05, 0.1);
      flash.visible = false;
      canon.add(flash);
      const tir = rythme(0.5);
      let f = 0;
      return objet(ctx, r, c, {
        haut: 0.75,
        fort: 0.5,
        debris: [C.acier, '#7a6a4a'],
        usure(n) {
          canon.rotation.z = n >= 2 ? 0.6 : 0;
          canon.rotation.x = n >= 1 ? 0.12 : 0;
        },
        anim(t, dt) {
          f -= dt;
          flash.visible = f > 0;
          canon.position.z = 0.3 - Math.max(0, f) * 0.6;
        },
        agir(t, dt, k, d) {
          if (tir(dt)) {
            f = 0.07;
            ctx.fx.balle(monde(canon, 0, 0, 0.3), avantDe(canon), 14);
            ctx.fx.fumee(monde(canon, 0, 0, 0.3), 0x9a968c, 0.1, 0.3);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'brasero',
    'Brasero forain',
    'Corbeille de fer sur ses pieds, flammes et braises. Tous les deux tours, une gerbe de feu brûle les zombies collés à lui.',
    ctx => {
      const [r, c] = base();
      const b = corbeille(c, [0, 0, 0], 0.22, 0.3);
      // tas de bois à côté, et quelques ampoules foraines
      for (let i = 0; i < 3; i++)
        P(
          CYL6,
          bois(C.bois),
          c,
          [0.36, 0.04 + i * 0.05, 0.25 - i * 0.02],
          [0.03, 0.3, 0.03],
          [0, 0.3 * i, Math.PI / 2],
        );
      let force = 1;
      return objet(ctx, r, c, {
        haut: 0.6,
        debris: [C.encre2, 0xff7a20],
        ruine: 0x4a4440,
        usure(n) {
          b.g.rotation.z = n >= 1 ? 0.08 : 0;
          b.g.rotation.x = n >= 2 ? 0.25 : 0;
          force = n >= 2 ? 0.45 : n >= 1 ? 0.75 : 1;
        },
        anim(t, dt, act, k, d, nuit) {
          const surge = act === 'agir' ? 1 + Math.max(0, Math.sin(((k % 1.4) / 1.4) * Math.PI * 2)) * 1.3 : 1;
          b.f.maj(t, act === 'mourir' ? Math.max(0, 1 - k) : force * surge * (nuit ? 1.15 : 1));
          if (Math.random() < dt * 4) ctx.fx.etincelles(monde(b.g, 0, b.haut + 0.1, 0), 1, 0xffa040);
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 1.4) !== Math.floor(k / 1.4))
            ctx.fx.etincelles(monde(b.g, 0, b.haut + 0.1, 0), 14, 0xff8a30);
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'fortin',
    'Voiture-fortin',
    'La guimbarde et le bunker soudés : plaques boulonnées sur la carrosserie, tourelle sur le toit. Frappe les zombies au contact.',
    ctx => {
      const [r, c] = base();
      const v = voiture(c, '#7a8a6a');
      v.vitres.visible = false;
      // plaques sur les vitres et les flancs
      [-1, 1].forEach(s => {
        P(BOITE, metal('#5a5e64', 0.5), v.cabine, [s * 0.27, 0.06, 0], [0.02, 0.12, 0.38]);
        P(BOITE, metal('#6a6e74', 0.5), v.carrosserie, [s * 0.325, 0.25, 0.1], [0.02, 0.14, 0.5]);
      });
      P(BOITE, metal('#5a5e64', 0.5), v.cabine, [0, 0.06, 0.21], [0.5, 0.13, 0.02], [0.35, 0, 0]);
      P(BOITE, C.encre, v.cabine, [0, 0.07, 0.235], [0.26, 0.03, 0.01], [0.35, 0, 0]);
      // pare-buffle soudé
      P(BOITE, metal(C.encre2), v.carrosserie, [0, 0.2, 0.58], [0.6, 0.04, 0.04]);
      [-0.2, 0, 0.2].forEach(x => P(BOITE, metal(C.encre2), v.carrosserie, [x, 0.22, 0.585], [0.03, 0.14, 0.03]));
      const tourelle = G();
      tourelle.position.set(0, 0.52, -0.05);
      c.add(tourelle);
      P(CYL, metal('#5a6064', 0.5), tourelle, [0, 0.06, 0], [0.16, 0.12, 0.16]);
      P(CYL, metal('#6a6e74', 0.5), tourelle, [0, 0.13, 0], [0.12, 0.03, 0.12]);
      rivets(tourelle, -0.1, 0.1, 0.06, 0.16, 5);
      const canon = G();
      canon.position.set(0, 0.07, 0.15);
      tourelle.add(canon);
      P(CYL, metal(C.encre2), canon, [0, 0, 0.1], [0.025, 0.22, 0.025], [Math.PI / 2, 0, 0]);
      const tir = rythme(0.6);
      let f = 0;
      return objet(ctx, r, c, {
        haut: 0.7,
        fort: 0.4,
        debris: [C.acier, '#7a8a6a'],
        usure(n) {
          v.cabine.scale.y = n >= 2 ? 0.7 : 1;
          tourelle.rotation.z = n >= 2 ? 0.2 : 0;
          canon.rotation.x = n >= 1 ? 0.15 : 0;
        },
        anim(t, dt, act) {
          f -= dt;
          canon.position.z = 0.15 - Math.max(0, f) * 0.5;
          tourelle.rotation.y = act === 'viser' || act === 'agir' ? Math.sin(t * 0.8) * 0.6 : 0;
        },
        agir(t, dt, k, d) {
          if (tir(dt)) {
            f = 0.08;
            const bout = monde(canon, 0, 0, 0.22);
            ctx.fx.balle(bout, avantDe(canon), 14);
            ctx.fx.eclat(bout, 0xffc050, 0.3, 0.1);
            ctx.fx.fumee(bout, 0x9a968c, 0.1, 0.3);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'fourgon',
    'Le Fourgon de fer',
    'Fourgon blindé gris avec pare-buffle, posé dans l’axe de la route. Phares allumés la nuit ; coup : un phare grésille.',
    ctx => {
      const [r, c] = base();
      const tole = metal('#6a7078', 0.4);
      P(BOITE, tole, c, [0, 0.36, -0.12], [0.6, 0.5, 0.78]);
      P(BOITE, tole, c, [0, 0.26, 0.37], [0.58, 0.3, 0.26]);
      P(BOITE, tole, c, [0, 0.47, 0.3], [0.56, 0.18, 0.14], [-0.35, 0, 0]);
      P(BOITE, C.encre, c, [0, 0.48, 0.37], [0.46, 0.05, 0.02], [-0.35, 0, 0]);
      // fentes de tir et rivets sur les flancs
      [-1, 1].forEach(s => {
        P(BOITE, C.encre, c, [s * 0.302, 0.48, -0.12], [0.01, 0.04, 0.3]);
        for (let i = 0; i < 5; i++) P(SPH, C.acierC, c, [s * 0.302, 0.6, -0.44 + i * 0.16], [0.008, 0.012, 0.012]);
        roueAuto(c, [s * 0.3, 0.12, 0.33], 0.12, 0.08);
        roueAuto(c, [s * 0.3, 0.12, -0.36], 0.12, 0.08);
      });
      // trappe et projecteur sur le toit
      P(BOITE, metal('#5a6068', 0.3), c, [0, 0.62, -0.2], [0.24, 0.025, 0.24]);
      P(CYL, metal('#5a6068', 0.3), c, [0, 0.645, -0.2], [0.03, 0.02, 0.03]);
      P(BOITE, C.encre2, c, [0.18, 0.63, 0.05], [0.08, 0.03, 0.06]);
      P(
        BOITE,
        dessin('blinde', (g, S) => {
          O.fond(g, S, '#3a6a3a');
          g.fillStyle = '#efe8d8';
          g.font = 'bold ' + S * 0.3 + 'px sans-serif';
          g.textAlign = 'center';
          g.fillText('FER', S / 2, S * 0.62);
        }),
        c,
        [0, 0.36, -0.512],
        [0.3, 0.18, 0.012],
      );
      // pare-buffle
      const buffle = metal(C.encre2, 0.2);
      P(BOITE, buffle, c, [0, 0.16, 0.54], [0.62, 0.04, 0.04]);
      P(BOITE, buffle, c, [0, 0.3, 0.54], [0.5, 0.035, 0.035]);
      [-0.24, -0.08, 0.08, 0.24].forEach(x => P(BOITE, buffle, c, [x, 0.23, 0.545], [0.03, 0.18, 0.03]));
      const phares = [-1, 1].map(s => lampe(c, [s * 0.2, 0.3, 0.505], 0xfff0b0, 0.04, 0.45, 0x5a5850));
      const cones = [-1, 1].map(s => {
        const g = G();
        g.position.set(s * 0.2, 0.3, 0.52);
        g.rotation.x = 0.25;
        c.add(g);
        return faisceau(g, 0.9, 0.22, 0xfff0b0, 0.1);
      });
      let gresille = 0;
      return objet(ctx, r, c, {
        haut: 0.65,
        fort: 0.4,
        debris: [C.acierC],
        anim(t, dt, act, k, d, nuit) {
          gresille -= dt;
          const panne = gresille > 0 ? (Math.random() < 0.5 ? 0 : 0.6) : 1;
          phares.forEach((p, i) => p.regler(nuit ? (i === 1 ? panne : 1) : 0));
          cones.forEach((m, i) => (m.visible = nuit && (i !== 1 || panne > 0.5)));
        },
        toucher(t, dt, k, d) {
          if (d) {
            gresille = 1.2;
            ctx.fx.etincelles(monde(c, 0.2, 0.3, 0.52), 6);
          }
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'express',
    'L’Express de minuit',
    'Avant de locomotive noire, chasse-pierres rouge, cheminée qui fume. Frappe au contact : jet de vapeur.',
    ctx => {
      const [r, c] = base();
      const noir = metal('#2e2c2a', 0.25);
      // rails sous la locomotive
      [-1, 1].forEach(s => P(BOITE, C.acierC, r, [s * 0.2, 0.015, 0], [0.03, 0.03, 1.18]));
      for (let i = 0; i < 6; i++) P(BOITE, bois(C.boisF), r, [0, 0.005, -0.5 + i * 0.2], [0.56, 0.02, 0.08]);
      P(CYL, noir, c, [0, 0.38, 0.05], [0.2, 0.72, 0.2], [Math.PI / 2, 0, 0]);
      P(CYL, noir, c, [0, 0.38, 0.42], [0.21, 0.03, 0.21], [Math.PI / 2, 0, 0]);
      P(CYL, metal('#4a4642'), c, [0, 0.38, 0.44], [0.13, 0.02, 0.13], [Math.PI / 2, 0, 0]);
      P(SPH, C.acierC, c, [0, 0.38, 0.455], [0.025, 0.025, 0.01]);
      [0.18, -0.1].forEach(z => P(TORE(0.1), '#c8a040', c, [0, 0.38, z], [0.205, 0.205, 0.205]));
      P(BOITE, noir, c, [0, 0.2, 0.0], [0.5, 0.06, 0.95]);
      // cabine à l'arrière
      P(BOITE, noir, c, [0, 0.48, -0.42], [0.5, 0.5, 0.3]);
      P(BOITE, C.rouge, c, [0, 0.75, -0.42], [0.56, 0.04, 0.36]);
      [-1, 1].forEach(s => P(BOITE, '#f0d070', c, [s * 0.252, 0.55, -0.42], [0.01, 0.12, 0.14]));
      // roues motrices et bielle
      [-1, 1].forEach(s => {
        [0.22, -0.12].forEach(z => roueAuto(c, [s * 0.24, 0.13, z], 0.12, 0.04));
        P(BOITE, C.acierC, c, [s * 0.27, 0.13, 0.05], [0.015, 0.025, 0.36]);
      });
      // chasse-pierres rouge
      const chasse = G();
      chasse.position.set(0, 0.1, 0.5);
      c.add(chasse);
      for (let i = 0; i < 7; i++)
        P(
          BOITE,
          C.rouge,
          chasse,
          [-0.21 + i * 0.07, 0, 0.02 - Math.abs(i - 3) * 0.02],
          [0.03, 0.16, 0.03],
          [0.5, 0, 0],
        );
      P(BOITE, C.rougeF, chasse, [0, 0.08, -0.02], [0.5, 0.03, 0.04]);
      // cheminée et lanterne
      P(CYL, noir, c, [0, 0.66, 0.28], [0.06, 0.18, 0.06]);
      P(CYL, noir, c, [0, 0.76, 0.28], [0.09, 0.04, 0.09]);
      P(DEMI, noir, c, [0, 0.58, 0.05], [0.07, 0.06, 0.07]);
      const lanterne = lampe(c, [0, 0.62, 0.43], 0xfff0b0, 0.045, 0.6, 0x5a5850);
      P(CYL, C.encre, c, [0, 0.62, 0.41], [0.06, 0.06, 0.06], [Math.PI / 2, 0, 0]);
      let fumee = 0;
      return objet(ctx, r, c, {
        haut: 0.75,
        fort: 0.35,
        debris: [C.encre2, C.rouge],
        anim(t, dt, act, k, d, nuit) {
          lanterne.regler(nuit ? 1 : 0);
          if (act !== 'mourir' && (fumee -= dt) < 0) {
            fumee = act === 'agir' ? 0.12 : 0.35;
            ctx.fx.fumee(monde(c, 0, 0.8, 0.28), 0x5a5652, 0.16, 0.6);
          }
        },
        agir(t, dt, k, d) {
          const e = k % 1.3;
          chasse.position.z = 0.5 + Math.max(0, Math.sin(Math.min(1, e / 0.3) * Math.PI)) * 0.04;
          if (e < dt * 1.5 || d)
            [-1, 1].forEach(s => {
              for (let i = 0; i < 5; i++) ctx.fx.fumee(monde(c, s * 0.28, 0.14, 0.3 - i * 0.06), 0xf0f0ec, 0.12, 0.25);
            });
          return true;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'wagon',
    'Wagonnet à pieux',
    'Wagonnet de mine sur ses rails, hérissé de pieux. Coup : il recule sur ses roues puis revient.',
    ctx => {
      const [r, c] = base();
      [-1, 1].forEach(s => P(BOITE, C.acierC, r, [s * 0.2, 0.015, 0], [0.03, 0.03, 1.16]));
      for (let i = 0; i < 6; i++) P(BOITE, bois(C.boisF), r, [0, 0.005, -0.5 + i * 0.2], [0.56, 0.02, 0.08]);
      const caisse = metal('#6a5a48', 0.7);
      // caisse évasée
      P(BOITE, caisse, c, [0, 0.2, 0], [0.42, 0.06, 0.6]);
      [-1, 1].forEach(s => {
        P(BOITE, caisse, c, [s * 0.25, 0.34, 0], [0.04, 0.26, 0.64], [0, 0, s * -0.18]);
        P(BOITE, caisse, c, [0, 0.34, s * 0.32], [0.5, 0.26, 0.04], [s * 0.18, 0, 0]);
        [0.2, -0.2].forEach(z => roueAuto(c, [s * 0.2, 0.09, z], 0.075, 0.04));
      });
      P(BOITE, C.terre, c, [0, 0.4, 0], [0.42, 0.06, 0.56]);
      // pieux plantés en hérisson
      const pieux = G();
      c.add(pieux);
      const dirs = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        dirs.push(a);
        const g = G();
        g.position.set(Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.16);
        g.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
        pieux.add(g);
        P(CYL6, bois(C.boisC), g, [0, 0.12, 0], [0.025, 0.24, 0.025]);
        P(CONE, bois('#c8a070'), g, [0, 0.28, 0], [0.025, 0.08, 0.025]);
      }
      P(CYL6, bois(C.boisC), pieux, [0, 0.58, 0], [0.03, 0.34, 0.03]);
      P(CONE, bois('#c8a070'), pieux, [0, 0.79, 0], [0.03, 0.09, 0.03]);
      return objet(ctx, r, c, {
        haut: 0.6,
        fort: 0.3,
        debris: [C.bois, '#6a5a48'],
        usure(n) {
          pieux.children.forEach((g, i) => (g.visible = !(n >= 1 && i === 2) && !(n >= 2 && i % 3 === 0)));
          c.userData.base = [n >= 2 ? 0.06 : 0, 0, 0];
        },
        toucher(t, dt, k, d) {
          c.position.z = -Math.sin(Math.min(1, k / 0.9) * Math.PI) * 0.12;
          return false;
        },
        agir(t, dt, k, d) {
          pieux.position.z = Math.max(0, Math.sin((k % 1) * Math.PI * 2)) * 0.03;
          return false;
        },
      });
    },
  );

  ajouter(
    'Défenses',
    'grandfinal',
    'Le Grand Final forain',
    'Baril tête de mort posé sur un brasero, guirlande d’ampoules. À chaque tour, une flamme jaillit.',
    ctx => {
      const [r, c] = base();
      const b = corbeille(c, [0, 0, 0.05], 0.24, 0.16);
      b.f.g.position.set(0, 0.36, 0);
      const bar = baril(c, [0, 0.4, 0.05], 0.15, 0.3, C.rouge);
      // jet de flamme au-dessus du baril
      const jet = flammes(c, [0, 0.72, 0.05], 1.6, 4, 0.15);
      // portique et guirlande d'ampoules
      [-1, 1].forEach(s => P(CYL, bois('#c8a070'), c, [s * 0.48, 0.45, -0.25], [0.02, 0.9, 0.02]));
      const ampoules = [];
      const couls = [0xffd040, 0xff5040, 0x60c0ff, 0x80e060];
      for (let i = 0; i < 9; i++) {
        const k = i / 8,
          x = -0.46 + k * 0.92,
          y = 0.86 - Math.sin(k * Math.PI) * 0.16;
        ampoules.push(lampe(c, [x, y, -0.25], couls[i % 4], 0.022, 0.18, 0x4a4440));
      }
      P(BOITE, C.encre, c, [0, 0.82, -0.25], [0.92, 0.006, 0.006]);
      let force = 1;
      return objet(ctx, r, c, {
        haut: 0.75,
        debris: [C.rouge, C.encre2],
        ruine: 0x4a4440,
        usure(n) {
          bar.rotation.z = n >= 1 ? 0.12 : 0;
          bar.position.y = n >= 2 ? 0.3 : 0.4;
          force = n >= 2 ? 0.5 : 1;
        },
        anim(t, dt, act, k, d, nuit) {
          b.f.maj(t, act === 'mourir' ? 0 : force * 0.7);
          const e = act === 'agir' ? (k % 1.1) / 1.1 : 1;
          jet.maj(t, act === 'agir' ? Math.max(0, Math.sin(Math.min(1, e / 0.5) * Math.PI)) * 1.4 : 0);
          ampoules.forEach((a, i) =>
            a.regler(act === 'mourir' ? 0 : (Math.floor(t * 5) + i) % 3 === 0 ? 1 : nuit ? 0.45 : 0.2),
          );
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 1.1) !== Math.floor(k / 1.1))
            ctx.fx.etincelles(monde(c, 0, 0.8, 0.05), 14, 0xff8a30);
          return true;
        },
      });
    },
  );

  // ---------------- Postes ----------------
  // rails pour le Nid d'aiguillage et la draisine
  function rails(parent, long = 1.16) {
    [-1, 1].forEach(s => P(BOITE, C.acierC, parent, [s * 0.2, 0.015, 0], [0.03, 0.03, long]));
    for (let i = 0; i < 6; i++) P(BOITE, bois(C.boisF), parent, [0, 0.005, -0.5 + i * 0.2], [0.56, 0.02, 0.08]);
  }
  // une carte qui monte et s'efface (pioche du Radio-cintre)
  function carteVolante(parent) {
    const g = G();
    parent.add(g);
    P(
      BOITE,
      dessin('dos', (gg, S) => {
        O.fond(gg, S, '#eedeb8');
        gg.strokeStyle = '#9e2016';
        gg.lineWidth = 10;
        gg.strokeRect(10, 10, S - 20, S - 20);
        gg.fillStyle = '#9e2016';
        gg.beginPath();
        gg.arc(S / 2, S / 2, S * 0.16, 0, 6.3);
        gg.fill();
      }),
      g,
      [0, 0, 0],
      [0.1, 0.14, 0.008],
    );
    g.visible = false;
    return g;
  }

  ajouter(
    'Postes',
    'radio',
    'Radio-cintre',
    'Gros poste radio-cassette pendu à un poteau par un cintre, antenne déployée. Tant qu’elle tient, tu pioches une carte de plus.',
    ctx => {
      const [r, c] = base();
      P(BOITE, bois(C.boisF), c, [-0.32, 0.5, -0.12], [0.07, 1.0, 0.07]);
      P(BOITE, bois(C.boisF), c, [-0.1, 0.96, -0.12], [0.5, 0.06, 0.06]);
      P(BOITE, C.encre2, c, [-0.32, 0.02, -0.12], [0.2, 0.04, 0.2]);
      const poste = G();
      poste.position.set(0.05, 0.93, -0.12);
      c.add(poste);
      // cintre : crochet et triangle de fil
      P(TORE(0.12, Math.PI * 1.3), C.acierC, poste, [0, 0.0, 0], [0.03, 0.03, 0.03], [0, 0, -0.6]);
      [-1, 1].forEach(s => P(CYL, C.acierC, poste, [s * 0.11, -0.06, 0], [0.006, 0.26, 0.006], [0, 0, s * 1.1]));
      P(CYL, C.acierC, poste, [0, -0.11, 0], [0.006, 0.44, 0.006], [0, 0, Math.PI / 2]);
      const boite = G();
      boite.position.y = -0.3;
      poste.add(boite);
      P(BOITE, '#3a3e48', boite, [0, 0, 0], [0.5, 0.26, 0.13]);
      P(BOITE, '#b8bcc4', boite, [0, 0.135, 0], [0.5, 0.012, 0.13]);
      P(BOITE, '#1e2026', boite, [0, 0.03, 0.066], [0.14, 0.09, 0.005]);
      P(BOITE, '#d8dce0', boite, [0, 0.03, 0.068], [0.1, 0.05, 0.003]);
      for (let i = 0; i < 5; i++)
        P(BOITE, i === 2 ? C.rouge : C.acierC, boite, [-0.05 + i * 0.025, 0.11, 0.066], [0.016, 0.014, 0.01]);
      P(TORE(0.12, Math.PI), C.encre, boite, [0, 0.13, 0], [0.18, 0.08, 0.1]);
      const hp = [-1, 1].map(s => {
        const g = G();
        g.position.set(s * 0.165, -0.01, 0.068);
        boite.add(g);
        P(CYL, '#1e2026', g, [0, 0, 0], [0.085, 0.01, 0.085], [Math.PI / 2, 0, 0]);
        P(TORE(0.12), C.acierC, g, [0, 0, 0.006], [0.085, 0.085, 0.085]);
        P(CONE, '#2a2c34', g, [0, 0, 0.01], [0.05, 0.02, 0.05], [-Math.PI / 2, 0, 0]);
        P(SPH, C.acierC, g, [0, 0, 0.022], [0.015, 0.015, 0.008]);
        return g;
      });
      // antenne télescopique
      P(CYL, C.acierC, boite, [0.18, 0.3, 0], [0.005, 0.36, 0.005], [0, 0, -0.35]);
      P(SPH, C.acierC, boite, [0.24, 0.47, 0], [0.012, 0.012, 0.012]);
      const voyant = lampe(boite, [-0.08, 0.11, 0.07], 0x80ff60, 0.009, 0.08, 0x2a4a2a);
      const carte = carteVolante(c);
      return objet(ctx, r, c, {
        haut: 0.95,
        debris: ['#3a3e48', C.acierC],
        anim(t, dt, act, k, d, nuit) {
          const battement = act === 'mourir' ? 0 : 1 + Math.max(0, Math.sin(t * 11)) * 0.12;
          hp.forEach(h => h.scale.set(battement, battement, battement));
          poste.rotation.z = Math.sin(t * 1.3) * 0.04;
          voyant.regler(act === 'mourir' ? 0 : 1);
          if (act !== 'agir') carte.visible = false;
        },
        agir(t, dt, k, d) {
          const e = k % 2;
          if (d || e < dt) {
            ctx.fx.anneau(monde(boite, -0.17, 0, 0.1), avantDe(boite), 0xeedeb8, 0.9);
            ctx.fx.anneau(monde(boite, 0.17, 0, 0.1), avantDe(boite), 0xeedeb8, 0.9);
          }
          carte.visible = e < 1.4;
          carte.position.set(0.05, 0.75 + e * 0.25, 0.05);
          carte.rotation.y = e * 4;
          carte.scale.setScalar(e < 1.1 ? 1 : 1 - (e - 1.1) / 0.3);
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'siren',
    'Porte-voix',
    'Grand mégaphone sur une échelle. Les zombies proches marchent vers lui : ondes sonores qui sortent du pavillon.',
    ctx => {
      const [r, c] = base();
      // échelle
      [-1, 1].forEach(s => P(BOITE, bois(C.bois), c, [s * 0.14, 0.42, -0.1], [0.04, 0.88, 0.04], [0.12, 0, 0]));
      for (let i = 0; i < 6; i++)
        P(
          BOITE,
          bois(C.boisC),
          c,
          [0, 0.1 + i * 0.13, -0.1 + (0.1 + i * 0.13 - 0.42) * 0.12],
          [0.3, 0.025, 0.03],
          [0.12, 0, 0],
        );
      const mega = G();
      mega.position.set(0, 0.88, -0.05);
      c.add(mega);
      const pavillon = O.tour([
        [0.03, 0],
        [0.05, 0.08],
        [0.12, 0.28],
        [0.2, 0.4],
        [0.205, 0.42],
      ]);
      P(pavillon, '#efe8d8', mega, [0, 0, 0.05], [1, 1, 1], [Math.PI / 2, 0, 0]);
      P(TORE(0.08), C.rouge, mega, [0, 0, 0.47], [0.205, 0.205, 0.2]);
      P(CYL, C.encre, mega, [0, 0, 0.0], [0.05, 0.12, 0.05], [Math.PI / 2, 0, 0]);
      P(BOITE, C.encre2, mega, [0, -0.07, 0], [0.04, 0.1, 0.05]);
      P(BOITE, C.rouge, mega, [0, 0.0, 0.2], [0.012, 0.02, 0.16]);
      return objet(ctx, r, c, {
        haut: 0.95,
        debris: ['#efe8d8', C.bois],
        anim(t, dt, act) {
          mega.rotation.y = Math.sin(t * 0.5) * 0.25;
          mega.rotation.x = -0.15;
        },
        agir(t, dt, k, d) {
          mega.scale.setScalar(1 + Math.sin(k * 40) * 0.025);
          if (d || Math.floor((k - dt) / 0.35) !== Math.floor(k / 0.35))
            ctx.fx.anneau(monde(mega, 0, 0, 0.47), avantDe(mega), 0xd8662c, 0.9);
          if (d || Math.floor((k - dt) / 1.2) !== Math.floor(k / 1.2)) ctx.fx.onde(monde(r), 0xd8662c, 2.2);
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'solar',
    'Plein Soleil',
    'Panneau solaire incliné sur son chevalet, câbles vers une batterie. Il suit le soleil ; pendant une coupure, le voyant vert reste allumé.',
    ctx => {
      const [r, c] = base();
      const cellules = dessin('cellules', (g, S) => {
        O.fond(g, S, '#22407a');
        g.strokeStyle = '#a8c0e0';
        g.lineWidth = 2;
        for (let i = 0; i <= S; i += S / 6) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, S);
          g.moveTo(0, i);
          g.lineTo(S, i);
          g.stroke();
        }
        g.fillStyle = 'rgba(200,220,255,.25)';
        g.beginPath();
        g.moveTo(0, S * 0.2);
        g.lineTo(S * 0.3, 0);
        g.lineTo(S * 0.6, 0);
        g.lineTo(0, S * 0.5);
        g.fill();
      });
      // chevalet
      [-1, 1].forEach(s => {
        P(BOITE, metal(C.acierC, 0.1), c, [s * 0.32, 0.22, -0.12], [0.03, 0.46, 0.03], [-0.3, 0, 0]);
        P(BOITE, metal(C.acierC, 0.1), c, [s * 0.32, 0.18, 0.08], [0.03, 0.36, 0.03], [0.35, 0, 0]);
      });
      const pivot = G();
      pivot.position.set(0, 0.42, -0.02);
      c.add(pivot);
      const panneau = G();
      pivot.add(panneau);
      P(BOITE, cellules, panneau, [0, 0, 0], [0.86, 0.025, 0.56]);
      P(BOITE, metal('#c8ccd0', 0.05), panneau, [0, -0.005, 0.285], [0.88, 0.04, 0.02]);
      P(BOITE, metal('#c8ccd0', 0.05), panneau, [0, -0.005, -0.285], [0.88, 0.04, 0.02]);
      [-1, 1].forEach(s => P(BOITE, metal('#c8ccd0', 0.05), panneau, [s * 0.44, -0.005, 0], [0.02, 0.04, 0.58]));
      const reflet = halo(panneau, [0, 0.03, 0], 0xffffff, 0.35);
      // batterie et câbles
      P(BOITE, '#2a2c30', c, [0.36, 0.07, 0.36], [0.2, 0.14, 0.14]);
      P(BOITE, C.jaune, c, [0.36, 0.142, 0.36], [0.2, 0.01, 0.14]);
      P(CYL, C.encre, c, [0.18, 0.02, 0.22], [0.008, 0.4, 0.008], [Math.PI / 2, 0, 0.9]);
      const voyant = lampe(c, [0.3, 0.16, 0.43], 0x60ff60, 0.012, 0.16, 0x2a4a2a);
      return objet(ctx, r, c, {
        haut: 0.55,
        debris: ['#22407a', C.acierC],
        anim(t, dt, act, k, d, nuit) {
          pivot.rotation.x = 0.5;
          pivot.rotation.y = nuit ? 0 : Math.sin(t * 0.3) * 0.35;
          reflet.position.x = Math.sin(t * 0.9) * 0.35;
          reflet.material.opacity = nuit ? 0 : 0.5 + 0.3 * Math.sin(t * 2);
          voyant.regler(act === 'agir' ? 1 : act === 'mourir' ? 0 : nuit ? 0.3 : 0.6);
        },
        agir(t, dt, k, d) {
          if (Math.random() < dt * 3) ctx.fx.etincelles(monde(c, 0.36, 0.16, 0.36), 2, 0x80ff80);
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'hospital',
    'Dortoir des sœurs',
    'Tente blanche à croix rouge, deux lits pliants. Tous les deux tours, les unités autour récupèrent 1 PV : croix vertes.',
    ctx => {
      const [r, c] = base();
      const blanc = toile('#ece6da');
      // tente : deux pans, faîtière, mâts
      const tente = G();
      c.add(tente);
      // pans de la faîtière (0 ; 0,52) jusqu'au sol (± 0,44), bordés de rouge en bas, cordes et piquets
      [-1, 1].forEach(s => {
        P(BOITE, blanc, tente, [s * 0.22, 0.27, -0.08], [0.67, 0.02, 0.8], [0, 0, s * -0.85]);
        P(BOITE, C.rouge, tente, [s * 0.425, 0.045, -0.08], [0.06, 0.024, 0.8], [0, 0, s * -0.85]);
        [-0.4, 0.24].forEach(z => {
          P(CYL, '#c8b088', tente, [s * 0.5, 0.06, z], [0.003, 0.16, 0.003], [0, 0, s * 1.1]);
          P(CYL6, bois(C.boisF), tente, [s * 0.56, 0.02, z], [0.008, 0.05, 0.008]);
        });
      });
      P(CYL, bois(C.bois), tente, [0, 0.52, -0.08], [0.015, 0.8, 0.015], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(z => P(CYL, bois(C.bois), tente, [0, 0.27, -0.08 + z * 0.39], [0.015, 0.54, 0.015]));
      // croix rouges sur les deux pans
      [-1, 1].forEach(s => {
        P(BOITE, C.rouge, tente, [s * 0.232, 0.282, -0.08], [0.2, 0.012, 0.06], [0, 0, s * -0.85]);
        P(BOITE, C.rouge, tente, [s * 0.232, 0.282, -0.08], [0.06, 0.012, 0.2], [0, 0, s * -0.85]);
      });
      // fond fermé
      // fond triangulaire fermé
      const pignon = new THREE.Shape();
      pignon.moveTo(-0.42, 0);
      pignon.lineTo(0.42, 0);
      pignon.lineTo(0, 0.52);
      pignon.closePath();
      P(new THREE.ShapeGeometry(pignon), blanc, tente, [0, 0, -0.46], [1, 1, 1]);
      // lits pliants
      [-1, 1].forEach(s => {
        P(BOITE, C.acierC, c, [s * 0.14, 0.1, 0.0], [0.16, 0.02, 0.5]);
        P(BOITE, '#5a7a48', c, [s * 0.14, 0.12, -0.02], [0.15, 0.025, 0.4]);
        P(BOITE, '#efe8d8', c, [s * 0.14, 0.13, 0.19], [0.13, 0.03, 0.08]);
        [-1, 1].forEach(z => P(BOITE, C.acierC, c, [s * 0.14, 0.05, z * 0.22], [0.15, 0.1, 0.012], [0.4 * z, 0, 0]));
      });
      // caisse de pansements devant la tente
      P(BOITE, '#efe8d8', c, [0.36, 0.06, 0.4], [0.18, 0.12, 0.12]);
      P(BOITE, C.rouge, c, [0.36, 0.122, 0.4], [0.06, 0.006, 0.02]);
      P(BOITE, C.rouge, c, [0.36, 0.122, 0.4], [0.02, 0.006, 0.06]);
      const lanterne = lampe(c, [0, 0.44, 0.12], 0xffd080, 0.03, 0.7, 0x6a5a40);
      return objet(ctx, r, c, {
        haut: 0.55,
        debris: ['#ece6da', C.bois],
        ruine: 0xd8d0c0,
        anim(t, dt, act, k, d, nuit) {
          lanterne.regler(act === 'mourir' ? 0 : nuit ? 0.9 + Math.sin(t * 9) * 0.1 : 0);
          tente.scale.x = 1 + Math.sin(t * 1.4) * 0.008;
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 1.4) !== Math.floor(k / 1.4)) {
            ctx.fx.onde(monde(r), 0x6ad06a, 1.6);
            [
              [-0.9, 0],
              [0.9, 0],
              [0, 0.9],
              [0, -0.9],
              [0, 0.3],
            ].forEach(([x, z]) => ctx.fx.croix(monde(r, x * 0.6, 0.5, z * 0.6)));
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'scare',
    'Monsieur Paille',
    'L’épouvantail du Bal, seul sur son poteau : chemise à carreaux, tête en toile de sac, chapeau de paille. Il oscille au vent et attire les zombies.',
    ctx => {
      const [r, c] = base();
      P(CYL6, bois(C.bois), c, [0, 0.62, -0.06], [0.03, 1.24, 0.03]);
      P(BOITE, C.terre, c, [0, 0.02, -0.06], [0.2, 0.04, 0.2]);
      const paille = G();
      paille.position.set(0, 1.0, -0.02);
      c.add(paille);
      // traverse et bras
      P(BOITE, bois(C.bois), paille, [0, 0.0, -0.04], [0.92, 0.04, 0.04]);
      const chemise = texCarreaux('#b8402a', '#3a2418');
      P(BOITE, chemise, paille, [0, -0.17, 0], [0.24, 0.32, 0.14]);
      P(BOITE, C.brun, paille, [0, -0.32, 0], [0.25, 0.03, 0.15]);
      [-1, 1].forEach(s => {
        P(CYL, chemise, paille, [s * 0.25, -0.02, 0], [0.05, 0.3, 0.05], [0, 0, Math.PI / 2]);
        const touffe = G();
        touffe.position.set(s * 0.42, -0.02, 0);
        paille.add(touffe);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          P(
            CONE,
            C.paille,
            touffe,
            [s * 0.02, Math.cos(a) * 0.02, Math.sin(a) * 0.02],
            [0.012, 0.09, 0.012],
            [Math.cos(a) * 0.5, 0, -s * (Math.PI / 2) + Math.sin(a) * 0.3],
          );
        }
        // jambes qui pendent
        const jambe = G();
        jambe.position.set(s * 0.06, -0.33, 0);
        paille.add(jambe);
        P(CYL, '#4a5a7a', jambe, [0, -0.15, 0], [0.045, 0.3, 0.045]);
        for (let i = 0; i < 4; i++)
          P(
            CONE,
            C.paille,
            jambe,
            [R(-0.02, 0.02), -0.33, R(-0.02, 0.02)],
            [0.012, 0.08, 0.012],
            [Math.PI + R(-0.4, 0.4), 0, R(-0.4, 0.4)],
          );
      });
      // tête en toile de sac cousue
      const tete = G();
      tete.position.set(0, 0.11, 0);
      paille.add(tete);
      P(SPH, toile('#d8c8a0'), tete, [0, 0, 0], [0.1, 0.11, 0.1]);
      [-1, 1].forEach(s => {
        P(BOITE, C.encre, tete, [s * 0.035, 0.02, 0.095], [0.03, 0.006, 0.006], [0, 0, 0.8]);
        P(BOITE, C.encre, tete, [s * 0.035, 0.02, 0.095], [0.03, 0.006, 0.006], [0, 0, -0.8]);
      });
      P(BOITE, C.encre, tete, [0, -0.04, 0.093], [0.08, 0.006, 0.006]);
      for (let i = 0; i < 5; i++) P(BOITE, C.encre, tete, [-0.032 + i * 0.016, -0.04, 0.094], [0.004, 0.02, 0.004]);
      P(CYL, C.brun, tete, [0, -0.09, 0], [0.06, 0.02, 0.06]);
      P(CYL, C.paille, tete, [0, 0.09, 0], [0.17, 0.012, 0.17]);
      P(CYL, C.paille, tete, [0, 0.13, 0], [0.08, 0.08, 0.08]);
      P(CYL, C.rouge, tete, [0, 0.1, 0], [0.082, 0.02, 0.082]);
      // corbeau posé sur la traverse
      const corbeau = G();
      corbeau.position.set(0.3, 0.04, -0.04);
      paille.add(corbeau);
      P(SPH, '#1e1c22', corbeau, [0, 0.03, 0], [0.03, 0.025, 0.045]);
      P(SPH, '#1e1c22', corbeau, [0, 0.06, 0.03], [0.02, 0.02, 0.02]);
      P(CONE, C.jaune, corbeau, [0, 0.058, 0.055], [0.006, 0.02, 0.006], [Math.PI / 2, 0, 0]);
      return objet(ctx, r, c, {
        haut: 1.1,
        debris: [C.paille, '#b8402a'],
        ruine: 0xe0c060,
        anim(t, dt, act, k) {
          paille.rotation.z = Math.sin(t * 1.1) * 0.05;
          paille.rotation.x = Math.sin(t * 0.7) * 0.03;
          tete.rotation.z = Math.sin(t * 1.1 + 0.6) * 0.08;
          tete.rotation.y = 0;
          corbeau.visible = act === 'attendre';
          corbeau.rotation.y = Math.sin(t * 2) > 0.8 ? 0.6 : 0;
        },
        agir(t, dt, k, d) {
          // il tourne la tête vers la horde et agite les bras
          tete.rotation.y = Math.sin(k * 1.6) * 0.7;
          paille.rotation.z = Math.sin(k * 6) * 0.12;
          if (d || Math.floor((k - dt) / 1.2) !== Math.floor(k / 1.2)) ctx.fx.onde(monde(r), 0xd8662c, 2.2);
          return true;
        },
        toucher(t, dt, k, d) {
          if (d) ctx.fx.debris(monde(paille, 0, -0.15, 0.1), C.paille, 10, 0.8, 0.03);
          return false;
        },
        mourir(t, dt, k, d) {
          // il tombe de son poteau
          if (d) ctx.fx.debris(monde(paille, 0, -0.1, 0), C.paille, 16, 1, 0.035);
          const e = lisse(k, 0.7);
          paille.position.y = 1.0 - e * 0.85;
          paille.rotation.x = e * 1.45;
          paille.position.z = -0.02 + e * 0.28;
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'workshop',
    'L’Établi',
    'Établi en bois, étau, outils pendus au panneau du fond. Répare 1 PV aux défenses voisines à chaque tour : le marteau tape.',
    ctx => {
      const [r, c] = base();
      const plateau = bois(C.boisC);
      P(BOITE, plateau, c, [0, 0.42, 0], [0.96, 0.06, 0.48]);
      [-1, 1].forEach(a =>
        [-1, 1].forEach(b => P(BOITE, bois(C.boisF), c, [a * 0.42, 0.2, b * 0.18], [0.06, 0.4, 0.06])),
      );
      P(BOITE, bois(C.bois), c, [0, 0.12, 0], [0.88, 0.03, 0.4]);
      // panneau à outils
      P(BOITE, bois('#a88a60'), c, [0, 0.72, -0.22], [0.92, 0.5, 0.03]);
      const outils = [
        [-0.32, 0.8, [0.03, 0.22, 0.012], C.acierC],
        [-0.2, 0.78, [0.08, 0.02, 0.012], C.rouge],
        [-0.06, 0.76, [0.2, 0.08, 0.008], C.acierC],
        [0.16, 0.8, [0.025, 0.2, 0.012], C.jaune],
        [0.32, 0.74, [0.12, 0.12, 0.012], C.acier],
      ];
      outils.forEach(([x, y, s, col]) => P(BOITE, col, c, [x, y, -0.2], s));
      P(TORE(0.25), C.acierC, c, [0.32, 0.86, -0.2], [0.05, 0.05, 0.05]);
      // étau
      P(BOITE, metal('#3a5a8a', 0.2), c, [0.36, 0.5, 0.12], [0.14, 0.1, 0.12]);
      P(BOITE, metal('#3a5a8a', 0.2), c, [0.36, 0.5, 0.22], [0.14, 0.1, 0.04]);
      P(CYL, C.acierC, c, [0.36, 0.48, 0.28], [0.008, 0.16, 0.008], [0, 0, Math.PI / 2]);
      // caisse à outils rouge et planche à réparer
      P(BOITE, C.rouge, c, [-0.25, 0.5, 0.05], [0.24, 0.1, 0.12]);
      P(TORE(0.12, Math.PI), C.encre, c, [-0.25, 0.55, 0.05], [0.06, 0.04, 0.06]);
      P(BOITE, bois(C.bois), c, [0.02, 0.465, 0.1], [0.36, 0.03, 0.1], [0, 0.2, 0]);
      const marteau = G();
      marteau.position.set(0.0, 0.5, 0.18);
      c.add(marteau);
      P(CYL, bois(C.bois), marteau, [0, 0, -0.07], [0.012, 0.16, 0.012], [Math.PI / 2, 0, 0]);
      P(BOITE, C.acier, marteau, [0, 0.0, -0.16], [0.08, 0.035, 0.035]);
      const lampeAtelier = lampe(c, [0.0, 0.95, -0.18], 0xffe0a0, 0.03, 0.6, 0x6a5a40);
      P(CONE, C.vertF, c, [0, 0.98, -0.18], [0.06, 0.05, 0.06]);
      return objet(ctx, r, c, {
        haut: 0.6,
        debris: [C.boisC, C.acierC],
        anim(t, dt, act, k, d, nuit) {
          lampeAtelier.regler(act === 'mourir' ? 0 : nuit ? 1 : 0.2);
          marteau.rotation.x = 0;
        },
        agir(t, dt, k, d) {
          const e = (k % 0.6) / 0.6;
          marteau.rotation.x = e < 0.7 ? -0.9 * Math.sin((e / 0.7) * (Math.PI / 2)) : -0.9 + ((e - 0.7) / 0.3) * 0.9;
          if (Math.floor((k - dt) / 0.6) !== Math.floor(k / 0.6)) {
            ctx.fx.etincelles(monde(c, 0.02, 0.48, 0.02), 6);
            ctx.fx.eclat(monde(c, 0.02, 0.5, 0.02), 0xffe0a0, 0.25, 0.15);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'market',
    'Vide-grenier',
    'Tréteau couvert d’un drap avec une télé, une lampe, une cage à oiseau et des cartons. À chaque aube, +2 ferraille : des pièces sautent.',
    ctx => {
      const [r, c] = base();
      P(BOITE, toile('#7a5aa0'), c, [0, 0.34, -0.05], [0.98, 0.03, 0.5]);
      P(BOITE, toile('#7a5aa0'), c, [0, 0.24, 0.2], [0.98, 0.2, 0.01]);
      [-1, 1].forEach(s => P(BOITE, bois(C.bois), c, [s * 0.4, 0.16, -0.05], [0.04, 0.32, 0.44], [0, 0, s * 0.1]));
      // télé
      const tele = G();
      tele.position.set(-0.25, 0.36, -0.08);
      c.add(tele);
      P(BOITE, bois('#6a4a2a'), tele, [0, 0.11, 0], [0.26, 0.22, 0.2]);
      const ecran = new THREE.Mesh(BOITE, lum(0x3a4a50));
      ecran.position.set(-0.02, 0.11, 0.101);
      ecran.scale.set(0.18, 0.15, 0.005);
      tele.add(ecran);
      [-1, 1].forEach(s => P(CYL, C.acierC, tele, [s * 0.05, 0.28, 0], [0.004, 0.14, 0.004], [0, 0, s * 0.5]));
      P(CYL, C.acierC, tele, [0.1, 0.16, 0.102], [0.012, 0.01, 0.012], [Math.PI / 2, 0, 0]);
      const lueurTele = halo(tele, [0, 0.11, 0.15], 0x80c0ff, 0.5);
      // lampe de chevet
      P(CYL, C.jaune, c, [0.05, 0.4, -0.12], [0.06, 0.03, 0.06]);
      P(CYL, C.acierC, c, [0.05, 0.5, -0.12], [0.008, 0.2, 0.008]);
      P(new THREE.CylinderGeometry(0.4, 1, 1, 16), '#e8a0a0', c, [0.05, 0.62, -0.12], [0.09, 0.1, 0.09]);
      // cage à oiseau
      const cage = G();
      cage.position.set(0.28, 0.35, -0.1);
      c.add(cage);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        P(CYL, '#d8b040', cage, [Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08], [0.004, 0.2, 0.004]);
      }
      P(CYL, '#d8b040', cage, [0, 0.0, 0], [0.09, 0.015, 0.09]);
      P(DEMI, '#d8b040', cage, [0, 0.2, 0], [0.08, 0.06, 0.08]);
      P(TORE(0.2), '#d8b040', cage, [0, 0.28, 0], [0.025, 0.025, 0.025]);
      // cartons
      P(BOITE, '#b8905a', c, [0.3, 0.1, 0.4], [0.22, 0.2, 0.18]);
      P(BOITE, '#c8a06a', c, [0.3, 0.205, 0.4], [0.22, 0.01, 0.18]);
      P(BOITE, '#a88050', c, [-0.33, 0.07, 0.42], [0.16, 0.14, 0.14], [0, 0.4, 0]);
      // étiquette de prix
      P(BOITE, '#eedeb8', c, [0.0, 0.3, 0.21], [0.12, 0.07, 0.006]);
      return objet(ctx, r, c, {
        haut: 0.55,
        debris: ['#b8905a', '#7a5aa0'],
        anim(t, dt, act, k, d, nuit) {
          const allume = act !== 'mourir' && nuit;
          ecran.material.color.setHex(allume ? (Math.random() < 0.15 ? 0xd0e8ff : 0x80b0e0) : 0x3a4a50);
          lueurTele.visible = allume;
          lueurTele.material.opacity = 0.5 + Math.random() * 0.3;
          cage.rotation.y = Math.sin(t * 0.8) * 0.2;
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 1.3) !== Math.floor(k / 1.3)) {
            ctx.fx.debris(monde(c, 0, 0.45, 0.1), '#b8bcc4', 5, 0.7, 0.035);
            ctx.fx.debris(monde(c, 0, 0.45, 0.1), '#c88a40', 3, 0.7, 0.03);
            ctx.fx.eclat(monde(c, 0, 0.55, 0.1), 0xfff0c0, 0.4, 0.3);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'v_radio',
    'Radio des secours',
    'Caisse militaire verte, radio à cadrans et antenne fouet qui ploie. Les tireurs proches font +1 dégât ; voyant rouge qui clignote.',
    ctx => {
      const [r, c] = base();
      const kaki = metal('#5a6a3a', 0.15);
      P(BOITE, kaki, c, [0, 0.14, 0], [0.62, 0.28, 0.4]);
      [-1, 1].forEach(s => {
        P(BOITE, C.encre2, c, [s * 0.312, 0.16, 0], [0.012, 0.06, 0.16]);
        P(BOITE, '#4a5a2e', c, [0, 0.14, s * 0.202], [0.62, 0.02, 0.006]);
      });
      P(
        BOITE,
        dessin('pochoir', (g, S) => {
          O.fond(g, S, '#5a6a3a');
          g.fillStyle = '#efe8d8';
          g.font = 'bold ' + S * 0.34 + 'px monospace';
          g.textAlign = 'center';
          g.fillText('SOS', S / 2, S * 0.64);
        }),
        c,
        [0, 0.16, 0.203],
        [0.24, 0.14, 0.004],
      );
      const radio = G();
      radio.position.set(0, 0.28, -0.02);
      c.add(radio);
      P(BOITE, '#4a5236', radio, [0, 0.1, 0], [0.46, 0.2, 0.28]);
      P(BOITE, '#2a2e22', radio, [0, 0.1, 0.142], [0.42, 0.16, 0.006]);
      [-0.14, -0.04, 0.06].forEach((x, i) => {
        P(CYL, '#efe8d8', radio, [x, 0.12, 0.148], [0.03, 0.006, 0.03], [Math.PI / 2, 0, 0]);
        P(BOITE, C.encre, radio, [x, 0.13, 0.152], [0.004, 0.022, 0.003], [0, 0, i * 0.7 - 0.5]);
      });
      [0.14, 0.18].forEach(x => P(CYL, C.encre, radio, [x, 0.06, 0.15], [0.015, 0.02, 0.015], [Math.PI / 2, 0, 0]));
      // combiné
      P(BOITE, C.encre, radio, [0.12, 0.215, 0.02], [0.18, 0.03, 0.04], [0, 0.3, 0]);
      const voyant = lampe(radio, [0.15, 0.16, 0.15], 0xff3020, 0.014, 0.18, 0x4a1a14);
      // antenne fouet en segments qui ploient
      const segs = [];
      let parent = G();
      parent.position.set(-0.18, 0.2, -0.08);
      radio.add(parent);
      P(CYL, C.encre, parent, [0, 0.02, 0], [0.018, 0.04, 0.018]);
      for (let i = 0; i < 7; i++) {
        const g = G();
        g.position.y = i ? 0.09 : 0.04;
        parent.add(g);
        P(CYL, C.encre2, g, [0, 0.045, 0], [0.006 - i * 0.0005, 0.09, 0.006 - i * 0.0005]);
        segs.push(g);
        parent = g;
      }
      return objet(ctx, r, c, {
        haut: 0.5,
        debris: ['#5a6a3a', C.encre2],
        anim(t, dt, act, k, d, nuit) {
          const fort = act === 'agir' ? 2.2 : 1;
          segs.forEach((g, i) => {
            g.rotation.z = Math.sin(t * 2.2 - i * 0.5) * 0.05 * fort;
            g.rotation.x = Math.sin(t * 1.7 - i * 0.4) * 0.03 * fort;
          });
          voyant.regler(act === 'mourir' ? 0 : Math.sin(t * 5) > 0 ? 1 : 0.15);
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 0.8) !== Math.floor(k / 0.8)) {
            ctx.fx.anneau(monde(segs[6], 0, 0.09, 0), HAUT, 0xff6040, 0.8);
            ctx.fx.onde(monde(r), 0xd84a30, 2.4);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'tower',
    'Nid de pie',
    'Mirador en bois sur quatre pieds, plateforme et petit toit, drapeau. Les tireurs voisins ont +2 portée.',
    ctx => {
      const [r, c] = base();
      const pieds = bois(C.bois);
      [-1, 1].forEach(a =>
        [-1, 1].forEach(b =>
          P(BOITE, pieds, c, [a * 0.36, 0.45, b * 0.36], [0.06, 0.92, 0.06], [b * -0.12, 0, a * 0.12]),
        ),
      );
      // croisillons
      [-1, 1].forEach(b => {
        P(BOITE, bois(C.boisC), c, [0, 0.4, b * 0.37], [0.82, 0.03, 0.03], [0, 0, 0.75]);
        P(BOITE, bois(C.boisC), c, [0, 0.4, b * 0.37], [0.82, 0.03, 0.03], [0, 0, -0.75]);
      });
      // plateforme et garde-corps
      P(BOITE, bois(C.boisC), c, [0, 0.9, 0], [0.66, 0.05, 0.66]);
      [-1, 1].forEach(s => {
        P(BOITE, bois(C.bois), c, [0, 1.06, s * 0.31], [0.64, 0.035, 0.03]);
        P(BOITE, bois(C.bois), c, [s * 0.31, 1.06, 0], [0.03, 0.035, 0.64]);
      });
      [-1, 1].forEach(a =>
        [-1, 1].forEach(b => P(BOITE, bois(C.bois), c, [a * 0.3, 1.13, b * 0.3], [0.04, 0.46, 0.04])),
      );
      P(CONE4, bois('#6a4a2a'), c, [0, 1.44, 0], [0.5, 0.22, 0.5], [0, Math.PI / 4, 0]);
      // échelle
      [-1, 1].forEach(s => P(BOITE, pieds, c, [s * 0.1, 0.45, 0.42], [0.03, 0.92, 0.03], [-0.15, 0, 0]));
      for (let i = 0; i < 6; i++) P(BOITE, bois(C.boisC), c, [0, 0.1 + i * 0.14, 0.47 - i * 0.021], [0.2, 0.02, 0.02]);
      // drapeau
      P(CYL, C.acierC, c, [0.28, 1.68, -0.28], [0.008, 0.4, 0.008]);
      const drapeau = [];
      let p = G();
      p.position.set(0.28, 1.8, -0.28);
      c.add(p);
      for (let i = 0; i < 4; i++) {
        const g = G();
        g.position.x = i ? 0.06 : 0;
        p.add(g);
        P(BOITE, C.rouge, g, [-0.03, 0, 0], [0.06, 0.12, 0.006]);
        drapeau.push(g);
        p = g;
      }
      const longueVue = G();
      longueVue.position.set(0, 1.0, 0.2);
      c.add(longueVue);
      P(CYL, '#c8a040', longueVue, [0, 0, 0.06], [0.015, 0.14, 0.015], [Math.PI / 2, 0, 0]);
      return objet(ctx, r, c, {
        haut: 1.4,
        fort: 0.6,
        debris: [C.bois, C.boisC],
        anim(t, dt, act) {
          const v = act === 'agir' ? 2 : 1;
          drapeau.forEach((g, i) => (g.rotation.y = Math.sin(t * 5 * v - i * 0.8) * 0.35));
          longueVue.rotation.y = Math.sin(t * 0.6) * 0.8;
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 1.0) !== Math.floor(k / 1.0))
            ctx.fx.eclat(monde(longueVue, 0, 0, 0.14), 0xffffff, 0.35, 0.3);
          if (d || Math.floor((k - dt) / 1.6) !== Math.floor(k / 1.6)) ctx.fx.onde(monde(r), 0xeedeb8, 2.6);
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'trench',
    'Le Boyau',
    'Tranchée creusée dans la case, bordée de sacs, caillebotis au fond. Les unités voisines perdent 1 PV de moins par coup.',
    ctx => {
      const [r, c] = base();
      // fond de tranchée sombre, parois de terre, sacs sur le bord
      tache(c, [0, 0.004, 0], 0.44, 0x2a2018, 1, 0.55);
      P(BOITE, C.terre, c, [0, 0.07, -0.3], [1.0, 0.14, 0.16]);
      P(BOITE, C.terre, c, [0, 0.07, 0.3], [1.0, 0.14, 0.16]);
      for (let i = 0; i < 5; i++) {
        sac(c, [-0.42 + i * 0.21, 0.17, -0.31], R(-0.1, 0.1), i % 2 ? C.toile : '#b8a67c', 0.85);
        sac(c, [-0.42 + i * 0.21, 0.17, 0.31], R(-0.1, 0.1), i % 2 ? '#b8a67c' : C.toile, 0.85);
      }
      for (let i = 0; i < 3; i++) sac(c, [-0.3 + i * 0.3, 0.26, -0.31], R(-0.1, 0.1), '#c4b48c', 0.8);
      // caillebotis
      for (let i = 0; i < 8; i++) P(BOITE, bois(C.boisC), c, [-0.42 + i * 0.12, 0.012, 0], [0.08, 0.012, 0.34]);
      [-1, 1].forEach(s => P(BOITE, bois(C.boisF), c, [0, 0.008, s * 0.12], [1.0, 0.01, 0.03]));
      // échelle courte et seau
      [-1, 1].forEach(s => P(BOITE, bois(C.bois), c, [0.36 + s * 0.06, 0.12, 0.2], [0.02, 0.26, 0.02], [0.4, 0, 0]));
      P(CYL, metal(C.acier), c, [-0.35, 0.05, 0.05], [0.05, 0.08, 0.05]);
      return objet(ctx, r, c, {
        haut: 0.3,
        fort: 0.4,
        debris: [C.toile, C.terre],
        sansSol: true,
        ruine: 0x5a4630,
        agir(t, dt, k, d) {
          // un coup amorti : poussière qui retombe des sacs
          if (d || Math.floor((k - dt) / 0.9) !== Math.floor(k / 0.9)) {
            ctx.fx.fumee(monde(c, R(-0.3, 0.3), 0.3, 0.3), 0xa89878, 0.2, 0.15);
            ctx.fx.debris(monde(c, R(-0.3, 0.3), 0.3, 0.3), C.terre, 3, 0.4, 0.02);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'pump',
    'Pompe du puits',
    'Pompe à bras en fonte sur sa margelle, seau dessous. À l’aube, les unités voisines récupèrent tous leurs PV : le bras pompe et l’eau gicle.',
    ctx => {
      const [r, c] = base();
      // margelle de pierres
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        P(CAILLOU, roche(C.pierre), c, [Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32], [0.09, 0.07, 0.07], [0, -a, 0]);
      }
      tache(c, [0, 0.01, 0], 0.26, 0x2a3a4a, 1);
      P(BOITE, roche(C.beton), c, [0, 0.13, -0.05], [0.24, 0.06, 0.24]);
      const fonte = metal('#2e3a34', 0.25);
      P(CYL, fonte, c, [0, 0.36, -0.05], [0.06, 0.42, 0.06]);
      P(CYL, fonte, c, [0, 0.58, -0.05], [0.075, 0.04, 0.075]);
      P(SPH, fonte, c, [0, 0.62, -0.05], [0.05, 0.04, 0.05]);
      P(CYL, fonte, c, [0, 0.44, 0.07], [0.022, 0.18, 0.022], [1.2, 0, 0]);
      const bras = G();
      bras.position.set(0, 0.56, -0.12);
      c.add(bras);
      P(CYL, fonte, bras, [0, 0, -0.16], [0.016, 0.34, 0.016], [Math.PI / 2, 0, 0]);
      P(SPH, fonte, bras, [0, 0, -0.33], [0.025, 0.025, 0.025]);
      // seau
      const seau = O.tour([
        [0, 0],
        [0.07, 0],
        [0.09, 0.14],
        [0.085, 0.14],
        [0.065, 0.01],
        [0, 0.01],
      ]);
      P(seau, metal(C.acierC, 0.2), c, [0, 0.1, 0.18], [1, 1, 1]);
      P(TORE(0.08, Math.PI), C.acier, c, [0, 0.24, 0.18], [0.09, 0.08, 0.09]);
      const eau = new THREE.Mesh(new THREE.CircleGeometry(1, 20), lum(0x5a9ad0, 0.85));
      eau.rotation.x = -Math.PI / 2;
      eau.position.set(0, 0.17, 0.18);
      eau.scale.setScalar(0.082);
      c.add(eau);
      return objet(ctx, r, c, {
        haut: 0.6,
        debris: [C.pierre, '#2e3a34'],
        anim(t, dt, act) {
          bras.rotation.x = 0.25;
          eau.position.y = 0.17;
        },
        agir(t, dt, k, d) {
          const e = (k % 0.8) / 0.8;
          bras.rotation.x = 0.25 - Math.sin(e * Math.PI * 2) * 0.45;
          if (e > 0.25 && e < 0.6 && Math.random() < 0.7)
            ctx.fx.jet(monde(c, 0, 0.36, 0.16), new THREE.Vector3(0, -1, 0.2), 0x7ab8e8, 2, 0.5, 0.02);
          if (Math.floor((k - dt) / 1.6) !== Math.floor(k / 1.6) || d) {
            ctx.fx.onde(monde(r), 0x6ab8e8, 1.6);
            ctx.fx.croix(monde(c, 0.3, 0.5, 0.2), 0x6ad06a);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'flood',
    'Projo de chantier',
    'Projecteur jaune sur trépied, relié à un groupe électrogène. La nuit, son faisceau balaie la zone ; pendant une coupure, il s’éteint.',
    ctx => {
      const [r, c] = base();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        P(
          CYL,
          metal(C.encre2),
          c,
          [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17],
          [0.014, 0.66, 0.014],
          [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3],
        );
      }
      P(CYL, metal(C.encre2), c, [0, 0.6, 0], [0.025, 0.12, 0.025]);
      const tete = G();
      tete.position.set(0, 0.68, 0);
      c.add(tete);
      P(BOITE, metal(C.jaune, 0.2), tete, [0, 0, -0.02], [0.34, 0.24, 0.14]);
      P(BOITE, C.encre, tete, [0, 0, 0.055], [0.36, 0.26, 0.02]);
      for (let i = 0; i < 4; i++) P(BOITE, C.encre2, tete, [-0.12 + i * 0.08, 0, 0.07], [0.01, 0.22, 0.01]);
      P(BOITE, C.encre, tete, [0, 0.14, -0.02], [0.14, 0.02, 0.02]);
      [-1, 1].forEach(s => P(BOITE, C.encre, tete, [s * 0.07, 0.13, -0.02], [0.015, 0.03, 0.015]));
      const vitre = new THREE.Mesh(BOITE, lum(0xfff3c0));
      vitre.position.z = 0.062;
      vitre.scale.set(0.3, 0.2, 0.005);
      tete.add(vitre);
      const lueur = halo(tete, [0, 0, 0.12], 0xfff1b0, 0.9);
      const rayon = faisceau(tete, 1.5, 0.55, 0xfff1b0, 0.13);
      rayon.position.z = 0.07;
      // groupe électrogène et câble
      P(BOITE, metal(C.rouge, 0.3), c, [0.34, 0.1, 0.34], [0.22, 0.2, 0.16]);
      P(BOITE, C.encre, c, [0.34, 0.21, 0.34], [0.2, 0.02, 0.14]);
      P(CYL, C.encre, c, [0.34, 0.24, 0.28], [0.01, 0.06, 0.01]);
      P(CYL, C.encre, c, [0.16, 0.012, 0.18], [0.008, 0.36, 0.008], [Math.PI / 2, 0, 0.8]);
      let panne = 0;
      return objet(ctx, r, c, {
        haut: 0.8,
        debris: [C.jaune, C.encre2],
        anim(t, dt, act, k, d, nuit) {
          tete.rotation.x = 0.45;
          tete.rotation.y = nuit ? Math.sin(t * 0.7) * 1.0 : 0.6;
          panne -= dt;
          let on = nuit && act !== 'mourir' ? 1 : 0;
          if (panne > 0) on = panne > 1.4 ? (Math.random() < 0.5 ? 1 : 0) : 0;
          vitre.material.color.setHex(on ? 0xfff3c0 : 0x5a5848);
          lueur.visible = rayon.visible = !!on;
          if (on && Math.random() < dt * 4 && act === 'agir')
            ctx.fx.fumee(monde(c, 0.34, 0.26, 0.28), 0x5a5652, 0.08, 0.3);
        },
        agir(t, dt, k, d) {
          // zone éclairée : les zombies prennent plus cher (éclat sur la cible)
          if (Math.floor((k - dt) / 0.9) !== Math.floor(k / 0.9)) {
            const dir = avantDe(tete);
            ctx.fx.eclat(monde(tete).add(dir.multiplyScalar(1.1)).setY(0.3), 0xfff1b0, 0.6, 0.3);
          }
          return true;
        },
        toucher(t, dt, k, d) {
          if (d) panne = 2.2;
          return false;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'nid',
    'Le Nid d’aiguillage',
    'Cabine d’aiguilleur près des rails, leviers rouges et lanterne qui se balance. Les Cheminots proches font +1 dégât et ont +1 portée.',
    ctx => {
      const [r, c] = base();
      const rl = G();
      rl.position.set(0.25, 0, 0);
      r.add(rl);
      [-1, 1].forEach(s => P(BOITE, C.acierC, rl, [s * 0.14, 0.015, 0], [0.025, 0.03, 1.16]));
      for (let i = 0; i < 6; i++) P(BOITE, bois(C.boisF), rl, [0, 0.005, -0.5 + i * 0.2], [0.4, 0.02, 0.07]);
      // cabine
      const cab = G();
      cab.position.set(-0.28, 0, -0.1);
      c.add(cab);
      P(BOITE, bois('#3a5a8a'), cab, [0, 0.36, 0], [0.48, 0.72, 0.5]);
      P(BOITE, '#efe8d8', cab, [0, 0.52, 0.252], [0.36, 0.2, 0.01]);
      P(BOITE, '#2a3a4a', cab, [0, 0.52, 0.256], [0.32, 0.16, 0.006]);
      P(BOITE, '#efe8d8', cab, [0.242, 0.52, 0], [0.01, 0.2, 0.3]);
      P(BOITE, '#2a3a4a', cab, [0.246, 0.52, 0], [0.006, 0.16, 0.26]);
      P(BOITE, '#2a3a4a', cab, [0, 0.2, 0.252], [0.16, 0.36, 0.008]);
      [-1, 1].forEach(s => P(BOITE, C.rouge, cab, [s * 0.14, 0.82, 0], [0.32, 0.03, 0.6], [0, 0, s * -0.5]));
      P(BOITE, C.acierC, cab, [0, 0.9, 0.1], [0.06, 0.16, 0.06]);
      // leviers
      const leviers = [0, 1, 2].map(i => {
        const g = G();
        g.position.set(0.1 + i * 0.07, 0.04, 0.32);
        c.add(g);
        P(CYL, i === 1 ? C.jaune : C.rouge, g, [0, 0.14, 0], [0.012, 0.28, 0.012]);
        P(SPH, C.acierC, g, [0, 0.29, 0], [0.02, 0.02, 0.02]);
        return g;
      });
      P(BOITE, C.encre2, c, [0.17, 0.03, 0.32], [0.24, 0.06, 0.08]);
      // lanterne pendue au toit
      const pendule = G();
      pendule.position.set(-0.03, 0.76, 0.2);
      c.add(pendule);
      P(CYL, C.encre, pendule, [0, -0.06, 0], [0.004, 0.12, 0.004]);
      P(CYL, C.encre2, pendule, [0, -0.13, 0], [0.035, 0.02, 0.035]);
      P(CONE, C.encre2, pendule, [0, -0.11, 0], [0.04, 0.03, 0.04]);
      const flamme = lampe(pendule, [0, -0.17, 0], 0xffb040, 0.028, 0.7, 0x6a4a20);
      P(CYL, C.encre2, pendule, [0, -0.21, 0], [0.035, 0.015, 0.035]);
      return objet(ctx, r, c, {
        haut: 0.85,
        debris: ['#3a5a8a', C.rouge],
        anim(t, dt, act, k, d, nuit) {
          const amp = act === 'agir' ? 0.45 : 0.12;
          pendule.rotation.x = Math.sin(t * 2.4) * amp;
          flamme.regler(act === 'mourir' ? 0 : nuit ? 0.9 + Math.sin(t * 13) * 0.1 : 0.35);
          leviers.forEach(l => (l.rotation.x = 0.3));
        },
        agir(t, dt, k, d) {
          leviers.forEach((l, i) => (l.rotation.x = 0.3 - Math.max(0, Math.sin(k * 3 - i * 0.6)) * 0.7));
          if (d || Math.floor((k - dt) / 1.3) !== Math.floor(k / 1.3)) ctx.fx.onde(monde(r), 0xd8662c, 2.2);
          return true;
        },
      });
    },
  );

  ajouter(
    'Postes',
    'draisine',
    'L’Œil de la draisine',
    'Draisine sur ses rails, balancier et gros phare rond qui tourne. Les unités autour font +1 dégât, même sans courant.',
    ctx => {
      const [r, c] = base();
      rails(r);
      const plate = metal('#6a5a48', 0.6);
      P(BOITE, bois(C.boisC), c, [0, 0.16, 0], [0.5, 0.04, 0.8]);
      P(BOITE, plate, c, [0, 0.12, 0], [0.46, 0.04, 0.76]);
      [-1, 1].forEach(s => [0.26, -0.26].forEach(z => roueAuto(c, [s * 0.2, 0.08, z], 0.07, 0.04)));
      // balancier
      P(BOITE, plate, c, [0, 0.32, -0.1], [0.08, 0.3, 0.08]);
      const balancier = G();
      balancier.position.set(0, 0.48, -0.1);
      c.add(balancier);
      P(BOITE, metal(C.encre2), balancier, [0, 0, 0], [0.04, 0.04, 0.6]);
      [-1, 1].forEach(s => P(CYL, C.acierC, balancier, [0, 0, s * 0.3], [0.012, 0.36, 0.012], [0, 0, Math.PI / 2]));
      // phare sur son mât à l'avant
      P(CYL, metal(C.encre2), c, [0, 0.34, 0.3], [0.025, 0.36, 0.025]);
      const phare = G();
      phare.position.set(0, 0.58, 0.3);
      c.add(phare);
      P(CYL, metal('#3a5a8a', 0.2), phare, [0, 0, 0], [0.12, 0.14, 0.12], [Math.PI / 2, 0, 0]);
      P(TORE(0.12), C.acierC, phare, [0, 0, 0.07], [0.12, 0.12, 0.12]);
      const verre = new THREE.Mesh(new THREE.CircleGeometry(1, 24), lum(0xfff0c0));
      verre.position.z = 0.072;
      verre.scale.setScalar(0.105);
      phare.add(verre);
      const lueur = halo(phare, [0, 0, 0.12], 0xfff0c0, 0.8);
      const rayon = faisceau(phare, 1.4, 0.4, 0xfff0c0, 0.12);
      rayon.position.z = 0.07;
      return objet(ctx, r, c, {
        haut: 0.65,
        debris: ['#6a5a48', '#3a5a8a'],
        anim(t, dt, act, k, d, nuit) {
          phare.rotation.y = t * 0.8;
          const on = act !== 'mourir' && nuit;
          verre.material.color.setHex(on ? 0xfff0c0 : 0x6a6050);
          lueur.visible = rayon.visible = on;
          balancier.rotation.x = 0;
        },
        agir(t, dt, k, d) {
          balancier.rotation.x = Math.sin(k * 5) * 0.35;
          if (d || Math.floor((k - dt) / 1.3) !== Math.floor(k / 1.3)) ctx.fx.onde(monde(r), 0xd8662c, 2.2);
          return true;
        },
      });
    },
  );

  // ---------------- Pièges ----------------
  // Bas et discrets, ils se montrent au déclenchement (agir). « Détruit / usé » : l'état après usage.
  // Chaque déclenchement réarme d'abord le piège, pour que la maquette puisse le rejouer.
  function piege(ctx, r, c, o) {
    return objet(ctx, r, c, Object.assign({ piege: true, haut: 0.15 }, o));
  }
  // terre retournée autour d'un piège posé
  function terre(parent, r = 0.3) {
    tache(parent, [0, 0.003, 0], r * 1.05, 0x2e2418, 0.55, 0.9);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + R(-0.3, 0.3),
        d = r * R(0.8, 1.05);
      P(
        CAILLOU,
        '#4a3a28',
        parent,
        [Math.cos(a) * d, 0.008, Math.sin(a) * d],
        [R(0.015, 0.03), 0.012, R(0.015, 0.03)],
        [0, R(0, 3), 0],
      );
    }
  }

  // piège à mâchoires (Croc-de-loup, Croc-d'ours)
  function machoires(parent, s, nDents) {
    const acier = metal('#6a707a', 0.45);
    const r = { jaw: [] };
    P(BOITE, metal(C.encre2), parent, [0, 0.02, 0], [0.62 * s, 0.035 * s, 0.1 * s]);
    // ressorts plats de chaque côté
    [-1, 1].forEach(x => {
      P(BOITE, acier, parent, [x * 0.38 * s, 0.025 * s, 0], [0.18 * s, 0.025 * s, 0.07 * s]);
      P(TORE(0.3), acier, parent, [x * 0.47 * s, 0.03 * s, 0], [0.035 * s, 0.035 * s, 0.035 * s], [0, Math.PI / 2, 0]);
    });
    // plaque de détente
    P(CYL, metal(C.jaune, 0.3), parent, [0, 0.045 * s, 0], [0.09 * s, 0.015 * s, 0.09 * s]);
    [-1, 1].forEach(side => {
      const g = G();
      g.position.set(0, 0.04 * s, 0);
      parent.add(g);
      const arc = G();
      g.add(arc);
      P(
        TORE(0.07, Math.PI),
        acier,
        arc,
        [0, 0, 0],
        [0.27 * s, 0.25 * s, 0.25 * s],
        [Math.PI / 2, 0, side > 0 ? 0 : Math.PI],
      );
      for (let i = 0; i < nDents; i++) {
        const a = ((i + 0.5) / nDents) * Math.PI;
        P(
          CONE4,
          '#c8ccd2',
          arc,
          [Math.cos(a) * 0.27 * s, 0.03 * s, side * Math.sin(a) * 0.25 * s],
          [0.018 * s, 0.05 * s, 0.018 * s],
        );
      }
      g.userData.side = side;
      r.jaw.push(g);
    });
    // chaîne et piquet
    for (let i = 0; i < 5; i++)
      P(
        TORE(0.3),
        C.acierC,
        parent,
        [0.3 * s, 0.01, 0.1 * s + i * 0.05 * s],
        [0.025 * s, 0.025 * s, 0.025 * s],
        [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2],
      );
    P(CYL, metal(C.encre2), parent, [0.3 * s, 0.04, 0.38 * s], [0.015 * s, 0.1, 0.015 * s]);
    r.fermer = f => r.jaw.forEach(g => (g.rotation.x = -g.userData.side * f * (Math.PI / 2) * 0.96));
    return r;
  }
  function crocs(id, nom, texte, s, nDents, degats) {
    ajouter('Pièges', id, nom, texte, ctx => {
      const [r, c] = base();
      terre(c, 0.42 * s);
      const m = machoires(c, s, nDents);
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          if (act === 'attendre' || act === 'viser') m.fermer(0);
          if (act === 'mourir') m.fermer(1);
        },
        agir(t, dt, k, d) {
          const e = k % 2.4;
          m.fermer(e < 0.07 ? e / 0.07 : e < 1.8 ? 1 : 1 - (e - 1.8) / 0.6);
          if (e < dt * 1.5 || d) {
            ctx.fx.etincelles(monde(c, 0, 0.12, 0), degats, 0xfff0c0);
            ctx.fx.fumee(monde(c, 0, 0.05, 0), 0x8a7a64, 0.2 * s, 0.25);
            ctx.fx.jet(monde(c, 0, 0.12, 0), HAUT, 0x8a1a10, 6, 1, 0.02);
          }
          secouer(c, Math.min(e, 0.4), 0.6 * s);
          return true;
        },
      });
    });
  }
  // grenade fumigène couchée
  function fumigene(parent, coul) {
    const g = G();
    g.position.set(0, 0.05, 0);
    g.rotation.z = Math.PI / 2;
    g.rotation.y = 0.6;
    parent.add(g);
    P(CYL, metal(coul, 0.15), g, [0, 0, 0], [0.05, 0.18, 0.05]);
    P(CYL, C.acier, g, [0, 0.1, 0], [0.035, 0.03, 0.035]);
    P(BOITE, C.acierC, g, [0.03, 0.08, 0], [0.012, 0.12, 0.025], [0, 0, -0.2]);
    P(TORE(0.15), C.acierC, g, [-0.03, 0.13, 0], [0.025, 0.025, 0.025]);
    P(CYL, '#efe8d8', g, [0, -0.02, 0], [0.051, 0.03, 0.051]);
    return g;
  }
  function fumee(id, nom, texte, coul, hex) {
    ajouter('Pièges', id, nom, texte, ctx => {
      const [r, c] = base();
      terre(c, 0.25);
      const g = fumigene(c, coul);
      let jet = 0;
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          g.visible = act !== 'mourir';
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          if (e < dt * 1.5 || d) ctx.fx.nuage(monde(c, 0, 0.05, 0), hex, 1.0, 2.8, 0.55);
          if (e < 1.2 && (jet -= dt) < 0) {
            jet = 0.06;
            ctx.fx.fumee(monde(g, 0, -0.12, 0), hex, 0.12, 0.8);
          }
          g.position.y = 0.05 + (e < 1.2 ? Math.sin(e * 60) * 0.004 : 0);
          return true;
        },
      });
    });
  }
  // cratère laissé par une explosion
  function cratere(parent, r = 0.3) {
    const g = G();
    parent.add(g);
    tache(g, [0, 0.004, 0], r, 0x1e1a16, 0.9);
    tache(g, [0, 0.006, 0], r * 0.55, 0x0e0c0a, 0.9);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      P(SPH, C.terre, g, [Math.cos(a) * r * 1.05, 0.01, Math.sin(a) * r * 1.05], [0.06, 0.03, 0.04], [0, -a, 0]);
    }
    g.visible = false;
    return g;
  }

  crocs(
    'trap',
    'Croc-de-loup',
    'Mâchoires dentées ouvertes, ressorts plats, chaîne et piquet. Le premier zombie qui marche dessus subit 5 dégâts : clac.',
    0.95,
    7,
    8,
  );
  crocs(
    'bear',
    'Croc-d’ours',
    'Le même en bien plus gros, chaîne épaisse : 10 dégâts au premier zombie qui marche dessus.',
    1.15,
    9,
    16,
  );

  ajouter(
    'Pièges',
    'fire',
    'Nappe de feu',
    'Flaque d’essence enflammée : 1 dégât par tour aux zombies dessus. Elle s’éteint en fumée à l’aube.',
    ctx => {
      const [r, c] = base();
      const flaque = G();
      c.add(flaque);
      [
        [0, 0, 0.36, 0.7],
        [0.2, 0.12, 0.2, 1],
        [-0.22, -0.1, 0.22, 0.8],
        [0.05, -0.22, 0.16, 1],
      ].forEach(([x, z, rr, sy]) => tache(flaque, [x, 0.004, z], rr, 0x241a14, 0.95, sy));
      tache(flaque, [0.05, 0.006, 0.02], 0.2, 0x5a3a7a, 0.3, 0.6);
      const feux = [
        flammes(c, [0, 0, 0], 0.9, 4, 0.2),
        flammes(c, [0.22, 0, 0.12], 0.65, 3, 0.2),
        flammes(c, [-0.22, 0, -0.1], 0.7, 3, 0.2),
        flammes(c, [0.05, 0, -0.24], 0.55, 3, 0.2),
        flammes(c, [-0.15, 0, 0.18], 0.5, 3, 0.2),
      ];
      let fum = 0;
      return piege(ctx, r, c, {
        anim(t, dt, act, k, d, nuit) {
          const f = act === 'mourir' ? Math.max(0, 1 - k * 0.8) : act === 'agir' ? 1.4 : 1;
          feux.forEach((x, i) => x.maj(t + i * 1.7, f));
          if (act === 'mourir' && (fum -= dt) < 0) {
            fum = act === 'mourir' ? 0.1 : 0.7;
            ctx.fx.fumee(monde(c, R(-0.2, 0.2), 0.45, R(-0.2, 0.2)), 0x7a7670, 0.12, 0.5);
          }
        },
        agir(t, dt, k, d) {
          if (Math.random() < dt * 6) ctx.fx.etincelles(monde(c, R(-0.2, 0.2), 0.2, R(-0.2, 0.2)), 2, 0xffa040);
          return true;
        },
      });
    },
  );

  // v425 : Bouche d'incendie (combos d'éléments) : borne rouge en fonte, chaîne, flaque autour ; elle crache l'eau
  // quand un zombie passe dans sa flaque
  ajouter(
    'Pièges',
    'hydrant',
    'Bouche d’incendie',
    'Borne rouge en fonte, bouchons et chaîne, dans sa flaque d’eau. Mouille sa case et autour : le courant y électrocute, le feu y devient vapeur.',
    ctx => {
      const [r, c] = base();
      // la flaque est dessinée en 2D sous la borne (elle s'étend sur les cases voisines) ; la borne, grossie pour se lire de haut
      const borne = G();
      borne.scale.setScalar(1.7);
      c.add(borne);
      const fonte = metal('#b3261c', 0.22),
        sombre = metal('#6e1610', 0.3);
      // socle à bride et ses boulons
      P(CYL, metal('#4a4a48', 0.4), borne, [0, 0.02, 0], [0.13, 0.03, 0.13]);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        P(CYL, C.acierC, borne, [Math.cos(a) * 0.11, 0.045, Math.sin(a) * 0.11], [0.014, 0.014, 0.014]);
      }
      // fût évasé puis chapeau en dôme
      const fut = O.tour([
        [0, 0],
        [0.1, 0],
        [0.085, 0.04],
        [0.078, 0.3],
        [0.095, 0.32],
        [0.095, 0.35],
        [0, 0.35],
      ]);
      P(fut, fonte, borne, [0, 0.035, 0], [1, 1, 1]);
      P(SPH, fonte, borne, [0, 0.385, 0], [0.085, 0.07, 0.085]);
      P(CYL, sombre, borne, [0, 0.47, 0], [0.028, 0.03, 0.028]);
      // trois sorties : deux sur les côtés, une grosse devant, chacune avec son bouchon
      const sortie = (x, z, ry, rr) => {
        P(CYL, fonte, borne, [x, 0.24, z], [rr, 0.07, rr], [Math.PI / 2, ry, 0]);
        P(CYL, sombre, borne, [x * 1.45, 0.24, z * 1.45], [rr * 1.12, 0.025, rr * 1.12], [Math.PI / 2, ry, 0]);
      };
      sortie(0.1, 0, Math.PI / 2, 0.032);
      sortie(-0.1, 0, Math.PI / 2, 0.032);
      sortie(0, 0.1, 0, 0.045);
      // chaîne du bouchon, et bande blanche réfléchissante
      P(TORE(0.05, Math.PI), C.acierC, borne, [0.07, 0.2, 0.06], [0.05, 0.04, 0.05], [0, 0.8, 0]);
      P(CYL, '#e8e2d2', borne, [0, 0.33, 0], [0.097, 0.012, 0.097]);
      let gicle = 0;
      return piege(ctx, r, c, {
        haut: 0.85,
        anim(t, dt, act) {
          borne.position.x = 0;
        },
        agir(t, dt, k, d) {
          // le bouchon saute : un jet d'eau part de la grosse sortie, l'eau retombe en onde
          borne.position.x = Math.sin(k * 60) * 0.004 * Math.max(0, 1 - k);
          if ((gicle -= dt) < 0) {
            gicle = 0.05;
            ctx.fx.jet(monde(borne, 0, 0.24, 0.16), new THREE.Vector3(0, 0.5, 1), 0x8cc8f0, 3, 1.6, 0.022);
          }
          if (Math.floor((k - dt) / 0.8) !== Math.floor(k / 0.8) || d) ctx.fx.onde(monde(r), 0x6ab8e8, 1.1);
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'mine',
    'Galette d’acier',
    'Disque plat à moitié enterré, détonateur au centre. Explose au passage : 6 dégâts sur la case et autour.',
    ctx => {
      const [r, c] = base();
      const trou = cratere(c, 0.32);
      const mine = G();
      c.add(mine);
      terre(mine, 0.24);
      P(CYL, metal('#5a6048', 0.3), mine, [0, 0.025, 0], [0.18, 0.05, 0.18]);
      P(CYL, metal('#6a7058', 0.3), mine, [0, 0.055, 0], [0.13, 0.015, 0.13]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        P(BOITE, '#4a5038', mine, [Math.cos(a) * 0.1, 0.064, Math.sin(a) * 0.1], [0.05, 0.008, 0.012], [0, -a, 0]);
      }
      P(CYL, C.acierC, mine, [0, 0.07, 0], [0.03, 0.02, 0.03]);
      P(BOITE, C.jaune, mine, [0.14, 0.045, 0], [0.04, 0.012, 0.03]);
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          if (act === 'attendre' || act === 'viser') {
            mine.visible = true;
            mine.position.y = 0;
            trou.visible = false;
          }
          if (act === 'mourir') {
            mine.visible = false;
            trou.visible = true;
          }
        },
        agir(t, dt, k, d) {
          const e = k % 2.6;
          if (e < 0.25) {
            mine.visible = true;
            trou.visible = false;
            mine.position.y = e * 0.15;
          }
          if (e >= 0.25 && e - dt < 0.25) {
            ctx.fx.boum(monde(c, 0, 0.15, 0), 1.3);
            mine.visible = false;
            trou.visible = true;
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'v_mines',
    'Champ de mines',
    'Trois mines et deux panneaux tête de mort plantés. Explose au passage : 8 dégâts autour, trois fois.',
    ctx => {
      const [r, c] = base();
      const places = [
        [-0.25, -0.2],
        [0.22, -0.05],
        [-0.05, 0.27],
      ];
      const mines = places.map(([x, z]) => {
        const g = G();
        g.position.set(x, 0, z);
        c.add(g);
        const m = G();
        g.add(m);
        P(CYL, metal('#5a6048', 0.3), m, [0, 0.02, 0], [0.1, 0.04, 0.1]);
        P(CYL, C.acierC, m, [0, 0.045, 0], [0.025, 0.015, 0.025]);
        P(SPH, C.terre, m, [0, 0.005, 0], [0.14, 0.012, 0.13]);
        const trou = cratere(g, 0.17);
        return { m, trou };
      });
      // panneaux
      [
        [0.32, 0.3, 0.3],
        [-0.36, 0.22, -0.4],
      ].forEach(([x, z, a]) => {
        const g = G();
        g.position.set(x, 0, z);
        g.rotation.y = a;
        g.rotation.z = R(-0.1, 0.1);
        c.add(g);
        P(CYL6, bois(C.bois), g, [0, 0.22, 0], [0.015, 0.44, 0.015]);
        P(BOITE, texCrane('#efe8d8'), g, [0, 0.42, 0.015], [0.22, 0.18, 0.012]);
      });
      let n = 0;
      const reset = () => {
        n = 0;
        mines.forEach(x => {
          x.m.visible = true;
          x.trou.visible = false;
        });
      };
      return piege(ctx, r, c, {
        anim(t, dt, act, k, d) {
          if (d && (act === 'attendre' || act === 'viser')) reset();
          if (act === 'mourir')
            mines.forEach(x => {
              x.m.visible = false;
              x.trou.visible = true;
            });
        },
        agir(t, dt, k, d) {
          if (d && n >= 3) reset();
          if (d || Math.floor((k - dt) / 1.2) !== Math.floor(k / 1.2)) {
            if (n >= 3) reset();
            const x = mines[n++];
            x.m.visible = false;
            x.trou.visible = true;
            ctx.fx.boum(monde(x.m.parent, 0, 0.12, 0), 1.2);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'clay',
    'Éventail d’acier',
    'Mine courbe sur ses petits pieds, face vers la horde, fil de détonateur. Explose en éventail : 4 dégâts jusqu’à 2 cases.',
    ctx => {
      const [r, c] = base();
      const corps = G();
      corps.position.set(0, 0.13, 0);
      corps.scale.setScalar(1.4);
      c.add(corps);
      const olive = metal('#4e5630', 0.1);
      // boîtier courbe : trois plaques en arc, bombé vers la horde
      [-1, 0, 1].forEach(i =>
        P(BOITE, olive, corps, [i * 0.09, 0, 0.04 - Math.abs(i) * 0.02], [0.1, 0.13, 0.05], [0, -i * 0.35, 0]),
      );
      P(
        BOITE,
        dessin('avant', (g, S) => {
          O.fond(g, S, '#4e5630');
          g.fillStyle = '#e0d8a8';
          g.font = 'bold ' + S * 0.15 + 'px monospace';
          g.textAlign = 'center';
          g.fillText(_t('VERS'), S / 2, S * 0.42);
          g.fillText(_t('LA HORDE'), S / 2, S * 0.64);
        }),
        corps,
        [0, 0, 0.068],
        [0.09, 0.1, 0.005],
      );
      [-1, 1].forEach(s => {
        P(CYL, C.encre, corps, [s * 0.09, -0.06, 0.06], [0.006, 0.12, 0.006], [0.4, 0, s * 0.4]);
        P(CYL, C.encre, corps, [s * 0.09, -0.06, -0.04], [0.006, 0.12, 0.006], [-0.4, 0, s * 0.4]);
      });
      P(CYL, C.acierC, corps, [0.06, 0.08, 0.04], [0.01, 0.03, 0.01]);
      // fil du détonateur jusqu'au boîtier
      P(CYL, C.encre, c, [0.25, 0.008, -0.15], [0.005, 0.4, 0.005], [Math.PI / 2, 0, -1.0]);
      P(BOITE, C.encre2, c, [0.42, 0.025, -0.28], [0.08, 0.05, 0.05]);
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          corps.visible = act !== 'mourir';
        },
        agir(t, dt, k, d) {
          const e = k % 2.6;
          corps.visible = e < 0.2;
          if (e >= 0.2 && e - dt < 0.2) {
            const p = monde(corps, 0, 0, 0.1);
            ctx.fx.boum(p, 0.9);
            for (let i = 0; i < 11; i++) {
              const a = -0.8 + (i / 10) * 1.6;
              ctx.fx.balle(p, avantDe(c, Math.sin(a), 0.05, Math.cos(a)), 9);
            }
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'wire',
    'Ronces de fer',
    'Deux rouleaux de barbelés en spirale sur leurs piquets. Ne bloque pas : 1 dégât et ralentit chaque zombie qui passe.',
    ctx => {
      const [r, c] = base();
      const rouleaux = [-0.2, 0.2].map((z, j) => {
        const g = G();
        g.position.set(0, 0.16, z);
        c.add(g);
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * Math.PI * 2 * 9;
          pts.push(new THREE.Vector3(-0.5 + i / 120, Math.sin(a) * 0.15, Math.cos(a) * 0.15));
        }
        P(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.006, 4),
          metal('#9aa0a8', 0.5),
          g,
          [0, 0, 0],
          [1, 1, 1],
        );
        // pointes
        for (let i = 0; i < 40; i++) {
          const a = R(0, Math.PI * 2);
          P(
            BOITE,
            C.acierC,
            g,
            [R(-0.48, 0.48), Math.sin(a) * 0.15, Math.cos(a) * 0.15],
            [0.004, 0.035, 0.004],
            [R(0, 3), R(0, 3), R(0, 3)],
          );
        }
        return g;
      });
      [-0.45, 0, 0.45].forEach(x => P(CYL6, metal(C.encre2), c, [x, 0.17, 0], [0.012, 0.34, 0.012]));
      P(CYL, C.acierC, c, [0, 0.3, 0], [0.004, 1.0, 0.004], [0, 0, Math.PI / 2]);
      return piege(ctx, r, c, {
        agir(t, dt, k, d) {
          rouleaux.forEach((g, i) => {
            g.scale.y = g.scale.z = 1 + Math.sin(k * 30 + i) * 0.04 * Math.max(0, 1 - (k % 1) * 2);
          });
          if (d || Math.floor((k - dt) / 1) !== Math.floor(k / 1)) {
            ctx.fx.eclat(monde(c, R(-0.3, 0.3), 0.3, 0.2), 0xffffff, 0.25, 0.2);
            ctx.fx.jet(monde(c, R(-0.3, 0.3), 0.25, 0.2), HAUT, 0x8a1a10, 4, 0.8, 0.018);
          }
          return true;
        },
        anim(t, dt) {
          rouleaux.forEach(g => (g.scale.y = g.scale.z = 1));
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'spike',
    'Gueule de pieux',
    'Fosse peu profonde hérissée de pieux taillés. 3 dégâts à chaque zombie qui tombe dedans ; elle casse après 4 zombies.',
    ctx => {
      const [r, c] = base();
      tache(c, [0, 0.004, 0], 0.42, 0x1e1810, 1, 0.9);
      tache(c, [0, 0.006, 0], 0.3, 0x0e0c08, 1, 0.9);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        P(SPH, C.terre, c, [Math.cos(a) * 0.45, 0.02, Math.sin(a) * 0.4], [0.09, 0.04, 0.06], [0, -a, 0]);
      }
      const pieux = [];
      [
        [-0.15, -0.12],
        [0.14, -0.1],
        [-0.1, 0.14],
        [0.16, 0.15],
        [0, 0],
        [0.02, -0.25],
      ].forEach(([x, z], i) => {
        const g = G();
        g.position.set(x, 0, z);
        g.rotation.set(R(-0.25, 0.25), 0, R(-0.25, 0.25));
        c.add(g);
        P(CYL6, bois(C.bois), g, [0, 0.07, 0], [0.025, 0.14, 0.025]);
        const pointe = G();
        pointe.position.y = 0.14;
        g.add(pointe);
        P(CONE, bois('#c8a070'), pointe, [0, 0.05, 0], [0.025, 0.1, 0.025]);
        pieux.push(pointe);
      });
      let n = 0;
      const reset = () => {
        n = 0;
        pieux.forEach(p => (p.visible = true));
      };
      return piege(ctx, r, c, {
        anim(t, dt, act, k, d) {
          if (d && (act === 'attendre' || act === 'viser')) reset();
          if (act === 'mourir') pieux.forEach((p, i) => (p.visible = i > 3));
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 0.9) !== Math.floor(k / 0.9)) {
            if (n >= 4) reset();
            const p = pieux[n++];
            ctx.fx.jet(monde(p), HAUT, 0x8a1a10, 6, 1, 0.02);
            ctx.fx.debris(monde(p), '#c8a070', 4, 0.6, 0.025);
            p.visible = false;
            ctx.fx.fumee(monde(c, 0, 0.05, 0), 0x6a5a44, 0.25, 0.2);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'gas',
    'Butane',
    'Bonbonne de gaz bleue avec son robinet. Bloque ; quand un zombie la frappe, elle siffle puis explose : 5 dégâts autour.',
    ctx => {
      const [r, c] = base();
      const trou = cratere(c, 0.3);
      const bouteille = G();
      c.add(bouteille);
      const forme = O.tour([
        [0, 0],
        [0.13, 0],
        [0.14, 0.03],
        [0.14, 0.26],
        [0.12, 0.32],
        [0.05, 0.36],
        [0, 0.36],
      ]);
      P(forme, metal('#2a5aa0', 0.15), bouteille, [0, 0.02, 0], [1, 1, 1]);
      P(CYL, metal('#2a5aa0', 0.15), bouteille, [0, 0.02, 0], [0.135, 0.04, 0.135]);
      P(BOITE, '#efe8d8', bouteille, [0, 0.18, 0.138], [0.12, 0.08, 0.006]);
      P(CYL, C.acierC, bouteille, [0, 0.4, 0], [0.03, 0.06, 0.03]);
      P(CYL, C.rouge, bouteille, [0, 0.44, 0], [0.045, 0.015, 0.045]);
      P(TORE(0.12, Math.PI * 1.4), metal('#2a5aa0', 0.15), bouteille, [0, 0.4, 0], [0.11, 0.11, 0.11], [0, 0, -0.7]);
      // deux briques dessous
      [-1, 1].forEach(s => P(BOITE, '#a8503a', c, [s * 0.1, 0.015, 0], [0.12, 0.03, 0.24]));
      return piege(ctx, r, c, {
        haut: 0.45,
        anim(t, dt, act, k) {
          if (act === 'attendre' || act === 'viser') {
            bouteille.visible = true;
            trou.visible = false;
          }
          if (act === 'mourir') {
            bouteille.visible = false;
            trou.visible = true;
          }
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          if (e < 1) {
            bouteille.visible = true;
            trou.visible = false;
            bouteille.position.x = Math.sin(e * 80) * 0.006 * e;
            if (Math.random() < 0.8) ctx.fx.fumee(monde(bouteille, 0.02, 0.43, 0), 0xf0f0f0, 0.05 + e * 0.05, 1.2);
          } else if (e - dt < 1) {
            bouteille.visible = false;
            trou.visible = true;
            ctx.fx.boum(monde(c, 0, 0.25, 0), 1.4);
            ctx.fx.debris(monde(c, 0, 0.2, 0), '#2a5aa0', 8, 1.3, 0.04);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'firetrap',
    'Baril surprise',
    'Baril rouge tête de mort, mèche sur le couvercle. Explose au passage : 4 dégâts autour et les zombies brûlent 3 tours.',
    ctx => {
      const [r, c] = base();
      const trou = cratere(c, 0.32);
      const b = baril(c, [0, 0, 0], 0.17, 0.4, C.rouge);
      const meche = G();
      b.add(meche);
      const pts = [
        [0.02, 0.4, 0],
        [0.05, 0.46, 0.02],
        [0.1, 0.48, -0.02],
        [0.13, 0.52, 0.01],
      ].map(p => new THREE.Vector3(...p));
      const courbe = new THREE.CatmullRomCurve3(pts);
      P(new THREE.TubeGeometry(courbe, 20, 0.006, 5), '#d8c8a0', meche, [0, 0, 0], [1, 1, 1]);
      const etincelle = lampe(b, [0.13, 0.52, 0.01], 0xffd060, 0.012, 0.12, 0xd8c8a0);
      const feux = [
        flammes(c, [0, 0, 0], 0.8, 4, 0.3),
        flammes(c, [0.2, 0, -0.1], 0.6, 3),
        flammes(c, [-0.2, 0, 0.12], 0.6, 3),
      ];
      let brule = 0;
      return piege(ctx, r, c, {
        haut: 0.42,
        anim(t, dt, act, k, d) {
          if (act === 'attendre' || act === 'viser') {
            b.visible = true;
            trou.visible = false;
            brule = 0;
            etincelle.regler(0);
          }
          if (act === 'mourir') {
            b.visible = false;
            trou.visible = true;
          }
          feux.forEach((f, i) => f.maj(t + i, act === 'mourir' ? Math.max(0, 1 - k) * 0.8 : brule));
        },
        agir(t, dt, k, d) {
          const e = k % 3.2;
          if (e < 0.9) {
            b.visible = true;
            trou.visible = false;
            brule = 0;
            const p = courbe.getPoint(1 - e / 0.9);
            etincelle.m.position.copy(p);
            etincelle.h.position.copy(p);
            etincelle.regler(0.7 + Math.random() * 0.3);
            if (Math.random() < 0.6) ctx.fx.etincelles(monde(b, p.x, p.y, p.z), 1, 0xffd060);
          } else {
            if (e - dt < 0.9) {
              b.visible = false;
              trou.visible = true;
              etincelle.regler(0);
              ctx.fx.boum(monde(c, 0, 0.25, 0), 1.3);
            }
            brule = Math.max(0, 1 - (e - 0.9) / 2.3);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'dyn',
    'Réveil-matin',
    'Bâtons de dynamite rouges liés à un réveil. L’aiguille avance à chaque tour ; au 8ᵉ, tout saute : 8 dégâts autour.',
    ctx => {
      const [r, c] = base();
      const trou = cratere(c, 0.34);
      const paquet = G();
      c.add(paquet);
      for (let i = 0; i < 5; i++) {
        const z = -0.1 + i * 0.05;
        P(
          CYL,
          toile('#b8302a'),
          paquet,
          [0, i % 2 ? 0.075 : 0.035, z - (i % 2 ? 0.025 : 0)],
          [0.025, 0.3, 0.025],
          [0, 0, Math.PI / 2],
        );
      }
      [-0.09, 0.09].forEach(x => P(BOITE, C.encre, paquet, [x, 0.055, -0.03], [0.03, 0.1, 0.17]));
      // fils
      P(CYL, C.rouge, paquet, [0.14, 0.09, 0.02], [0.004, 0.12, 0.004], [0.5, 0, 0.8]);
      P(CYL, '#3a6aa8', paquet, [0.13, 0.08, -0.03], [0.004, 0.12, 0.004], [-0.4, 0, 0.9]);
      const reveil = G();
      reveil.position.set(0, 0.17, -0.02);
      paquet.add(reveil);
      P(CYL, metal('#c84a30', 0.1), reveil, [0, 0, 0], [0.07, 0.04, 0.07], [Math.PI / 2, 0, 0]);
      P(
        CYL,
        dessin('cadran', (g, S) => {
          O.fond(g, S, '#efe8d8');
          g.fillStyle = '#1a1612';
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            g.beginPath();
            g.arc(S / 2 + Math.cos(a) * S * 0.38, S / 2 + Math.sin(a) * S * 0.38, i % 3 ? S * 0.015 : S * 0.03, 0, 6.3);
            g.fill();
          }
        }),
        reveil,
        [0, 0, 0.021],
        [0.062, 0.002, 0.062],
        [Math.PI / 2, 0, 0],
      );
      const cloches = [-1, 1].map(s =>
        PG(DEMI, metal('#c8a040', 0.1), reveil, [s * 0.045, 0.06, 0], [0.03, 0.025, 0.03], [0, 0, s * -0.5]),
      );
      P(CYL, C.encre, reveil, [0, 0.07, 0], [0.006, 0.08, 0.006], [0, 0, Math.PI / 2]);
      [-1, 1].forEach(s => P(CYL, C.encre, reveil, [s * 0.05, -0.06, 0], [0.006, 0.03, 0.006], [0, 0, s * 0.4]));
      const grande = G(),
        petite = G();
      grande.position.z = petite.position.z = 0.025;
      reveil.add(grande, petite);
      P(BOITE, C.encre, grande, [0, 0.022, 0], [0.005, 0.045, 0.003]);
      P(BOITE, C.rouge, petite, [0, 0.015, 0.002], [0.007, 0.03, 0.003]);
      let tour = 0;
      return piege(ctx, r, c, {
        haut: 0.25,
        anim(t, dt, act, k, d) {
          if (act === 'attendre' || act === 'viser') {
            paquet.visible = true;
            trou.visible = false;
            if (d) tour = 0;
            // la trotteuse avance chaque seconde, la petite aiguille compte les tours
            grande.rotation.z = -Math.floor(t) * (Math.PI / 30);
            petite.rotation.z = -tour * (Math.PI / 4) - (act === 'viser' ? Math.min(1, k / 2) * (Math.PI / 4) * 3 : 0);
          }
          if (act === 'mourir') {
            paquet.visible = false;
            trou.visible = true;
          }
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          if (e < 1.3) {
            paquet.visible = true;
            trou.visible = false;
            petite.rotation.z = -(Math.PI / 4) * 7 - Math.min(1, e / 0.4) * (Math.PI / 4);
            // la sonnerie : les cloches tremblent
            const v = e > 0.4 ? Math.sin(e * 90) * 0.15 : 0;
            cloches.forEach((cl, i) => (cl.rotation.z = (i ? -1 : 1) * -0.5 + v));
            reveil.rotation.z = v * 0.3;
          } else if (e - dt < 1.3) {
            paquet.visible = false;
            trou.visible = true;
            ctx.fx.boum(monde(c, 0, 0.2, 0), 1.6);
            ctx.fx.debris(monde(c, 0, 0.2, 0), '#b8302a', 6, 1.3, 0.03);
          }
          return true;
        },
      });
    },
  );

  fumee(
    'smoke',
    'Fumée verte',
    'Grenade fumigène verte posée au sol. Le premier zombie qui passe libère la fumée : les zombies autour sont désorientés.',
    '#4a7a3a',
    0x6ab04a,
  );
  fumee(
    'redsmoke',
    'Fumée rouge',
    'Grenade fumigène rouge. Le premier zombie qui passe libère la fumée : les zombies autour s’attaquent entre eux.',
    '#a83a2a',
    0xd04a3a,
  );

  ajouter(
    'Pièges',
    'bait',
    'Steak pendu',
    'Gros steak pendu à un trépied de branches, mouches autour. Trois zombies s’arrêtent trois tours pour le manger.',
    ctx => {
      const [r, c] = base();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        P(
          CYL6,
          bois(C.bois),
          c,
          [Math.cos(a) * 0.22, 0.4, Math.sin(a) * 0.22],
          [0.02, 0.86, 0.02],
          [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28],
        );
      }
      P(TORE(0.4), C.brun, c, [0, 0.8, 0], [0.04, 0.04, 0.04], [Math.PI / 2, 0, 0]);
      const pendule = G();
      pendule.position.set(0, 0.8, 0);
      c.add(pendule);
      P(CYL, '#c8b088', pendule, [0, -0.12, 0], [0.004, 0.24, 0.004]);
      const steak = G();
      steak.position.y = -0.34;
      pendule.add(steak);
      const viande = G();
      steak.add(viande);
      P(SPH, toile('#a8302a'), viande, [0, 0, 0], [0.13, 0.11, 0.035]);
      P(TORE(0.18), '#efe0c8', viande, [0, 0, 0], [0.12, 0.1, 0.06]);
      P(SPH, '#c84a3a', viande, [0.02, 0.01, 0.03], [0.07, 0.05, 0.01]);
      P(CYL, '#efe8d8', steak, [0.0, -0.1, 0], [0.012, 0.12, 0.012]);
      P(SPH, '#efe8d8', steak, [0.0, -0.17, 0], [0.022, 0.018, 0.018]);
      P(TORE(0.3), C.acierC, steak, [0, 0.11, 0], [0.025, 0.025, 0.025]);
      // mouches
      const mouches = [];
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(SPH, lum(0x111111));
        m.scale.setScalar(0.008);
        c.add(m);
        mouches.push({ m, ph: R(0, 6), r: R(0.12, 0.2), v: R(3, 6) });
      }
      let reste = 1;
      return piege(ctx, r, c, {
        haut: 0.85,
        anim(t, dt, act, k, d) {
          pendule.rotation.z = Math.sin(t * 1.2) * 0.12;
          pendule.rotation.x = Math.sin(t * 0.9) * 0.08;
          if (act === 'attendre' || act === 'viser') reste = 1;
          if (act === 'mourir') reste = 0;
          viande.visible = reste > 0.05;
          viande.scale.setScalar(Math.max(0.05, reste));
          const centre = monde(steak);
          r.worldToLocal(centre);
          mouches.forEach(f => {
            const a = t * f.v + f.ph;
            f.m.position.set(
              centre.x + Math.cos(a) * f.r,
              centre.y + Math.sin(a * 1.7) * 0.06,
              centre.z + Math.sin(a) * f.r,
            );
          });
        },
        agir(t, dt, k, d) {
          if (d) reste = 1;
          if (Math.floor((k - dt) / 0.5) !== Math.floor(k / 0.5)) {
            reste = Math.max(0.15, reste - 0.12);
            ctx.fx.debris(monde(steak, 0, 0, 0.05), 0xa8302a, 2, 0.4, 0.02);
          }
          pendule.rotation.z = Math.sin(k * 14) * 0.25;
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'net',
    'Filet de capture',
    'Filet plié au sol entre deux piquets. Le zombie qui passe est pris 4 tours ; il sert deux fois.',
    ctx => {
      const [r, c] = base();
      const mailles = texGrille('#c8b088', 10, 6);
      // filet plié au repos
      const plie = G();
      c.add(plie);
      for (let i = 0; i < 6; i++)
        ajoure(
          new THREE.PlaneGeometry(1, 1),
          mailles,
          plie,
          [R(-0.15, 0.15), 0.01 + i * 0.006, R(-0.15, 0.15)],
          [R(0.3, 0.5), R(0.3, 0.5), 1],
          [-Math.PI / 2, 0, R(0, 3)],
        );
      // filet déployé : dôme de mailles
      const dome = G();
      c.add(dome);
      ajoure(DEMI, mailles, dome, [0, 0, 0], [0.42, 0.38, 0.42]);
      P(TORE(0.03), '#8a7a58', dome, [0, 0.005, 0], [0.42, 0.42, 0.42], [Math.PI / 2, 0, 0]);
      dome.visible = false;
      // piquets, cordes et poids
      [-1, 1].forEach(s => {
        P(CYL6, bois(C.bois), c, [s * 0.46, 0.12, s * -0.3], [0.018, 0.24, 0.018]);
        P(CYL, '#c8b088', c, [s * 0.3, 0.06, s * -0.2], [0.004, 0.36, 0.004], [0, 0, s * 1.2]);
      });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        P(SPH, metal(C.acier), c, [Math.cos(a) * 0.3, 0.025, Math.sin(a) * 0.3], [0.025, 0.025, 0.025]);
      }
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          if (act === 'attendre' || act === 'viser') {
            plie.visible = true;
            dome.visible = false;
          }
          if (act === 'mourir') {
            plie.visible = false;
            dome.visible = true;
            dome.scale.set(1.05, 0.3, 1.05);
          }
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          plie.visible = e > 2.6;
          dome.visible = e <= 2.6;
          const o = e < 0.35 ? lisse(e, 0.35) : e < 2.2 ? 1 : 1 - lisse(e - 2.2, 0.4);
          dome.scale.set(
            0.6 + o * 0.4,
            0.05 + o * 0.95 * (1 + Math.sin(e * 25) * 0.04 * (e > 0.35 && e < 2.2)),
            0.6 + o * 0.4,
          );
          if (e < dt * 1.5 || d) ctx.fx.fumee(monde(c, 0, 0.05, 0), 0x8a7a64, 0.2, 0.3);
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'log',
    'Bélier pendu',
    'Rondin suspendu à deux cordes sous un portique. Il part en balancier : 5 dégâts et repousse de 2 cases, 3 fois par nuit.',
    ctx => {
      const [r, c] = base();
      // portique en A
      [-1, 1].forEach(s => {
        [-1, 1].forEach(z =>
          P(CYL6, bois(C.bois), c, [s * 0.48, 0.42, z * 0.14], [0.025, 0.86, 0.025], [z * -0.33, 0, 0]),
        );
      });
      P(CYL6, bois(C.boisF), c, [0, 0.82, 0], [0.03, 1.0, 0.03], [0, 0, Math.PI / 2]);
      const pivot = G();
      pivot.position.set(0, 0.82, 0);
      c.add(pivot);
      [-1, 1].forEach(s => P(CYL, '#c8b088', pivot, [s * 0.25, -0.24, 0], [0.006, 0.48, 0.006]));
      const rondin = G();
      rondin.position.y = -0.5;
      pivot.add(rondin);
      P(CYL6, bois('#7a5230'), rondin, [0, 0, 0], [0.1, 0.78, 0.1], [0, 0, Math.PI / 2]);
      [-1, 1].forEach(s => {
        P(
          CYL,
          dessin('cernes', (g, S) => {
            O.fond(g, S, '#c8a070');
            g.strokeStyle = '#8a6040';
            g.lineWidth = 3;
            for (let rr = S * 0.08; rr < S / 2; rr += S * 0.08) {
              g.beginPath();
              g.arc(S / 2, S / 2, rr, 0, 6.3);
              g.stroke();
            }
          }),
          rondin,
          [s * 0.392, 0, 0],
          [0.09, 0.006, 0.09],
          [0, 0, Math.PI / 2],
        );
        P(TORE(0.2), C.brun, rondin, [s * 0.25, 0, 0], [0.105, 0.105, 0.105], [0, Math.PI / 2, 0]);
      });
      // pointes métalliques sur le devant
      for (let i = 0; i < 4; i++)
        P(CONE4, C.acierC, rondin, [-0.24 + i * 0.16, 0, 0.1], [0.02, 0.06, 0.02], [Math.PI / 2, 0, 0]);
      return piege(ctx, r, c, {
        haut: 0.85,
        anim(t, dt, act) {
          pivot.rotation.x = act === 'mourir' ? 0.05 : Math.sin(t * 1.4) * 0.04;
        },
        agir(t, dt, k, d) {
          const e = k % 1.8;
          // recul lent, lâché, frappe, rebond
          pivot.rotation.x =
            e < 0.6
              ? -lisse(e, 0.6) * 0.75
              : e < 0.85
                ? -0.75 + ((e - 0.6) / 0.25) * 1.35
                : 0.6 * Math.cos((e - 0.85) * 6) * Math.exp(-(e - 0.85) * 3);
          if (e >= 0.85 && e - dt < 0.85) {
            ctx.fx.debris(monde(rondin, 0, 0, 0.15), C.terre, 6, 0.8, 0.03, avantDe(c));
            ctx.fx.fumee(monde(rondin, 0, -0.1, 0.15), 0x8a7a64, 0.25, 0.3);
            ctx.fx.anneau(monde(rondin, 0, 0, 0.15), avantDe(c), 0xeedeb8, 0.4);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'pit',
    'Trou de loup',
    'Trou caché sous des branchages. Le premier zombie ordinaire qui passe y meurt ; ensuite, le trou ouvert ralentit les suivants.',
    ctx => {
      const [r, c] = base();
      tache(c, [0, 0.003, 0], 0.4, 0x0a0806, 1, 0.85);
      tache(c, [0, 0.004, 0], 0.46, 0x2a2018, 0.8, 0.88);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        P(SPH, C.terre, c, [Math.cos(a) * 0.46, 0.015, Math.sin(a) * 0.4], [0.08, 0.03, 0.06], [0, -a, 0]);
      }
      // couverture de branches et de feuilles
      const couvert = G();
      c.add(couvert);
      for (let i = 0; i < 9; i++)
        P(
          CYL6,
          bois(i % 2 ? C.bois : C.boisF),
          couvert,
          [R(-0.15, 0.15), 0.02 + i * 0.004, R(-0.15, 0.15)],
          [0.012, R(0.6, 0.85), 0.012],
          [Math.PI / 2, 0, R(0, 3.14)],
        );
      for (let i = 0; i < 26; i++) {
        const a = R(0, Math.PI * 2),
          d = R(0, 0.38);
        P(
          SPH,
          ['#6a7a3a', '#8a7a3a', '#5a6a30', '#a08040'][i % 4],
          couvert,
          [Math.cos(a) * d, 0.045, Math.sin(a) * d * 0.9],
          [0.05, 0.008, 0.03],
          [0, R(0, 3), 0],
        );
      }
      return piege(ctx, r, c, {
        anim(t, dt, act, k) {
          if (act === 'attendre' || act === 'viser') {
            couvert.visible = true;
            couvert.position.y = 0;
            couvert.scale.setScalar(1);
          }
          if (act === 'mourir') couvert.visible = false;
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          couvert.visible = e < 0.5 || e > 2.8;
          couvert.position.y = e < 0.5 ? -lisse(e, 0.5) * 0.2 : 0;
          couvert.scale.setScalar(e < 0.5 ? 1 - lisse(e, 0.5) * 0.4 : 1);
          if (e < dt * 1.5 || d) {
            ctx.fx.debris(monde(c, 0, 0.05, 0), '#6a7a3a', 10, 0.5, 0.03);
            ctx.fx.nuage(monde(c, 0, 0.05, 0), 0x6a5a44, 0.5, 1.2, 0.45);
          }
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'glass',
    'Tessons',
    'Éclats de bouteilles plantés dans le sol, qui scintillent. Les zombies qui passent saignent : 2 dégâts par tour pendant 3 tours.',
    ctx => {
      const [r, c] = base();
      const verres = ['#7ab89a', '#9ac8d0', '#c8a050', '#5a9a6a'];
      const eclats = G();
      c.add(eclats);
      for (let i = 0; i < 34; i++) {
        const a = R(0, Math.PI * 2),
          d = Math.sqrt(R(0, 1)) * 0.44;
        const m = new THREE.Mesh(
          ECLAT,
          new THREE.MeshLambertMaterial({
            color: verres[i % 4],
            emissive: verres[i % 4],
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.85,
          }),
        );
        m.position.set(Math.cos(a) * d, 0.03, Math.sin(a) * d);
        m.scale.set(R(0.03, 0.05), R(0.06, 0.1), R(0.015, 0.025));
        m.rotation.set(R(-0.6, 0.6), R(0, 3), R(-0.6, 0.6));
        eclats.add(m);
      }
      // goulot de bouteille cassé
      P(CYL, '#5a9a6a', c, [0.2, 0.03, -0.18], [0.03, 0.12, 0.03], [Math.PI / 2, 0.6, 0]);
      const reflets = [];
      for (let i = 0; i < 6; i++) {
        const h = halo(c, [R(-0.35, 0.35), 0.06, R(-0.35, 0.35)], 0xffffff, 0.12);
        reflets.push({ h, ph: R(0, 6), v: R(1.5, 3) });
      }
      return piege(ctx, r, c, {
        anim(t, dt, act, k, d, nuit) {
          reflets.forEach(f => (f.h.material.opacity = Math.max(0, Math.sin(t * f.v + f.ph)) ** 8 * (nuit ? 0.6 : 1)));
          eclats.position.y = 0;
        },
        agir(t, dt, k, d) {
          if (d || Math.floor((k - dt) / 0.7) !== Math.floor(k / 0.7)) {
            const p = monde(c, R(-0.3, 0.3), 0.08, R(-0.3, 0.3));
            ctx.fx.jet(p, HAUT, 0x8a1a10, 6, 0.9, 0.018);
            ctx.fx.eclat(p, 0xffffff, 0.25, 0.2);
          }
          eclats.position.y = Math.sin(k * 50) * 0.003;
          return true;
        },
      });
    },
  );

  ajouter(
    'Pièges',
    'rocks',
    'Éboulement',
    'Tas de rochers retenus par une planche et un piquet. Au passage, la planche lâche et les rochers dévalent : 6 dégâts autour.',
    ctx => {
      const [r, c] = base();
      const pierres = [];
      const tas = [
        [0, 0.12, -0.25, 0.13],
        [-0.2, 0.09, -0.3, 0.1],
        [0.2, 0.09, -0.28, 0.1],
        [-0.08, 0.26, -0.3, 0.09],
        [0.12, 0.24, -0.32, 0.08],
        [-0.3, 0.06, -0.15, 0.07],
        [0.32, 0.06, -0.12, 0.07],
        [0.02, 0.07, -0.08, 0.08],
      ];
      tas.forEach(([x, y, z, s], i) => {
        const g = PG(
          CAILLOU,
          roche(i % 2 ? C.pierre : '#a49a8a'),
          c,
          [x, y, z],
          [s, s * 0.85, s],
          [R(0, 3), R(0, 3), R(0, 3)],
        );
        g.userData.depart = g.position.clone();
        g.userData.dir = new THREE.Vector3(x * 0.8 + R(-0.1, 0.1), 0, 1).normalize();
        g.userData.s = s;
        pierres.push(g);
      });
      // planche de retenue et piquets
      const planche = G();
      planche.position.set(0, 0, 0.03);
      c.add(planche);
      P(BOITE, bois(C.boisC), planche, [0, 0.12, 0], [0.82, 0.18, 0.03], [-0.25, 0, 0]);
      P(CYL6, bois(C.boisF), planche, [-0.32, 0.12, 0.04], [0.02, 0.26, 0.02]);
      P(CYL6, bois(C.boisF), planche, [0.32, 0.12, 0.04], [0.02, 0.26, 0.02]);
      P(CYL, '#c8b088', planche, [0, 0.16, 0.06], [0.004, 0.64, 0.004], [0, 0, Math.PI / 2]);
      const reset = () => {
        pierres.forEach(p => {
          p.position.copy(p.userData.depart);
          p.rotation.x = p.rotation.y = 0;
        });
        planche.rotation.x = 0;
        planche.position.y = 0;
      };
      const rouler = e => {
        planche.rotation.x = lisse(e, 0.3) * 1.35;
        pierres.forEach((p, i) => {
          const k = Math.max(0, e - 0.1 - i * 0.04),
            o = 1 - Math.exp(-k * 2.2);
          const dist = 0.35 + (i % 3) * 0.06;
          p.position.set(
            p.userData.depart.x + p.userData.dir.x * dist * o,
            Math.max(p.userData.s * 0.8, p.userData.depart.y - o * 0.25) + Math.abs(Math.sin(k * 9)) * 0.03 * (1 - o),
            p.userData.depart.z + p.userData.dir.z * dist * o,
          );
          p.rotation.x = o * 6 * (i % 2 ? 1 : -1);
        });
      };
      return piege(ctx, r, c, {
        haut: 0.35,
        anim(t, dt, act, k, d) {
          if (d && (act === 'attendre' || act === 'viser')) reset();
          if (act === 'mourir') rouler(3);
        },
        agir(t, dt, k, d) {
          const e = k % 3;
          if (e < dt * 1.5 || d) {
            reset();
            ctx.fx.nuage(monde(c, 0, 0.05, 0.1), 0x9a8a70, 0.7, 1.8, 0.5);
          }
          rouler(e);
          if (e > 0.3 && e < 1 && Math.random() < 0.3)
            ctx.fx.debris(monde(c, R(-0.2, 0.2), 0.05, 0.2), C.pierre, 1, 0.4, 0.025);
          return true;
        },
      });
    },
  );

  // ======================================================================
  // Raccords (règle du jeu, v343) : des murs voisins, quelle que soit leur matière, forment un seul
  // ouvrage continu (pilier de jonction entre deux murs différents, socle de terre commun), en ligne droite, en angle ou en diagonale ; les objets (épave, porte forte, bunker,
  // véhicules, brasero, wagonnet, Grand Final) restent seuls. Les barbelés voisins se raccordent en une ligne de
  // rouleaux, les Nappes de feu voisines (haut, bas, gauche, droite) en un seul brasier.
  // it.raccorder(liens) : liens = directions des voisins raccordés, [dx, dz] en cases (diagonales comprises).
  // Chaque lien reçoit une demi-section, du centre de la case jusqu'à son bord (le voisin pose l'autre moitié).
  // ======================================================================
  const FAMILLE = {
    bar: 'bois',
    palis: 'bois',
    barrier: 'bois',
    tire: 'bois',
    modwall: 'metal',
    gate: 'metal',
    fen: 'metal',
    sand: 'pierre',
    gabion: 'pierre',
    wire: 'barbeles',
    fire: 'feu',
  };
  // le feu ne se propage qu'en croix
  const EN_CROIX = { feu: true };
  // pièces réparties régulièrement sur une demi-section, de façon continue d'une case à l'autre :
  // le centre (x = 0) appartient à la case, la pièce du bord (x = L) à une seule des deux cases (possede)
  const leLong = (L, pas, possede, f, demi) => {
    const n = Math.max(1, Math.round(L / pas)),
      e = L / n;
    if (demi) for (let i = 0; i < n; i++) f(e * (i + 0.5), i);
    else for (let i = 1; i <= n; i++) if (i < n || possede) f(e * i, i);
  };
  // cage à cailloux pleine : pierres rangées en couches serrées (on voit un mur de pierre derrière le grillage)
  function remplirCage(cage, l) {
    const nx = Math.max(2, Math.round(l / 0.1)),
      pas = l / nx,
      cols = [C.pierre, '#a49a8a', '#7a766e'];
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < nx; x++)
        [-0.11, 0.11].forEach((z, k) => {
          const i = y * 31 + x * 7 + k * 3;
          P(
            CAILLOU,
            roche(cols[i % 3]),
            cage,
            [
              -l / 2 + pas * (x + 0.5) + (((i * 37) % 10) - 5) * 0.004,
              0.07 + y * 0.12,
              z + (((i * 53) % 10) - 5) * 0.006,
            ],
            [pas * 0.62, 0.065, 0.1],
            [i, i * 2, i * 3],
          );
        });
  }
  const RACCORDS = {
    bar: {
      section(g, L, possede) {
        P(BOITE, bois(C.bois), g, [L / 2, 0.58, 0.04], [L, 0.12, 0.035]);
        // lisse posée à plat sur le dessus : le mur se lit aussi vu du dessus
        P(BOITE, bois(C.boisC), g, [L / 2, 0.655, 0.02], [L, 0.03, 0.15]);
        P(BOITE, bois(C.boisC), g, [L / 2, 0.16, 0.04], [L, 0.12, 0.035]);
        const a = Math.atan2(0.4, L);
        P(BOITE, bois(C.bois), g, [L / 2, 0.37, 0.07], [Math.hypot(L, 0.4), 0.11, 0.035], [0, 0, a]);
        [0.06, L - 0.06].forEach(x =>
          [0.58, 0.16].forEach(y => P(CYL, C.acierC, g, [x, y, 0.062], [0.014, 0.01, 0.014], [Math.PI / 2, 0, 0])),
        );
      },
      centre(g) {
        P(BOITE, bois(C.boisF), g, [0, 0.38, 0], [0.1, 0.76, 0.1]);
        P(CONE4, bois(C.boisF), g, [0, 0.8, 0], [0.075, 0.08, 0.075], [0, Math.PI / 4, 0]);
      },
    },
    palis: {
      section(g, L, possede) {
        P(BOITE, bois(C.boisF), g, [L / 2, 0.05, -0.1], [L, 0.1, 0.1]);
        P(BOITE, C.brun, g, [L / 2, 0.39, 0.06], [L, 0.018, 0.018]);
        leLong(L, 0.2, possede, (x, i) => {
          const p = G();
          p.position.set(x, 0, -0.1);
          p.rotation.set(0.42, 0, ((i * 7) % 5) * 0.025 - 0.05);
          g.add(p);
          const h = 0.68 + ((i * 3) % 4) * 0.02;
          P(CYL6, bois(i % 2 ? C.bois : C.boisC), p, [0, h / 2, 0], [0.05, h, 0.05]);
          P(CONE, bois('#c8a070'), p, [0, h + 0.07, 0], [0.05, 0.14, 0.05]);
        });
      },
      centre(g) {
        const p = G();
        p.position.z = -0.1;
        p.rotation.x = 0.42;
        g.add(p);
        P(CYL6, bois(C.boisF), p, [0, 0.38, 0], [0.06, 0.76, 0.06]);
        P(CONE, bois('#c8a070'), p, [0, 0.83, 0], [0.06, 0.15, 0.06]);
      },
    },
    barrier: {
      section(g, L, possede) {
        P(BOITE, texRayures('#efe8d8', C.rouge), g, [L / 2, 0.5, 0], [L, 0.16, 0.04]);
        P(BOITE, texRayures('#efe8d8', C.rouge), g, [L / 2, 0.585, 0], [L, 0.014, 0.13]);
        P(BOITE, texRayures('#efe8d8', C.rouge), g, [L / 2, 0.26, 0], [L, 0.1, 0.035]);
        P(CYL, '#e8a030', g, [L * 0.55, 0.5, 0.022], [0.025, 0.006, 0.025], [Math.PI / 2, 0, 0]);
      },
      centre(g, n, coin) {
        [-1, 1].forEach(f => P(BOITE, bois('#d8d0c0'), g, [0, 0.29, f * 0.12], [0.05, 0.62, 0.04], [f * 0.42, 0, 0]));
        P(BOITE, C.encre2, g, [0, 0.03, 0], [0.08, 0.06, 0.34]);
        if (coin || n === 1) {
          P(CYL, C.encre, g, [0, 0.62, 0], [0.04, 0.08, 0.04]);
          g.userData.lampe = lampe(g, [0, 0.69, 0], 0xffa020, 0.045, 0.5, 0x6a4a20);
        }
      },
      maj(g, t, nuit) {
        const l = g.userData.lampe;
        if (l) l.regler(nuit ? (Math.sin(t * 6) > 0 ? 1 : 0.1) : 0);
      },
    },
    tire: {
      // pneus debout, à demi enterrés, côte à côte (espacement régulier d'une case à l'autre : demi-pas aux bouts)
      section(g, L) {
        leLong(
          L,
          0.3,
          true,
          (x, i) => {
            const p = G();
            p.position.set(x, 0.16, (i % 2) * 0.03 - 0.015);
            p.rotation.z = (i % 3) * 0.6;
            g.add(p);
            P(TORE(0.55), C.pneu, p, [0, 0, 0], [0.15, 0.15, 0.12]);
            // bande peinte sur les deux flancs (le mur peut être vu de chaque côté)
            const peinture = [C.jaune, C.rouge, '#5a8ad0', C.orange][(i + Math.round(L * 10)) % 4];
            [-1, 1].forEach(f => P(TORE(0.22), peinture, p, [0, 0, f * 0.062], [0.15, 0.15, 0.03]));
          },
          true,
        );
        // terre tassée au pied : les pneus sont plantés, pas posés
        P(BOITE, uni('#5a4630'), g, [L / 2, 0.035, 0], [L, 0.07, 0.2]);
      },
      // aux angles et aux bouts : une pile de pneus couchés sert de poteau
      centre(g, n, coin) {
        if (!coin && n !== 1) return;
        [0.06, 0.17, 0.28].forEach((y, j) => {
          P(TORE(0.55), C.pneu, g, [0, y, 0], [0.18, 0.18, 0.1], [Math.PI / 2, 0, 0]);
          P(TORE(0.2), [C.creme, C.jaune, C.rouge][j], g, [0, y + 0.045, 0], [0.18, 0.18, 0.06], [Math.PI / 2, 0, 0]);
        });
      },
    },
    sand: {
      section(g, L, possede) {
        [
          [0.07, 0],
          [0.19, 0.115],
          [0.31, 0],
        ].forEach(([y, dec], ri) =>
          leLong(
            L,
            0.23,
            possede,
            (x, i) =>
              sac(
                g,
                [x, y, ri * -0.012],
                ((i + ri) % 3) * 0.05 - 0.05,
                (i + ri) % 3 === 0 ? '#c4b48c' : (i + ri) % 3 === 1 ? C.toile : '#b8a67c',
              ),
            dec > 0,
          ),
        );
      },
      centre(g) {
        [0.07, 0.19, 0.31].forEach((y, i) => sac(g, [0, y, 0], i * 0.8, i % 2 ? C.toile : '#c4b48c'));
      },
    },
    gabion: {
      section(g, L, possede) {
        const l = L - 0.22;
        if (l <= 0) return;
        const cage = G();
        cage.position.x = 0.22 + l / 2;
        g.add(cage);
        remplirCage(cage, l);
        ajoure(BOITE, texGrille('#c8ccd0', 6, 4), cage, [0, 0.33, 0], [l, 0.64, 0.44]);
        [0.01, 0.65].forEach(y =>
          [-1, 1].forEach(s => P(BOITE, metal(C.acier), cage, [0, y, s * 0.22], [l, 0.015, 0.015])),
        );
      },
      centre(g) {
        remplirCage(g, 0.44);
        ajoure(BOITE, texGrille('#c8ccd0', 6, 4), g, [0, 0.33, 0], [0.44, 0.64, 0.44]);
        [-1, 1].forEach(a =>
          [-1, 1].forEach(b => P(BOITE, metal(C.acier), g, [a * 0.22, 0.33, b * 0.22], [0.015, 0.66, 0.015])),
        );
      },
    },
    modwall: {
      section(g, L, possede) {
        const couls = [C.rouge, '#3a6a98', C.creme2, '#5a7a48'];
        const n = Math.max(1, Math.round((L - 0.04) / 0.28)),
          w = (L - 0.04) / n;
        for (let i = 0; i < n; i++) {
          const x = 0.04 + w * (i + 0.5),
            tole = metal(couls[(i + Math.round(L * 10)) % 4], 0.5);
          P(BOITE, tole, g, [x, 0.27, (i % 2) * 0.02], [w * 0.98, 0.42, 0.04]);
          P(BOITE, i % 3 === 2 ? C.encre : texVitre, g, [x, 0.58, (i % 2) * 0.02], [w * 0.86, 0.2, 0.02]);
          P(BOITE, tole, g, [x, 0.69, (i % 2) * 0.02], [w * 0.98, 0.025, 0.12]);
          P(BOITE, C.acierC, g, [x + w * 0.3, 0.4, 0.03 + (i % 2) * 0.02], [0.06, 0.02, 0.015]);
          P(BOITE, '#d8a040', g, [0.04 + w * i, 0.4, 0.04], [0.02, 0.5, 0.02]);
        }
        P(BOITE, bois(C.boisF), g, [L * 0.5, 0.3, -0.2], [0.05, 0.05, 0.5], [0.8, 0, 0]);
      },
      centre(g) {
        P(BOITE, metal(C.acier), g, [0, 0.36, 0], [0.07, 0.72, 0.07]);
      },
    },
    gate: {
      section(g, L, possede) {
        const cadre = metal('#4a4e54', 0.5);
        [0.08, 0.5, 0.8].forEach(y => P(BOITE, cadre, g, [L / 2, y, 0], [L, 0.04, 0.04]));
        P(BOITE, cadre, g, [L / 2, 0.82, 0], [L, 0.012, 0.12]);
        leLong(L, 0.1, possede, x => {
          P(CYL, cadre, g, [x, 0.44, 0], [0.013, 0.82, 0.013]);
          P(CONE, cadre, g, [x, 0.89, 0], [0.025, 0.07, 0.025]);
        });
      },
      centre(g, n, coin) {
        P(BOITE, metal('#4a4e54', 0.5), g, [0, 0.45, 0], [0.07, 0.9, 0.07]);
        P(SPH, metal('#4a4e54', 0.5), g, [0, 0.92, 0], [0.05, 0.05, 0.05]);
        if (!coin) {
          // cadenas sur la chaîne au milieu de l'ouvrage
          P(BOITE, metal('#c8a040', 0.2), g, [0, 0.5, 0.06], [0.1, 0.09, 0.04]);
          P(TORE(0.18, Math.PI), C.acierC, g, [0, 0.55, 0.06], [0.035, 0.045, 0.035]);
        }
      },
    },
    fen: {
      section(g, L, possede) {
        ajoure(new THREE.PlaneGeometry(1, 1), texLosanges, g, [L / 2, 0.4, 0], [L, 0.66, 1]);
        [0.74, 0.07].forEach(y => P(CYL, C.acierC, g, [L / 2, y, 0], [0.01, L, 0.01], [0, 0, Math.PI / 2]));
        [0.2, 0.45, 0.7].forEach(y => P(CYL, '#d8a040', g, [L / 2, y, 0.05], [0.004, L, 0.004], [0, 0, Math.PI / 2]));
      },
      centre(g) {
        P(CYL, metal(C.acier), g, [0, 0.42, 0], [0.025, 0.84, 0.025]);
        [0.2, 0.45, 0.7].forEach(y => P(CYL, C.jaune, g, [0, y, 0.03], [0.018, 0.04, 0.018], [Math.PI / 2, 0, 0]));
        P(BOITE, C.encre2, g, [0, 0.02, 0], [0.1, 0.04, 0.1]);
      },
    },
    wire: {
      section(g, L, possede) {
        const pts = [];
        const tours = Math.max(2, Math.round(L * 7));
        for (let i = 0; i <= tours * 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          pts.push(new THREE.Vector3((i / (tours * 12)) * L, 0.16 + Math.sin(a) * 0.15, Math.cos(a) * 0.15));
        }
        P(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), tours * 40, 0.006, 4),
          metal('#9aa0a8', 0.5),
          g,
          [0, 0, 0],
          [1, 1, 1],
        );
        P(CYL, C.acierC, g, [L / 2, 0.3, 0], [0.004, L, 0.004], [0, 0, Math.PI / 2]);
        leLong(L, 0.09, true, (x, i) =>
          P(
            BOITE,
            C.acierC,
            g,
            [x, 0.16 + Math.sin(i * 2.3) * 0.15, Math.cos(i * 2.3) * 0.15],
            [0.004, 0.035, 0.004],
            [i, i * 2, 0],
          ),
        );
      },
      centre(g) {
        P(CYL6, metal(C.encre2), g, [0, 0.17, 0], [0.012, 0.34, 0.012]);
      },
    },
    fire: {
      garderSolo: true,
      section(g, L, possede) {
        tache(g, [L * 0.55, 0.004, 0], 0.32, 0x241a14, 0.95, 0.65);
        g.userData.feux = [flammes(g, [L * 0.5, 0, 0.05], 0.7, 3, 0.2), flammes(g, [L * 0.85, 0, -0.08], 0.6, 3, 0.2)];
      },
      maj(g, t, nuit, act, k) {
        const f = act === 'mourir' ? Math.max(0, 1 - k * 0.8) : act === 'agir' ? 1.4 : 1;
        (g.userData.feux || []).forEach((x, i) => x.maj(t + i * 2.1, f));
      },
    },
  };

  // hauteur de chaque mur (pour le pilier qui fait la jonction entre deux murs différents) et matière de ce pilier
  const HAUT_MUR = {
    bar: 0.8,
    palis: 0.86,
    barrier: 0.64,
    tire: 0.36,
    sand: 0.42,
    gabion: 0.68,
    modwall: 0.72,
    gate: 0.94,
    fen: 0.86,
  };
  const MUR = id => HAUT_MUR[id] !== undefined;
  // pilier de jonction entre deux murs différents, posé sur la frontière des cases : il prend la matière
  // du mur le plus haut (le mur bas vient s'appuyer contre lui) et cache le changement de profil
  function pilierJonction(g, x, a, b) {
    const haut = HAUT_MUR[a] >= HAUT_MUR[b] ? a : b,
      h = HAUT_MUR[haut] + 0.04,
      fam = FAMILLE[haut];
    const p = G();
    p.position.x = x;
    g.add(p);
    // semelle commune : un bloc de béton à demi enterré
    P(BOITE, roche('#6e6a62'), p, [0, 0.04, 0], [0.22, 0.08, 0.3]);
    if (fam === 'bois') {
      P(BOITE, bois(C.boisF), p, [0, h / 2, 0], [0.13, h, 0.13]);
      P(CONE4, bois(C.boisF), p, [0, h + 0.05, 0], [0.095, 0.1, 0.095], [0, Math.PI / 4, 0]);
      [0.2, h - 0.12].forEach(y => P(BOITE, metal(C.acier, 0.6), p, [0, y, 0], [0.142, 0.035, 0.142]));
    } else if (fam === 'metal') {
      P(BOITE, metal('#4a4e54', 0.5), p, [0, h / 2, 0], [0.1, h, 0.1]);
      P(BOITE, metal('#4a4e54', 0.5), p, [0, h + 0.015, 0], [0.13, 0.03, 0.13]);
      [0.25, h * 0.7].forEach(y => P(BOITE, metal(C.acierC, 0.3), p, [0, y, 0], [0.12, 0.05, 0.12]));
    } else {
      P(BOITE, roche(C.pierre), p, [0, h / 2, 0], [0.16, h, 0.16]);
      P(BOITE, roche(C.beton), p, [0, h + 0.02, 0], [0.19, 0.04, 0.19]);
    }
  }
  // socle de terre tassée sous l'ouvrage, continu d'une case à l'autre : tous les murs posent sur le même sol
  const TERRE = '#4e3d2a';
  const socleSection = (g, L) => {
    P(BOITE, uni(TERRE), g, [L / 2, 0.012, 0], [L, 0.024, 0.32]);
    herbeAuPied(g, L);
  };
  // quelques touffes d'herbe le long du socle, des deux côtés (une forme par couleur, sans contour)
  function herbeAuPied(g, L) {
    const parCouleur = {},
      herbes = ['#6a8a3a', '#8aa04a', '#a8a858'];
    const n = Math.max(1, Math.round(L * 3));
    for (let t = 0; t < n; t++) {
      const x = R(0.08, L - 0.04),
        z = (R(0, 1) < 0.5 ? -1 : 1) * R(0.15, 0.2);
      for (let i = 0; i < 5; i++) {
        const h = R(0.06, 0.12);
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(x + R(-0.03, 0.03), h / 2, z + R(-0.02, 0.02)),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-0.35, 0.35), 0, R(-0.35, 0.35))),
          new THREE.Vector3(0.011, h, 0.011),
        );
        const geo = CONE.toNonIndexed().applyMatrix4(m);
        ['uv', 'uv2'].forEach(a => geo.deleteAttribute(a));
        (parCouleur[herbes[i % 3]] = parCouleur[herbes[i % 3]] || []).push(geo);
      }
    }
    for (const coul in parCouleur) {
      const geo = THREE.BufferGeometryUtils.mergeBufferGeometries(parCouleur[coul]);
      if (!geo) continue;
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, matSol[coul] || (matSol[coul] = new THREE.MeshLambertMaterial({ color: coul }))));
    }
  }
  const socleCentre = g => P(CYL6, uni(TERRE), g, [0, 0.012, 0], [0.17, 0.024, 0.17]);
  // contour ouvert à la frontière des cases : sans ça, chaque demi-section ferme son bout d'un trait sombre
  // et le mur paraît coupé en deux (surtout en jeu, où chaque case est une image à part)
  function ouvrirContour(section, L) {
    section.traverse(m => {
      if (!m.isMesh || !m.material.isShaderMaterial) return;
      const geo = m.geometry.clone(),
        pos = geo.attributes.position,
        nor = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++)
        if (pos.getX(i) > L - 0.004 && nor.getX(i) > 0.7) nor.setXYZ(i, 0, nor.getY(i), nor.getZ(i));
      nor.needsUpdate = true;
      m.geometry = geo;
    });
  }

  // installe it.raccorder(liens) sur un objet raccordable
  function raccordable(it, R0, id) {
    const corps = it.racine.children[0];
    let solo = null,
      ouvrage = null,
      usure = 0;
    const user = it.usure,
      majObjet = it.maj;
    // usure de l'ouvrage : sections penchées, puis affaissées
    const userOuvrage = () => {
      if (!ouvrage) return;
      ouvrage.userData.sections.forEach((s, i) => {
        s.rotation.x = usure >= 1 && i % 2 === 0 ? 0.08 : 0;
        s.position.y = usure >= 2 && i % 2 === 1 ? -0.12 : 0;
        s.scale.y = usure >= 2 && i % 2 === 1 ? 0.85 : 1;
      });
    };
    it.usure = n => {
      usure = n;
      if (user) user(n);
      userOuvrage();
    };
    it.maj = (dt, t, act, k) => {
      majObjet(dt, t, act, k);
      if (ouvrage && R0.maj) {
        const nuit = act !== 'attendre';
        ouvrage.userData.parties.forEach(g => R0.maj(g, t, nuit, act, k));
      }
    };
    it.raccorder = liens => {
      if (!solo) solo = corps.children.slice();
      if (ouvrage) corps.remove(ouvrage);
      ouvrage = null;
      // la Nappe de feu garde sa flaque au centre ; les murs remplacent leur tronçon seul par l'ouvrage
      const garderCentre = !!R0.garderSolo;
      solo.forEach(o => (o.visible = garderCentre || !liens.length));
      // dans un ouvrage, l'ombre portée suffit : pas de rond sombre sous chaque case
      it.racine.children.forEach(o => o.userData.ombreDouce && (o.visible = garderCentre || !liens.length));
      if (!liens.length) return;
      ouvrage = G();
      corps.add(ouvrage);
      const mur = MUR(id),
        bouts = [];
      const sections = liens.map(([dx, dz, voisin]) => {
        const g = G(),
          L = Math.hypot(dx, dz) * 0.6,
          possede = dx > 0 || (dx === 0 && dz > 0);
        g.rotation.y = -Math.atan2(dz, dx);
        ouvrage.add(g);
        R0.section(g, L, possede);
        if (mur) socleSection(g, L);
        bouts.push(L);
        // jonction avec un mur différent : une seule des deux cases pose le pilier (dans son propre groupe)
        if (mur && voisin && voisin !== id && MUR(voisin) && possede) {
          const j = G();
          j.rotation.y = g.rotation.y;
          ouvrage.add(j);
          pilierJonction(j, L, id, voisin);
        }
        return g;
      });
      const parties = sections.slice();
      if (R0.centre) {
        const droit = liens.length === 2 && liens[0][0] === -liens[1][0] && liens[0][1] === -liens[1][1];
        const c = G();
        // le poteau central suit l'axe du premier tronçon (chevalet de la barrière, pieux penchés vers l'extérieur…)
        c.rotation.y = -Math.atan2(liens[0][1], liens[0][0]);
        ouvrage.add(c);
        R0.centre(c, liens.length, !droit);
        if (mur) socleCentre(c);
        parties.push(c);
      }
      ouvrage.userData = { sections, parties };
      PK.fusionnerPieces(ouvrage);
      sections.forEach((g, i) => ouvrirContour(g, bouts[i]));
      userOuvrage();
    };
  }
  LISTE.forEach(E => {
    const R0 = RACCORDS[E.id];
    if (!R0) return;
    const faire = E.faire;
    E.famille = FAMILLE[E.id];
    E.faire = ctx => {
      const it = faire(ctx);
      raccordable(it, R0, E.id);
      return it;
    };
  });
  // liens d'un plan de cases (règle du jeu) : { cle: [dx, dz]… } pour les objets raccordables
  function liensDuPlan(cases) {
    const ici = new Map(cases.map(c => [c.col + ',' + c.lig, c]));
    // v343 : tous les murs se raccordent entre eux, quelle que soit leur matière (chaque moitié garde la sienne)
    const MURS = { bois: 1, metal: 1, pierre: 1 };
    const fam = c => {
      const f = (c && FAMILLE[c.id]) || null;
      return MURS[f] ? 'mur' : f;
    };
    const out = new Map();
    cases.forEach(c => {
      const f = fam(c);
      const liens = [];
      if (f)
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dz) continue;
            const coinsPleins =
              fam(ici.get(c.col + dx + ',' + c.lig)) === f && fam(ici.get(c.col + ',' + (c.lig + dz))) === f;
            // le feu va en croix ; en diagonale seulement pour boucher le milieu d'un bloc plein
            if (EN_CROIX[f] && dx && dz && !coinsPleins) continue;
            if (fam(ici.get(c.col + dx + ',' + (c.lig + dz))) !== f) continue;
            // pas de diagonale si un des deux coins fait déjà partie de l'ouvrage (évite les croisements)
            if (
              !EN_CROIX[f] &&
              dx &&
              dz &&
              (fam(ici.get(c.col + dx + ',' + c.lig)) === f || fam(ici.get(c.col + ',' + (c.lig + dz))) === f)
            )
              continue;
            liens.push([dx, dz, ici.get(c.col + dx + ',' + (c.lig + dz)).id]);
          }
      out.set(c, liens);
    });
    return out;
  }

  // cadrage d'un objet seul (1 = un survivant debout)
  const CADRES = { tower: 1.3, scare: 1.1, radio: 1.05 };
  LISTE.forEach(E => (E.cadre = CADRES[E.id] || 0.9));
  const LOTS = ['Défenses', 'Postes', 'Pièges'];
  return { LOTS, LISTE, effets, fusionnerPieces: PK.fusionnerPieces, C, FAMILLE, liensDuPlan };
};
