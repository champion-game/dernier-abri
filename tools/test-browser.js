// Test du vrai jeu dans un navigateur (Chromium via Playwright), sur téléphone (390 × 844), ordinateur (1280 × 800) et téléphone tourné (844 × 390).
// Il ouvre tous les écrans, pose les cartes de la main, joue plusieurs nuits complètes avec les écrans de l'aube,
// recharge la partie sauvegardée, et vérifie : aucune erreur dans la console, aucun fichier manquant,
// pas de défilement horizontal, une image par seconde correcte. Captures d'écran dans tools/test-out/.
// Usage : node tools/test-browser.js   (NIGHTS=8 pour jouer plus de nuits)
const path = require('path'),
  fs = require('fs'),
  { execSync } = require('child_process');
let pw;
try {
  pw = require('playwright');
} catch (e) {
  pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
}
const ROOT = path.join(__dirname, '..'),
  OUT = path.join(__dirname, 'test-out');
fs.mkdirSync(OUT, { recursive: true });
const GN = require(path.join(__dirname, '../src/engine.js')).N;
// v392 : le jeu est servi par un petit serveur local, comme en ligne. En file://, Chrome refuse les masques CSS
// des images du plateau (plateau-mur, plateau-herbe) et le test signalait de fausses erreurs.
const PORT = +process.env.PORT || 8642,
  BASE = `http://127.0.0.1:${PORT}`,
  URL = BASE + '/index.html',
  NIGHTS = +process.env.NIGHTS || 5;
const exe = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.fbx': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
};
// serveur de fichiers minimal : sert le dossier du jeu, rien d'autre
function startServer() {
  const http = require('http');
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]),
      f = path.join(ROOT, rel === '/' ? 'index.html' : rel);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(PORT, '127.0.0.1', () => ok(srv)));
}
const problems = [];
let shots = 0;

async function run(vp, label, lang = 'fr') {
  const b = await pw.chromium.launch(exe ? { executablePath: exe } : {});
  // animations réduites : le bouton « Jouer » de l’accueil respire sans arrêt, Playwright refuserait de cliquer un bouton qui bouge
  // sans service worker : chaque essai charge les fichiers du dépôt, jamais une copie gardée
  const ctx = await b.newContext({
    viewport: vp,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  await ctx.addInitScript(LG => {
    try {
      if (!localStorage.getItem('abri-tuto')) localStorage.setItem('abri-tuto', '5');
      if (!localStorage.getItem('abri-opts')) localStorage.setItem('abri-opts', JSON.stringify({ all: 1, lang: LG }));
    } catch (e) {}
    // textes dessinés sur le canvas, pour repérer le français oublié en anglais
    window.__txt = new Set();
    const f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {
      if (window.__txt.size < 3000) window.__txt.add(String(t));
      return f.call(this, t, ...a);
    };
  }, lang);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('erreur JS : ' + e.message));
  p.on('console', m => {
    if (m.type() === 'error') errs.push('console : ' + m.text());
  });
  // un fichier absent du dépôt : le serveur répond 404
  p.on('response', r => {
    if (r.status() >= 400) errs.push('fichier manquant : ' + r.url().replace(BASE, '').split('?')[0]);
  });
  // un téléchargement interrompu (rechargement de la page pendant qu’un son charge) n’est pas un fichier manquant
  p.on('requestfailed', r => {
    const f = r.failure();
    if (f && /ERR_ABORTED/.test(f.errorText)) return;
    errs.push('fichier manquant : ' + r.url().replace(BASE, '').split('?')[0]);
  });
  // en anglais : tout texte visible qui ressemble à du français est signalé
  const FRW =
    /(^|[^\p{L}])(le|la|les|des|du|une|tes|ton|ta|tu|et|abri|ferraille|dégâts?|nuits?|cartes?|jour|pioche|défausse|aube|vague|énergies?|zombies? éliminés?|choisis|touche)(?![\p{L}])|[éèêàùçôîû’]/iu;
  const NAMES = /La Sonothèque|Léa|Inès|Chloé|Théo|Zoé|Médor|Français|Sonothèque|Pokémon|Barricard/g;
  const french = async where => {
    if (lang !== 'en') return;
    const t = await p.evaluate(() =>
      [
        document.body.innerText,
        ...[...document.querySelectorAll('[aria-label],[title],[placeholder]')].map(
          e =>
            (e.getAttribute('aria-label') || '') +
            ' ' +
            (e.getAttribute('title') || '') +
            ' ' +
            (e.getAttribute('placeholder') || ''),
        ),
        ...window.__txt,
      ].join('\n'),
    );
    for (const l of t.split('\n')) {
      const c = l.replace(NAMES, '');
      if (FRW.test(c) && !frSeen.has(l)) {
        frSeen.add(l);
        problems.push(`${label} : français restant (${where}) : ${l.trim().slice(0, 120)}`);
      }
    }
  };
  const frSeen = new Set();
  const shot = async n => {
    await french(n);
    await p.screenshot({ path: path.join(OUT, `${label}-${n}.png`) });
    shots++;
  };
  const overflow = async where => {
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (o > 2) problems.push(`${label} : défilement horizontal de ${o} px (${where})`);
    // v416 : l'écran de jeu coupe ce qui dépasse (overflow-x: clip) ; un bouton rogné ne crée donc pas de défilement
    const rogne = await p.evaluate(() => {
      const a = document.querySelector('#ax3');
      if (!a || !a.offsetParent) return '';
      for (const e of a.querySelectorAll('*')) {
        const b = e.getBoundingClientRect();
        if (b.width > 0 && b.right > innerWidth + 2 && getComputedStyle(e).visibility !== 'hidden')
          return (e.id ? '#' + e.id : e.className || e.tagName) + ' finit à ' + Math.round(b.right) + ' px';
      }
      return '';
    });
    if (rogne) problems.push(`${label} : écran de jeu rogné à droite (${where}) : ${rogne}`);
  };
  const ov = () =>
    p.evaluate(() => {
      const o = document.querySelector('#ov');
      if (!o || o.hidden) return '';
      const h = o.querySelector('h2');
      return h ? h.textContent.trim() : '(sans titre)';
    });
  const click = async sel => {
    const e = await p.$(sel);
    if (!e) return false;
    await e.click({ timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(150);
    return true;
  };
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      problems.push(`${label} : ${name} a échoué (${e.message.split('\n')[0]})`);
    }
  };

  await p.goto(URL);
  await p.waitForTimeout(600);
  // écrans d'accueil
  await step('accueil', async () => {
    await shot('01-accueil');
    await overflow('accueil');
  });
  await step('bestiaire', async () => {
    await click('[data-a=deck]');
    await p.waitForTimeout(300);
    await shot('02-cartes');
    await overflow('cartes et zombies');
    await click('[data-a=title]');
  });
  // collection du style artiste (game-coll.js) : recherche, filtre de rareté, carte choisie en grand (v246)
  await step('collection', async () => {
    await click('[data-a=coll]');
    await p.waitForTimeout(300);
    await p.fill('[data-f=q]', lang === 'en' ? 'gun' : 'tir');
    await p.waitForTimeout(250);
    const n = await p.$$eval('.lc-grid [data-a=lcsel]', es => es.length);
    if (!n) problems.push(`${label} : la recherche « tir » ne trouve rien`);
    await p.fill('[data-f=q]', '');
    await p.waitForTimeout(150);
    await p.selectOption('[data-f=rar]', 'rare', { timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(200);
    await shot('03-collection');
    await click('.lc-grid [data-a=lcsel]');
    await p.waitForTimeout(300);
    if (!(await p.$('.lcd'))) problems.push(`${label} : la carte choisie ne s’affiche pas en grand`);
    await click('[data-a=lcclose]'); // téléphone : la grande carte s'ouvre par-dessus la grille
    await p.waitForTimeout(150);
    await p.selectOption('[data-f=rar]', '', { timeout: 3000 }).catch(() => {});
    await overflow('collection');
    await click('[data-a=title]');
  });

  await step('options', async () => {
    await click('[data-a=options]');
    await p.waitForTimeout(200);
    if (!/Options/.test(await ov())) problems.push(`${label} : l’écran d’options ne s’ouvre pas`);
    await shot('03b-options');
    await overflow('options');
    await p.evaluate(() => {
      const r = document.querySelector('[data-o=sfx]');
      r.value = 40;
      r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    if ((await p.evaluate(() => OPT.sfx)) !== 0.4) problems.push(`${label} : le volume ne s’enregistre pas`);
    await click('[data-a=optclose]');
  });
  // défi du jour (v151) : horde du jour, tirage de 8 cartes, une nuit, écran du score
  await step('défi du jour', async () => {
    await click('[data-a=daily]');
    await p.waitForTimeout(300);
    await shot('03c-defi');
    await overflow('défi du jour');
    await click('[data-a=daily-go]');
    for (let k = 0; k < 8; k++) {
      if (!(await click('.picks .pick'))) break;
    }
    await p.waitForTimeout(300);
    await overflow('défi : plateau');
    const g = await p.evaluate(() => ({ one: G.oneNight, hand: S.hand.length, cap: Z.unitCap(G) }));
    if (!g.one || g.hand !== 8)
      problems.push(`${label} : le défi ne démarre pas avec 8 cartes en main (${JSON.stringify(g)})`);
    await p.evaluate(() => {
      for (const t of [...S.hand]) {
        const D = Z.U[t];
        if (D.react) continue;
        const c = [...Array(Z.N * Z.N).keys()]
          .filter(i => (D.equip || D.onUnit || D.instant || !G.grid[i]) && Z.canPlace(G, t, i))
          .sort((a, b) => Z.manh(a, Z.C) - Z.manh(b, Z.C))[0];
        if (c == null) continue;
        Z.place(G, t, c, R);
        S.hand.splice(S.hand.indexOf(t), 1);
      }
      syncBoard();
      render();
      OPT.speed = 4;
    });
    await click('#go');
    const t0 = Date.now();
    let done = false;
    while (Date.now() - t0 < 90000) {
      await p.waitForTimeout(800);
      if (await p.evaluate(() => S.pause)) await click('#go');
      if (
        (await p.$('[data-a=daily] , .bigstamp')) &&
        (await p.evaluate(() => !G.oneNight || !!document.querySelector('#ov:not([hidden]) .bigstamp')))
      ) {
        done = true;
        break;
      }
    }
    if (!done) problems.push(`${label} : la nuit du défi ne se termine pas`);
    else {
      await shot('03d-defi-fin');
      await overflow('fin du défi');
    }
    await click('[data-a=title]');
    // le succès « Défi relevé » s'affiche en haut de l'écran : on le ferme pour ne pas gêner la suite
    await p.evaluate(() => {
      try {
        ACHQ.length = 0;
        if (achEl) achEl.hidden = true;
      } catch (e) {}
    });
  });
  // une partie
  await step('nouvelle partie', async () => {
    await click('[data-a=new]');
    await click('[data-a=edit]');
    await shot('04-deck');
    await overflow('éditeur de deck');
    await click('[data-a=new]');
    await click('[data-a=start]');
    await p.waitForTimeout(400);
  });
  await step('menu pause', async () => {
    await p.evaluate(() => document.querySelectorAll('.hint').forEach(e => e.remove()));
    await click('#pz');
    if (!/Pause/.test(await ov())) problems.push(`${label} : le menu pause ne s’ouvre pas`);
    await overflow('menu pause');
    await click('[data-a=options]');
    await click('[data-a=optclose]');
    if (!/Pause/.test(await ov())) problems.push(`${label} : les options ne reviennent pas au menu pause`);
    await click('[data-a=presume]');
    if (await ov()) problems.push(`${label} : « Reprendre » ne ferme pas le menu pause`);
  });
  await step('tableau des combats', async () => {
    await p.evaluate(() => document.querySelectorAll('.hint').forEach(e => e.remove()));
    await click('#mtb');
    const vis = await p.evaluate(() => {
      const m = document.querySelector('#meter');
      return !!m && !m.hidden && m.getBoundingClientRect().height > 40;
    });
    if (!vis) problems.push(`${label} : le tableau des combats ne s’ouvre pas`);
    await click('[data-mt="t:dead"]');
    await shot('05c-details');
    await overflow('tableau des combats');
    await click('[data-mt="t:dmg"]');
    if (!vis) return;
    // la croix du tableau, sinon son bouton (sur téléphone, le tableau s'ouvre par-dessus le bouton)
    if (!(await click('#meter [data-mt=x]'))) await click('#mtb');
    if (await p.evaluate(() => !document.querySelector('#meter').hidden))
      problems.push(`${label} : le tableau des combats ne se ferme pas`);
  });
  await step('annuler une pose', async () => {
    const st = () => p.evaluate(() => JSON.stringify([S.hand, G.energy, G.grid.map(u => u && u.t)]));
    const s0 = await st();
    const t = await p.evaluate(() => {
      for (let k = 0; k < S.hand.length; k++) {
        const t = S.hand[k];
        if (Z.U[t].instant || Z.U[t].react) continue;
        const cs = [...Array(Z.N * Z.N).keys()].filter(j => Z.canPlace(G, t, j));
        if (cs.length && Z.cost(t) <= G.energy) {
          S.sel = k;
          tapCell(cs[0]);
          return t;
        }
      }
      return null;
    });
    if (!t) return;
    await p.evaluate(() => document.querySelectorAll('.hint').forEach(e => e.remove()));
    // v359 : sur téléphone, « Annuler » est posé en bas du plateau (#axAct)
    const undo = await p.$eval('[data-a=undo]', e => (e.click(), true)).catch(() => false);
    await p.waitForTimeout(150);
    if (!undo) problems.push(`${label} : pas de bouton Annuler après une pose`);
    else if ((await st()) !== s0)
      problems.push(`${label} : Annuler ne remet pas la main, l’énergie et le plateau comme avant`);
  });
  const box = await p.$eval('#map', e => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width };
  });
  const cs = box.w / GN;
  const at = i => [box.x + ((i % GN) + 0.5) * cs, box.y + (Math.floor(i / GN) + 0.5) * cs];
  let reached = 0;
  for (let n = 1; n <= NIGHTS; n++) {
    // jour : poser les cartes de la main tant qu'il y a de l'énergie (les réactions restent pour la nuit)
    await step(`jour ${n}`, async () => {
      for (let k = 0; k < 10; k++) {
        const pick = await p.evaluate(() => {
          for (let i = 0; i < S.hand.length; i++) {
            const t = S.hand[i],
              D = Z.U[t];
            if (D.react) continue;
            if (Z.costOf(G, t) > G.energy) continue;
            const cells = D.onUnit
              ? G.grid.map((u, j) => j).filter(j => Z.canPlace(G, t, j))
              : D.instant
                ? [Z.C]
                : [...Array(Z.N * Z.N).keys()].filter(j => Z.canPlace(G, t, j));
            if (cells.length) return { i, cell: cells[Math.floor(Math.random() * cells.length)] };
          }
          return null;
        });
        if (!pick) break;
        await click(`.card[data-k="${pick.i}"]`);
        await p.mouse.click(...at(pick.cell));
        await p.waitForTimeout(120);
        if (await p.evaluate(() => S.sel !== null && S.sel < 0))
          await p.evaluate(() => {
            S.sel = null;
            render();
          });
      }
      if (n === 1) {
        await shot('05-jour');
        await click('#pDraw');
        await p.waitForTimeout(200);
        if (!/Pioche|Draw/.test(await ov())) problems.push(`${label} : la pioche ne s’ouvre pas`);
        await click('#ov [data-a=closeov]');
        await click('#pDisc');
        await p.waitForTimeout(200);
        if (!/Défausse|Discard/.test(await ov())) problems.push(`${label} : la défausse ne s’ouvre pas`);
        await click('#ov [data-a=closeov]');
      }
      await overflow('jour');
      // v362 : toucher chaque unité posée ouvre sa fiche (PV, dégâts, bonus) dans la bande d'info
      const sansFiche = await p.evaluate(() => {
        const bad = [];
        G.grid.forEach((u, j) => {
          if (!u || !Z.isUnit(u.t)) return;
          Object.assign(S, { sel: null, bsel: null, moveFrom: null, inspect: null });
          try {
            tapCell(j);
          } catch (e) {
            bad.push(`${u.t} : ${e.message}`);
            return;
          }
          if (!document.querySelector('#info .uf')) bad.push(`${u.t} : pas de fiche`);
        });
        Object.assign(S, { moveFrom: null, inspect: null });
        render();
        return bad;
      });
      sansFiche.forEach(m => problems.push(`${label} : fiche d’unité (jour ${n}) : ${m}`));
      // rappel d'une unité dans la réserve, puis remise en jeu gratuite
      if (n === 2) {
        const u = await p.evaluate(() => G.grid.findIndex((v, j) => Z.canRecall(G, j)));
        if (u >= 0) {
          // position du plateau relue ici : la mise en page du style artiste peut avoir bougé depuis le début
          const b2 = await p.$eval('#map', e => {
            const r = e.getBoundingClientRect();
            return { x: r.x, y: r.y, w: r.width };
          });
          const c2 = b2.w / GN;
          await p.mouse.click(b2.x + ((u % GN) + 0.5) * c2, b2.y + (Math.floor(u / GN) + 0.5) * c2);
          await p.waitForTimeout(200);
          await p.$eval('[data-a=recall]', e => e.click()).catch(() => {});
          await p.waitForTimeout(150);
          if ((await p.evaluate(() => G.bench.length)) !== 1)
            problems.push(`${label} : le rappel d’une unité ne marche pas`);
          else {
            await shot('05b-reserve');
            await click('#pRes');
            const c = await p.evaluate(
              () =>
                [...Array(Z.N * Z.N).keys()]
                  .filter(j => Z.canPlaceBench(G, 0, j))
                  .sort(
                    (a, b) =>
                      Math.hypot((a % Z.N) - Z.MID, ((a / Z.N) | 0) - Z.MID) -
                      Math.hypot((b % Z.N) - Z.MID, ((b / Z.N) | 0) - Z.MID),
                  )[0],
            );
            /* case la plus proche du centre : une bulle de conseil peut couvrir le haut du plateau */ if (c != null) {
              // position du plateau relue : l'ouverture de la réserve peut décaler la mise en page (téléphone, v470)
              const b3 = await p.$eval('#map', e => {
                const r = e.getBoundingClientRect();
                return { x: r.x, y: r.y, w: r.width };
              });
              const c3 = b3.w / GN;
              await p.mouse.click(b3.x + ((c % GN) + 0.5) * c3, b3.y + (Math.floor(c / GN) + 0.5) * c3);
              if (await p.evaluate(() => G.bench.length))
                problems.push(`${label} : l’unité de la réserve ne se repose pas`);
            }
          }
        }
      }
    });
    // nuit en accéléré, avec une réaction si possible
    await step(`nuit ${n}`, async () => {
      await p.evaluate(() => {
        G.maxS = G.shelter = 200;
      });
      // v434 : jour de la nuit du Colosse, sa route (côté du Tank) s'affiche en rouge
      if (n === 10) await shot('09-route-colosse');
      await click('#go');
      await p.evaluate(() => {
        SPEED = 16;
      });
      let t = 0;
      while ((await p.evaluate(() => S.busy)) && t < 300) {
        await p.waitForTimeout(200);
        t++;
        // l'arrivée d'un boss remet la vitesse à ×1 : on réaccélère
        await p.evaluate(() => {
          if (SPEED === 1) SPEED = 16;
        });
        // v434 : plus de pause pendant les nuits de boss
        if (await p.evaluate(() => !!S.pause)) {
          problems.push(`${label} : pause pendant la nuit ${n}`);
          await click('#go');
        }
        if (t === 8) {
          const fps = await p.evaluate(
            () =>
              new Promise(r => {
                let k = 0;
                const s = performance.now();
                const f = () => {
                  k++;
                  if (performance.now() - s < 1000) requestAnimationFrame(f);
                  else r(k);
                };
                requestAnimationFrame(f);
              }),
          );
          // ordinateur : le style artiste (officiel depuis la v246) dessine le plateau entier, son éclairage et sa brume ;
          // sans carte graphique, le navigateur de test tient 21 à 23 images/s. Seuil abaissé à 20 en attendant d'alléger la nuit sur PC.
          const fpsMin = label === 'ordinateur' ? 20 : 25;
          // v394 : la 3D est la seule version. Sans carte graphique, le navigateur de test la calcule en logiciel
          // (SwiftShader) : ses images/s ne disent rien d'un vrai téléphone, on les note sans les juger.
          const gl3dLogiciel = await p.evaluate(() => {
            try {
              const gl = document.createElement('canvas').getContext('webgl');
              const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
              return (
                !gl || /swiftshader|llvmpipe|software/i.test(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '')
              );
            } catch (e) {
              return true;
            }
          });
          if (gl3dLogiciel)
            console.log(`  (info) ${label} : ${fps} images/s pendant la nuit ${n}, 3D calculée sans carte graphique`);
          else if (fps < fpsMin) problems.push(`${label} : seulement ${fps} images/s pendant la nuit ${n}`);
        }
        if (t === 3 && n === 2) await shot('06-nuit');
      }
      if (t >= 300) problems.push(`${label} : la nuit ${n} ne se termine pas`);
    });
    // aube : avancer dans les écrans en cliquant le premier choix
    let fell = false;
    await step(`aube ${n}`, async () => {
      for (let w = 0; w < 20 && !(await ov()); w++) await p.waitForTimeout(200);
      for (let k = 0; k < 15; k++) {
        const h = await ov();
        if (!h) break;
        if (/tombé|fallen/i.test(h)) {
          fell = true;
          break;
        }
        if (k === 0 && n === 1) await shot('07-aube');
        await overflow('aube : ' + h);
        const sel = [
          '#ov [data-a=lvl]',
          '#ov button.relic:not([disabled])',
          '#ov button.pick:not([disabled])',
          '#ov [data-a=evc]:not([disabled])',
          '#ov .go:not([disabled])',
          '#ov .skip:not([disabled])',
        ];
        let done = false;
        for (const s of sel) {
          if (await click(s)) {
            done = true;
            break;
          }
        }
        if (!done) break;
      }
      const h = await ov();
      if (h && !fell) {
        await shot(`bloque-nuit${n}`);
        problems.push(`${label} : bloqué sur l’écran « ${h} » après la nuit ${n}`);
      }
    });
    if (fell) {
      await shot('08-defaite');
      if (await click('[data-a=mdet]')) {
        if (!(await p.$('#meterP .mt-rows, #meterP .mt-0')))
          problems.push(`${label} : les détails de la partie sont vides`);
        await shot('08b-details');
        await click('[data-a=mback]');
      } else problems.push(`${label} : pas de bouton « Détails de la partie » après la défaite`);
      break;
    }
    const nn = await p.evaluate(() => G.night);
    if (nn !== n + 1) problems.push(`${label} : après la nuit ${n}, le jeu est au jour ${nn} (attendu ${n + 1})`);
    reached = n;
  }
  // sauvegarde : recharger la page et continuer la partie
  await step('reprise de la sauvegarde', async () => {
    const night = await p.evaluate(() => G.night);
    await p.reload();
    await p.waitForTimeout(600);
    if (await click('[data-a=load]')) {
      const n2 = await p.evaluate(() => G.night);
      if (n2 !== night) problems.push(`${label} : la sauvegarde reprend à la nuit ${n2} au lieu de ${night}`);
    }
  });
  errs.forEach(e => problems.push(`${label} : ${e}`));
  await b.close();
  return reached;
}

(async () => {
  const srv = await startServer();
  const only = process.env.ONLY;
  const r1 = !only || only === 'telephone' ? await run({ width: 390, height: 844 }, 'telephone') : '-',
    r2 = !only || only === 'ordinateur' ? await run({ width: 1280, height: 800 }, 'ordinateur') : '-',
    r3 = !only || only === 'paysage' ? await run({ width: 844, height: 390 }, 'paysage') : '-';
  // la même partie en anglais, sur téléphone
  const r4 = !only || only === 'anglais' ? await run({ width: 390, height: 844 }, 'anglais', 'en') : '-';
  console.log(
    `Navigateur : téléphone ${r1} nuit(s) jouée(s), ordinateur ${r2}, téléphone en largeur ${r3}, en anglais ${r4}, ${shots} captures dans tools/test-out/.`,
  );
  if (problems.length) {
    console.log(
      [...new Set(problems)]
        .slice(0, +process.env.MAXP || 40)
        .map(x => '  ✗ ' + x)
        .join('\n'),
    );
    process.exitCode = 1;
  } else console.log('  Aucun problème : pas d’erreur console, pas de fichier manquant, pas de défilement horizontal.');
  srv.close();
})();
