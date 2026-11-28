/* Survivants 3D de Barricard (maquette « Barricard survivants 3D ») : habillage du corps Mixamo X Bot pour chaque
   survivant du jeu, sur le modèle des zombies (src/zombies-3d.js, dont on reprend les outils d'habillage).
   Chaque survivant est décrit par des données (couleurs par zone, coiffure, chapeau, visage, accessoires, arme),
   assemblées par des petites fonctions de construction. Les gestes viennent de assets/3d/survivants-clips.json. */
window.survivantsMixamo = function (THREE, M) {
  const O = M.outils;
  const { G, SPH, piece, tour, anneau, accroche, os, chignon } = O;
  // visage bien dégagé : pas de mèche devant les yeux
  const chevelure = (t, o) => O.chevelure(t, Object.assign({ front: 0.62 }, o));

  // ---------- Matières, mises en cache par couleur ----------
  const cache = new Map();
  const memo = (cle, f) => (cache.has(cle) ? cache.get(cle) : cache.set(cle, f()).get(cle));
  const tx = c => memo('t' + c, () => O.tissu(c)); // tissu
  const cr = c => memo('c' + c, () => O.cuir(c)); // cuir
  const eclaircir = (c, k) =>
    '#' + new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)).getHexString();
  const hc = c => memo('h' + c, () => O.cheveux(c, eclaircir(c, 0.35), eclaircir(c, -0.45))); // cheveux
  const METAL = O.T.metal,
    BOIS = tx('#8a5a32'),
    BOIS_FONCE = tx('#5a3a22'),
    NOIR = cr('#26221e'),
    BLANC = tx('#f1ece0');
  const lumineux = c => memo('l' + c, () => new THREE.MeshBasicMaterial({ color: c }));
  // pièce sans contour qui brille (flammes, étincelles, auréole) : gardée à part par fusionner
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
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 16),
    BOITE = new THREE.BoxGeometry(1, 1, 1),
    CONE = new THREE.ConeGeometry(1, 1, 10),
    DOME = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const PI = Math.PI;
  // cylindre couché le long d'un axe ('x', 'y' ou 'z') : centre, rayon, longueur
  function barre(tex, parent, axe, centre, r, long) {
    const rot = axe === 'x' ? [0, 0, PI / 2] : axe === 'z' ? [PI / 2, 0, 0] : [0, 0, 0];
    return piece(CYL, tex, parent, centre, [r, long, r], rot);
  }

  // ---------- Coiffures (repère de la tête : centre du crâne vers (0, .02, -.01), rayon ~.105, visage vers +z) ----------
  const COIFFURES = {
    court: (t, c) => chevelure(t, { tex: hc(c), n: 60, long: 0.035, desordre: 0.3, folles: 3 }),
    carre: (t, c) => chevelure(t, { tex: hc(c), n: 80, bas: -0.5, long: 0.065, raie: true, desordre: 0.15, folles: 2 }),
    ebouriffe: (t, c) => chevelure(t, { tex: hc(c), n: 70, long: 0.055, desordre: 0.9, folles: 22, boucles: 0.3 }),
    long(t, c) {
      chevelure(t, { tex: hc(c), n: 80, bas: -0.5, long: 0.07, raie: true, desordre: 0.2, folles: 4 });
      piece(SPH, hc(c), t, [0, -0.1, -0.07], [0.1, 0.17, 0.05], [0.15, 0, 0]);
    },
    queue(t, c) {
      chevelure(t, { tex: hc(c), n: 75, tire: 0.6, long: 0.05, desordre: 0.2, folles: 3 });
      for (let i = 0; i < 4; i++)
        piece(SPH, hc(c), t, [0, 0.03 - i * 0.06, -0.12 - i * 0.012], [0.035 - i * 0.004, 0.045, 0.035]);
    },
    tresses(t, c) {
      chevelure(t, { tex: hc(c), n: 75, raie: true, long: 0.05, desordre: 0.2, folles: 2 });
      [-1, 1].forEach(s => {
        for (let i = 0; i < 5; i++)
          piece(SPH, hc(c), t, [s * 0.085, -0.04 - i * 0.042, -0.03 + i * 0.012], [0.024, 0.026, 0.024]);
      });
    },
    couettes(t, c) {
      chevelure(t, { tex: hc(c), n: 75, raie: true, long: 0.05, desordre: 0.2, folles: 2 });
      [-1, 1].forEach(s => piece(SPH, hc(c), t, [s * 0.12, -0.01, -0.06], [0.035, 0.07, 0.035], [0, 0, s * 0.7]));
    },
    chignon(t, c) {
      chevelure(t, { tex: hc(c), n: 75, tire: 0.6, long: 0.045, desordre: 0.1, folles: 1 });
      chignon(t, hc(c), [0, 0.06, -0.11], 0.045);
    },
    // cheveux dressés en pointes, comme sur presque tous les dessins
    herisse(t, c) {
      chevelure(t, { tex: hc(c), n: 50, long: 0.035, desordre: 0.4, folles: 2 });
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996,
          y = 0.25 + (i / 16) * 0.75,
          r = Math.sqrt(1 - y * y),
          n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r - 0.25).normalize();
        if (n.z > 0.55) continue;
        const pointe = piece(CONE, hc(c), t, [0, 0, 0], [0.026, 0.09, 0.026]);
        pointe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        pointe.position.set(n.x * 0.1, 0.02 + n.y * 0.1, -0.01 + n.z * 0.1);
      }
    },
    crete(t, c) {
      for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.36,
          pointe = piece(
            CONE,
            hc(c),
            t,
            [0, 0.02 + Math.cos(a) * 0.1, -0.01 + Math.sin(-a) * 0.1],
            [0.022, 0.11, 0.05],
          );
        pointe.rotation.x = -a;
      }
    },
    // crâne dégarni : une couronne de cheveux autour de la nuque
    couronne(t, c) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2,
          x = Math.sin(a),
          z = Math.cos(a);
        if (z > 0.35) continue; // le visage et le front restent nus
        const touffe = piece(SPH, hc(c), t, [x * 0.102, 0.0 - z * 0.02, -0.01 + z * 0.102], [0.03, 0.035, 0.03]);
        touffe.rotation.y = a;
      }
    },
    dreads(t, c) {
      chevelure(t, { tex: hc(c), n: 40, long: 0.03, folles: 0 });
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * PI * 2,
          n = new THREE.Vector3(Math.cos(a) * 0.8, 0.5 + 0.4 * Math.sin(i * 2.1), Math.sin(a) * 0.8 - 0.3).normalize();
        if (n.z > 0.5) continue;
        const d = piece(CYL, hc(c), t, [0, 0, 0], [0.012, 0.12, 0.012]);
        d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        d.position.set(n.x * 0.15, 0.02 + n.y * 0.15, -0.01 + n.z * 0.15);
      }
    },
    chauve: () => {},
  };

  // ---------- Chapeaux ----------
  const CHAPEAUX = {
    cowboy(t, c) {
      piece(CYL, cr(c), t, [0, 0.09, -0.01], [0.2, 0.012, 0.19]);
      piece(
        tour([
          [0, 0],
          [0.095, 0],
          [0.09, 0.07],
          [0.06, 0.1],
          [0, 0.085],
        ]),
        cr(c),
        t,
        [0, 0.09, -0.01],
      );
      piece(anneau(0.094, 0.009), NOIR, t, [0, 0.105, -0.01], [1, 1, 1], [PI / 2, 0, 0]);
    },
    scout(t, c) {
      piece(CYL, tx(c), t, [0, 0.085, -0.01], [0.19, 0.01, 0.19]);
      piece(
        tour([
          [0, 0],
          [0.095, 0],
          [0.085, 0.08],
          [0, 0.1],
        ]),
        tx(c),
        t,
        [0, 0.085, -0.01],
      );
      piece(anneau(0.093, 0.01), cr('#6a3a22'), t, [0, 0.1, -0.01], [1, 1, 1], [PI / 2, 0, 0]);
    },
    casque: (t, c) => piece(DOME, tx(c), t, [0, 0.03, -0.01], [0.13, 0.125, 0.135]),
    chantier(t, c) {
      piece(DOME, tx(c), t, [0, 0.04, -0.01], [0.122, 0.12, 0.128]);
      piece(CYL, tx(c), t, [0, 0.04, 0.0], [0.135, 0.008, 0.15]);
      piece(BOITE, tx(c), t, [0, 0.14, -0.01], [0.025, 0.03, 0.2]);
    },
    casquette(t, c) {
      piece(DOME, tx(c), t, [0, 0.04, -0.01], [0.122, 0.1, 0.125]);
      piece(SPH, tx(c), t, [0, 0.055, 0.1], [0.08, 0.01, 0.065]);
    },
    kepi(t, c) {
      piece(CYL, tx(c), t, [0, 0.1, -0.01], [0.118, 0.07, 0.122]);
      piece(SPH, NOIR, t, [0, 0.07, 0.1], [0.08, 0.01, 0.06], [-0.2, 0, 0]);
      piece(anneau(0.112, 0.008), tx('#d6a645'), t, [0, 0.08, -0.01], [1, 1, 1], [PI / 2, 0, 0]);
    },
    hautDeForme(t, c) {
      piece(CYL, tx(c), t, [0, 0.1, -0.01], [0.16, 0.01, 0.16]);
      piece(CYL, tx(c), t, [0, 0.18, -0.01], [0.085, 0.16, 0.085]);
      piece(CYL, tx('#b2282a'), t, [0, 0.12, -0.01], [0.087, 0.025, 0.087]);
    },
    beret: (t, c) => piece(SPH, tx(c), t, [0.02, 0.09, -0.01], [0.12, 0.04, 0.12], [0, 0, -0.2]),
    bandeau: (t, c) => piece(anneau(0.106, 0.014), tx(c), t, [0, 0.04, -0.01], [1, 1, 1], [PI / 2 - 0.25, 0, 0]),
    // cornette de religieuse : voile noir, bande blanche autour du visage
    cornette(t, c) {
      piece(DOME, tx(c || '#1e1c1e'), t, [0, 0.02, -0.015], [0.13, 0.13, 0.135]);
      piece(BOITE, tx(c || '#1e1c1e'), t, [0, -0.12, -0.1], [0.25, 0.28, 0.04], [0.2, 0, 0]);
      piece(anneau(0.1, 0.02), BLANC, t, [0, 0.0, 0.035], [1, 1.1, 1]);
    },
    coiffeInfirmiere(t, c) {
      piece(BOITE, BLANC, t, [0, 0.1, 0.02], [0.14, 0.045, 0.1], [-0.3, 0, 0]);
      piece(BOITE, tx(c), t, [0, 0.105, 0.072], [0.03, 0.01, 0.004], [-0.3, 0, 0]);
      piece(BOITE, tx(c), t, [0, 0.105, 0.072], [0.01, 0.03, 0.004], [-0.3, 0, 0]);
    },
    // casque de gladiateur à crête
    gladiateur(t, c) {
      piece(DOME, METAL, t, [0, 0.03, -0.01], [0.125, 0.125, 0.13]);
      piece(BOITE, tx(c), t, [0, 0.15, -0.02], [0.02, 0.07, 0.22]);
      piece(BOITE, METAL, t, [0, 0.0, 0.11], [0.02, 0.09, 0.02]);
    },
    // casque rond de videur, avec grille
    videur(t, c) {
      piece(DOME, tx(c), t, [0, 0.025, -0.01], [0.13, 0.13, 0.135]);
      [-0.03, 0, 0.03].forEach(y => piece(BOITE, METAL, t, [0, y - 0.03, 0.12], [0.12, 0.008, 0.01]));
    },
    couronne(t, c) {
      piece(CYL, tx(c), t, [0, 0.11, -0.01], [0.08, 0.04, 0.08]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        piece(CONE, tx(c), t, [Math.cos(a) * 0.075, 0.15, -0.01 + Math.sin(a) * 0.075], [0.015, 0.04, 0.015]);
      }
    },
    aureole: (t, c) => lueur(anneau(0.11, 0.008), c, t, [0, 0.17, -0.04], [1, 1, 1], [PI / 2 - 0.4, 0, 0]),
    // masque de catcheur : toute la tête, yeux cerclés de blanc
    catch(t, c) {
      piece(SPH, tx(c), t, [0, 0.015, -0.005], [0.11, 0.125, 0.115]);
      [-1, 1].forEach(s => piece(SPH, BLANC, t, [s * 0.04, 0.0, 0.1], [0.03, 0.02, 0.012], [0, 0, s * 0.3]));
    },
  };

  // ---------- Visage (repère de la tête ; Y = place des yeux mesurée sur le modèle) ----------
  const VISAGE = {
    barbe: (t, Y, c) => piece(SPH, hc(c), t, [0, Y.y - 0.075, Y.z - 0.045], [0.075, 0.06, 0.05]),
    grandeBarbe: (t, Y, c) => piece(SPH, hc(c), t, [0, Y.y - 0.12, Y.z - 0.035], [0.07, 0.11, 0.05], [0.25, 0, 0]),
    moustache: (t, Y, c) =>
      [-1, 1].forEach(s =>
        piece(SPH, hc(c), t, [s * 0.022, Y.y - 0.05, Y.z - 0.01], [0.028, 0.009, 0.012], [0, 0, s * -0.25]),
      ),
    lunettes(t, Y, c) {
      [-1, 1].forEach(s => piece(anneau(0.017, 0.003), tx(c || '#2a2620'), t, [s * Y.x, Y.y, Y.z + 0.008]));
      piece(BOITE, tx(c || '#2a2620'), t, [0, Y.y, Y.z + 0.008], [Y.x * 2 - 0.034, 0.004, 0.004]);
    },
    // lunettes de mécano relevées sur le front
    lunettesFront(t, Y, c) {
      [-1, 1].forEach(s => {
        piece(
          barreGeo(),
          tx('#3a3430'),
          t,
          [s * 0.035, Y.y + 0.055, Y.z - 0.01],
          [0.022, 0.018, 0.022],
          [PI / 2 - 0.6, 0, 0],
        );
        piece(SPH, tx(c || '#8ec4c8'), t, [s * 0.035, Y.y + 0.064, Y.z + 0.004], [0.018, 0.018, 0.006], [-0.6, 0, 0]);
      });
      piece(anneau(0.106, 0.008), tx('#3a3430'), t, [0, Y.y + 0.05, -0.01], [1, 1, 1], [PI / 2 - 0.5, 0, 0]);
    },
    masqueGaz(t, Y, c) {
      piece(SPH, tx(c || '#3a3c40'), t, [0, Y.y - 0.05, Y.z - 0.02], [0.065, 0.055, 0.05]);
      barre(O.T.metal, t, 'z', [0, Y.y - 0.06, Y.z + 0.035], 0.028, 0.04);
      [-1, 1].forEach(s => piece(SPH, tx('#9ac0a0'), t, [s * Y.x, Y.y, Y.z + 0.004], [0.022, 0.022, 0.008]));
    },
    masqueSoudeur(t, Y, c) {
      piece(BOITE, tx(c || '#2c2a28'), t, [0, Y.y - 0.02, Y.z + 0.01], [0.15, 0.17, 0.03]);
      piece(BOITE, tx('#3a7a50'), t, [0, Y.y + 0.005, Y.z + 0.027], [0.09, 0.03, 0.005]);
    },
    foulardVisage: (t, Y, c) => piece(SPH, tx(c), t, [0, Y.y - 0.06, Y.z - 0.04], [0.098, 0.055, 0.07]),
  };
  const barreGeo = () => CYL;

  // ---------- Accessoires du corps (positions en cm dans le repère de l'os, formes en mètres) ----------
  const CORPS = {
    tablier: (r, c) =>
      piece(BOITE, tx(c), accroche(r, 'Hips', [0, 4, 13]), [0, -0.16, 0], [0.26, 0.36, 0.015], [-0.08, 0, 0]),
    foulard(r, c) {
      const f = accroche(r, 'Neck', [0, 2, 0]);
      piece(anneau(0.065, 0.022), tx(c), f, [0, 0, 0.01], [1, 1, 1], [PI / 2, 0, 0]);
      piece(CONE, tx(c), f, [0, -0.05, 0.08], [0.04, 0.08, 0.015], [PI, 0, 0]);
    },
    col: (r, c) =>
      piece(
        anneau(0.058, 0.012),
        tx(c || '#f1ece0'),
        accroche(r, 'Neck', [0, 1, 1]),
        [0, 0, 0],
        [1, 1, 1],
        [PI / 2, 0, 0],
      ),
    ceinture: (r, c) =>
      piece(anneau(0.15, 0.02), cr(c), accroche(r, 'Hips', [0, 6, 0]), [0, 0, 0], [1, 0.78, 1], [PI / 2, 0, 0]),
    cape: (r, c) =>
      piece(BOITE, tx(c), accroche(r, 'Spine2', [0, 8, -12]), [0, -0.3, 0], [0.4, 0.66, 0.02], [0.1, 0, 0]),
    manteau(r, c) {
      // pans du manteau long qui tombent derrière les jambes
      const h = accroche(r, 'Hips', [0, 0, -8]);
      piece(BOITE, tx(c), h, [0, -0.3, 0], [0.36, 0.6, 0.02], [0.08, 0, 0]);
    },
    croix(r, c) {
      const p = accroche(r, 'Spine2', [0, 2, 13]);
      piece(BOITE, tx(c), p, [0, 0, 0], [0.025, 0.09, 0.01]);
      piece(BOITE, tx(c), p, [0, 0.015, 0], [0.06, 0.022, 0.01]);
    },
    bretelles(r, c) {
      const p = accroche(r, 'Spine2', [0, -4, 0]);
      [-1, 1].forEach(s => piece(BOITE, tx(c), p, [s * 0.07, 0, 0.115], [0.035, 0.3, 0.012]));
      piece(BOITE, tx(c), accroche(r, 'Spine', [0, 0, 11]), [0, 0, 0], [0.24, 0.16, 0.015]);
    },
    sacDos(r, c) {
      const p = accroche(r, 'Spine2', [0, -4, -14]);
      piece(BOITE, cr(c), p, [0, 0, 0], [0.26, 0.32, 0.12]);
      piece(BOITE, cr(eclaircir(c, -0.2)), p, [0, -0.06, -0.065], [0.18, 0.12, 0.03]);
    },
    sacoche: (r, c) => piece(BOITE, cr(c), accroche(r, 'Hips', [15, -6, 2]), [0, 0, 0], [0.05, 0.14, 0.16]),
    plastron(r, c) {
      const p = accroche(r, 'Spine2', [0, -2, 0]);
      piece(BOITE, cr(c), p, [0, 0, 0.1], [0.32, 0.3, 0.05]);
      [-1, 1].forEach(s =>
        piece(
          SPH,
          METAL,
          accroche(r, s < 0 ? 'LeftShoulder' : 'RightShoulder', [0, 12, 0]),
          [0, 0, 0],
          [0.075, 0.06, 0.08],
        ),
      );
    },
    brassard: (r, c) =>
      piece(anneau(0.05, 0.016), tx(c), accroche(r, 'LeftArm', [0, 14, 0]), [0, 0, 0], [1, 1, 1], [PI / 2, 0, 0]),
    gants: (r, c) =>
      ['LeftHand', 'RightHand'].forEach(n =>
        piece(SPH, cr(c), accroche(r, n, [0, 4, 0]), [0, 0, 0], [0.045, 0.06, 0.04]),
      ),
    rayures(r, c) {
      // maillot rayé : anneaux autour du torse
      [0, 9, 18].forEach(y =>
        piece(
          anneau(0.15, 0.022),
          tx(c),
          accroche(r, 'Spine1', [0, y - 6, 1]),
          [0, 0, 0],
          [1, 0.72, 1],
          [PI / 2, 0, 0],
        ),
      );
    },
    reservoirs(r, c) {
      const p = accroche(r, 'Spine2', [0, -6, -16]);
      [-1, 1].forEach(s => barre(tx(c), p, 'y', [s * 0.065, 0, 0], 0.06, 0.38));
    },
    epaulettes: (r, c) =>
      ['LeftShoulder', 'RightShoulder'].forEach(n =>
        piece(BOITE, tx(c), accroche(r, n, [0, 14, 0]), [0, 0, 0], [0.09, 0.02, 0.1]),
      ),
    cravate: (r, c) => piece(BOITE, tx(c), accroche(r, 'Spine2', [0, 0, 13]), [0, 0, 0], [0.035, 0.2, 0.01]),
    sifflet(r, c) {
      const p = accroche(r, 'Neck', [0, -6, 9]);
      barre(METAL, p, 'z', [0, -0.08, 0.02], 0.012, 0.035);
    },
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
    collants: () => {},
  };

  // ---------- Armes et outils (repère du poing droit : X traverse le poing, Y vers l'avant) ----------
  // relevé sur les animations : dans la main droite, l'avant du personnage est l'axe Y et le haut l'axe X
  const POING = [0, 8, 2];
  const ARMES = {
    pistolet(m) {
      piece(BOITE, BOIS_FONCE, m, [-0.04, 0, 0], [0.09, 0.03, 0.026], [0, 0, -0.25]);
      barre(METAL, m, 'y', [0.025, 0.09, 0], 0.012, 0.2);
      barre(METAL, m, 'y', [0.022, 0.015, 0], 0.024, 0.045);
    },
    fusil(m) {
      piece(BOITE, BOIS, m, [0, -0.2, 0], [0.06, 0.32, 0.035]);
      barre(METAL, m, 'y', [0.03, 0.25, 0], 0.012, 0.6);
      piece(BOITE, BOIS, m, [0.012, 0.2, 0], [0.03, 0.18, 0.03]);
    },
    sniper(m) {
      ARMES.fusil(m);
      barre(METAL, m, 'y', [0.03, 0.62, 0], 0.01, 0.2);
      barre(NOIR, m, 'y', [0.08, 0.05, 0], 0.022, 0.22);
    },
    pompe(m) {
      piece(BOITE, BOIS_FONCE, m, [0, -0.2, 0], [0.06, 0.32, 0.04]);
      barre(METAL, m, 'y', [0.035, 0.22, 0], 0.02, 0.55);
      barre(BOIS_FONCE, m, 'y', [0.012, 0.25, 0], 0.024, 0.14);
    },
    arbalete(m) {
      piece(BOITE, BOIS, m, [0, 0.05, 0], [0.04, 0.6, 0.04]);
      // branches de l'arc en travers, courbées vers l'arrière, et la corde tendue
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const z = (i / 12 - 0.5) * 0.6;
        pts.push(new THREE.Vector3(0.02, 0.33 - z * z * 0.6, z));
      }
      piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 6), BOIS_FONCE, m);
      piece(BOITE, tx('#e8e0cc'), m, [0.02, 0.27, 0], [0.004, 0.004, 0.58]);
    },
    lanceFlammes(m) {
      piece(BOITE, tx('#5a5e64'), m, [0, -0.1, 0], [0.07, 0.25, 0.05]);
      barre(METAL, m, 'y', [0.02, 0.25, 0], 0.022, 0.5);
      lueur(CONE, '#ffb040', m, [0.02, 0.56, 0], [0.04, 0.12, 0.04], [PI, 0, 0]);
    },
    bazooka(m) {
      barre(tx('#3a4428'), m, 'y', [0.09, 0.05, 0], 0.055, 0.95);
      piece(anneau(0.056, 0.01), METAL, m, [0.09, -0.2, 0], [1, 1, 1], [PI / 2, 0, 0]);
      piece(
        tour([
          [0.055, 0],
          [0.075, 0.08],
          [0, 0.08],
        ]),
        METAL,
        m,
        [0.09, 0.52, 0],
      );
      piece(BOITE, NOIR, m, [0.0, 0.08, 0], [0.09, 0.03, 0.03]);
    },
    cloueur(m) {
      piece(BOITE, tx('#c86a2a'), m, [0.04, 0.08, 0], [0.09, 0.22, 0.06]);
      piece(BOITE, NOIR, m, [-0.03, 0, 0], [0.09, 0.035, 0.03]);
      barre(METAL, m, 'y', [0.04, 0.22, 0], 0.012, 0.06);
    },
    torche(m) {
      barre(BOIS, m, 'x', [0.1, 0, 0], 0.015, 0.3);
      lueur(CONE, '#ff8a2a', m, [0.3, 0, 0], [0.04, 0.12, 0.04], [0, 0, -PI / 2]);
      lueur(SPH, '#ffe08a', m, [0.27, 0, 0], [0.025, 0.025, 0.025]);
    },
    bouteille(m) {
      barre(tx('#3a6a3a'), m, 'x', [0.05, 0, 0], 0.03, 0.12);
      barre(tx('#3a6a3a'), m, 'x', [0.14, 0, 0], 0.012, 0.07);
      lueur(CONE, '#ffb040', m, [0.2, 0, 0], [0.015, 0.05, 0.015], [0, 0, -PI / 2]);
    },
    couteaux(m) {
      [-0.5, 0, 0.5].forEach(a => {
        const g = G();
        g.rotation.x = a;
        m.add(g);
        piece(BOITE, METAL, g, [0, 0.12, 0], [0.006, 0.16, 0.025]);
        piece(BOITE, NOIR, g, [0, 0.02, 0], [0.012, 0.05, 0.02]);
      });
    },
    fouet(m) {
      barre(cr('#3a2618'), m, 'y', [0, 0.07, 0], 0.014, 0.18);
      const pts = [];
      for (let i = 0; i <= 20; i++)
        pts.push(
          new THREE.Vector3(
            Math.sin(i * 0.5) * 0.08 * (i / 20),
            -i * 0.025,
            0.16 + Math.cos(i * 0.5) * 0.08 * (i / 20),
          ),
        );
      piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.006, 6), cr('#3a2618'), m);
    },
    lasso(m) {
      piece(anneau(0.12, 0.008), tx('#c8a060'), m, [-0.05, 0.05, 0], [1, 1, 1], [0, PI / 2, 0]);
      piece(anneau(0.1, 0.008), tx('#c8a060'), m, [-0.06, 0.05, 0.02], [1, 1, 1], [0, PI / 2, 0.3]);
    },
    megaphone(m) {
      piece(
        tour([
          [0.02, 0],
          [0.03, 0.06],
          [0.08, 0.2],
          [0, 0.2],
        ]),
        tx('#e8e2d6'),
        m,
        [0.03, 0.04, 0],
      );
      piece(BOITE, NOIR, m, [-0.03, 0.03, 0], [0.08, 0.03, 0.025]);
    },
    lanterne(m) {
      piece(anneau(0.035, 0.006), METAL, m, [-0.03, 0, 0], [1, 1, 1], [0, PI / 2, 0]);
      piece(BOITE, NOIR, m, [-0.08, 0, 0], [0.02, 0.11, 0.11]);
      piece(BOITE, NOIR, m, [-0.24, 0, 0], [0.02, 0.11, 0.11]);
      lueur(BOITE, '#ffd27a', m, [-0.16, 0, 0], [0.14, 0.085, 0.085]);
    },
    // outils et armes tenus par le manche (le manche suit l'axe X du poing)
    hache(m) {
      barre(BOIS, m, 'x', [0.15, 0, 0], 0.016, 0.7);
      piece(BOITE, METAL, m, [0.44, 0.06, 0], [0.12, 0.12, 0.016]);
    },
    couperet(m) {
      barre(BOIS_FONCE, m, 'x', [0.02, 0, 0], 0.016, 0.14);
      piece(BOITE, METAL, m, [0.18, 0.06, 0], [0.2, 0.13, 0.01]);
    },
    baton: m => barre(BOIS, m, 'x', [0.15, 0, 0], 0.02, 1.4),
    crosse(m) {
      barre(tx('#c8a645'), m, 'x', [0.25, 0, 0], 0.016, 1.3);
      piece(anneau(0.07, 0.016), tx('#c8a645'), m, [0.93, 0.05, 0], [1, 1, 1], [0, 0, 0]);
    },
    batonCrane(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.018, 1.1);
      piece(SPH, BLANC, m, [0.8, 0, 0], [0.06, 0.07, 0.055]);
      [-1, 1].forEach(s => piece(SPH, NOIR, m, [0.81, 0.04, s * 0.02], [0.015, 0.015, 0.015]));
    },
    haltere(m) {
      barre(METAL, m, 'z', [0, 0, 0], 0.016, 0.7);
      [-1, 1].forEach(s => piece(SPH, NOIR, m, [0, 0, s * 0.36], [0.11, 0.11, 0.11]));
    },
    fourche(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.016, 1.3);
      piece(BOITE, METAL, m, [0.86, 0, 0], [0.02, 0.16, 0.02]);
      [-0.07, 0, 0.07].forEach(y => barre(METAL, m, 'x', [0.95, y, 0], 0.007, 0.18));
    },
    katana(m) {
      barre(NOIR, m, 'x', [0.03, 0, 0], 0.015, 0.22);
      piece(CYL, tx('#c8a645'), m, [0.15, 0, 0], [0.04, 0.01, 0.04], [0, 0, PI / 2]);
      piece(BOITE, METAL, m, [0.5, 0.01, 0], [0.7, 0.03, 0.006], [0, 0, 0.05]);
    },
    epee(m) {
      barre(cr('#3a2618'), m, 'x', [0.03, 0, 0], 0.016, 0.14);
      piece(BOITE, METAL, m, [0.11, 0, 0], [0.02, 0.02, 0.15]);
      piece(BOITE, METAL, m, [0.38, 0, 0], [0.5, 0.045, 0.008]);
    },
    maillet(m) {
      barre(BOIS, m, 'x', [0.2, 0, 0], 0.016, 0.8);
      barre(tx('#c8a645'), m, 'y', [0.6, 0, 0], 0.06, 0.22);
    },
    matraque: m => barre(NOIR, m, 'x', [0.15, 0, 0], 0.02, 0.5),
    batte: m =>
      piece(
        tour([
          [0.015, -0.1],
          [0.018, 0.2],
          [0.035, 0.55],
          [0.03, 0.6],
          [0, 0.6],
        ]),
        BOIS,
        m,
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, -PI / 2],
      ),
    pogo(m) {
      barre(tx('#c83a2a'), m, 'x', [-0.3, 0, 0], 0.02, 1.0);
      barre(NOIR, m, 'z', [0.0, 0, 0], 0.012, 0.3);
      piece(BOITE, tx('#e8e2d6'), m, [-0.72, 0, 0], [0.02, 0.1, 0.2]);
    },
    cle(m) {
      barre(METAL, m, 'y', [0, 0.1, 0], 0.014, 0.3);
      piece(BOITE, METAL, m, [0, 0.27, 0], [0.025, 0.05, 0.08]);
    },
    grandeCle(m) {
      barre(METAL, m, 'x', [0.2, 0, 0], 0.022, 0.7);
      piece(BOITE, METAL, m, [0.56, 0, 0], [0.06, 0.16, 0.04]);
    },
    levier(m) {
      barre(tx('#b8402a'), m, 'x', [0.15, 0, 0], 0.02, 0.8);
      piece(SPH, NOIR, m, [-0.25, 0, 0], [0.035, 0.035, 0.035]);
    },
    trousse(m) {
      piece(BOITE, BLANC, m, [-0.1, 0.02, 0], [0.12, 0.18, 0.08]);
      piece(BOITE, tx('#3a8a4a'), m, [-0.1, 0.02, 0.042], [0.03, 0.08, 0.004]);
      piece(BOITE, tx('#3a8a4a'), m, [-0.1, 0.02, 0.042], [0.08, 0.03, 0.004]);
    },
    seringue(m) {
      barre(tx('#cfe8e0'), m, 'y', [0, 0.08, 0], 0.016, 0.12);
      barre(METAL, m, 'y', [0, 0.17, 0], 0.003, 0.06);
    },
    fiole(m) {
      piece(SPH, tx('#9ae0a0'), m, [0.03, 0.04, 0], [0.04, 0.04, 0.04]);
      barre(tx('#cfe8e0'), m, 'x', [0.08, 0.04, 0], 0.012, 0.05);
      lueur(SPH, '#b8ff8a', m, [0.03, 0.04, 0], [0.02, 0.02, 0.02]);
    },
    perceuse(m) {
      piece(BOITE, tx('#3a7a3a'), m, [0.04, 0.05, 0], [0.07, 0.17, 0.05]);
      piece(BOITE, NOIR, m, [-0.03, 0, 0], [0.09, 0.035, 0.03]);
      barre(METAL, m, 'y', [0.04, 0.17, 0], 0.006, 0.08);
    },
    chalumeau(m) {
      barre(METAL, m, 'y', [0, 0.1, 0], 0.016, 0.24);
      lueur(CONE, '#9effa0', m, [0, 0.28, 0], [0.025, 0.1, 0.025]);
    },
    pinces(m) {
      [-1, 1].forEach(s => barre(tx('#c83a2a'), m, 'y', [0, 0.08, s * 0.012], 0.008, 0.14));
      barre(METAL, m, 'y', [0, 0.17, 0], 0.008, 0.05);
      lueur(SPH, '#d8ff6a', m, [0, 0.21, 0], [0.02, 0.02, 0.02]);
    },
    rouleau(m) {
      piece(anneau(0.06, 0.03), tx('#d8d2b8'), m, [0, 0.08, 0], [1, 1, 1], [0, PI / 2, 0]);
    },
    taser(m) {
      ARMES.pistolet(m);
      lueur(SPH, '#c8ff6a', m, [0.025, 0.2, 0], [0.025, 0.025, 0.025]);
    },
    porte: () => {},
    poings: () => {},
  };
  // objets tenus dans la main gauche (même repère, côté gauche)
  const GAUCHE = {
    arc(m) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16 - 0.5) * 1.6;
        pts.push(new THREE.Vector3(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.12 + 0.12));
      }
      piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.013, 6), BOIS_FONCE, m);
      piece(BOITE, tx('#e8e0cc'), m, [0, 0, 0.1], [0.72, 0.003, 0.003]);
    },
    bouclier(m, c) {
      piece(CYL, tx(c), m, [0, 0, 0], [0.22, 0.03, 0.22], [0, 0, PI / 2]);
      piece(SPH, METAL, m, [-0.02, 0, 0], [0.05, 0.05, 0.05]);
      piece(anneau(0.2, 0.012), METAL, m, [-0.015, 0, 0], [1, 1, 1], [0, PI / 2, 0]);
    },
    pistolet: m => ARMES.pistolet(m),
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
  // façon de tenir chaque arme
  const PRISE = {
    fusil: 'fusil',
    sniper: 'fusil',
    pompe: 'fusil',
    arbalete: 'fusil',
    lanceFlammes: 'fusil',
    bazooka: 'fusil',
    cloueur: 'fusil',
    hache: 'melee',
    couperet: 'melee',
    baton: 'melee',
    crosse: 'melee',
    batonCrane: 'melee',
    haltere: 'melee',
    fourche: 'melee',
    katana: 'melee',
    epee: 'melee',
    maillet: 'melee',
    matraque: 'melee',
    batte: 'melee',
    pogo: 'melee',
    grandeCle: 'melee',
    levier: 'melee',
    porte: 'melee',
    poings: 'melee',
  };

  // ---------- Peau ----------
  const PEAU = {
    claire: '#e2aa84',
    rose: '#e4a28a',
    mate: '#c08458',
    bronzee: '#a86c44',
    foncee: '#7a4a30',
    agee: '#d8ae94',
  };

  // ---------- Le roster : chaque survivant du jeu ----------
  // h haut, b bras, ab avant-bras, bs bassin, c cuisses, j jambes, p pieds ; coif, chap, vis, corps, arme, gauche
  const S = (id, nom, cat, o) => Object.assign({ id, nom, cat }, o);
  const ROSTER = [
    // --- tireurs ---
    S('gun', 'Miss One-Colt', 'Tireuse', {
      peau: 'claire',
      h: '#c8642e',
      ab: 'peau',
      c: '#3c4a6a',
      p: '#3a2618',
      coif: ['tresses', '#b8502a'],
      chap: ['cowboy', '#7a4a2a'],
      corps: [
        ['foulard', '#b2282a'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'pistolet',
      texte: 'Cow-girl de la fête foraine : un vieux revolver, et elle ne rate presque jamais.',
    }),
    S('twocolts', 'Miss Two-Colts', 'Tireuse', {
      peau: 'claire',
      h: '#8a2a22',
      ab: 'peau',
      c: '#2a2a36',
      p: '#1e1814',
      coif: ['tresses', '#b8502a'],
      chap: ['cowboy', '#2a2220'],
      corps: [
        ['foulard', '#e8c060'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'pistolet',
      gauche: 'pistolet',
      texte: 'La même, en deux fois plus dangereuse : un revolver dans chaque main.',
    }),
    S('snp', 'La Biathlète', 'Tireuse', {
      peau: 'claire',
      h: '#c8b890',
      c: '#8a8a6a',
      p: '#3a3a3a',
      coif: ['queue', '#e6c45a'],
      chap: ['bandeau', '#e8e2d6'],
      corps: [['gants', '#3a3a3a']],
      arme: 'sniper',
      texte: 'Ancienne championne de biathlon : allongée, elle tire de très loin.',
    }),
    S('sht', 'Calibre 12', 'Tireur', {
      peau: 'mate',
      h: '#2e2c2a',
      b: '#4a4a3a',
      c: '#4a4632',
      p: '#1e1814',
      coif: ['court', '#2a1e14'],
      vis: [['barbe', '#2a1e14']],
      corps: [
        ['brassard', '#d8782a'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'pompe',
      ventre: [1.08, 1.05],
      epaules: [1.12, 1.05],
      texte: 'Barbu taciturne au fusil à pompe : de près, rien ne passe.',
    }),
    S('xbow', 'Arbalète de camp', 'Tireuse', {
      peau: 'claire',
      h: '#d8782a',
      ab: 'peau',
      c: '#2a2622',
      j: 'peau',
      p: '#2a2220',
      peauNue: ['jambes'],
      coif: ['long', '#2a1e18'],
      chap: ['scout', '#7a5a3a'],
      corps: [['foulard', '#b2282a']],
      arme: 'arbalete',
      texte: 'Monitrice de colonie de vacances, arbalète au poing.',
    }),
    S('flame', 'Cracheur de feu', 'Tireur', {
      peau: 'bronzee',
      h: 'peau',
      c: '#26221e',
      p: '#1e1814',
      peauNue: ['haut', 'bras', 'avantBras'],
      coif: ['crete', '#1e1814'],
      corps: [['ceinture', '#5a3a22']],
      arme: 'torche',
      ventre: [0.95, 0.95],
      texte: 'Artiste de cirque torse nu : il souffle le feu sur la horde.',
    }),
    S('molo', 'La Barmaid', 'Tireuse', {
      peau: 'claire',
      h: '#26221e',
      ab: 'peau',
      b: 'peau',
      c: '#2e2a26',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['herisse', '#c8502a'],
      corps: [['tablier', '#e8e2d6']],
      arme: 'bouteille',
      texte: 'Elle lance ses cocktails enflammés comme elle servait les clients.',
    }),
    S('swat', 'Lanceuse de couteaux', 'Tireuse', {
      peau: 'claire',
      h: '#c8642e',
      b: 'peau',
      ab: 'peau',
      c: '#2a2220',
      j: '#3a3230',
      p: '#3a2618',
      peauNue: ['bras', 'avantBras'],
      coif: ['queue', '#c8502a'],
      corps: [['ceinture', '#2a2220']],
      arme: 'couteaux',
      texte: 'Numéro de foire : trois lames en éventail, lancées sans regarder.',
    }),
    S('hunter', 'Écureuil-Vif', 'Tireur', {
      taille: 0.85,
      tete: 1.1,
      peau: 'claire',
      h: '#d8782a',
      c: '#5a4a32',
      j: 'peau',
      p: '#3a2618',
      peauNue: ['jambes'],
      coif: ['herisse', '#8a4a22'],
      chap: ['casquette', '#3a5a2a'],
      corps: [['sacoche', '#7a5a3a']],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Le gamin du camp, vif comme un écureuil, toujours un arc à la main.',
    }),
    S('doc', 'Sœur Pistole', 'Tireuse', {
      peau: 'agee',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      chap: ['cornette'],
      vis: [['lunettes']],
      corps: [
        ['tablier', '#f1ece0'],
        ['croix', '#c8a645'],
      ],
      arme: 'pistolet',
      texte: 'Vieille religieuse au pistolet : elle bénit, puis elle tire.',
    }),
    S('nailer', 'La Couvreuse', 'Tireuse', {
      peau: 'claire',
      h: '#4a6a9a',
      c: '#4a6a9a',
      p: '#5a3a22',
      coif: ['tresses', '#3a2a1e'],
      chap: ['chantier', '#e8822a'],
      corps: [
        ['bretelles', '#3a5a8a'],
        ['gants', '#7a5a3a'],
      ],
      arme: 'cloueur',
      texte: 'Couvreuse sur les toits : son cloueur pneumatique crible la horde.',
    }),
    S('ranger', 'Papy Ball-trap', 'Tireur', {
      peau: 'agee',
      h: '#d8782a',
      c: '#3a3630',
      j: '#3a3630',
      p: '#e6c4ac',
      coif: ['couronne', '#e8e4dc'],
      vis: [['moustache', '#e8e4dc']],
      arme: 'fusil',
      ventre: [1.1, 1.05],
      texte: 'Retraité du ball-trap : il tire depuis sa chaise pliante, en sandales.',
    }),
    S('chief_police', 'La Dompteuse', 'Cheffe', {
      peau: 'claire',
      h: '#c83a2a',
      bs: '#c83a2a',
      b: 'peau',
      ab: 'peau',
      c: 'peau',
      j: '#1e1814',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras', 'cuisses'],
      coif: ['long', '#1e1814'],
      corps: [['ceinture', '#c8a645']],
      arme: 'fouet',
      texte: 'Dompteuse de tigres : son fouet claque et la horde recule.',
    }),
    S('chief_trap', 'Akela', 'Chef', {
      peau: 'agee',
      h: '#c8b890',
      c: '#8a7a52',
      j: 'peau',
      p: '#3a2618',
      peauNue: ['jambes'],
      coif: ['court', '#d8d4cc'],
      chap: ['scout', '#8a6a42'],
      vis: [['grandeBarbe', '#e8e4dc']],
      corps: [
        ['foulard', '#d8782a'],
        ['sacoche', '#5a3a22'],
      ],
      gauche: 'arc',
      arme: 'aucune',
      texte: 'Le vieux chef scout : il pose les pièges et tire à l’arc.',
    }),
    S('rocket', 'Bazooka', 'Tireur', {
      peau: 'mate',
      h: '#5a6a42',
      c: '#4e5a3a',
      p: '#2a2220',
      chap: ['casque', '#4e5a3a'],
      corps: [
        ['ceinture', '#3a3a2a'],
        ['sacDos', '#5a5a3a'],
      ],
      arme: 'bazooka',
      epaules: [1.1, 1.05],
      texte: 'Ancien artificier : un tube sur l’épaule, et un trou dans la horde.',
    }),
    S('v_sniper', 'L’Œil des secours', 'Tireur', {
      peau: 'mate',
      h: '#c8642e',
      c: '#5a5a42',
      p: '#2a2220',
      chap: ['casque', '#5a5a42'],
      vis: [['foulardVisage', '#b2282a']],
      corps: [['sacDos', '#5a5a3a']],
      arme: 'sniper',
      texte: 'Tireur d’élite des secours : il veille depuis les toits.',
    }),
    S('heavyflame', 'Le Géant de feu', 'Tireur', {
      taille: 1.2,
      peau: 'bronzee',
      h: '#26221e',
      c: '#2a2622',
      p: '#1e1814',
      coif: ['herisse', '#1e1814'],
      corps: [
        ['reservoirs', '#8a3a2a'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'lanceFlammes',
      epaules: [1.15, 1.08],
      texte: 'Perché sur ses échasses, il arrose la horde au lance-flammes.',
    }),
    S('chief_rail', 'Monsieur Terminus', 'Chef', {
      peau: 'agee',
      h: '#26262e',
      c: '#26262e',
      p: '#1e1814',
      coif: ['court', '#8a8a86'],
      chap: ['kepi', '#26262e'],
      vis: [['moustache', '#d8d4cc']],
      corps: [
        ['manteau', '#26262e'],
        ['cravate', '#b2282a'],
      ],
      arme: 'lanterne',
      texte: 'Chef de gare de la ligne fantôme, lanterne levée.',
    }),
    S('hirond', 'L’Hirondelle des wagons', 'Tireuse', {
      peau: 'mate',
      h: '#d8782a',
      c: '#c8642e',
      p: '#2a2220',
      coif: ['queue', '#2a1e18'],
      chap: ['casquette', '#26221e'],
      corps: [['ceinture', '#3a2618']],
      arme: 'fusil',
      texte: 'Elle saute de wagon en wagon, carabine à la main.',
    }),
    S('veuve', 'La Veuve du Tunnel', 'Tireuse', {
      peau: 'claire',
      h: '#d8c8a8',
      c: '#7a6a4a',
      j: 'peau',
      p: '#3a2618',
      peauNue: ['jambes'],
      coif: ['couettes', '#1e1814'],
      chap: ['scout', '#c8b890'],
      corps: [['foulard', '#b2282a']],
      arme: 'arbalete',
      texte: 'Elle guette à la sortie du tunnel, arbalète armée.',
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
      h: '#c8642e',
      c: '#3a3630',
      p: '#2a2220',
      coif: ['court', '#3a2a1e'],
      chap: ['cowboy', '#5a3a22'],
      vis: [['barbe', '#3a2a1e']],
      corps: [['tablier', '#e8e2d6']],
      arme: 'hache',
      ventre: [1.05, 1.05],
      epaules: [1.12, 1.05],
      texte: 'Bûcheron costaud : chaque coup de hache fend un zombie.',
    }),
    S('cop', 'L’Hercule', 'Mêlée', {
      peau: 'rose',
      h: '#e8e2d6',
      b: 'peau',
      ab: 'peau',
      c: '#c83a2a',
      j: '#e8e2d6',
      p: '#1e1814',
      peauNue: ['bras', 'avantBras'],
      coif: ['chauve'],
      vis: [['moustache', '#1e1814']],
      corps: [
        ['rayures', '#c83a2a'],
        ['ceinture', '#c8a645'],
      ],
      arme: 'haltere',
      ventre: [1.1, 1.05],
      epaules: [1.3, 1.1],
      texte: 'Hercule de foire : il assomme la horde avec son haltère.',
    }),
    S('butch', 'Gros Couperet', 'Mêlée', {
      peau: 'rose',
      h: '#c8642e',
      c: '#3a3630',
      p: '#2a2220',
      coif: ['court', '#3a2a1e'],
      chap: ['cowboy', '#3a2a1e'],
      corps: [['tablier', '#8a5a32']],
      arme: 'couperet',
      ventre: [1.25, 1.15],
      epaules: [1.15, 1.05],
      texte: 'Le boucher du village, tablier taché, couperet en main.',
    }),
    S('monk', 'Le Moine voisin', 'Mêlée', {
      peau: 'mate',
      h: '#b8302a',
      c: '#b8302a',
      j: '#b8302a',
      p: '#8a5a32',
      coif: ['chauve'],
      corps: [['ceinture', '#d8a645']],
      arme: 'baton',
      texte: 'Moine des arts martiaux : son bâton tourne comme une hélice.',
    }),
    S('riot', 'Videur du chapiteau', 'Mêlée', {
      peau: 'rose',
      h: '#e8e2d6',
      c: '#2a2a36',
      p: '#1e1814',
      chap: ['videur', '#c83a2a'],
      corps: [['rayures', '#c83a2a']],
      arme: 'matraque',
      gauche: 'bouclier',
      couleurGauche: '#c83a2a',
      ventre: [1.1, 1.05],
      epaules: [1.25, 1.1],
      texte: 'Videur du cirque : bouclier rond et matraque, personne ne passe.',
    }),
    S('pitch', 'Clown de rodéo', 'Mêlée', {
      peau: 'claire',
      h: '#e8e2d6',
      c: '#c83a2a',
      p: '#2a2220',
      coif: ['herisse', '#c83a2a'],
      chap: ['cowboy', '#8a5a32'],
      corps: [['bretelles', '#c83a2a']],
      arme: 'fourche',
      texte: 'Clown de rodéo, fourche à foin en main.',
    }),
    S('amb', 'Sœur Mêlée', 'Mêlée', {
      peau: 'claire',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      chap: ['cornette'],
      corps: [['tablier', '#f1ece0']],
      arme: 'batte',
      texte: 'Religieuse bagarreuse : elle frappe pour le salut des âmes.',
    }),
    S('orderly', 'Frère Carillon', 'Mêlée', {
      peau: 'agee',
      h: '#3a7a4a',
      c: '#3a7a4a',
      j: '#3a7a4a',
      p: '#5a3a22',
      coif: ['couronne', '#e8e4dc'],
      vis: [['grandeBarbe', '#e8e4dc']],
      corps: [['ceinture', '#e8e2d6']],
      arme: 'maillet',
      texte: 'Sonneur de cloches : son maillet résonne sur les crânes.',
    }),
    S('chief_farm', 'La Reine du rodéo', 'Cheffe', {
      peau: 'claire',
      h: '#f1ece0',
      c: '#e8e2d6',
      p: '#c84a7a',
      coif: ['long', '#e6c45a'],
      chap: ['cowboy', '#e2508a'],
      corps: [
        ['foulard', '#c83a2a'],
        ['ceinture', '#5a3a22'],
      ],
      arme: 'lasso',
      texte: 'Reine du rodéo, montée sur un taureau, lasso au vent.',
    }),
    S('handler', 'Madame Pompon', 'Mêlée', {
      peau: 'claire',
      h: '#c83a2a',
      c: '#1e1814',
      j: '#c83a2a',
      p: '#1e1814',
      coif: ['chignon', '#1e1814'],
      chap: ['hautDeForme', '#1e1814'],
      corps: [
        ['epaulettes', '#c8a645'],
        ['jupe', '#1e1814'],
      ],
      arme: 'fouet',
      texte: 'Dresseuse de caniches roses, aussi féroces que bien coiffés.',
    }),
    S('assassin', 'Le Samouraï', 'Mêlée', {
      peau: 'mate',
      h: '#e8e2d6',
      b: '#d8782a',
      c: '#d8782a',
      p: '#2a2220',
      coif: ['queue', '#1e1814'],
      corps: [
        ['ceinture', '#1e1814'],
        ['foulard', '#b2282a'],
      ],
      arme: 'katana',
      texte: 'Un sabre, un geste, un zombie de moins.',
    }),
    S('saint', 'L’Illuminé', 'Mêlée', {
      peau: 'agee',
      h: '#f1ece0',
      c: '#f1ece0',
      j: '#f1ece0',
      p: '#8a5a32',
      coif: ['couronne', '#e8e4dc'],
      chap: ['aureole', '#ffe08a'],
      vis: [['grandeBarbe', '#e8e4dc']],
      corps: [['croix', '#c83a2a']],
      arme: 'baton',
      texte: 'Prophète illuminé : il prêche la fin du monde, bâton levé.',
    }),
    S('rempart', 'Le Rempart du 7 h 12', 'Mêlée', {
      peau: 'mate',
      h: '#c83a2a',
      c: '#3a5a8a',
      p: '#3a2618',
      coif: ['court', '#3a2a1e'],
      chap: ['casquette', '#3a5a8a'],
      vis: [['barbe', '#3a2a1e']],
      corps: [['bretelles', '#3a5a8a']],
      arme: 'porte',
      ventre: [1.15, 1.1],
      epaules: [1.3, 1.1],
      texte: 'Il a arraché la porte du train de 7 h 12 et s’en sert de bouclier.',
    }),
    S('skater', 'Skateur à clé', 'Mêlée', {
      peau: 'claire',
      h: '#3a7a4a',
      c: '#3a4a6a',
      p: '#e8e2d6',
      coif: ['herisse', '#4a9a3a'],
      arme: 'grandeCle',
      texte: 'Il dévale les rampes sur son skate, une clé à molette en main.',
    }),
    S('fauves', 'La Reine des fauves', 'Mêlée', {
      peau: 'claire',
      h: '#d8782a',
      b: 'peau',
      ab: 'peau',
      c: '#c83a2a',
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
      c: '#c83a2a',
      j: '#c83a2a',
      p: '#1e1814',
      peauNue: ['haut', 'bras', 'avantBras'],
      chap: ['catch', '#c83a2a'],
      corps: [['ceinture', '#c8a645']],
      arme: 'poings',
      ventre: [1.15, 1.1],
      epaules: [1.35, 1.15],
      texte: 'Catcheur géant masqué : ses poings suffisent.',
    }),
    S('gladiator', 'Le Gladiateur punk', 'Mêlée', {
      peau: 'claire',
      h: '#5a3a22',
      c: '#c83a2a',
      p: '#2a2220',
      chap: ['gladiateur', '#c83a2a'],
      corps: [['plastron', '#5a3a22']],
      arme: 'epee',
      gauche: 'bouclier',
      couleurGauche: '#8a2a22',
      epaules: [1.12, 1.05],
      texte: 'Punk en armure de récupération : glaive et bouclier.',
    }),
    S('pogo', 'Le Roi du pogo', 'Mêlée', {
      peau: 'claire',
      h: '#e8e2d6',
      c: '#e8e2d6',
      p: '#1e1814',
      coif: ['crete', '#d8782a'],
      chap: ['couronne', '#d8a645'],
      corps: [['ceinture', '#1e1814']],
      arme: 'pogo',
      texte: 'Le roi des concerts punk : il saute, il cogne, il ne s’arrête jamais.',
    }),
    // --- soutien ---
    S('med', 'Sœur Bicyclette', 'Soutien', {
      peau: 'claire',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      chap: ['cornette'],
      corps: [['tablier', '#f1ece0']],
      arme: 'trousse',
      texte: 'Elle pédale de blessé en blessé avec son panier de pansements.',
    }),
    S('mech', 'Mécano stock-car', 'Soutien', {
      peau: 'claire',
      h: '#3a7a3a',
      c: '#3a7a3a',
      p: '#1e1814',
      coif: ['herisse', '#4a9a3a'],
      vis: [['lunettesFront']],
      corps: [['ceinture', '#1e1814']],
      arme: 'cle',
      texte: 'Pilote de stock-car : il répare tout avec sa clé.',
    }),
    S('lead', 'Le Coach', 'Soutien', {
      peau: 'agee',
      h: '#f1ece0',
      c: '#e8e2d6',
      p: '#3a7a3a',
      coif: ['couronne', '#e8e4dc'],
      corps: [['sifflet']],
      arme: 'aucune',
      texte: 'Vieil entraîneur : un coup de sifflet et tout le monde se bat mieux.',
    }),
    S('pharma', 'Sœur Alambic', 'Soutien', {
      peau: 'claire',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      coif: ['carre', '#1e1814'],
      corps: [['tablier', '#f1ece0']],
      arme: 'fiole',
      texte: 'Elle distille des remèdes douteux mais efficaces.',
    }),
    S('priest', 'L’Exorciste', 'Soutien', {
      peau: 'agee',
      h: '#1e1c1e',
      c: '#1e1c1e',
      p: '#1e1814',
      coif: ['court', '#b8b4ac'],
      corps: [['col'], ['croix', '#c8a645']],
      arme: 'crosse',
      texte: 'Prêtre exorciste : il asperge d’eau bénite et rassure le camp.',
    }),
    S('carp', 'Bricoleur du dimanche', 'Soutien', {
      peau: 'rose',
      h: '#e8d8b0',
      c: '#c8b088',
      j: '#f1ece0',
      p: '#8a5a32',
      coif: ['couronne', '#5a4a3a'],
      vis: [['moustache', '#3a2a1e']],
      arme: 'perceuse',
      ventre: [1.3, 1.2],
      texte: 'En sandales et chaussettes, il répare les barricades.',
    }),
    S('chief_care', 'La Mère Abbesse', 'Cheffe', {
      peau: 'claire',
      h: '#e8e2d6',
      c: '#e8e2d6',
      p: '#1e1814',
      chap: ['cornette'],
      corps: [
        ['cape', '#1e1c1e'],
        ['croix', '#c8a645'],
      ],
      arme: 'crosse',
      texte: 'Elle dirige le dortoir des sœurs d’une main de fer.',
    }),
    S('chief_tech', 'Le Roi de la casse', 'Chef', {
      peau: 'claire',
      h: '#e8e2d6',
      c: '#d8d0b8',
      p: '#1e1814',
      coif: ['herisse', '#e8e4dc'],
      corps: [
        ['gants', '#3a7a3a'],
        ['ceinture', '#1e1814'],
      ],
      arme: 'grandeCle',
      texte: 'Il règne sur la casse et transforme les épaves en défenses.',
    }),
    S('chief_comm', 'La Présidente', 'Cheffe', {
      peau: 'claire',
      h: '#e2708a',
      c: '#e2708a',
      j: 'peau',
      p: '#3a7a3a',
      peauNue: ['jambes'],
      coif: ['chignon', '#1e1814'],
      corps: [['jupe', '#e2708a']],
      arme: 'megaphone',
      texte: 'Présidente du comité des fêtes : au mégaphone, elle organise la défense.',
    }),
    S('welder', 'Soudeuse masquée', 'Soutien', {
      peau: 'claire',
      h: '#d8d0b8',
      c: '#c8c0a8',
      p: '#1e1814',
      coif: ['herisse', '#2a3a1e'],
      vis: [['masqueGaz']],
      corps: [
        ['gants', '#5a3a22'],
        ['ceinture', '#3a2618'],
      ],
      arme: 'chalumeau',
      texte: 'Masque à gaz et chalumeau : elle soude les barricades en pleine nuit.',
    }),
    S('fieldnurse', 'L’Infirmière', 'Soutien', {
      peau: 'mate',
      h: '#f1ece0',
      c: '#3a7a4a',
      p: '#1e1814',
      coif: ['carre', '#1e1814'],
      chap: ['coiffeInfirmiere', '#3a8a4a'],
      corps: [['ceinture', '#1e1814']],
      arme: 'seringue',
      texte: 'Infirmière de campagne : une piqûre et on retourne au combat.',
    }),
    S('genmech', 'Professeur Volts', 'Soutien', {
      peau: 'claire',
      h: '#3a7a3a',
      c: '#3a7a3a',
      p: '#1e1814',
      coif: ['herisse', '#1e1814'],
      corps: [
        ['bretelles', '#2a5a2a'],
        ['gants', '#1e1814'],
      ],
      arme: 'pinces',
      texte: 'Il recharge tout le camp avec ses câbles et sa batterie.',
    }),
    S('v_medic', 'Toubib des secours', 'Soutien', {
      peau: 'agee',
      h: '#f1ece0',
      c: '#e8e2d6',
      p: '#3a3630',
      coif: ['ebouriffe', '#f1ece0'],
      vis: [['moustache', '#f1ece0']],
      corps: [['brassard', '#3a8a4a']],
      arme: 'trousse',
      texte: 'Vieux médecin des secours, blouse blanche et mains sûres.',
    }),
    S('bielle', 'Mamie Bielle', 'Soutien', {
      peau: 'agee',
      h: '#3a6a3a',
      c: '#3a6a3a',
      p: '#3a2618',
      coif: ['long', '#c8c4bc'],
      chap: ['casquette', '#3a6a3a'],
      corps: [['foulard', '#e8e2d6']],
      arme: 'grandeCle',
      texte: 'Ancienne mécanicienne de locomotive, clé géante à l’épaule.',
    }),
    S('aiguille', 'Maître Aiguille', 'Soutien', {
      peau: 'mate',
      h: '#3a7a3a',
      c: '#2a5a2a',
      p: '#2a2220',
      coif: ['court', '#2a1e14'],
      chap: ['casquette', '#1e1814'],
      corps: [['foulard', '#e8e2d6']],
      arme: 'levier',
      ventre: [1.1, 1.05],
      epaules: [1.2, 1.05],
      texte: 'Aiguilleur de la gare : il change les voies d’un coup de levier.',
    }),
    S('ruban', 'La Rubanière', 'Soutien', {
      peau: 'claire',
      h: '#3a7a3a',
      c: '#2a5a2a',
      p: '#2a2220',
      coif: ['queue', '#3a2a1e'],
      chap: ['casque', '#3a6a3a'],
      corps: [['ceinture', '#1e1814']],
      arme: 'rouleau',
      texte: 'Elle balise le terrain avec ses rubans.',
    }),
    S('marabout', 'Le Marabout', 'Soutien', {
      peau: 'foncee',
      h: '#3a7a4a',
      c: '#e8e2d6',
      p: '#5a3a22',
      coif: ['dreads', '#1e1814'],
      corps: [
        ['sacoche', '#8a6a42'],
        ['foulard', '#3a7a4a'],
      ],
      arme: 'batonCrane',
      texte: 'Ses grigris protègent le camp, du moins il le dit.',
    }),
    S('hertz', 'Professeur Hertz', 'Soutien', {
      peau: 'agee',
      h: '#e8e2d6',
      c: '#3a5a8a',
      p: '#3a7a3a',
      coif: ['ebouriffe', '#f1ece0'],
      vis: [['lunettes']],
      corps: [
        ['bretelles', '#3a5a8a'],
        ['gants', '#3a7a3a'],
      ],
      arme: 'pinces',
      texte: 'Savant fou des ondes : ses inventions crépitent d’étincelles.',
    }),
  ];

  // couleurs de chaque zone du corps à partir des raccourcis du roster
  function couleursDe(Z) {
    const peau = PEAU[Z.peau] || Z.peau,
      v = c => (c === 'peau' ? peau : c);
    const haut = v(Z.h),
      bras = v(Z.b || Z.h),
      cuisses = v(Z.c);
    return {
      peau,
      mains: eclaircir(peau, -0.08),
      haut,
      bras,
      avantBras: v(Z.ab || Z.b || Z.h),
      bassin: v(Z.bs || Z.c),
      cuisses,
      jambes: v(Z.j || Z.c),
      pieds: v(Z.p),
    };
  }
  // yeux, sourcils et nez discrets : le mannequin n'a pas de visage
  function visage(r, t, Y, Z) {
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
  const composante = (a, i, k) => [a.getX, a.getY, a.getZ, a.getW][k].call(a, i);
  function mesureTete(obj) {
    let corps = null;
    obj.traverse(o => {
      if (o.isSkinnedMesh && !corps && /Surface/.test(o.name)) corps = o;
    });
    const sk = corps.skeleton,
      it = sk.bones.findIndex(b => b.name.replace(':', '') === 'mixamorigHead'),
      g = corps.geometry,
      pos = g.attributes.position,
      idx = g.attributes.skinIndex,
      poids = g.attributes.skinWeight;
    const versOs = new THREE.Matrix4().multiplyMatrices(sk.boneInverses[it], corps.bindMatrix),
      v = new THREE.Vector3(),
      bas = new THREE.Vector3(1e9, 1e9, 1e9),
      haut = new THREE.Vector3(-1e9, -1e9, -1e9);
    for (let i = 0; i < pos.count; i++) {
      let best = 0,
        w = -1;
      for (let k = 0; k < 4; k++) {
        const p = composante(poids, i, k);
        if (p > w) {
          w = p;
          best = composante(idx, i, k);
        }
      }
      if (best !== it) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(versOs);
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
    const Zp = Object.assign({}, Z, { cuir: ['pieds'], propre: true });
    meshes.forEach(m => O.peindreCorps(m, couleursDe(Z), 0.06, 0, Zp));
    // repère de la tête et place des yeux (mesurée sur le visage du mannequin, en cm dans l'os de la tête)
    // repère de la tête : la sphère de rayon 10,4 cm centrée en (0, 2, -1) cm couvre exactement le crâne mesuré
    const forme = mesureTete(obj),
      k = forme.demi.clone().multiplyScalar(1 / 10.4),
      pos = [forme.centre.x, forme.centre.y - 2 * k.y, forme.centre.z + 1 * k.z],
      t = accroche(obj, 'Head', pos);
    t.scale.set(100 * k.x, 100 * k.y, 100 * k.z);
    const y = O.placeYeux(obj),
      Y = { x: y.x / 100 / k.x, y: (y.y - pos[1]) / 100 / k.y, z: (y.z - pos[2]) / 100 / k.z };
    visage(obj, t, Y, Z);
    if (Z.coif) COIFFURES[Z.coif[0]](t, Z.coif[1]);
    if (Z.chap) CHAPEAUX[Z.chap[0]](t, Z.chap[1]);
    (Z.vis || []).forEach(([k, c]) => VISAGE[k](t, Y, c));
    (Z.corps || []).forEach(([k, c]) => CORPS[k](obj, c));
    if (Z.arme === 'porte') {
      // la porte du train portée comme un bouclier devant le torse
      const p = accroche(obj, 'Spine2', [0, -6, 26]);
      piece(BOITE, tx('#a8b0b4'), p, [0, 0, 0], [0.5, 0.8, 0.04]);
      piece(BOITE, tx('#5a6a7a'), p, [0, 0.18, 0.022], [0.32, 0.22, 0.01]);
      piece(BOITE, METAL, p, [0.18, -0.05, 0.03], [0.06, 0.02, 0.02]);
    } else if (ARMES[Z.arme]) ARMES[Z.arme](accroche(obj, 'RightHand', POING));
    if (Z.gauche) GAUCHE[Z.gauche](accroche(obj, 'LeftHand', [POING[0], POING[1], POING[2]]), Z.couleurGauche);
  }
  // façon de bouger : selon l'arme (ou l'arc pour les archers sans arme à droite)
  const priseDe = Z => (Z.gauche === 'arc' ? 'arc' : PRISE[Z.arme] || (Z.cat === 'Soutien' ? 'soin' : 'pistolet'));
  function geste(Z, action) {
    const g = GESTES[priseDe(Z)];
    return g[action] || g[action.replace(/2$/, '')];
  }
  return { ROSTER, habiller, fusionner: M.fusionner, geste, PROGRAMME, priseDe };
};
