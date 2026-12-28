/* Dernier Abri : interface du jour et de la nuit (fiche, main, plateau, déroulé de la nuit).
   Les fichiers src/game*.js partagent leurs variables (scripts classiques chargés dans l’ordre par index.html). */
/* ---------- combat events → visuals ---------- */
// playEvents lance aussi les ajouts inscrits par avant('playEvents', …) et apres('playEvents', …)
// v421 : à partir de ce nombre de dégâts, le chiffre du coup s'affiche en très gros (combos de légendaires)
const COUP_ENORME = 25;
function playEvents(ev, types, now) {
  return avecAjouts('playEvents', playEventsBase, this, arguments);
}
function playEventsBase(ev, types, now) {
  const shots = new Set(),
    dead = ev.filter(e => e.k === 'die');
  // victimes : compteur ; v166 : multi-éliminations par attaque (une même source tue plusieurs zombies dans le tour) (jamais de ralenti : la nuit ne s'arrête pas)
  if (dead.length) {
    KC.n += dead.length;
    KC.t = now;
    try {
      dead.forEach(e => {
        const v = V.get(e.zid);
        DEADP.push(v ? (v.dying ? { x: v.dx, y: v.dy } : zpos(v, now)) : tc(e.i));
      });
      if (DEADP.length > 30) DEADP.splice(0, DEADP.length - 30);
    } catch (x) {}
    try {
      const by = {},
        src = {};
      for (const e of ev) {
        if (e.k === 'hit' && e.zid != null) src[e.zid] = e.src >= 0 ? e.src : 'r';
        else if (e.k === 'shot' && e.zid != null) src[e.zid] = 'r';
      }
      dead.forEach(e => {
        const k = src[e.zid];
        if (k == null) return;
        (by[k] = by[k] || []).push(e);
      });
      for (const k in by) {
        const g = by[k],
          n = g.length;
        if (n < 2) continue;
        const ps = g.map(e => {
            const v = V.get(e.zid);
            return v ? zpos(v, now) : tc(e.i);
          }),
          cx = ps.reduce((a, p) => a + p.x, 0) / n,
          cy = ps.reduce((a, p) => a + p.y, 0) / n;
        if (n === 2) floatTxt(cx, cy - 14, _t('Doublé !'), '#ffd25a', 15);
        else if (n === 3) {
          floatTxt(cx, cy - 14, _t('Triplé !'), '#ff9a2e', 18);
          shake(now, 4);
        } else if (n < 6) {
          floatTxt(cx, cy - 14, _t`Carnage ×${n} !`, '#ff7a2e', 21);
          shake(now, 6);
          addFX({ type: 'ring', x: cx, y: cy, r: 60, c: '#ff9a2e', dur: 420 });
        } else {
          floatTxt(cx, cy - 14, _t`MASSACRE ×${n} !`, '#e5484d', 24);
          shake(now, 9);
          addFX({ type: 'ring', x: cx, y: cy, r: 90, c: '#e5484d', dur: 600 });
          camZoom(now, cx, cy, 0.08, 1000);
        }
        if (n >= 3) {
          const kk = typeof k === 'string' ? -1 : +k;
          if (kk >= 0) addFX({ type: 'ring', x: tc(kk).x, y: tc(kk).y, r: 30, c: '#ffd25a', dur: 350 });
        }
        NB.multi = Math.max(NB.multi || 0, n);
      }
    } catch (x) {}
    try {
      SFX.play('zdie', 0.22);
    } catch (x) {}
    dead.forEach(e => {
      const v = V.get(e.zid),
        p = v ? zpos(v, now) : tc(e.i);
      burst(p.x, p.y, '#d8d0b8', 5, 0.07, 1.6);
      burst(p.x, p.y, 'rgba(140,20,24,.9)', 9, 0.1, 2.4);
      addFX({ type: 'ring', x: p.x, y: p.y, r: 26, c: 'rgba(229,72,77,.8)', dur: 260 });
      // gros zombies : éclair et secousse à leur mort
      if (v && ['fat', 'armor', 'howl', 'sap'].includes(v.k) && !e.boss) {
        shake(now, 4);
        addFX({ type: 'flash', x: p.x, y: p.y, r: 22, c: 'rgba(255,120,80,.6)', dur: 180 });
      }
      if (e.boss) {
        vib(220);
        shake(now, 14);
        addFX({ type: 'ring', x: p.x, y: p.y, r: 120, c: '#f2b33d', dur: 900 });
        addFX({ type: 'flash', x: p.x, y: p.y, r: 50, c: 'rgba(255,200,90,.9)', dur: 700, light: T * 3 });
        burst(p.x, p.y, 'rgba(140,20,24,.9)', 30, 0.15, 3);
        floatTxt(
          CEN.x,
          CEN.y - 50,
          v && v.k === 'mere'
            ? _t('LA MÈRE EST TOMBÉE')
            : v && v.k === 'zero'
              ? _t('LE PATIENT ZÉRO EST TOMBÉ')
              : _t('LE COLOSSE EST TOMBÉ'),
          '#f2b33d',
          20,
        );
        SFX.play('boom');
        if (v) ach(v.k === 'mere' ? 'mere' : v.k === 'zero' ? 'zero' : 'colosse');
        G.bossTue = 1; // v421 : pour le défi « Tuer un boss »
      }
    });
    if (dead.length >= 5) ach('carnage');
    // v421 : record de zombies tués d'un coup dans la partie (défi du Réveil-matin)
    if (dead.length > (G.coupMax || 0)) {
      G.coupMax = dead.length;
      defiCheck();
    }
  }
  const SND = {
    v_hmg: 'mg',
    v_sniper: 'snp',
    v_rdog: 'bark',
    v_apc: 'melee',
    sap: 'boom',
    rocket: 'cannon',
    doc: 'shot',
    nailer: 'mg',
    ranger: 'snp',
    chief_comm: 'shot',
    chief_tech: 'mg',
    amb: 'melee',
    orderly: 'melee',
    chief_care: 'melee',
    nightsnp: 'snp',
    heavyflame: 'flame',
    fortin: 'shot',
    autogun: 'mg',
    slaughter: 'melee',
    gang: 'shot',
    saint: 'melee',
    tracker: 'bow',
    k9squad: 'bark',
    swat: 'snp',
    vigile: 'shot',
    hunter: 'bow',
    sentry: 'mg',
    turret: 'mg',
    mortar: 'cannon',
    tesla: 'zap',
    bunker: 'shot',
    riot: 'melee',
    k9: 'bark',
    dogs: 'bark',
    pitch: 'melee',
    gun: 'shot',
    kid: 'shot',
    snp: 'snp',
    sht: 'sht',
    mg: 'mg',
    xbow: 'bow',
    flame: 'flame',
    axe: 'melee',
    dog: 'bark',
    cop: 'melee',
    butch: 'melee',
    monk: 'melee',
    // v-son : cartes récentes qui n’avaient que le son générique
    molo: 'flame',
    survolte: 'zap',
    assassin: 'slash',
    chief_police: 'whip',
    chief_farm: 'whip',
    handler: 'bark',
    laughdog: 'bark',
    farceurs: 'bark',
    veuve: 'snp',
    express: 'thud',
  };
  for (const e of ev) {
    try {
      if (e.k === 'bite' || e.k === 'spit') {
        if (e.i != null) ouchT[e.i] = now;
        const zv = V.get(e.zid);
        if (zv && e.k === 'bite') zv.atk = now;
      }
    } catch (x) {}
    try {
      const pan = sndPan(e.i);
      if (e.k === 'hit') {
        const sd = SND[types[e.src]] || weaponSoundByKind(types[e.src]);
        SFX.play(sd, sd === 'bark' ? 0.7 : undefined, sndPan(e.src));
      } else if (e.k === 'bite' || e.k === 'spit') SFX.play(e.i === Z.C ? 'shelter' : 'bite', undefined, pan);
      else if (e.k === 'boom') {
        // v347 : les maillons d'une réaction en chaîne sautent l'un après l'autre
        if (e.dp) setTimeout(() => SFX.play('boom', 0.15 * e.dp, pan), CHAIN_GAP * e.dp);
        else SFX.play('boom', undefined, pan);
      } else if (e.k === 'lure') SFX.play('horn', 0.6, pan);
      else if (e.k === 'lost') SFX.play(e.name ? 'death' : 'lost', 0.3, pan);
      else if (e.k === 'ko') SFX.play('lost', 0.3, pan);
      else if (e.k === 'molo') SFX.play('flame', undefined, pan);
      else if (e.k === 'howl') SFX.play('groan', 0.2, pan);
      // v-son : événements qui étaient muets
      else if (e.k === 'heal') SFX.play('heal', 0.3, pan);
      else if (e.k === 'smoke') SFX.play('smoke', 0.6, pan);
      else if (e.k === 'horn') SFX.play('horn', 1.5);
      else if (e.k === 'shot') SFX.play('shot', 0.08);
      else if (e.k === 'saved') SFX.play('saved', 0.5, pan);
      else if (e.k === 'eat') SFX.play('eat', 0.35, pan);
      else if (e.k === 'wallfire') SFX.play('ignite', 0.3, pan);
      else if (e.k === 'wallburn') SFX.play('burn', 0.9, pan);
      else if (e.k === 'breach') SFX.play('breach', 1);
    } catch (x) {}
    if (e.k === 'hit') {
      const v = V.get(e.zid);
      const tp = v ? (v.dying ? { x: v.dx, y: v.dy } : zpos(v, now)) : tc(e.i);
      if (v) v.flash = now;
      {
        const dm = parseInt(e.txt.replace('−', '')) || 0;
        // v266 : les chiffres jaillissent vers l'écran (drawFloats) ; les gros coups (critiques) sont plus gros et rouges
        // v421 : un coup énorme (combo de légendaires) s'affiche en très gros et secoue l'écran
        const enorme = dm >= COUP_ENORME;
        const chiffre = floatTxt(
          tp.x,
          tp.y,
          e.txt,
          // v473 : « Blindé ! » (coup arrêté par l'armure) en gris acier
          !dm && e.txt !== '0'
            ? '#a9c0d4'
            : enorme
              ? '#ff8a1e'
              : dm >= 10
                ? '#ff3b2a'
                : dm >= 4
                  ? '#ffd25a'
                  : '#ffffff',
          enorme ? 42 : dm >= 10 ? 26 : dm >= 4 ? 17 : 13,
          1, // v452 : les chiffres de dégâts restent toujours (Amine)
        );
        if (chiffre) chiffre.pop = enorme ? 3 : dm >= 10 ? 2 : 1;
        if (enorme) shake(now, 7);
        else if (dm >= 10) shake(now, 3);
      }
      burst(tp.x, tp.y, 'rgba(140,20,24,.9)', 4, 0.06, 2);
      splat(tp.x, tp.y, false);
      const t = types[e.src],
        sp = tc(e.src);
      // direction du coup, pour le recul du zombie 3D (essai 5, game-3d.js) : seulement les tirs à distance
      if (v && t && Math.hypot(tp.x - sp.x, tp.y - sp.y) > T * 1.5)
        v.reculTir = {
          t: now,
          a: Math.atan2(tp.y - sp.y, tp.x - sp.x),
          k: ['sht', 'snp', 'nightsnp', 'v_sniper'].includes(t) ? 1.8 : 1.2, // v432 : repoussé plus fort (tir B)
        };
      if (t) {
        facing[e.src] = Math.atan2(tp.y - sp.y, tp.x - sp.x);
        atkT[e.src] = now;
        if ((Z.U[t] || {}).cat === 'trap') {
          burst(sp.x, sp.y, '#e8e0c8', 7, 0.08, 1.6);
          addFX({ type: 'flash', x: sp.x, y: sp.y, r: 9, c: 'rgba(255,240,200,.8)', dur: 110 });
        }
      }
      const key = e.src + ':' + e.zid;
      if (
        [
          'gun',
          'snp',
          'mg',
          'kid',
          'swat',
          'vigile',
          'sentry',
          'turret',
          'bunker',
          'chief_police',
          'chief_mil',
          'hunter',
          'nightsnp',
          'autogun',
          'gang',
          'fortin',
          'doc',
          'nailer',
          'ranger',
          'chief_comm',
          'chief_tech',
          'rosa',
          'hirond',
          'chief_rail',
          'v_hmg',
          'v_sniper',
          'twocolts',
          'sauteur',
          'convoi',
        ].includes(t)
      ) {
        // v432 : tir « puissant » (game-draw.js) ; la balle part de la bouche de l'arme (v336)
        const big = t === 'snp' || t === 'nightsnp' || t === 'v_sniper';
        tirPuissant(e.src, boucheArme(e.src), tp, big ? 'gros' : 'balle');
      } else if (t === 'sht') {
        // plombs en éventail : un seul tir par cible touchée dans le même instant
        if (!shots.has(e.src)) {
          shots.add(e.src);
          tirPuissant(e.src, boucheArme(e.src), tp, 'plombs');
        } else impactTir(boucheArme(e.src), tp, 'plombs');
      } else if (t === 'rocket') {
        const m = boucheArme(e.src);
        addFX({ type: 'flash', src: e.src, a: facing[e.src], x: m.x, y: m.y, r: 9, c: '#ffb35c', dur: 140, light: T });
        addFX({
          type: 'tracer',
          src: e.src,
          x1: m.x,
          y1: m.y,
          x2: tp.x,
          y2: tp.y,
          c: '#ffb35c',
          w: 3.2,
          dur: 280,
          vit: 2,
          queue: 60,
          fumee: true,
        });
        addFX({ type: 'flash', x: tp.x, y: tp.y, r: 20, c: 'rgba(255,160,60,.85)', dur: 300, light: T * 1.4 });
        burst(tp.x, tp.y, '#ff9a2e', 10, 0.12, 2.5);
      } else if (t === 'xbow' || t === 'tracker' || t === 'veuve') {
        const m = boucheArme(e.src);
        addFX({
          type: 'tracer',
          src: e.src,
          x1: m.x,
          y1: m.y,
          x2: tp.x,
          y2: tp.y,
          c: '#e8d8b0',
          w: 1.8,
          dur: 240,
          vit: 2.2,
          queue: 26,
        });
      } else if (t === 'flame' || t === 'heavyflame') {
        const m = boucheArme(e.src); // le jet part de la lance
        for (let k = 0; k < 6; k++)
          PT.push({
            x: m.x + ((tp.x - m.x) * k) / 6,
            y: m.y + ((tp.y - m.y) * k) / 6,
            vx: (Math.random() - 0.5) * 0.02,
            vy: -0.02,
            t0: now,
            dur: 260,
            c: k % 2 ? '#ff9a2e' : '#ffd25a',
            r: 3 + k * 0.6,
            light: k === 5 ? 24 : 0,
          });
      } else if (t === 'tesla') {
        addFX({ type: 'tracer', x1: sp.x, y1: sp.y, x2: tp.x, y2: tp.y, c: '#9fe8ff', w: 2, dur: 160 });
        addFX({ type: 'flash', x: tp.x, y: tp.y, r: 6, c: '#bff3ff', dur: 120, light: T * 0.7 });
      } else if (
        [
          'cop',
          'butch',
          'monk',
          'riot',
          'pitch',
          'k9',
          'dogs',
          'chief_farm',
          'slaughter',
          'saint',
          'k9squad',
          'amb',
          'orderly',
          'chief_care',
        ].includes(t)
      )
        addFX({ type: 'swing', x: sp.x, y: sp.y, a: facing[e.src], dur: 200 });
      else if (t === 'spike' || t === 'wire') burst(tp.x, tp.y, '#a07a4a', 4, 0.05, 2);
      else if (t === 'axe') addFX({ type: 'swing', x: sp.x, y: sp.y, a: facing[e.src], dur: 220 });
      else if (t === 'dog') addFX({ type: 'flash', x: tp.x, y: tp.y, r: 6, c: 'rgba(255,255,255,.7)', dur: 90 });
      else if (t === 'fen') {
        addFX({ type: 'tracer', x1: sp.x, y1: sp.y, x2: tp.x, y2: tp.y, c: '#9fe8ff', w: 2, dur: 120 });
        addFX({ type: 'flash', x: tp.x, y: tp.y, r: 7, c: '#bff3ff', dur: 120, light: T * 0.8 });
      } else if (t === 'trap') addFX({ type: 'ring', x: sp.x, y: sp.y, r: 22, c: '#d9dde0', dur: 250 });
      else if (t === 'fire') burst(tp.x, tp.y, '#ff9a2e', 3, 0.04, 3);
    }
    // v276 : un mur en bois prend feu, puis brûle
    if (e.k === 'wallfire') {
      const p = tc(e.i);
      floatTxt(p.x, p.y - 18, _t('En feu !'), '#ff9a2e', 14);
      burst(p.x, p.y, '#ff9a2e', 10, 0.1, 3);
    }
    if (e.k === 'wallburn') {
      const p = tc(e.i);
      floatTxt(p.x, p.y - 8, e.txt, '#ffb35c');
    }
    if (e.k === 'boom') {
      const p = tc(e.i);
      const boomFx = () => {
        addFX({ type: 'flash', x: p.x, y: p.y, r: 46, c: 'rgba(255,160,60,.9)', dur: 380, light: T * 2.2 });
        addFX({ type: 'ring', x: p.x, y: p.y, r: 70, c: '#ffb35c', dur: 420 });
        burst(p.x, p.y, '#ff9a2e', 22, 0.2, 3);
        burst(p.x, p.y, '#3a3a3a', 14, 0.12, 4);
        shake(performance.now(), 8 + Math.min(6, 2 * (e.dp || 0)));
        crater(p.x, p.y, 20);
      };
      if (e.dp) setTimeout(boomFx, CHAIN_GAP * e.dp);
      else boomFx();
    }
    if (e.k === 'chain') chainFx(e);
    if (e.k === 'chainfire') {
      const p = tc(e.i);
      setTimeout(
        () => {
          addFX({ type: 'ring', x: p.x, y: p.y, r: 80, c: '#ff6a1e', dur: 520 });
          burst(p.x, p.y, '#ff6a1e', 18, 0.16, 3);
          floatTxt(p.x, p.y - 26, _t('Embrasé !'), '#ff8a3a', 17);
        },
        CHAIN_GAP * (e.dp || 0),
      );
    }
    if (e.k === 'catch') {
      const p = tc(e.i);
      burst(p.x, p.y, '#ff9a2e', 8, 0.08, 2);
    }
    // v418 : combos d'éléments (nom du combo, flaque qui s'embrase, arc dans l'eau)
    if (e.k === 'combo') comboFx(e);
    // v427 (démo validée par Amine) : le feu court dans la flaque, l'onde traverse l'eau
    if (e.k === 'embrase') embraseFx(e);
    if (e.k === 'zapwave') ondeFx(e);
    if (e.k === 'zap') zapFx(e);
    if (e.k === 'deflag') deflagFx(e);
    if (e.k === 'vapeur') vapeurFx(e);
    if (e.k === 'foudre') foudreFx(e);
    if (e.k === 'fireball') bouleFx(e);
    // v428 : huile, fumée toxique, gel
    if (e.k === 'toxic') toxiqueFx(e);
    if (e.k === 'glisse') glisseFx(e);
    if (e.k === 'gel') gelFx(e);
    if (e.k === 'bris') brisFx(e);
    if (e.k === 'lure') lureFx(e.i);
    if (e.k === 'bite') {
      const v = V.get(e.zid),
        p = tc(e.i);
      if (e.i === Z.C) {
        shake(now, 8);
        hurtT = now;
        shelHit();
        vib(45);
        if (v) {
          if ((Z.ZT[v.k] || {}).boss) {
            v.lunge = now;
            v.lx = p.x;
            v.ly = p.y;
          } else v.bit = 1;
        }
        floatTxt(p.x, p.y - 8, e.txt, '#ff6b6b', 13, 1);
        burst(p.x, p.y, 'rgba(140,20,24,.9)', 8, 0.08, 2);
      } else {
        if (v) {
          v.lunge = now;
          v.lx = p.x;
          v.ly = p.y;
        }
        UHIT[e.i] = now;
        floatTxt(p.x, p.y, e.txt, '#ff6b6b', 15, 1);
        const wc = {
          wood: '#a07a4a',
          stake: '#8a6238',
          stone: '#a8a498',
          metal: '#a9b3b8',
          steel: '#7d868d',
          sand: '#c9ab73',
          tire: '#333',
          rust: '#9a4a2c',
          stripe: '#e8e0d0',
          electric: '#9fe8ff',
        }[WMAT[types[e.i]] || (Z.U[types[e.i]] && Z.U[types[e.i]].block ? 'stone' : 'wood')];
        burst(p.x, p.y, wc, Z.U[types[e.i]] && Z.U[types[e.i]].block ? 10 : 5, 0.09, 2.4);
      }
    }
    if (e.k === 'ko' || e.k === 'lost') vib(e.name ? [70, 50, 70] : 30);
    if (e.k === 'ko') {
      const p = tc(e.i);
      burst(p.x, p.y, 'rgba(140,20,24,.9)', 8, 0.08, 2);
      floatTxt(p.x, p.y - 12, _t('Blessé : en réserve'), '#ffb35c', 13, 1);
    }
    if (e.k === 'lost') {
      const p = tc(e.i);
      try {
        shardsFx(p.x, p.y, types[e.i]);
      } catch (x) {}
      burst(p.x, p.y, '#8a6a45', 16, 0.12, 3);
      burst(p.x, p.y, 'rgba(140,20,24,.9)', 6, 0.08, 2);
      splat(p.x, p.y, true);
      // v166 : un mur qui cède : éclats de son matériau, secousse, et (au plus une fois toutes les 12 s) zoom sur la brèche
      if ((Z.U[types[e.i]] || {}).cat === 'wall') {
        const wc = {
          wood: '#a07a4a',
          stake: '#8a6238',
          stone: '#a8a498',
          metal: '#a9b3b8',
          steel: '#7d868d',
          sand: '#c9ab73',
          tire: '#333',
          rust: '#9a4a2c',
          stripe: '#e8e0d0',
          electric: '#9fe8ff',
        }[WMAT[types[e.i]] || 'wood'];
        burst(p.x, p.y, wc, 26, 0.22, 3.5);
        burst(p.x, p.y, '#3a3a3a', 10, 0.1, 4);
        addFX({ type: 'flash', x: p.x, y: p.y, r: 34, c: 'rgba(255,220,170,.7)', dur: 260 });
        addFX({ type: 'ring', x: p.x, y: p.y, r: 56, c: wc, dur: 420 });
        shake(now, 10);
        vib([40, 30, 60]);
        try {
          SFX.play('boom', 0.5);
        } catch (x) {}
        if (now > wallSlowT) {
          wallSlowT = now + 12000;
          camZoom(now, p.x, p.y, 0.16, 1500);
          floatTxt(p.x, p.y - 20, _t('LE MUR CÈDE !'), '#e5484d', 18);
        }
      }
    }
    if (e.k === 'spit') {
      const v = V.get(e.zid),
        p = tc(e.i),
        f = v ? zpos(v, now) : tc(e.from);
      addFX({ type: 'tracer', x1: f.x, y1: f.y, x2: p.x, y2: p.y, c: '#c6e83a', w: 3, dur: 220 });
      burst(p.x, p.y, '#b7d83a', 6, 0.06, 2);
      floatTxt(p.x, p.y, e.txt, '#c6e83a', 13, e.i === Z.C);
      if (e.i === Z.C) {
        shake(now, 5);
        hurtT = now;
        shelHit();
      }
    }
    if (e.k === 'smoke') {
      const p = tc(e.i);
      for (let k = 0; k < 26; k++)
        PT.push({
          x: p.x + (Math.random() - 0.5) * 90,
          y: p.y + (Math.random() - 0.5) * 90,
          vx: (Math.random() - 0.5) * 0.01,
          vy: -0.008,
          t0: now,
          dur: 1800,
          c: 'rgba(190,200,190,.35)',
          r: 8 + Math.random() * 8,
          light: 0,
        });
    }
    if (e.k === 'eat') {
      const p = tc(e.i);
      floatTxt(p.x, p.y, _t('miam'), '#ff9a9a');
      burst(p.x, p.y, 'rgba(140,20,24,.9)', 4, 0.04, 2);
    }
    if (e.k === 'molo') {
      const p = tc(e.i),
        sp = tc(e.src);
      addFX({ type: 'tracer', x1: sp.x, y1: sp.y, x2: p.x, y2: p.y, c: '#3c7a3a', w: 2, dur: 200 });
      addFX({ type: 'flash', x: p.x, y: p.y, r: 30, c: 'rgba(255,140,40,.8)', dur: 320, light: T * 1.6 });
      burst(p.x, p.y, '#ff9a2e', 16, 0.12, 3);
    }
    if (e.k === 'howl') {
      const p = tc(e.i);
      addFX({ type: 'ring', x: p.x, y: p.y, r: 60, c: '#e0a0c0', dur: 500 });
      floatTxt(p.x, p.y - 10, _t('HOOO !'), '#e0a0c0');
    }
    if (e.k === 'block') {
      const p = tc(e.i);
      floatTxt(p.x, p.y - 6, _t('Bloqué'), '#7cc7ff');
      addFX({ type: 'ring', x: p.x, y: p.y, r: 26, c: '#7cc7ff', dur: 220 });
      try {
        SFX.play('hit');
      } catch (x) {}
    }
    // v352 : habileté d'un tank (texte du moteur, couleur propre à l'habileté)
    if (e.k === 'skill') {
      const p = tc(e.i);
      floatTxt(p.x, p.y - 14, e.txt, e.c || '#f2d36b', 16);
      addFX({ type: 'ring', x: p.x, y: p.y, r: 34, c: e.c || '#f2d36b', dur: 320 });
    }
    if (e.k === 'saved') {
      const p = tc(e.i);
      floatTxt(p.x, p.y - 10, _t('Increvable !'), '#f2b33d');
      addFX({ type: 'ring', x: p.x, y: p.y, r: 40, c: '#f2b33d', dur: 400 });
    }
    if (e.k === 'air') {
      shake(now, 10);
      const c = tc(e.i);
      addFX({ type: 'ring', x: c.x, y: c.y, r: T * 2.5, c: '#ffb35c', dur: 500 });
      for (let k = 0; k < 6; k++) {
        const x = c.x + (Math.random() - 0.5) * T * 4,
          y = c.y + (Math.random() - 0.5) * T * 4;
        addFX({ type: 'flash', x, y, r: 30, c: 'rgba(255,170,60,.8)', dur: 400, light: T * 1.5 });
      }
      SFX.play('boom');
    }
    if (e.k === 'rush') {
      shake(now, 8);
      floatTxt(CEN.x, CEN.y - 60, _t('RUÉE DE L’AUBE ! Ils foncent sur l’abri'), '#ff7a3d', 16, 1);
      try {
        SFX.play('howl');
      } catch (x) {}
    }
    if (e.k === 'breach') {
      shake(now, 6);
      floatTxt(CEN.x, CEN.y - 46, _t('BRÈCHE ! La horde accélère'), '#e5484d', 15, 1);
    }
    if (e.k === 'shot') {
      const v = V.get(e.zid),
        tp = v ? zpos(v, now) : CEN;
      addFX({ type: 'tracer', x1: CEN.x, y1: CEN.y - 10, x2: tp.x, y2: tp.y, c: '#fff4c8', w: 2, dur: 260 });
      addFX({ type: 'flash', x: CEN.x, y: CEN.y - 10, r: 8, c: '#ffe08a', dur: 120, light: T });
    }
    if (e.k === 'heal') showHeal(e, now);
    if (e.k === 'souffle') lienFx(e.i, e.cells);
  }
}

// v271 : animation du soin (vert) ou de la réparation (doré) : le soigneur fait un geste et envoie une lueur au blessé
// v-son : son d’une unité sans son attitré, selon son type (piège) ou sa catégorie
const TRAP_SOUND = {
  trap: 'snap',
  bear: 'snap',
  net: 'snap',
  spike: 'spike',
  pit: 'spike',
  wire: 'spike',
  glass: 'spike',
  log: 'thud',
  rocks: 'thud',
  fire: 'flame',
  firetrap: 'flame',
};
const CAT_SOUND = { melee: 'melee', shoot: 'shot', trap: 'spike' };
function weaponSoundByKind(t) {
  const D = Z.U[t];
  return TRAP_SOUND[t] || (D && CAT_SOUND[D.cat]) || 'hit';
}
// son de pose d’une carte selon sa catégorie
const PLACE_SOUND = { shoot: 'cock', melee: 'unsheathe', wall: 'hammer', trap: 'clank' };
// position gauche/droite du son d’après la case (sur la carte entière, atténuée pour rester agréable au casque)
function sndPan(i) {
  if (i == null || i < 0) return 0;
  try {
    return ((tc(i).x - CEN.x) / CEN.x) * 0.6;
  } catch (e) {
    return 0;
  }
}
function showHeal(e, now) {
  const c = e.rep ? '#f2c23d' : '#7ee08a',
    to = tc(e.i);
  if (e.src == null || e.src === e.i) {
    if (e.src === e.i) castT[e.i] = now;
    addFX({ type: 'healglow', x: to.x, y: to.y, c, dur: 520 });
    return;
  }
  const from = tc(e.src);
  castT[e.src] = now;
  addFX({
    type: 'flash',
    x: from.x,
    y: from.y - 6,
    r: 14,
    c: e.rep ? 'rgba(242,194,61,.45)' : 'rgba(126,224,138,.45)',
    dur: 260,
    light: T * 0.8,
  });
  addFX({
    type: 'healbolt',
    x1: from.x,
    y1: from.y - 8,
    x2: to.x,
    y2: to.y,
    arc: 14 + Math.hypot(to.x - from.x, to.y - from.y) * 0.18,
    c,
    dur: 760,
  });
}

// synergies entre cartes (à la pose, dernier souffle) : un trait violet part de la carte vers chaque case aidée, sans texte
const LIEN_COULEUR = '#c58cff';
function lienFx(i, cases) {
  const de = tc(i);
  addFX({ type: 'ring', x: de.x, y: de.y, r: T * 0.9, c: LIEN_COULEUR, dur: 600 });
  (cases || []).slice(0, 12).forEach(j => {
    const vers = tc(j);
    addFX({
      type: 'healbolt',
      x1: de.x,
      y1: de.y - 8,
      x2: vers.x,
      y2: vers.y,
      arc: 14 + Math.hypot(vers.x - de.x, vers.y - de.y) * 0.18,
      c: LIEN_COULEUR,
      dur: 760,
    });
  });
}
// après une pose : l'animation de l'effet « À la pose », et le Chien moqueur fait venir un Chien de la pioche
function poseLiens() {
  if (G.piocheChien) {
    delete G.piocheChien;
    const k = S.draw.findIndex(t => Z.lienChien(t));
    if (k >= 0 && S.hand.length < Z.HAND_MAX) {
      S.hand.push(S.draw.splice(k, 1)[0]);
      S.newDraw = (S.newDraw || 0) + 1;
      UNDO = []; // une carte de la pioche a été vue
    } else {
      // aucun Chien à prendre : l'effet reste disponible aujourd'hui
      G.chienN = 0;
      delete G.poseFx;
    }
  }
  if (G.poseFx) lienFx(G.poseFx.i, G.poseFx.cells);
  delete G.poseFx;
}

/* ---------- UI ---------- */
// jeu de société : la fiche de nuit (événement, jetons de zombies, frénésie, tampon) et la piste des nuits
function ficheHtml() {
  const w = Z.waveList(G),
    fz = Z.frenzy(G),
    dm = Z.dmgBonus(G.night),
    boss = Z.bigNight(G, w);
  const fin = G.night === Z.WIN_NIGHT && !G.won;
  const stamp = S.busy
    ? ''
    : fin
      ? _t('<i class="stamp boss">Boss final</i>')
      : boss
        ? `<i class="stamp boss">${ZN[Z.leadBoss(G.night) || 'boss'][0]}</i>`
        : Z.pressure(G.night)
          ? _t('<i class="stamp red">Nuit rouge</i>')
          : Z.respite(G.night, G)
            ? _t('<i class="stamp calm">Répit</i>')
            : '';
  const toks = S.busy
    ? ''
    : Z.ZK.filter(k => w[k])
        .map(
          k =>
            `<span class="ztk" title="${plural(w[k], ...ZN[k])}"><span class="ztk-i" style="background-image:url('${sprUrl('z_' + k)}')"></span><b>${w[k]}</b></span>`,
        )
        .join('');
  const fzt =
    fz && !S.busy
      ? _t`<span class="ztk fz" title="Frénésie meurtrière : +${fz} % de PV et de dégâts"><span class="ztk-i">${ii('drop', 'zw')}</span><b>+${fz}%</b></span>`
      : '';
  return `<div class="fiche-top"><b title="${G.event.n}">${G.night === Z.WIN_NIGHT && !G.won ? _t('Dernière nuit : les secours arrivent à l’aube.') : G.event.p || G.event.n}</b>${G.side >= 0 ? _t`<span class="poem">Fusée : ils viendront ${[_t('du nord'), _t('du sud'), _t('de l’ouest'), _t('de l’est')][G.side]}</span>` : ''}</div>${toks || fzt ? `<div class="ztoks">${toks}${fzt}</div>` : ''}${stamp}`;
}
function trackHtml() {
  const a = Math.floor((G.night - 1) / 10) * 10 + 1,
    mut = G.muts && G.muts[0],
    soon = Z.mutNight(G.night),
    cells = [];
  for (let n = a; n < a + 10; n++) {
    const cls =
      (n % 10 === 0 ? ' boss' : n % 5 === 0 ? ' red' : Z.respite(n, G) ? ' calm' : '') +
      (n < G.night ? ' past' : '') +
      (n === G.night ? ' now' : '');
    cells.push(
      _t`<span class="tc${cls}" title="Nuit ${n}${n % 10 === 0 ? ' : ' + bossName(n) : n % 5 === 0 ? _t(' : nuit rouge') : Z.respite(n, G) ? _t(' : nuit de répit') : ''}">${n % 10 === 0 ? ii('skull') : n}${n === G.night ? '<i class="meeple"></i>' : ''}</span>`,
    );
  }
  return `<span class="track">${cells.join('')}</span>`;
}
// jetons mutation et ferraille : au bout de la rangée des jetons d'unités
function tagsHtml() {
  const mut = G.muts && G.muts[0],
    soon = Z.mutNight(G.night);
  return _t`<span class="tags">${mut ? _t`<span class="tok mut${soon ? ' soon' : ''}" data-tok="mut" title="Mutation instable : ${Z.MUTS[mut].n}">${svg('mut')}</span>` : ''}<span class="tok coin" title="Ferraille">${G.scrap}</span></span>`;
}
const cardName = t => Z.stat(G, t).n;
const roleTag = t => {
  const r = Z.roleOf(t);
  return r ? `<span class="role" title="${Z.ROLES[r].n}">${ink(r)}</span>` : '';
};
const roleLine = t => {
  const r = Z.roleOf(t);
  return r ? ` <em class="ce">${ink(r)} ${Z.ROLES[r].n}</em>` : '';
};
const rar = t => Z.RAR[t] || 'com';
const rarTag = t => (rar(t) === 'com' ? '' : `<span class="rt ${rar(t)}">${Z.RARITY[rar(t)].n}</span>`);
const WIDE = matchMedia('(min-width:760px)');
const left0 = () => Math.max(0, G.energy ?? 0);
// v161 : l’abri touché fait trembler sa barre de vie et rougir le bord de l’écran
// shelHit lance aussi les ajouts inscrits par avant('shelHit', …) et apres('shelHit', …)
function shelHit() {
  return avecAjouts('shelHit', shelHitBase, this, arguments);
}
function shelHitBase() {
  try {
    const el = document.querySelector('.shel');
    if (el && !reduce) {
      el.classList.remove('hit');
      void el.offsetWidth;
      el.classList.add('hit');
    }
    let hv = document.getElementById('hurtV');
    if (!hv) {
      hv = document.createElement('div');
      hv.id = 'hurtV';
      document.body.appendChild(hv);
    }
    hv.classList.add('on');
    clearTimeout(shelHit.t);
    shelHit.t = setTimeout(() => hv.classList.remove('on'), 90);
  } catch (e) {}
}
// v359 : sur téléphone (style artiste sans .felton), la bande d'info grandit quand on touche une unité
// et « Affronter la nuit » et la main recouvraient « Rappeler » et « Annuler » : on les pose en bas du plateau.
function placerActionsTelephone(info) {
  const plateau = $('#axBoard');
  if (!plateau) return;
  let barre = $('#axAct');
  if (!barre) {
    barre = document.createElement('div');
    barre.id = 'axAct';
    plateau.appendChild(barre);
    // le plateau n'est pas dans le panneau qui écoute les clics : la barre relaie elle-même ses boutons
    barre.addEventListener('click', clicBoutonsAction);
  }
  barre.textContent = '';
  const html = document.documentElement,
    telephone = html.classList.contains('ax3') && !html.classList.contains('felton');
  if (!telephone) return (barre.hidden = true);
  info.querySelectorAll('.recall').forEach(b => barre.appendChild(b));
  barre.hidden = !barre.children.length;
}
// v372 : le troc s'ouvre le jour par ce bouton (ferraille affichée) ; il s'allume quand un achat est possible
function trocSync() {
  const b = $('#troc');
  if (!b) return;
  b.hidden = !!(S.busy || G.oneNight);
  $('#trocN').textContent = G.scrap || 0;
  const moinsCher = Math.min(...['store', 'heal', 'upgrade'].map(k => Z.shopCost(G, k)));
  b.classList.toggle('on', G.scrap >= moinsCher);
}
$('#troc').addEventListener('click', () => {
  SFX.play('ui');
  shopScreen();
});
// v397 : la nuit, render repasse à chaque tick : un bloc dont le contenu n'a pas changé n'est pas reconstruit
function majHtml(el, html) {
  if (S.busy && el._html === html && el.firstChild) return;
  el.innerHTML = html;
  el._html = html;
}
// render lance aussi les ajouts inscrits par avant('render', …) et apres('render', …)
function render() {
  return avecAjouts('render', renderBase, this, arguments);
}
function renderBase() {
  try {
    meterSync();
  } catch (e) {}
  try {
    trocSync();
  } catch (e) {}
  majHtml(
    $('#round'),
    (G.oneNight ? _t('Défi') : S.busy ? _t`Nuit ${G.night}` : _t`Jour ${G.night}`) +
      (G.menace ? `<small class="mtag">M${G.menace}</small>` : ''),
  );
  $('#shelT').textContent = `${Math.max(0, G.shelter)}/${Z.maxS(G)}`;
  const sb = $('#shelB');
  sb.style.width = (Math.max(0, G.shelter) / Z.maxS(G)) * 100 + '%';
  sb.className = G.shelter <= 3 ? 'low' : '';
  majHtml($('#event'), ficheHtml());
  const mN = G.muts.length,
    soon = Z.mutNight(G.night);
  majHtml($('#horde'), trackHtml());
  const left = G.energy ?? Z.ENERGY;
  const hand = $('#hand'),
    nH = S.hand.length + new Set(S.used || []).size;
  hand.style.setProperty('--n', Math.max(4, Math.min(WIDE.matches ? 9 : 5, nH)));
  // en largeur sur grand écran : autant de colonnes que la largeur du panneau le permet (cartes de 100 à 118 px)
  if (LANDTALL.matches && innerHeight >= 640) {
    const cols = Math.max(3, Math.min(Math.max(nH, 4), Math.floor((hand.clientWidth + 6) / 106)));
    hand.style.gridTemplateColumns = `repeat(${cols},minmax(0,118px))`;
  } else hand.style.gridTemplateColumns = '';
  const gst = guideStep() || {},
    gcard = gst.card,
    glock = t => (!!guideStep() && gst.lock !== t) || tutoGardeAnanas(t);
  const htmlMain =
    S.hand
      .map(
        (t, k) =>
          `<button type="button" class="card${S.sel === k ? ' sel' : ''}${gcard === t && S.hand.indexOf(t) === k ? ' guide' : ''}" data-k="${k}" ${(S.busy ? !Z.U[t].react : Z.U[t].react) || !Z.canPay(G, t) || glock(t) ? 'disabled' : ''}>${cardFace(t, { mini: 1, v: Z.U[t].react && !S.busy ? _t('Nuit') : '' })}</button>`,
      )
      .join('') +
    [...new Set(S.used || [])]
      .map(t => {
        const k = S.used.indexOf(t),
          n = S.used.filter(x => x === t).length,
          on = S.sel !== null && S.sel < 0 && S.used[-1 - S.sel] === t;
        const tr = Z.isTrace(t),
          ch = tr ? Z.charges(G, t, true) : 0;
        return `<button type="button" class="card reuse${on ? ' sel' : ''}${gcard === t ? ' guide' : ''}" data-u="${k}" ${S.busy || Z.buildCost(G, t, true) > (G.energy ?? 0) || (tr && !ch) || glock(t) ? 'disabled' : ''}>${cardFace(t, { mini: 1, cost: Z.buildCost(G, t, true), tag: tr ? _t`Encore ${ch} case${ch > 1 ? 's' : ''}` : _t('Encore') + (n > 1 ? ' ×' + n : '') })}</button>`;
      })
      .join('');
  // v397 : la nuit, render repasse à chaque tick ; si la main n'a pas changé, on garde ses cartes au lieu de les
  // reconstruire (recalcul de toute la page à chaque fois)
  const mainIdentique = S.busy && hand.firstChild && hand._html === htmlMain;
  if (!mainIdentique) {
    hand.innerHTML = htmlMain;
    hand._html = htmlMain;
  }
  try {
    if (typeof handFx === 'function' && !mainIdentique) handFx(hand);
  } catch (e) {}
  try {
    pilesHtml();
    animPiles();
  } catch (e) {}
  const nU = Z.unitCount(G),
    cap = Z.unitCap(G);
  majHtml(
    $('#fams'),
    _t`<span class="fam cap${nU >= cap ? ' full' : ''}" title="Unités sur le terrain (murs et pièges illimités)">${ink('cap')} ${nU}/${cap}</span>` +
      tagsHtml(),
  );
  const info = $('#info');
  info.className = 'info';
  lureBtn();
  coupBtns();
  try {
    abriOvSync();
  } catch (e) {}
  if (S.busy && S.coup)
    info.innerHTML = `<b>${cardName(S.coup)}</b> : ${Z.U[S.coup].d}. ` + _t('Touche une case de la carte.');
  else if (S.busy && S.lure)
    info.innerHTML = _t`<b>Leurre</b> : touche une case, la horde y marche pendant ${Z.LURE_TICKS} tours. Une fois par nuit.`;
  else if (S.busy && S.sel !== null && S.sel >= 0) {
    const t = S.hand[S.sel];
    info.innerHTML =
      `<b>${cardName(t)}</b> : ${Z.U[t].d}. ` +
      (Z.U[t].react === 'unit' ? _t('Touche une unité blessée.') : _t('Touche une case de la carte.'));
  } else if (S.pause && S.moveFrom !== null && G.grid[S.moveFrom])
    info.innerHTML =
      ficheUnite(G.grid[S.moveFrom]) +
      `<span class="uf-aide">${_t(' Touche une case libre en bleu pour le déplacer.')}</span>`;
  else if (S.pause)
    info.innerHTML =
      _t`<b>Pause : vague ${S.pause} sur ${G.waves} repoussée.</b> ${capF(bossName(G.night))} arrivera par la route en rouge. Déplace tes cartes librement : touche-en une, puis une case libre. ` +
      `${G.oneNight ? _t('Énergie illimitée pour tes réactions.') : _t`<span class="nrg">${'<i class="on"></i>'.repeat(Math.min(10, Math.max(0, left0())))}</span> ${left0()} énergie pour tes réactions.`}`;
  else if (S.busy) {
    const left = G.z.length + G.pending.length,
      hasR = S.hand.some(t => Z.U[t].react);
    info.innerHTML =
      _t`<b>${plural(left, _t('zombie'), _t('zombies'))}</b> encore dehors.` +
      (hasR
        ? ` ${G.oneNight ? _t('Énergie illimitée pour tes réactions.') : _t`<span class="nrg">${'<i class="on"></i>'.repeat(Math.min(10, Math.max(0, left0())))}</span> ${left0()} énergie pour tes réactions.`}`
        : '');
  } else if (S.bsel != null && G.bench[S.bsel]) {
    const u = G.bench[S.bsel];
    info.innerHTML =
      ficheUnite(u) +
      (u.koUntil
        ? _t` <b>Blessé :</b> se repose, de retour au jour ${u.koUntil + 1}.`
        : Z.capFull(G, u.t)
          ? _t` <b>Limite de ${Z.unitCap(G)} unités atteinte</b> : rappelle ou fusionne une unité.`
          : _t(' En réserve : touche une case en vert pour la reposer gratuitement.'));
  } else if (S.sel !== null && !S.busy) {
    const t = selCard(),
      D = Z.U[t];
    info.innerHTML =
      (Z.isUnit(t) && Z.capFull(G, t)
        ? _t`<b>Limite de ${Z.unitCap(G)} unités atteinte.</b> Fusionne, ou rappelle une unité dans la réserve. `
        : '') +
      _t`<b>${cardName(t)}</b> (${selCost()} énergie${selReuse() ? _t(', réutilisée') : ''}) : ${D.d}.` +
      keywordLine(t) +
      comboLine(t) +
      (Z.isTrace(t)
        ? _t` Carte à tracer : ${Z.charges(G, t, selReuse())} case${Z.charges(G, t, selReuse()) > 1 ? 's' : ''} à poser aujourd’hui${selReuse() ? '' : _t(' pour le prix de la carte')}, une par une ou d’un glissé.`
        : '') +
      (D.onUnit
        ? _t(' Touche une unité blessée.')
        : D.instant
          ? _t(' Touche l’abri.')
          : D.near
            ? _t(' Touche une case collée à l’abri.')
            : Z.LINE.includes(t)
              ? _t(' Touche une case, ou glisse pour tracer une ligne.')
              : _t(' Touche un emplacement.'));
  } else if (S.moveFrom !== null && G.grid[S.moveFrom])
    info.innerHTML =
      // v461 : Talents, Rappeler, Réarmer et Désamorcer sont dans la roue d'actions autour de l'élément (game-roue.js)
      ficheUnite(G.grid[S.moveFrom]) +
      `<span class="uf-aide">${_t(' Touche une case libre en bleu pour la déplacer.')}</span>`;
  else if (S.inspect !== null && G.grid[S.inspect])
    info.innerHTML =
      ficheUnite(G.grid[S.inspect]) +
      boutonsNiveau(S.inspect) +
      (Z.canRecall(G, S.inspect)
        ? ' <button type="button" class="recall" data-a="recall">' + ii('back') + _t(' Rappeler</button>')
        : '') +
      boutonsPiege(S.inspect);
  else if (G.oneNight)
    info.innerHTML = _t`<b>Défi du jour</b> : énergie illimitée. Pose tes cartes, puis affronte la horde. Touche une carte posée pour la déplacer.`;
  else if (!S.busy && Z.lvReady(G) >= 0)
    info.innerHTML = _t`${ii('star')} <b>Un survivant a un point de talent</b> (chevrons dorés) : touche-le, puis « Talents ».`;
  else info.innerHTML = _t('Touche une carte posée pour la déplacer ou la rappeler.');
  if (TEST && !S.busy)
    info.insertAdjacentHTML(
      'beforeend',
      _t` <button type="button" class="recall" data-a="tcards">+ Carte (test)</button>`,
    );
  if (canUndo())
    info.insertAdjacentHTML(
      'beforeend',
      _t` <button type="button" class="recall undo" data-a="undo" title="Annuler la dernière action du jour">${ii('undo')} Annuler</button>`,
    );
  // v261 : énergie en cartouches de fusil (une douille vide par point dépensé), toujours visible le jour
  if (!S.busy && !G.oneNight) {
    const l = Math.max(0, left);
    ajouterDefsCartouches();
    const cartouches =
      `<i class="on">${cartoucheSvg(true)}</i>`.repeat(Math.min(10, l)) +
      `<i>${cartoucheSvg(false)}</i>`.repeat(Math.max(0, Z.ENERGY - l));
    info.innerHTML = `<span class="ctg${l ? '' : ' zero'}" title="${_t('Énergie')}"><span class="ctg-rang">${cartouches}</span><span class="ctg-n">${l}</span></span><span class="itx">${info.innerHTML}</span>`;
    info.classList.add('wn');
  } else info.classList.remove('wn');
  placerActionsTelephone(info);
  // bouton de tir : un seul élément, mis à jour sans être recréé (sinon le toucher peut se perdre pendant la nuit)
  updatePreview();
  checkHints();
  const tip = $('#tip'),
    gs = guideStep(),
    tt = tutoTip();
  if (tt && ov.hidden) {
    tip.hidden = false;
    const sk = gs ? _t('Passer le tutoriel') : '';
    if (tip.dataset.t !== tt + sk) {
      tip.dataset.t = tt + sk;
      tip.textContent = tt;
      if (sk) tip.insertAdjacentHTML('beforeend', ` <button type="button" class="tskip" data-a="tskip">${sk}</button>`);
    }
  } else if (TUTO < 4 && ov.hidden && (S.busy ? TUTO === 3 : TUTO < 3) && !tutoDay()) {
    tip.hidden = false;
    tip.dataset.t = '';
    tip.textContent = TIPS[TUTO];
  } else tip.hidden = true;
  $('#go').classList.toggle('guide', !!(gs && gs.go && ov.hidden));
  $('#info').hidden = !!(gs && ov.hidden);
  const go = $('#go');
  go.disabled = !!S.dawnWait;
  // v474 : pendant la nuit, la vitesse en gros (×4) et la consigne en petit dessous, au lieu d'une phrase minuscule
  if (S.busy && !S.pause) go.innerHTML = `<span class="go-vit"><b>×${SPEED}</b><small>${_t('Vitesse')}</small></span>`;
  else go.textContent = S.pause ? _t`Lancer la vague ${S.pause + 1} sur ${G.waves}` : _t('Affronter la nuit');
  go.classList.toggle('speed', S.busy && !S.pause);
  try {
    if (typeof renderFx === 'function') renderFx();
  } catch (e) {}
}
$('#hand').addEventListener('click', e => {
  const b = e.target.closest('.card');
  if (!b || b.disabled) return;
  SFX.play('ui');
  LASTRECT = b.getBoundingClientRect();
  if (b.dataset.b !== undefined) {
    const k = +b.dataset.b;
    S.bsel = S.bsel === k ? null : k;
    S.sel = null;
    S.moveFrom = null;
    S.inspect = null;
    render();
    return;
  }
  S.bsel = null;
  if (b.dataset.u !== undefined) {
    const k = -1 - +b.dataset.u;
    S.sel = S.sel === k ? null : k;
    S.moveFrom = null;
    S.inspect = null;
    render();
    return;
  }
  const k = +b.dataset.k;
  if (S.busy && Z.U[S.hand[k]].react === 'any') {
    playReact(k, Z.C);
    return;
  }
  S.sel = S.sel === k ? null : k;
  S.moveFrom = null;
  S.inspect = null;
  if (S.sel !== null) tuto(0);
  render();
});
// rappeler une unité dans la réserve (le jour) : elle garde tout et se repose gratuitement
// boutons Annuler, Rappeler (et carte de test) : dans la bande d'info, ou en bas du plateau sur téléphone (#axAct)
// v373 : bouton de l'arbre de talents dans la fiche de l'unité (en vert quand un point est à dépenser)
function boutonsNiveau(i) {
  const u = G.grid[i];
  if (S.busy || !u || !Z.U[u.t].block || !Z.talTabs(u).length) return '';
  const pts = Z.lvPending(u);
  if (!pts && !Z.talSpent(u)) return '';
  return pts
    ? ` <button type="button" class="recall lvb" data-a="talents">${_t`+ Talents (${plural(pts, _t('point'), _t('points'))})`}</button>`
    : ` <button type="button" class="recall" data-a="talents">${_t('Talents')}</button>`;
}
function clicBoutonsAction(e) {
  if (e.target.closest('[data-a=talents]')) {
    const i = S.inspect != null ? S.inspect : S.moveFrom;
    if (i != null && !S.busy) talentScreen(i);
    return;
  }
  if (e.target.closest('[data-a=undo]')) {
    doUndo();
    return;
  }
  const piege = e.target.closest('[data-a=rearm],[data-a=disarm]');
  if (piege) {
    actionPiege(piege.dataset.a);
    return;
  }
  if (e.target.closest('[data-a=tcards]')) {
    ACT.tcards();
    return;
  }
  const b = e.target.closest('[data-a=recall]');
  if (!b || S.busy) return;
  const i = S.moveFrom ?? S.inspect;
  if (i == null) return;
  snapUndo();
  if (!Z.recall(G, i)) {
    UNDO.pop();
    return;
  }
  const p = tc(i),
    u = G.bench[G.bench.length - 1];
  facing[i] = null;
  addFX({ type: 'ring', x: p.x, y: p.y, r: 34, c: '#9ee08a', dur: 350 });
  floatTxt(p.x, p.y - 14, _t`${cardName(u.t)} en réserve`, '#9ee08a');
  SFX.play('back');
  S.moveFrom = null;
  S.inspect = null;
  syncBoard();
  save();
  render();
}
$('#info').addEventListener('click', clicBoutonsAction);
// munition anti-Colosse : 30 dégâts, ignore l'armure
function fireAmmo() {
  const ev = Z.fireAmmo(G);
  if (!ev) return;
  const now = performance.now();
  syncZ(now);
  playEvents(
    ev,
    G.grid.map(u => u && u.t),
    now,
  );
  SFX.play('snp');
  SFX.play('boom');
  shake(now, 9);
  const z = ev.find(e => e.k === 'shot'),
    v = z && V.get(z.zid),
    p = v ? zpos(v, now) : CEN;
  floatTxt(p.x, p.y - 30, `−${Z.AMMO_DMG}`, '#ffd25a', 22);
  render();
}
// glisser-déposer : on attrape une carte de la main et on la lâche sur une case de la carte
let HD = null;
// survol d'une carte de la main sur ordinateur : aperçu en grand (sans redessiner la main, sinon le clic se perd)
// en largeur avec assez de hauteur : la carte choisie s'affiche en grand dans le panneau de droite
const LANDTALL = matchMedia('(orientation:landscape) and (min-aspect-ratio:5/4) and (min-width:560px)');
function updatePreview() {
  const land = LANDTALL.matches;
  if (!WIDE.matches && !land) return;
  let pv = $('#preview');
  if (!pv) {
    pv = document.createElement('div');
    pv.id = 'preview';
    document.body.appendChild(pv);
  }
  const t =
    S.hover ||
    selCard() ||
    (land && S.bsel != null && G.bench[S.bsel] ? G.bench[S.bsel].t : null) ||
    (land && (S.inspect ?? S.moveFrom) != null && G.grid[S.inspect ?? S.moveFrom]
      ? G.grid[S.inspect ?? S.moveFrom].t
      : null);
  pv.hidden = !t || !ov.hidden;
  pv.classList.toggle('land', land);
  if (land) {
    const place = above => {
      const a = $(above).getBoundingClientRect(),
        b = $('#info').getBoundingClientRect(),
        sd = $('.side2').getBoundingClientRect(),
        hh = b.top - a.bottom - (innerHeight < 520 ? 10 : 24),
        w = Math.max(0, Math.min(sd.width * 0.55, (hh * 1086) / 1448));
      pv.style.width = w + 'px';
      pv.style.left = sd.left + sd.width / 2 - w / 2 + 'px';
      pv.style.top = a.bottom + (innerHeight < 520 ? 5 : 12) + (hh - (w * 1448) / 1086) / 2 + 'px';
      return w;
    };
    // pas assez de place (téléphone tourné) : la carte choisie prend la place des lignes nuit / horde / unités
    document.body.classList.remove('pvon');
    if (t && ov.hidden && place('#fams') < 110) {
      document.body.classList.add('pvon');
      if (place('.top') < 60) pv.hidden = true;
    }
  } else {
    document.body.classList.remove('pvon');
    pv.style.width = pv.style.left = pv.style.top = '';
  }
  const gu =
      land && S.bsel != null && G.bench[S.bsel] && G.bench[S.bsel].t === t
        ? G.bench[S.bsel]
        : land &&
            (S.inspect ?? S.moveFrom) != null &&
            G.grid[S.inspect ?? S.moveFrom] &&
            G.grid[S.inspect ?? S.moveFrom].t === t
          ? G.grid[S.inspect ?? S.moveFrom]
          : null,
    gd = (gu && gu.gold) || 0;
  const key = t + (S.busy ? 1 : 0) + (G.upg[t] ? 'u' : '') + gd;
  if (t && pv.dataset.t !== key) {
    pv.dataset.t = key;
    pv.innerHTML = cardFace(t, { gold: gd });
  }
}
$('#hand').addEventListener('pointerover', e => {
  const b = e.target.closest('.card');
  if (!b || e.pointerType !== 'mouse') return;
  S.hover =
    b.dataset.b !== undefined
      ? (G.bench[+b.dataset.b] || {}).t
      : b.dataset.u !== undefined
        ? S.used[+b.dataset.u]
        : S.hand[+b.dataset.k];
  updatePreview();
});
$('#hand').addEventListener('pointerleave', () => {
  if (S.hover) {
    S.hover = null;
    updatePreview();
  }
});
$('#hand').addEventListener('pointerdown', e => {
  const b = e.target.closest('.card');
  if (b) LASTRECT = b.getBoundingClientRect();
  if (!b || b.disabled || S.busy || b.dataset.b !== undefined) return;
  HD = { b, x: e.clientX, y: e.clientY, on: false, g: null };
});
addEventListener('pointermove', e => {
  if (!HD) return;
  if (!HD.on && Math.hypot(e.clientX - HD.x, e.clientY - HD.y) > 12) {
    HD.on = true;
    HD.g = HD.b.cloneNode(true);
    HD.g.classList.add('ghost');
    document.body.appendChild(HD.g);
    document.documentElement.classList.add('dragging');
    const k = HD.b.dataset.u !== undefined ? -1 - +HD.b.dataset.u : +HD.b.dataset.k;
    S.sel = k;
    S.moveFrom = null;
    S.inspect = null;
    render();
  }
  if (HD.on) {
    HD.g.style.left = e.clientX + 'px';
    HD.g.style.top = e.clientY + 'px';
  }
});
addEventListener('pointerup', e => {
  document.documentElement.classList.remove('dragging');
  if (!HD) return;
  const d = HD;
  HD = null;
  if (!d.on) return;
  d.g.remove();
  // v391 : une carte Poste lâchée sur un emplacement libre de l'abri
  const slot = document.elementFromPoint(e.clientX, e.clientY);
  const free = slot && slot.closest && slot.closest('.abv-slot.free');
  if (free) return abriPutSlot(+free.dataset.k);
  const r = cv.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
    LASTRECT = { left: e.clientX - 36, top: e.clientY - 48, width: 72, height: 96 };
    tapCell(cellAt(e));
  } else render();
});
addEventListener('pointercancel', () => {
  document.documentElement.classList.remove('dragging');
  if (HD && HD.g) HD.g.remove();
  HD = null;
});
$('#round').addEventListener('click', () => {
  if (!S.busy && ov.hidden) runInfo();
});
$('#event').addEventListener('click', () => {
  if (S.busy || !ov.hidden) return;
  const w = Z.waveList(G),
    fz = Z.frenzy(G),
    dm = Z.dmgBonus(G.night);
  SFX.play('ui');
  show(_t`<h2 class="pw">Nuit ${G.night}</h2>${G.event.p ? `<p class="poem">${G.event.p}</p>` : ''}<p><b>${G.event.n}</b> : ${G.event.d}.</p>${Z.pressure(G.night) ? _t`<p>${ii('drop')} <b>Nuit rouge</b> : 15 % de zombies en plus, puis une mutation instable et une relique à l’aube.</p>` : ''}${Z.respite(G.night, G) ? _t`<p>${ii('moon')} <b>Nuit de répit</b> : 30 % de zombies en moins.</p>` : ''}${Z.bigNight(G, w) ? _t`<p>${ii('skull')} <b>Nuit de boss : ${bossName(G.night)}</b>. Il sort par la route de ton Tank le plus solide, chaque boss en renfort par celle du Tank suivant (en rouge sur le plateau), au milieu de la nuit. ${Z.ZT[Z.leadBoss(G.night) || 'boss'].info.replace(/^[^:]*: /, '')}.</p>` : ''}${fz ? _t`<p>${ii('drop')} <b>Frénésie meurtrière</b>  : +${fz} % de PV pour tous les zombies (+10 % de plus chaque nuit).</p>` : ''}
  <div class="deck">${Z.ZK.filter(k => w[k])
    .map(
      k =>
        `<div class="dk" style="--cc:var(--z-${k})"><span class="ztk-i big" style="background-image:url('${sprUrl('z_' + k)}')"></span><span><b>${plural(w[k], ...ZN[k])}</b>${Z.ZT[k].info}</span></div>`,
    )
    .join('')}</div><button type="button" class="go" data-a="closeov">Fermer</button>`);
});
$('#fams').addEventListener('click', e => {
  const t = e.target.closest('[data-tok=mut]');
  if (!t || !ov.hidden) return;
  const m = Z.MUTS[G.muts[0]];
  SFX.play('ui');
  show(
    _t`<h2 class="pw">Mutation instable</h2><p><b>${m.n}</b> : ${m.d}.</p><p>Instable, elle ne dure que jusqu’à la prochaine (toutes les 5 nuits).</p><button type="button" class="go" data-a="closeov">Fermer</button>`,
  );
});
const cellAt = e => {
  const r = cv.getBoundingClientRect(),
    x = ((e.clientX - r.left) / r.width) * L,
    y = ((e.clientY - r.top) / r.height) * L;
  return clamp(Math.floor(y / T), 0, Z.N - 1) * Z.N + clamp(Math.floor(x / T), 0, Z.N - 1);
};
cv.addEventListener('click', e => {
  if (S.skipClick) {
    S.skipClick = false;
    return;
  }
  const i = cellAt(e);
  // v272 : retour visuel du toucher (rebond de la pièce, ou poussière sur une case vide quand rien n'est en main)
  try {
    if (G && !S.dawnWait) {
      if (G.grid[i] || i === Z.C) boardTapFx(i, false);
      else if (i !== Z.C && S.sel === null && S.moveFrom === null && S.bsel == null) boardTapFx(i, true);
    }
  } catch (x) {}
  tapCell(i);
});
// murs en ligne : appuyer sur la 1ʳᵉ case, glisser jusqu'à 4 cases, relâcher
const lineCard = () => (!S.busy && Z.LINE.includes(selCard()) ? selCard() : null);
cv.addEventListener('pointerdown', e => {
  const t = lineCard(),
    i = cellAt(e);
  if (!t || selCost() > (G.energy ?? 0) || !Z.canPlace(G, t, i)) return;
  S.drag = { a: i, cells: [i] };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (x) {}
});
cv.addEventListener('pointermove', e => {
  if (!S.drag) return;
  const t = lineCard();
  if (!t) {
    S.drag = null;
    return;
  }
  const c = Z.lineCells(G, t, S.drag.a, cellAt(e), selReuse());
  if (c.length !== S.drag.cells.length) {
    S.drag.cells = c;
    SFX.play('ui');
  }
});
cv.addEventListener('pointerup', e => {
  if (!S.drag) return;
  const cells = S.drag.cells;
  S.drag = null;
  if (cells.length > 1) {
    S.skipClick = true;
    placeLineUI(cells);
  }
});
cv.addEventListener('pointercancel', () => {
  S.drag = null;
});
// curseur de la souris sur le plateau : clic possible, pose interdite, glisser
function curAt(i) {
  if (!G || S.dawnWait) return '';
  if (S.drag) return 'g';
  if (S.busy) {
    if (S.sel !== null && S.sel >= 0 && Z.U[S.hand[S.sel]].react) return 'c';
    if (!(S.pause && S.sel === null)) return '';
  }
  if (S.bsel != null) return 'c';
  if (S.sel === null) return S.moveFrom !== null || G.grid[i] ? 'c' : '';
  const t = selCard();
  return t && selCost() <= (G.energy ?? 0) && Z.canPlace(G, t, i) ? 'c' : 'i';
}
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  let k = '';
  try {
    k = curAt(cellAt(e));
  } catch (x) {}
  if (cv.dataset.cu !== k) cv.dataset.cu = k;
});
// une carte de construction posée pour la 1ʳᵉ fois passe de la main aux cartes « Encore » et reste choisie
function useBuild(t) {
  if (S.sel >= 0) {
    S.hand.splice(S.sel, 1);
    S.used.push(t);
    S.sel = -S.used.length;
  }
}
// carte à tracer dont toutes les cases sont posées : elle quitte la main (défausse)
function spentTrace(t) {
  if (!Z.isTrace(t) || Z.charges(G, t, true) > 0) return;
  const n = S.used.filter(x => x === t).length;
  S.used = S.used.filter(x => x !== t);
  for (let k = 0; k < n; k++) S.discard.push(t);
  S.sel = null;
}
// statistiques : nombre de fois où chaque carte est jouée (toutes parties confondues)
function countPlay(t) {
  const b = Z.baseOf(t);
  if (Z.isUnit(b)) {
    const p = (G.pl = G.pl || []);
    if (!p.includes(b)) p.push(b);
  }
  if (G.daily) return;
  const c = META.played || (META.played = {});
  c[b] = (c[b] || 0) + 1;
  saveMeta(META);
}
function placeLineUI(cells) {
  const t = selCard(),
    re = selReuse(),
    gd = guideStep();
  if (gd && !cells.every(i => guideOk(gd, i))) return;
  if (Z.lineCost(G, t, cells.length, re) > G.energy) return;
  if (!re) countPlay(t);
  tuto(1);
  useBuild(t);
  Z.placeLine(G, t, cells, R, re);
  spentTrace(t);
  syncBoard();
  S.moveFrom = null;
  S.inspect = null;
  cells.forEach(j => {
    facing[j] = null;
    const p = tc(j);
    addFX({ type: 'ring', x: p.x, y: p.y, r: 30, c: '#f2b33d', dur: 350 });
  });
  const q = tc(cells[cells.length - 1]);
  floatTxt(
    q.x,
    q.y - 14,
    _t`${cells.length} cases` + (Z.charges(G, t, true) > 0 ? _t` · encore ${Z.charges(G, t, true)}` : ''),
    '#f2b33d',
  );
  SFX.play('place');
  save();
  render();
}
/* v189 : bonus de dégâts lisibles. Chaque famille de bonus a sa couleur, la même partout :
   pastille ⚔ sur la carte, liens vers la source quand on touche une unité, fiche, message à la pose. */
const BONC = {
  lamp: '#ffd84a',
  radio: '#6cc3ff',
  squad: '#ffb02e',
  dog: '#d9a66b',
  syn: '#c58cff',
  lvl: '#9fd86b',
  gold: '#f2c23d',
  trait: '#ff9a7a',
  eq: '#8fd3c7',
  upg: '#f2b33d',
  relic: '#e58cff',
  alarm: '#ff6b6b',
  sol: '#cccccc',
  plan: '#e0b070',
};
// bonus qui dépendent de la place sur la carte (ceux qu'une pose ou un déplacement fait gagner ou perdre)
const POSK = ['lamp', 'radio', 'squad', 'dog', 'syn', 'sol', 'plan'];
// dégâts d'une unité : base, bonus détaillés, total par attaque (les tirs lents comptent leurs bonus fixes × leur intervalle)
function dmgInfo(i) {
  const u = G.grid[i];
  if (!u || !Z.U[u.t]) return null;
  const D = Z.stat(G, u.t);
  if (!D.dmg) return null;
  const P = Z.dmgParts(G, i).filter(p => S.busy || p.k !== 'alarm'),
    bon = P.reduce((a, p) => a + (p.s ? 0 : p.v), 0),
    sv = P.reduce((a, p) => a + (p.s ? p.v : 0), 0),
    sl = D.every > 1 && bon > 0 ? D.every : 1;
  return { P, base: D.dmg - sv, bonus: bon + sv, total: D.dmg + bon * sl, slow: sl, hits: Z.coupsDe(G, i, u, D) };
}
const bpill = (p, v) =>
  `<span class="bp" style="--c:${BONC[p.k] || '#fff'}">${v > 0 ? '+' : '−'}${Math.abs(v)} ${p.n}</span>`;
// photo des bonus de chaque unité, avant une pose ou un déplacement
function dmgSnap() {
  const m = new Map();
  G.grid.forEach((u, j) => {
    if (u && Z.U[u.t] && Z.stat(G, u.t).dmg) m.set(u, Z.dmgParts(G, j));
  });
  return m;
}
// après une pose ou un déplacement : « Bonus +1 Projecteur · +1 Escouade » sur chaque unité qui gagne (ou perd) un bonus
function bonusMsg(before) {
  if (!before) return;
  try {
    DMGC.t = -1e9;
    PGC.k = '';
  } catch (e) {}
  G.grid.forEach((u, j) => {
    if (!u || !Z.U[u.t] || !Z.stat(G, u.t).dmg) return;
    const now = Z.dmgParts(G, j).filter(p => !p.s && p.k !== 'alarm'),
      old = before.get(u),
      q = tc(j);
    const sum = L => {
      const m = {};
      L.forEach(p => {
        const k = p.k + '|' + p.n;
        m[k] = m[k] || { k: p.k, n: p.n, v: 0 };
        m[k].v += p.v;
      });
      return m;
    };
    const A = sum(now.filter(p => old || p.n !== _t('Légendaire'))),
      B = old ? sum(old.filter(p => !p.s && p.k !== 'alarm')) : {},
      up = [],
      dn = [];
    for (const k in A) {
      const d = A[k].v - (B[k] ? B[k].v : 0);
      if (d > 0) up.push(`+${d} ${A[k].n}`);
    }
    for (const k in B) {
      const d = B[k].v - (A[k] ? A[k].v : 0);
      if (d > 0) dn.push(`−${d} ${B[k].n}`);
    }
    const f = (txt, c, dy, dl) =>
      floats.push({ x: q.x, y: q.y + dy, txt, c, sz: 14, tw: 300, bg: 1, dur: 2400, t0: performance.now() + dl });
    if (up.length) f(_t('Bonus ') + up.join(' · '), '#ffd25a', -34, old ? 0 : 450);
    if (dn.length) f(dn.join(' · '), '#c9b8a6', up.length ? -14 : -34, old ? 0 : 450);
    if (up.length) {
      addFX({ type: 'ring', x: q.x, y: q.y, r: 30, c: '#ffd25a', dur: 500 });
    }
  });
}
// fiche d'une unité, en pastilles : PV, dégâts, portée, victimes, puis le détail des bonus de dégâts
// v362 : une fiche d'unité qui plante ne doit plus figer la bande d'info (l'ancien texte restait affiché) :
// fiche minimale, et l'erreur en petit pour la capture d'écran (Amine teste sur téléphone, sans console)
function ficheUnite(u) {
  try {
    return unitLine(u);
  } catch (e) {
    signalerErreur(e);
    return `<div class="uf"><div class="uf-r"><b>${cardName(u.t)}</b> ${ii('heart')} ${u.hp}/${Z.maxHp(G, u)}</div></div>`;
  }
}
function unitLine(u) {
  const tr = Z.TRAITS[u.trait],
    D = Z.U[u.t],
    St = Z.stat(G, u.t),
    lv = Z.talSpent(u),
    k = u.kills || 0,
    i = G.grid.indexOf(u),
    ro = Z.roleOf(u.t),
    mx = Z.maxHp(G, u);
  const chip = (c, h, t) => `<span class="chip ${c}"${t ? ` title="${t}"` : ''}>${h}</span>`,
    bar = (f, c) =>
      `<i class="bar"><i style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%${c ? ';background:' + c : ''}"></i></i>`;
  const di =
    i >= 0
      ? dmgInfo(i)
      : St.dmg
        ? { P: [], base: St.dmg, bonus: 0, total: St.dmg + Z.unitDmg(u), slow: 1, hits: St.hits || 1 }
        : null;
  const head =
    `<b>${cardName(u.t)}</b>` +
    (ro ? ` ${ink(ro)}<b>${Z.ROLES[ro].n}</b>` : '') +
    (u.gold ? _t` <b class="gold">${stars(u)} doré</b>` : '') +
    (D.evo ? _t(' <b class="evo">✦ évolution</b>') : '') +
    (u.ed && Z.EDS[u.ed] ? ` <b class="edl ed-${u.ed}">${Z.EDS[u.ed].n}</b>` : '');
  const r1 = [
    chip('hp', ii('heart') + ` ${u.hp}/${mx}` + bar(u.hp / mx, u.hp / mx > 0.4 ? '' : '#e5484d'), _t('Points de vie')),
  ];
  if (di)
    r1.push(
      chip(
        'atk' + (di.bonus > 0 ? ' up' : ''),
        ink('atk') + ` ${di.total}` + (di.hits > 1 ? `<small>×${di.hits}</small>` : ''),
        _t('Dégâts par attaque'),
      ),
    );
  if (St.heal || St.mech) r1.push(chip('heal', '✚ ' + (St.heal || St.mech), St.heal ? _t('Soin') : _t('Réparation')));
  if (St.rng > 1 || St.hrng > 1)
    r1.push(
      chip(
        'rng',
        ii('binoc') + ' ' + (St.hrng > 1 ? St.hrng : St.rng + (u.perch ? 1 : 0) + Z.porteeLiee(G, i, u)),
        _t('Portée'),
      ),
    );
  // v411 : l'expérience compte les zombies tués et les PV soignés ou réparés (5 PV = 1 zombie)
  const xp = Z.xpOf(u),
    nx = Z.lvKills(Z.lvOf(xp) + 1),
    pv = Z.lvKills(Z.lvOf(xp)),
    xpBar = seen('lvl') ? bar((xp - pv) / Math.max(1, nx - pv), '#9fd86b') : '';
  if (D.dmg)
    r1.push(
      chip(
        'kill',
        ii('skull') + ` ${k}` + xpBar,
        seen('lvl') ? _t`${k} zombies tués · niveau suivant à ${nx}` : _t('Zombies tués'),
      ),
    );
  else if (St.heal || St.mech || Z.isRepairer(u.t))
    r1.push(
      chip(
        'kill',
        '✚ ' + (u.care || 0) + xpBar,
        seen('lvl') ? _t`${u.care || 0} PV soignés ou réparés · 5 PV = 1 zombie tué` : _t('PV soignés ou réparés'),
      ),
    );
  if (lv) r1.push(chip('lv', _t('N') + lv, _t`niveau ${lv} : ${lv} talent${lv > 1 ? 's' : ''}`));
  let r2 = '';
  if (di && di.bonus > 0)
    r2 =
      `<div class="uf-r uf-b">${ink('atk')}<b class="eqs">${di.total} =</b><span class="bp base">${di.base}</span>` +
      di.P.map(p => bpill(p, p.v)).join('') +
      (di.slow > 1 ? `<span class="bp base">${_t`bonus ×${di.slow} (tir lent)`}</span>` : '') +
      `</div>`;
  const x = [];
  if (ro === 'tank') x.push(_t`provoque à ${Z.TAUNT} cases, bloque 1 coup sur 3`);
  if (ro && !St.dmg && Z.squad(G, i)) x.push(_t('<b>escouade</b> (+1 soin)'));
  if (tr && !tr.dmgB && tr.n) x.push(`<b>${tr.n}</b> (${tr.d})`);
  if (u.leg) x.push(_t`souvenir de <b>${u.leg}</b> (+2 PV)`);
  // v276 : matière, perchoir, enclos, feu
  const kw = cardKeyword(u.t);
  if (u.perch)
    x.push(_t`<b>perché</b> sur ${cardName(u.perch.t)} (${u.perch.hp}/${Z.maxHp(G, u.perch)} PV) : +1 portée`);
  else if (kw) x.push(`<b>${kw[0]}</b> : ${kw[1]}`);
  if (i >= 0 && Z.isUnit(u.t) && Z.enclosed(G).includes(i))
    x.push(_t('dans un <b>enclos</b> : −1 dégât par coup reçu'));
  const w = i >= 0 ? Z.wallAt(G, i) : null;
  if (w && w.fireT > 0) x.push(_t('<b>en feu</b> : −1 PV par tour'));
  const g = Z.wallGroup(G, i);
  if (g.length > 1)
    x.push(
      _t`<b>rempart de ${g.length} murs</b> : ${g.reduce((a, k) => a + G.grid[k].hp, 0)}/${g.reduce((a, k) => a + Z.maxHp(G, G.grid[k]), 0)} PV en commun`,
    );
  if (u.scar) x.push(_t('<b>cicatrice</b> : la prochaine chute sera fatale'));
  // v386 : piège durable, son état et son usure
  if (Z.isDurableTrap(u)) x.push(trapStateLine(u));
  if (Z.eqOf(u).length)
    x.push(
      Z.eqOf(u)
        .map(t => ii(EQIC[t] || 'pack') + ' ' + Z.U[t].n)
        .join(', '),
    );
  return `<div class="uf"><div class="uf-r">${head}</div><div class="uf-r">${r1.join('')}</div>${r2}${x.length ? `<div class="uf-x">${x.join(' · ')}</div>` : ''}</div>`;
}
// v386 : ligne d'état d'un piège durable dans sa fiche (bloqué ou armé, puissance actuelle, usure)
function trapStateLine(u) {
  const life = Z.trapLife(G, u),
    wear = u.wear || 0,
    kind = Z.trapKind(u.t);
  const etat = u.off ? _t('<b class="trap-off">bloqué</b> : réarme-le, ou place un technicien') : _t('<b>armé</b>');
  // v387 : un piège qui s'émousse montre sa puissance actuelle sur sa puissance de départ
  const force = kind === 'decay' && !u.off ? ' · ' + _t`puissance <b>${Z.trapPower(G, u)}</b>/${Z.trapBase(G, u)}` : '';
  const usure = kind === 'flow' ? _t`usure ${wear}/${life} passages` : _t`usure ${wear}/${life} nuits`;
  return etat + force + ' · ' + usure;
}
// v386 : boutons d'un piège posé, le jour : réarmer (s'il est bloqué) et désamorcer
function boutonsPiege(i) {
  if (S.busy || i == null || !G.grid[i]) return '';
  let h = '';
  if (Z.isDurableTrap(G.grid[i]) && G.grid[i].off)
    h += ` <button type="button" class="recall" data-a="rearm"${Z.canRearm(G, i) ? '' : ' disabled'}>${_t`Réarmer (${Z.REARM_COST})`}</button>`;
  if (Z.canDisarm(G, i)) h += ` <button type="button" class="recall" data-a="disarm">${_t('Désamorcer')}</button>`;
  return h;
}
// v386 : réarmer ou désamorcer le piège choisi (le désamorcer renvoie sa carte en défausse)
function actionPiege(quoi) {
  const i = S.moveFrom ?? S.inspect;
  if (i == null || S.busy) return;
  snapUndo();
  const fait = quoi === 'rearm' ? Z.rearm(G, i) : Z.disarm(G, i);
  if (!fait) {
    UNDO.pop();
    return;
  }
  const p = tc(i);
  addFX({ type: 'ring', x: p.x, y: p.y, r: 30, c: quoi === 'rearm' ? '#9ee08a' : '#e0b44a', dur: 350 });
  floatTxt(p.x, p.y - 14, quoi === 'rearm' ? _t('Réarmé') : _t('Désamorcé'), quoi === 'rearm' ? '#9ee08a' : '#e0b44a');
  SFX.play('back');
  if (quoi === 'disarm') {
    facing[i] = null;
    S.moveFrom = null;
    S.inspect = null;
  }
  syncBoard();
  save();
  render();
}
/* conseils au bon moment : une bulle, une seule fois par joueur, la première fois qu'une situation se présente */
const HINTS = {
  fuse:
    ii('star') +
    _t(
      ' <b>Fusion !</b> 3 unités identiques deviennent une nouvelle carte avec une étoile de plus : plus de PV, +1 dégât, 2 places libérées, et les 3 cartes repartent dans ta défausse.',
    ),
  evo: _t(
    '✦ <b>Évolution !</b> Certaines paires de cartes posées côte à côte deviennent une nouvelle carte unique, et les deux cartes repartent dans ta défausse. Il en existe d’autres à découvrir : retrouve-les dans la Collection, page Évolutions secrètes.',
  ),
  lien:
    ii('medal') +
    _t(
      ' <b>Cartes liées.</b> Des cartes en aident d’autres : <b>Renfort</b> agit tant que la carte est sur le plateau, <b>À la pose</b> quand tu la poses, <b>Dernier souffle</b> quand elle tombe la nuit.',
    ),
  squad:
    ink('tank') +
    ink('heal') +
    ink('dps') +
    _t(' <b>Escouade !</b> Un Tank, un Soin et un DPS voisins gagnent chacun +1 dégât (ou +1 soin).'),
  cap:
    ink('cap') +
    _t(
      ' <b>Limite d’unités atteinte.</b> Fusionne des unités identiques, ou rappelle-en une dans la réserve (touche-la, puis « Rappeler »). Murs, pièges et postes ne comptent pas.',
    ),
  post:
    ii('post') +
    _t(
      ' <b>Amélioration de l’abri.</b> Les postes s’installent sur l’abri (touche-le pour les voir) : 2 emplacements, puis 3 à la nuit 5 et 4 à la nuit 10. Porte-voix, Monsieur Paille et Projo donnent un coup par nuit : leur bouton apparaît sur le plateau.',
    ),
  equip:
    ii('pack') +
    _t(
      ' <b>Équipement.</b> Il reste sur l’unité, même rappelée. Une unité porte un seul exemplaire de chaque équipement.',
    ),
  ko:
    ii('band') +
    _t(
      ' <b>Unité blessée.</b> Elle part en réserve avec ses étoiles et ses niveaux, et revient après 3 nuits de repos. Attention : sa prochaine chute sera fatale.',
    ),
  red:
    ii('drop') +
    _t(
      ' <b>Nuit rouge ce soir.</b> 15 % de zombies en plus. À l’aube : une nouvelle mutation instable et une relique pour toi.',
    ),
  boss:
    ii('skull') +
    _t(
      ' <b>Nuit de boss.</b> Toutes les 10 nuits, un boss mène la horde : le Colosse (nuit 10), la Mère (20), le Patient Zéro (30). Il sort par la route la plus proche de ton Tank le plus solide, et chaque boss en renfort (nuits 20 et 30) par celle du Tank suivant ; un boss sans Tank prend une route au hasard. Les routes s’affichent en rouge dès le jour. Pas de pause la nuit : prépare son chemin avec murs, Tank et pièges. Il fait 10 dégâts par coup et frappe l’abri sans mourir.',
    ),
  mere:
    ii('skull') +
    _t(
      ' <b>La Mère attaque ce soir.</b> Elle pond un rampant tous les 4 tours, et en libère 2 en mourant. Les rampants passent sous les murs : garde des tireurs près de l’abri.',
    ),
  zero:
    ii('skull') +
    _t(
      ' <b>Le Patient Zéro, boss final.</b> Plus fragile que le Colosse mais plus rapide : les zombies autour de lui accélèrent. Abats-le vite, les munitions anti-Colosse marchent aussi sur lui.',
    ),
  respite:
    ii('moon') +
    _t(
      ' <b>Nuit de répit.</b> 30 % de zombies en moins après le boss… mais la frénésie meurtrière, elle, ne s’arrête pas : chaque nuit, +10 % de PV et de dégâts.',
    ),
  mut:
    svg('mut') +
    _t(
      ' <b>Mutation instable.</b> La horde a un affixe pendant 5 nuits (voir l’icône en haut). Puis une autre mutation instable le remplace.',
    ),
};
const HQ = [];
let hintEl = null,
  hintT = 0;
function hint(k) {
  if (!HINTS[k]) return;
  META.hints = META.hints || {};
  if (META.hints[k]) return;
  META.hints[k] = 1;
  saveMeta(META);
  HQ.push(HINTS[k]);
  showHint();
}
function showHint() {
  if (hintEl && !hintEl.hidden) return;
  if (!ov.hidden) {
    setTimeout(showHint, 1000);
    return;
  }
  const t = HQ.shift();
  if (!t) return;
  if (!hintEl) {
    hintEl = document.createElement('div');
    hintEl.className = 'hint';
    hintEl.setAttribute('role', 'status');
    document.body.appendChild(hintEl);
    hintEl.addEventListener('click', () => {
      hintEl.hidden = true;
      clearTimeout(hintT);
      setTimeout(showHint, 250);
    });
  }
  hintEl.innerHTML = t + _t('<small>Touche pour fermer</small>');
  hintEl.hidden = false;
  SFX.play('ui');
  clearTimeout(hintT);
  hintT = setTimeout(() => {
    hintEl.hidden = true;
    setTimeout(showHint, 300);
  }, 8000);
}
function checkHints() {
  try {
    if (!G || !S) return;
    if (Z.unitesLiees(G) >= 2) hint('lien');
    if (G.grid.some((u, i) => u && Z.squad(G, i))) hint('squad');
    if (Z.unitCount(G) >= Z.unitCap(G)) hint('cap');
    if ((G.abri || []).some(Boolean)) hint('post');
    if (G.grid.some(u => u && Z.eqOf(u).length)) hint('equip');
    if ((G.bench || []).some(u => u.koUntil)) hint('ko');
    if (G.muts && G.muts.length) hint('mut');
    if (!S.busy && ov.hidden) {
      if (Z.bigNight(G)) {
        hint('boss');
        const L = Z.leadBoss(G.night);
        if (L && L !== 'boss') hint(L);
      } else if (Z.pressure(G.night)) hint('red');
      if (Z.respite(G.night, G)) hint('respite');
    }
  } catch (e) {}
}
// fusion ou évolution juste après une pose ou un déplacement : effets, son, et découverte enregistrée dans la collection
// mergeFx lance aussi les ajouts inscrits par avant('mergeFx', …) et apres('mergeFx', …)
function mergeFx(m) {
  return avecAjouts('mergeFx', mergeFxBase, this, arguments);
}
function mergeFxBase(m) {
  if (!m || typeof m !== 'object') return;
  const p = tc(m.i),
    now = performance.now();
  MERGE = { i: m.i, from: m.from || (m.j != null ? [m.j] : []), t: now };
  const pull = (j, c) => {
    const q = tc(j);
    facing[j] = null;
    addFX({ type: 'tracer', x1: q.x, y1: q.y, x2: p.x, y2: p.y, c, w: 3, dur: 450 });
    burst(q.x, q.y, c, 12, 0.09, 2);
  };
  if (m.k === 'fuse') {
    hint('fuse');
    ach('fuse');
    m.from.forEach(j => pull(j, '#f2c23d'));
    addFX({ type: 'ring', x: p.x, y: p.y, r: 64, c: '#f2c23d', dur: 650 });
    addFX({ type: 'flash', x: p.x, y: p.y, r: 32, c: 'rgba(255,210,90,.8)', dur: 420, light: T * 1.5 });
    floatTxt(p.x, p.y - 22, _t`Fusion ! ${cardName(m.t)} ${'★'.repeat(m.gold || 1)}`, '#f2c23d', 16);
    SFX.play('fuse');
  }
  if (m.k === 'evo') {
    hint('evo');
    pull(m.j, '#c58cff');
    addFX({ type: 'ring', x: p.x, y: p.y, r: 72, c: '#c58cff', dur: 750 });
    addFX({ type: 'flash', x: p.x, y: p.y, r: 36, c: 'rgba(200,150,255,.85)', dur: 500, light: T * 1.6 });
    burst(p.x, p.y, '#e0c8ff', 18, 0.12, 2.5);
    floatTxt(p.x, p.y - 22, _t`Évolution : ${Z.U[m.t].n} !`, '#d9b8ff', 16);
    SFX.play('evo');
    META.evo = META.evo || [];
    if (!META.evo.includes(m.t)) {
      META.evo.push(m.t);
      saveMeta(META);
      floatTxt(p.x, p.y + 6, _t('Nouvelle découverte'), '#ffffff', 13);
    }
  }
  shake(now, 4);
  achCheck();
}
// v347 : réactions en chaîne. Écart entre deux maillons, et compteur affiché au plus long de la chaîne.
const CHAIN_GAP = 140;
function chainFx(e) {
  const p = tc(e.i),
    n = (G && G.chainN) || 1;
  setTimeout(() => {
    floatTxt(p.x, p.y - 34, _t`Chaîne ×${e.dp + 1}`, '#ffd25a', 16 + Math.min(10, 2 * e.dp));
    if (e.dp >= 2) vib(40);
  }, CHAIN_GAP * e.dp);
  if (n >= 3 && e.dp >= 2 && !(G.chainAch >= G.night)) {
    G.chainAch = G.night;
    setTimeout(() => floatTxt(CEN.x, CEN.y - 60, _t('Réaction en chaîne !'), '#ffd25a', 24), CHAIN_GAP * (e.dp + 1));
  }
}
// v418 : nom d'un combo d'éléments, gros et coloré, avec le son de son élément
const COMBO_SND = {
  feu: 'ignite',
  gaz: 'boom',
  eau: 'smoke',
  courant: 'zap',
  gel: 'shatter',
  huile: 'smoke',
  sang: 'eat',
};
// v452 (Amine : la Curée remplissait l'écran) : un même combo ne s'affiche qu'une fois toutes les COMBO_REPOS ms ;
// entre-temps il est seulement noté dans le carnet, ses propres animations (flammes, courant…) restent
const COMBO_REPOS = 5000,
  COMBO_VU = {};
function comboFx(e) {
  const maintenant = performance.now(),
    cle = e.id || e.txt;
  if (maintenant - (COMBO_VU[cle] || -1e9) < COMBO_REPOS) {
    if (typeof carnetCombo === 'function') carnetCombo(e);
    return;
  }
  COMBO_VU[cle] = maintenant;
  const p = tc(e.i),
    c = ELEM_COULEUR[e.el] || e.c || '#ffd25a';
  // v452 (nuit épurée) : on voit la cause. Un trait de lumière part de la carte qui déclenche jusqu'à la zone, les
  // deux cases clignotent, puis un seul nom, plus gros que tout le reste.
  const vol = e.src >= 0 ? comboGeste(e.src, e.i, c) : 0;
  plusTard(() => {
    const nom = floatTxt(p.x, p.y - 40, e.txt, c, COMBO_NOM_TAILLE);
    if (nom) nom.pop = 2;
  }, vol);
  caseClignote(e.i, c, vol);
  addFX({ type: 'ring', x: p.x, y: p.y, r: 90, c, dur: 520 });
  shake(performance.now(), e.el === 'gaz' ? 10 : 5);
  vib(30);
  try {
    SFX.play(COMBO_SND[e.el] || 'boom');
  } catch (x) {}
  // v448 : le carnet note le combo (découverte, record, médaille)
  if (typeof carnetCombo === 'function') carnetCombo(e);
}

// v452 : le nom d'un combo, le plus gros texte de la nuit (seuls les coups énormes le dépassent)
const COMBO_NOM_TAILLE = 28,
  COMBO_VOL = 260; // ms : durée du trait de la cause jusqu'à la zone
// trait lumineux en arc de la case src à la case i (couleur de l'élément) ; renvoie sa durée
function comboGeste(src, i, c) {
  const a = tc(src),
    b = tc(i),
    mx = (a.x + b.x) / 2,
    my = Math.min(a.y, b.y) - T * 1.2;
  caseClignote(src, c, 0);
  addFX({
    type: 'fn',
    dur: COMBO_VOL + 220,
    fn: p => {
      const q = Math.min(1, p * ((COMBO_VOL + 220) / COMBO_VOL)),
        fin = Math.max(0, (p * (COMBO_VOL + 220) - COMBO_VOL) / 220),
        pt = s => ({
          x: (1 - s) * (1 - s) * a.x + 2 * (1 - s) * s * mx + s * s * b.x,
          y: (1 - s) * (1 - s) * (a.y - T * 0.3) + 2 * (1 - s) * s * my + s * s * b.y,
        });
      ctx.globalAlpha = 1 - fin;
      ctx.strokeStyle = c;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.shadowColor = c;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      const d = Math.max(0, q - 0.45);
      for (let k = 0; k <= 12; k++) {
        const m = pt(d + ((q - d) * k) / 12);
        k ? ctx.lineTo(m.x, m.y) : ctx.moveTo(m.x, m.y);
      }
      ctx.stroke();
      const tete = pt(q);
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(tete.x, tete.y, 6 * (1 - fin), 0, 7);
      ctx.fill();
    },
  });
  return COMBO_VOL;
}
// la case clignote deux fois dans la couleur de l'élément
function caseClignote(i, c, delai) {
  const p = tc(i);
  plusTard(
    () =>
      addFX({
        type: 'fn',
        dur: 700,
        fn: q => {
          ctx.globalAlpha = Math.max(0, Math.sin(q * Math.PI * 2)) * (1 - q * 0.5);
          ctx.strokeStyle = c;
          ctx.lineWidth = 3;
          ctx.shadowColor = c;
          ctx.shadowBlur = 12;
          ctx.strokeRect(p.x - T / 2 + 3, p.y - T / 2 + 3, T - 6, T - 6);
        },
      }),
    delai,
  );
}

/* ---------- v427 : animations des combos d'éléments ----------
   Choix d'Amine sur la page de démo : Embrasement A (le feu court de case en case), Électrocution B (une onde
   bleue traverse l'eau et frappe chaque zombie quand elle l'atteint). Tout se dessine dans drawFX (type 'fn'). */
const EMB_PAS = 170, // ms entre deux cases de la flaque qui prennent feu
  ZAP_PAS = 110, // ms pour que l'onde du courant avance d'une case
  FB_VOL = 320; // ms de vol des gouttes de la Boule de feu
// plus tard, sans bloquer : tout de suite si d est nul
const plusTard = (f, d) => (d > 0 ? setTimeout(f, d) : f());
// halo qui grandit puis s'efface (rgb : « r,g,b »)
function halo(x, y, r0, r1, rgb, dur, a = 0.9) {
  addFX({
    type: 'fn',
    dur,
    fn: p => {
      const r = r0 + (r1 - r0) * (1 - (1 - p) * (1 - p)),
        g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a * (1 - p)})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    },
  });
}
// tout le plateau s'éclaire un instant (gros combos)
function eclairEcran(rgb, a, dur) {
  addFX({
    type: 'fn',
    dur,
    fn: p => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(${rgb},${a * (1 - p) * (1 - p)})`;
      ctx.fillRect(-T * 4, -T * 4, T * (Z.N + 8), T * (Z.N + 8));
    },
  });
}
// éclair en zigzag (graine : même forme pendant un instant, puis il crépite)
function zigzag(x1, y1, x2, y2, graine, a, w = 1) {
  const r = rng(Math.floor(graine) * 97 + 13),
    n = 8,
    dx = x2 - x1,
    dy = y2 - y1,
    L = Math.hypot(dx, dy) || 1,
    px = -dy / L,
    py = dx / L;
  const pts = [[x1, y1]];
  for (let k = 1; k < n; k++) {
    const o = (r() - 0.5) * L * 0.25;
    pts.push([x1 + (dx * k) / n + px * o, y1 + (dy * k) / n + py * o]);
  }
  pts.push([x2, y2]);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = ctx.lineCap = 'round';
  [
    [8 * w, `rgba(80,160,255,${0.35 * a})`],
    [3.5 * w, `rgba(150,215,255,${0.7 * a})`],
    [1.5 * w, `rgba(255,255,255,${a})`],
  ].forEach(([lw, c]) => {
    ctx.lineWidth = lw;
    ctx.strokeStyle = c;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  });
  ctx.restore();
}
// Embrasement : chaque case de la flaque prend feu à son tour (dp pas depuis la case touchée)
function embraseFx(e) {
  const d = Math.min(12, e.dp || 0) * EMB_PAS + (e.fb ? FB_VOL : 0);
  FEU_DEB.set(e.i, performance.now() + d);
  if (FEU_DEB.size > 300) FEU_DEB.clear();
  plusTard(() => {
    const p = tc(e.i);
    halo(p.x, p.y, T * 0.2, T * 1.1, '255,235,170', 320);
    addFX({ type: 'flash', x: p.x, y: p.y, r: 34, c: 'rgba(255,140,40,.8)', dur: 360, light: T * 2 });
    burst(p.x, p.y, '#ff8a2a', 10, 0.12, 3);
    if (e.dp) SFX.play('ignite', 0.25);
  }, d);
}
// Électrocution : onde bleue qui part de e.i et traverse l'eau (cases e.cells), étincelles sur les bords
function ondeFx(e) {
  const cells = e.cells || [e.i],
    o = tc(e.i),
    vit = T / ZAP_PAS,
    loin = Math.max(T, ...cells.map(j => Math.hypot(tc(j).x - o.x, tc(j).y - o.y) + T * 0.5)),
    retard = e.big ? 200 : 0,
    dur = loin / vit + 450;
  plusTard(
    () =>
      addFX({
        type: 'fn',
        dur,
        fn: (p, now) => {
          const el = p * dur,
            R = el * vit,
            fin = 1 - p;
          ctx.globalAlpha = 1;
          surfBlobPath(cells, T * 0.48, T * 0.41, 0.08);
          ctx.clip();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(90,180,255,${0.28 * fin})`;
          ctx.beginPath();
          ctx.arc(o.x, o.y, R, 0, 7);
          ctx.fill();
          [0, 1, 2].forEach(k => {
            const rr = R - k * T * 0.6;
            if (rr <= 0) return;
            ctx.lineWidth = 7 - k * 2;
            ctx.strokeStyle = `rgba(170,230,255,${fin * (1 - k * 0.3)})`;
            ctx.beginPath();
            ctx.arc(o.x, o.y, rr, 0, 7);
            ctx.stroke();
          });
          // étincelles sur le bord de l'eau déjà atteinte
          const g = rng(Math.floor(now / 70) * 31 + 7);
          for (let k = 0; k < 10; k++) {
            const [x0, y0] = surfCenter(cells[Math.floor(g() * cells.length)]),
              an = g() * 6.28,
              x = x0 + Math.cos(an) * T * 0.44,
              y = y0 + Math.sin(an) * T * 0.38;
            if (Math.hypot(x - o.x, y - o.y) < R)
              zigzag(x, y, x + (g() - 0.5) * T * 0.4, y + (g() - 0.5) * T * 0.4, now / 40 + k, 0.8 * fin, 0.4);
          }
        },
      }),
    retard,
  );
}
// un zombie touché par le courant : frappé quand l'onde l'atteint, silhouette bleue qui tremble (3D)
function zapFx(e) {
  plusTard(
    () => {
      const v = e.zid != null ? V.get(e.zid) : null,
        now = performance.now(),
        p = v && !v.dying ? zpos(v, now) : tc(e.i);
      if (v) v.zapT = now;
      addFX({ type: 'flash', x: p.x, y: p.y, r: 30, c: 'rgba(140,220,255,.9)', dur: 260, light: T * 1.4 });
      burst(p.x, p.y, '#9fe6ff', 10, 0.18, 2);
      // petits arcs autour du zombie pendant qu'il est secoué
      addFX({
        type: 'fn',
        dur: 520,
        fn: (q, t) => {
          const z = v && !v.dying ? zpos(v, t) : p,
            g = rng(Math.floor(t / 50) + (e.zid || 0) * 7);
          for (let k = 0; k < 2; k++) {
            const an = g() * 6.28;
            zigzag(
              z.x,
              z.y - T * 0.2,
              z.x + Math.cos(an) * T * 0.45,
              z.y + Math.sin(an) * T * 0.4,
              t / 50 + k,
              1 - q,
              0.5,
            );
          }
        },
      });
    },
    (e.dp || 0) * ZAP_PAS + (e.big ? 200 : 0),
  );
}
// nuage en boule (trois ronds)
function nuee(x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.arc(x + r * 0.7, y + r * 0.2, r * 0.75, 0, 7);
  ctx.arc(x - r * 0.7, y + r * 0.25, r * 0.7, 0, 7);
  ctx.fill();
}
// Déflagration : le nuage vire au jaune puis à l'orange depuis le point d'impact, onde de choc, fumée noire
function deflagFx(e) {
  const cells = e.cells || [e.i],
    o = tc(e.i),
    dur = 1800;
  eclairEcran('255,230,170', 0.75, 380);
  addFX({ type: 'ring', x: o.x, y: o.y, r: T * 4, c: '#ffdca0', dur: 650 });
  shake(performance.now(), 14);
  addFX({
    type: 'fn',
    dur,
    fn: p => {
      const el = p * dur;
      ctx.globalAlpha = 1;
      cells.forEach(j => {
        const [x0, y0] = surfCenter(j),
          g = rng(j * 17 + 3),
          a = el - Math.hypot(x0 - o.x, y0 - o.y) * 1.2;
        for (let k = 0; k < 4; k++) {
          const x = x0 + (g() - 0.5) * T * 0.7,
            y = y0 + (g() - 0.5) * T * 0.6,
            r = T * (0.24 + g() * 0.14);
          if (a < 0) nuee(x, y, r, 'rgba(170,205,90,.3)');
          else if (a < 350) {
            ctx.globalCompositeOperation = 'lighter';
            nuee(x, y, r * (1 + a / 140), `rgba(255,${(210 - a * 0.4) | 0},60,${0.9 - a / 400})`);
            ctx.globalCompositeOperation = 'source-over';
          } else
            nuee(
              x,
              y - (a - 350) * 0.03,
              r * (1.4 + a / 2000),
              `rgba(40,34,30,${0.5 * Math.max(0, 1 - (a - 350) / 1300)})`,
            );
        }
      });
    },
  });
}
// Vapeur : grand jet de vapeur blanche, gouttes projetées
function vapeurFx(e) {
  const p = tc(e.i),
    dur = 2200;
  halo(p.x, p.y, T * 0.3, T * 1.3, '255,255,255', 300, 0.7);
  burst(p.x, p.y, '#cfeaff', 14, 0.16, 2);
  addFX({
    type: 'fn',
    dur,
    fn: q => {
      const el = q * dur,
        g = rng(e.i * 7 + 1);
      ctx.globalAlpha = 1;
      for (let k = 0; k < 14; k++) {
        const age = el - g() * 600,
          dx = (g() - 0.5) * T * 2,
          ph = g() * 6;
        if (age < 0 || age > 1700) continue;
        const a = age / 1700;
        nuee(
          p.x + dx + Math.sin(age / 300 + ph) * 8,
          p.y - age * 0.045,
          T * (0.18 + a * 0.3),
          `rgba(235,242,248,${0.55 * (1 - a)})`,
        );
      }
    },
  });
}
// Foudre : l'éclair tombe du ciel sur l'eau, tout le plateau blanchit
function foudreFx(e) {
  const p = tc(e.i);
  eclairEcran('230,240,255', 0.85, 300);
  shake(performance.now(), 12);
  addFX({
    type: 'fn',
    dur: 320,
    fn: (q, t) => zigzag(p.x + T * 0.6, p.y - T * 7, p.x, p.y, t / 40, 1 - q, 2.2),
  });
  halo(p.x, p.y, T * 0.4, T * 2, '170,220,255', 450);
}
// Boule de feu : boule de feu sur l'explosion, gouttes enflammées qui retombent sur l'essence voisine
function bouleFx(e) {
  const o = tc(e.i);
  halo(o.x, o.y - 8, T * 0.2, T * 1.1, '255,170,60', 900);
  (e.cells || []).forEach((j, n) => {
    const c = tc(j);
    addFX({
      type: 'fn',
      dur: FB_VOL,
      fn: q => {
        const x = o.x + (c.x - o.x) * q,
          y = o.y + (c.y - o.y) * q - Math.sin(q * Math.PI) * T * 0.9,
          g = ctx.createRadialGradient(x, y, 0, x, y, 12);
        g.addColorStop(0, 'rgba(255,240,170,1)');
        g.addColorStop(0.4, 'rgba(255,140,40,.9)');
        g.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, 7);
        ctx.fill();
      },
    });
  });
}
// v428 : Fumée toxique, le nuage s'embrase en violet et jaune soufre
function toxiqueFx(e) {
  SFX.play('toxic', 0.5);
  (e.cells || [e.i]).forEach(j => {
    const p = tc(j);
    halo(p.x, p.y, T * 0.2, T * 0.9, '200,230,60', 420, 0.7);
    burst(p.x, p.y, '#c6e04a', 6, 0.08, 3);
    burst(p.x, p.y, '#8a4aa8', 5, 0.06, 4);
  });
}
// v428 : Glissade, traînée d'huile dorée du départ à l'arrivée
function glisseFx(e) {
  SFX.play('glisse', 0.3);
  const a = tc(e.from),
    b = tc(e.i);
  addFX({
    type: 'fn',
    dur: 520,
    fn: p => {
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = 'rgba(240,200,90,.8)';
      ctx.lineWidth = T * 0.12 * (1 - p * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (b.x - a.x) * Math.min(1, p * 3), a.y + (b.y - a.y) * Math.min(1, p * 3));
      ctx.stroke();
    },
  });
  plusTard(() => burst(b.x, b.y, '#e0b84a', 10, 0.12, 2), 160);
}
// v428 : Extincteur, nuage blanc et givre sur la zone
function gelFx(e) {
  const p = tc(e.i);
  halo(p.x, p.y, T * 0.4, T * 1.7, '220,240,255', 600, 0.85);
  addFX({ type: 'ring', x: p.x, y: p.y, r: T * 1.6, c: '#dff3ff', dur: 500 });
  burst(p.x, p.y, '#e8f6ff', 26, 0.2, 3);
  SFX.play('gel', 0.5);
}
// v428 : Bris de glace, éclats bleu pâle
function brisFx(e) {
  const v = e.zid != null ? V.get(e.zid) : null,
    p = v && !v.dying ? zpos(v, performance.now()) : tc(e.i);
  addFX({ type: 'flash', x: p.x, y: p.y, r: 30, c: 'rgba(220,245,255,.95)', dur: 260, light: T });
  burst(p.x, p.y, '#bfe8ff', 18, 0.22, 3);
  burst(p.x, p.y, '#ffffff', 8, 0.16, 2);
}
// leurre au toucher : anneaux qui pulsent sur la case pendant la durée du leurre
function lureFx(i) {
  const p = tc(i),
    tour = Math.max(300, tickMs());
  floatTxt(p.x, p.y - 20, _t('Par ici !'), '#f2b33d', 18);
  for (let k = 0; k < Z.LURE_TICKS * 2; k++)
    setTimeout(() => addFX({ type: 'ring', x: p.x, y: p.y, r: 54, c: '#f2b33d', dur: 520 }), (k * tour) / 2);
}
// le leurre : armé par le bouton (S.lure), lancé sur la case touchée
function lureReady() {
  return !!(G && S.busy && !S.pause && !S.dawnWait && G.lureN !== G.night);
}
// bouton du leurre (barre du haut) : visible la nuit, grisé une fois utilisé
function lureBtn() {
  const b = $('#lure');
  if (!b) return;
  const night = !!(G && S.busy && !S.pause && !S.dawnWait),
    ready = lureReady();
  if (!ready) S.lure = false;
  b.hidden = !night;
  b.disabled = !ready;
  b.classList.toggle('on', !!S.lure);
  b.setAttribute('aria-pressed', S.lure ? 'true' : 'false');
  b.title = ready
    ? _t('Leurre : la horde marche vers la case touchée (une fois par nuit)')
    : _t('Leurre déjà utilisé cette nuit');
}
function toggleLure() {
  if (!lureReady()) return;
  S.lure = !S.lure;
  if (S.lure) S.sel = null;
  SFX.play('ui');
  render();
}
function playLure(i) {
  const ev = Z.lure(G, i);
  S.lure = false;
  if (!ev) return render();
  playEvents(
    ev,
    G.grid.map(u => u && u.t),
    performance.now(),
  );
  render();
}
$('#lure').addEventListener('click', toggleLure);
// v388 : coups de l'abri (Porte-voix, Monsieur Paille, Projo de chantier) : un bouton chacun, la nuit, une fois par nuit
function coupReady(t) {
  return !!(G && S.busy && !S.pause && !S.dawnWait && Z.coupReady(G, t));
}
function coupBtns() {
  const box = $('#coups');
  if (!box) return;
  const night = !!(G && S.busy && !S.pause && !S.dawnWait),
    list = night ? (G.abri || []).filter(s => s && Z.isCoup(s.t)).map(s => s.t) : [];
  if (S.coup && !coupReady(S.coup)) S.coup = null;
  box.hidden = !list.length;
  const html = list
    .map(t => {
      const ok = coupReady(t),
        name = cardName(t);
      return `<button type="button" class="coup${S.coup === t ? ' on' : ''}" data-coup="${t}"${ok ? '' : ' disabled'} aria-pressed="${S.coup === t}" aria-label="${name}" title="${ok ? name + _t(' : une fois par nuit') : name + _t(' : déjà utilisé ou coupé')}">${svg(t)}</button>`;
    })
    .join('');
  if (box.innerHTML !== html) box.innerHTML = html;
}
$('#coups').addEventListener('click', e => {
  const b = e.target.closest('[data-coup]');
  if (!b || b.disabled) return;
  const t = b.dataset.coup;
  S.coup = S.coup === t ? null : t;
  if (S.coup) {
    S.sel = null;
    S.lure = false;
  }
  SFX.play('ui');
  render();
});
function playCoup(i) {
  const t = S.coup,
    types = G.grid.map(u => u && u.t);
  const ev = Z.coup(G, t, i);
  if (!ev) {
    try {
      refuseFx(i);
    } catch (e) {}
    return;
  }
  S.coup = null;
  syncBoard();
  const now = performance.now(),
    p = tc(i),
    evo = ev.find(e => e.k === 'evo');
  playEvents(
    ev.filter(e => e.k === 'lure'),
    types,
    now,
  );
  if (t === 'flood') {
    floatTxt(p.x, p.y - 20, _t('Éclairé !'), '#ffe08a', 18);
    addFX({ type: 'ring', x: p.x, y: p.y, r: T * 2.4, c: '#ffe08a', dur: 900 });
  }
  if (t === 'scare') {
    floatTxt(p.x, p.y - 20, _t('Monsieur Paille !'), '#f2b33d', 18);
    addFX({ type: 'ring', x: p.x, y: p.y, r: 40, c: '#f2b33d', dur: 600 });
  }
  if (evo) mergeFx(evo);
  SFX.play(t === 'flood' ? 'spot' : 'place');
  render();
}
// v391 : vue de l'abri sur le plateau (idée d'Amine). Une carte Poste choisie (ou l'abri touché) : le plateau se floute,
// l'abri reste net, et ses 4 emplacements sortent de lui en cercles. On touche un cercle libre pour installer la carte,
// une amélioration pour la voir en grand (et la démonter). Toucher ailleurs referme la vue.
const ABV_SIZE = 52; // diamètre d'un cercle, en pixels d'écran (assez grand pour le doigt sur téléphone)
let abvOpen = false,
  abvSig = '',
  abvLand = -1,
  abvCloseT = 0;
// la carte Poste choisie dans la main
function abriPostSel() {
  const t = selCard();
  return !S.busy && S.sel !== null && S.sel >= 0 && t && Z.U[t] && Z.U[t].cat === 'post' ? t : null;
}
function abvEl() {
  let el = $('#abriOv');
  if (!el) {
    el = document.createElement('div');
    el.id = 'abriOv';
    el.hidden = true;
    el.innerHTML = '<canvas class="abv-keep"></canvas><div class="abv-in"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', abvClick);
  }
  return el;
}
function abvSlotHtml(s, k, open, picking) {
  const lab = t => `<i class="abv-lab">${t}</i>`;
  if (s)
    return `<button type="button" class="abv-slot k${k} card${Z.isCoup(s.t) ? ' coup' : ''}${s.off ? ' cut' : ''}${abvLand === k ? ' land' : ''}" data-k="${k}" aria-label="${cardName(s.t)}">${art(s.t)}${lab(cardName(s.t) + (Z.isCoup(s.t) ? ' · ' + abriTag(s).replace(/^.*· /, '') : s.off ? ' · ' + _t('Coupé') : ''))}</button>`;
  if (!open) return `<div class="abv-slot k${k} lock">${ii('lock')}${lab(_t`Nuit ${ABRI_OPEN_NIGHT[k]}`)}</div>`;
  return `<button type="button" class="abv-slot k${k} free${picking ? ' on' : ''}" data-k="${k}"${picking ? '' : ' disabled'}><b>+</b>${lab(ABRI_SIDES()[k] + ' · ' + _t('libre'))}</button>`;
}
function abriOvSync() {
  const t = abriPostSel(),
    want = !!G && !S.busy && !S.dawnWait && (!!t || !!S.abriLook);
  if (!want) return abvClose();
  const el = abvEl(),
    picking = !!t && Z.canPlace(G, t, Z.C) && Z.buildCost(G, t) <= (G.energy ?? 0),
    n = Z.abriSlots(G),
    sig = JSON.stringify([G.abri, n, picking, t, abvLand]);
  // placement : le cercle des emplacements autour du centre du plateau
  const r = cv.getBoundingClientRect(),
    cell = r.width / Z.N,
    d = Math.max(cell * 1.45, cell * 0.5 + ABV_SIZE / 2 + 8);
  Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  el.style.setProperty('--abv-d', d + 'px');
  el.style.setProperty('--abv-s', ABV_SIZE + 'px');
  el.style.setProperty('--abv-c', cell * 1.1 + 'px');
  if (sig !== abvSig) {
    const first = !abvOpen;
    abvSig = sig;
    const on = (G.abri || []).filter(s => s && !s.off),
      free = (G.abri || []).some((s, k) => !s && k < n);
    const hint = t
      ? picking
        ? _t('Touche un emplacement libre')
        : free
          ? _t('Pas assez d’énergie, ou ce poste est déjà installé')
          : _t('Emplacements pleins : touche une amélioration pour la démonter')
      : _t('Touche une amélioration pour la voir');
    el.querySelector('.abv-in').innerHTML =
      `<p class="abv-hint">${hint}</p>` +
      [0, 1, 2, 3].map(k => abvSlotHtml((G.abri || [])[k], k, k < n, picking)).join('') +
      `<div class="abv-sum">${
        on.length
          ? on.map(s => `<span>${cardName(s.t)} · ${Z.U[s.t].v}</span>`).join('')
          : `<span>${_t('Aucune amélioration : joue une carte Poste.')}</span>`
      }</div>`;
    el.classList.toggle('anim', first);
  }
  if (!abvOpen) {
    abvOpen = true;
    clearTimeout(abvCloseT);
    el.hidden = false;
    el.classList.remove('out');
    document.documentElement.classList.add('abv-blur');
    requestAnimationFrame(abvKeep);
  }
}
// copie nette de l'abri par-dessus le plateau flouté, à chaque image tant que la vue est ouverte
function abvKeep() {
  if (!abvOpen) return;
  try {
    const el = $('#abriOv'),
      c = el.querySelector('.abv-keep'),
      r = cv.getBoundingClientRect(),
      k = cv.width / r.width,
      size = (r.width / Z.N) * 1.1,
      px = Math.round(size * k);
    if (c.width !== px) c.width = c.height = px;
    const g = c.getContext('2d');
    g.clearRect(0, 0, px, px);
    g.drawImage(cv, cv.width / 2 - px / 2, cv.height / 2 - px / 2, px, px, 0, 0, px, px);
  } catch (e) {}
  requestAnimationFrame(abvKeep);
}
function abvClose() {
  if (!abvOpen) return;
  abvOpen = false;
  abvSig = '';
  document.documentElement.classList.remove('abv-blur');
  const el = $('#abriOv');
  if (!el) return;
  el.classList.add('out');
  abvCloseT = setTimeout(() => (el.hidden = true), reduce ? 0 : 200);
}
function abvClick(e) {
  const b = e.target.closest('.abv-slot');
  if (b && b.classList.contains('free')) return abriPutSlot(+b.dataset.k);
  if (b && b.classList.contains('card')) return abriDetail(+b.dataset.k);
  if (b) return;
  // ailleurs : la vue se referme (et la carte choisie est rendue à la main)
  S.abriLook = false;
  if (abriPostSel()) S.sel = null;
  render();
}
// installer la carte Poste choisie sur l'emplacement k
function abriPutSlot(k) {
  const t = abriPostSel();
  if (!t || !Z.canPlace(G, t, Z.C) || Z.buildCost(G, t) > (G.energy ?? 0)) return render();
  snapUndo(t);
  countPlay(t);
  markCardSeen(t);
  S.hand.splice(S.sel, 1);
  S.sel = null;
  Z.place(G, t, Z.C, R, false, { slot: k });
  SFX.play('place');
  vib(30);
  floatTxt(CEN.x, CEN.y - 30, _t('Installé sur l’abri'), '#7cc7ff', 15);
  // la nouvelle amélioration apparaît dans son cercle, puis la vue se referme
  abvLand = k;
  S.abriLook = true;
  save();
  render();
  achCheck();
  setTimeout(() => {
    abvLand = -1;
    S.abriLook = false;
    render();
  }, 650);
}
// jouer une réaction pendant la nuit
function playReact(k, i) {
  const t = S.hand[k];
  const types = G.grid.map(u => u && u.t);
  const ev = Z.react(G, t, i);
  if (!ev) return false;
  S.hand.splice(k, 1);
  countPlay(t);
  if (!Z.U[t].once) S.discard.push(t);
  syncBoard();
  S.sel = null;
  const now = performance.now();
  syncZ(now);
  playEvents(ev, types, now);
  const p = tc(i);
  if (t === 'shell' && ev.some(e => e.k === 'die' && e.boss)) ach('ammo');
  if (t === 'shell') {
    SFX.play('snp');
    SFX.play('boom');
    shake(now, 9);
    const z = ev.find(e => e.k === 'shot'),
      v = z && V.get(z.zid),
      q = v ? zpos(v, now) : CEN;
    floatTxt(q.x, q.y - 30, _t('Munition !'), '#ffd25a', 20);
  }
  if (t === 'air') SFX.play('air');
  if (t === 'grenade' || t === 'air') SFX.play('boom');
  else if (t === 'shot') SFX.play('snp');
  else SFX.play('place');
  if (t === 'horn') {
    addFX({ type: 'ring', x: CEN.x, y: CEN.y, r: 200, c: '#f2b33d', dur: 600 });
    floatTxt(CEN.x, CEN.y - 20, _t('Reculez !'), '#f2b33d');
  }
  if (t === 'rush') floatTxt(CEN.x, CEN.y - 20, _t('Adrénaline !'), '#ff7a59');
  if (t === 'patch') floatTxt(p.x, p.y, _t('+5 PV'), '#9fd86b');
  render();
  return true;
}
// v128 : annuler les actions du jour (pose, déplacement, rappel), jusqu'à 10 en arrière. Vidé à la tombée de la nuit.
let UNDO = [];
function snapUndo(t) {
  try {
    UNDO.push({
      g: JSON.stringify({ ...G, event: G.event.id }),
      s: JSON.stringify({ draw: S.draw, discard: S.discard, hand: S.hand, used: S.used }),
      rs: RS,
      night: G.night,
      t: t || null,
    });
    if (UNDO.length > 10) UNDO.shift();
  } catch (e) {
    UNDO = [];
  }
}
const canUndo = () => !S.busy && !S.pause && UNDO.length > 0 && UNDO[UNDO.length - 1].night === G.night;
function doUndo() {
  if (!canUndo()) return;
  const u = UNDO.pop();
  try {
    const g = JSON.parse(u.g),
      s2 = JSON.parse(u.s);
    for (const k of Object.keys(G)) if (!(k in g)) delete G[k];
    Object.assign(G, g, { event: Z.EVENTS.find(e => e.id === g.event) || G.event });
    Z.touch(G);
    RS = u.rs;
    Object.assign(S, s2, { sel: null, moveFrom: null, inspect: null, bsel: null });
    if (u.t && META.played && META.played[u.t] > 0) {
      META.played[u.t]--;
      saveMeta(META);
    }
    S.board = boardUnits();
    rebuildPos();
    DISC0 = -1;
    facing.fill(null);
    SFX.play('ui');
    save();
  } catch (e) {
    UNDO = [];
  }
  render();
}
// la première escouade de la partie (Tank, Soin et DPS côte à côte) : grosse annonce, une seule fois
function squadFx() {
  if (!G || G.sqDone || S.busy) return;
  const j = G.grid.findIndex((u, k) => u && Z.squad(G, k));
  if (j < 0) return;
  G.sqDone = 1;
  const p = tc(j);
  floatTxt(p.x, p.y - 30, _t('Escouade ! +1 dégât (ou +1 soin)'), '#ffd25a', 20);
  addFX({ type: 'ring', x: p.x, y: p.y, r: 70, c: '#ffd25a', dur: 700 });
  SFX.play('lvl');
  vib(60);
  save();
}
// tapCell lance aussi les ajouts inscrits par avant('tapCell', …) et apres('tapCell', …)
function tapCell(i) {
  return avecAjouts('tapCell', tapCellBase, this, arguments);
}
function tapCellBase(i) {
  if (S.dawnWait) return; // fin de nuit, l'aube arrive : plus rien ne se pose
  const gd = guideStep();
  if (gd && !guideOk(gd, i)) return;
  if (S.busy && !(S.pause && S.sel === null)) {
    if (S.coup && !S.pause) return playCoup(i);
    if (S.lure && !S.pause) return playLure(i);
    if (S.sel !== null && S.sel >= 0 && Z.U[S.hand[S.sel]].react) playReact(S.sel, i);
    return;
  }
  if (S.bsel != null && !S.busy) {
    const k = S.bsel;
    S.bsel = null;
    snapUndo();
    const mg = Z.placeBench(G, k, i);
    if (!mg) UNDO.pop();
    if (mg) {
      facing[i] = null;
      syncBoard();
      mergeFx(mg);
      S.inspect = typeof mg === 'object' ? i : null;
      const p = tc(i);
      addFX({ type: 'ring', x: p.x, y: p.y, r: 34, c: '#9ee08a', dur: 350 });
      SFX.play('place');
      save();
    }
    render();
    return;
  }
  if (S.sel === null) {
    // déplacement d'une carte posée : on la touche, puis on touche une case libre
    if (S.moveFrom !== null) {
      const a = S.moveFrom;
      S.moveFrom = null;
      S.inspect = null;
      if (!S.busy) snapUndo();
      const mv = Z.move(G, a, i);
      if (!mv && !S.busy) UNDO.pop();
      if (mv) {
        facing[i] = facing[a];
        facing[a] = null;
        const p = tc(i);
        addFX({ type: 'ring', x: p.x, y: p.y, r: 34, c: '#7cc7ff', dur: 350 });
        syncBoard();
        mergeFx(mv);
        if (typeof mv === 'object') S.inspect = i;
        if (!S.busy) save();
      }
      render();
      squadFx();
      return;
    }
    S.inspect = null;
    if (i === Z.C && !S.busy) return abriScreen();
    if (G.grid[i]) S.moveFrom = i;
    render();
    return;
  }
  const t = selCard(),
    D = Z.U[t],
    re = selReuse(),
    build = Z.isTrace(t);
  if (selCost() > (G.energy ?? 0) || !Z.canPlace(G, t, i)) {
    try {
      refuseFx(i);
    } catch (e) {}
    return;
  }
  // v391 : un poste ne se pose pas sur une case : la vue de l'abri (ouverte tant que la carte est choisie) fait choisir le côté
  if (D.cat === 'post') return render();
  snapUndo(re ? null : t);
  tuto(1);
  if (!re) countPlay(t);
  markCardSeen(t);
  if (build) useBuild(t);
  else S.hand.splice(S.sel, 1);
  const mg = Z.place(G, t, i, R, false, { reuse: re });
  try {
    placeFx(t, i, D);
  } catch (e) {}
  spentTrace(t);
  if (!D.instant) facing[i] = null;
  // v378 : un équipement durable reste sur l'unité (voir Z.eqKept)
  if (D.instant && !Z.eqKept(t)) S.discard.push(t);
  syncBoard();
  if (!build) S.sel = null;
  S.moveFrom = null;
  S.inspect = mg ? i : null;
  if (!mg && G.grid[i] && G.grid[i].name) {
    const q = tc(i);
    floatTxt(q.x, q.y - 14, _t`${cardName(G.grid[i].t)} rejoint l’abri`, '#f2b33d', 14);
    try {
      typeFx();
    } catch (e) {}
  }
  if (!mg && G.grid[i] && G.grid[i].leg) {
    const q = tc(i);
    floatTxt(q.x, q.y + 14, _t`Souvenir de ${G.grid[i].leg} : +1 dégât, +2 PV`, '#f2c23d', 14);
    addFX({ type: 'ring', x: q.x, y: q.y, r: 50, c: '#f2c23d', dur: 600 });
  }
  const p = D.instant && !D.onUnit ? CEN : tc(i);
  addFX({ type: 'ring', x: p.x, y: p.y, r: 34, c: '#f2b33d', dur: 350 });
  // v446 : la carte claque sur la table, puis le geste de l'unité (armer, dégainer, clouer…)
  SFX.play('place');
  if (PLACE_SOUND[D.cat]) setTimeout(() => SFX.play(PLACE_SOUND[D.cat]), 110);
  const St = Z.stat(G, t);
  if (t === 'food') floatTxt(CEN.x, CEN.y, _t`+${St.gain} PV`, '#9fd86b');
  if (t === 'rep')
    G.grid.forEach((u, j) => {
      if (u && Z.U[u.t].block) {
        const q = tc(j);
        floatTxt(q.x, q.y, `+${St.gain}`, '#9fd86b');
      }
    });
  if (t === 'kit') floatTxt(p.x, p.y, _t('Soigné'), '#9fd86b');
  if (t === 'coffee') floatTxt(CEN.x, CEN.y, _t('+2 énergie'), '#f2b33d');
  if (t === 'flare') floatTxt(CEN.x, CEN.y, _t('Fusée !'), '#ff8a5a');
  mergeFx(mg);
  poseLiens();
  // v450 : le personnage posé dit sa réplique (game-repliques.js)
  if (!D.instant && typeof repliquePose === 'function')
    try {
      repliquePose(mg && typeof mg === 'object' && mg.i != null ? mg.i : i, mg);
    } catch (e) {}
  save();
  render();
  achCheck();
  squadFx();
  if (G.drawNow || D.peek) UNDO = [];
  if (G.drawNow) {
    const n = G.drawNow;
    G.drawNow = 0;
    drawCards(Math.min(n, Math.max(0, Z.HAND_MAX - S.hand.length)));
    floatTxt(CEN.x, CEN.y - 30, _t('Colis du ciel : +') + n + _t(' cartes'), '#9ee08a');
    save();
    render();
  }
  if (D.peek) peekScreen();
}
function peekScreen() {
  if (S.draw.length < 3 && S.discard.length) {
    S.draw = shuffle(S.discard).concat(S.draw);
    S.discard = [];
    S.reshuf = 1;
  }
  const top = S.draw.slice(-3).reverse();
  if (!top.length) return;
  show(_t`<h2 class="pw">Carte et boussole</h2><p>Les prochaines cartes de ta pioche. Prends-en une dans ta main.</p>
  <div class="picks">${top.map(t => pickBtn(t, 'peek', t)).join('')}</div>`);
}

// pause entre deux vagues d'une très grosse nuit : le joueur peut déplacer une unité et jouer ses réactions
function wavePause(n) {
  return new Promise(res => {
    S.pause = n;
    S.moveFrom = null;
    S.inspect = null;
    S.resume = res;
    SFX.play('dawn');
    floatTxt(CEN.x, CEN.y - 40, _t`Vague ${n} repoussée !`, '#9fd86b', 18);
    render();
  });
}
// resumeWave lance aussi les ajouts inscrits par avant('resumeWave', …) et apres('resumeWave', …)
function resumeWave() {
  return avecAjouts('resumeWave', resumeWaveBase, this, arguments);
}
function resumeWaveBase() {
  if (!S.pause) return;
  S.pause = 0;
  S.moveFrom = null;
  S.inspect = null;
  Z.nextWave(G);
  const f = S.resume;
  S.resume = null;
  vib([150, 80, 150]);
  floatTxt(CEN.x, CEN.y - 40, _t`Vague ${G.wave} sur ${G.waves} : ${bossName(G.night)} arrive !`, '#ff6b6b', 18);
  SFX.play('roar');
  render();
  f && f();
}
// demande d'Amine : la vitesse repasse à ×1 dès qu'un boss (Colosse, Mère, Patient Zéro) entre sur le plateau, pour le voir arriver
function countBosses() {
  return G.z.filter(z => Z.BOSSES.includes(z.k)).length;
}
function slowOnBoss(before) {
  const now = countBosses();
  if (now > before && SPEED !== 1) SPEED = 1;
  return now;
}
async function night() {
  if (S.busy || S.dawnWait) return;
  S.busy = true;
  // v442 : les rangs de talent non validés ne passent pas la nuit
  G.grid.forEach(u => u && delete u.talP);
  SPEED = OPT.speed || 1;
  S.sel = null;
  S.drag = null;
  {
    const bn = S.used.length && typeof burnFx === 'function' && burnFx();
    S.discard.push(...S.used);
    if (bn) DISC0 = S.discard.length;
  }
  S.used = [];
  S.moveFrom = null;
  S.inspect = null;
  save();
  const scrap0 = G.scrap,
    kills0 = G.kills;
  UNDO = [];
  if (tutoDay() === Z.TUTO_N) {
    TUTO = 5;
    try {
      localStorage.setItem('abri-tuto', 5);
    } catch (e) {}
  }
  tuto(2);
  musEnd = false;
  nightTarget = 1;
  KC.n = 0;
  KC.on = 1;
  const run = ++RUN;
  nightBanner();
  Z.startNight(G, R);
  render();
  // v125 : météo sonore (pluie, orage) et corne de la nuit rouge
  try {
    SFX.setWeather(G.event.id === 'pluie' ? 'amb-rain' : G.event.id === 'coupure' ? 'amb-storm' : null);
    if (Z.pressure(G.night)) setTimeout(() => SFX.play('horn'), 300);
  } catch (e) {}
  await nwait(900);
  if (run !== RUN) return;
  let r,
    bossCount = countBosses();
  let erreursDeSuite = 0;
  do {
    const types = G.grid.map(u => u && u.t);
    // v444 : une erreur pendant un tour ne fige plus la nuit (avant, la boucle s'arrêtait net et les zombies restaient
    // immobiles) ; elle est notée pour être retrouvée, et la nuit se termine si le moteur échoue plusieurs tours de suite
    try {
      r = Z.step(G);
      erreursDeSuite = 0;
    } catch (e) {
      noterErreurNuit(e);
      r = { ev: [], done: ++erreursDeSuite >= NUIT_ERREURS_MAX };
    }
    try {
      syncBoard();
      const now = performance.now();
      syncZ(now);
      bossCount = slowOnBoss(bossCount);
      playEvents(r.ev, types, now);
      render();
    } catch (e) {
      noterErreurNuit(e);
    }
    if (r.pause) {
      await wavePause(r.pause);
      if (run !== RUN) return;
    }
    try {
      afficherPertesDuTour(r.ev);
    } catch (e) {
      noterErreurNuit(e);
    }
    await nwait(tickMs());
    if (run !== RUN) return;
  } while (!r.done);
  await finDeNuit(run, scrap0, kills0);
}
// v444 : au-delà de ce nombre de tours de suite où le moteur échoue, la nuit s'arrête et l'aube arrive
const NUIT_ERREURS_MAX = 20;
// garde les 5 dernières erreurs de nuit (localStorage « abri-err ») : le menu pause affiche la dernière
function noterErreurNuit(e) {
  try {
    console.error(e);
    const liste = JSON.parse(localStorage.getItem('abri-err') || '[]');
    liste.unshift({ v: VERSION, n: G && G.night, t: G && G.tick, m: String((e && e.stack) || e).slice(0, 400) });
    localStorage.setItem('abri-err', JSON.stringify(liste.slice(0, 5)));
  } catch (x) {}
}
// bandeau d'info : unités blessées ou tombées pendant ce tour
function afficherPertesDuTour(ev) {
  const lostEv = ev.filter(e => e.k === 'lost'),
    koEv = ev.filter(e => e.k === 'ko');
  if (lostEv.length || koEv.length) {
    const info = $('#info');
    info.className = 'info warn';
    const ppl = lostEv.filter(e => e.name),
      obj = lostEv.filter(e => !e.name);
    info.innerHTML = [
      koEv.length
        ? _t`${ii('band')} ${koEv.map(e => `<b>${e.name || Z.U[e.t].n}</b>`).join(', ')} ${koEv.length > 1 ? _t('sont blessés et partent') : _t('est blessé et part')} en réserve (repos 3 nuits).`
        : '',
      ppl.length
        ? `${ii('cross')} ${ppl.map(e => `<b>${e.name}</b> (${Z.U[e.t].n})`).join(', ')} ${ppl.length > 1 ? _t('sont tombés') : _t('est tombé')}.`
        : '',
      obj.length ? _t`${obj.map(e => Z.U[e.t].n).join(', ')} détruit${obj.length > 1 ? 's' : ''} !` : '',
    ].join(' ');
  }
}
// fin de la nuit : aube, bilan, sauvegarde
async function finDeNuit(run, scrap0, kills0) {
  await nwait(700);
  if (run !== RUN) return;
  try {
    SFX.setWeather(null);
  } catch (e) {}
  const dawnInfo = Z.endNight(G);
  try {
    edCommit(G.shelter > 0);
  } catch (e) {}
  syncBoard();
  nightTarget = 0;
  dawnT = performance.now();
  try {
    redrawDecals(); // v274 : les éclaboussures de la nuit s'effacent, les taches de sang restent
  } catch (e) {}
  KC.on = 0;
  S.busy = false;
  S.dawnWait = 1;
  render();
  await nwait(DAWN);
  S.dawnWait = 0;
  if (run !== RUN) return;
  if (G.oneNight) return dailyOver();
  if (G.shelter <= 0) return end();
  const mut = Z.mutNight(G.night) ? Z.mutate(G, R) : null;
  const hero = G.grid.filter(u => u && u.name && u.nk > 0).sort((a, b) => b.nk - a.nk)[0];
  const fallen = (G.fallen || []).filter(f => f.night === G.night);
  const rewardCard = null;
  S.dawn = {
    kills: G.kills - kills0,
    scrap: G.scrap - scrap0,
    heal: dawnInfo.heal,
    mut,
    rewardCard,
    relicReward: dawnInfo.relic,
    tier: dawnInfo.tier,
    hero: hero ? { name: hero.name, t: hero.t, nk: hero.nk } : null,
    fallen,
  };
  save();
  render();
  achNight(G.kills - kills0);
  if (DEMO && G.night >= Z.DEMO_N && !G.won) return demoEnd();
  if (G.night === Z.WIN_NIGHT && !G.won) return victory();
  dawn();
}
// v179 : sur grand écran PC, la fiche de nuit et les piles passent sur le tapis vert de gauche (le CSS place ce tapis)
// feltLayout lance aussi les ajouts inscrits par avant('feltLayout', …) et apres('feltLayout', …)
function feltLayout() {
  return avecAjouts('feltLayout', feltLayoutBase, this, arguments);
}
function feltLayoutBase() {
  try {
    const f = $('#felt'),
      fp = $('#fpiles'),
      m = document.querySelector('.mat'),
      t = $('#table'),
      h = $('#hand'),
      pd = $('#pDraw').parentNode,
      pc = $('#pDisc').parentNode;
    const ax0 = document.documentElement.classList.contains('artx'),
      on =
        (ax0 ? innerWidth >= 1000 && innerHeight >= 600 : innerWidth - innerHeight >= 790 && innerHeight >= 640) &&
        matchMedia('(orientation:landscape) and (min-aspect-ratio:5/4) and (min-width:560px)').matches;
    document.documentElement.classList.toggle('felton', on);
    if (on && m.parentNode !== f) {
      f.insertBefore(m, f.firstChild);
      fp.append(pc, pd);
    } else if (!on && m.parentNode === f) {
      document.querySelector('.side').appendChild(m);
      t.insertBefore(pd, h);
      t.appendChild(pc);
    }
  } catch (e) {}
}
addEventListener('resize', () => {
  feltLayout();
  const b = $('#ftabs');
  if (b) b._h = null;
  feltTabs();
});
feltLayout();
// v180 : onglets du tapis vert (grand écran PC) : Pioche, Horde, Journal. Le joueur choisit, le choix est retenu.
const FT_COL = {
    post: '#9ee08a',
    wall: '#c9a27a',
    shoot: '#f2b33d',
    melee: '#ff7a59',
    help: '#7cc7ff',
    trap: '#e5484d',
    item: '#d6c2ff',
    react: '#f0a0d0',
  },
  FT_ORD = ['wall', 'post', 'shoot', 'melee', 'help', 'trap', 'item', 'react'];
function ftPioche() {
  const cat = t => (Z.U[t] || {}).cat || 'item',
    left = {},
    tot = {};
  S.draw.forEach(t => (left[t] = (left[t] || 0) + 1));
  [...S.draw, ...S.hand, ...S.discard].forEach(t => (tot[t] = 1));
  const ks = Object.keys(tot)
      .filter(t => Z.U[t])
      .sort((a, b) => FT_ORD.indexOf(cat(a)) - FT_ORD.indexOf(cat(b)) || cardName(a).localeCompare(cardName(b))),
    cs = {};
  S.draw.forEach(t => {
    const c = cat(t);
    cs[c] = (cs[c] || 0) + 1;
  });
  const bar = FT_ORD.filter(c => cs[c])
    .map(c => `<i style="flex:${cs[c]};background:${FT_COL[c]}" title="${CATN[c]} : ${cs[c]}"></i>`)
    .join('');
  return `<h4>${_t('Ta pioche')} <small>${plural(S.draw.length, _t('carte'), _t('cartes'))}</small></h4><div class="ft-bar">${bar}</div><div class="ft-l">${ks
    .map(t => {
      const n = left[t] || 0;
      return `<div class="ft-c${n ? '' : ' out'}" title="${cardName(t)}"><i class="ft-d" style="background:${FT_COL[cat(t)]}"></i><span class="ft-a" style="background-image:url('${artUrl(t)}')"></span><span class="ft-n">${cardName(t)}</span><b>${n}</b></div>`;
    })
    .join('')}</div>`;
}
function ftHorde() {
  const w = Z.waveList(G),
    ks = Z.ZK.filter(k => w[k]);
  let n = 0,
    hp = 0;
  const rows = ks
    .map(k => {
      const h = Z.zMaxHp(G, k);
      n += w[k];
      hp += h * w[k];
      return `<div class="ft-z" title="${Z.ZT[k].info}"><i class="ft-zi" style="background-image:url('${sprUrl('z_' + k)}')"></i><div class="ft-zt"><b>${Z.ZT[k].n}</b><p>${Z.ZT[k].info}</p><div class="ft-zs"><span>${h} ${_t('PV')}</span><span>${(d => (LANG === 'fr' ? String(d).replace('.', ',') : String(d)) + ' ' + (d >= 2 || (LANG !== 'fr' && d !== 1) ? _t('dégâts') : _t('dégât')))(Z.zDmgAvg(G, k))}</span></div></div><span class="ft-zn">×${w[k]}</span></div>`;
    })
    .join('');
  const nx = Z.newcomers(G);
  return `<h4>${_t('Horde de cette nuit')} <small>${_t`Nuit ${G.night}`}</small></h4><div class="ft-l">${rows}</div><div class="ft-tot"><span>${plural(n, _t('zombie'), _t('zombies'))}</span><span>${_t`Total : ${hp} PV`}</span></div>${nx.length ? `<div class="ft-nx">${_t`Nuit ${G.night + 1} :`} ${nx.map(k => `<i style="background-image:url('${sprUrl('z_' + k)}')" title="${Z.ZT[k].n}"></i>`).join('')} ${_t('nouveaux')}</div>` : ''}`;
}
function ftJournal() {
  const R = Object.values(G.mtR || {}),
    dmg = Math.round(R.reduce((a, r) => a + (r.dmg || 0), 0)),
    dead = (G.mtD || []).filter(d => !d.ko).length,
    held = Math.max(0, G.night - 1);
  const h = (G.hist || []).map((x, i) => ({ n: i + 1, k: x ? x.k : 0 })).slice(-8),
    mx = Math.max(1, ...h.map(x => x.k));
  const chart = h.length
    ? `<div class="ft-ch">${h.map(x => `<i style="height:${Math.max(4, Math.round((x.k / mx) * 100))}%"><em>${x.k}</em></i>`).join('')}</div><div class="ft-chl">${h.map(x => `<span>${_t`N${x.n}`}</span>`).join('')}</div>`
    : `<p class="ft-e">${_t('Le graphique apparaîtra après la première nuit.')}</p>`;
  const N = Object.values(G.mtN || {}).filter(r => Z.U[r.t]),
    best = N.slice().sort((a, b) => b.dmg - a.dmg)[0],
    hit = N.slice().sort((a, b) => b.tak - a.tak)[0];
  const card = (r, cls, txt) =>
    `<div class="ft-mvp${cls}"><i style="background-image:url('${artUrl(r.t)}')"></i><div><b>${cardName(r.t)}</b><p>${txt}</p></div></div>`;
  const last = G.night > 1 || S.busy;
  return `<h4>${_t('Journal de survie')} <small>${_t`Nuit ${G.night} / ${Z.WIN_NIGHT}`}</small></h4><div class="ft-sg"><div><b>${G.kills || 0}</b><span>${_t('zombies tués')}</span></div><div><b>${held}</b><span>${_t('nuits tenues')}</span></div><div><b>${dmg}</b><span>${_t('dégâts infligés')}</span></div><div><b>${dead}</b><span>${_t('survivants perdus')}</span></div></div>
 <h5>${_t('Zombies tués par nuit')}</h5>${chart}${last && ((best && best.dmg > 0) || (hit && hit.tak > 0)) ? `<h5>${S.busy ? _t('Cette nuit') : _t('Nuit dernière')}</h5>${best && best.dmg > 0 ? card(best, '', _t`Meilleure carte : ${Math.round(best.dmg)} dégâts, ${plural(best.kills, _t('zombie tué'), _t('zombies tués'))}`) : ''}${hit && hit.tak > 0 ? card(hit, ' hit', _t`La plus frappée : ${Math.round(hit.tak)} dégâts encaissés`) : ''}` : ''}`;
}
let ftTab = (() => {
  try {
    return localStorage.getItem('abri-ftab') || 'p';
  } catch (e) {
    return 'p';
  }
})();
// v263 : les onglets Pioche, Horde et Journal sont repliés au lancement (choix d'Amine)
let ftOpen = false;
function feltTabs() {
  try {
    const f = $('#felt');
    if (!f || !document.documentElement.classList.contains('felton') || typeof G === 'undefined' || !G || !S.draw)
      return;
    let b = $('#ftabs');
    if (!b) {
      b = document.createElement('div');
      b.id = 'ftabs';
      b.className = 'ftabs';
      f.insertBefore(b, $('#fpiles'));
      b.addEventListener('click', e => {
        const t = e.target.closest('[data-ft]');
        if (!t) return;
        // v263 : un clic sur l'onglet ouvert le replie ; un clic sur un autre onglet l'ouvre
        ftOpen = !(ftOpen && ftTab === t.dataset.ft);
        ftTab = t.dataset.ft;
        try {
          localStorage.setItem('abri-ftab', ftTab);
        } catch (e) {}
        SFX.play('ui');
        feltTabs();
      });
    }
    const T = [
      ['p', 'pack', _t('Pioche')],
      ['h', 'skull', _t('Horde')],
      ['j', 'chart', _t('Journal')],
    ];
    const on = k => ftOpen && ftTab === k;
    b.classList.toggle('ft-closed', !ftOpen);
    const H = `<div class="ft-tabs" role="tablist">${T.map(([k, ic, n]) => `<button type="button" role="tab" data-ft="${k}" aria-selected="${on(k)}" aria-expanded="${on(k)}" class="${on(k) ? 'on' : ''}">${ii(ic)}${n}</button>`).join('')}</div>${ftOpen ? `<div class="ft-body ft-${ftTab}">${ftTab === 'h' ? ftHorde() : ftTab === 'j' ? ftJournal() : ftPioche()}</div>` : ''}`;
    if (H === b._h) return;
    const sc = b.querySelector('.ft-l'),
      y = sc && b._t === ftTab ? sc.scrollTop : 0;
    b.innerHTML = b._h = H;
    b._t = ftTab;
    const l = b.querySelector('.ft-l');
    if (l) l.scrollTop = y;
    if (l && l.scrollHeight > l.clientHeight + 2) l.classList.add('dense');
  } catch (e) {}
}
// v189 : après chaque pose ou déplacement, un message montre les bonus de dégâts gagnés ou perdus
const degatsAvantPose = []; // une pile : tapCell peut être rappelé pendant qu'il s'exécute
avant('tapCell', function () {
  let b = null;
  try {
    b = dmgSnap();
  } catch (e) {}
  degatsAvantPose.push(b);
});
apres('tapCell', function () {
  const b = degatsAvantPose.pop();
  try {
    bonusMsg(b);
  } catch (e) {}
});
