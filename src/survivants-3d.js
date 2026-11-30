/* Survivants 3D de Barricard (maquette « Barricard survivants 3D ») : habillage du corps Mixamo X Bot pour chaque
   survivant du jeu, sur le modèle des zombies (src/zombies-3d.js, dont on reprend les outils d'habillage).
   Couleurs, coiffures, couvre-chefs et objets relevés sur les sprites vus de haut (assets/art/sprites/) : c'est la vue
   du jeu, elle passe avant tout. Chaque survivant est décrit par des données, assemblées par des fonctions de construction.
   Les gestes viennent de assets/3d/survivants-clips.json. */
window.survivantsMixamo = function (THREE, M) {
  const O = M.outils;
  const { G, SPH, piece, tour, anneau, accroche, os } = O;
  const PI = Math.PI;

  // ---------- Matières, mises en cache par couleur ----------
  const cache = new Map();
  const memo = (cle, f) => (cache.has(cle) ? cache.get(cle) : cache.set(cle, f()).get(cle));
  const eclaircir = (c, k) =>
    '#' + new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)).getHexString();
  const tx = c => memo('t' + c, () => O.tissu(c)); // tissu
  const cr = c => memo('c' + c, () => O.cuir(c)); // cuir
  const hc = c => memo('h' + c, () => cheveuxPeints(c)); // cheveux peints en mèches (v338)
  // v338 : cheveux comme ceux des sprites dessinés — des mèches groupées (sillon sombre entre deux mèches, reflet clair
  // sur leur dos), de la racine (haut de la texture = sommet du crâne) vers les pointes. Raccord sans couture : chaque
  // mèche qui sort d'un bord est redessinée de l'autre côté (l'ancienne texture laissait une raie sombre).
  function cheveuxPeints(c) {
    return O.texture((g, S) => {
      O.fond(g, S, c);
      let graine = 7;
      const hasard = (a, b) => a + (b - a) * ((graine = (graine * 16807) % 2147483647) / 2147483647);
      const meche = (x, larg, coul, alpha) => {
        g.strokeStyle = coul;
        g.globalAlpha = alpha;
        g.lineWidth = larg;
        g.lineCap = 'round';
        const ondule = hasard(-6, 6);
        for (const dx of [-S, 0, S]) {
          g.beginPath();
          g.moveTo(x + dx, -4);
          g.bezierCurveTo(x + dx + ondule, S * 0.35, x + dx - ondule, S * 0.7, x + dx + ondule * 0.5, S + 4);
          g.stroke();
        }
      };
      const sombre = eclaircir(c, -0.45),
        clair = eclaircir(c, 0.32),
        n = 22;
      for (let i = 0; i < n; i++) {
        const x = (i / n) * S + hasard(-3, 3);
        meche(x, hasard(2.5, 4), sombre, 0.55); // sillon entre deux mèches
        meche(x + S / n / 2, hasard(4, 7), clair, 0.35); // dos de la mèche
        meche(x + S / n / 2 + hasard(-2, 2), 1.5, eclaircir(c, 0.5), 0.3); // reflet fin
      }
      g.globalAlpha = 1;
      // racines plus sombres au sommet du crâne, comme l'ombre des dessins
      const ombre = g.createLinearGradient(0, 0, 0, S * 0.25);
      ombre.addColorStop(0, 'rgba(0,0,0,.28)');
      ombre.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ombre;
      g.fillRect(0, 0, S, S * 0.25);
    }, 256);
  }
  const uni = c => memo('u' + c, () => O.texture((g, S) => O.fond(g, S, c), 16)); // aplat (peinture, plastique)
  const metal = c =>
    memo('m' + c, () =>
      O.texture((g, S) => {
        const d = g.createLinearGradient(0, 0, S, S);
        d.addColorStop(0, eclaircir(c, -0.25));
        d.addColorStop(0.5, eclaircir(c, 0.22));
        d.addColorStop(1, eclaircir(c, -0.3));
        g.fillStyle = d;
        g.fillRect(0, 0, S, S);
        O.taches(g, S, 12, 'rgba(0,0,0,.5)', 3, 10, 0.15);
      }),
    );
  // bois veiné : fibres dans le sens du manche
  const bois = c =>
    memo('b' + c, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        O.fibres(g, S, 500, eclaircir(c, -0.35), 0.5, 40, PI / 2);
        O.fibres(g, S, 200, eclaircir(c, 0.25), 0.35, 30, PI / 2);
      }),
    );
  const paille = memo('paille', () =>
    O.texture((g, S) => {
      O.fond(g, S, '#c8a060');
      for (let y = 0; y < S; y += 10) {
        g.fillStyle = y % 20 ? 'rgba(110,70,25,.4)' : 'rgba(240,215,160,.22)';
        g.fillRect(0, y, S, 5);
      }
      O.fibres(g, S, 300, '#8a6430', 0.4, 12);
    }),
  );
  // v338 : aciers plus sombres, comme le métal bleuté des sprites (vus du dessus sous le soleil, ils viraient au blanc) ;
  // le contour noir les détache de l'herbe
  const ACIER = metal('#848a92'),
    ACIER_SOMBRE = metal('#545a63'),
    TRANCHANT = metal('#dfe4ea'), // v338 : fil clair des lames, comme le biseau éclairé des sprites
    LAITON = metal('#c8a040'),
    NOIR = cr('#26221e'),
    BLANC = tx('#efe6d2'),
    BOIS = bois('#8a5a32'),
    BOIS_FONCE = bois('#5a3a22');
  const lumineux = c => memo('l' + c, () => new THREE.MeshBasicMaterial({ color: c }));
  // pièce sans contour qui brille (flammes, verre de lanterne, étincelles) : gardée à part par fusionner
  function lueur(geo, c, parent, pos, sc, rot) {
    const m = new THREE.Mesh(geo, lumineux(c));
    m.position.set(...pos);
    m.scale.set(...sc);
    if (rot) m.rotation.set(...rot);
    m.userData.oeil = true;
    parent.add(m);
    return m;
  }

  // Flamme de torche (v331) : groupe redressé vers le ciel à chaque image et qui vacille (animerFlammes), halo orange
  // translucide autour d'un cœur jaune ; vu du dessus, une tache de feu claire au bout du manche.
  const halo = memo('haloFlamme', () =>
    Object.assign(new THREE.MeshBasicMaterial({ color: '#ff6a10', transparent: true, opacity: 0.5 }), {
      depthWrite: false,
    }),
  );
  function flamme(parent, pos) {
    const f = new THREE.Group();
    f.position.set(...pos);
    f.userData.flamme = true;
    parent.add(f);
    const h = new THREE.Mesh(CONE, halo);
    h.position.set(0, 0.1, 0);
    h.scale.set(0.07, 0.2, 0.07);
    h.userData.oeil = true;
    f.add(h);
    lueur(CONE, '#ffd040', f, [0, 0.07, 0], [0.048, 0.14, 0.048]);
    lueur(SPH, '#fff6d0', f, [0, 0.025, 0], [0.04, 0.04, 0.04]);
  }
  // Armes lourdes tenues pointées vers l'avant pendant le tir (v333) : Gunplay, la seule animation trouvée pour le
  // bazooka, le dresse vers le ciel ; on le pose sur l'épaule, vers la cible, selon un poids (0 : animation seule).
  const VISE_AVANT = { bazooka: true };
  const RECUL = { rocket: 0.22 }; // recul du corps à chaque tir (mètres)
  const qVise = new THREE.Quaternion(),
    qParent = new THREE.Quaternion(),
    qAxe = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI / 2 - 0.12); // canon (+Y) vers l'avant (+Z), un peu relevé
  // v334 : pendant le tir, le tube est posé sur l'épaule droite (son milieu juste au-dessus de l'articulation), pointé
  // vers l'avant ; les mains de Gunplay, levées près du visage, le tiennent. Hors tir, il revient dans la main.
  const MILIEU_TUBE = new THREE.Vector3(0.1, 0.08, 0), // milieu du tube dans le repère de la main (voir ARMES.bazooka)
    SUR_EPAULE = new THREE.Vector3(-0.14, 0.08, -0.05), // au-dessus de l'épaule, un peu en arrière (repère de la scène, m)
    vA = new THREE.Vector3(),
    vB = new THREE.Vector3(),
    vEchelle = new THREE.Vector3();
  function animerArmes(obj, poids) {
    if (!obj.__vise) {
      obj.__vise = [];
      obj.traverse(o => o.userData.viseAvant && obj.__vise.push(o));
      obj.__vise.forEach(o => ((o.__q0 = o.quaternion.clone()), (o.__p0 = o.position.clone())));
      obj.traverse(o => {
        if (!obj.__epaule && o.isBone && /RightArm$/.test(o.name)) obj.__epaule = o;
      });
    }
    for (const g of obj.__vise) {
      g.quaternion.copy(g.__q0);
      g.position.copy(g.__p0);
      if (poids <= 0.001 || !obj.__epaule) continue;
      const k = Math.min(1, poids);
      // dans la scène, le survivant regarde toujours vers +z (le jeu tourne l'image, pas le modèle)
      qVise.copy(qAxe); // orientation voulue dans le monde
      // position voulue du pivot (le poing) pour que le milieu du tube repose sur l'épaule
      g.getWorldScale(vEchelle);
      obj.__epaule.getWorldPosition(vA).add(vB.copy(SUR_EPAULE).multiplyScalar(vEchelle.y));
      vA.sub(vB.copy(MILIEU_TUBE).multiply(vEchelle).applyQuaternion(qVise));
      g.parent.worldToLocal(vA);
      g.position.lerp(vA, k);
      g.parent.getWorldQuaternion(qParent);
      qVise.premultiply(qParent.invert()); // ramenée dans le repère de la main
      g.quaternion.slerp(qVise, k);
    }
  }
  const reculDe = Z => RECUL[Z.id] || 0;
  const qFlamme = new THREE.Quaternion();
  function animerFlammes(obj, t) {
    if (!obj.__flammes) {
      obj.__flammes = [];
      obj.traverse(o => o.userData.flamme && obj.__flammes.push(o));
    }
    for (const f of obj.__flammes) {
      f.parent.getWorldQuaternion(qFlamme);
      f.quaternion.copy(qFlamme.invert()); // pointe toujours vers le haut, quelle que soit la main
      const k = 1 + 0.16 * Math.sin(t * 17 + f.id) + 0.08 * Math.sin(t * 29 + f.id * 2.3);
      f.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    }
  }

  // ---------- Formes ----------
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 18),
    BOITE = new THREE.BoxGeometry(1, 1, 1),
    CONE = new THREE.ConeGeometry(1, 1, 12),
    DOME = new THREE.SphereGeometry(1, 28, 12, 0, PI * 2, 0, PI / 2);
  // cylindre couché le long d'un axe ('x', 'y' ou 'z') : centre, rayon, longueur
  function barre(tex, parent, axe, centre, r, long) {
    const rot = axe === 'x' ? [0, 0, PI / 2] : axe === 'z' ? [PI / 2, 0, 0] : [0, 0, 0];
    return piece(CYL, tex, parent, centre, [r, long, r], rot);
  }
  // profil plat découpé puis épaissi (lames, crosses, silhouettes d'armes) : points [x, y], épaisseur le long de z
  const cacheProfils = new Map();
  function profil(pts, ep, trous) {
    const cle = JSON.stringify([pts, ep, trous]);
    if (cacheProfils.has(cle)) return cacheProfils.get(cle);
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    (trous || []).forEach(([x, y, r]) => {
      const h = new THREE.Path();
      h.absarc(x, y, r, 0, PI * 2, true);
      s.holes.push(h);
    });
    const b = Math.min(0.004, ep * 0.3);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: ep,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 1,
      curveSegments: 8,
    });
    g.translate(0, 0, -ep / 2);
    g.computeVertexNormals();
    cacheProfils.set(cle, g);
    return g;
  }
  // ellipse en points (pour les profils)
  const ellipse = (rx, ry, n = 20, a0 = 0, a1 = PI * 2) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [Math.cos(a) * rx, Math.sin(a) * ry];
    });
  // tube le long d'une suite de points
  const tube = (pts, r, seg = 24) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 7);
  // pièce sans contour, vue des deux côtés (voiles, rideaux de cheveux)
  function voile(geo, tex, parent, pos, sc, rot) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshToonMaterial({ map: tex, gradientMap: O.degrade, side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.scale.set(...sc);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  // ---------- Repère de la tête ----------
  // La tête mesurée est ramenée à une sphère de rayon R = 0,104 centrée en C ; le visage regarde vers +z.
  const R = 0.104,
    C = [0, 0.02, -0.01];
  // Calotte : coque posée sur le crâne, mèches dessinées du sommet vers le bas (c'est ce qu'on voit d'en haut).
  // bas : jusqu'où elle descend (0 = sommet, 1 = menton) ; front : hauteur de la ligne du front
  const cacheCalottes = new Map();
  // deux morceaux de sphère : le dessus du crâne jusqu'à la ligne du front, puis l'arrière et les côtés jusqu'à « bas »,
  // ouverts devant pour dégager le visage (joues : 1 = couvre aussi les joues, comme un voile)
  function calotteGeo(bas, front, joues) {
    const cle = [bas, front, joues].join();
    if (cacheCalottes.has(cle)) return cacheCalottes.get(cle);
    const t0 = Math.acos(Math.max(-0.9, Math.min(0.95, front))),
      ouvert = joues ? 0.75 : 1.1;
    const dessus = new THREE.SphereGeometry(1, 36, 10, 0, PI * 2, 0, t0);
    const parts = [dessus];
    if (PI * bas > t0 + 0.02)
      parts.push(new THREE.SphereGeometry(1, 30, 10, PI / 2 + ouvert, PI * 2 - ouvert * 2, t0, PI * bas - t0));
    const g = THREE.BufferGeometryUtils.mergeBufferGeometries(parts.map(x => x.toNonIndexed()));
    g.computeVertexNormals();
    cacheCalottes.set(cle, g);
    return g;
  }
  function calotte(t, c, o = {}) {
    const k = R * Math.max(o.marge || 1.13, 1.1); // assez large pour que le crâne ne perce pas
    return piece(calotteGeo(o.bas || 0.56, o.front == null ? 0.26 : o.front, o.joues || 0), hc(c), t, C, [
      k,
      k,
      k * 1.02,
    ]);
  }
  const pos = (nx, ny, nz, r = R) => [C[0] + nx * r, C[1] + ny * r, C[2] + nz * r];
  // place une pièce sur la surface du crâne, orientée selon la normale (direction en coordonnées de sphère)
  function surCrane(geo, tex, t, n, sc, ecart = 1) {
    const v = new THREE.Vector3(...n).normalize();
    const m = piece(geo, tex, t, pos(v.x, v.y, v.z, R * ecart), sc);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    return m;
  }
  // tresse : maillons inclinés l'un sur l'autre, du point de départ vers le bas du dos
  function tresse(t, c, depart, n, taille = 1) {
    for (let i = 0; i < n; i++) {
      const m = piece(
        SPH,
        hc(c),
        t,
        [depart[0], depart[1] - i * 0.042 * taille, depart[2] - i * 0.012],
        [0.03 * taille * (1 - i * 0.04), 0.036 * taille, 0.026 * taille],
      );
      m.rotation.z = i % 2 ? 0.55 : -0.55;
    }
    const bout = depart[1] - n * 0.042 * taille;
    piece(
      anneau(0.016, 0.007),
      uni('#b2282a'),
      t,
      [depart[0], bout + 0.01, depart[2] - n * 0.012],
      [1, 1, 1],
      [PI / 2, 0, 0],
    );
    piece(CONE, hc(c), t, [depart[0], bout - 0.02, depart[2] - n * 0.012], [0.022, 0.05, 0.018], [PI, 0, 0]);
  }
  function chignon(t, c, ou) {
    const haut = ou === 'haut',
      p = haut ? pos(0, 0.95, -0.3, R * 1.1) : pos(0, 0.45, -0.95, R * 1.08);
    const b = piece(SPH, hc(c), t, p, [0.05, 0.045, 0.05]);
    if (haut) b.rotation.x = -0.3;
    // spirale de mèches autour du chignon, et le lien
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2,
        q = [
          p[0] + Math.cos(a) * 0.035,
          p[1] + (haut ? 0.012 : Math.sin(a) * 0.035),
          p[2] + (haut ? Math.sin(a) * 0.035 : 0.01),
        ];
      piece(SPH, hc(eclaircir(c, -0.1)), t, q, [0.022, 0.02, 0.022]).rotation.y = a;
    }
    piece(
      anneau(0.03, 0.008),
      uni('#2a2220'),
      t,
      haut ? [p[0], p[1] - 0.03, p[2]] : [p[0], p[1], p[2] + 0.03],
      [1, 1, 1],
      haut ? [PI / 2, 0, 0] : [0, 0, 0],
    );
  }

  // ---------- Coiffures ----------
  const COIFFURES = {
    // v338 : quelques touffes aplaties sur le dessus, pour casser l'effet de casque lisse vu d'en haut
    court(t, c) {
      calotte(t, c, { bas: 0.52 });
      for (let i = 0; i < 12; i++) {
        const a = i * 2.39996,
          y = 0.35 + (i / 12) * 0.6,
          r = Math.sqrt(1 - y * y);
        surCrane(
          SPH,
          hc(i % 3 ? c : eclaircir(c, -0.18)),
          t,
          [Math.cos(a) * r, y, Math.sin(a) * r - 0.2],
          [0.034, 0.016, 0.03],
          1.12,
        );
      }
    },
    // carré : descend jusqu'au menton sur les côtés
    carre: (t, c) => calotte(t, c, { bas: 0.7, front: 0.35, marge: 1.12 }),
    long(t, c) {
      calotte(t, c, { bas: 0.62, marge: 1.1 });
      // mèches qui encadrent le visage
      [-1, 1].forEach(s =>
        piece(SPH, hc(c), t, [s * 0.098, C[1] - 0.07, C[2] + 0.02], [0.03, 0.12, 0.055], [0, 0, s * 0.08]),
      );
      // rideau de cheveux dans le dos, jusqu'aux épaules
      voile(
        new THREE.CylinderGeometry(1, 1.15, 1, 24, 1, true, PI / 2 + 0.25, PI - 0.5),
        hc(c),
        t,
        [C[0], C[1] - 0.12, C[2] - 0.01],
        [0.112, 0.2, 0.11],
      );
    },
    queue(t, c) {
      calotte(t, c, { bas: 0.58 });
      const p = pos(0, 0.5, -0.9, R * 1.1);
      piece(anneau(0.022, 0.008), uni('#2a2220'), t, p, [1, 1, 1], [0.6, 0, 0]);
      for (let i = 0; i < 5; i++)
        piece(
          SPH,
          hc(c),
          t,
          [0, p[1] - 0.01 - i * 0.045, p[2] - 0.03 - i * 0.012],
          [0.032 - i * 0.004, 0.045, 0.03 - i * 0.003],
          [0.3, 0, 0],
        );
    },
    tresse(t, c) {
      calotte(t, c, { bas: 0.6 });
      tresse(t, c, pos(0, -0.05, -1.2, R), 7); // assez loin du crâne pour dépasser d'un casque
    },
    tresses(t, c) {
      calotte(t, c, { bas: 0.6 });
      [-1, 1].forEach(s => tresse(t, c, [s * 0.075, C[1] - 0.04, C[2] - 0.05], 5, 0.85));
    },
    chignon(t, c) {
      calotte(t, c, { bas: 0.58 });
      chignon(t, c, 'nuque');
    },
    // couettes : deux touffes nouées sur les côtés, en mèches pointues comme sur les illustrations
    couettes(t, c) {
      calotte(t, c, { bas: 0.58, marge: 1.08 });
      [-1, 1].forEach(s => {
        const n = pos(s * 0.85, 0.35, -0.45, R * 1.1);
        piece(anneau(0.018, 0.007), uni('#2a2420'), t, n, [1, 1, 1], [0, PI / 2, 0]);
        for (let i = 0; i < 5; i++) {
          const m = piece(
            CONE,
            hc(c),
            t,
            [n[0] + s * 0.03, n[1] - 0.02 + (i - 2) * 0.012, n[2] - 0.01 + (i % 2) * 0.015],
            [0.022, 0.12, 0.018],
          );
          m.rotation.set((i - 2) * 0.25, 0, s * (1.9 + (i % 3) * 0.2));
        }
      });
    },
    chignonHaut(t, c) {
      calotte(t, c, { bas: 0.58 });
      chignon(t, c, 'haut');
    },
    // boucles serrées : des dizaines de petites boules sur la calotte
    boucles(t, c) {
      calotte(t, c, { bas: 0.6, marge: 1.05 });
      for (let i = 0; i < 46; i++) {
        const y = 1 - (i / 46) * 1.2,
          r = Math.sqrt(Math.max(0, 1 - y * y)),
          a = i * 2.39996;
        const n = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (n[2] > 0.25 && n[1] < 0.5) continue;
        piece(SPH, hc(i % 3 ? c : eclaircir(c, 0.15)), t, pos(...n, R * 1.12), [0.032, 0.03, 0.032]).rotation.y = a;
      }
    },
    // cheveux dressés en pointes
    herisse(t, c) {
      calotte(t, c, { bas: 0.55 });
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39996,
          y = 0.2 + (i / 18) * 0.8,
          r = Math.sqrt(1 - y * y),
          n = [Math.cos(a) * r, y, Math.sin(a) * r - 0.2];
        if (n[2] > 0.5) continue;
        surCrane(CONE, hc(c), t, n, [0.03, 0.09, 0.03], 1.25);
      }
    },
    // crête iroquoise et longue mèche dans le dos
    crete(t, c) {
      calotte(t, c, { bas: 0.5, marge: 1.01 });
      for (let i = 0; i < 8; i++) {
        const a = -0.7 + i * 0.32;
        surCrane(CONE, hc(c), t, [0, Math.cos(a), -Math.sin(a)], [0.02, 0.11, 0.045], 1.15).rotateX(-0.25);
      }
      for (let i = 0; i < 5; i++)
        piece(SPH, hc(c), t, [0, C[1] - 0.04 - i * 0.05, C[2] - 0.12 - i * 0.01], [0.028, 0.05, 0.022]);
    },
    // crâne dégarni : couronne de cheveux autour de la nuque
    couronne(t, c) {
      const g = new THREE.SphereGeometry(1, 30, 6, 0, PI * 2, PI * 0.36, PI * 0.2);
      piece(g, hc(c), t, C, [R * 1.06, R * 1.06, R * 1.08]).rotation.x = -0.35;
    },
    dreads(t, c) {
      calotte(t, c, { bas: 0.52 });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * PI * 2,
          n = new THREE.Vector3(
            Math.cos(a) * 0.8,
            0.55 + 0.35 * Math.sin(i * 2.1),
            Math.sin(a) * 0.8 - 0.3,
          ).normalize();
        if (n.z > 0.45) continue;
        surCrane(CYL, hc(c), t, n.toArray(), [0.013, 0.13, 0.013], 1.55);
      }
    },
    ebouriffe(t, c) {
      calotte(t, c, { bas: 0.58, marge: 1.1 });
      for (let i = 0; i < 22; i++) {
        const a = i * 2.39996,
          y = 0.1 + (i / 22) * 0.85,
          r = Math.sqrt(1 - y * y);
        surCrane(
          SPH,
          hc(i % 2 ? c : eclaircir(c, -0.15)),
          t,
          [Math.cos(a) * r, y, Math.sin(a) * r - 0.25],
          [0.04, 0.035, 0.03],
          1.15,
        );
      }
    },
    chauve: () => {},
  };

  // ---------- Couvre-chefs ----------
  // bord de chapeau : anneau épaissi, relevé sur les côtés (cow-boy) ou plat
  const cacheBords = new Map();
  function bordGeo(rx, rz, trou, releve, avant) {
    const cle = [rx, rz, trou, releve, avant].join();
    if (cacheBords.has(cle)) return cacheBords.get(cle);
    const s = new THREE.Shape(ellipse(rx, rz, 40).map(([x, y]) => new THREE.Vector2(x, y)));
    const h = new THREE.Path();
    h.absarc(0, 0, trou, 0, PI * 2, true);
    s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
      curveSegments: 24,
    });
    g.rotateX(-PI / 2); // à plat : la forme passe du plan xy au plan xz
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, p.getY(i) + releve * x * x - avant * Math.max(0, z) * z);
    }
    g.computeVertexNormals();
    cacheBords.set(cle, g);
    return g;
  }
  // calotte de chapeau tournée, avec le creux du dessus et le pincement avant du cow-boy
  function calotteChapeau(profilPts, creux, pince) {
    const g = tour(profilPts);
    if (creux || pince) {
      const p = g.attributes.position;
      let haut = 0;
      for (let i = 0; i < p.count; i++) haut = Math.max(haut, p.getY(i));
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          h = y / haut;
        let ny = y;
        if (creux && Math.abs(x) < 0.03) ny -= creux * (1 - Math.abs(x) / 0.03) * h * h; // creux du sommet
        const nx = z > 0 && pince ? x * (1 - pince * h * h * (z / 0.1)) : x; // pincé devant
        p.setXYZ(i, nx, ny, z);
      }
      g.computeVertexNormals();
    }
    return g;
  }
  const CHAPEAUX = {
    cowboy(t, c) {
      const y0 = C[1] + 0.045;
      piece(bordGeo(0.175, 0.19, 0.085, 3, 0.8), cr(c), t, [0, y0, C[2]]);
      piece(
        calotteChapeau(
          [
            [0, 0],
            [0.098, 0],
            [0.096, 0.03],
            [0.088, 0.08],
            [0.07, 0.105],
            [0.03, 0.112],
            [0, 0.11],
          ],
          0.018,
          0.3,
        ),
        cr(c),
        t,
        [0, y0, C[2]],
        [1, 1, 1.08],
      );
      // v339 : ruban plus large, visible d'en haut tout autour de la calotte comme sur les sprites
      piece(anneau(0.098, 0.013), cr(eclaircir(c, -0.5)), t, [0, y0 + 0.022, C[2]], [1, 1, 1.08], [PI / 2, 0, 0]);
    },
    scout(t, c) {
      const y0 = C[1] + 0.05;
      piece(bordGeo(0.2, 0.2, 0.085, 0.3, 0.2), tx(c), t, [0, y0, C[2]]);
      piece(
        calotteChapeau(
          [
            [0, 0],
            [0.098, 0],
            [0.09, 0.07],
            [0.06, 0.1],
            [0, 0.1],
          ],
          0.025,
          0.2,
        ),
        tx(c),
        t,
        [0, y0, C[2]],
      );
      piece(anneau(0.096, 0.013), cr(eclaircir(c, -0.5)), t, [0, y0 + 0.02, C[2]], [1, 1, 1], [PI / 2, 0, 0]);
    },
    paille(t) {
      const y0 = C[1] + 0.05;
      piece(bordGeo(0.25, 0.25, 0.085, 0.4, 0.3), paille, t, [0, y0, C[2]]);
      piece(
        calotteChapeau([
          [0, 0],
          [0.098, 0],
          [0.095, 0.05],
          [0.08, 0.075],
          [0, 0.08],
        ]),
        paille,
        t,
        [0, y0, C[2]],
      );
      piece(anneau(0.097, 0.01), uni('#a8322a'), t, [0, y0 + 0.012, C[2]], [1, 1, 1], [PI / 2, 0, 0]);
    },
    // grand chapeau à plume de la dresseuse
    plume(t, c) {
      const g = G();
      g.position.set(0, C[1] + 0.055, C[2]);
      g.rotation.z = -0.2;
      t.add(g);
      piece(bordGeo(0.24, 0.22, 0.085, 0.8, -0.4), tx(c), g);
      piece(
        calotteChapeau(
          [
            [0, 0],
            [0.1, 0],
            [0.1, 0.06],
            [0.08, 0.09],
            [0, 0.09],
          ],
          0.02,
          0,
        ),
        tx(c),
        g,
      );
      piece(anneau(0.1, 0.012), LAITON, g, [0, 0.015, 0], [1, 1, 1], [PI / 2, 0, 0]);
      piece(
        profil(
          [
            [0, 0],
            [0.05, 0.08],
            [0.06, 0.2],
            [0.03, 0.3],
            [0.01, 0.2],
            [-0.01, 0.08],
          ],
          0.008,
        ),
        tx('#f1ece0'),
        g,
        [-0.08, 0.04, -0.02],
      ).rotation.set(-1.0, 0.4, 0.9);
      piece(
        profil(
          [
            [0, 0],
            [0.035, 0.06],
            [0.04, 0.16],
            [0.01, 0.2],
            [-0.01, 0.06],
          ],
          0.008,
        ),
        tx('#b88ad0'),
        g,
        [-0.06, 0.05, -0.04],
      ).rotation.set(-1.2, 0.2, 0.6);
    },
    casquette(t, c) {
      piece(DOME, tx(c), t, [C[0], C[1] + 0.005, C[2]], [0.118, 0.11, 0.122]);
      piece(profil(ellipse(0.075, 0.08, 16, 0, PI), 0.008), tx(eclaircir(c, -0.1)), t, [
        0,
        C[1] + 0.03,
        C[2] + 0.1,
      ]).rotation.set(PI / 2 - 0.25, 0, 0);
      piece(SPH, tx(c), t, [0, C[1] + 0.115, C[2]], [0.012, 0.008, 0.012]);
    },
    // casquette plate (gavroche) en tweed
    plate(t, c) {
      piece(SPH, tx(c), t, [0, C[1] + 0.07, C[2] + 0.012], [0.12, 0.055, 0.135]);
      piece(profil(ellipse(0.075, 0.055, 16, 0, PI), 0.008), tx(eclaircir(c, -0.12)), t, [
        0,
        C[1] + 0.055,
        C[2] + 0.115,
      ]).rotation.set(PI / 2 - 0.15, 0, 0);
      piece(SPH, tx(eclaircir(c, -0.1)), t, [0, C[1] + 0.12, C[2] + 0.04], [0.012, 0.006, 0.012]);
    },
    // bonnet côtelé à revers
    bonnet(t, c) {
      const cote = memo('cote' + c, () =>
        O.texture((g, S) => {
          O.fond(g, S, c);
          g.fillStyle = 'rgba(0,0,0,.25)';
          for (let i = 0; i < S; i += 8) g.fillRect(i, 0, 3, S);
        }),
      );
      piece(new THREE.SphereGeometry(1, 28, 12, 0, PI * 2, 0, PI * 0.58), cote, t, C, [R * 1.12, R * 1.18, R * 1.14]);
      piece(
        anneau(0.115, 0.016),
        tx(eclaircir(c, -0.1)),
        t,
        [0, C[1] - 0.012, C[2]],
        [1, 1.04, 1],
        [PI / 2 - 0.08, 0, 0],
      );
    },
    casque(t, c, o = {}) {
      const g = tour(
        [
          [0, 0.125],
          [0.06, 0.118],
          [0.1, 0.09],
          [0.123, 0.04],
          [0.128, 0.0],
          [0.14, -0.012],
          [0.135, -0.02],
          [0.12, -0.012],
        ].reverse(),
      );
      piece(g, tx(c), t, [C[0], C[1] + 0.005, C[2]], [1, 1, 1.05]);
      piece(anneau(0.11, 0.004), cr('#3a3020'), t, [0, C[1] - 0.06, C[2] + 0.02], [1, 1, 1], [0.3, 0, 0]);
      if (o.croix) croix(t, '#c8302a', '#f1ece0', [0, C[1] + 0.132, C[2]], [-PI / 2, 0, 0], 0.05);
      if (o.bande) piece(anneau(0.128, 0.012), tx(o.bande), t, [0, C[1] + 0.035, C[2]], [1, 1, 1.05], [PI / 2, 0, 0]);
    },
    chantier(t, c) {
      const g = tour(
        [
          [0, 0.125],
          [0.065, 0.118],
          [0.105, 0.085],
          [0.12, 0.03],
          [0.122, 0.0],
          [0.145, -0.008],
          [0.145, -0.016],
          [0.12, -0.01],
        ].reverse(),
      );
      piece(g, uni(c), t, [C[0], C[1] + 0.012, C[2]], [1, 1, 1.08]);
      piece(BOITE, uni(eclaircir(c, -0.12)), t, [0, C[1] + 0.13, C[2]], [0.03, 0.025, 0.24]);
      piece(profil(ellipse(0.07, 0.04, 12, 0, PI), 0.006), uni(c), t, [0, C[1] + 0.004, C[2] + 0.13]).rotation.set(
        PI / 2 - 0.1,
        0,
        0,
      );
    },
    kepi(t, c) {
      piece(
        tour([
          [0, 0],
          [0.112, 0],
          [0.12, 0.075],
          [0, 0.075],
        ]),
        tx(c),
        t,
        [0, C[1] + 0.035, C[2]],
        [1, 1, 1.05],
      );
      piece(profil(ellipse(0.08, 0.06, 16, 0, PI), 0.007), NOIR, t, [0, C[1] + 0.035, C[2] + 0.11]).rotation.set(
        PI / 2 - 0.3,
        0,
        0,
      );
      piece(anneau(0.114, 0.008), LAITON, t, [0, C[1] + 0.05, C[2]], [1, 1, 1.05], [PI / 2, 0, 0]);
      piece(SPH, LAITON, t, [0, C[1] + 0.08, C[2] + 0.12], [0.014, 0.014, 0.006]);
    },
    hautDeForme(t, c) {
      piece(bordGeo(0.16, 0.17, 0.08, 1.5, 0), tx(c), t, [0, C[1] + 0.06, C[2]]);
      piece(CYL, tx(c), t, [0, C[1] + 0.14, C[2]], [0.088, 0.16, 0.092]);
      piece(CYL, uni('#b2282a'), t, [0, C[1] + 0.08, C[2]], [0.09, 0.025, 0.094]);
    },
    // voile de religieuse : coque sur la tête qui tombe dans le dos, bande blanche autour du visage
    cornette(t, c) {
      const v = c || '#1e1c1e';
      piece(calotteGeo(0.62, 0.15, 1), tx(v), t, C, [R * 1.16, R * 1.16, R * 1.2]);
      voile(
        new THREE.CylinderGeometry(1, 1.4, 1, 24, 1, true, PI / 2 + 0.15, PI - 0.3),
        tx(v),
        t,
        [C[0], C[1] - 0.12, C[2] - 0.02],
        [0.12, 0.22, 0.12],
      );
      piece(anneau(0.11, 0.016), BLANC, t, [0, C[1] + 0.03, C[2] + 0.01], [1, 1, 1.1], [PI / 2 - 0.45, 0, 0]);
    },
    // nœud blanc sur le dessus (Sœur Pistole)
    noeud(t, c) {
      [-1, 1].forEach(s =>
        piece(SPH, tx(c), t, [s * 0.045, C[1] + 0.09, C[2] - 0.1], [0.045, 0.022, 0.03], [0.6, s * 0.3, s * 0.4]),
      );
      piece(SPH, tx(c), t, [0, C[1] + 0.09, C[2] - 0.1], [0.018, 0.018, 0.018]);
    },
    // bandana noué : coque de tissu à pois, nœud et deux pans dans la nuque
    bandana(t, c) {
      const tex = memo('band' + c, () =>
        O.tissu(c, (g, S) => {
          g.fillStyle = 'rgba(255,245,230,.85)';
          for (let x = 8; x < S; x += 24)
            for (let y = 8; y < S; y += 24) {
              g.beginPath();
              g.arc(x + (y % 48 ? 12 : 0), y, 3, 0, 6.3);
              g.fill();
            }
        }),
      );
      // v338 : par-dessus les cheveux (calotte à 1,13 R), sinon il disparaissait sous la coiffure
      piece(calotteGeo(0.5, 0.5, 0), tex, t, C, [R * 1.18, R * 1.18, R * 1.2]);
      const n = pos(0, 0.25, -1, R * 1.18);
      piece(SPH, tex, t, n, [0.025, 0.022, 0.02]);
      [-1, 1].forEach(s =>
        piece(BOITE, tex, t, [n[0] + s * 0.025, n[1] - 0.035, n[2] - 0.01], [0.03, 0.07, 0.006], [0.2, 0, s * 0.4]),
      );
    },
    // turban enroulé
    turban(t, c) {
      for (let i = 0; i < 3; i++)
        piece(
          anneau(0.1 - i * 0.012, 0.025),
          tx(i % 2 ? eclaircir(c, -0.1) : c),
          t,
          [0, C[1] + 0.04 + i * 0.028, C[2] - 0.005],
          [1, 1, 1.05],
          [PI / 2 + (i % 2 ? 0.12 : -0.12), 0, 0],
        );
      piece(SPH, tx(c), t, [0, C[1] + 0.1, C[2]], [0.07, 0.04, 0.075]);
    },
    // capuche de moine rabattue sur la nuque
    capuche(t, c) {
      voile(
        new THREE.SphereGeometry(1, 24, 12, PI * 0.15, PI * 1.7, PI * 0.25, PI * 0.5),
        tx(c),
        t,
        [C[0], C[1] - 0.07, C[2] - 0.04],
        [0.14, 0.12, 0.13],
        [0, PI, 0],
      );
    },
    gladiateur(t, c) {
      piece(DOME, ACIER, t, [C[0], C[1] + 0.005, C[2]], [0.125, 0.125, 0.13]);
      for (let i = 0; i < 9; i++) {
        const a = -0.9 + i * 0.25;
        piece(
          BOITE,
          tx(c),
          t,
          [0, C[1] + 0.13 * Math.cos(a) + 0.02, C[2] - 0.13 * Math.sin(a)],
          [0.02, 0.06, 0.04],
          [-a, 0, 0],
        );
      }
      piece(BOITE, ACIER, t, [0, C[1] - 0.02, C[2] + 0.115], [0.02, 0.09, 0.02]);
    },
    // casque de videur, rond et brillant, avec visière
    videur(t, c) {
      piece(
        tour(
          [
            [0, 0.13],
            [0.07, 0.122],
            [0.112, 0.09],
            [0.13, 0.03],
            [0.132, -0.04],
            [0.12, -0.06],
          ].reverse(),
        ),
        metal(c),
        t,
        C,
        [1, 1, 1.04],
      );
      piece(
        new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -0.9, 1.8),
        uni('#4a5260'),
        t,
        [0, C[1] - 0.005, C[2]],
        [0.136, 0.07, 0.14],
      );
    },
    couronne(t) {
      piece(CYL, LAITON, t, [0, C[1] + 0.11, C[2]], [0.08, 0.04, 0.08]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        piece(CONE, LAITON, t, [Math.cos(a) * 0.075, C[1] + 0.15, C[2] + Math.sin(a) * 0.075], [0.015, 0.04, 0.015]);
        piece(
          SPH,
          uni(i % 2 ? '#c8302a' : '#3a7ac8'),
          t,
          [Math.cos(a) * 0.081, C[1] + 0.11, C[2] + Math.sin(a) * 0.081],
          [0.01, 0.01, 0.01],
        );
      }
    },
    catch(t, c) {
      piece(SPH, tx(c), t, [C[0], C[1] - 0.005, C[2] + 0.005], [0.112, 0.125, 0.117]);
      [-1, 1].forEach(s =>
        piece(SPH, BLANC, t, [s * 0.04, C[1] - 0.02, C[2] + 0.1], [0.03, 0.02, 0.012], [0, 0, s * 0.3]),
      );
      piece(BOITE, BLANC, t, [0, C[1] + 0.06, C[2]], [0.02, 0.1, 0.24]);
    },
  };
  // croix (de soins, ou d'ornement) en relief : couleur, rond de fond, centre, rotation, taille
  function croix(parent, c, fond, centre, rot, k) {
    const g = G();
    g.position.set(...centre);
    if (rot) g.rotation.set(...rot);
    parent.add(g);
    if (fond) piece(CYL, tx(fond), g, [0, 0, -0.004], [k * 0.7, 0.004, k * 0.7], [PI / 2, 0, 0]);
    const forme = [
      [-1, -3],
      [1, -3],
      [1, -1],
      [3, -1],
      [3, 1],
      [1, 1],
      [1, 3],
      [-1, 3],
      [-1, 1],
      [-3, 1],
      [-3, -1],
      [-1, -1],
    ];
    piece(
      profil(
        forme.map(([x, y]) => [x * k * 0.2, y * k * 0.2]),
        0.004,
      ),
      uni(c),
      g,
    );
    return g;
  }

  // ---------- Visage (Y = place des yeux mesurée sur le modèle) ----------
  const VISAGE = {
    barbe: (t, Y, c) => piece(SPH, hc(c), t, [0, Y.y - 0.075, Y.z - 0.045], [0.075, 0.06, 0.05]),
    grandeBarbe: (t, Y, c) => piece(SPH, hc(c), t, [0, Y.y - 0.12, Y.z - 0.035], [0.07, 0.11, 0.05], [0.25, 0, 0]),
    moustache: (t, Y, c) =>
      [-1, 1].forEach(s =>
        piece(SPH, hc(c), t, [s * 0.022, Y.y - 0.05, Y.z - 0.01], [0.028, 0.009, 0.012], [0, 0, s * -0.25]),
      ),
    lunettes(t, Y, c) {
      [-1, 1].forEach(s => piece(anneau(0.017, 0.003), uni(c || '#2a2620'), t, [s * Y.x, Y.y, Y.z + 0.008]));
      piece(BOITE, uni(c || '#2a2620'), t, [0, Y.y, Y.z + 0.008], [Y.x * 2 - 0.034, 0.004, 0.004]);
    },
    // lunettes de mécano relevées sur le front (bien visibles d'en haut)
    lunettesFront(t, Y, c) {
      [-1, 1].forEach(s => {
        piece(CYL, cr('#3a3430'), t, [s * 0.038, C[1] + 0.07, C[2] + 0.085], [0.026, 0.02, 0.026]).rotation.x =
          PI / 2 - 0.9;
        lueur(SPH, c || '#9ad8e0', t, [s * 0.038, C[1] + 0.08, C[2] + 0.093], [0.02, 0.02, 0.008], [-0.9, 0, 0]);
      });
      piece(anneau(0.11, 0.008), cr('#3a3430'), t, [0, C[1] + 0.055, C[2]], [1, 1, 1.05], [PI / 2 - 0.6, 0, 0]);
    },
    // masque de soudeur relevé : plaque grise sur le front
    masqueSoudeur(t, Y, c) {
      const g = G();
      g.position.set(0, C[1] + 0.06, C[2] + 0.05);
      g.rotation.x = -0.9;
      t.add(g);
      piece(
        profil(
          [
            [-0.08, -0.09],
            [0.08, -0.09],
            [0.09, 0.06],
            [0.05, 0.1],
            [-0.05, 0.1],
            [-0.09, 0.06],
          ],
          0.025,
        ),
        metal(c || '#6a6e74'),
        g,
        [0, 0, 0.06],
      );
      piece(BOITE, uni('#2a5a3a'), g, [0, 0.02, 0.075], [0.09, 0.03, 0.006]);
    },
  };

  // ---------- Accessoires du corps (positions en cm dans le repère de l'os, formes en mètres) ----------
  // bretelles : devant, par-dessus l'épaule (vu d'en haut) et derrière
  function bretelles(r, tex, large = 0.035) {
    [-1, 1].forEach(s => {
      const p = accroche(r, 'Spine2', [s * 7, 0, 0]);
      piece(BOITE, tex, p, [0, 0, 0.115], [large, 0.28, 0.012]);
      piece(BOITE, tex, p, [0, 0, -0.115], [large, 0.28, 0.012]);
      piece(BOITE, tex, accroche(r, 'Spine2', [s * 7, 16, 0]), [0, 0, 0], [large, 0.012, 0.24]);
    });
  }
  const CORPS = {
    tablier: (r, c) =>
      piece(BOITE, tx(c), accroche(r, 'Hips', [0, 4, 13]), [0, -0.16, 0], [0.26, 0.36, 0.015], [-0.08, 0, 0]),
    foulard(r, c) {
      const f = accroche(r, 'Neck', [0, 2, 0]);
      piece(anneau(0.065, 0.024), tx(c), f, [0, 0, 0.01], [1, 1, 1], [PI / 2, 0, 0]);
      piece(CONE, tx(c), f, [0, -0.05, 0.08], [0.045, 0.08, 0.015], [PI, 0, 0]);
      // nœud dans la nuque et ses deux pans (bien visibles d'en haut)
      piece(SPH, tx(c), f, [0, 0.01, -0.075], [0.03, 0.025, 0.025]);
      [-1, 1].forEach(s =>
        piece(BOITE, tx(c), f, [s * 0.03, -0.01, -0.09], [0.05, 0.012, 0.03], [0, s * 0.4, s * 0.3]),
      );
    },
    // grand col blanc, rond sur les épaules (bien visible d'en haut)
    col: (r, c) => piece(CYL, tx(c || '#f1ece0'), accroche(r, 'Neck', [0, -3, 0]), [0, 0, 0], [0.11, 0.02, 0.1]),
    ceinture: (r, c) =>
      piece(anneau(0.15, 0.02), cr(c), accroche(r, 'Hips', [0, 6, 0]), [0, 0, 0], [1, 0.78, 1], [PI / 2, 0, 0]),
    ceintureOutils(r, c) {
      const h = accroche(r, 'Hips', [0, 6, 0]);
      piece(anneau(0.15, 0.022), cr(c), h, [0, 0, 0], [1, 0.78, 1], [PI / 2, 0, 0]);
      [-1, 1].forEach(s => piece(BOITE, cr(eclaircir(c, -0.15)), h, [s * 0.15, -0.04, 0.04], [0.04, 0.09, 0.08]));
      barre(ACIER, h, 'y', [-0.16, -0.05, -0.04], 0.008, 0.12);
    },
    cape: (r, c) =>
      piece(BOITE, tx(c), accroche(r, 'Spine2', [0, 8, -12]), [0, -0.3, 0], [0.4, 0.66, 0.02], [0.1, 0, 0]),
    manteau: (r, c) =>
      piece(BOITE, tx(c), accroche(r, 'Hips', [0, 0, -8]), [0, -0.3, 0], [0.36, 0.6, 0.02], [0.08, 0, 0]),
    croix: (r, c) => croix(accroche(r, 'Spine2', [0, 2, 13]), c, null, [0, 0, 0], null, 0.045),
    bretelles: (r, c) => bretelles(r, cr(c)),
    // salopette : bavette et bretelles
    salopette(r, c) {
      bretelles(r, tx(c), 0.04);
      piece(BOITE, tx(c), accroche(r, 'Spine1', [0, 0, 11]), [0, 0, 0], [0.22, 0.18, 0.015]);
    },
    // étole de prêtre : bandes colorées sur les épaules
    etole: (r, c) => bretelles(r, tx(c), 0.05),
    gilet(r, c) {
      const p = accroche(r, 'Spine2', [0, -4, 0]);
      [-1, 1].forEach(s => piece(BOITE, cr(c), p, [s * 0.085, 0, 0.11], [0.1, 0.3, 0.025]));
      piece(BOITE, cr(c), p, [0, 0, -0.11], [0.3, 0.3, 0.025]);
      piece(BOITE, cr(c), accroche(r, 'Spine2', [0, 15, 0]), [0, 0, 0], [0.28, 0.02, 0.2]);
    },
    sacDos(r, c) {
      const p = accroche(r, 'Spine2', [0, -4, -15]);
      piece(BOITE, cr(c), p, [0, 0, 0], [0.26, 0.32, 0.13]);
      piece(BOITE, cr(eclaircir(c, -0.2)), p, [0, -0.06, -0.07], [0.18, 0.12, 0.03]);
      piece(BOITE, cr(eclaircir(c, -0.15)), p, [0, 0.165, 0], [0.24, 0.02, 0.12]); // rabat vu d'en haut
      bretelles(r, cr(eclaircir(c, -0.2)), 0.03);
    },
    // caisse de soins sur le dos, croix rouge sur le dessus (vue de haut) et derrière
    caisseSoins(r, c) {
      const p = accroche(r, 'Spine2', [0, -2, -16]);
      piece(BOITE, uni(c || '#efe6d2'), p, [0, 0, 0], [0.24, 0.26, 0.14]);
      croix(p, '#c8302a', null, [0, 0.135, 0], [-PI / 2, 0, 0], 0.07);
      croix(p, '#c8302a', null, [0, 0, -0.075], [0, PI, 0], 0.07);
    },
    sacoche: (r, c) => piece(BOITE, cr(c), accroche(r, 'Hips', [15, -6, 2]), [0, 0, 0], [0.05, 0.14, 0.16]),
    carquois(r, c) {
      const p = accroche(r, 'Spine2', [6, 0, -14]);
      p.rotation.z = -0.4;
      barre(cr(c), p, 'y', [0, 0, 0], 0.045, 0.42);
      for (let i = 0; i < 4; i++) {
        const q = [(i % 2) * 0.02 - 0.01, 0, i > 1 ? 0.015 : -0.015];
        barre(BOIS, p, 'y', [q[0], 0.25, q[2]], 0.005, 0.1);
        piece(CONE, tx('#e8e2d6'), p, [q[0], 0.31, q[2]], [0.012, 0.04, 0.004]);
      }
    },
    plastron(r, c) {
      const p = accroche(r, 'Spine2', [0, -2, 0]);
      piece(BOITE, cr(c), p, [0, 0, 0.1], [0.32, 0.3, 0.05]);
      piece(BOITE, cr(c), p, [0, 0, -0.1], [0.32, 0.3, 0.04]);
      ['LeftShoulder', 'RightShoulder'].forEach(n =>
        piece(SPH, cr(eclaircir(c, -0.1)), accroche(r, n, [0, 12, 0]), [0, 0, 0], [0.085, 0.06, 0.09]),
      );
    },
    epaulieres: (r, c) =>
      ['LeftShoulder', 'RightShoulder'].forEach(n =>
        piece(SPH, metal(c), accroche(r, n, [0, 12, 0]), [0, 0.01, 0], [0.09, 0.055, 0.095]),
      ),
    brassardsCroix: (r, c) =>
      ['LeftArm', 'RightArm'].forEach(n => {
        const a = accroche(r, n, [0, 14, 0]);
        piece(CYL, BLANC, a, [0, 0, 0], [0.052, 0.07, 0.052]);
        croix(a, c, null, [0, 0, 0.055], null, 0.035);
      }),
    gants: (r, c) =>
      ['LeftHand', 'RightHand'].forEach(n =>
        piece(SPH, cr(c), accroche(r, n, [0, 4, 0]), [0, 0, 0], [0.045, 0.06, 0.04]),
      ),
    poignets: (r, c) =>
      ['LeftForeArm', 'RightForeArm'].forEach(n =>
        piece(CYL, cr(c), accroche(r, n, [0, 20, 0]), [0, 0, 0], [0.045, 0.09, 0.045]),
      ),
    epaulettes: (r, c) =>
      ['LeftShoulder', 'RightShoulder'].forEach(n => {
        const e = accroche(r, n, [0, 14, 0]);
        piece(BOITE, metal(c), e, [0, 0.01, 0], [0.09, 0.02, 0.1]);
        for (let i = 0; i < 5; i++) barre(metal(c), e, 'y', [0.045, -0.015, -0.04 + i * 0.02], 0.005, 0.035);
      }),
    boutons: (r, c) =>
      [0, 7, 14].forEach(y =>
        piece(SPH, metal(c), accroche(r, 'Spine1', [0, y - 4, 12.5]), [0, 0, 0], [0.012, 0.012, 0.006]),
      ),
    sifflet: r => barre(ACIER, accroche(r, 'Neck', [0, -6, 9]), 'z', [0, -0.08, 0.02], 0.012, 0.035),
    jupe: (r, c) =>
      piece(
        tour(
          [
            [0.15, 0.08],
            [0.2, -0.14],
            [0.21, -0.2],
            [0, -0.2],
          ].reverse(),
        ),
        tx(c),
        accroche(r, 'Hips', [0, 2, 0]),
      ),
    // peau de loup sur l'épaule gauche
    fourrure(r, c) {
      const f = memo('fourrure' + c, () =>
        O.texture((g, S) => {
          O.fond(g, S, c);
          O.fibres(g, S, 1500, eclaircir(c, -0.4), 0.6, 18);
          O.fibres(g, S, 800, eclaircir(c, 0.4), 0.5, 14);
        }),
      );
      const e = accroche(r, 'LeftShoulder', [0, 10, 0]);
      piece(SPH, f, e, [0, 0.03, 0], [0.12, 0.06, 0.13]);
      piece(SPH, f, e, [-0.06, 0.02, -0.1], [0.09, 0.05, 0.12], [0.4, 0, 0]);
      piece(SPH, f, e, [0.04, 0.05, 0.1], [0.05, 0.045, 0.06]); // tête du loup
      [-1, 1].forEach(s => piece(CONE, f, e, [0.04 + s * 0.025, 0.09, 0.1], [0.012, 0.03, 0.012]));
    },
    // réservoirs dans le dos (lance-flammes)
    reservoirs(r, c) {
      const p = accroche(r, 'Spine2', [0, -6, -17]);
      [-1, 1].forEach(s => {
        barre(metal(c), p, 'y', [s * 0.065, 0, 0], 0.06, 0.4);
        piece(SPH, metal(c), p, [s * 0.065, 0.2, 0], [0.06, 0.04, 0.06]);
      });
      piece(CYL, ACIER_SOMBRE, p, [0, 0.21, 0], [0.012, 0.03, 0.012]);
    },
  };

  // ---------- Armes et outils (repère du poing : X traverse le poing vers le haut, Y vers l'avant) ----------
  // relevé sur les animations : dans la main, l'avant du geste est l'axe Y et le haut du poing l'axe X
  const POING = [0, 8, 2];
  // revolver : silhouette découpée, barillet et canon
  function revolver(m, c = '#6a6e76') {
    piece(
      profil(
        [
          [-0.11, -0.04],
          [-0.1, -0.005],
          [-0.015, 0.02],
          [-0.005, -0.012],
          [-0.02, -0.035],
          [-0.07, -0.06],
        ],
        0.03,
      ),
      BOIS_FONCE,
      m,
    );
    piece(
      profil(
        [
          [-0.01, -0.03],
          [0.04, -0.035],
          [0.045, 0.06],
          [0.03, 0.2],
          [0.012, 0.2],
          [0.01, 0.07],
          [-0.012, 0.05],
        ],
        0.026,
      ),
      metal(c),
      m,
    );
    barre(metal(c), m, 'y', [0.018, 0.04, 0], 0.026, 0.05);
    barre(metal(c), m, 'y', [0.026, 0.13, 0], 0.012, 0.16);
    piece(anneau(0.02, 0.004), metal(c), m, [-0.02, 0.025, 0], [1, 1, 1], [0, PI / 2, 0]);
  }
  // crosse de fusil (silhouette) : de la plaque de couche à la poignée et au fût
  const CROSSE = [
    [-0.06, -0.42],
    [0.04, -0.42],
    [0.04, -0.1],
    [0.025, 0.02],
    [0.025, 0.3],
    [0.005, 0.3],
    [-0.005, 0.02],
    [-0.07, -0.02],
    [-0.07, -0.06],
    [-0.03, -0.12],
  ];
  // bout du canon de chaque arme à distance, dans le repère du poing (relevé sur les pièces ci-dessous)
  const BOUTS = {
    pistolet: [0.026, 0.21, 0],
    fusil: [0.048, 0.64, 0],
    sniper: [0.048, 0.77, 0],
    pompe: [0.055, 0.59, 0],
    arbalete: [0.05, 0.46, 0],
    lanceFlammes: [0.05, 0.6, 0],
    torche: [0.26, 0, 0],
    bazooka: [0.1, 0.7, 0],
    cloueur: [0.05, 0.26, 0],
  };
  // v338 : biseau clair le long du tranchant d'une lame (un peu plus épais que la lame, pour se voir des deux faces)
  const biseau = (m, pts, ep) => piece(profil(pts, ep), TRANCHANT, m);
  // éclaboussures de sang séché sur les deux faces d'une lame (gouttes aplaties), comme sur les sprites
  function sang(m, pts, z) {
    pts.forEach(([x, y, r]) => [-1, 1].forEach(s => piece(SPH, uni('#6e1c18'), m, [x, y, s * z], [r, r * 0.8, 0.002])));
  }
  const ARMES = {
    pistolet: m => revolver(m),
    fusil(m) {
      piece(profil(CROSSE, 0.042), BOIS, m);
      piece(BOITE, ACIER_SOMBRE, m, [0.04, 0.02, 0], [0.04, 0.16, 0.035]);
      barre(ACIER_SOMBRE, m, 'y', [0.048, 0.36, 0], 0.013, 0.56);
      piece(BOITE, ACIER_SOMBRE, m, [0.065, 0.62, 0], [0.012, 0.012, 0.006]);
    },
    sniper(m) {
      piece(profil(CROSSE, 0.042), BOIS_FONCE, m);
      piece(BOITE, ACIER_SOMBRE, m, [0.04, 0.02, 0], [0.04, 0.18, 0.035]);
      barre(ACIER_SOMBRE, m, 'y', [0.048, 0.42, 0], 0.012, 0.7);
      barre(NOIR, m, 'y', [0.1, 0.04, 0], 0.024, 0.24);
      [-1, 1].forEach(s => barre(NOIR, m, 'y', [0.1, 0.04 + s * 0.12, 0], 0.03, 0.04));
      lueur(SPH, '#7ab8e0', m, [0.1, 0.165, 0], [0.02, 0.004, 0.02]);
      barre(ACIER_SOMBRE, m, 'x', [0.075, 0.04, 0], 0.008, 0.05);
    },
    pompe(m) {
      piece(
        profil(
          CROSSE.map(([x, y]) => [x, y * 0.9]),
          0.046,
        ),
        BOIS_FONCE,
        m,
      );
      piece(BOITE, ACIER_SOMBRE, m, [0.04, 0.03, 0], [0.05, 0.18, 0.04]);
      barre(ACIER_SOMBRE, m, 'y', [0.055, 0.34, 0], 0.02, 0.5);
      barre(ACIER_SOMBRE, m, 'y', [0.025, 0.3, 0], 0.016, 0.42);
      barre(BOIS_FONCE, m, 'y', [0.025, 0.3, 0], 0.026, 0.14);
    },
    arbalete(m) {
      piece(
        profil(
          [
            [-0.06, -0.3],
            [0.035, -0.3],
            [0.035, 0.42],
            [0.01, 0.42],
            [-0.005, 0.05],
            [-0.07, 0.0],
            [-0.07, -0.04],
          ],
          0.045,
        ),
        BOIS,
        m,
      );
      // branches de l'arc en travers, courbées vers l'arrière, la corde tendue et le carreau
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const z = (i / 12 - 0.5) * 0.66;
        pts.push([0.035, 0.36 - z * z * 0.7, z]);
      }
      piece(tube(pts, 0.014), BOIS_FONCE, m);
      piece(
        tube(
          [
            [0.035, 0.28, -0.33],
            [0.035, 0.1, 0],
            [0.035, 0.28, 0.33],
          ],
          0.003,
          8,
        ),
        tx('#e8e0cc'),
        m,
      );
      barre(BOIS_FONCE, m, 'y', [0.05, 0.25, 0], 0.006, 0.34);
      piece(CONE, ACIER, m, [0.05, 0.44, 0], [0.014, 0.04, 0.014]);
    },
    lanceFlammes(m) {
      piece(
        profil(
          [
            [-0.09, -0.06],
            [-0.08, -0.02],
            [0.0, 0.0],
            [0.05, -0.15],
            [0.07, -0.15],
            [0.07, 0.15],
            [0.03, 0.15],
          ],
          0.05,
        ),
        metal('#5a5e64'),
        m,
      );
      barre(ACIER, m, 'y', [0.05, 0.32, 0], 0.024, 0.4);
      barre(metal('#8a3a2a'), m, 'y', [0.0, 0.15, 0], 0.03, 0.2);
      piece(
        tour([
          [0.024, 0],
          [0.04, 0.06],
          [0, 0.06],
        ]),
        ACIER_SOMBRE,
        m,
        [0.05, 0.52, 0],
      );
      lueur(CONE, '#ffb040', m, [0.05, 0.64, 0], [0.05, 0.14, 0.05], [PI, 0, 0]);
      lueur(CONE, '#fff0a0', m, [0.05, 0.6, 0], [0.025, 0.08, 0.025], [PI, 0, 0]);
    },
    bazooka(m) {
      barre(tx('#55623a'), m, 'y', [0.1, 0.08, 0], 0.06, 1.0);
      piece(
        tour([
          [0.06, 0],
          [0.08, 0.1],
          [0.075, 0.12],
          [0, 0.11],
        ]),
        tx('#3e4828'),
        m,
        [0.1, 0.58, 0],
      );
      piece(
        tour([
          [0, 0],
          [0.075, 0.1],
          [0.06, 0.1],
        ]),
        tx('#3e4828'),
        m,
        [0.1, -0.52, 0],
        [1, 1, 1],
        [PI, 0, 0],
      );
      [-0.2, 0.3].forEach(y => piece(anneau(0.062, 0.01), ACIER_SOMBRE, m, [0.1, y, 0], [1, 1, 1], [PI / 2, 0, 0]));
      piece(BOITE, NOIR, m, [0.0, 0.0, 0], [0.12, 0.035, 0.03]);
      piece(BOITE, ACIER_SOMBRE, m, [0.175, 0.15, 0], [0.04, 0.04, 0.01]);
    },
    cloueur(m) {
      piece(
        profil(
          [
            [0.0, -0.1],
            [0.07, -0.1],
            [0.08, 0.16],
            [0.03, 0.18],
            [0.02, 0.05],
            [-0.0, 0.03],
          ],
          0.06,
        ),
        uni('#e8b830'),
        m,
      );
      piece(
        profil(
          [
            [-0.1, -0.03],
            [-0.1, 0.01],
            [0.01, 0.03],
            [0.01, -0.02],
          ],
          0.04,
        ),
        NOIR,
        m,
      );
      barre(ACIER, m, 'y', [0.05, 0.22, 0], 0.012, 0.08);
      piece(BOITE, ACIER_SOMBRE, m, [-0.03, 0.12, 0], [0.12, 0.03, 0.02], [0, 0, 0.6]);
    },
    torche(m) {
      piece(
        tour([
          [0.012, -0.12],
          [0.016, 0.15],
          [0.03, 0.18],
          [0.032, 0.22],
          [0, 0.22],
        ]),
        BOIS_FONCE,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(CYL, cr('#6a5a40'), m, [0.2, 0, 0], [0.034, 0.05, 0.034], [0, 0, PI / 2]);
      flamme(m, [0.24, 0, 0]);
    },
    bouteille(m, c = '#3a6a3a') {
      piece(
        tour([
          [0, 0],
          [0.035, 0],
          [0.036, 0.12],
          [0.014, 0.17],
          [0.012, 0.21],
          [0, 0.21],
        ]),
        uni(c),
        m,
        [-0.06, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(BOITE, tx('#efe6d2'), m, [0.0, 0, 0], [0.06, 0.074, 0.074]);
      piece(SPH, tx('#e8e0cc'), m, [0.16, 0, 0], [0.015, 0.03, 0.015]);
      lueur(CONE, '#ffb040', m, [0.2, 0, 0], [0.02, 0.06, 0.02], [0, 0, -PI / 2]);
    },
    bouteilleBrune: m => ARMES.bouteille(m, '#7a4a20'),
    couteau(m) {
      piece(
        profil(
          [
            [-0.015, -0.02],
            [0.015, -0.02],
            [0.015, 0.06],
            [-0.015, 0.06],
          ],
          0.024,
        ),
        BOIS_FONCE,
        m,
      );
      piece(
        profil(
          [
            [-0.025, 0.06],
            [0.025, 0.06],
            [0.025, 0.07],
            [-0.025, 0.07],
          ],
          0.03,
        ),
        LAITON,
        m,
      );
      piece(
        profil(
          [
            [-0.016, 0.07],
            [0.018, 0.07],
            [0.012, 0.2],
            [0.0, 0.25],
            [-0.016, 0.16],
          ],
          0.006,
        ),
        ACIER,
        m,
      );
    },
    fouet(m) {
      piece(
        tour([
          [0.014, 0],
          [0.018, 0.16],
          [0.012, 0.18],
          [0, 0.18],
        ]),
        cr('#3a2618'),
        m,
        [0, -0.02, 0],
      );
      // lanière enroulée qui pend
      const pts = [];
      for (let i = 0; i <= 30; i++) {
        const a = i * 0.45,
          k = 0.08 * (1 - i / 40);
        pts.push([-0.04 - i * 0.012, 0.18 + Math.cos(a) * k, Math.sin(a) * k]);
      }
      piece(tube(pts, 0.007, 60), cr('#3a2618'), m);
    },
    lasso(m) {
      for (let i = 0; i < 3; i++)
        piece(
          anneau(0.11 - i * 0.008, 0.008),
          tx('#c8a060'),
          m,
          [-0.06, 0.02 + i * 0.01, i * 0.012],
          [1, 1, 1],
          [0, PI / 2, i * 0.2],
        );
      piece(anneau(0.2, 0.008), tx('#c8a060'), m, [0.06, 0.28, 0], [1, 0.7, 1], [PI / 2, 0, 0]);
    },
    megaphone(m) {
      piece(
        tour([
          [0.025, 0],
          [0.03, 0.05],
          [0.09, 0.22],
          [0.1, 0.23],
          [0, 0.22],
        ]),
        uni('#efe6d2'),
        m,
        [0.04, 0.02, 0],
      );
      piece(anneau(0.095, 0.01), uni('#c8302a'), m, [0.04, 0.24, 0], [1, 1, 1], [PI / 2, 0, 0]);
      piece(
        profil(
          [
            [-0.09, -0.015],
            [0.02, -0.015],
            [0.02, 0.025],
            [-0.09, 0.02],
          ],
          0.03,
        ),
        uni('#c8302a'),
        m,
      );
    },
    lanterne(m) {
      piece(anneau(0.035, 0.006), ACIER_SOMBRE, m, [-0.03, 0, 0], [1, 1, 1], [0, PI / 2, 0]);
      piece(
        tour([
          [0, 0],
          [0.06, 0],
          [0.05, 0.03],
          [0.02, 0.05],
          [0, 0.05],
        ]),
        ACIER_SOMBRE,
        m,
        [-0.08, 0, 0],
        [1, 1, 1],
        [0, 0, PI],
      );
      piece(CYL, ACIER_SOMBRE, m, [-0.24, 0, 0], [0.06, 0.02, 0.06], [0, 0, PI / 2]);
      [0, 1, 2, 3].forEach(i =>
        barre(ACIER_SOMBRE, m, 'x', [-0.16, Math.cos(i * 1.57) * 0.05, Math.sin(i * 1.57) * 0.05], 0.005, 0.14),
      );
      lueur(CYL, '#ffd27a', m, [-0.16, 0, 0], [0.045, 0.13, 0.045], [0, 0, PI / 2]);
    },
    // tenus par le manche (le manche suit l'axe X du poing)
    hache(m) {
      piece(
        tour([
          [0.016, -0.18],
          [0.02, 0.3],
          [0.017, 0.52],
          [0, 0.52],
        ]),
        BOIS,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(
        profil(
          [
            [0.4, -0.02],
            [0.52, -0.02],
            [0.53, 0.06],
            [0.57, 0.16],
            [0.46, 0.2],
            [0.43, 0.13],
            [0.4, 0.08],
          ],
          0.03,
        ),
        ACIER,
        m,
      );
      biseau(
        m,
        [
          [0.562, 0.148],
          [0.574, 0.163],
          [0.462, 0.206],
          [0.456, 0.19],
        ],
        0.034,
      );
      piece(
        profil(
          [
            [0.45, -0.02],
            [0.5, -0.02],
            [0.5, -0.07],
            [0.45, -0.06],
          ],
          0.032,
        ),
        ACIER_SOMBRE,
        m,
      );
    },
    couperet(m) {
      piece(
        profil(
          [
            [-0.06, -0.016],
            [0.08, -0.016],
            [0.08, 0.016],
            [-0.06, 0.016],
          ],
          0.03,
        ),
        BOIS_FONCE,
        m,
      );
      piece(
        profil(
          [
            [0.08, -0.02],
            [0.32, -0.02],
            [0.33, 0.13],
            [0.09, 0.14],
          ],
          0.008,
          [[0.29, 0.02, 0.012]],
        ),
        ACIER,
        m,
      );
      biseau(
        m,
        [
          [0.092, 0.122],
          [0.328, 0.112],
          [0.33, 0.128],
          [0.09, 0.14],
        ],
        0.011,
      );
      sang(
        m,
        [
          [0.2, 0.08, 0.018],
          [0.24, 0.05, 0.011],
          [0.15, 0.1, 0.009],
          [0.27, 0.09, 0.007],
        ],
        0.0055,
      );
    },
    // bâton tenu en travers (le long de Z), comme sur les sprites
    baton(m) {
      piece(
        tour([
          [0.02, -0.75],
          [0.022, 0.75],
          [0, 0.76],
        ]),
        BOIS,
        m,
        [0, 0.02, 0],
        [1, 1, 1],
        [PI / 2, 0, 0],
      );
      [-0.5, 0.5].forEach(z => piece(CYL, cr('#5a3a22'), m, [0, 0.02, z], [0.026, 0.06, 0.026], [PI / 2, 0, 0]));
    },
    goupillon(m) {
      piece(
        tour([
          [0.018, -0.15],
          [0.022, 0.3],
          [0.04, 0.38],
          [0.045, 0.42],
          [0, 0.44],
        ]),
        BOIS_FONCE,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      for (let i = 0; i < 4; i++)
        piece(anneau(0.035, 0.006), ACIER, m, [0.32 + i * 0.02, 0, 0], [1, 1, 1], [0, PI / 2, 0]);
    },
    batonCrane(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.018, 1.1);
      piece(SPH, BLANC, m, [0.8, 0, 0], [0.06, 0.07, 0.055]);
      [-1, 1].forEach(s => piece(SPH, NOIR, m, [0.81, 0.04, s * 0.02], [0.015, 0.015, 0.015]));
      [0.6, 0.65].forEach(x => piece(SPH, uni('#c8302a'), m, [x, 0.03, 0], [0.012, 0.03, 0.012]));
    },
    fourche(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.016, 1.3);
      piece(
        profil(
          [
            [0.84, -0.09],
            [1.12, -0.085],
            [1.12, -0.07],
            [0.92, -0.065],
            [0.92, -0.01],
            [1.15, -0.008],
            [1.15, 0.008],
            [0.92, 0.01],
            [0.92, 0.065],
            [1.12, 0.07],
            [1.12, 0.085],
            [0.84, 0.09],
          ],
          0.014,
        ),
        ACIER,
        m,
      );
    },
    katana(m) {
      const tsuka = memo('tsuka', () =>
        O.texture((g, S) => {
          O.fond(g, S, '#2a2220');
          g.strokeStyle = '#c8a645';
          g.lineWidth = 6;
          for (let y = 0; y < S; y += 24) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(S, y + 12);
            g.moveTo(S, y);
            g.lineTo(0, y + 12);
            g.stroke();
          }
        }),
      );
      piece(
        tour([
          [0.016, -0.1],
          [0.017, 0.14],
          [0, 0.14],
        ]),
        tsuka,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(CYL, LAITON, m, [0.15, 0, 0], [0.045, 0.01, 0.04], [0, 0, PI / 2]);
      const lame = [];
      for (let i = 0; i <= 10; i++) lame.push([0.16 + i * 0.07, 0.0006 * i * i]);
      lame.push([0.83, 0.1]);
      for (let i = 9; i >= 0; i--) lame.push([0.16 + i * 0.07, 0.0006 * i * i + 0.032]);
      piece(profil(lame, 0.006), ACIER, m, [0, -0.012, 0]);
    },
    epee(m) {
      piece(
        tour([
          [0.016, -0.06],
          [0.016, 0.1],
          [0, 0.1],
        ]),
        cr('#3a2618'),
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(BOITE, LAITON, m, [0.11, 0, 0], [0.02, 0.02, 0.16]);
      piece(
        profil(
          [
            [0.12, -0.025],
            [0.55, -0.03],
            [0.62, 0],
            [0.55, 0.03],
            [0.12, 0.025],
          ],
          0.008,
        ),
        ACIER,
        m,
      );
    },
    // maillet-tonneau du sonneur
    maillet(m) {
      barre(BOIS, m, 'z', [0, 0.02, 0.15], 0.018, 0.8);
      piece(
        tour([
          [0.05, -0.12],
          [0.07, -0.06],
          [0.075, 0],
          [0.07, 0.06],
          [0.05, 0.12],
          [0, 0.12],
        ]),
        bois('#9a6a3a'),
        m,
        [0, 0.02, 0.58],
        [1, 1, 1],
        [0, 0, PI / 2],
      );
      [-0.08, 0.08].forEach(x =>
        piece(anneau(0.066, 0.006), ACIER_SOMBRE, m, [x, 0.02, 0.58], [1, 1, 1], [0, PI / 2, 0]),
      );
    },
    // tonfa : matraque à poignée latérale
    matraque(m) {
      barre(NOIR, m, 'y', [0, 0.04, 0], 0.016, 0.12);
      barre(NOIR, m, 'x', [0.12, 0.1, 0], 0.022, 0.55);
    },
    pogo(m) {
      barre(uni('#c83a2a'), m, 'x', [-0.3, 0, 0], 0.02, 1.0);
      barre(NOIR, m, 'z', [0.0, 0, 0], 0.012, 0.3);
      piece(BOITE, uni('#e8e2d6'), m, [-0.72, 0, 0], [0.02, 0.1, 0.2]);
    },
    // clé à molette (silhouette)
    cle(m) {
      piece(
        profil(
          [
            [-0.02, -0.06],
            [0.02, -0.06],
            [0.02, 0.22],
            [0.05, 0.25],
            [0.05, 0.32],
            [0.015, 0.29],
            [-0.015, 0.29],
            [-0.05, 0.32],
            [-0.05, 0.25],
            [-0.02, 0.22],
          ],
          0.02,
        ),
        ACIER,
        m,
      );
    },
    grandeCle(m) {
      const pts = [
        [-0.03, -0.3],
        [0.03, -0.3],
        [0.03, 0.4],
        [0.08, 0.44],
        [0.08, 0.56],
        [0.025, 0.5],
        [-0.025, 0.5],
        [-0.08, 0.56],
        [-0.08, 0.44],
        [-0.03, 0.4],
      ];
      piece(
        profil(
          pts.map(([y, x]) => [x, y]),
          0.03,
        ),
        ACIER,
        m,
      );
    },
    // pied-de-biche courbé
    levier(m) {
      piece(
        tube(
          [
            [-0.25, 0, 0],
            [0.4, 0, 0],
            [0.5, 0.03, 0],
            [0.52, 0.09, 0],
          ],
          0.018,
          20,
        ),
        ACIER_SOMBRE /* v338 : pied-de-biche gris acier comme le sprite */,
        m,
      );
      piece(
        tube(
          [
            [-0.25, 0, 0],
            [-0.3, -0.04, 0],
          ],
          0.018,
          4,
        ),
        ACIER_SOMBRE,
        m,
      );
    },
    pioche(m) {
      piece(
        tour([
          [0.018, -0.15],
          [0.02, 0.5],
          [0, 0.5],
        ]),
        BOIS,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(
        profil(
          [
            [0.44, -0.22],
            [0.47, -0.04],
            [0.5, 0.0],
            [0.47, 0.04],
            [0.44, 0.18],
            [0.43, 0.02],
            [0.43, -0.02],
          ],
          0.026,
        ),
        ACIER_SOMBRE,
        m,
      );
    },
    marteau(m) {
      piece(
        tour([
          [0.014, -0.06],
          [0.017, 0.22],
          [0, 0.22],
        ]),
        BOIS,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      piece(
        profil(
          [
            [0.2, -0.04],
            [0.26, -0.04],
            [0.26, 0.05],
            [0.24, 0.1],
            [0.22, 0.05],
            [0.2, 0.05],
          ],
          0.03,
        ),
        ACIER,
        m,
      );
    },
    trousse(m) {
      piece(BOITE, uni('#efe6d2'), m, [-0.12, 0.02, 0], [0.14, 0.2, 0.09]);
      piece(anneau(0.03, 0.006), NOIR, m, [-0.04, 0.02, 0], [1, 1, 1], [0, PI / 2, 0]);
      croix(m, '#c8302a', null, [-0.12, 0.02, 0.047], null, 0.06);
      croix(m, '#c8302a', null, [-0.12, 0.02, -0.047], [0, PI, 0], 0.06);
    },
    seringue(m) {
      barre(tx('#cfe8e0'), m, 'y', [0, 0.08, 0], 0.018, 0.13);
      barre(ACIER, m, 'y', [0, 0.17, 0], 0.003, 0.07);
      barre(ACIER, m, 'y', [0, -0.02, 0], 0.006, 0.08);
      piece(CYL, ACIER, m, [0, -0.06, 0], [0.025, 0.006, 0.025]);
    },
    fiole(m) {
      piece(
        tour([
          [0, 0],
          [0.04, 0.02],
          [0.045, 0.06],
          [0.015, 0.1],
          [0.014, 0.14],
          [0, 0.14],
        ]),
        uni('#5aa860'),
        m,
        [-0.02, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      lueur(SPH, '#b8ff8a', m, [0.03, 0, 0], [0.025, 0.025, 0.025]);
      piece(CYL, cr('#8a5a32'), m, [0.13, 0, 0], [0.016, 0.02, 0.016], [0, 0, PI / 2]);
    },
    perceuse(m, c = '#e8b830') {
      piece(
        profil(
          [
            [0.0, -0.1],
            [0.08, -0.1],
            [0.08, 0.12],
            [0.03, 0.12],
            [0.03, 0.02],
            [0.0, 0.0],
          ],
          0.06,
        ),
        uni(c),
        m,
      );
      piece(
        profil(
          [
            [-0.1, -0.03],
            [-0.1, 0.02],
            [0.01, 0.03],
            [0.01, -0.02],
          ],
          0.045,
        ),
        NOIR,
        m,
      );
      piece(BOITE, NOIR, m, [-0.12, 0.0, 0], [0.04, 0.08, 0.06]);
      barre(ACIER, m, 'y', [0.055, 0.17, 0], 0.016, 0.06);
      barre(ACIER, m, 'y', [0.055, 0.24, 0], 0.005, 0.1);
    },
    perceuseDoree: m => ARMES.perceuse(m, '#c8a040'),
    chalumeau(m) {
      barre(ACIER, m, 'y', [0, 0.1, 0], 0.016, 0.24);
      barre(ACIER, m, 'y', [0, 0.25, 0.0], 0.008, 0.08);
      lueur(CONE, '#9ad8ff', m, [0, 0.33, 0], [0.025, 0.1, 0.025]);
      lueur(CONE, '#ffffff', m, [0, 0.31, 0], [0.012, 0.05, 0.012]);
    },
    // câbles de démarrage : deux pinces et leurs fils
    pinces(m) {
      [-1, 1].forEach(s => {
        const c = s < 0 ? '#c8302a' : '#26221e';
        piece(
          profil(
            [
              [-0.015, 0],
              [0.015, 0],
              [0.012, 0.1],
              [0.025, 0.16],
              [0.0, 0.17],
              [-0.025, 0.16],
              [-0.012, 0.1],
            ],
            0.025,
          ),
          uni(c),
          m,
          [0, 0, s * 0.03],
        );
        piece(BOITE, ACIER, m, [0, 0.18, s * 0.03], [0.03, 0.03, 0.02]);
        piece(
          tube(
            [
              [0, -0.01, s * 0.03],
              [-0.08, -0.05, s * 0.06],
              [-0.25, -0.02, s * 0.05],
              [-0.4, 0.05, s * 0.02],
            ],
            0.007,
            16,
          ),
          uni(c),
          m,
        );
      });
      lueur(SPH, '#d8ff6a', m, [0, 0.21, 0], [0.02, 0.02, 0.02]);
    },
    secateur(m) {
      [-1, 1].forEach(s => {
        const b = G();
        b.rotation.z = s * 0.25;
        m.add(b);
        piece(
          profil(
            [
              [-0.012, -0.12],
              [0.012, -0.12],
              [0.012, 0.02],
              [-0.012, 0.02],
            ],
            0.022,
          ),
          uni('#c8302a'),
          b,
          [0, 0, s * 0.013],
        );
        piece(
          profil(
            [
              [-0.006, 0.02],
              [0.02, 0.02],
              [0.004, 0.2],
              [-0.012, 0.14],
            ],
            0.006,
          ),
          ACIER,
          b,
          [0, 0, s * 0.013],
        );
      });
    },
    rouleau: m => piece(anneau(0.06, 0.03), tx('#d8d2b8'), m, [0, 0.08, 0], [1, 1, 1], [0, PI / 2, 0]),
    taser(m) {
      revolver(m, '#3a7a3a');
      lueur(SPH, '#c8ff6a', m, [0.026, 0.22, 0], [0.03, 0.03, 0.03]);
    },
    tasse(m) {
      piece(
        tour([
          [0, 0],
          [0.035, 0],
          [0.04, 0.07],
          [0.036, 0.07],
          [0.031, 0.006],
          [0, 0.006],
        ]),
        uni('#efe6d2'),
        m,
        [0.02, 0.06, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      );
      lueur(CYL, '#8a5a2a', m, [0.084, 0.06, 0], [0.034, 0.003, 0.034], [0, 0, PI / 2]);
    },
    // planchette du coach
    planchette(m) {
      piece(BOITE, bois('#a87a4a'), m, [0, 0.12, 0], [0.012, 0.24, 0.17]);
      piece(BOITE, BLANC, m, [0.008, 0.12, 0], [0.004, 0.2, 0.14]);
      piece(BOITE, ACIER, m, [0.012, 0.23, 0], [0.012, 0.025, 0.06]);
    },
    aucune: () => {},
    poings: () => {},
  };

  // ---------- Boucliers (sur l'avant-bras gauche : Y le long de l'avant-bras, -Z vers l'extérieur) ----------
  // relevé sur les animations : d'un geste à l'autre, -Z de l'avant-bras gauche regarde vers l'extérieur et l'avant
  const peinture = (nom, f) => memo(nom, () => O.texture(f, 256));
  // plaque bombée : boîte divisée puis courbée autour de l'axe de l'avant-bras
  function plaqueBombee(larg, haut, ep, courbe) {
    const g = new THREE.BoxGeometry(larg, haut, ep, 12, 4, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - courbe * p.getX(i) * p.getX(i));
    g.computeVertexNormals();
    return g;
  }
  // monture du bouclier : sa face +z regarde vers -Z de l'avant-bras (l'extérieur)
  function montureBouclier(r, decal) {
    const g = accroche(r, 'LeftForeArm', [0, 14, -decal]);
    g.rotation.set(-0.8, PI, 0); // incliné : la face peinte se voit aussi d'en haut
    return g;
  }
  // plaque peinte sur sa face avant, tranches et dos dans une autre matière
  function plaquePeinte(geo, face, reste, parent, pos) {
    const m = piece(geo, face, parent, pos);
    const mat = t => new THREE.MeshToonMaterial({ map: t, gradientMap: O.degrade });
    m.material = [mat(reste), mat(reste), mat(reste), mat(reste), mat(face), mat(reste)];
    m.userData.oeil = true; // plusieurs matières : fusionner la laisse telle quelle
    return m;
  }
  const rivets = (parent, pts, z) =>
    pts.forEach(([x, y]) => piece(SPH, ACIER, parent, [x, y, z], [0.012, 0.012, 0.008]));
  const BOUCLIERS = {
    // bouclier du videur : rayons de soleil rouges et crème, bord sombre
    soleil(r) {
      const tex = peinture('soleil', (g, S) => {
        O.fond(g, S, '#efe2c4');
        g.fillStyle = '#b8322a';
        for (let i = 0; i < 9; i++) {
          const a0 = PI + (i / 9) * PI,
            a1 = a0 + PI / 18;
          g.beginPath();
          g.moveTo(S / 2, S * 0.85);
          g.lineTo(S / 2 + Math.cos(a0) * S, S * 0.85 + Math.sin(a0) * S);
          g.lineTo(S / 2 + Math.cos(a1) * S, S * 0.85 + Math.sin(a1) * S);
          g.fill();
        }
        g.beginPath();
        g.arc(S / 2, S * 0.85, S * 0.16, 0, PI * 2);
        g.fill();
        O.taches(g, S, 30, 'rgba(60,40,20,.4)', 3, 12, 0.3);
        g.strokeStyle = '#2a2a36';
        g.lineWidth = 18;
        g.strokeRect(0, 0, S, S);
      });
      const b = montureBouclier(r, 9);
      plaquePeinte(plaqueBombee(0.4, 0.7, 0.025, 0.9), tex, NOIR, b, [0, 0, 0]);
      piece(BOITE, ACIER_SOMBRE, b, [0, 0.2, -0.04], [0.04, 0.06, 0.04]); // poignée
      rivets(
        b,
        [
          [-0.17, 0.32],
          [0.17, 0.32],
          [-0.17, -0.32],
          [0.17, -0.32],
        ],
        0.0,
      );
    },
    // porte du train arrachée : tôle grise, fenêtre, poignée, liseré rouge
    porte(r) {
      const tex = peinture('porte', (g, S) => {
        O.fond(g, S, '#9aa2a8');
        O.taches(g, S, 40, 'rgba(70,60,50,.4)', 4, 18, 0.3);
        g.fillStyle = '#a8322a';
        g.fillRect(0, 0, S, 14);
        g.fillRect(0, S - 14, S, 14);
        g.fillStyle = '#3a4a5a';
        g.fillRect(S * 0.18, S * 0.12, S * 0.64, S * 0.3);
        g.fillStyle = 'rgba(160,200,230,.6)';
        g.fillRect(S * 0.22, S * 0.15, S * 0.25, S * 0.12);
        g.strokeStyle = '#4a4e56';
        g.lineWidth = 8;
        g.strokeRect(S * 0.08, S * 0.5, S * 0.84, S * 0.42);
      });
      const b = montureBouclier(r, 10);
      plaquePeinte(plaqueBombee(0.5, 0.85, 0.035, 0.2), tex, ACIER_SOMBRE, b, [0, 0, 0]);
      piece(BOITE, LAITON, b, [0.18, -0.02, 0.03], [0.08, 0.02, 0.025]);
      rivets(
        b,
        [
          [-0.22, 0.38],
          [0.22, 0.38],
          [-0.22, -0.38],
          [0.22, -0.38],
          [-0.22, 0],
          [0.22, 0],
        ],
        0.015,
      );
    },
    // rond, bombé, à cercles concentriques, umbo et rivets de métal
    rond(r, c = '#a8322a') {
      const tex = peinture('rond' + c, (g, S) => {
        const cs = [c, '#efe2c4', c, '#2a2220'];
        for (let i = 0; i < 4; i++) {
          g.fillStyle = cs[i];
          g.beginPath();
          g.arc(S / 2, S / 2, S * (0.5 - i * 0.1), 0, PI * 2);
          g.fill();
        }
        O.taches(g, S, 30, 'rgba(40,30,20,.35)', 3, 12, 0.3);
      });
      const b = montureBouclier(r, 8);
      const geo = new THREE.SphereGeometry(1, 32, 8, 0, PI * 2, 0, 0.6);
      geo.rotateX(PI / 2);
      // coordonnées de texture en disque pour la peinture concentrique
      const p = geo.attributes.position,
        uv = geo.attributes.uv,
        s = Math.sin(0.6);
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / s) * 0.5, 0.5 + (p.getY(i) / s) * 0.5);
      piece(geo, tex, b, [0, 0, -0.3], [0.4, 0.4, 0.4]);
      piece(anneau(0.226, 0.014), ACIER, b, [0, 0, -0.3 + 0.4 * Math.cos(0.6)]);
      piece(SPH, ACIER, b, [0, 0, 0.1], [0.055, 0.055, 0.04]);
      rivets(
        b,
        Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785) * 0.19, Math.sin(i * 0.785) * 0.19]),
        0.04,
      );
    },
    rondNoir: r => BOUCLIERS.rond(r, '#5a1a16'),
    // plaque de tôle de la soudeuse
    plaque(r) {
      const b = montureBouclier(r, 8);
      const tex = peinture('plaque', (g, S) => {
        O.fond(g, S, '#7a8088');
        O.taches(g, S, 60, 'rgba(40,40,40,.4)', 4, 20, 0.35);
        O.taches(g, S, 20, 'rgba(140,80,40,.5)', 4, 14, 0.4);
      });
      piece(
        profil(
          [
            [-0.17, -0.25],
            [0.15, -0.27],
            [0.19, 0.2],
            [0.05, 0.28],
            [-0.18, 0.24],
          ],
          0.02,
        ),
        tex,
        b,
      );
      rivets(
        b,
        [
          [-0.14, -0.2],
          [0.13, -0.22],
          [0.15, 0.17],
          [-0.15, 0.2],
        ],
        0.014,
      );
    },
  };

  // objets tenus dans la main gauche (même repère de poing)
  const GAUCHE = {
    arc(m) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16 - 0.5) * 1.6;
        pts.push([Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.12 + 0.12]);
      }
      piece(tube(pts, 0.014, 30), BOIS_FONCE, m);
      piece(CYL, cr('#3a2618'), m, [0, 0, 0], [0.02, 0.1, 0.02], [0, 0, PI / 2]);
      const zc = 0.12 - Math.cos(0.8) * 0.12;
      piece(
        tube(
          [
            [-Math.sin(0.8) * 0.5, 0, zc],
            [Math.sin(0.8) * 0.5, 0, zc],
          ],
          0.003,
          4,
        ),
        tx('#e8e0cc'),
        m,
      );
    },
    pistolet: m => revolver(m),
    pistoletRouge: m => revolver(m, '#a8322a'),
    bouteilleBrune: m => ARMES.bouteilleBrune(m),
    couteau: m => ARMES.couteau(m),
    tasse: m => ARMES.tasse(m),
    lanterne: m => ARMES.lanterne(m),
    matraque: m => ARMES.matraque(m),
    perceuse: m => ARMES.perceuse(m),
    planchette: m => ARMES.planchette(m),
  };

  // ---------- Gestes : quelle animation pour chaque action, selon la façon de se battre ----------
  // v319 (Amine) : plus de pose « bras ballants » : au repos, chacun reste en garde arme prête, les archers bandent
  // lentement leur arc et les soutiens sont occupés à genoux (soin, réparation)
  // actions communes à tous : victoire (à l'aube) et peur (un Colosse approche)
  const COMMUNS = { victoire: ['victoire', 1], peur: ['peur', 1] };
  const GESTES = {
    pistolet: {
      attendre: ['pistoletRepos', 1],
      viser: ['pistoletRepos', 1],
      agir: ['pistoletTir', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
    fusil: {
      attendre: ['fusilRepos', 1],
      viser: ['fusilRepos', 1],
      agir: ['fusilTir', 0.6],
      toucher: ['touche2', 1],
      mourir: ['fusilMort', 1],
    },
    arc: {
      attendre: ['arc', 0.35],
      viser: ['arc', 0.35],
      agir: ['arc', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
    // arme à deux mains (bâton, fourche, masse, sabre…)
    melee: {
      attendre: ['boxeGarde', 1], // v335 (Amine) : même garde au repos pour tout le corps à corps
      viser: ['epeeRepos', 1],
      agir: ['epeeFrappe', 1],
      agir2: ['epeeFrappe2', 1],
      toucher: ['epeeImpact', 1],
      mourir: ['epeeMort', 1],
    },
    // arme à une main (hache, couperet, matraque, clé, glaive, fouet, lasso) : pack Mixamo « Pro Melee Axe »
    uneMain: {
      attendre: ['boxeGarde', 1], // v335 (Amine) : même garde au repos pour tout le corps à corps
      viser: ['hacheGarde', 1],
      agir: ['hacheCoup', 1],
      agir2: ['hacheCoup2', 1],
      toucher: ['hacheParade', 1],
      mourir: ['epeeMort', 1],
    },
    // poings : garde de boxe, coups au sac, crochet
    boxe: {
      attendre: ['boxeGarde', 1],
      viser: ['boxeGarde', 1],
      agir: ['boxeCoup', 1],
      agir2: ['boxeCoup2', 1],
      toucher: ['toucheVentre', 1],
      mourir: ['mort', 1],
    },
    // bouclier : garde, coup d'épaule, parade
    bouclier: {
      attendre: ['boxeGarde', 1], // v335 (Amine) : même garde au repos pour tout le corps à corps
      viser: ['bouclierGarde', 1],
      agir: ['bouclierCoup', 1],
      agir2: ['bouclierParade', 1],
      toucher: ['bouclierParade', 1],
      mourir: ['epeeMort', 1],
    },
    // lancer de bouteilles et de couteaux
    lancer: {
      attendre: ['hacheRepos', 1],
      viser: ['hacheGarde', 1],
      agir: ['lancer', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
    // soutiens : soigner ou réparer à genoux
    soin: {
      attendre: ['soin2', 0.8],
      viser: ['soin2', 1],
      agir: ['soin', 1],
      agir2: ['soin2', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
  };
  // gestes propres à certains survivants (remplacent ceux de leur façon de se battre)
  const GESTES_PERSO = {
    // « rare » : geste de temps en temps au repos (toutes les 9 à 16 s), jamais en boucle
    // les cow-girls fêtent l'aube en faisant tourner leur revolver (Gunplay)
    // v333 (Amine) : le Bazooka tire avec Gunplay ; le code garde le tube pointé vers l'avant (animerArmes) et ajoute un recul
    rocket: { agir: ['pistoletJongle', 1.3] },
    gun: { victoire: ['pistoletJongle', 1] },
    twocolts: { victoire: ['pistoletJongle', 1] },
    cop: { rare: ['torse', 1] }, // l'Hercule se frappe la poitrine
    ringgiant: { rare: ['torse', 0.85] },
    // v327 (Amine) : coups de hache de haut en bas (Standing Melee Attack Downward), un peu plus vif une fois sur deux
    axe: { agir: ['hacheDescendant', 1], agir2: ['hacheDescendant', 1.2] },
    gladiator: { rare: ['cri', 1] },
    pogo: { agir2: ['cri', 1] },
    monk: { agir: ['hache360', 1], agir2: ['coupPied', 1] }, // bâton qui tournoie, coup de pied retourné
    saint: { agir2: ['cri', 1] },
    chief_police: { agir: ['hacheCoup2', 1], agir2: ['hacheRevers', 1] }, // coups de fouet
    fauves: { agir: ['hacheCoup2', 1], agir2: ['hacheRevers', 1] },
    handler: { agir: ['hacheCoup2', 1], agir2: ['tourbillon', 1] },
    chief_farm: { agir: ['hacheRevers', 1], agir2: ['tourbillon', 1] }, // lasso
    chief_comm: { agir: ['crier', 1] }, // au mégaphone
    lead: { agir: ['crier', 1] }, // coup de sifflet et encouragements
    doc: { attendre: ['assis2', 1] }, // dans son fauteuil roulant
    ranger: { attendre: ['assis2', 1] }, // sur sa chaise pliante
    sauteur: { agir2: ['hacheCoupPied', 1] },
    // v330 (Amine) : les tireurs d'élite tirent à genou plutôt qu'allongés (jambes : fin de « Rifle Aim To Kneel » ; buste et bras : garde et tir au fusil, tools/3d/pose-finale.js)
    snp: { viser: ['fusilGenou', 1], agir: ['fusilGenouTir', 0.6] },
    v_sniper: { agir2: ['fusilGenouTir', 0.6] },
    marabout: { agir: ['soinMagique', 1] }, // grigris : soin « magique » debout
    priest: { agir: ['soinMagique', 1] },
  };
  // ---------- Gestes de repos (v324) : un survivant à la fois, de temps en temps, pour rendre le camp vivant ----------
  // [animation, vitesse, permis la nuit]. Une animation absente de survivants-clips-jeu.json est ignorée : les
  // gestes à télécharger sur Mixamo (recharger, applaudir, provoquer…) s'ajoutent tout seuls une fois convertis.
  // v326 : choisis pour se lire vu du dessus (grands gestes des bras) ; animations Mixamo d'Amine : pouce (Standing
  // Thumbs Up), applaudir (Cheering), menacer (Threatening), provoquer (Taunt), fusilRecharge (Reloading), deception (Loser)
  const PAUSES_COMMUNES = [
    ['regarderAutour', 1.2, true], // Look Around (6,3 s)
    ['pouce', 1.2, false],
    ['etirer', 1.6, false], // Arm Stretching, long (8,9 s) : accéléré
    ['applaudir', 1, false],
    ['salut', 1, false], // Salute
  ];
  const PAUSES = {
    pistolet: [
      ['pistoletRecharge', 1, true],
      ['pistoletGenouRepos', 1, true], // à genou, arme prête (Pistol Kneeling Idle) : aussi la nuit
      ['pistoletJongle', 1, false], // v332 : fait tourner son arme (Gunplay), le jour
      ['menacer', 1.2, false],
      ['crier', 1.2, false],
    ],
    fusil: [
      ['fusilRecharge', 1.1, true],
      ['menacer', 1.2, false],
    ],
    arc: [
      ['crier', 1.2, false],
      ['menacer', 1.2, false],
    ],
    lancer: [
      ['provoquer', 1.2, false],
      ['menacer', 1.2, false],
    ],
    melee: [
      ['provoquer', 1.2, false],
      ['menacer', 1.2, false],
      ['torse', 1, false],
      ['cri', 1, false],
    ],
    uneMain: [
      ['provoquer', 1.2, false],
      ['menacer', 1.2, false],
      ['torse', 1, false],
      ['cri', 1, false],
    ],
    boxe: [
      ['provoquer', 1.2, false],
      ['menacer', 1.2, false],
      ['torse', 1, false],
    ],
    bouclier: [
      ['provoquer', 1.2, false],
      ['menacer', 1.2, false],
      ['cri', 1, false],
    ],
    soin: [['crier', 1.2, false]],
  };
  // gestes possibles pour ce survivant ; son geste « rare » (l'Hercule se frappe la poitrine) compte double
  // blesse : un survivant blessé (moins d'un tiers de ses PV) se décourage de temps en temps, le jour
  function pauses(Z, nuit, existe, blesse) {
    const rare = GESTES_PERSO[Z.id] && GESTES_PERSO[Z.id].rare,
      liste = [...PAUSES_COMMUNES, ...(PAUSES[priseDe(Z)] || [])];
    if (blesse) liste.push(['deception', 1, false], ['deception', 1, false]);
    if (rare) liste.push([rare[0], rare[1], false], [rare[0], rare[1], false]);
    // les assis (fauteuil, chaise pliante) ne se lèvent pas pour gesticuler
    if (/^assis/.test(geste(Z, 'attendre')[0])) return [];
    return liste.filter(g => existe(g[0]) && (!nuit || g[2]));
  }
  const PROGRAMME = [
    ['attendre', 4],
    ['rare', 2.6],
    ['viser', 2.5],
    ['agir', 3.5],
    ['toucher', 1.2],
    ['agir2', 3.5],
    ['mourir', 4],
    ['victoire', 4.5],
  ];
  const PRISE = {};
  'fusil sniper pompe arbalete lanceFlammes bazooka cloueur'.split(' ').forEach(k => (PRISE[k] = 'fusil'));
  'baton goupillon batonCrane fourche katana maillet pogo grandeCle levier pioche masse planche crosse'
    .split(' ')
    .forEach(k => (PRISE[k] = 'melee'));
  'hache couperet matraque epee fouet lasso cle chaine cisailles'.split(' ').forEach(k => (PRISE[k] = 'uneMain'));
  'bouteille couteauxEventail couteau'.split(' ').forEach(k => (PRISE[k] = 'lancer'));
  PRISE.poings = 'boxe';

  // ---------- Peau ----------
  const PEAU = {
    claire: '#e2a67e',
    rose: '#e49a80',
    mate: '#c08050',
    bronzee: '#a86840',
    foncee: '#7a4a30',
    agee: '#d8a88a',
  };

  // ---------- Détails relevés sur les illustrations des cartes ----------
  // étoile à cinq branches (pogo, gilet du videur)
  const ETOILE = Array.from({ length: 10 }, (_, i) => {
    const a = PI / 2 + (i * PI) / 5,
      r = i % 2 ? 0.4 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const etoile = (parent, c, pos, k, rot) =>
    piece(
      profil(
        ETOILE.map(([x, y]) => [x * k, y * k]),
        0.006,
      ),
      uni(c),
      parent,
      pos,
      [1, 1, 1],
      rot,
    );
  // fourrure (loup, caniche) : fibres claires et sombres
  const fourrure = c =>
    memo('fourrure' + c, () =>
      O.texture((g, S) => {
        O.fond(g, S, c);
        O.fibres(g, S, 1500, eclaircir(c, -0.35), 0.6, 18);
        O.fibres(g, S, 800, eclaircir(c, 0.35), 0.5, 14);
      }),
    );
  const maille = memo('maille', () =>
    O.texture((g, S) => {
      O.fond(g, S, '#5a5e64');
      g.strokeStyle = '#c8ccd2';
      g.lineWidth = 2;
      for (let y = 0; y < S; y += 10)
        for (let x = (y / 10) % 2 ? 5 : 0; x < S; x += 10) {
          g.beginPath();
          g.arc(x, y, 4, 0, PI * 2);
          g.stroke();
        }
    }),
  );
  Object.assign(CHAPEAUX, {
    // bandeau noué (biathlète, toubib) : bande autour du front, nœud et pans derrière
    bandeau(t, c) {
      piece(anneau(0.108, 0.014), tx(c), t, [0, C[1] + 0.035, C[2]], [1, 1, 1.06], [PI / 2 - 0.2, 0, 0]);
      const n = pos(0, 0.15, -1.05, R * 1.08);
      piece(SPH, tx(c), t, n, [0.018, 0.016, 0.014]);
      [-1, 1].forEach(s =>
        piece(BOITE, tx(c), t, [n[0] + s * 0.02, n[1] - 0.03, n[2] - 0.01], [0.022, 0.06, 0.005], [0.3, 0, s * 0.5]),
      );
    },
    // caniche rose perché sur la tête de la dresseuse, et sa plume
    caniche(t, c) {
      const f = fourrure(c),
        g = G();
      g.position.set(0, C[1] + 0.13, C[2] - 0.01);
      g.scale.setScalar(1.5);
      t.add(g);
      piece(SPH, f, g, [0, 0.03, 0], [0.05, 0.04, 0.07]);
      piece(SPH, f, g, [0, 0.08, 0.06], [0.04, 0.042, 0.04]);
      piece(SPH, f, g, [0, 0.07, 0.1], [0.018, 0.016, 0.025]);
      piece(SPH, uni('#2a2420'), g, [0, 0.072, 0.124], [0.008, 0.008, 0.006]);
      [-1, 1].forEach(s => piece(SPH, f, g, [s * 0.035, 0.07, 0.05], [0.015, 0.03, 0.015]));
      piece(SPH, f, g, [0, 0.07, -0.07], [0.02, 0.02, 0.02]);
      [
        [-0.03, 0.04],
        [0.03, 0.04],
        [-0.03, -0.04],
        [0.03, -0.04],
      ].forEach(([x, z]) => piece(SPH, f, g, [x, -0.01, z], [0.016, 0.016, 0.016]));
      piece(anneau(0.03, 0.006), uni('#b8342a'), g, [0, 0.05, 0.055], [1, 1, 1], [PI / 2 - 0.3, 0, 0]);
      piece(
        profil(
          [
            [0, 0],
            [0.04, 0.08],
            [0.045, 0.2],
            [0.02, 0.26],
            [0.005, 0.18],
            [-0.01, 0.07],
          ],
          0.008,
        ),
        tx('#2a2420'),
        t,
        [0.06, C[1] + 0.1, C[2] - 0.05],
      ).rotation.set(-0.6, 0.3, -0.5);
    },
  });
  Object.assign(CHAPEAUX, {
    aureole: (t, c) => lueur(anneau(0.11, 0.008), c, t, [0, C[1] + 0.17, C[2] - 0.03], [1, 1, 1], [PI / 2 - 0.4, 0, 0]),
    // coiffe d'infirmière à croix verte
    coiffeInfirmiere(t, c) {
      piece(BOITE, BLANC, t, [0, C[1] + 0.1, C[2] + 0.03], [0.15, 0.05, 0.1], [-0.3, 0, 0]);
      croix(t, c, null, [0, C[1] + 0.115, C[2] + 0.083], [-0.3, 0, 0], 0.035);
    },
  });
  Object.assign(VISAGE, {
    // foulard remonté sur le nez
    foulardVisage: (t, Y, c) => piece(SPH, tx(c), t, [0, Y.y - 0.06, Y.z - 0.04], [0.1, 0.06, 0.072]),
    // masque à gaz : groin, cartouche filtrante et grosses lunettes vertes
    masqueGaz(t, Y, c) {
      piece(SPH, tx(c || '#463a32'), t, [0, Y.y - 0.055, Y.z - 0.02], [0.07, 0.06, 0.055]);
      barre(ACIER_SOMBRE, t, 'z', [0, Y.y - 0.07, Y.z + 0.04], 0.03, 0.045);
      [-1, 1].forEach(s => {
        piece(CYL, cr('#2a2420'), t, [s * Y.x, Y.y, Y.z + 0.004], [0.026, 0.016, 0.026], [PI / 2, 0, 0]);
        lueur(SPH, '#9aff6a', t, [s * Y.x, Y.y, Y.z + 0.013], [0.02, 0.02, 0.006]);
      });
      piece(anneau(0.11, 0.008), cr('#2a2420'), t, [0, Y.y, C[2]], [1, 1, 1.08], [PI / 2, 0, 0]);
    },
  });
  // longueur de la jambe (cm, de la cheville au genou), pour les échasses
  const longueurOs = (r, nom) => os(r, nom).position.length();
  Object.assign(CORPS, {
    // basques de veste qui tombent sur les hanches
    basque: (r, c) =>
      piece(
        tour(
          [
            [0.155, 0.06],
            [0.19, -0.1],
            [0, -0.1],
          ].reverse(),
        ),
        tx(c),
        accroche(r, 'Hips', [0, 4, 0]),
      ),
    // robe longue (religieuses, moine, prophète) : jusqu'à mi-mollet
    robe: (r, c) =>
      piece(
        tour(
          [
            [0.15, 0.08],
            [0.21, -0.25],
            [0.25, -0.55],
            [0.24, -0.58],
            [0, -0.58],
          ].reverse(),
        ),
        tx(c),
        accroche(r, 'Hips', [0, 2, 0]),
      ),
    // lasso enroulé à la hanche
    lassoHanche(r, c) {
      const h = accroche(r, 'Hips', [-16, -4, 0]);
      for (let i = 0; i < 3; i++)
        piece(anneau(0.075 - i * 0.006, 0.007), tx(c), h, [0, -i * 0.012, 0], [1, 1, 1], [0, PI / 2, 0]);
    },
    ceintureChampion(r, c) {
      const h = accroche(r, 'Hips', [0, 6, 0]);
      piece(anneau(0.15, 0.026), cr('#2a2420'), h, [0, 0, 0], [1, 0.78, 1], [PI / 2, 0, 0]);
      piece(CYL, metal(c), h, [0, 0, 0.125], [0.07, 0.012, 0.055], [PI / 2, 0, 0]);
      piece(CYL, metal(eclaircir(c, -0.2)), h, [0, 0, 0.135], [0.035, 0.008, 0.03], [PI / 2, 0, 0]);
    },
    // gilet noir à étoiles du videur
    giletEtoiles(r, c) {
      CORPS.gilet(r, c);
      const p = accroche(r, 'Spine2', [0, -4, 13]);
      [
        [-0.08, 0.06],
        [0.08, 0.06],
        [-0.09, -0.06],
        [0.09, -0.06],
      ].forEach(([x, y]) => etoile(p, '#ecdcb6', [x, y, 0.004], 0.022));
    },
    etoile: (r, c) => etoile(accroche(r, 'Spine2', [0, 0, 13.5]), c, [0, 0, 0], 0.05),
    // épaulières en cotte de mailles
    mailles: r =>
      ['LeftShoulder', 'RightShoulder'].forEach(n =>
        piece(SPH, maille, accroche(r, n, [0, 12, 0]), [0, 0.01, 0], [0.1, 0.065, 0.1]),
      ),
    // stéthoscope autour du cou
    stethoscope(r) {
      const c = accroche(r, 'Neck', [0, -2, 0]);
      piece(
        new THREE.TorusGeometry(0.075, 0.006, 6, 24, PI * 1.3),
        cr('#2a2420'),
        c,
        [0, 0, 0.005],
        [1, 1, 1],
        [PI / 2, 0, PI * 0.35],
      );
      [-1, 1].forEach(s =>
        piece(
          tube(
            [
              [s * 0.06, 0, 0.05],
              [s * 0.05, -0.08, 0.1],
              [s * 0.02, -0.16, 0.11],
            ],
            0.005,
            10,
          ),
          cr('#2a2420'),
          c,
        ),
      );
      piece(CYL, ACIER, c, [0.02, -0.17, 0.11], [0.018, 0.008, 0.018], [PI / 2, 0, 0]);
    },
    // échasses du Géant de feu : prolongent les jambes sous les pieds (le modèle est surélevé d'autant, voir Z.hausse)
    echasses(r, c) {
      ['LeftLeg', 'RightLeg'].forEach(n => {
        const l = longueurOs(r, n.replace('Leg', 'Foot'));
        const a = accroche(r, n, [0, l * 0.7, 0]);
        barre(bois(c), a, 'y', [0, 0.32, -0.02], 0.022, 0.75);
        piece(BOITE, bois(eclaircir(c, -0.2)), a, [0, 0.1, 0.02], [0.06, 0.02, 0.1]);
        [0, 0.12].forEach(y =>
          piece(anneau(0.045, 0.008), cr('#2a2420'), a, [0, y - 0.02, 0], [1, 1, 1], [PI / 2, 0, 0]),
        );
      });
    },
    // bras gauche mécanique du Roi de la casse
    brasMeca(r) {
      const a = accroche(r, 'LeftForeArm', [0, 0, 0]);
      for (let i = 0; i < 3; i++)
        piece(
          CYL,
          i % 2 ? ACIER_SOMBRE : ACIER,
          a,
          [0, 0.04 + i * 0.07, 0],
          [0.05 - i * 0.004, 0.06, 0.05 - i * 0.004],
        );
      [0.02, 0.24].forEach(y => piece(SPH, LAITON, a, [0, y, 0], [0.04, 0.04, 0.04]));
      const m = accroche(r, 'LeftHand', [0, 2, 0]);
      piece(SPH, ACIER_SOMBRE, m, [0, 0.02, 0], [0.045, 0.04, 0.04]);
      [-1, 0, 1].forEach(k =>
        piece(CONE, ACIER, m, [k * 0.025, 0.08, k ? 0 : 0.02], [0.012, 0.07, 0.012], [k ? 0 : 0.3, 0, -k * 0.25]),
      );
    },
    // cape de fourrure (peau de loup du chef scout)
    capeFourrure(r, c) {
      voile(
        new THREE.CylinderGeometry(1, 1.5, 1, 20, 1, true, PI / 2 + 0.3, PI - 0.6),
        fourrure(c),
        accroche(r, 'Spine2', [0, 14, -2]),
        [0, -0.35, 0],
        [0.16, 0.7, 0.14],
      );
      piece(SPH, fourrure(c), accroche(r, 'LeftShoulder', [0, 10, 0]), [0, 0.03, 0], [0.1, 0.06, 0.11]);
    },
    brassard: (r, c) => piece(CYL, tx(c), accroche(r, 'LeftArm', [0, 14, 0]), [0, 0, 0], [0.05, 0.06, 0.05]),
    brassards: (r, c) =>
      ['LeftArm', 'RightArm'].forEach(n =>
        piece(CYL, tx(c), accroche(r, n, [0, 18, 0]), [0, 0, 0], [0.05, 0.05, 0.05]),
      ),
    // bandes réfléchissantes (veste de pompier) sur bras et jambes
    bandes: (r, c) =>
      ['LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg'].forEach(n =>
        piece(
          CYL,
          uni(c),
          accroche(r, n, [0, 12, 0]),
          [0, 0, 0],
          [n.includes('Leg') ? 0.06 : 0.045, 0.025, n.includes('Leg') ? 0.06 : 0.045],
        ),
      ),
    harnais: (r, c) => bretelles(r, cr(c), 0.03),
  });
  Object.assign(ARMES, {
    masse(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.017, 0.8);
      piece(
        profil(
          [
            [-0.06, -0.07],
            [0.06, -0.07],
            [0.06, 0.12],
            [-0.06, 0.12],
          ],
          0.09,
        ),
        metal('#8a8e94'),
        m,
        [0.62, -0.02, 0],
        [1, 1, 1],
        [0, 0, PI / 2],
      );
    },
    // grosse planche de bois cloutée (Sœur Mêlée)
    planche(m) {
      piece(BOITE, bois('#a87a4a'), m, [0.3, 0, 0], [0.9, 0.11, 0.035]);
      [0.5, 0.65].forEach(x => piece(SPH, ACIER, m, [x, 0.03, 0.02], [0.008, 0.008, 0.008]));
    },
    // chaîne passée sur l'épaule (Roi de la casse) : maillons alternés
    chaine(m) {
      for (let i = 0; i < 12; i++)
        piece(anneau(0.024, 0.007), ACIER, m, [0.03 + i * 0.038, 0, 0], [1.4, 1, 1], [i % 2 ? PI / 2 : 0, 0, 0]);
      piece(
        tube(
          [
            [0.48, 0, 0],
            [0.54, 0.03, 0],
            [0.54, 0.08, 0],
            [0.5, 0.08, 0],
          ],
          0.01,
          10,
        ),
        ACIER_SOMBRE,
        m,
      );
    },
    cisailles(m) {
      const g = G();
      g.scale.setScalar(1.8);
      m.add(g);
      ARMES.secateur(g);
    },
    // éventail de trois couteaux de lancer
    couteauxEventail(m) {
      [-0.45, 0, 0.45].forEach(a => {
        const g = G();
        g.rotation.x = a;
        m.add(g);
        ARMES.couteau(g);
      });
    },
    perceuseVerte: m => ARMES.perceuse(m, '#4a8a44'),
  });
  Object.assign(GAUCHE, {
    hache: m => ARMES.hache(m),
    torche: m => ARMES.torche(m),
    couteauxEventail: m => ARMES.couteauxEventail(m),
  });
  'masse planche chaine'.split(' ').forEach(k => (PRISE[k] = 'melee'));

  // ---------- Palette des illustrations : crème, encre, et la couleur de la famille ----------
  const creme = '#f0e8d4',
    creme2 = '#d8caa8',
    encre = '#2a2420',
    encre2 = '#463a32',
    orange = '#d8662c',
    orangeF = '#a84c22',
    rouge = '#b8342a',
    rougeF = '#7a2620',
    vert = '#4a8a44',
    vertF = '#2e5e30',
    jean = '#4a6a98',
    rose = '#e2909e',
    brun = '#7a4a2a',
    blond = '#e8c870',
    blanc = '#e2dccf',
    gris = '#a8a49c';

  // ---------- Le roster : chaque survivant du jeu, d'après son illustration ----------
  // h haut, b bras, ab avant-bras, bs bassin, c cuisses, j jambes, p pieds ; motifs [[type, couleur, zones], …] ;
  // coif [style, couleur] ; chap [type, couleur, options] ; vis ; corps ; arme (main droite) ; gauche ; bouclier ; nez
  const S = (id, nom, cat, o) => Object.assign({ id, nom, cat }, o);
  const ROSTER = [
    // --- tireurs (orange) ---
    S('gun', 'Miss One-Colt', 'Tireuse', {
      peau: 'claire',
      h: creme,
      b: orange,
      ab: orange,
      c: orange,
      j: orange,
      p: encre,
      coif: ['tresse', orangeF],
      chap: ['cowboy', encre2],
      corps: [
        ['basque', orange],
        ['foulard', orangeF],
        ['ceinture', brun],
        ['lassoHanche', '#c8a060'],
      ],
      arme: 'pistolet',
      texte: 'Cow-girl de la fête foraine : veste à franges, un vieux revolver, et elle ne rate presque jamais.',
    }),
    S('twocolts', 'Miss Two-Colts', 'Tireuse', {
      peau: 'claire',
      h: creme,
      b: orange,
      ab: orange,
      c: orange,
      j: orange,
      p: encre,
      coif: ['tresse', orangeF],
      chap: ['cowboy', '#efe2c4'],
      corps: [
        ['basque', orange],
        ['foulard', encre],
        ['ceinture', brun],
        ['lassoHanche', '#c8a060'],
      ],
      arme: 'pistolet',
      gauche: 'pistolet',
      texte: 'La grande sœur, chapeau clair : un revolver dans chaque main.',
    }),
    S('snp', 'La Biathlète', 'Tireuse', {
      peau: 'claire',
      h: creme2,
      motifs: [['camo', '#8a7a62', ['haut', 'bras', 'avantBras', 'bassin', 'cuisses', 'jambes']]],
      c: creme2,
      p: encre,
      coif: ['queue', blond],
      chap: ['bandeau', blanc],
      corps: [
        ['gants', encre],
        ['brassard', orange],
      ],
      arme: 'sniper',
      texte: 'Ancienne championne de biathlon, en treillis clair : elle tire de très loin.',
    }),
    S('sht', 'Calibre 12', 'Tireur', {
      peau: 'mate',
      h: encre2,
      c: encre2,
      p: encre,
      coif: ['court', encre],
      vis: [['barbe', encre]],
      corps: [
        ['gilet', encre],
        ['brassard', orange],
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'pompe',
      texte: 'Barbu taciturne en tenue noire au fusil à pompe : de près, rien ne passe.',
    }),
    S('xbow', 'Arbalète de camp', 'Tireuse', {
      peau: 'claire',
      h: orange,
      ab: 'peau',
      c: encre,
      j: 'peau',
      p: encre,
      peauNue: ['avantBras', 'jambes'],
      coif: ['long', encre],
      chap: ['scout', orange],
      corps: [
        ['foulard', orangeF],
        ['ceinture', brun],
      ],
      arme: 'arbalete',
      texte: 'Monitrice de colonie, grand chapeau et short noir, arbalète au poing.',
    }),
    S('flame', 'Cracheur de feu', 'Tireur', {
      peau: 'bronzee',
      h: 'peau',
      c: encre,
      p: encre,
      peauNue: ['haut', 'bras', 'avantBras'],
      motifs: [['tatouages', encre, ['haut', 'bras', 'avantBras']]],
      coif: ['crete', encre],
      corps: [
        ['poignets', encre],
        ['ceinture', encre],
        ['sacoche', brun],
      ],
      arme: 'torche',
      gauche: 'torche',
      texte: 'Artiste de cirque tatoué : une torche dans chaque main, il souffle le feu sur la horde.',
    }),
    S('molo', 'La Barmaid', 'Tireuse', {
      peau: 'claire',
      h: encre,
      b: 'peau',
      ab: 'peau',
      c: encre2,
      p: encre,
      peauNue: ['bras', 'avantBras'],
      motifs: [['tatouages', encre, ['bras']]],
      coif: ['herisse', orange],
      corps: [
        ['brassards', orange],
        ['ceinture', encre],
      ],
      arme: 'bouteille',
      gauche: 'bouteilleBrune',
      texte: 'Punk au gilet clouté : elle lance ses cocktails enflammés comme elle servait les clients.',
    }),
    S('swat', 'Lanceuse de couteaux', 'Tireuse', {
      peau: 'claire',
      h: encre,
      b: 'peau',
      ab: 'peau',
      c: 'peau',
      j: 'peau',
      p: orange,
      bs: orange,
      peauNue: ['bras', 'avantBras'],
      motifs: [
        ['resille', encre, ['cuisses', 'jambes']],
        ['carreaux', rougeF, ['bassin']],
      ],
      coif: ['couettes', orange],
      corps: [
        ['foulard', orange],
        ['basque', orange],
      ],
      arme: 'couteauxEventail',
      gauche: 'couteauxEventail',
      texte: 'Numéro de foire en résille : ses lames volent en éventail sans qu’elle regarde.',
    }),
    S('hunter', 'Écureuil-Vif', 'Tireur', {
      peau: 'claire',
      h: orange,
      c: orange,
      j: 'peau',
      p: brun,
      peauNue: ['jambes'],
      coif: ['court', encre],
      chap: ['scout', orange],
      corps: [
        ['foulard', orangeF],
        ['ceinture', brun],
      ],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Le gamin du camp, tout en orange, toujours un arc à la main.',
    }),
    S('doc', 'Sœur Pistole', 'Tireuse', {
      peau: 'agee',
      h: encre,
      c: encre,
      p: encre,
      chap: ['cornette', encre],
      vis: [['lunettes']],
      corps: [
        ['fauteuil', '#2a2420'],
        ['robe', encre],
        ['tablier', creme],
        ['col', blanc],
      ],
      arme: 'pistolet',
      gauche: 'tasse',
      texte: 'Vieille religieuse en fauteuil : une tasse de thé, un pistolet, et elle bénit en tirant.',
    }),
    S('nailer', 'La Couvreuse', 'Tireuse', {
      peau: 'claire',
      h: jean,
      c: jean,
      p: encre,
      coif: ['tresse', brun],
      chap: ['chantier', orange],
      vis: [['lunettesFront']],
      corps: [
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'cloueur',
      texte: 'Couvreuse en bleu de travail, casque orange : son cloueur crible la horde.',
    }),
    S('ranger', 'Papy Ball-trap', 'Tireur', {
      peau: 'agee',
      h: orange,
      c: encre2,
      p: orange,
      coif: ['ebouriffe', blanc],
      vis: [['moustache', blanc]],
      nez: '#d04a3a',
      corps: [['chaisePliante', '#d8662c']],
      arme: 'fusil',
      texte: 'Retraité en survêtement orange et claquettes : il tire depuis sa chaise pliante.',
    }),
    S('chief_police', 'La Dompteuse', 'Cheffe', {
      peau: 'claire',
      h: rouge,
      b: 'peau',
      ab: 'peau',
      bs: rouge,
      c: 'peau',
      j: encre,
      p: encre,
      peauNue: ['bras', 'avantBras', 'cuisses'],
      coif: ['long', encre],
      corps: [
        ['poignets', rouge],
        ['ceinture', encre],
      ],
      arme: 'fouet',
      texte: 'Dompteuse de tigres en justaucorps rouge et cuissardes : son fouet claque et la horde recule.',
    }),
    S('chief_trap', 'Akela', 'Chef', {
      peau: 'agee',
      h: creme,
      c: brun,
      j: 'peau',
      p: brun,
      peauNue: ['jambes'],
      coif: ['court', blanc],
      chap: ['scout', brun],
      vis: [['grandeBarbe', blanc]],
      corps: [
        ['foulard', orange],
        ['capeFourrure', '#4a3e34'],
        ['ceinture', brun],
      ],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Le vieux chef scout sous sa peau de loup, grand arc à la main.',
    }),
    S('rocket', 'Bazooka', 'Tireur', {
      peau: 'mate',
      h: creme2,
      c: orange,
      p: brun,
      coif: ['court', encre],
      corps: [
        ['ceinture', brun],
        ['sacoche', brun],
      ],
      arme: 'bazooka',
      texte: 'Ancien artificier : un tube sur l’épaule, et un trou dans la horde.',
    }),
    S('v_sniper', 'L’Œil des secours', 'Tireur', {
      peau: 'mate',
      h: orange,
      c: orange,
      p: encre,
      coif: ['queue', encre],
      chap: ['casque', orange, { bande: creme }],
      vis: [['foulardVisage', orangeF]],
      corps: [
        ['bandes', creme],
        ['gants', encre],
      ],
      arme: 'sniper',
      texte: 'Tireur d’élite des secours, casque et masque orange : il veille depuis les toits.',
    }),
    S('heavyflame', 'Le Géant de feu', 'Tireur', {
      hausse: 0.5,
      peau: 'bronzee',
      h: encre,
      b: 'peau',
      ab: 'peau',
      c: encre,
      p: encre,
      peauNue: ['bras', 'avantBras'],
      coif: ['queue', encre],
      corps: [
        ['echasses', '#8a5a32'],
        ['brassard', orange],
        ['gants', encre],
      ],
      arme: 'torche',
      gauche: 'torche',
      texte: 'Perché sur ses échasses, il crache des cercles de feu sur la horde.',
    }),
    S('chief_rail', 'Monsieur Terminus', 'Chef', {
      peau: 'agee',
      h: '#2e3446',
      c: encre,
      p: encre,
      coif: ['court', gris],
      chap: ['kepi', encre],
      vis: [['barbe', gris]],
      corps: [
        ['manteau', encre],
        ['basque', encre],
        ['foulard', orange],
        ['boutons', '#c8a040'],
      ],
      arme: 'lanterne',
      texte: 'Chef de gare de la ligne fantôme, long manteau noir et lanterne levée.',
    }),
    S('hirond', 'L’Hirondelle des wagons', 'Tireuse', {
      peau: 'mate',
      h: orange,
      c: orange,
      p: encre,
      coif: ['court', encre],
      chap: ['casquette', orange],
      corps: [
        ['foulard', orangeF],
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'fusil',
      texte: 'Elle saute de wagon en wagon, carabine à la main.',
    }),
    S('veuve', 'La Veuve du Tunnel', 'Tireuse', {
      peau: 'claire',
      h: creme,
      c: creme,
      j: 'peau',
      p: encre,
      peauNue: ['jambes'],
      coif: ['couettes', encre],
      chap: ['scout', creme2],
      corps: [
        ['foulard', orange],
        ['ceinture', brun],
      ],
      arme: 'arbalete',
      texte: 'Elle guette à la sortie du tunnel, arbalète armée.',
    }),
    S('sauteur', 'Le Saute-Viaduc', 'Tireur', {
      peau: 'mate',
      h: '#6a665e',
      motifs: [['camo', encre2, ['haut', 'bras', 'avantBras', 'bassin', 'cuisses', 'jambes']]],
      c: '#6a665e',
      p: encre,
      coif: ['queue', encre],
      chap: ['casque', '#6a665e'],
      corps: [
        ['foulard', orange],
        ['harnais', orangeF],
        ['gants', encre],
      ],
      arme: 'poings',
      texte: 'Casse-cou des viaducs : il saute sur la horde poings en avant.',
    }),
    S('survolte', 'Le Survolté', 'Tireur', {
      peau: 'claire',
      h: creme,
      c: creme,
      p: encre,
      coif: ['herisse', encre],
      chap: ['bandeau', encre],
      corps: [
        ['gants', vert],
        ['ceinture', encre],
      ],
      arme: 'pinces',
      texte: 'Branché sur une batterie de voiture : ses câbles crépitent.',
    }),
    // --- mêlée (rouge) ---
    S('axe', 'Fend-la-Bûche', 'Mêlée', {
      peau: 'mate',
      h: orange,
      motifs: [['carreaux', orangeF, ['haut', 'bras', 'avantBras']]],
      c: encre,
      p: encre,
      coif: ['court', blanc],
      chap: ['cowboy', encre2],
      vis: [['barbe', blanc]],
      corps: [['tablier', creme]],
      arme: 'hache',
      texte: 'Bûcheron costaud, sa hache fend les crânes comme des bûches.',
    }),
    S('cop', 'L’Hercule', 'Mêlée', {
      peau: 'rose',
      h: creme,
      b: 'peau',
      ab: 'peau',
      c: creme,
      j: 'peau',
      p: encre,
      peauNue: ['bras', 'avantBras', 'jambes'],
      motifs: [['rayures', rouge, ['haut', 'bassin', 'cuisses']]],
      coif: ['chauve'],
      vis: [['moustache', encre]],
      corps: [
        ['foulard', rouge],
        ['poignets', encre],
        ['ceintureChampion', '#c8a040'],
      ],
      arme: 'poings',
      texte: 'Hercule de foire, maillot rayé et ceinture de champion : ses poings suffisent.',
    }),
    S('butch', 'Gros Couperet', 'Mêlée', {
      peau: 'rose',
      h: rougeF,
      motifs: [['carreaux', encre, ['haut', 'bras', 'avantBras']]],
      c: encre,
      p: encre,
      coif: ['court', encre],
      chap: ['cowboy', encre],
      corps: [['tablier', orangeF]],
      arme: 'couperet',
      texte: 'Le boucher du village, tablier taché, couperet en main.',
    }),
    S('monk', 'Le Moine voisin', 'Mêlée', {
      peau: 'mate',
      h: rouge,
      c: rouge,
      j: encre,
      p: encre,
      coif: ['chauve'],
      corps: [
        ['robe', rouge],
        ['ceinture', rougeF],
        ['poignets', encre],
      ],
      arme: 'baton',
      texte: 'Moine des arts martiaux en robe rouge : son bâton tourne comme une hélice.',
    }),
    S('riot', 'Videur du chapiteau', 'Mêlée', {
      peau: 'rose',
      h: creme,
      b: 'peau',
      ab: 'peau',
      c: rouge,
      p: encre,
      peauNue: ['bras', 'avantBras'],
      motifs: [['rayures', rouge, ['haut']]],
      chap: ['videur', rougeF],
      corps: [
        ['giletEtoiles', encre],
        ['poignets', encre],
      ],
      arme: 'poings',
      bouclier: 'rond',
      texte: 'Videur du cirque, gilet étoilé et bouclier rond : personne ne passe.',
    }),
    S('pitch', 'Clown de rodéo', 'Mêlée', {
      peau: 'claire',
      h: rouge,
      motifs: [['carreaux', creme, ['haut', 'bras', 'avantBras']]],
      c: rouge,
      p: encre,
      coif: ['herisse', encre],
      chap: ['cowboy', rouge],
      corps: [
        ['salopette', rouge],
        ['foulard', creme],
      ],
      arme: 'fourche',
      texte: 'Clown de rodéo en salopette rouge, fourche à foin en main.',
    }),
    S('amb', 'Sœur Mêlée', 'Mêlée', {
      peau: 'claire',
      h: encre,
      ab: creme,
      c: encre,
      p: encre,
      chap: ['cornette', encre],
      corps: [
        ['robe', encre],
        ['tablier', creme],
        ['col', blanc],
      ],
      arme: 'planche',
      texte: 'Religieuse bagarreuse : elle cogne avec une planche pour le salut des âmes.',
    }),
    S('orderly', 'Frère Carillon', 'Mêlée', {
      peau: 'agee',
      h: vert,
      b: creme,
      ab: creme,
      c: vert,
      p: brun,
      coif: ['couronne', blanc],
      chap: ['capuche', creme],
      vis: [['grandeBarbe', blanc]],
      corps: [
        ['robe', vert],
        ['ceinture', creme],
      ],
      arme: 'masse',
      texte: 'Sonneur de cloches à la barbe blanche : sa masse résonne sur les crânes.',
    }),
    S('chief_farm', 'La Reine du rodéo', 'Cheffe', {
      peau: 'claire',
      h: rouge,
      motifs: [['carreaux', creme, ['haut', 'bras', 'avantBras']]],
      c: creme,
      p: encre,
      coif: ['long', blond],
      chap: ['cowboy', rose],
      corps: [
        ['foulard', rouge],
        ['ceinture', brun],
        ['etoileCuisse', rouge],
      ],
      arme: 'lasso',
      texte: 'Reine du rodéo, chapeau rose et jambières blanches, lasso au vent.',
    }),
    S('handler', 'Madame Pompon', 'Mêlée', {
      peau: 'claire',
      h: rouge,
      c: encre,
      j: rouge,
      p: encre,
      motifs: [['rayures', encre, ['jambes']]],
      coif: ['long', encre],
      chap: ['caniche', rose],
      corps: [
        ['epaulettes', '#c8a040'],
        ['boutons', '#c8a040'],
        ['basque', rouge],
      ],
      arme: 'fouet',
      texte: 'Dresseuse de caniches roses, un caniche perché sur la tête.',
    }),
    S('assassin', 'Le Samouraï', 'Mêlée', {
      peau: 'mate',
      h: creme,
      c: orange,
      p: encre,
      coif: ['queue', encre],
      corps: [
        ['foulard', rouge],
        ['ceinture', encre],
      ],
      arme: 'katana',
      texte: 'Kimono crème et hakama orange : un sabre, un geste, un zombie de moins.',
    }),
    S('saint', 'L’Illuminé', 'Mêlée', {
      peau: 'agee',
      h: creme,
      c: creme,
      j: creme,
      p: brun,
      coif: ['chauve'],
      chap: ['aureole', '#ffe08a'],
      vis: [['grandeBarbe', blanc]],
      motifs: [['pieces', rouge, ['haut', 'cuisses']]],
      corps: [
        ['robe', creme],
        ['etole', rouge],
      ],
      arme: 'baton',
      texte: 'Prophète en haillons rapiécés, auréole au-dessus du crâne, bâton levé.',
    }),
    S('rempart', 'Le Rempart du 7 h 12', 'Mêlée', {
      peau: 'mate',
      h: '#3e5478',
      c: jean,
      p: encre,
      coif: ['court', encre],
      chap: ['casquette', encre],
      vis: [['barbe', encre]],
      corps: [
        ['foulard', rouge],
        ['salopette', jean],
        ['ceinture', encre],
      ],
      arme: 'poings',
      bouclier: 'porte',
      texte: 'Il a arraché la porte du train de 7 h 12 et s’en sert de bouclier.',
    }),
    S('skater', 'Skateur à clé', 'Mêlée', {
      peau: 'claire',
      h: creme,
      c: encre2,
      p: encre,
      motifs: [['damier', creme, ['pieds']]],
      coif: ['herisse', vert],
      vis: [['lunettesFront']],
      corps: [
        ['brassards', vert],
        ['ceinture', encre],
      ],
      arme: 'cle',
      texte: 'Il dévale les rampes sur son skate, une clé à molette en main.',
    }),
    S('fauves', 'La Reine des fauves', 'Mêlée', {
      peau: 'claire',
      h: creme,
      b: 'peau',
      ab: 'peau',
      c: rouge,
      p: orange,
      peauNue: ['bras', 'avantBras'],
      coif: ['herisse', orange],
      corps: [
        ['foulard', orange],
        ['ceinture', encre],
        ['poignets', encre],
      ],
      arme: 'fouet',
      texte: 'Elle arrive avec son tigre, et le tigre a faim.',
    }),
    S('ringgiant', 'Le Géant du ring', 'Mêlée', {
      peau: 'mate',
      h: rouge,
      b: 'peau',
      ab: 'peau',
      c: rouge,
      j: 'peau',
      p: encre,
      peauNue: ['bras', 'avantBras', 'jambes'],
      motifs: [['rayures', encre, ['haut']]],
      coif: ['chauve'],
      vis: [['moustache', encre]],
      corps: [
        ['ceintureChampion', '#c8a040'],
        ['poignets', creme],
      ],
      arme: 'poings',
      texte: 'Catcheur géant, ceinture de champion : ses poings suffisent.',
    }),
    S('gladiator', 'Le Gladiateur punk', 'Mêlée', {
      peau: 'claire',
      h: encre2,
      c: rouge,
      p: encre,
      motifs: [['carreaux', creme, ['bassin', 'cuisses']]],
      coif: ['herisse', encre],
      chap: ['gladiateur', rouge],
      corps: [['mailles'], ['plastron', encre2], ['basque', rouge]],
      arme: 'epee',
      bouclier: 'rondNoir',
      texte: 'Punk en cotte de mailles : glaive et bouclier à pointes.',
    }),
    S('pogo', 'Le Roi du pogo', 'Mêlée', {
      peau: 'claire',
      h: creme,
      c: creme,
      p: encre,
      coif: ['herisse', orange],
      corps: [
        ['etoile', rouge],
        ['foulard', orange],
        ['ceinture', encre],
      ],
      arme: 'poings',
      texte: 'Le roi des concerts punk : il saute, il cogne, il ne s’arrête jamais.',
    }),
    // --- soutien (vert) ---
    S('med', 'Sœur Bicyclette', 'Soutien', {
      peau: 'claire',
      h: encre,
      ab: creme,
      c: encre,
      p: encre,
      chap: ['cornette', encre],
      corps: [
        ['robe', encre],
        ['tablier', creme],
        ['col', blanc],
      ],
      arme: 'trousse',
      texte: 'Elle pédale de blessé en blessé avec son panier de pansements.',
    }),
    S('mech', 'Mécano stock-car', 'Soutien', {
      peau: 'claire',
      h: vert,
      c: vert,
      p: encre,
      motifs: [['damier', vertF, ['haut', 'bras', 'avantBras', 'bassin', 'cuisses', 'jambes']]],
      coif: ['herisse', vert],
      vis: [['lunettesFront']],
      corps: [
        ['ceinture', encre],
        ['gants', encre],
      ],
      arme: 'cle',
      texte: 'Pilote de stock-car en combinaison à damier : elle répare tout avec sa clé.',
    }),
    S('lead', 'Le Coach', 'Soutien', {
      peau: 'agee',
      h: creme,
      c: creme,
      p: encre,
      coif: ['ebouriffe', blanc],
      corps: [['sifflet'], ['ceinture', encre]],
      arme: 'aucune',
      texte: 'Vieil entraîneur en survêtement : un coup de sifflet et tout le monde se bat mieux.',
    }),
    S('pharma', 'Sœur Alambic', 'Soutien', {
      peau: 'claire',
      h: encre,
      c: encre,
      p: encre,
      coif: ['carre', encre],
      corps: [
        ['robe', encre],
        ['tablier', creme],
        ['ceinture', vert],
      ],
      arme: 'fiole',
      texte: 'Elle distille des remèdes douteux mais efficaces.',
    }),
    S('priest', 'L’Exorciste', 'Soutien', {
      peau: 'agee',
      h: encre,
      c: encre,
      p: encre,
      coif: ['court', gris],
      corps: [
        ['robe', encre],
        ['col', blanc],
        ['etole', vert],
      ],
      arme: 'crosse',
      texte: 'Prêtre exorciste : crosse et eau bénite contre la horde.',
    }),
    S('carp', 'Bricoleur du dimanche', 'Soutien', {
      peau: 'rose',
      h: creme,
      c: '#c8b088',
      j: 'peau',
      p: brun,
      peauNue: ['jambes'],
      coif: ['couronne', brun],
      vis: [['moustache', brun]],
      corps: [
        ['col', vert],
        ['chaussettes', blanc],
      ],
      arme: 'perceuseVerte',
      texte: 'En sandales et chaussettes, il répare les barricades à la perceuse.',
    }),
    S('chief_care', 'La Mère Abbesse', 'Cheffe', {
      peau: 'claire',
      h: creme,
      c: creme,
      p: encre,
      chap: ['cornette', encre],
      corps: [
        ['robe', creme],
        ['cape', encre],
        ['gants', vert],
      ],
      arme: 'cisailles',
      texte: 'Elle dirige le dortoir des sœurs d’une main de fer et de grandes cisailles.',
    }),
    S('chief_tech', 'Le Roi de la casse', 'Chef', {
      peau: 'claire',
      h: vert,
      c: creme,
      p: encre,
      coif: ['herisse', blanc],
      corps: [['salopette', creme], ['brasMeca'], ['gants', encre]],
      arme: 'chaine',
      texte: 'Il règne sur la casse : bras mécanique et chaîne sur l’épaule.',
    }),
    S('chief_comm', 'La Présidente', 'Cheffe', {
      peau: 'claire',
      h: rose,
      c: rose,
      j: 'peau',
      p: vert,
      peauNue: ['jambes'],
      coif: ['queue', encre],
      corps: [
        ['basque', rose],
        ['col', vert],
      ],
      arme: 'megaphone',
      texte: 'Présidente du comité des fêtes en tailleur rose : au mégaphone, elle organise la défense.',
    }),
    S('welder', 'Soudeuse masquée', 'Soutien', {
      peau: 'claire',
      h: creme,
      c: creme,
      p: encre,
      motifs: [['salete', encre2, ['haut', 'cuisses', 'jambes']]],
      coif: ['dreads', encre],
      vis: [['masqueGaz', encre2]],
      corps: [
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'chalumeau',
      texte: 'Masque à gaz et chalumeau : elle soude les barricades en pleine nuit.',
    }),
    S('fieldnurse', 'L’Infirmière', 'Soutien', {
      peau: 'mate',
      h: creme,
      c: vert,
      p: encre,
      coif: ['court', encre],
      chap: ['coiffeInfirmiere', vert],
      corps: [['stethoscope'], ['gants', encre], ['ceinture', encre]],
      arme: 'seringue',
      texte: 'Infirmière de campagne : une piqûre et on retourne au combat.',
    }),
    S('genmech', 'Professeur Volts', 'Soutien', {
      peau: 'claire',
      h: vert,
      c: encre,
      p: encre,
      coif: ['herisse', encre],
      vis: [['lunettesFront']],
      corps: [
        ['salopette', encre],
        ['gants', vert],
      ],
      arme: 'pinces',
      texte: 'Il recharge tout le camp avec ses câbles et sa batterie.',
    }),
    S('v_medic', 'Toubib des secours', 'Soutien', {
      peau: 'agee',
      h: blanc,
      c: creme,
      p: encre,
      coif: ['ebouriffe', blanc],
      chap: ['bandeau', creme],
      vis: [['lunettes'], ['barbe', blanc]],
      corps: [['basque', blanc], ['croix', vert], ['stethoscope'], ['poignets', creme]],
      arme: 'trousse',
      texte: 'Vieux médecin des secours en blouse blanche, bras bandés et mains sûres.',
    }),
    S('bielle', 'Mamie Bielle', 'Soutien', {
      peau: 'agee',
      h: vert,
      c: vert,
      p: encre,
      coif: ['long', gris],
      chap: ['casquette', vertF],
      corps: [
        ['foulard', creme],
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'grandeCle',
      texte: 'Ancienne mécanicienne de locomotive, clé géante à la main.',
    }),
    S('aiguille', 'Maître Aiguille', 'Soutien', {
      peau: 'mate',
      h: vert,
      c: encre,
      p: encre,
      coif: ['court', encre],
      chap: ['kepi', encre],
      vis: [['barbe', encre2]],
      corps: [
        ['foulard', creme],
        ['gants', encre],
        ['ceinture', encre],
      ],
      arme: 'levier',
      texte: 'Aiguilleur de la gare : il change les voies d’un coup de levier.',
    }),
    S('ruban', 'La Rubanière', 'Soutien', {
      peau: 'claire',
      h: vert,
      c: vert,
      p: encre,
      coif: ['court', encre],
      chap: ['casque', vert],
      corps: [
        ['bandes', creme],
        ['gants', vert],
        ['ceinture', encre],
      ],
      arme: 'rouleau',
      texte: 'Elle balise le terrain avec ses rubans.',
    }),
    S('marabout', 'Le Marabout', 'Soutien', {
      peau: 'foncee',
      h: creme,
      c: creme,
      p: encre,
      coif: ['herisse', encre],
      corps: [
        ['foulard', vert],
        ['ceinture', vert],
        ['sacoche', creme2],
      ],
      arme: 'batonCrane',
      texte: 'Ses grigris protègent le camp, du moins il le dit.',
    }),
    S('hertz', 'Professeur Hertz', 'Soutien', {
      peau: 'agee',
      h: creme,
      c: jean,
      p: vert,
      coif: ['ebouriffe', blanc],
      vis: [['lunettesFront']],
      corps: [
        ['salopette', jean],
        ['gants', vert],
      ],
      arme: 'pinces',
      texte: 'Savant fou des ondes : ses inventions crépitent d’étincelles.',
    }),
  ];
  // ---------- Teintes vues du dessus (v329) ----------
  // Les cartes sont en bichromie (orange, noir, crème) : leurs vraies couleurs sont libres. Vu du dessus, on reconnaît un
  // survivant à son haut (épaules), ses cheveux et son chapeau : 19 hauts crème et des têtes noires ou orange identiques
  // se confondaient. Chacun reçoit ici une teinte plausible pour son personnage. h : haut, coif : cheveux, chap : chapeau.
  const TEINTES = {
    twocolts: { h: '#7a2620' }, // chemise bordeaux (sa jumelle One-Colt reste en crème)
    chief_trap: { h: '#8a7a4a' }, // uniforme de chef scout kaki
    veuve: { h: '#4a3550' }, // veuve en violet sombre
    survolte: { h: '#3a7ac8' }, // bleu électrique
    riot: { h: '#2a2420' }, // videur en marcel noir rayé rouge (l'Hercule garde le crème rayé rouge)
    assassin: { h: '#2e3a6a' }, // kimono indigo
    saint: { h: '#e0a040' }, // robe safran
    skater: { h: '#2f7a80' }, // sweat bleu canard
    fauves: { h: '#a83a5a', coif: '#c8902a' }, // dompteuse fuchsia, crinière fauve
    pogo: { h: '#6a3a8a', coif: '#e2508a' }, // punk violet, crête rose
    lead: { h: '#2f5aa0' }, // survêtement de coach bleu roi
    carp: { h: '#a84c22' }, // chemise de bricoleur rouille
    welder: { h: '#6e4a30' }, // tablier de cuir
    marabout: { h: '#b07a2a' }, // boubou ocre
    v_medic: { h: '#6a8a5a' }, // médecin militaire olive
    rocket: { h: '#5a6a3a', coif: '#c8a050' }, // treillis olive, brosse blonde
    xbow: { h: '#3e6a3a', coif: '#8a3a1a', chap: '#7a4a2a' }, // archère vert forêt, cheveux auburn, chapeau brun
    ranger: { h: '#6a5a3a' }, // veste de chasse en tweed
    chief_tech: { h: '#5a4a3a' }, // bleu de travail graisseux
    genmech: { h: '#c8b030', coif: '#c87a30' }, // blouse jaune « volts », cheveux roux
    aiguille: { h: '#5a3a2a' }, // aiguilleur en brun
    bielle: { h: '#8a6a9a' }, // mamie en lilas
    sht: { coif: '#5a3a24' },
    hunter: { coif: '#8a5a30' },
    chief_comm: { coif: '#6a3a20' },
    fieldnurse: { coif: '#8a5a30' },
    rempart: { chap: '#c89a30' }, // casquette moutarde
    mech: { coif: '#c8a050' }, // vert des pieds à la tête : cheveux blonds
    // trois sœurs en cornette noire identiques vues du dessus : habits de couleurs d'ordres différents
    amb: { h: '#2e3550', chap: '#2e3550' }, // Sœur Mêlée en bleu nuit
    med: { h: '#5a5a62', chap: '#5a5a62' }, // Sœur Bicyclette en gris
    ruban: { chap: '#d8b030' }, // casque jaune sur tenue verte
    pitch: { chap: '#e0c27a' }, // chapeau de paille du clown, sur haut rouge
    hirond: { h: '#3a5a5a', coif: '#6a4426', chap: '#b8342a' }, // casquette rouge
  };
  ROSTER.forEach(Z => {
    const t = TEINTES[Z.id];
    if (!t) return;
    if (t.h) Z.h = t.h;
    if (t.coif && Z.coif) Z.coif = [Z.coif[0], t.coif, ...Z.coif.slice(2)];
    if (t.chap && Z.chap) Z.chap = [Z.chap[0], t.chap, ...Z.chap.slice(2)];
  });

  // ---------- Couleurs des sprites dessinés (v338) ----------
  // Les sprites de l'artiste (assets/art/sprites, vus du dessus comme la 3D) sont la référence en jeu : chaque survivant
  // qui en a un reprend ses couleurs relevées sur l'image (haut, manches, cheveux, couvre-chef, motif). Remplace TEINTES.
  // Champs : h b ab bs c j p ; coif [style, couleur] ; chap [type, couleur, options] ou null (sans couvre-chef) ;
  // motifs ; corps { nom: couleur } (recolore un accessoire existant) ; sans [noms] (retire des accessoires).
  const pc = 'peau';
  const D_APRES_SPRITES = {
    // sans sprite (v341) : la sœur de Miss One-Colt reprend sa tenue, chapeau clair pour les distinguer d'en haut
    twocolts: {
      h: '#e6dac4',
      b: '#e6dac4',
      ab: '#7a533c',
      c: '#5a4232',
      coif: ['tresse', '#8a3a2a'],
      chap: ['cowboy', '#d8c8a4'],
      corps: { basque: '#e6dac4', foulard: '#2e2622', ceinture: '#5e4030' },
    },
    // sans sprite (v341) : treillis kaki tacheté, casque olive, foulard rouille (d'après la carte)
    sauteur: {
      h: '#6a6448',
      c: '#6a6448',
      motifs: [['camo', '#3e3a2a', ['haut', 'bras', 'avantBras', 'bassin', 'cuisses', 'jambes']]],
      chap: ['casque', '#5a5a44'],
      coif: ['queue', '#2a2420'],
      corps: { foulard: '#b8582e', harnais: '#5a4030' },
    },
    gun: {
      h: '#e6dac4',
      b: '#e6dac4',
      ab: '#7a533c',
      c: '#5a4232',
      coif: ['tresse', '#8a3a2a'],
      chap: ['cowboy', '#7a533c'],
      corps: { basque: '#e6dac4', foulard: '#8a3a2a', ceinture: '#5e4030' },
    },
    snp: {
      h: '#b03a32',
      b: '#b03a32',
      ab: '#b03a32',
      c: '#4a4036',
      motifs: [['rayures', '#e8dcc0', ['bras', 'avantBras']]],
      coif: ['queue', '#e4c46e'],
      chap: null,
      corps: { brassard: '#e8dcc0' },
    },
    sht: {
      h: '#6a3a30',
      b: '#6a3a30',
      ab: '#6a3a30',
      c: '#3a3230',
      coif: ['court', '#2e2622'],
      corps: { gilet: '#4a2c26', brassard: '#8a5a3a' },
    },
    xbow: {
      h: '#5e6a3a',
      b: '#5e6a3a',
      ab: '#5e6a3a',
      c: '#463a2a',
      j: '#463a2a',
      coif: ['tresse', '#b85a28'],
      chap: null,
      corps: { foulard: '#463a2a' },
    },
    flame: {
      h: '#e8d8c4',
      c: '#3a302a',
      motifs: [
        ['rayures', '#a8382c', ['haut']],
        ['tatouages', '#8a3a2e', ['bras', 'avantBras']],
      ],
    },
    molo: {
      h: '#d4868e',
      b: '#d4868e',
      ab: pc,
      c: '#4a3a34',
      coif: ['boucles', '#b8505e'],
      motifs: null,
      corps: { brassards: '#c89a50' },
    },
    swat: {
      h: '#a83a30',
      b: '#a83a30',
      coif: ['ebouriffe', '#2e2a28'],
      corps: { foulard: '#c8a040', basque: '#a83a30' },
    },
    hunter: {
      h: '#7a7a42',
      b: '#7a7a42',
      ab: '#7a7a42',
      c: '#5a4a32',
      coif: ['court', '#8a4a2a'],
      chap: ['scout', '#6e6e44'],
      corps: { foulard: '#e0b030' },
    },
    doc: { h: '#2e2a28', c: '#2e2a28', coif: ['chignon', '#a8a4a0'] },
    nailer: {
      h: '#e8d8b0',
      b: '#e8d8b0',
      ab: '#e8d8b0',
      c: '#5a4a3a',
      j: '#5a4a3a',
      coif: ['tresse', '#5a3a28'],
      chap: ['chantier', '#e0b020'],
      corps: { gants: '#3a302a' },
    },
    ranger: {
      h: '#a03c32',
      b: '#a03c32',
      ab: '#a03c32',
      motifs: [['carreaux', '#3a2420', ['haut', 'bras', 'avantBras']]],
      coif: ['court', '#e6e0d6'],
      chap: ['plate', '#8a6a4e'],
      corps: { chaisePliante: '#7a5a3a' },
    },
    chief_police: {
      h: '#a83a2c',
      b: '#a83a2c',
      ab: '#a83a2c',
      bs: '#2e2a28',
      c: '#2e2a28',
      coif: ['boucles', '#e6dccb'],
      corps: { poignets: '#c8a040' },
    },
    chief_trap: {
      h: '#6a6a3a',
      b: '#6a6a3a',
      ab: '#6a6a3a',
      c: '#5a4a32',
      coif: ['queue', '#e2c070'],
      chap: null,
      corps: { foulard: '#5a4a32' },
    },
    v_sniper: {
      h: '#6a6a3e',
      b: '#6a6a3e',
      ab: '#6a6a3e',
      c: '#5a5434',
      coif: ['queue', '#7a5232'],
      chap: ['casque', '#6e7040'],
      corps: { bandes: '#8a7a50' },
    },
    heavyflame: {
      h: '#e8d8c4',
      motifs: [
        ['rayures', '#a8382c', ['haut']],
        ['tatouages', '#8a3a2e', ['bras', 'avantBras']],
      ],
      coif: ['crete', '#a83026'],
      corps: { brassard: '#c8a040' },
    },
    chief_rail: {
      h: '#2e3448',
      b: '#2e3448',
      ab: '#2e3448',
      coif: ['court', '#e0dcd4'],
      chap: ['kepi', '#34405e'],
      corps: { manteau: '#2e3448', basque: '#2e3448' },
    },
    hirond: {
      h: '#3a4058',
      b: '#3a4058',
      ab: '#3a4058',
      c: '#4a4250',
      coif: ['chignon', '#b8582e'],
      chap: null,
      corps: { foulard: '#5a3a2a' },
    },
    veuve: {
      h: '#3a3858',
      b: '#3a3858',
      ab: '#3a3858',
      c: '#2e2c3a',
      coif: ['tresse', '#c8c4c0'],
      chap: ['scout', '#3a3a48'],
      corps: { foulard: '#c8a040' },
    },
    axe: {
      h: '#a3493d',
      b: '#a3493d',
      ab: '#a3493d',
      c: '#3a302a',
      motifs: [['carreaux', '#3a2624', ['haut', 'bras', 'avantBras']]],
      coif: ['court', '#3a3230'],
      chap: null,
      sans: ['tablier'],
      ajout: [['bretelles', '#6a4a30']],
    },
    cop: { h: '#e8dcc8', c: '#e8dcc8', motifs: [['rayures', '#8a2e28', ['haut', 'bassin', 'cuisses']]] },
    butch: {
      h: '#e2d6c0',
      b: '#e2d6c0',
      ab: pc,
      motifs: null,
      chap: ['cowboy', '#6f513d'],
      coif: ['court', '#3a2e26'],
      sans: ['tablier'],
      ajout: [['bretelles', '#5a3a26']],
    },
    monk: { h: '#d0a03a', b: '#d0a03a', ab: '#d0a03a', c: '#d0a03a', corps: { robe: '#d0a03a', ceinture: '#8a6a2a' } },
    riot: { h: '#3a3c48', b: '#3a3c48', ab: '#3a3c48', c: '#2e2e38' },
    pitch: {
      h: '#a8422e',
      b: '#a8422e',
      ab: '#a8422e',
      c: '#3e4a6a',
      motifs: [['carreaux', '#3a2424', ['haut', 'bras', 'avantBras']]],
      coif: ['boucles', '#d8702a'],
      chap: null,
      corps: { salopette: '#3e4a6a', foulard: '#a8422e' },
    },
    amb: { h: '#2e2a28', c: '#2e2a28' },
    orderly: {
      h: '#8b654a',
      b: '#8b654a',
      ab: '#8b654a',
      c: '#8b654a',
      coif: ['couronne', '#c86a30'],
      chap: null,
      corps: { robe: '#8b654a', ceinture: '#5a3a26' },
    },
    chief_farm: {
      h: '#d8908a',
      b: '#d8908a',
      ab: '#d8908a',
      c: '#e6d6c0',
      motifs: null,
      coif: ['tresse', '#e2c070'],
      chap: ['cowboy', '#ecc4bc'],
      corps: { foulard: '#e6d6c0' },
    },
    handler: {
      h: '#7a2a2c',
      b: '#7a2a2c',
      ab: '#7a2a2c',
      coif: ['boucles', '#b8b4b0'],
      chap: ['plume', '#6a3a6a'],
      corps: { basque: '#7a2a2c' },
    },
    assassin: {
      h: '#c99a3a',
      b: '#c99a3a',
      ab: '#c99a3a',
      c: '#3a3230',
      coif: ['chignon', '#3a3230'],
      corps: { foulard: '#e8dcc8' },
    },
    saint: {
      h: '#dcae4a',
      b: '#dcae4a',
      ab: '#dcae4a',
      c: '#dcae4a',
      j: '#dcae4a',
      motifs: null,
      corps: { robe: '#dcae4a', etole: '#8a5a88' },
    },
    rempart: {
      h: '#e8e0d0',
      b: '#e8e0d0',
      ab: pc,
      c: '#3e4a6a',
      chap: ['casquette', '#2e3858'],
      corps: { salopette: '#3e4a6a', foulard: '#b03a2e' },
    },
    med: { h: '#2e2a28', c: '#2e2a28', coif: ['tresse', '#2a2624'], chap: null },
    mech: {
      h: '#3a3a48',
      b: '#e6dccb',
      ab: '#e6dccb',
      c: '#3a3a48',
      j: '#3a3a48',
      motifs: [['damier', '#2e2a28', ['bras', 'avantBras']]],
      coif: ['chignon', '#5a8a50'],
    },
    lead: {
      h: '#4a6e44',
      b: '#4a6e44',
      ab: '#4a6e44',
      c: '#4a6e44',
      motifs: [['bandeBlanche', '#e8e2d0', ['haut', 'bras', 'avantBras', 'cuisses', 'jambes']]],
      coif: ['court', '#e0dcd4'],
      chap: ['casquette', '#4a6e44'],
    },
    pharma: {
      h: '#45507a',
      b: '#45507a',
      ab: '#45507a',
      c: '#45507a',
      coif: ['tresse', '#e8dcc0'],
      corps: { robe: '#45507a', tablier: '#e6dccb' },
    },
    priest: { coif: ['court', '#e0dcd4'], corps: { etole: '#8a5a88' } },
    carp: {
      h: '#d8d4cc',
      b: '#d8d4cc',
      ab: pc,
      motifs: [['rayures', '#5a5450', ['haut', 'bras']]],
      coif: ['chauve'],
      arme: 'perceuse',
      corps: { col: '#d8d4cc' },
    },
    chief_care: {
      h: '#2e2a26',
      b: '#2e2a26',
      ab: '#2e2a26',
      c: '#2e2a26',
      coif: ['tresse', '#3a3230'],
      chap: null,
      corps: { robe: '#2e2a26', cape: '#2e2a26', gants: '#d8c8a8' },
    },
    chief_tech: {
      h: '#5a4038',
      b: '#5a4038',
      ab: '#5a4038',
      c: '#4a3a32',
      coif: ['herisse', '#e0dcd4'],
      corps: { salopette: '#4a3a32' },
    },
    chief_comm: {
      h: '#a8455a',
      b: '#a8455a',
      ab: '#a8455a',
      c: '#a8455a',
      coif: ['boucles', '#b4aac4'],
      corps: { basque: '#a8455a', col: '#e6dccb' },
    },
    welder: {
      h: '#5c4c6c',
      b: '#5c4c6c',
      ab: '#5c4c6c',
      c: '#4a4050',
      coif: ['chignon', '#5a3a5a'],
      motifs: null,
      corps: { gants: '#d8b030' },
    },
    fieldnurse: {
      h: '#e2d2b0',
      b: '#e2d2b0',
      ab: '#e2d2b0',
      c: '#7a6a4a',
      coif: ['tresse', '#7a5a3a'],
      chap: ['paille', '#d8b070'],
    },
    genmech: {
      h: '#e0d8c8',
      b: '#e0d8c8',
      ab: '#e0d8c8',
      c: '#4a4036',
      coif: ['chignon', '#e4e0d8'],
      corps: { salopette: '#4a4036', gants: '#3a302a' },
    },
    v_medic: {
      h: '#6a6a40',
      b: '#6a6a40',
      ab: '#6a6a40',
      c: '#5a5434',
      coif: ['court', '#7a5232'],
      chap: ['casque', '#6e7040', { croix: true }],
      corps: { basque: '#6a6a40', croix: '#b03a2e', poignets: '#e8e0d0' },
    },
    bielle: {
      h: '#4e5c80',
      b: '#4e5c80',
      ab: '#4e5c80',
      c: '#3e4a6a',
      coif: ['chignon', '#a8a4a0'],
      chap: ['bandana', '#a8302a'],
      corps: { foulard: '#a8302a', gants: '#7a5a3a' },
    },
    aiguille: {
      h: '#e8dcc8',
      b: '#e8dcc8',
      ab: pc,
      c: '#3a302a',
      coif: ['court', '#3a3028'],
      chap: ['bandana', '#b03a2e'],
      corps: { foulard: '#b03a2e' },
      ajout: [['bretelles', '#2e2a28']],
    },
  };
  // couleurs des personnages sans sprite : la palette des cartes adoucie (moins saturée, un peu plus sombre),
  // pour rester dans la gamme peinte des sprites
  function patiner(c) {
    if (typeof c !== 'string' || c[0] !== '#') return c;
    const col = new THREE.Color(c),
      hsl = {};
    col.getHSL(hsl);
    col.setHSL(hsl.h, hsl.s * 0.72, hsl.l * 0.94 + 0.02);
    return '#' + col.getHexString();
  }
  ROSTER.forEach(Z => {
    const d = D_APRES_SPRITES[Z.id];
    if (!d) {
      'h b ab bs c j p'.split(' ').forEach(k => (Z[k] = patiner(Z[k])));
      if (Z.coif) Z.coif = [Z.coif[0], patiner(Z.coif[1]), ...Z.coif.slice(2)];
      if (Z.chap) Z.chap = [Z.chap[0], patiner(Z.chap[1]), ...Z.chap.slice(2)];
      (Z.corps || []).forEach(e => (e[1] = patiner(e[1])));
      return;
    }
    // une zone non relevée suit sa voisine (manches → haut, jambes → cuisses), sauf si elle montre la peau
    const suit = { b: 'h', ab: 'b', bs: 'c', j: 'c' };
    'h b ab c bs j p coif chap motifs arme'.split(' ').forEach(k => {
      if (k in d) Z[k] = d[k];
      else if (suit[k] && Z[k] && Z[k] !== 'peau' && (d[suit[k]] || Z[suit[k]])) Z[k] = Z[suit[k]];
    });
    if (d.corps) (Z.corps || []).forEach(e => e[0] in d.corps && (e[1] = d.corps[e[0]]));
    if (d.sans) Z.corps = (Z.corps || []).filter(e => !d.sans.includes(e[0]));
    if (d.ajout) Z.corps = (Z.corps || []).concat(d.ajout);
  });
  // petits ajouts propres à un seul survivant

  // ---------- Gabarits : taille, carrure et musculature, d'après les illustrations ----------
  // sculpt : épaisseur ajoutée (cm, négatif = plus fin) par région du corps, appliquée sur le corps au repos
  // ventre/epaules : élargissement du tronc par les os (comme les zombies) ; taille : échelle générale ; tete : taille de la tête
  const GABARITS = {
    normal: { sculpt: {} },
    mince: {
      ventre: [0.92, 0.9],
      epaules: [0.95, 0.95],
      sculpt: {
        bras: -0.7,
        avantBras: -0.5,
        epaules: -0.6,
        torse: -0.6,
        ventre: -1,
        cuisses: -0.8,
        mollets: -0.6,
        cou: -0.3,
      },
    },
    athletique: {
      epaules: [1.06, 1.02],
      sculpt: {
        bras: 1.32,
        avantBras: 0.84,
        epaules: 1.68,
        torse: 1.2,
        poitrine: 0.96,
        ventre: -0.6,
        cuisses: 0.96,
        mollets: 0.6,
        cou: 0.48,
      },
    },
    costaud: {
      ventre: [1.06, 1.05],
      epaules: [1.14, 1.06],
      sculpt: {
        bras: 2.86,
        avantBras: 2.08,
        epaules: 3.38,
        torse: 2.6,
        poitrine: 1.82,
        ventre: 0.78,
        cuisses: 2.08,
        mollets: 1.3,
        cou: 1.82,
      },
    },
    colosse: {
      ventre: [1.1, 1.08],
      epaules: [1.28, 1.1],
      tete: 0.94,
      sculpt: {
        bras: 4.59,
        avantBras: 3.51,
        epaules: 4.86,
        torse: 4.05,
        poitrine: 2.97,
        ventre: 1.35,
        hanches: 0.81,
        cuisses: 3.24,
        mollets: 2.16,
        cou: 3.24,
      },
    },
    gros: {
      ventre: [1.22, 1.2],
      epaules: [1.1, 1.06],
      sculpt: {
        bras: 1.6,
        avantBras: 0.9,
        epaules: 1.4,
        torse: 2.2,
        poitrine: 1.6,
        ventre: 6.5,
        hanches: 2.4,
        cuisses: 2.4,
        mollets: 1,
        cou: 1.8,
      },
    },
    // silhouette féminine : épaules et bras fins, taille marquée, hanches et poitrine
    feminin: {
      ventre: [0.9, 0.9],
      epaules: [0.92, 0.94],
      sculpt: {
        bras: -0.8,
        avantBras: -0.6,
        epaules: -0.9,
        torse: -0.4,
        poitrine: 2.2,
        ventre: -1.4,
        hanches: 1.8,
        cuisses: 0.6,
        mollets: -0.2,
        cou: -0.5,
      },
    },
    feminineSportive: {
      ventre: [0.92, 0.92],
      epaules: [0.97, 0.96],
      sculpt: {
        bras: 0.3,
        avantBras: 0.2,
        epaules: 0.2,
        poitrine: 2,
        ventre: -1.4,
        hanches: 1.4,
        cuisses: 1,
        mollets: 0.4,
        cou: -0.3,
      },
    },
    enfant: {
      tete: 1.14,
      ventre: [0.92, 0.92],
      epaules: [0.9, 0.92],
      sculpt: { bras: -0.7, avantBras: -0.6, epaules: -0.8, torse: -0.6, cuisses: -0.6, mollets: -0.5, cou: -0.5 },
    },
    // âgé : membres plus maigres, un peu de ventre
    vieux: {
      epaules: [0.96, 0.98],
      sculpt: {
        bras: -0.9,
        avantBras: -0.7,
        epaules: -0.6,
        torse: -0.4,
        ventre: 1.8,
        cuisses: -0.9,
        mollets: -0.8,
        cou: -0.2,
      },
    },
    vieuxSec: {
      ventre: [0.94, 0.92],
      epaules: [0.94, 0.95],
      sculpt: {
        bras: -1.1,
        avantBras: -0.8,
        epaules: -0.9,
        torse: -0.8,
        ventre: -0.4,
        cuisses: -1.1,
        mollets: -0.9,
        cou: -0.5,
      },
    },
    mamie: {
      ventre: [1.04, 1.04],
      epaules: [0.9, 0.94],
      tete: 1.03,
      sculpt: {
        bras: -0.6,
        avantBras: -0.6,
        epaules: -0.8,
        poitrine: 1.6,
        ventre: 2.4,
        hanches: 2,
        cuisses: 0.6,
        mollets: -0.3,
      },
    },
  };
  // gabarit et taille de chaque survivant (relevés sur les illustrations)
  const CARRURES = {
    gun: ['feminin', 0.95],
    twocolts: ['feminin', 0.97],
    snp: ['feminineSportive', 0.96],
    sht: ['costaud', 1.05],
    xbow: ['feminin', 0.93],
    flame: ['athletique', 1],
    molo: ['feminineSportive', 0.95],
    swat: ['feminin', 0.95],
    hunter: ['enfant', 0.8],
    doc: ['mamie', 0.88],
    nailer: ['feminin', 0.93],
    ranger: ['vieux', 0.95],
    chief_police: ['feminineSportive', 0.98],
    chief_trap: ['vieuxSec', 0.96],
    rocket: ['costaud', 1.02],
    v_sniper: ['athletique', 1],
    heavyflame: ['mince', 1.02],
    chief_rail: ['vieuxSec', 1.04],
    hirond: ['feminin', 0.93],
    veuve: ['feminin', 0.93],
    sauteur: ['athletique', 0.98],
    survolte: ['mince', 1],
    axe: ['colosse', 1.08],
    cop: ['colosse', 1.05],
    butch: ['gros', 1.05],
    monk: ['athletique', 0.98],
    riot: ['colosse', 1.06],
    pitch: ['mince', 1],
    amb: ['feminin', 0.95],
    orderly: ['vieux', 1.02],
    chief_farm: ['feminin', 0.95],
    handler: ['feminin', 0.98],
    assassin: ['athletique', 0.97],
    saint: ['vieuxSec', 1],
    rempart: ['colosse', 1.1],
    skater: ['mince', 0.94],
    fauves: ['feminineSportive', 0.95],
    ringgiant: ['colosse', 1.25],
    gladiator: ['costaud', 1.02],
    pogo: ['mince', 1],
    med: ['feminin', 0.93],
    mech: ['mince', 0.95],
    lead: ['vieux', 1],
    pharma: ['feminin', 0.92],
    priest: ['vieuxSec', 1.02],
    carp: ['gros', 0.92],
    chief_care: ['feminin', 1],
    chief_tech: ['athletique', 1.02],
    chief_comm: ['feminin', 0.95],
    welder: ['feminineSportive', 0.95],
    fieldnurse: ['feminin', 0.95],
    genmech: ['mince', 1],
    v_medic: ['vieuxSec', 1],
    bielle: ['mamie', 0.92],
    aiguille: ['gros', 1.05],
    ruban: ['feminin', 0.93],
    marabout: ['athletique', 1.02],
    hertz: ['vieuxSec', 0.98],
  };
  ROSTER.forEach(Z => {
    const [g, taille] = CARRURES[Z.id] || ['normal', 1],
      G0 = GABARITS[g];
    Object.assign(Z, { gabarit: g, taille, ventre: G0.ventre, epaules: G0.epaules, tete: Z.tete || G0.tete });
  });
  // région du corps de chaque os (plus fine que les zones de couleur)
  function regionDe(nom) {
    nom = nom.replace('mixamorig', '').replace(':', '');
    if (/Neck/.test(nom)) return 'cou';
    if (/Shoulder/.test(nom)) return 'epaules';
    if (/ForeArm/.test(nom)) return 'avantBras';
    if (/Arm/.test(nom)) return 'bras';
    if (/Spine2/.test(nom)) return 'torse';
    if (/Spine/.test(nom)) return 'ventre';
    if (/Hips/.test(nom)) return 'hanches';
    if (/UpLeg/.test(nom)) return 'cuisses';
    if (/Leg/.test(nom)) return 'mollets';
    return null;
  }
  // Sculpte le corps au repos : chaque sommet est poussé le long de sa normale, d'une épaisseur mélangée selon les os qui
  // le font bouger (pas de cassure aux articulations). Ventre et poitrine gonflent vers l'avant, hanches sur les côtés et
  // l'arrière. Rien n'est étiré : les gestes restent propres, même coudes pliés.
  function sculpter(mesh, sc) {
    const g = mesh.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      idx = g.attributes.skinIndex,
      poids = g.attributes.skinWeight;
    if (!n) return;
    const regions = mesh.skeleton.bones.map(b => regionDe(b.name));
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i),
        nz = n.getZ(i);
      let d = 0;
      for (let k = 0; k < 4; k++) {
        const w = composante(poids, i, k);
        if (!w) continue;
        const r = regions[composante(idx, i, k)];
        if (!r) continue;
        let e = sc[r] || 0;
        if (r === 'ventre') e = e > 0 ? e * (0.3 + 0.7 * Math.max(0, nz)) : e;
        if (r === 'torse') e += (sc.poitrine || 0) * Math.max(0, nz - 0.2) * 1.4;
        if (r === 'hanches') e *= 0.4 + 0.6 * Math.max(Math.abs(nx), -nz);
        d += w * e;
      }
      if (d) p.setXYZ(i, p.getX(i) + nx * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + nz * d);
    }
    p.needsUpdate = true;
    g.computeBoundingSphere();
  }
  // sièges des survivants assis (visibles seulement pendant le geste « assis », voir la maquette) : posés au sol,
  // sous le bassin (57 cm en position assise), dans le repère du personnage
  function siege(r) {
    const g = G();
    g.name = 'siege';
    g.scale.setScalar(100);
    g.visible = false;
    r.add(g);
    return g;
  }
  CORPS.fauteuil = (r, c) => {
    const g = siege(r),
      f = metal('#7a7e86');
    piece(BOITE, cr(c), g, [0, 0.46, -0.06], [0.44, 0.05, 0.42]);
    piece(BOITE, cr(c), g, [0, 0.72, -0.28], [0.44, 0.45, 0.04], [-0.1, 0, 0]);
    [-1, 1].forEach(s => {
      piece(anneau(0.29, 0.018), NOIR, g, [s * 0.27, 0.3, -0.1], [1, 1, 1], [0, PI / 2, 0]);
      piece(anneau(0.25, 0.008), f, g, [s * 0.29, 0.3, -0.1], [1, 1, 1], [0, PI / 2, 0]);
      for (let k = 0; k < 6; k++) piece(BOITE, f, g, [s * 0.27, 0.3, -0.1], [0.006, 0.5, 0.006], [(k * PI) / 6, 0, 0]);
      piece(anneau(0.05, 0.014), NOIR, g, [s * 0.2, 0.05, 0.22], [1, 1, 1], [0, PI / 2, 0]);
      barre(f, g, 'y', [s * 0.22, 0.6, -0.3], 0.012, 0.5);
      barre(f, g, 'z', [s * 0.22, 0.62, -0.08], 0.012, 0.4);
    });
  };
  CORPS.chaisePliante = (r, c) => {
    const g = siege(r),
      f = metal('#9aa0a8'),
      toile = memo('toile' + c, () =>
        O.texture((x, S) => {
          O.fond(x, S, c);
          x.fillStyle = '#f0e8d4';
          for (let i = 0; i < S; i += 32) x.fillRect(i, 0, 14, S);
        }),
      );
    piece(BOITE, toile, g, [0, 0.42, -0.06], [0.48, 0.03, 0.42]);
    piece(BOITE, toile, g, [0, 0.72, -0.3], [0.48, 0.32, 0.03], [-0.25, 0, 0]);
    [-1, 1].forEach(s => {
      piece(BOITE, f, g, [s * 0.25, 0.22, -0.06], [0.02, 0.62, 0.02], [0.75, 0, 0]);
      piece(BOITE, f, g, [s * 0.25, 0.22, -0.06], [0.02, 0.62, 0.02], [-0.75, 0, 0]);
      piece(BOITE, f, g, [s * 0.25, 0.6, -0.18], [0.02, 0.02, 0.36]);
    });
  };
  CORPS.etoileCuisse = (r, c) =>
    ['LeftUpLeg', 'RightUpLeg'].forEach(n => etoile(accroche(r, n, [0, 20, 9]), c, [0, 0, 0], 0.035));
  CORPS.chaussettes = (r, c) =>
    ['LeftLeg', 'RightLeg'].forEach(n =>
      piece(CYL, tx(c), accroche(r, n, [0, 34, 0]), [0, 0, 0], [0.052, 0.09, 0.052]),
    );

  // couleurs de chaque zone du corps à partir des raccourcis du roster
  function couleursDe(Z) {
    const peau = PEAU[Z.peau] || Z.peau,
      v = c => (c === 'peau' ? peau : c);
    return {
      peau,
      mains: eclaircir(peau, -0.08),
      haut: v(Z.h),
      bras: v(Z.b || Z.h),
      avantBras: v(Z.ab || Z.b || Z.h),
      bassin: v(Z.bs || Z.c),
      cuisses: v(Z.c),
      jambes: v(Z.j || Z.c),
      pieds: v(Z.p),
    };
  }

  // ---------- Tissus à motifs calculés sur le corps (coordonnées du corps au repos, en cm) ----------
  // motif du sommet : 0 peau, 1 tissu, 2 cuir, 3 premier motif, 4 second motif (zones listées dans Z.motifs)
  const MOTIFS = {
    rayures: 'float c = abs(p.x) > 18. ? p.x : p.y; return step(.5, fract(c / 7.));',
    carreaux:
      'float a = step(.62, fract(p.x / 10.)), b = step(.62, fract((p.y + p.z) / 10.)); return a * .5 + b * .5 + (fract(p.y / 10.) < .06 ? .4 : 0.);',
    damier: 'return mod(floor(p.x / 6.) + floor(p.y / 6.) + floor(p.z / 6.), 2.);',
    // treillis : grandes taches irrégulières
    camo: 'return step(.55, bruitDoux(p * .09)) * .9 + step(.7, bruitDoux(p * .14 + 5.)) * .5;',
    // tatouages : arabesques d'encre sur la peau
    tatouages:
      'float v = sin(p.x * .7 + sin(p.y * .45) * 2.5) * sin(p.y * .5 + p.z * .3); return step(.75, abs(v)) * step(.45, bruitDoux(p * .07));',
    // résille : fin quadrillage en biais
    resille: 'return max(step(.82, fract((p.x + p.y) / 2.2)), step(.82, fract((p.x - p.y + p.z) / 2.2)));',
    // bande sur le côté des manches et des jambes (survêtement)
    bandeBlanche:
      'if (abs(p.x) > 18. && p.y > 110.) return step(abs(p.z), 1.4); return step(13.5, abs(p.x)) * step(p.y, 100.);',
    // pièces rapiécées
    pieces: 'return step(.72, bruitDoux(floor(p / 7.) * 1.7));',
    // taches de crasse
    salete: 'return step(.66, bruitDoux(p * .12)) * .5;',
  };
  function materiauSurvivant(Z) {
    const ms = Z.motifs || [],
      types = ms.map(m => m[0]);
    const fonctions = types.map((t, i) => `float motif${i}(vec3 p) { ${MOTIFS[t]} }`).join('\n');
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: O.degrade, skinning: true });
    m.customProgramCacheKey = () => 'survivant-' + types.join('-');
    m.onBeforeCompile = s => {
      s.uniforms.couleurA = { value: new THREE.Color(ms[0] ? ms[0][1] : '#000') };
      s.uniforms.couleurB = { value: new THREE.Color(ms[1] ? ms[1][1] : '#000') };
      s.vertexShader =
        'attribute float motif;\nvarying float vMotif;\nvarying vec3 vPosCorps;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vMotif = motif; vPosCorps = position;',
        );
      s.fragmentShader =
        `uniform vec3 couleurA, couleurB;\nvarying float vMotif;\nvarying vec3 vPosCorps;
float hachage(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruitDoux(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hachage(i), hachage(i + vec3(1,0,0)), f.x), mix(hachage(i + vec3(0,1,0)), hachage(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hachage(i + vec3(0,0,1)), hachage(i + vec3(1,0,1)), f.x), mix(hachage(i + vec3(0,1,1)), hachage(i + vec3(1,1,1)), f.x), f.y), f.z); }
${fonctions}
` +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float gros = bruitDoux(vPosCorps * .06), fin = bruitDoux(vPosCorps * .22 + 7.);
 ${types[0] ? 'if (vMotif > 2.5 && vMotif < 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, couleurA, clamp(motif0(vPosCorps), 0., 1.));' : ''}
 ${types[1] ? 'if (vMotif > 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, couleurB, clamp(motif1(vPosCorps), 0., 1.));' : ''}
 if (vMotif < .5) { diffuseColor.rgb *= .95 + .08 * gros; }
 else if (vMotif < 1.5 || vMotif > 2.5) {
   float trame = .95 + .05 * sin(vPosCorps.x * 2.2 + vPosCorps.z * 2.2) * sin(vPosCorps.y * 2.2);
   diffuseColor.rgb *= trame * (.92 + .14 * gros) * (1. - smoothstep(.75, .92, fin) * .15);
 } else { diffuseColor.rgb *= .82 + .3 * gros; diffuseColor.rgb += vec3(.07) * smoothstep(.8, .95, fin); }`,
        );
    };
    return m;
  }
  // zone du corps selon le nom de l'os (comme src/zombies-3d.js)
  function zoneDe(n) {
    n = n.replace('mixamorig', '').replace(':', '');
    if (/Head|Neck/.test(n)) return 'peau';
    if (/Hand/.test(n)) return 'mains';
    if (/ForeArm/.test(n)) return 'avantBras';
    if (/Arm|Shoulder/.test(n)) return 'bras';
    if (/Spine/.test(n)) return 'haut';
    if (/Hips/.test(n)) return 'bassin';
    if (/UpLeg/.test(n)) return 'cuisses';
    if (/Leg/.test(n)) return 'jambes';
    if (/Foot|Toe/.test(n)) return 'pieds';
    return 'haut';
  }
  const composante = (a, i, k) => [a.getX, a.getY, a.getZ, a.getW][k].call(a, i);
  // os qui fait le plus bouger un sommet
  function osPrincipal(g, i) {
    const idx = g.attributes.skinIndex,
      poids = g.attributes.skinWeight;
    let best = 0,
      w = -1;
    for (let k = 0; k < 4; k++) {
      const p = composante(poids, i, k);
      if (p > w) {
        w = p;
        best = composante(idx, i, k);
      }
    }
    return best;
  }
  function peindre(mesh, Z) {
    O.peindreCorps(mesh, couleursDe(Z), 0.05, 0, Object.assign({}, Z, { cuir: ['pieds'], propre: true, contour: 2.5 }));
    if (Z.motifs) {
      const g = mesh.geometry,
        motifs = g.attributes.motif,
        zones = mesh.skeleton.bones.map(b => zoneDe(b.name));
      for (let i = 0; i < motifs.count; i++) {
        const z = zones[osPrincipal(g, i)];
        Z.motifs.forEach((m, k) => m[2].includes(z) && motifs.setX(i, 3 + k));
      }
    }
    ombreSousLaTete(mesh);
    mesh.material = materiauSurvivant(Z);
  }
  // v339 : ombre peinte autour du cou, sur le haut du dos et des épaules, comme l'ombre douce que la tête jette sur le
  // corps dans les sprites dessinés (vue du dessus, la 3D en aplats paraissait plate). Calculée une fois sur les couleurs
  // des sommets (corps au repos, en cm) : aucun coût au rendu.
  function ombreSousLaTete(mesh) {
    const g = mesh.geometry,
      p = g.attributes.position,
      col = g.attributes.color,
      it = mesh.skeleton.bones.findIndex(b => b.name.replace(':', '') === 'mixamorigHead');
    if (!col || it < 0) return;
    let basTete = 1e9,
      zTete = 0,
      n = 0;
    for (let i = 0; i < p.count; i++)
      if (osPrincipal(g, i) === it) {
        basTete = Math.min(basTete, p.getY(i));
        zTete += p.getZ(i);
        n++;
      }
    if (!n) return;
    zTete /= n;
    const lisse = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    for (let i = 0; i < p.count; i++) {
      if (osPrincipal(g, i) === it) continue;
      const sous = basTete - p.getY(i);
      if (sous < -4 || sous > 30) continue;
      const d = Math.hypot(p.getX(i), p.getZ(i) - zTete),
        f = 1 - 0.38 * (1 - lisse(7, 24, d)) * (1 - lisse(2, 30, sous));
      col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
    }
    col.needsUpdate = true;
  }

  // Visage (v325) : le mannequin n'en a pas. Yeux avec blanc et pupille, sourcils épais de la couleur des cheveux
  // (froncés chez les combattants), nez et bouche : lisible en gros plan, discret vu du dessus. Sans contour noir.
  function visage(t, Y, Z) {
    const aplat = c => new THREE.MeshBasicMaterial({ color: c }),
      trait = (geo, mat, pos, sc) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(...pos);
        m.scale.set(...sc);
        t.add(m);
        return m;
      },
      fonce = aplat(0x1a120c),
      blanc = aplat(0xf2ece0),
      reflet = aplat(0xffffff),
      poil = aplat(Z.coif && Z.coif[1] ? eclaircir(Z.coif[1], -0.3) : 0x2a1c12),
      fronce = /Mêlée/.test(Z.cat || '') ? 0.22 : -0.1; // sourcils en V pour les combattants, détendus sinon
    [-1, 1].forEach(s => {
      trait(SPH, blanc, [s * Y.x, Y.y, Y.z - 0.002], [0.022, 0.017, 0.008]);
      trait(SPH, fonce, [s * (Y.x - 0.003), Y.y - 0.001, Y.z + 0.004], [0.011, 0.0135, 0.006]);
      trait(SPH, reflet, [s * (Y.x - 0.003) + 0.004, Y.y + 0.005, Y.z + 0.009], [0.0038, 0.0038, 0.0038]);
      trait(BOITE, poil, [s * Y.x, Y.y + 0.031, Y.z + 0.001], [0.04, 0.009, 0.01]).rotation.z = s * fronce;
    });
    // nez (rouge pour Papy Ball-trap) et bouche
    const nez = Z.nez ? uni(Z.nez) : tx(eclaircir(PEAU[Z.peau] || Z.peau, -0.05));
    piece(SPH, nez, t, [0, Y.y - 0.027, Y.z + 0.006], Z.nez ? [0.02, 0.02, 0.018] : [0.014, 0.02, 0.014]);
    trait(BOITE, fonce, [0, Y.y - 0.058, Y.z + 0.002], [0.03, 0.005, 0.012]);
  }

  // Forme de la tête du mannequin (plus haute que large) : centre et demi-tailles en cm dans le repère de l'os de la tête,
  // mesurées sur les sommets qu'il fait bouger. Coiffures et chapeaux, pensés pour une tête ronde, y sont étirés.
  function mesureTete(obj) {
    let corps = null;
    obj.traverse(o => {
      if (o.isSkinnedMesh && !corps && /Surface/.test(o.name)) corps = o;
    });
    const sk = corps.skeleton,
      it = sk.bones.findIndex(b => b.name.replace(':', '') === 'mixamorigHead'),
      g = corps.geometry,
      p = g.attributes.position;
    const versOs = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[it], corps.bindMatrix),
      v = new THREE.Vector3(),
      bas = new THREE.Vector3(1e9, 1e9, 1e9),
      haut = new THREE.Vector3(-1e9, -1e9, -1e9);
    for (let i = 0; i < p.count; i++) {
      if (osPrincipal(g, i) !== it) continue;
      v.fromBufferAttribute(p, i).applyMatrix4(versOs);
      bas.min(v);
      haut.max(v);
    }
    return { centre: bas.clone().add(haut).multiplyScalar(0.5), demi: haut.clone().sub(bas).multiplyScalar(0.5) };
  }

  // v328 : objets tenus grossis pour se lire vu du dessus (un pistolet à l'échelle fait 1 px sur le plateau). Petits
  // objets ×1,6, armes à feu ×1,3 ; les grandes armes de mêlée (bâtons, fourche, masse…) se voient déjà.
  const GROSSI = {};
  'pistolet pistoletRouge couteau couperet cle seringue fiole trousse pinces tasse bouteille bouteilleBrune taser chalumeau cisailles perceuse perceuseVerte perceuseDoree megaphone lanterne rouleau secateur marteau matraque epee couteauxEventail'
    .split(' ')
    .forEach(k => (GROSSI[k] = 1.6));
  'fusil sniper pompe arbalete cloueur lanceFlammes torche hache'.split(' ').forEach(k => (GROSSI[k] = 1.3));
  function tenu(main, arme) {
    main.scale.multiplyScalar(GROSSI[arme] || 1);
    return main;
  }
  function habiller(obj, Z) {
    const meshes = [];
    obj.traverse(o => {
      if (o.isSkinnedMesh) meshes.push(o);
    });
    O.silhouette(obj, Z.ventre || [1, 1], Z.epaules || [1, 1]);
    if (Z.tete) os(obj, 'Head').scale.setScalar(Z.tete);
    meshes.forEach(m => sculpter(m, (GABARITS[Z.gabarit] || GABARITS.normal).sculpt));
    meshes.forEach(m => peindre(m, Z));
    // repère de la tête : la sphère de rayon R centrée en C couvre exactement le crâne mesuré
    const forme = mesureTete(obj),
      k = forme.demi.clone().multiplyScalar(1 / (R * 100)),
      p = [forme.centre.x - C[0] * 100 * k.x, forme.centre.y - C[1] * 100 * k.y, forme.centre.z - C[2] * 100 * k.z],
      t = accroche(obj, 'Head', p);
    // v338 : le crâne ne suit qu'en partie l'os de la tête grossi ou rapetissé (Z.tete), et le cou sculpté gonfle le bas
    // du crâne : sans correction, la calotte des gabarits costauds laissait voir le crâne sur les côtés
    const sc = (GABARITS[Z.gabarit] || GABARITS.normal).sculpt || {},
      corrige = (1 / (Z.tete || 1)) * (1 + (sc.cou || 0) * 0.008);
    t.scale.set(100 * k.x * corrige, 100 * k.y * corrige, 100 * k.z * corrige);
    const y = O.placeYeux(obj),
      Y = { x: y.x / 100 / k.x, y: (y.y - p[1]) / 100 / k.y, z: (y.z - p[2]) / 100 / k.z };
    visage(t, Y, Z);
    if (Z.coif) {
      const avant = t.children.length;
      COIFFURES[Z.coif[0]](t, Z.coif[1]);
      // v338 : sous un couvre-chef, les touffes et boucles du dessus du crâne perçaient le chapeau (taches blanches vues
      // d'en haut) : on ne garde que ce qui dépasse dessous (calotte, nuque, tresses, queues)
      if (Z.chap)
        t.children.slice(avant).forEach(o => {
          if (o.position.y > C[1] + R * 0.45) t.remove(o);
          // la calotte (centrée sur la tête) se resserre sur le crâne : son sommet dépassait des casquettes et képis
          else if (o.position.distanceTo(new THREE.Vector3(...C)) < 1e-6) o.scale.multiplyScalar(0.92);
        });
    }
    if (Z.chap) CHAPEAUX[Z.chap[0]](t, Z.chap[1], Z.chap[2]);
    (Z.vis || []).forEach(([n, c]) => VISAGE[n](t, Y, c));
    (Z.corps || []).forEach(([n, c]) => CORPS[n](obj, c));
    if (ARMES[Z.arme]) {
      const main = tenu(accroche(obj, 'RightHand', POING), Z.arme);
      if (VISE_AVANT[Z.arme]) main.userData.viseAvant = main.userData.ancre = true;
      ARMES[Z.arme](main);
      // v336 : repère au bout du canon (pas une pièce : il survit à la fusion) ; le jeu y fait partir les tirs
      if (BOUTS[Z.arme]) {
        const bout = new THREE.Object3D();
        bout.name = 'bout';
        bout.position.set(...BOUTS[Z.arme]);
        main.add(bout);
      }
    }
    if (Z.gauche) GAUCHE[Z.gauche](tenu(accroche(obj, 'LeftHand', POING), Z.gauche));
    if (Z.bouclier) BOUCLIERS[Z.bouclier](obj);
  }
  // façon de bouger : selon l'arme (ou l'arc pour les archers sans arme à droite)
  // façon de se battre : bouclier d'abord, puis l'arme (ou l'arc pour les archers sans arme à droite)
  const priseDe = Z =>
    Z.prise ||
    (Z.bouclier
      ? 'bouclier'
      : Z.gauche === 'arc'
        ? 'arc'
        : Z.cat === 'Soutien' && PRISE[Z.arme] !== 'melee'
          ? 'soin'
          : PRISE[Z.arme] || 'pistolet');
  const gestesDe = Z => Object.assign({}, COMMUNS, GESTES[priseDe(Z)], GESTES_PERSO[Z.id]);
  // geste d'une action ; une action absente (agir2, rare) retombe sur la plus proche, puis sur l'attente
  function geste(Z, action) {
    const g = gestesDe(Z);
    return g[action] || g[action.replace(/2$/, '')] || g.attendre;
  }
  const aGeste = (Z, action) => !!gestesDe(Z)[action];
  return {
    ROSTER,
    habiller,
    fusionner: M.fusionner,
    geste,
    aGeste,
    pauses,
    animerFlammes,
    animerArmes,
    reculDe,
    PROGRAMME,
    priseDe,
  };
};
