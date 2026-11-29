# Guide du code

À lire avant d’intervenir sur le code. Index détaillé (chaque fonction, chaque enveloppe, chaque bouton, avec sa ligne) : `docs/CARTE_CODE.md`, généré par `node tools/carte-code.js` (lancé aussi par `node tools/test.js`).

## Lire le code sans tout charger

Le code est formaté par Prettier (`.prettierrc.json`), mais les fichiers sont longs (`engine.js` et `game-draw.js` près de 6 000 lignes, `style.css` 14 000). Quelques lignes restent longues : ce sont des textes et des gabarits HTML, qu’on ne peut pas couper.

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

1. `src/engine.js` : **les règles**, sans DOM, dans une fonction fermée qui expose seulement l’objet `Z` (liste des exports en bas du fichier). Tourne dans Node (tests, équilibrage) et dans le navigateur. Données des cartes `U` (l. 15), évolutions `EVO`, traits `TRAITS`, zombies `ZT`, événements `EVENTS`, reliques `RELICS`, familles `FAM`, mutations `MUTS`, personnages `CHARS`, boutique `SHOP` ; puis chemins, état d’une partie (`newState`), collection et decks, pose (`canPlace`, `place`), fusion, et la nuit (`startNight`, `step`, `endNight`).
2. `src/game*.js` : **l’affichage**. Ce sont des scripts classiques qui partagent leurs variables globales, chargés dans l’ordre de `index.html`. Un fichier peut donc utiliser tout ce qui est défini avant lui.
3. `src/style.css` : tout le style, empilé par version.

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
| `SFX` | audio.js | les sons : `SFX.play('shot')` |
| `_t` | i18n.js | traduction : `_t('texte')` ou `` _t`… ${x} …` `` |
| `$` | game.js | `document.querySelector` |
| `ii('nom')`, `ink('nom')` | game.js | icônes dessinées (à la place des emojis, interdits) |

Clés `localStorage` : `abri-save` (partie en cours, `SAVE_V`), `abri-meta` (progression), `abri-opts`, `abri-defi`, `abri-ftab`, `abri-style`, `abri-tuto`.

## Le piège principal : les fonctions enveloppées

Les fichiers chargés tard (`game-anim.js`, `game-fx2.js`, `game-artx.js`, `game-fx3.js`, `game-fx5.js`, `game-coll.js`, `game-fiche.js`, `game-accueil.js`, `game-menufx.js`) ajoutent des effets en **remplaçant** des fonctions existantes :

```js
{const r0=render;render=function(){r0.apply(this,arguments);/* effet en plus */}}
```

Conséquences :
- Modifier `render` dans `game-ui.js` ne suffit pas toujours : 7 enveloppes passent après (`game-fx2.js`, puis 6 dans `game-artx.js`). Même chose pour `playEvents` (4), `frameInner` (4), `applyArt` (4).
- La dernière enveloppe chargée s’exécute en premier ; elle peut court-circuiter l’original (ex. `collectionScreen` dans `game-coll.js` remplace tout en style artiste).
- La liste à jour est dans `docs/CARTE_CODE.md`, « Fonctions enveloppées ».

Pour un **nouvel** effet visuel, préférer modifier directement la fonction d’origine plutôt qu’ajouter une enveloppe de plus. Si une enveloppe est vraiment utile (effet séparé qu’on veut pouvoir retirer d’un bloc), garder la forme ci-dessus, dans un bloc `{ }`, avec un `try{}catch(e){}` autour de l’ajout.

## Deux styles en parallèle

- Le style actuel (cartoon) reste celui des joueurs.
- Le style artiste vit sous `html.artx` (CSS) et dans `game-artx.js`, `game-coll.js` (JS, testé avec `ARTX()` ou `AX.on()`), avec les images de `assets/art/`.
- Déblocage d’une carte dans la collection (v268) : classe `LcBreak` dans `game-coll.js` (coque grise clonée de `.cf`, six éclats en `clip-path`, fissures en SVG, particules sur une toile `.lcb-fx` créée le temps de l’effet). `lcBreakBuy(t)` est appelé par `unlockFx` (`game-anim.js`) après un achat ; `lcBreakNew` révèle les cartes de `CNEW` (classe `lc-pend` tant qu’elles attendent). Sons `rumble` et `shatter` dans `audio.js`.
- Accueil du style artiste (v245) : `title()` appelle `axTitleHtml()` (game-artx.js) quand `html.artx` est actif ; `show()` met la classe `axh` sur `#ov` ; le décor est le calque `#axbg`, fixe depuis la v260 (ne suit plus la souris ; lueurs gardées).
- Une modification du style artiste ne doit jamais changer le style actuel : la préfixer par `html.artx`.

## Le CSS

- Organisé par version (`/* v126 : … */`), pas par écran : une même zone peut être réglée à plusieurs endroits, **la dernière règle l’emporte**.
- Avant de modifier un sélecteur : `grep -n "sélecteur" src/style.css | cut -c1-200` pour voir toutes ses règles.
- Pour un réglage nouveau, l’ajouter à la fin avec un commentaire `/* vNNN : … */`.

## Recettes

- **Nouvelle carte** : données dans `U` de `engine.js` (règles), puis affichage (nom, texte, icône) dans `game.js` si besoin, traduction dans `lang-en.js`, et test dans `tools/test-engine.js`. Lire d’abord `docs/GAME_DESIGN.md`.
- **Nouvelle illustration de carte** (`assets/cards_cartoon/`) : la déclarer dans `CART_FILES` (`game.js`), puis `python3 tools/miniatures.py` (miniature dans `assets/cards_min/`, ou `assets/art_min/cards/` pour l’artiste, vérifiée par le test moteur). Les petites cartes affichent la miniature ; `hdArt(élément)` passe une grande carte à l’image complète.
- **Nouveau texte** : en français dans `_t('…')`, traduction dans `src/lang-en.js` (clé = texte français exact). Le test moteur signale les oublis.
- **Nouveau bouton** : `<button data-a="nom">` et une entrée `nom:()=>{…}` dans `ACT` (`game-screens.js`).
- **Nouvel effet de nuit** : `playEvents` (`game-ui.js`) reçoit les événements du moteur ; le dessin se fait dans `frameInner` / `drawFX` (`game-draw.js`).
- **Accueil (v301)** : `src/game-accueil.js`, chargé en tout dernier. Il enveloppe `axGlow` (game-artx.js) : logo `logo-accueil.webp`, et une scène `#accScene` (1672 × 941, fond `accueil.webp`) dans `#axbg`, placée par `accPlacer` (couvre l’écran sur PC ; sur téléphone, plateau centré entre logo et menu). Animations (étoiles, éclair, lanterne, fumée, braises, reflets sur les cartes dessinées via `accMatrice`) en CSS `.acc-*` (fin de `style.css`). Boutons : ceux de l’accueil d’avant, qui ne grossissent plus. Maquette d’origine : `maquette-accueil.html`.
- **Animations des menus (v302)** : `src/game-menufx.js`, chargé en tout dernier. Enveloppe `show` (cascade `--mi`, onglet qui glisse `.mfx-tabslide` quand le même écran se redessine, barres `.bar > i` / `.achbar > i` qui se remplissent, pièces après un achat, classe `mfx-pause` sur `#ov` pour la pause floutée, grésillement `.mfx-scan` à l’ouverture), `hide` (copie fantôme `.mfx-ghost` qui s’efface : `hide()` reste instantané) et `showAch` (reflet et éclats). Vague `.mfx-wave` et lueur `.mfx-glow` sur les boutons du panneau, secousse `.mfx-nope` sur un prix trop cher, cadenas `.mfx-lock`. CSS `.mfx-*` en fin de `style.css`. Rien ne joue en Mode économie ou en mouvement réduit (`menuFxOff`). Maquette validée : artifact « Barricard animations de menus ».
- **Aperçu 3D (v304, essai)** : `src/game-3d.js`, chargé en tout dernier, ne fait rien sans `?3d=1` (mémorisé dans `abri-3d` ; `?3d=force` désactive le garde-fou). Zombies en direct (v309) : chargement de `assets/lib/` (three.js r128, fflate, `FBXLoader.js` corrigé pour Mixamo, `BufferGeometryUtils.js`, `SkeletonUtils.js`) puis `src/zombies-3d.js` (`zombiesMixamo` : `ROSTER`, `habiller`, `fusionner` qui réunit accessoires et cheveux par os pour passer d’environ 80 objets à une quinzaine). `zombiesEnDirect` prépare un modèle par type au repos, donne à chaque zombie vu une case d’une grille 8 × 8 (`instancePour`, deux nouveaux au plus par image, réserve réutilisée), choisit son geste (`gesteDe` : mort, attaque, marche ou attente, fondu de 0,25 s), rend la grille une fois par image, et `DIRECT.dessiner` recopie la case dans le canvas du jeu. Garde-fou : plus de 2 s cumulées sous 32 images/s → retour aux planches. Planches (survivants, et repli des zombies) : `assets/3d/planches.js` et `assets/3d/planches/*.webp`, refaites par `node tools/export-3d.js` avec la fabrique `tools/3d/fabrique-3d.js`. Maquettes : artifacts « Barricard test 3D » et « Barricard roster zombies 3D ».
- **Animations des survivants (à brancher)** : `assets/3d/survivants-clips.json`, 17 animations Mixamo converties pour le X Bot (format identique à `zombies-clips.json`) : `repos`, `touche`, `touche2`, `mort` ; pistolet `pistoletRepos`, `pistoletTir`, `pistoletJeu`, `pistoletGenou` ; fusil (lance-flammes) `fusilRepos`, `fusilTir`, `fusilMort` ; épée à deux mains (hache du bûcheron) `epeeRepos`, `epeeFrappe`, `epeeFrappe2`, `epeeImpact`, `epeeMort` ; arc (arbalète) `arc`. Les maquettes sources des zombies sont gardées dans `tools/3d/maquette-roster-zombies.html` (gabarit : `__XBOT__`, `__CLIPS__`, `__SPRITES__`, `__FBXLOADER__`, `__COMMUN__` = partie commune de `tools/3d/maquette-mixamo-commun.html`).
- **Animations des survivants (v2)** : `assets/3d/survivants-clips.json` compte 46 animations. Ajoutées depuis Mixamo (X Bot, FBX sans peau) avec `node tools/3d/convertir-mixamo.js assets/3d/survivants-clips.json nom=fichier.fbx …` : `attente`, boxe (`boxeGarde`, `boxeCoup`, `boxeCoup2`), `lancer`, bouclier (`bouclierGarde`, `bouclierCoup`, `bouclierParade`), `soin`, `soin2`, `coupPied`, `tourbillon`, `crier`, `assis` (au sol), `assis2` (sur un siège), `victoire`, `peur`, `couche` (tir allongé), `soinMagique`, et le pack « Pro Melee Axe » pour les armes à une main (`hacheRepos`, `hacheGarde`, `hacheCoup`, `hacheCoup2`, `hacheRevers`, `hacheCombo`, `hacheParade`, `hache360`, `hacheCoupPied`, `toucheVentre`, `cri`, `torse`). Dans `src/survivants-3d.js` : `GESTES` par façon de se battre, `GESTES_PERSO` par survivant.
- **Survivants 3D en jeu (v316, `?3d=1`)** : `survivantsEnDirect` dans `src/game-3d.js`. Enveloppe `drawUnitInner` : une carte du roster (`ROSTER` de `src/survivants-3d.js`) est dessinée depuis sa case d’une grille WebGL 6 × 6 (cases de 2,2 m ; échelle du plateau v317 : une case T = 64 px fait 1,2 m, soit `PX_M` = 53 px par mètre comme les zombies 3D, le grossissement 1,45 des pièces étant annulé ; les tailles des gabarits se voient), tournée vers `facing[i]`. Modèles habillés à la demande (`demander`, un par moment libre), un nouveau par image au plus. Gestes (`gesteDe`, v320) : un coup (agir/agir2, joué une fois) va jusqu’au bout avant le suivant, qui alterne les variantes ; `ouchT` → toucher au plus toutes les 2,5 s ; geste « rare » (`GESTES_PERSO`, ex. l’Hercule qui se frappe la poitrine) toutes les 9 à 16 s au repos ; nuit → viser, jour → attendre, soutien près d’un Colosse → peur, fin de nuit avec aube → victoire 4,5 s. Qualité partagée (v322) : `surveiller` mesure le jeu (v323 : pas pendant un écran ouvert par-dessus le plateau, `ecranOuvert`, ni 3 s après, et la 3D se fige pendant ce temps ; la qualité remonte d’un cran après 3 fenêtres au-dessus de 40 images/s) ; s’il rame, `niveau3D` baisse la cadence des deux grilles 3D (`CADENCES` 30 → 15 → 8 images 3D/s) avant de couper (`coupures`, seuil 15 images/s au plus bas) ; pas de lissage des contours sur téléphone (`TELEPHONE`). Garde-fou d’origine (v318, `creerGardeFou`) : moyenne des images/s par fenêtres de 3 s, deux fenêtres de suite sous 22 → retour aux dessins avec un message (`annoncer`) ; l’habillage ou la copie d’un modèle (`calme`, 1,5 s) et les coupures de plus d’1 s ne comptent pas. Rendu des survivants limité à 30 images/s. Mode économie : dessins.
- **Gestes de repos (v324)** : vue de dessus gardée (essai de vue de 3/4 abandonné à la demande d’Amine). Contre-jour froid (`contreJour`) dans les deux grilles 3D. Gestes de repos des survivants : `choisirPause` (un seul survivant à la fois, chacun au plus toutes les 15 s ; jour toutes les 4 à 8 s ; nuit seulement les gestes calmes, toutes les 9 à 15 s, 5 s après le dernier coup), liste `MS.pauses` (`PAUSES_COMMUNES`, `PAUSES` par prise, et le geste `rare` de `GESTES_PERSO` compté double) ; une animation absente de `survivants-clips-jeu.json` est ignorée, donc les gestes Mixamo à venir (`pistoletRecharge`, `fusilRecharge`, `provoquer`, `applaudir`, `pouce`, `etirer`, `regarderAutour`) s’activent dès leur conversion.
- **Visages et maquette (v325)** : `visage` (`src/survivants-3d.js`) dessine yeux (blanc, pupille, reflet), sourcils épais couleur des cheveux (en V pour la catégorie Mêlée), nez et bouche, sans contour noir. Maquette : vue « Visage » (la caméra suit l’os de la tête) et action « Gestes de repos » (enchaîne `MS.pauses` du survivant et liste les animations Mixamo encore à télécharger).
- **Gestes de repos, animations d’Amine (v326)** : `pouce` (Standing Thumbs Up), `applaudir` (Cheering), `menacer` (Threatening), `provoquer` (Taunt), `fusilRecharge` (Reloading), `deception` (Loser) ajoutées à `survivants-clips.json` puis allégées dans `survivants-clips-jeu.json`. `deception` seulement pour un survivant blessé (moins d’un tiers de ses PV, 4e argument de `MS.pauses`). Choix guidé par la vue de dessus : seuls comptent les gestes qui changent la silhouette vue d’en haut.
- **Animations d’Amine, suite (v327)** : `hacheDescendant` (Standing Melee Attack Downward) pour les coups de Fend-la-Bûche (`GESTES_PERSO.axe`, agir et agir2 plus vif) ; gestes de repos `salut` (Salute), `etirer` (Arm Stretching, accéléré ×1,6) et `regarderAutour` (Look Around, aussi la nuit).
- **Lisibilité vue du dessus (v328)** : objets tenus grossis (`GROSSI`, `tenu` dans `src/survivants-3d.js` : petits objets ×1,6, armes à feu, torche et hache ×1,3), acier sombre éclairci (`#6a707a`), soleil plus rasant (-6, 6, 4) dans les deux grilles 3D et la maquette, ombre douce sous chaque survivant 3D (`ombrePortee` dans `survivantsEnDirect`) pour le détacher du jeton.
- **Différencier vu du dessus (v329)** : `TEINTES` (après `ROSTER` dans `src/survivants-3d.js`) remplace le haut (`h`), la couleur des cheveux ou du chapeau de 28 survivants qui se confondaient (cartes en bichromie : couleurs libres) ; mèches des cheveux plus contrastées (`hc`).
- **Tir à genou (v330)** : `fusilVersGenou` (Rifle Aim To Kneel), `pistoletGenouRepos` (Pistol Kneeling Idle, geste de repos des pistolets, aussi la nuit), `pistoletVersGenou` (Pistol Stand To Kneel, pas encore utilisé). `node tools/3d/pose-finale.js assets/3d/survivants-clips.json nom=source+haut` fige bassin et jambes sur la dernière image de `source` et anime le reste avec `haut` : `fusilGenou` (garde) et `fusilGenouTir` (tir) pour la Biathlète et l’Œil des secours, à la place du tir allongé. Relancer ensuite `alleger-clips.js`.
- **Objets (v331)** : Fend-la-Bûche n’a plus qu’une hache, Miss One-Colt qu’un revolver. Flammes de torche : `flamme` (halo orange translucide, cœur jaune) dans un groupe `userData.flamme`, redressé vers le ciel et vacillant à chaque image par `MS.animerFlammes(obj, t)` (appelé dans `survivantsEnDirect` et la maquette).
- **Gunplay (v332)** : `pistoletJongle` (Gunplay, pose de cow-boy revolver levé) : geste de repos du jour des pistolets, et victoire à l’aube de Miss One-Colt et Miss Two-Colts (`GESTES_PERSO`).
- **Tir du Bazooka (v333)** : `GESTES_PERSO.rocket.agir` = Gunplay (`pistoletJongle` ×1,3). `MS.animerArmes(obj, poids)` pose les armes `VISE_AVANT` (bazooka) sur l’épaule droite, pointées vers l’avant, pendant le tir (fondu `wVise` ; v334 : `MILIEU_TUBE` sur l’os `RightArm` + `SUR_EPAULE`, repère de la scène car le jeu tourne l’image et pas le modèle), et `armeEtRecul` (`survivantsEnDirect`) ajoute un recul du corps (`RECUL`, `MS.reculDe`). Le groupe de l’arme est une « ancre » (`userData.ancre`) : `fusionner` (`src/zombies-3d.js`) y fusionne ses pièces au lieu de les coller dans l’os de la main, pour qu’il puisse pivoter.
- **Survivants 3D (maquette)** : `src/survivants-3d.js` (`survivantsMixamo(THREE, zombiesMixamo(THREE))`) habille le X Bot pour les 58 survivants humains (`ROSTER` : couleurs par zone en raccourcis `h b ab bs c j p`, `coif`, `chap`, `vis`, `corps`, `arme`, `gauche`), avec les outils partagés de `src/zombies-3d.js` (`outils`, peau sans marbrures avec `propre`). Coiffures et chapeaux sont calés sur la tête mesurée du mannequin (`mesureTete`). Armes dans le repère du poing droit (`POING` : l’axe X traverse le poing, l’axe Y pointe vers l’avant). Gestes par prise (`GESTES` : pistolet, fusil, arc, mêlée, soin) sur `survivants-clips.json`. Gabarits (`GABARITS`, `CARRURES`) : taille, élargissement du tronc par les os, et `sculpter` qui épaissit ou affine le corps au repos le long des normales, par région (bras, épaules, torse, poitrine, ventre, hanches, cuisses, mollets, cou), sans étirer les os. Tenues d’après les illustrations des cartes. Maquette : `tools/3d/maquette-survivants.html` (artifact « Barricard survivants 3D », `#id` dans l’adresse pour ouvrir un survivant).
- **Pack 3D (v329, branché au jeu)** : `tools/3d/maquette-pack.html` + `src/pack-3d.js` (`packMixamo(THREE, MZ, MS)` → `LISTE`, `LOTS`, `effets`, `fusionnerPieces`) : les 17 cartes sans 3D (tourelles, chiens-cowboys, groupes, véhicules) et le Chien zombie. Humains = X Bot habillé (`ctx.humain(Z)`, `Z.gestes` remplace les gestes, `Z.apres(obj)` ajoute des pièces : tête de chien `teteChien`, rangers, minigun) ; machines en pièces `O.piece` fusionnées par couleur (`fusionnerPieces`, ~800 appels de dessin pour les 18). Règle d'Amine : chaque carte tient dans sa case de 1,2 m (repos et garde : tout le modèle ; action : le corps, bras et jambes peuvent frapper la case voisine) ; vérifié par `MAQ.simuler(28)` (mesure sur les sommets et les os), grille et carrés orange dans la page (« Cases voisines »). Cartes à deux : 85 % (`DUO`), Bal des épouvantails 80 % (`BAL`, Monsieur Paille en croix sur son poteau). Chien zombie : modelé et animé dans Blender 5 par `tools/3d/blender/chien-zombie.py` (Skin + squelette de 23 os, couleurs peintes, animations `attente`, `course`, `attaque`, `touche`, `mort`) → `assets/3d/chien-zombie.glb` (+ `chien-zombie.blend` à ouvrir dans Blender), lu par `assets/lib/GLTFLoader.js` (three r128) et rendu en aplats avec contour (`chienBlender`, `toonifier`). Relancer : `pip install bpy` puis `python tools/3d/blender/chien-zombie.py`. Artifact « Barricard pack 3D ».
- **Pack 3D dans le jeu (v329)** : `survivantsEnDirect` (`src/game-3d.js`) crée `PK = packMixamo(THREE, MZ, MS)` ; une carte de `PACK` (toutes sauf `zdog`) est fabriquée quand le navigateur a du temps libre (`demanderPack` → `fabriquerPack`, humains habillés une fois par tenue dans `humainPack`) et gardée en réserve (`reservePack`) ; `instancePack` la pose dans une case de la grille, `liberer` la remet en réserve. Gestes : `gesteDe` comme les survivants (pas de gestes de repos), `jouerPack` les fait jouer à ses humains (`gestePack` : `Z.gestes` d'abord) et `animerPack` appelle `maj(dt, t, acte, depuis)` de la carte (`ACTE_PACK` : agir2 → agir, peur → viser, victoire et pause → attendre). Effets du pack en 3D : seulement fumée et étincelles (`fxPack`) ; balles, obus, éclairs et ondes restent ceux du jeu en 2D. Chien zombie : `zombiesEnDirect` charge `assets/3d/chien-zombie.glb`, le rend en aplats (`PK.toonifier`) et l'ajoute à `MODELES.zdog` (clips `chien_*`, `sansBase` : la rotation de base du dessin `DOWN` n'est pas appliquée au modèle).
- **3D : moins d’animations en code (v330)** : `unitAnim` est enveloppé dans `src/game-3d.js` : pour un survivant affiché en 3D (`SURV.gere(i)`), plus de respiration, d’élan, de sursaut, ni des réactions et petits gestes de `game-fx3.js` ; restent le glissement (`SLD`) et le grossissement au toucher (`tapScale`). Hors 3D (dessins, Mode économie, repli), rien ne change. À la pose (`bornT` de moins de 4 s), `reagirALaPose` joue un geste de `MS.pauses` (sans `regarderAutour`, `etirer`, `pistoletGenouRepos`, `deception`) puis le survivant reste au repos. Gestes de repos plus rares : un seul à la fois, chacun au plus toutes les 40 s ; le suivant 12 à 20 s après (25 à 40 s la nuit).
- **Chargement des images** : `src/game-load.js`. L’écran de chargement (`#boot`, style dans `index.html` ; v254 : fond et logo allégés dans `assets/boot/`, barre dans le panneau noir, étape, pourcentage et astuces `BOOT_TIPS`) attend l’essentiel (`bootUrls`) ; le reste se charge ensuite en arrière-plan (`preloadBackground`), en sautant ce que le service worker garde déjà.
- **Effets des cartes (v266)** : lumière de la scène (`.cf-lum`, selon `html[data-axph]`), reflet du cadre (`.cf-met`, masque = le cadre), bonus en vert (`bonusCoins`), bandeau Nouveau (`isNewCard`, `META.seenC`), et animations dans `game-anim.js` (voir `docs/IDEES_CARTES.md`).
- **Traces des nuits (v274)** : `MARKS` (`game-draw.js`) : `h` = passages de la horde sur une grille 40 × 40 (`sampleHordeTrail`, image `trailCv`), `b` = taches de sang (`addBloodMark`, dessinées sur `decal`). Sauvegardé dans `abri-save` (clé `m`), remis à zéro par `resetMarks()` dans `newGame`. Choc à la pose : `poseImpactFx` (appelé par `landFx`), saut `hopT` ; réaction au toucher : `pieceTapReact`.
- **Murs (v276)** : matière `Z.matOf(t)` (`WALL_MAT`) ; enclos `Z.enclosed(G)` ; courant `Z.electrified(G)`. Un tireur perché garde son mur dans `u.perch` (la case de la grille contient le tireur) : utiliser `Z.wallAt(G, j)` pour « le mur de la case », `vacate(st, j)` (moteur) pour libérer une case sans perdre le mur, `boardUnits()` et `rebuildPos()` (`game.js`) côté interface. Dessin : `drawPerched`, `drawFireBeds` / `drawFireFlames` (v277-278 : Nappes de feu, murs en bois en feu et zombies qui brûlent, même feu animé ; les cases voisines fusionnent en un brasier), `drawCurrent`, `drawEnclosure`, `drawRamparts` (v278 : raccord par matière, objets seuls dans `WALL_SOLO`, relief `murRelief`) (`game-draw.js`) ; mots-clés des cartes `KEYWORDS` (`game.js`).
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
