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
  const hc = c => memo('h' + c, () => O.cheveux(c, eclaircir(c, 0.3), eclaircir(c, -0.4))); // cheveux (mèches verticales)
  const uni = c => memo('u' + c, () => O.texture((g, S) => O.fond(g, S, c), 16)); // aplat (peinture, plastique)
  const metal = c =>
    memo('m' + c, () =>
      O.texture((g, S) => {
        const d = g.createLinearGradient(0, 0, S, S);
        d.addColorStop(0, eclaircir(c, -0.25));
        d.addColorStop(0.5, eclaircir(c, 0.35));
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
      O.fond(g, S, '#d8b878');
      for (let y = 0; y < S; y += 10) {
        g.fillStyle = y % 20 ? 'rgba(120,80,30,.35)' : 'rgba(255,240,200,.35)';
        g.fillRect(0, y, S, 5);
      }
      O.fibres(g, S, 300, '#8a6430', 0.4, 12);
    }),
  );
  const ACIER = metal('#9aa0a8'),
    ACIER_SOMBRE = metal('#4a4e56'),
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
  function calotteGeo(bas, front, joues) {
    const cle = [bas, front, joues].join();
    if (cacheCalottes.has(cle)) return cacheCalottes.get(cle);
    const g = new THREE.SphereGeometry(1, 36, 22, 0, PI * 2, 0, PI * bas);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      // devant et sous la ligne du front : rentré dans le crâne (le visage reste dégagé, front légèrement arrondi)
      const ligne = front + 0.18 * Math.abs(x) * (1 - joues);
      if (z > 0.15 && y < ligne) p.setXYZ(i, x * 0.86, y * 0.86, z * 0.8);
    }
    g.computeVertexNormals();
    cacheCalottes.set(cle, g);
    return g;
  }
  function calotte(t, c, o = {}) {
    const k = R * (o.marge || 1.07);
    return piece(calotteGeo(o.bas || 0.56, o.front == null ? 0.42 : o.front, o.joues || 0), hc(c), t, C, [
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
    court: (t, c) => calotte(t, c, { bas: 0.52 }),
    // carré : descend jusqu'au menton sur les côtés
    carre: (t, c) => calotte(t, c, { bas: 0.7, front: 0.35, marge: 1.12 }),
    long(t, c) {
      calotte(t, c, { bas: 0.62, marge: 1.1 });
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
      piece(anneau(0.097, 0.008), cr(eclaircir(c, -0.45)), t, [0, y0 + 0.018, C[2]], [1, 1, 1.08], [PI / 2, 0, 0]);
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
      piece(anneau(0.096, 0.009), cr('#5a3a22'), t, [0, y0 + 0.015, C[2]], [1, 1, 1], [PI / 2, 0, 0]);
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
      piece(calotteGeo(0.5, 0.5, 0), tex, t, C, [R * 1.1, R * 1.1, R * 1.12]);
      const n = pos(0, 0.25, -1, R * 1.1);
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
        tour([
          [0.15, 0.08],
          [0.2, -0.14],
          [0.21, -0.2],
          [0, -0.2],
        ]),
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
      lueur(CONE, '#ff7a20', m, [0.32, 0, 0], [0.06, 0.18, 0.06], [0, 0, -PI / 2]);
      lueur(CONE, '#ffe08a', m, [0.28, 0, 0], [0.032, 0.1, 0.032], [0, 0, -PI / 2]);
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
        uni('#b8402a'),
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

  // ---------- Gestes : quelle animation pour chaque action, selon la façon de tenir l'arme ----------
  const GESTES = {
    pistolet: {
      attendre: ['repos', 1],
      viser: ['pistoletRepos', 1],
      agir: ['pistoletTir', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
    fusil: {
      attendre: ['repos', 1],
      viser: ['fusilRepos', 1],
      agir: ['fusilTir', 0.6],
      toucher: ['touche2', 1],
      mourir: ['fusilMort', 1],
    },
    arc: {
      attendre: ['repos', 1],
      viser: ['repos', 1],
      agir: ['arc', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
    melee: {
      attendre: ['repos', 1],
      viser: ['epeeRepos', 1],
      agir: ['epeeFrappe', 1],
      agir2: ['epeeFrappe2', 1],
      toucher: ['epeeImpact', 1],
      mourir: ['epeeMort', 1],
    },
    soin: {
      attendre: ['repos', 1],
      viser: ['repos', 1],
      agir: ['pistoletGenou', 1],
      toucher: ['touche', 1.2],
      mourir: ['mort', 1],
    },
  };
  const PROGRAMME = [
    ['attendre', 4],
    ['viser', 2.5],
    ['agir', 3.5],
    ['toucher', 1.2],
    ['agir2', 3.5],
    ['mourir', 4],
  ];
  const PRISE = {};
  'fusil sniper pompe arbalete lanceFlammes bazooka cloueur'.split(' ').forEach(k => (PRISE[k] = 'fusil'));
  'hache couperet baton goupillon batonCrane fourche katana epee maillet matraque pogo grandeCle levier pioche poings'
    .split(' ')
    .forEach(k => (PRISE[k] = 'melee'));

  // ---------- Peau ----------
  const PEAU = {
    claire: '#e8b48e',
    rose: '#e8a68a',
    mate: '#c48a5c',
    bronzee: '#ac7048',
    foncee: '#7a4a30',
    agee: '#dcb49a',
  };

  // ---------- Le roster : chaque survivant du jeu, d'après son sprite vu de haut ----------
  // h haut, b bras, ab avant-bras, bs bassin, c cuisses, j jambes, p pieds ; motif [type, couleur, zones] ;
  // coif [style, couleur] ; chap [type, couleur, options] ; vis ; corps ; arme (main droite) ; gauche ; bouclier
  const S = (id, nom, cat, o) => Object.assign({ id, nom, cat }, o);
  const CARREAUX = ['carreaux', '#2a1a16', ['haut', 'bras', 'avantBras']];
  const ROSTER = [
    // --- tireurs ---
    S('gun', 'Miss One-Colt', 'Tireuse', {
      peau: 'claire',
      h: '#eadcc0',
      ab: '#7a4a2e',
      c: '#7a4a30',
      p: '#3a2618',
      coif: ['tresse', '#b8502a'],
      chap: ['cowboy', '#7c4d33'],
      corps: [
        ['foulard', '#b2282a'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'pistolet',
      gauche: 'pistolet',
      texte: 'Cow-girl de la fête foraine : deux vieux revolvers, et elle ne rate presque jamais.',
    }),
    S('twocolts', 'Miss Two-Colts', 'Tireuse', {
      peau: 'claire',
      h: '#8a2a22',
      ab: '#3a2618',
      c: '#2a2a36',
      p: '#1e1814',
      coif: ['tresse', '#b8502a'],
      chap: ['cowboy', '#2a2220'],
      corps: [
        ['foulard', '#e8c060'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'pistolet',
      gauche: 'pistolet',
      texte: 'La même, en noir : un revolver dans chaque main.',
    }),
    S('snp', 'La Biathlète', 'Tireuse', {
      peau: 'claire',
      h: '#b8322a',
      motif: ['rayures', '#efe4cf', ['bras', 'avantBras']],
      c: '#3a3a3a',
      p: '#2a2a2a',
      coif: ['chignonHaut', '#e6c45a'],
      arme: 'sniper',
      texte: 'Ancienne championne de biathlon : elle tire de très loin.',
    }),
    S('sht', 'Calibre 12', 'Tireur', {
      peau: 'mate',
      h: '#9a2a22',
      motif: CARREAUX,
      c: '#3a3630',
      p: '#1e1814',
      coif: ['chauve'],
      vis: [['barbe', '#2a1e14']],
      corps: [
        ['gilet', '#3a2a22'],
        ['sacDos', '#2a2622'],
      ],
      arme: 'pompe',
      ventre: [1.08, 1.05],
      epaules: [1.12, 1.05],
      texte: 'Taciturne au fusil à pompe : de près, rien ne passe.',
    }),
    S('xbow', 'Arbalète de camp', 'Tireuse', {
      peau: 'claire',
      h: '#6e6e3c',
      c: '#4a4030',
      p: '#3a2618',
      coif: ['tresse', '#c8642a'],
      corps: [
        ['sacoche', '#7a5236'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'arbalete',
      texte: 'Monitrice de colonie de vacances, arbalète au poing.',
    }),
    S('flame', 'Cracheur de feu', 'Tireur', {
      peau: 'bronzee',
      h: '#efe4cf',
      motif: ['rayures', '#b8322a', ['haut']],
      b: 'peau',
      ab: 'peau',
      c: '#26221e',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['crete', '#1e1814'],
      corps: [['poignets', '#5a3a22']],
      arme: 'torche',
      texte: 'Artiste de cirque : il souffle le feu sur la horde.',
    }),
    S('molo', 'La Barmaid', 'Tireuse', {
      peau: 'claire',
      h: '#d8708a',
      ab: 'peau',
      c: '#2e2a26',
      p: '#1e1814',
      peauNue: ['avantBras'],
      coif: ['carre', '#e07a98'],
      corps: [['bretelles', '#2a2622']],
      arme: 'bouteille',
      gauche: 'bouteilleBrune',
      texte: 'Elle lance ses cocktails enflammés comme elle servait les clients.',
    }),
    S('swat', 'Lanceuse de couteaux', 'Tireuse', {
      peau: 'claire',
      h: '#a83228',
      ab: '#6a4a30',
      c: '#2a2220',
      p: '#3a2618',
      coif: ['herisse', '#1e1814'],
      corps: [['ceinture', '#2a2220']],
      arme: 'couteau',
      gauche: 'couteau',
      texte: 'Numéro de foire : ses lames volent sans qu’elle regarde.',
    }),
    S('hunter', 'Écureuil-Vif', 'Tireur', {
      taille: 0.85,
      tete: 1.1,
      peau: 'claire',
      h: '#7a7a3a',
      c: '#5a4a32',
      p: '#3a2618',
      coif: ['court', '#6a3a1e'],
      chap: ['bandana', '#e6b830'],
      corps: [['carquois', '#6a4a30']],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Le gamin du camp, vif comme un écureuil, toujours un arc à la main.',
    }),
    S('doc', 'Sœur Pistole', 'Tireuse', {
      peau: 'agee',
      h: '#26222a',
      c: '#26222a',
      p: '#1e1814',
      coif: ['chignonHaut', '#b4b0a8'],
      chap: ['noeud', '#f1ece0'],
      vis: [['lunettes']],
      corps: [['col']],
      arme: 'pistolet',
      gauche: 'tasse',
      texte: 'Vieille religieuse : une tasse de thé, un pistolet, et elle bénit en tirant.',
    }),
    S('nailer', 'La Couvreuse', 'Tireuse', {
      peau: 'claire',
      h: '#efe4cf',
      motif: ['rayures', '#c8402a', ['haut', 'bras']],
      ab: 'peau',
      c: '#4a5a7a',
      p: '#5a3a22',
      coif: ['tresse', '#5a3a22'],
      chap: ['chantier', '#e8b830'],
      corps: [['ceintureOutils', '#7a5236']],
      arme: 'cloueur',
      texte: 'Couvreuse sur les toits : son cloueur crible la horde.',
    }),
    S('ranger', 'Papy Ball-trap', 'Tireur', {
      peau: 'agee',
      h: '#a82a22',
      motif: CARREAUX,
      c: '#3a3630',
      p: '#dcb49a',
      coif: ['couronne', '#c4c0b8'],
      chap: ['plate', '#9a8462'],
      vis: [['moustache', '#c4c0b8']],
      arme: 'fusil',
      ventre: [1.1, 1.05],
      texte: 'Retraité du ball-trap : il tire depuis sa chaise pliante, en sandales.',
    }),
    S('chief_police', 'La Dompteuse', 'Cheffe', {
      peau: 'claire',
      h: '#b8302a',
      bs: '#b8302a',
      c: 'peau',
      j: '#1e1814',
      p: '#1e1814',
      peauNue: ['cuisses'],
      coif: ['boucles', '#d4cec2'],
      corps: [
        ['epaulettes', '#c8a040'],
        ['boutons', '#c8a040'],
        ['ceinture', '#c8a040'],
      ],
      arme: 'fouet',
      texte: 'Dompteuse de tigres : son fouet claque et la horde recule.',
    }),
    S('chief_trap', 'Akela', 'Chef', {
      peau: 'mate',
      h: '#6e6e3c',
      c: '#7a6a4a',
      p: '#3a2618',
      coif: ['queue', '#e0c060'],
      corps: [
        ['fourrure', '#8a8a8a'],
        ['carquois', '#6a4a30'],
      ],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Cheffe scoute à la peau de loup : elle pose les pièges et tire à l’arc.',
    }),
    S('rocket', 'Bazooka', 'Tireur', {
      peau: 'mate',
      h: '#5e6a3a',
      c: '#4e5a3a',
      p: '#2a2220',
      chap: ['bonnet', '#26221e'],
      corps: [['sacDos', '#6a4a30']],
      arme: 'bazooka',
      epaules: [1.1, 1.05],
      texte: 'Ancien artificier : un tube sur l’épaule, et un trou dans la horde.',
    }),
    S('v_sniper', 'L’Œil des secours', 'Tireur', {
      peau: 'mate',
      h: '#6a6a3a',
      c: '#5a5a42',
      p: '#2a2220',
      chap: ['casque', '#5e6a3a'],
      corps: [['sacDos', '#5a4a30']],
      arme: 'sniper',
      texte: 'Tireur d’élite des secours : il veille depuis les toits.',
    }),
    S('heavyflame', 'Le Géant de feu', 'Tireur', {
      taille: 1.2,
      peau: 'bronzee',
      h: '#efe4cf',
      motif: ['rayures', '#b8322a', ['haut']],
      b: 'peau',
      ab: 'peau',
      c: '#2a2622',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['queue', '#b8402a'],
      corps: [
        ['reservoirs', '#6a2a20'],
        ['poignets', '#c8a040'],
      ],
      arme: 'lanceFlammes',
      epaules: [1.15, 1.08],
      texte: 'Perché sur ses échasses, il arrose la horde au lance-flammes.',
    }),
    S('chief_rail', 'Monsieur Terminus', 'Chef', {
      peau: 'agee',
      h: '#26305a',
      c: '#26305a',
      p: '#1e1814',
      coif: ['court', '#c4c0b8'],
      chap: ['kepi', '#26305a'],
      vis: [['moustache', '#c4c0b8']],
      corps: [
        ['manteau', '#26305a'],
        ['boutons', '#c8a040'],
        ['epaulettes', '#c8a040'],
      ],
      arme: 'lanterne',
      gauche: 'matraque',
      texte: 'Chef de gare de la ligne fantôme, lanterne levée.',
    }),
    S('hirond', 'L’Hirondelle des wagons', 'Tireuse', {
      peau: 'mate',
      h: '#2e3a5a',
      c: '#2e3a5a',
      p: '#2a2220',
      coif: ['herisse', '#d0602a'],
      corps: [
        ['gants', '#6a4a30'],
        ['salopette', '#3a4a6a'],
      ],
      arme: 'pioche',
      texte: 'Elle saute de wagon en wagon, pioche à la main.',
    }),
    S('veuve', 'La Veuve du Tunnel', 'Tireuse', {
      peau: 'claire',
      h: '#2e3a5a',
      c: '#3a3630',
      p: '#2a2220',
      coif: ['tresse', '#b4b0a8'],
      chap: ['scout', '#2e3a5a'],
      corps: [['boutons', '#c8a040']],
      arme: 'arbalete',
      gauche: 'lanterne',
      texte: 'Elle guette à la sortie du tunnel, lanterne et arbalète armée.',
    }),
    S('sauteur', 'Le Saute-Viaduc', 'Tireur', {
      peau: 'mate',
      h: '#5a5a42',
      c: '#4a4a36',
      p: '#2a2220',
      coif: ['herisse', '#1e1814'],
      corps: [
        ['gants', '#2a2220'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'pistolet',
      texte: 'Casse-cou des viaducs : il tire en plein saut.',
    }),
    S('survolte', 'Le Survolté', 'Tireur', {
      peau: 'claire',
      h: '#d8d0b8',
      c: '#c8c0a8',
      p: '#2a2220',
      coif: ['herisse', '#1e1814'],
      corps: [['gants', '#3a8a3a']],
      arme: 'taser',
      texte: 'Branché sur une batterie de voiture : ses tirs crépitent.',
    }),
    // --- mêlée ---
    S('axe', 'Fend-la-Bûche', 'Mêlée', {
      peau: 'mate',
      h: '#a82a22',
      motif: CARREAUX,
      c: '#3a3630',
      p: '#2a2220',
      coif: ['court', '#2a1e18'],
      vis: [['barbe', '#2a1e18']],
      corps: [['bretelles', '#6a4a30']],
      arme: 'hache',
      ventre: [1.05, 1.05],
      epaules: [1.12, 1.05],
      texte: 'Bûcheron costaud : chaque coup de hache fend un zombie.',
    }),
    S('cop', 'L’Hercule', 'Mêlée', {
      peau: 'rose',
      h: '#efe4cf',
      motif: ['rayures', '#b8302a', ['haut']],
      b: 'peau',
      ab: 'peau',
      c: '#b8302a',
      j: '#efe4cf',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['chauve'],
      vis: [['moustache', '#1e1814']],
      corps: [
        ['poignets', '#6a4a30'],
        ['ceinture', '#c8a040'],
      ],
      arme: 'poings',
      ventre: [1.1, 1.05],
      epaules: [1.3, 1.1],
      texte: 'Hercule de foire : ses poings suffisent.',
    }),
    S('butch', 'Gros Couperet', 'Mêlée', {
      peau: 'rose',
      h: '#eadcc4',
      c: '#3a3630',
      p: '#2a2220',
      coif: ['court', '#3a2a1e'],
      chap: ['cowboy', '#6a4430'],
      corps: [
        ['bretelles', '#6a4430'],
        ['tablier', '#7a5236'],
      ],
      arme: 'couperet',
      gauche: 'couteau',
      ventre: [1.25, 1.15],
      epaules: [1.15, 1.05],
      texte: 'Le boucher du village, tablier taché, couperet en main.',
    }),
    S('monk', 'Le Moine voisin', 'Mêlée', {
      peau: 'mate',
      h: '#d8a82a',
      c: '#d8a82a',
      j: '#d8a82a',
      p: '#8a5a32',
      coif: ['chauve'],
      corps: [['ceinture', '#8a5a32']],
      arme: 'baton',
      texte: 'Moine des arts martiaux : son bâton tourne comme une hélice.',
    }),
    S('riot', 'Videur du chapiteau', 'Mêlée', {
      peau: 'rose',
      h: '#2a2e3a',
      c: '#2a2a36',
      p: '#1e1814',
      chap: ['videur', '#262c40'],
      corps: [['plastron', '#2a2e3a']],
      arme: 'matraque',
      bouclier: 'soleil',
      ventre: [1.1, 1.05],
      epaules: [1.25, 1.1],
      texte: 'Videur du cirque : bouclier peint et matraque, personne ne passe.',
    }),
    S('pitch', 'Clown de rodéo', 'Mêlée', {
      peau: 'claire',
      h: '#a82a22',
      motif: CARREAUX,
      c: '#3a5a8a',
      p: '#2a2220',
      coif: ['boucles', '#e07a2a'],
      corps: [['salopette', '#3a5a8a']],
      arme: 'fourche',
      texte: 'Clown de rodéo, fourche à foin en main.',
    }),
    S('amb', 'Sœur Mêlée', 'Mêlée', {
      peau: 'claire',
      h: '#1e1c1e',
      ab: '#efe6d2',
      c: '#1e1c1e',
      p: '#1e1814',
      chap: ['cornette'],
      corps: [['caisseSoins']],
      arme: 'matraque',
      texte: 'Religieuse bagarreuse, sa caisse de soins sur le dos.',
    }),
    S('orderly', 'Frère Carillon', 'Mêlée', {
      peau: 'agee',
      h: '#6a4a30',
      c: '#6a4a30',
      j: '#6a4a30',
      p: '#3a2618',
      coif: ['couronne', '#c4c0b8'],
      chap: ['capuche', '#6a4a30'],
      vis: [['grandeBarbe', '#c4c0b8']],
      corps: [['ceinture', '#d8c8a0']],
      arme: 'maillet',
      texte: 'Sonneur de cloches : son maillet résonne sur les crânes.',
    }),
    S('chief_farm', 'La Reine du rodéo', 'Cheffe', {
      peau: 'claire',
      h: '#e08aa0',
      c: '#efe4cf',
      p: '#c84a7a',
      coif: ['tresse', '#e8c870'],
      chap: ['cowboy', '#e8a0b0'],
      corps: [
        ['foulard', '#efe4cf'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'lasso',
      texte: 'Reine du rodéo, montée sur un taureau, lasso au vent.',
    }),
    S('handler', 'Madame Pompon', 'Mêlée', {
      peau: 'claire',
      h: '#9a2a2a',
      c: '#1e1814',
      j: '#b8302a',
      p: '#1e1814',
      coif: ['boucles', '#c8c4bc'],
      chap: ['plume', '#6a3a7a'],
      corps: [
        ['epaulettes', '#c8a040'],
        ['boutons', '#c8a040'],
        ['jupe', '#1e1814'],
      ],
      arme: 'fouet',
      texte: 'Dresseuse de caniches roses, aussi féroces que bien coiffés.',
    }),
    S('assassin', 'Le Samouraï', 'Mêlée', {
      peau: 'mate',
      h: '#d8a82a',
      c: '#2a2622',
      p: '#2a2220',
      coif: ['chignonHaut', '#1e1814'],
      corps: [['ceinture', '#1e1814']],
      arme: 'katana',
      texte: 'Un sabre, un geste, un zombie de moins.',
    }),
    S('saint', 'L’Illuminé', 'Mêlée', {
      peau: 'agee',
      h: '#d8b030',
      c: '#d8b030',
      j: '#d8b030',
      p: '#8a5a32',
      coif: ['chauve'],
      chap: ['turban', '#7a3a8a'],
      vis: [['grandeBarbe', '#c4c0b8']],
      arme: 'baton',
      texte: 'Prophète illuminé : il prêche la fin du monde, bâton levé.',
    }),
    S('rempart', 'Le Rempart du 7 h 12', 'Mêlée', {
      peau: 'mate',
      h: '#efe4cf',
      b: '#2e3a5a',
      c: '#2e3a5a',
      p: '#3a2618',
      coif: ['court', '#c4c0b8'],
      chap: ['casquette', '#2e3a5a'],
      corps: [
        ['foulard', '#b8302a'],
        ['bretelles', '#6a4a30'],
      ],
      arme: 'cle',
      prise: 'melee',
      bouclier: 'porte',
      ventre: [1.15, 1.1],
      epaules: [1.3, 1.1],
      texte: 'Il a arraché la porte du train de 7 h 12 et s’en sert de bouclier.',
    }),
    S('skater', 'Skateur à clé', 'Mêlée', {
      peau: 'claire',
      h: '#3a7a4a',
      c: '#3a4a6a',
      p: '#efe4cf',
      coif: ['herisse', '#4a9a3a'],
      arme: 'grandeCle',
      texte: 'Il dévale les rampes sur son skate, une clé à molette en main.',
    }),
    S('fauves', 'La Reine des fauves', 'Mêlée', {
      peau: 'claire',
      h: '#d8782a',
      b: 'peau',
      ab: 'peau',
      c: '#b8302a',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['herisse', '#c8502a'],
      arme: 'fouet',
      texte: 'Elle arrive avec son tigre, et le tigre a faim.',
    }),
    S('ringgiant', 'Le Géant du ring', 'Mêlée', {
      taille: 1.22,
      peau: 'mate',
      h: 'peau',
      c: '#b8302a',
      j: '#b8302a',
      p: '#1e1814',
      peauNue: ['haut', 'bras', 'avantBras'],
      chap: ['catch', '#b8302a'],
      corps: [
        ['ceinture', '#c8a040'],
        ['poignets', '#efe4cf'],
      ],
      arme: 'poings',
      ventre: [1.15, 1.1],
      epaules: [1.35, 1.15],
      texte: 'Catcheur géant masqué : ses poings suffisent.',
    }),
    S('gladiator', 'Le Gladiateur punk', 'Mêlée', {
      peau: 'claire',
      h: '#5a3a22',
      c: '#b8302a',
      p: '#2a2220',
      chap: ['gladiateur', '#b8302a'],
      corps: [['plastron', '#5a3a22']],
      arme: 'epee',
      bouclier: 'rondNoir',
      epaules: [1.12, 1.05],
      texte: 'Punk en armure de récupération : glaive et bouclier.',
    }),
    S('pogo', 'Le Roi du pogo', 'Mêlée', {
      peau: 'claire',
      h: '#efe4cf',
      c: '#efe4cf',
      p: '#1e1814',
      coif: ['crete', '#d8782a'],
      chap: ['couronne'],
      corps: [['ceinture', '#1e1814']],
      arme: 'pogo',
      texte: 'Le roi des concerts punk : il saute, il cogne, il ne s’arrête jamais.',
    }),
    // --- soutien ---
    S('med', 'Sœur Bicyclette', 'Soutien', {
      peau: 'claire',
      h: '#1e1c1e',
      ab: '#efe6d2',
      c: '#1e1c1e',
      p: '#1e1814',
      coif: ['tresse', '#1e1814'],
      corps: [['col'], ['sacoche', '#a87a4a']],
      arme: 'trousse',
      texte: 'Elle pédale de blessé en blessé avec sa sacoche de pansements.',
    }),
    S('mech', 'Mécano stock-car', 'Soutien', {
      peau: 'claire',
      h: '#2a2e3a',
      b: '#efe6d2',
      motif: ['damier', '#1e1c1e', ['bras', 'avantBras']],
      c: '#3a6a3a',
      p: '#1e1814',
      coif: ['chignonHaut', '#4a9a4a'],
      vis: [['lunettesFront']],
      corps: [['ceinture', '#1e1814']],
      arme: 'cle',
      texte: 'Pilote de stock-car : elle répare tout avec sa clé.',
    }),
    S('lead', 'Le Coach', 'Soutien', {
      peau: 'agee',
      h: '#3a6a3a',
      motif: ['rayures', '#efe6d2', ['bras']],
      c: '#e8e2d6',
      p: '#efe4cf',
      coif: ['court', '#c4c0b8'],
      chap: ['casquette', '#3a6a3a'],
      corps: [['sifflet']],
      arme: 'aucune',
      gauche: 'planchette',
      texte: 'Vieil entraîneur : un coup de sifflet et tout le monde se bat mieux.',
    }),
    S('pharma', 'Sœur Alambic', 'Soutien', {
      peau: 'claire',
      h: '#2e3a6a',
      c: '#2e3a6a',
      p: '#1e1814',
      coif: ['tresse', '#e0c070'],
      corps: [['col'], ['tablier', '#efe6d2']],
      arme: 'fiole',
      texte: 'Elle distille des remèdes douteux mais efficaces.',
    }),
    S('priest', 'L’Exorciste', 'Soutien', {
      peau: 'agee',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      coif: ['court', '#96928a'],
      corps: [
        ['etole', '#7a3a8a'],
        ['croix', '#c8a040'],
      ],
      arme: 'goupillon',
      texte: 'Prêtre exorciste : il asperge d’eau bénite et rassure le camp.',
    }),
    S('carp', 'Bricoleur du dimanche', 'Soutien', {
      peau: 'rose',
      h: '#8a8a8a',
      motif: ['rayures', '#efe6d2', ['haut', 'bras']],
      c: '#c8b088',
      j: '#efe6d2',
      p: '#8a5a32',
      coif: ['chauve'],
      vis: [['moustache', '#3a2a1e']],
      corps: [['ceintureOutils', '#7a5236']],
      arme: 'marteau',
      gauche: 'perceuse',
      ventre: [1.3, 1.2],
      texte: 'En sandales et chaussettes, il répare les barricades.',
    }),
    S('chief_care', 'La Mère Abbesse', 'Cheffe', {
      peau: 'claire',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      coif: ['tresse', '#1e1814'],
      corps: [['col'], ['croix', '#c8a040'], ['cape', '#1e1c1e']],
      arme: 'secateur',
      texte: 'Elle dirige le dortoir des sœurs d’une main de fer.',
    }),
    S('chief_tech', 'Le Roi de la casse', 'Chef', {
      peau: 'claire',
      h: '#9a3a2a',
      c: '#5a4a3a',
      p: '#1e1814',
      coif: ['ebouriffe', '#c4c0b8'],
      corps: [
        ['plastron', '#8a3a2a'],
        ['epaulieres', '#8a4a30'],
        ['gants', '#3a2a1e'],
      ],
      arme: 'perceuseDoree',
      texte: 'Il règne sur la casse et transforme les épaves en défenses.',
    }),
    S('chief_comm', 'La Présidente', 'Cheffe', {
      peau: 'claire',
      h: '#a0305a',
      c: '#a0305a',
      j: 'peau',
      p: '#3a2622',
      peauNue: ['jambes'],
      coif: ['boucles', '#b8a8c8'],
      corps: [
        ['jupe', '#a0305a'],
        ['boutons', '#c8a040'],
      ],
      arme: 'megaphone',
      gauche: 'pistoletRouge',
      texte: 'Présidente du comité des fêtes : au mégaphone, elle organise la défense.',
    }),
    S('welder', 'Soudeuse masquée', 'Soutien', {
      peau: 'claire',
      h: '#2e3a5a',
      c: '#3a3a42',
      p: '#1e1814',
      coif: ['chignonHaut', '#7a4a9a'],
      vis: [['masqueSoudeur']],
      corps: [
        ['gants', '#e8b830'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'chalumeau',
      bouclier: 'plaque',
      texte: 'Masque relevé, chalumeau et plaque de tôle : elle soude en pleine nuit.',
    }),
    S('fieldnurse', 'L’Infirmière', 'Soutien', {
      peau: 'mate',
      h: '#d8c8a0',
      c: '#6a6a3a',
      p: '#3a2618',
      coif: ['tresse', '#5a3a22'],
      chap: ['paille'],
      corps: [
        ['sacoche', '#7a5236'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'seringue',
      gauche: 'lanterne',
      texte: 'Infirmière de campagne : une piqûre et on retourne au combat.',
    }),
    S('genmech', 'Professeur Volts', 'Soutien', {
      peau: 'claire',
      h: '#eadcc4',
      c: '#3a5a3a',
      p: '#1e1814',
      coif: ['chignonHaut', '#c8c4bc'],
      vis: [['lunettesFront', '#e8c860']],
      corps: [
        ['bretelles', '#3a3630'],
        ['gants', '#1e1814'],
      ],
      arme: 'pinces',
      texte: 'Elle recharge tout le camp avec ses câbles et sa batterie.',
    }),
    S('v_medic', 'Toubib des secours', 'Soutien', {
      peau: 'agee',
      h: '#6a6a3a',
      c: '#5a5a42',
      p: '#3a3630',
      chap: ['casque', '#5e6a3a', { croix: true }],
      vis: [['moustache', '#c4c0b8']],
      corps: [['brassardsCroix', '#c8302a']],
      arme: 'trousse',
      gauche: 'pistolet',
      texte: 'Vieux médecin des secours, casque à croix rouge et mains sûres.',
    }),
    S('bielle', 'Mamie Bielle', 'Soutien', {
      peau: 'agee',
      h: '#2e3a5a',
      c: '#2e3a5a',
      p: '#3a2618',
      coif: ['court', '#a8a49c'],
      corps: [
        ['foulard', '#b8302a'],
        ['gants', '#6a4a30'],
      ],
      arme: 'grandeCle',
      texte: 'Ancienne mécanicienne de locomotive, clé géante à la main.',
    }),
    S('aiguille', 'Maître Aiguille', 'Soutien', {
      peau: 'mate',
      h: '#eadcc0',
      c: '#3a3630',
      p: '#2a2220',
      coif: ['herisse', '#2a1e18'],
      corps: [
        ['foulard', '#b8302a'],
        ['bretelles', '#2a2622'],
      ],
      arme: 'levier',
      ventre: [1.1, 1.05],
      epaules: [1.2, 1.05],
      texte: 'Aiguilleur de la gare : il change les voies d’un coup de levier.',
    }),
    S('ruban', 'La Rubanière', 'Soutien', {
      peau: 'claire',
      h: '#3a6a3a',
      c: '#2a4a2a',
      p: '#2a2220',
      coif: ['queue', '#5a3a22'],
      chap: ['casquette', '#3a6a3a'],
      corps: [['ceinture', '#1e1814']],
      arme: 'rouleau',
      texte: 'Elle balise le terrain avec ses rubans.',
    }),
    S('marabout', 'Le Marabout', 'Soutien', {
      peau: 'foncee',
      h: '#3a6a3a',
      c: '#eadcc4',
      p: '#5a3a22',
      coif: ['dreads', '#1e1814'],
      corps: [
        ['sacoche', '#8a6a42'],
        ['foulard', '#d8a82a'],
      ],
      arme: 'batonCrane',
      texte: 'Ses grigris protègent le camp, du moins il le dit.',
    }),
    S('hertz', 'Professeur Hertz', 'Soutien', {
      peau: 'agee',
      h: '#eadcc4',
      c: '#3a5a8a',
      p: '#3a6a3a',
      coif: ['ebouriffe', '#d8d2c6'],
      vis: [['lunettes']],
      corps: [
        ['salopette', '#3a5a8a'],
        ['gants', '#3a6a3a'],
      ],
      arme: 'pinces',
      texte: 'Savant fou des ondes : ses inventions crépitent d’étincelles.',
    }),
  ];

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

  // ---------- Tissus à motifs (rayures, carreaux, damier) calculés sur le corps ----------
  // motif du sommet : 0 peau, 1 tissu, 2 cuir, 3 tissu à motif (zones listées dans Z.motif)
  const MOTIFS = {
    rayures: 'float coord = abs(vPosCorps.x) > 18. ? vPosCorps.x : vPosCorps.y; float m = step(.5, fract(coord / 7.));',
    carreaux:
      'float a = step(.62, fract(vPosCorps.x / 10.)), b = step(.62, fract((vPosCorps.y + vPosCorps.z) / 10.)); float m = a * .5 + b * .5 + (fract(vPosCorps.y / 10.) < .06 ? .4 : 0.);',
    damier: 'float m = mod(floor(vPosCorps.x / 6.) + floor(vPosCorps.y / 6.) + floor(vPosCorps.z / 6.), 2.);',
  };
  function materiauSurvivant(Z) {
    const motif = Z.motif ? MOTIFS[Z.motif[0]] : 'float m = 0.;';
    const c2 = new THREE.Color(Z.motif ? Z.motif[1] : '#000000');
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: O.degrade, skinning: true });
    m.customProgramCacheKey = () => 'survivant-' + (Z.motif ? Z.motif[0] : '');
    m.onBeforeCompile = s => {
      s.uniforms.couleur2 = { value: c2 };
      s.vertexShader =
        'attribute float motif;\nvarying float vMotif;\nvarying vec3 vPosCorps;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vMotif = motif; vPosCorps = position;',
        );
      s.fragmentShader =
        `uniform vec3 couleur2;\nvarying float vMotif;\nvarying vec3 vPosCorps;
float hachage(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruitDoux(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hachage(i), hachage(i + vec3(1,0,0)), f.x), mix(hachage(i + vec3(0,1,0)), hachage(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hachage(i + vec3(0,0,1)), hachage(i + vec3(1,0,1)), f.x), mix(hachage(i + vec3(0,1,1)), hachage(i + vec3(1,1,1)), f.x), f.y), f.z); }
` +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float gros = bruitDoux(vPosCorps * .06), fin = bruitDoux(vPosCorps * .22 + 7.);
 if (vMotif < .5) { diffuseColor.rgb *= .95 + .08 * gros; }
 else if (vMotif < 1.5 || vMotif > 2.5) {
   if (vMotif > 2.5) { ${motif} diffuseColor.rgb = mix(diffuseColor.rgb, couleur2, clamp(m, 0., 1.)); }
   float trame = .95 + .05 * sin(vPosCorps.x * 2.2 + vPosCorps.z * 2.2) * sin(vPosCorps.y * 2.2);
   diffuseColor.rgb *= trame * (.9 + .16 * gros) * (1. - smoothstep(.75, .92, fin) * .18);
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
    O.peindreCorps(mesh, couleursDe(Z), 0.05, 0, Object.assign({}, Z, { cuir: ['pieds'], propre: true }));
    if (Z.motif) {
      const g = mesh.geometry,
        motifs = g.attributes.motif,
        zones = mesh.skeleton.bones.map(b => zoneDe(b.name));
      for (let i = 0; i < motifs.count; i++) if (Z.motif[2].includes(zones[osPrincipal(g, i)])) motifs.setX(i, 3);
    }
    mesh.material = materiauSurvivant(Z);
  }

  // yeux, sourcils et nez discrets : le mannequin n'a pas de visage
  function visage(t, Y, Z) {
    const fonce = new THREE.MeshBasicMaterial({ color: 0x1a120c }),
      blanc = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach(s => {
      const oeil = new THREE.Mesh(SPH, fonce);
      oeil.scale.set(0.011, 0.014, 0.006);
      oeil.position.set(s * Y.x, Y.y, Y.z + 0.002);
      t.add(oeil);
      const reflet = new THREE.Mesh(SPH, blanc);
      reflet.scale.setScalar(0.0035);
      reflet.position.set(s * Y.x + 0.003, Y.y + 0.004, Y.z + 0.007);
      t.add(reflet);
      const sourcil = new THREE.Mesh(BOITE, fonce);
      sourcil.scale.set(0.026, 0.005, 0.006);
      sourcil.position.set(s * Y.x, Y.y + 0.024, Y.z);
      sourcil.rotation.z = s * -0.12;
      t.add(sourcil);
    });
    piece(SPH, tx(eclaircir(PEAU[Z.peau] || Z.peau, -0.05)), t, [0, Y.y - 0.025, Y.z + 0.004], [0.012, 0.018, 0.012]);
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

  function habiller(obj, Z) {
    const meshes = [];
    obj.traverse(o => {
      if (o.isSkinnedMesh) meshes.push(o);
    });
    O.silhouette(obj, Z.ventre || [1, 1], Z.epaules || [1, 1]);
    if (Z.tete) os(obj, 'Head').scale.setScalar(Z.tete);
    meshes.forEach(m => peindre(m, Z));
    // repère de la tête : la sphère de rayon R centrée en C couvre exactement le crâne mesuré
    const forme = mesureTete(obj),
      k = forme.demi.clone().multiplyScalar(1 / (R * 100)),
      p = [forme.centre.x - C[0] * 100 * k.x, forme.centre.y - C[1] * 100 * k.y, forme.centre.z - C[2] * 100 * k.z],
      t = accroche(obj, 'Head', p);
    t.scale.set(100 * k.x, 100 * k.y, 100 * k.z);
    const y = O.placeYeux(obj),
      Y = { x: y.x / 100 / k.x, y: (y.y - p[1]) / 100 / k.y, z: (y.z - p[2]) / 100 / k.z };
    visage(t, Y, Z);
    if (Z.coif) COIFFURES[Z.coif[0]](t, Z.coif[1]);
    if (Z.chap) CHAPEAUX[Z.chap[0]](t, Z.chap[1], Z.chap[2]);
    (Z.vis || []).forEach(([n, c]) => VISAGE[n](t, Y, c));
    (Z.corps || []).forEach(([n, c]) => CORPS[n](obj, c));
    if (ARMES[Z.arme]) ARMES[Z.arme](accroche(obj, 'RightHand', POING));
    if (Z.gauche) GAUCHE[Z.gauche](accroche(obj, 'LeftHand', POING));
    if (Z.bouclier) BOUCLIERS[Z.bouclier](obj);
  }
  // façon de bouger : selon l'arme (ou l'arc pour les archers sans arme à droite)
  const priseDe = Z =>
    Z.prise || (Z.gauche === 'arc' ? 'arc' : PRISE[Z.arme] || (Z.cat === 'Soutien' ? 'soin' : 'pistolet'));
  function geste(Z, action) {
    const g = GESTES[priseDe(Z)];
    return g[action] || g[action.replace(/2$/, '')];
  }
  return { ROSTER, habiller, fusionner: M.fusionner, geste, PROGRAMME, priseDe };
};
