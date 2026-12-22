# Guide du code

À lire avant d’intervenir sur le code. Index détaillé (chaque fonction, chaque enveloppe, chaque bouton, avec sa ligne) : `docs/CARTE_CODE.md`, généré par `node tools/carte-code.js` (lancé aussi par `node tools/test.js`).

## Lire le code sans tout charger

Le code est formaté par Prettier (`.prettierrc.json`), mais les fichiers sont longs (`game-draw.js` fait 7 500 lignes, `engine.js` 4 800, `style.css` 17 600). Quelques lignes restent longues : ce sont des textes et des gabarits HTML, qu’on ne peut pas couper.

- Trouver où vit une fonction : `grep -n "nom" docs/CARTE_CODE.md`, puis `sed -n 'N,Mp' src/fichier.js | cut -c1-300`.
- Chercher dans le code : `grep -n "motif" src/*.js | cut -c1-200`.
- Ne jamais `cat` un fichier `src/` en entier.

## Bonnes pratiques à suivre

- **Mise en forme** : après chaque modification, `npx --yes prettier@3.3.3 --write <fichiers touchés>`. Pas d’autre style à la main.
- **Noms** : parlants pour tout nouveau code (`drawSmoke`, `zombieSpeed`), même si l’ancien code utilise des abréviations (`G`, `S`, `ii`).
- **Une règle de jeu va dans `engine.js`**, jamais dans `game*.js`. Le moteur ne touche pas au DOM.
- **Pas de nouvelle variable globale implicite** : toujours `const` ou `let`.
- **Pas de code mort** : une fonction remplacée est supprimée, pas laissée de côté (l’historique git la garde).
- **Commentaires** : en français, courts, pour expliquer le pourquoi (pas le quoi).
- **Tests** : une règle qui change a son test dans `tools/test-engine.js`.
- Un commit de mise en forme pure est noté dans `.git-blame-ignore-revs`, pour que `git blame` montre la vraie origine des lignes.

## Architecture en une minute

1. **Les données** (`src/data-cartes.js`, `src/data-horde.js`, `src/data-partie.js`) : des tableaux sans aucune règle, chargés avant le moteur. `data-cartes.js` : cartes `U`, évolutions `EVO`, traits `TRAITS`, coûts `COST`, matière des murs `WALL_MAT`, familles `FAM`, chefs `CHIEF`, arbre de talents `TAL_TREE`. `data-horde.js` : zombies `ZT`, événements de nuit `EVENTS`, mutations `MUTS`, Menaces `MENACES`. `data-partie.js` : reliques `RELICS`, personnage unique `CHARS` (v439), boutique `SHOP`. Chaque fichier range une fonction `ZDATA.nom = _t => ({ … })` (`_t` pour traduire).
2. `src/engine.js` : **les règles**, sans DOM, dans une fonction fermée qui expose seulement l’objet `Z` (liste des exports en bas du fichier). Tourne dans Node (tests, équilibrage) et dans le navigateur. Il lit les données en haut du fichier (`ZDATA`, avec `require` dans Node), puis : rôles, lieu unique `PLACES` (v439), chemins, état d’une partie (`newState`), collection et decks, pose (`canPlace`, `place`), fusion, et la nuit (`startNight`, `step`, `endNight`).
3. `src/game*.js` : **l’affichage** (plateau en Canvas 2D, personnages en 3D par `game-3d.js`). Ce sont des scripts classiques qui partagent leurs variables globales, chargés dans l’ordre de `index.html`. Un fichier peut donc utiliser tout ce qui est défini avant lui.
4. `src/style.css` : tout le style, empilé par version.

## Variables globales principales

| Nom | Où | Rôle |
|---|---|---|
| `Z` | engine.js | le moteur (règles et données) |
| `G` | game.js (`newGame`) | l’état de la partie, créé par `Z.newState` : grille, nuit, énergie, ferraille, zombies… C’est ce qui est sauvegardé |
| `S` | game.js (`newGame`) | l’état de l’interface pendant une partie : pioche, main, défausse, carte choisie, `busy` pendant la nuit |
| `META` | game.js (`loadMeta`) | la progression entre les parties (collection, decks, meilleur score) |
| `OPT` | game.js | les options (son, vitesse, mode économie…) |
| `ACT` | game-screens.js | les actions des boutons : `data-a="nom"` appelle `ACT.nom` |
| `V`, `FX`, `PT` | game-draw.js | état visuel de la nuit (positions animées, effets, particules) |
| `cv`, `ctx` | game-draw.js | le canvas de la carte et son contexte 2D |
| `DE` | game-menu.js | `document.documentElement` (classes `artx`, `felton`…) |
| `SFX` | audio.js | les sons : `SFX.play('shot', écart, pan)` (pan -1..1 : gauche/droite, voir `sndPan(i)`) ; son d’arme d’une unité : table `SND` dans `game-ui.js`, sinon `weaponSoundByKind` (piège, puis catégorie) ; son de pose : `PLACE_SOUND` |
| `_t` | i18n.js | traduction : `_t('texte')` ou `` _t`… ${x} …` `` |
| `$` | game.js | `document.querySelector` |
| `ii('nom')`, `ink('nom')` | game.js | icônes dessinées (à la place des emojis, interdits) |

Clés `localStorage` : `abri-save` (partie en cours, `SAVE_V`), `abri-meta` (progression), `abri-opts`, `abri-defi`, `abri-ftab`, `abri-style`, `abri-tuto`.

## Ajouter un effet à une fonction existante : `avant` / `apres` (v395)

Les fichiers chargés tard (`game-anim.js`, `game-fx2.js`, `game-artx.js`, `game-fx3.js`, `game-fx5.js`, `game-repliques.js`, `game-fiche.js`, `game-accueil.js`, `game-menufx.js`) ajoutent des effets aux fonctions de l’interface. Ils ne les recouvrent plus : ils **inscrivent** leur ajout.

```js
apres('render', function () {
  /* effet en plus, après render */
});
avant('hide', function () {
  /* effet avant hide */
});
```

- Mécanisme en haut de `src/game.js` (`avant`, `apres`, `avecAjouts`). La fonction de base `render` lance `renderBase`, entouré de ses ajouts : les « avant » du dernier inscrit au premier, les « après » dans l’ordre de chargement.
- Une erreur dans un ajout est écrite dans la console mais n’empêche ni la fonction de base ni les autres ajouts.
- Pour garder une valeur entre l’avant et l’après (ex. l’écran avant `show`), utiliser une pile (`push` dans l’avant, `pop` dans l’après) : la fonction peut être rappelée pendant qu’elle s’exécute.
- Fonctions concernées et ordre exact : `docs/CARTE_CODE.md`, « Ajouts aux fonctions ».
- Une nouvelle fonction de l’interface qui doit accepter des ajouts : `function nom(...) { return avecAjouts('nom', nomBase, this, arguments); }` puis `function nomBase(...) { … }`.
- **Interdit** : une nouvelle enveloppe `const f0 = f; f = function…` sur une fonction de l’interface (le test moteur le refuse). Restent enveloppées seulement les fonctions de dessin du plateau (`frameInner`, `drawUnit`, `unitAnim`…, voir « Fonctions enveloppées » de `docs/CARTE_CODE.md`, domaine de la 3D) et deux écrans (`collectionScreen`, `deckEditor`, remplacés par la collection de `game-coll.js`).
- Pour un effet qui fait partie de la fonction, le plus simple reste de le mettre directement dans la fonction de base.

## Le style artiste (seul style depuis la v246)

- Toujours actif : `html.artx` est posé dans `index.html`. Son CSS est préfixé `html.artx`, son JS vit surtout dans `game-artx.js` et `game-coll.js`, ses images dans `assets/art/`.
- Le code de l’ancien style (plateau dessiné de la v205, ancienne collection, tests `AX.on()` / `ARTX()`) est supprimé depuis la v396, avec les règles CSS qui ne visaient plus rien. Il reste des règles CSS anciennes écrasées par celles de `html.artx` : les retirer demande une vérification écran par écran.
- **La 3D est la version du jeu depuis la v394** (décision d’Amine) : personnages, zombies et objets viennent de `game-3d.js`. Les dessins 2D de `game-draw.js` ne servent plus que de repli (Mode économie, appareil trop lent). Voir `docs/CODE_3D.md`.
- Déblocage d’une carte dans la collection (v268) : classe `LcBreak` dans `game-coll.js`.
- Carnet des combos et des évolutions (v448) : `game-carnet.js`. Le moteur donne à chaque combo un `id` et une ampleur `n` (`comboTxt`, liste `Z.COMBOS`, médailles `Z.comboMedal`) ; `comboFx` appelle `carnetCombo`, qui tient `META.combos` et `META.evoIndice` et annonce par le bandeau des succès (`ACHQ`). Un nouveau combo s’ajoute dans `Z.COMBOS` et passe son id à `comboTxt`.
- Roue d’actions (v461) : `game-roue.js`. Quand `S.moveFrom` désigne un élément posé, `roueSync` (après `render`, `show`, `hide`) pose `#roue` au-dessus de `#map` ; `roueActions(i)` choisit les boutons, `ROUE_PLACE` leur place. Les boutons Talents, Rappeler, Réarmer, Désamorcer passent par `clicBoutonsAction` (game-ui.js) ; la fiche (`#info`) n’affiche plus ces boutons pendant un déplacement (ils restent pour `S.inspect`, après une pose).
- Accueil : `title()` appelle `axTitleHtml()` (game-artx.js) ; le décor est le calque `#axbg`, habillé par `game-accueil.js` (v301).

## Le CSS

- Organisé par version (`/* v126 : … */`), pas par écran : une même zone peut être réglée à plusieurs endroits, **la dernière règle l’emporte**.
- Avant de modifier un sélecteur : `grep -n "sélecteur" src/style.css | cut -c1-200` pour voir toutes ses règles.
- Pour un réglage nouveau, l’ajouter à la fin avec un commentaire `/* vNNN : … */`.

## Recettes

- **Nouvelle carte** : données dans `U` (`src/data-cartes.js`) et son coût dans `COST` ; si elle a un effet nouveau, la règle va dans `engine.js`, puis affichage (nom, texte, icône) dans `game.js` si besoin, traduction dans `lang-en.js`, et test dans `tools/test-engine.js`. Lire d’abord `docs/GAME_DESIGN.md`.
- **Nouvelle illustration de carte** (`assets/cards_cartoon/`) : la déclarer dans `CART_FILES` (`game.js`), puis `python3 tools/miniatures.py` (miniature dans `assets/cards_min/`, ou `assets/art_min/cards/` pour l’artiste, vérifiée par le test moteur). Les petites cartes affichent la miniature ; `hdArt(élément)` passe une grande carte à l’image complète.
- **Nouveau texte** : en français dans `_t('…')`, traduction dans `src/lang-en.js` (clé = texte français exact). Le test moteur signale les oublis.
- **Nouveau bouton** : `<button data-a="nom">` et une entrée `nom:()=>{…}` dans `ACT` (`game-screens.js`).
- **Nouvel effet de nuit** : `playEvents` (`game-ui.js`) reçoit les événements du moteur ; le dessin se fait dans `frameInner` / `drawFX` (`game-draw.js`).
- **Systèmes détaillés** (accueil, menus, chargement, effets des cartes, traces, murs, combos, tanks, abri, talents…) : `docs/CODE_SYSTEMES.md`.
- **3D** (seule version depuis la v394) : `docs/CODE_3D.md`.
- **Dessin** : chaque élément dans un `try{}catch(e){}` pour que la boucle d’affichage ne s’arrête jamais.
- **Mise en ligne** : voir `CLAUDE.md` (numéro de version à trois endroits, `node tools/test.js`).

## Outils

| Fichier | Rôle |
|---|---|
| `tools/test.js` | tous les tests (régénère aussi la carte du code) |
| `tools/test-engine.js` | tests du moteur (Node, ~3 s) |
| `tools/test-browser.js` | le vrai jeu dans Chromium (~3 min) |
| `tools/balance.js` | équilibrage, seulement quand Amine le demande |
| `tools/equilibrage.js` | génère `docs/EQUILIBRAGE_IA.md` (règles et valeurs pour une IA) |
| `tools/carte-code.js` | génère `docs/CARTE_CODE.md` |
| `tools/miniatures.py` | miniatures des illustrations de cartes (`assets/cards_min/`, `assets/art_min/cards/`) |
| `tools/art-liste.js` | liste des images de l’artiste |
| `tools/*.py` | génération ponctuelle d’images (textures, pack d’interface, agrandissement) |
