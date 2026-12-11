# Barricard (anciennement « Dernier Abri »)

Nom du jeu (v144, décision d’Amine) : **Barricard** (barricade + card), le même dans toutes les langues. « Dernier Abri » reste l’indicatif radio de la maison dans l’histoire et le nom de la Mutation 10. Le dépôt et l’adresse du site gardent l’ancien nom.

Roguelite de cartes de survie zombie, destiné d'abord à Steam (PC), avec une version mobile ensuite.
Le jour, le joueur pose des cartes autour de sa maison. La nuit, la horde attaque en temps réel et la défense se joue toute seule. Le but est de tenir 30 nuits jusqu’à l’arrivée des secours (victoire, puis 10 niveaux de Mutation) ; le joueur peut aussi rester en mode infini pour le score.

Le document de conception complet est dans `docs/GAME_DESIGN.md`. Lis-le avant toute modification de règles.

## Contexte du créateur

- Amine développe seul, sans expérience de programmation de jeu : c'est toi qui écris le code.
- Il communique en français et veut des réponses courtes et directes.
- Il teste souvent sur son téléphone : chaque changement doit rester jouable en portrait à environ 390 px de large, et bien tenir sur un écran d'ordinateur (1280 × 800).
- Challenge ses idées quand elles nuisent au jeu, et propose des options réalisables.

## Stack technique

- HTML, CSS et JavaScript sans framework ni étape de build. Ouvrir `index.html` suffit pour jouer.
- Rendu de la carte en Canvas 2D (`src/game.js`). Tous les graphismes sont dessinés en code pour l'instant.
- Polices (v248, une police par rôle, fichiers dans `assets/fonts/`) : **Special Elite** pour les titres et les documents de l’histoire (radio, journal, rapport) → `var(--ax-titre)` / `var(--f-disp)` ; **Oswald** pour les boutons, onglets et chiffres → `var(--ax-head)`, et sur le canvas `FONT_CHIFFRE` ; **Atkinson Hyperlegible** pour tout le texte → `var(--f-body)`. Exception (v252) : **Creepster** (`var(--ax-nuit)`) pour le seul bouton « Affronter la nuit ». Jamais de nom de police écrit en dur ni de `system-ui` pour du texte.
- Interface en français (langue source) et en anglais (`src/lang-en.js`).

## Structure

**Avant d’intervenir sur le code : lis `docs/CODE.md`** (architecture, variables globales, fonctions enveloppées, recettes), puis cherche dans `docs/CARTE_CODE.md` la ligne exacte de ce que tu veux modifier.

- `index.html` : la page et la structure de l'interface.
- `src/engine.js` : le moteur, avec les règles pures (cartes, zombies, vagues, événements, déroulé d'une nuit tour par tour). Aucun accès au DOM, il doit tourner dans Node comme dans le navigateur. Il expose l'objet global `Z`.
- `src/game.js` et `src/game-*.js` : l’interface, découpée en fichiers chargés dans l’ordre par `index.html` (ils partagent leurs variables) :
  - `game.js` : constantes (dont `VERSION`), cartes affichées, progression, sauvegarde ;
  - `game-draw.js` : dessin de la carte (canvas), effets visuels, boucle d’affichage ;
  - `game-ui.js` : fiche, main, plateau, déroulé de la nuit ;
  - `game-screens.js` : aube, options, collection, decks, préparation, actions des boutons (`ACT`) ;
  - `game-menu.js` : défi du jour, tableau des combats, menu pause, raccourcis clavier, accueil et démarrage.
  - `game-anim.js` : animations de cartes inspirées de Hearthstone (main, pose, aube, collection, decks, récompense) ; chargé en dernier, il enveloppe quelques fonctions des autres fichiers.
  - `game-fiche.js` : fiche de fin de partie (rapport de survie) et son image à partager ; chargé après `game-anim.js`.
  - `game-artx.js` : refonte du style artiste (plateau dessiné, grande carte au survol, « Nuit rouge dans N ») ; chargé tout à la fin.
  - `game-fx2.js` : troisième série d’effets (avant → après, zones non couvertes, bouton de la nuit, nuit rouge, gros coups, maison touchée, aube).
  - `game-fx3.js` : quatrième série d’effets (gel court, morts selon l’arme, corps et douilles, pluie et orage, réactions et gestes des unités) ; chargé tout à la fin.
  - `game-fx5.js` : le camp prend vie (répliques des survivants en bulles, occupations du jour, fumée, corbeaux, feuilles, lumière du soir, traces sur la maison) ; chargé tout à la fin, après `game-fx3.js`.
  - `game-accueil.js` (v301) : nouvel accueil d’Amine (fond `accueil.webp` intact, logo, décor animé, anciens boutons) ; enveloppe `axGlow`, chargé après `game-load.js`.
  - `game-menufx.js` (v302) : animations des menus (fermeture en fondu, cascade, boutons, grésillement radio, onglets, pause floutée, succès, barres, boutique) ; enveloppe `show`, `hide` et `showAch`, chargé en tout dernier.
  - `game-3d.js` (v304, essai non validé) : aperçu des personnages en 3D, actif seulement avec `?3d=1` dans l’adresse (`?3d=0` pour revenir, `?3d=force` pour la 3D en direct sans garde-fou, `?3d=code` pour revoir les zombies faits en code de la première maquette, planches `code_z_*`). Zombies (v309) : vraie 3D en direct, comme la maquette — corps Mixamo `assets/3d/xbot.fbx` habillé par `src/zombies-3d.js`, animations `assets/3d/zombies-clips.json`, tous les zombies visibles rendus ensemble dans une grille WebGL puis recopiés à leur place dans `drawSpr` ; repli automatique sur les planches si l’appareil ne suit pas, en Mode économie ou au-delà de 64 zombies. Survivants (v316) : vraie 3D en direct aussi, dans une seconde grille WebGL — habillage `src/survivants-3d.js` (58 survivants d’après les illustrations, gabarits), animations allégées `assets/3d/survivants-clips-jeu.json` (refaites par `node tools/3d/alleger-clips.js` depuis `survivants-clips.json`, lui-même complété par `node tools/3d/convertir-mixamo.js`), modèles habillés seulement pour les cartes posées ; gestes selon le jeu (tir/coup/soin, touché, garde la nuit, peur du Colosse pour les soutiens, victoire à l’aube) ; repli sur les dessins. Maquette : `tools/3d/maquette-survivants.html`. Planches de repli `assets/3d/planches/` (refaites par `node tools/export-3d.js`, fabrique `tools/3d/fabrique-3d.js`). Enveloppe `drawSpr`, `drawZombie`, `drawUnit`, `drawUnitInner` et `pushSpriteEyes` : en 3D en direct, la lueur des yeux suit les repères `oeilG` et `oeilD` posés sur la tête du modèle (v310). Bibliothèques dans `assets/lib/` (three.js r128 et ses outils), chargées seulement avec `?3d`. Pack 3D (v329) : les 17 cartes qui n’avaient pas de 3D (tourelles, chiens-cowboys, groupes, véhicules) viennent de `src/pack-3d.js` (machines et têtes de chien en code, humains sur le X Bot), fabriquées une par une en réserve et rendues dans la grille des survivants ; chaque carte tient dans sa case de 1,2 m (maquette `tools/3d/maquette-pack.html`, mesure `MAQ.simuler`). Objets 3D (v331, branchés) : les 51 défenses, postes et pièges en pièces de code dans `src/objets-3d.js`, murs voisins et barbelés raccordés comme en 2D (maquette `tools/3d/maquette-objets.html`) ; en jeu, une image par case rendue une fois en vue inclinée, la 3D seulement pendant une animation (`objetsEnDirect`, voir `docs/CODE.md`) ; Nappes de feu encore en 2D. Chien zombie : modelé et animé dans Blender (`tools/3d/blender/chien-zombie.py` → `assets/3d/chien-zombie.glb`, lu par `assets/lib/GLTFLoader.js`), rendu dans la grille des zombies.
  - `game-load.js` : écran de chargement au lancement (l’essentiel : page, sprites, cadres, cartes du deck) puis chargement en arrière-plan des autres images ; chargé en tout dernier.
  - `game-coll.js` : collection du style artiste reprise du laboratoire (`champion-game/laboratoire-`, `interfaces/collection`) : filtres, grille, grande carte qui se retourne ; chargé tout à la fin.
- `sw.js` : rend le jeu jouable sans internet une fois chargé (code : réseau d’abord ; images et sons : copie locale d’abord).
- `assets/art/` : les images de l’artiste, **style officiel du jeu depuis la v246** (même nom que l’ancienne image, puis `node tools/art-liste.js`, qui refait `assets/art/liste.json` et `src/art-liste.js`, et pour une carte `python3 tools/miniatures.py`). Les anciennes images (`assets/cards_cartoon/`, `sprites_cartoon/`, `ui/`) ne gardent que celles qui n’ont pas encore de version artiste : quand l’artiste en livre une, supprimer l’ancienne.
- `assets/cards_min/` et `assets/art_min/cards/` : miniatures (320 px) des illustrations de `assets/cards_cartoon/` et `assets/art/cards/`, pour les petites cartes ; la grande carte charge l’image complète (`hdArt`). Après tout ajout ou remplacement d’illustration : `python3 tools/miniatures.py`.
- `assets/fonts/` : les polices, intégrées au jeu (plus de Google Fonts).
- `src/audio.js` : les sons, générés en code avec Web Audio (objet global `SFX`).
- `src/i18n.js` : la traduction (`_t`, langue choisie) ; `src/lang-en.js` : le dictionnaire anglais (clé = texte français).
- `src/style.css` : le style de l'interface.
- `tools/carte-code.js` : génère `docs/CARTE_CODE.md` (index des fonctions, enveloppes, boutons et sections CSS, avec leurs lignes) ; lancé par `tools/test.js`.
- `tools/balance.js` : le test d’équilibrage (à lancer quand Amine le demande).
- `tools/test.js` : les tests automatiques (moteur et navigateur).
- `docs/GAME_DESIGN.md` : le document de conception, à tenir à jour.
- `docs/CODE.md` : guide du code (écrit à la main, à tenir à jour) ; `docs/CARTE_CODE.md` : son index généré (ne pas modifier à la main).
- `docs/PACK_GRAPHIQUE.md` : inventaire de tous les graphismes et règles de cohérence du pack graphique.

## Économie de tokens (demande d'Amine)

- Une seule capture d'écran par changement visuel, en largeur téléphone (390 px). PC et téléphone tourné seulement si quelque chose cloche ou si Amine le demande.
- Ne regarde pas les captures de `tools/test-out/` si le test ne signale aucun problème.
- Cherche avec `grep` et lis seulement les passages utiles : jamais un fichier entier (`engine.js` et `game-draw.js` font près de 6 000 lignes, `style.css` 14 000).
- Lance le test navigateur complet une seule fois, juste avant la mise en ligne ; entre-temps, `node tools/test-engine.js` suffit.
- Réponses courtes. Pas de longue analyse sans demande.
- Une conversation par sujet : quand un sujet est terminé, propose à Amine d'ouvrir une nouvelle conversation (avec le dépôt champion-game/dernier-abri) pour le suivant.

## Règles de travail

- **Règle d’or (Amine) : jamais d’emoji** dans le jeu ni l’interface. Utilise les icônes dessinées (`ii('…')`, `ink('…')` dans `src/game.js`). Symboles autorisés (choix d’Amine, v213) : ★ (fusion), ✦ (évolution), ⚔ et ♥ (dégâts, PV), ✓, ✚ (soin), ⏸ (pause).
- Garde la séparation moteur / rendu : une règle de jeu va dans `engine.js`, jamais dans `game.js`.
- Amine teste lui-même le gameplay et l'équilibrage sur son téléphone. Ne lance pas `node tools/balance.js` sauf s'il le demande : contente-toi de vérifier que le jeu tourne sans erreur. Le joueur automatique joue nettement moins bien que lui.
- Après chaque changement visible, teste le jeu en largeur téléphone et sur écran d'ordinateur, et vérifie qu'il n'y a aucune erreur dans la console.
- La boucle d'affichage ne doit jamais s'arrêter sur une erreur : chaque élément est dessiné dans un bloc protégé. Évite les API de canvas récentes sans solution de secours (exemple : `roundRect`, déjà remplacé si absent).
- Mets à jour `docs/GAME_DESIGN.md` quand une décision de conception change.
- Fais des commits petits, avec un message clair en français.
- **Mise en forme (v242)** : le code est formaté par Prettier (`.prettierrc.json` : 120 colonnes, guillemets simples, points-virgules). Après chaque modification, lance `npx --yes prettier@3.3.3 --write` sur les fichiers touchés. Écris du code lisible : un nom parlant pour toute nouvelle fonction ou variable, une fonction par tâche, un commentaire court en français pour expliquer le pourquoi.
- Après chaque mise en ligne, donne toujours à Amine le lien direct vers la nouvelle version, avec son numéro pour contourner le cache : `https://champion-game.github.io/dernier-abri/?v=NNN` (NNN = numéro de `version.txt`, ex. `?v=151`). Publié depuis `main`.
- Travaille et pousse toujours directement sur `main`, sans pull request (décision d'Amine) : c'est `main` qui est en ligne. Si la session impose une autre branche, fusionne-la dans `main` à chaque mise en ligne.
- Avant chaque mise en ligne, lance `node tools/test.js` et corrige tout ce qui échoue :
  - `tools/test-engine.js` (Node, ~3 s) : intégrité des cartes et zombies, pose de chaque carte, règles clés, et 300 nuits aléatoires (jusqu’à la nuit 60, avec mutations et événements), plus 12 campagnes de 25 nuits avec améliorations de l’abri, coups de nuit et pièges durables (v392), qui ne doivent jamais planter, produire de valeurs absurdes, laisser un zombie dans la forêt ou dépasser 2 s ;
  - `tools/test-browser.js` (Chromium, ~3 min, servi par un petit serveur local depuis la v392) : le vrai jeu en 390 × 844, 1280 × 800 et 844 × 390 (téléphone tourné), tous les écrans, pose des cartes de la main, plusieurs nuits complètes avec l’aube, la pause du Colosse et la reprise de sauvegarde ; vérifie l’absence d’erreur console, de fichier manquant et de défilement horizontal, et les images/s. Les captures sont dans `tools/test-out/` : regarde-les quand un changement est visuel.
  - Quand une règle change, ajoute ou adapte le test correspondant dans `tools/test-engine.js`.
- Test d'équilibrage : `node tools/balance.js` (~3 min), **seulement quand Amine le demande**. Il produit `tools/balance-out/rapport.md` (courbe de difficulté avec un joueur automatique, montée en puissance de la horde, valeur de chaque carte comparée aux cartes de son type) et ajoute une ligne à `tools/balance-out/historique.csv` pour comparer les versions. Résume-lui les points saillants et propose des corrections, sans les appliquer avant son accord.
- À chaque mise en ligne, change `VERSION` en haut de `src/game.js` (affichée sur l’écran d’accueil), le numéro `?v=` de tous les fichiers dans `index.html` et le numéro dans `version.txt` (même numéro, ex. `v70`) : le jeu compare `version.txt` à sa version et se recharge tout seul s’il est en retard (cache du site ou du téléphone).

## Prochaines étapes (par ordre de priorité)

Équilibrage : Amine est satisfait de l’état v114 (frénésie +10 %/nuit sur les PV seulement depuis la v131, curée, 4 énergies). Le joueur automatique de `tools/balance.js` est à jour des règles mais joue bien moins bien qu’Amine : il sert à comparer les cartes, pas à mesurer la difficulté.


0. **Défauts du style artiste vus par le test (v246)** : sur téléphone, quand on touche une unité posée, sa fiche déborde (« Rappeler » et « Annuler » sont posés en bas du plateau depuis la v359). Sur PC, la nuit ne tient que 21 à 23 images/s dans le navigateur de test (seuil abaissé à 20 pour le PC).
1. Performance : v115 a allégé la nuit (obscurité mi-résolution, plafonds de sons, particules et lumières) et ajouté un Mode économie. À confirmer sur un téléphone d’entrée de gamme.
2. Derniers sons enregistrés (arbalète, lance-flammes, mort d’un survivant, aube, musique de nuit) : fichiers CC0 fournis par Amine, intégrés comme dans `assets/sounds/` (voir `CREDITS.md`).
3. Graphismes : **le style artiste est le style officiel (v246)**, pour tout le monde (site, itch.io) ; plus de case dans les Options. Il reste sous `html.artx` (toujours actif, posé dans `index.html`) et dans `game-artx.js`. Il manque encore des versions artiste pour 51 sprites (surtout bâtiments et pièges), 26 cartes et 6 images d’interface : elles gardent l’ancienne image. Prochain allègement possible : retirer le CSS et le code de l’ancien style qui ne servent plus (gros chantier, à faire par étapes avec le test complet). Sauvegarde de la dernière version stable avant la refonte : branche `sauvegarde-v195` (ne jamais la modifier). Déclarer sur Steam l’usage d’IA qui resterait.
4. Préparer Steam : test à l’aveugle, page Steam, démo pour le Next Fest, version Electron ou Tauri, succès, sauvegarde cloud, classement du défi quotidien.
5. **Traduction anglaise : faite (v146).** Tout nouveau texte s’écrit en français dans `_t('…')` ou `` _t`…${x}…` `` (voir `src/i18n.js`), et sa traduction anglaise s’ajoute dans `src/lang-en.js` (clé = texte français exact). `node tools/test-engine.js` signale tout texte sans traduction.
