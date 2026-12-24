# Barricard — Document de conception

**Nom (v144)** : le jeu s’appelle **Barricard** (barricade + card), dans toutes les langues. « Dernier Abri » reste l’indicatif radio de la maison (voir `docs/HISTOIRE.md`) et le nom de la Mutation 10.

## Le pitch

Un roguelite de cartes de survie zombie. Le jour, tu fortifies ta maison avec des cartes : barricades, survivants armés, pièges, objets. La nuit, la horde sort des bois et attaque en temps réel. **Le but est de tenir 30 nuits**, jusqu’à l’arrivée des secours (victoire) ; tu peux ensuite partir, ou rester en mode infini pour le score. Gagner débloque les 10 niveaux de Menace (mutations cumulées). Le joueur doit toujours se sentir en détresse.

Public visé : grand public, fans de survie zombie (Project Zomboid, They Are Billions) et de roguelites courts.
Plateformes visées : Steam (PC) puis mobile.

## L’état actuel en bref (v397)

Ce document s’est construit version après version : les sections plus bas gardent l’historique des décisions. **En cas de doute, cette section et le code font foi** (données des cartes : `U` dans `src/data-cartes.js`).

- **Mode** : Survie seul (v368). Victoire en survivant à la nuit 30 (`WIN_NIGHT`), puis départ ou mode infini. 10 niveaux de Menace débloqués en gagnant (`MENACES`).
- **Contenu** : 166 cartes (18 murs, 29 tireurs, 28 corps à corps, 18 soutiens, 14 postes, 19 pièges, 24 objets, 16 coups de nuit), 12 types de zombies, 22 reliques, 16 évolutions, 7 mutations. Un seul survivant et un seul lieu depuis la v439. Compter à nouveau : `node -e "const Z=require('./src/engine.js');console.log(Object.keys(Z.U).length)"`.
- **Jour** : 4 énergies (`ENERGY`), main complétée à 5 cartes.
- **Nuit** : défense automatique ; Colosse toutes les 10 nuits, nuit de répit après (sauf Menace 3) ; frénésie +10 %/nuit sur les PV des zombies.
- **Aube** (v372) : bilan en une ligne, choix d’1 carte parmi 3 (relique toutes les 5 nuits) ; le troc n’est plus à l’aube.
- **Postes** (v388-391) : améliorations de l’abri, 4 emplacements (un par côté), 1 exemplaire par deck, coupés quand l’abri est frappé. Porte-voix, Monsieur Paille et Projo sont des coups de nuit.
- **Pièges** (v386-387) : durables, ils s’émoussent à chaque zombie ; les techniciens les usent moins vite.
- **Graphismes** : style artiste (illustrations d’Amine) pour l’interface et le plateau ; personnages, zombies et objets en 3D depuis la v394 (décision d’Amine), avec repli sur les dessins si l’appareil ne suit pas. Depuis la v419 (choix d’Amine), personnages en « encre noire » : aplats à deux tons, ombres presque noires à bord net et trait épais, comme les illustrations des cartes.
- **Systèmes coupés mais gardés dans le code** : événements de l’aube (`DAWN_EV_ON = false`, v372) et choix de la nuit (`nightChoice`, toujours faux). Leurs sections plus bas décrivent l’ancien fonctionnement.

## La boucle de jeu

1. **Début** : tu prépares la partie : un de tes 3 decks (20 à 30 cartes, construits avec ta collection), la mutation et la relique de départ. **v439 (décision d’Amine, 19/12/2026)** : plus de choix du personnage ni du lieu, jugés inutiles ; on joue toujours « Le survivant » à « La maison des bois », sans bonus ni malus (la policière, le fermier, l’infirmière, la ferme, la station-service et le centre commercial sont retirés, avec leurs déblocages et leur décor). Leurs reliques (Lunette de visée, Manuel du trappeur, Marmite de soupe) restent des reliques normales.
2. **Jour** : tu as **4 énergies**. Chaque carte coûte de 0 à 3 énergies selon sa puissance ; tu joues autant de cartes que ton énergie le permet (le Café, gratuit, donne +2 énergies). Les cartes non jouées **restent en main** pour les jours suivants. Chaque jour, la main est complétée jusqu'à 5 cartes (+1 avec une Radio en jeu, +1 avec le Grand sac à dos), avec au moins 1 nouvelle carte et 8 cartes au maximum. Une fois par jour, tu peux aussi **déplacer** une de tes unités vers une case libre.
3. **Nuit** : les zombies apparaissent sur l'anneau extérieur (les bois) et marchent vers la maison. Tes unités attaquent automatiquement. Les zombies frappent tout ce qui bloque leur chemin. Le bouton du bas passe la nuit en vitesse ×2.
4. **Aube** :
   - toutes les 4 nuits, la horde mute (bonus permanent pour les zombies) ;
   - toutes les 5 nuits, tu choisis 1 relique parmi 3 ;
   - tu choisis 1 carte parmi 3 (ou aucune), tirées de ta propre pioche et de ta défausse : elle arrive **d'office dans ta main du lendemain** (aucune carte hors du deck) ;
   - au troc, tu dépenses ta ferraille (réparer, acheter, améliorer, jeter).
   - **Aube réduite (v372, demande d’Amine : trop d’infos et d’actions)** : l’aube ne garde que le choix de la carte (et la relique toutes les 5 nuits). Bilan en une ligne (abri, tués, ferraille) plus les survivants tombés, le reste derrière un lien discret « Détail de la nuit ». Choisir une carte passe directement au jour (plus de « Continuer »). **Le troc n’est plus à l’aube** : il s’ouvre pendant le jour par le bouton de ferraille en haut (qui s’allume quand un achat est possible) ; il garde Boutique, Réparer et Améliorer. « Jeter » a disparu du troc : on retire une carte gratuitement à l’aube (« Retirer une carte »). **Les événements de l’aube sont coupés** (`DAWN_EV_ON = false` dans `engine.js`), comme le choix de la nuit (`nightChoice`).
   - **Aube allégée (v371, demande d’Amine : trop de clics, on passait sans lire)** : une aube normale tient sur **un seul écran** — bilan de la nuit, bandeau de la mutation instable s’il y en a une, résultat de l’événement de l’aube s’il y en a eu un, les 3 cartes au choix, puis le troc en dessous, et « Continuer » (sans carte choisie, il vaut « Ne rien prendre »). Restent à part, quand ils arrivent : la relique, l’événement de l’aube (son choix), la boutique et le choix de la nuit. Les **niveaux** ne bloquent plus l’aube : l’unité garde un badge vert « N+ » qui pulse, et on choisit Offensive ou Défensive en la touchant pendant le jour, quand on veut.
5. La partie continue jusqu'à la nuit 30 (victoire, puis départ ou mode infini) ou jusqu'à ce que la maison tombe à 0 PV. Le Colosse attaque toutes les 10 nuits.

Score : nombre de nuits survécues, avec un record sauvegardé (et le nombre de zombies éliminés).

## La sauvegarde

- La partie en cours est sauvegardée automatiquement dans le navigateur (`localStorage`) : au début de chaque jour, après chaque carte jouée et à l'aube, avec le choix de cartes proposé.
- L'écran d'accueil propose « Continuer » si une partie est en cours. La sauvegarde est effacée à la victoire ou à la défaite.
- Recharger la page pendant la nuit ramène au jour, avec les cartes déjà posées. Recharger à l'aube garde les 3 mêmes cartes proposées.
- La sauvegarde porte un numéro de version, pour pouvoir gérer les anciennes sauvegardes lors des mises à jour (Steam).

## La carte

- Grille de 11 × 11 cases depuis la v188, soit 9 × 9 cases jouables (9 × 9 de la v32 à la v187, 7 × 7 avant). Les portées n’ont pas été revues pour ce passage : à confirmer en jeu. Une sauvegarde en 9 × 9 est recentrée sur la nouvelle carte.
- L'anneau extérieur (40 cases) est la forêt : les zombies y apparaissent, le joueur ne peut rien y poser.
- La case centrale est la maison : 10 PV maximum.
- Les 80 cases intérieures restantes sont les emplacements du joueur.
- **Murs tracés en ligne** : Barricade, Épave, Clôture, Sacs de sable, Mur de pneus, Barrage de police et Mur modulaire se tracent en glissant sur 1 à 4 cases en ligne droite. La 1ʳᵉ case coûte le prix de la carte, chaque case en plus 1 énergie. Une seule carte pour tout le mur. Les murs ne fusionnent plus (un mur tracé fusionnerait sur lui-même), et l'évolution Fortin demande désormais Épave + Bunker.
- **Cartes de construction** (les murs à tracer et les Ronces de fer ; depuis la v386, une carte de piège = un piège) : après la 1ʳᵉ pose, la carte reste en main toute la journée (marquée « Encore ») et se repose par clic ou par tracé. Réutiliser un mur coûte 1 énergie par case, un piège son prix normal. Le soir, la carte part à la défausse ; les constructions restent sur la carte et ne rendent plus de carte en tombant. La défausse n'est remélangée que quand la pioche est vide.
- **Glisser-déposer** : toute carte de la main peut être glissée jusqu'à sa case (en plus du choix puis clic).
- **Portée en losange** (v36) : au-delà du contact, la portée se compte en pas droits (|lignes| + |colonnes|). À portée 2, un tireur couvre 12 cases au lieu de 24 avec l'ancien carré. Le corps à corps (portée 1) garde les 8 cases autour. Les portées longues passent de 5 à 4. Toucher une unité qui tire affiche sa zone de tir. Depuis la v303, la zone (tir en jaune, soin en vert) s’affiche au-dessus de tout : le reste du plateau s’assombrit, un contour en pointillés l’entoure, une croix verte marque chaque allié que le soigneur atteint et un viseur chaque case où le tireur peut tirer.
- **Portées réduites** pour compenser la carte plus grande (les zombies marchent plus longtemps sous le feu) : portée 3 → 2, portée 4 → 3, portée illimitée → 5 (Sniper, Mortier, Tireur de nuit). La portée 2 ne change pas.
- **Chemins des zombies** : chaque tour, le jeu calcule pour toute la carte la distance jusqu'à la cible (l'abri, ou un leurre comme la Sirène). Entrer sur une case libre coûte 1 ; une case occupée coûte en plus ses PV (pour un rempart, les PV de tout le rempart). Les zombies contournent donc tant que le détour est plus court que de casser, sinon ils attaquent le point le plus faible. On ne passe pas en diagonale entre deux obstacles. Les rampants passent sous les murs. Le Colosse fonce toujours tout droit et détruit ce qu'il frappe. À égalité de chemin, le style de marche de chaque zombie décide, pour qu'ils n'arrivent pas tous par le même côté.
- **Remparts** : des murs voisins (8 cases autour) fusionnent en un seul ouvrage : palissade de rondins taillés en pointe (bois) ou panneaux rivetés (métal), tours aux extrémités et aux angles, une seule barre de PV ; fissures puis brèches quand les PV baissent. Les PV sont mis en commun (le mur le plus solide encaisse chaque coup). Les murs simples se fondent dans le rempart ; Clôture, Bunker, Brasero et Fortin gardent leur dessin. **À l’écran (v343)**, tous les murs voisins se raccordent, quelle que soit leur matière (bois : Planches, Pieux, Barrière, Pneus ; pierre : Sacs, Cages à cailloux ; métal : Portières, Grillage, Grille cadenassée) : chaque moitié de section garde la matière de son mur et un poteau marque la jonction. Le feu (bois) et le courant (métal) se propagent toujours par matière. Les objets (Épave, Porte de chambre forte, Bunker, Conteneurs, véhicules, Brasero) restent toujours seuls. Les murs ont un relief (face avant sombre) et un mur seul suit la grille (droit ou à 45°). Le feu des Nappes, des murs en bois et des zombies a la même animation ; les cases en feu voisines forment un seul brasier.

## Les cartes

Il y a aujourd’hui 166 cartes (voir « L’état actuel en bref ») ; les listes de coûts ci-dessous datent des 85 premières cartes et ne sont plus complètes : le coût de chaque carte est dans `COST` (`src/data-cartes.js`). Le deck de départ ne contient que les 8 cartes du personnage : les autres se gagnent à l'aube ou s'achètent au troc. Les unités posées restent en place d'une nuit à l'autre et gardent leurs dégâts. Poser une carte sur une case occupée remplace l'unité.

Coût en énergie :

- **0 énergie** : Café
- **1 énergie** : Barricade, Clôture, Sacs de sable, Gamin, Chien, Infirmière, Piège à loup, Essence, Barbelés, Fumigène, Appât, Conserves, Trousse de secours, Carte routière, Fusée de détresse
- **2 énergie** : Mur de pneus, Tireur, Arbalète, Lance-flammes, Bûcheron, Policier, Boucher, Moine, Projecteur, Radio, Cuisinier, Mécanicien, Mine, Fosse à pieux, Bonbonne de gaz, Outils
- **3 énergie** : Épave, Porte blindée, Sniper, Fusil à pompe, Mitrailleuse, Cocktails, Sirène, Chef de groupe, Panneau solaire, Dynamite

Rareté : à chaque tirage (aube, troc), une carte est commune à 67 %, rare à 27 %, épique à 6 %. Les cartes les plus puissantes sont épiques.

| Carte | Type | Rareté | PV | Effet |
|---|---|---|---|---|
| Barricade | Défense | Commune | 6 | Planches clouées : bloque les zombies, 6 PV |
| Épave | Défense | Rare | 12 | Carcasse de voiture : bloque, 12 PV |
| Clôture | Défense | Commune | 5 | Clôture électrique : bloque, 5 PV, 1 dégât à chaque zombie qui la frappe |
| Sacs de sable | Défense | Commune | 5 | Bloque, 5 PV, ne perd jamais plus de 1 PV par coup |
| Porte blindée | Défense | Épique | 15 | Bloque, 15 PV, seulement sur une case collée à l’abri |
| Mur de pneus | Défense | Rare | 8 | Bloque, 8 PV, laisse une flaque d’essence en tombant |
| Tireur | Tireur | Commune | 3 | 1 dégât par tour, portée 2 |
| Sniper | Tireur | Rare | 2 | 3 dégâts tous les 2 tours, portée illimitée |
| Fusil à pompe | Tireur | Épique | 4 | 2 dégâts à tous les zombies autour de lui |
| Arbalète | Tireur | Rare | 3 | Tous les 2 tours, 2 dégâts à 2 zombies différents, portée 3 |
| Lance-flammes | Tireur | Rare | 4 | 1 dégât au contact et enflamme le zombie : 1 dégât par tour pendant 3 tours |
| Mitrailleuse | Tireur | Épique | 3 | 3 tirs de 1 dégât par tour, portée 2, s’enraye 1 tour sur 3 |
| Cocktails | Tireur | Épique | 2 | Tous les 3 tours, un cocktail sur le groupe le plus serré : 2 dégâts et feu, portée 3 |
| Gamin | Tireur | Commune | 1 | Lance-pierre : 2 tirs de 1 dégât par tour, portée 2, mais 1 seul PV |
| Bûcheron | Corps à corps | Commune | 5 | 2 dégâts par tour au corps à corps, 5 PV |
| Chien | Corps à corps | Commune | 3 | Mord 2 fois par tour au corps à corps |
| Policier | Corps à corps | Commune | 4 | 1 dégât au contact et repousse le zombie d’une case |
| Boucher | Corps à corps | Rare | 4 | 2 dégâts au contact, récupère 1 PV à chaque zombie tué |
| Moine | Corps à corps | Rare | 6 | 1 dégât à tous les zombies autour de lui, 6 PV |
| Infirmière | Soutien | Commune | 2 | Soigne 1 PV à une unité voisine tous les 2 tours |
| Projecteur | Soutien | Rare | 2 | Les unités autour font +1 dégât |
| Radio | Soutien | Rare | 2 | Tant qu'elle tient, tu pioches 1 carte de plus chaque jour |
| Cuisinier | Soutien | Rare | 2 | À chaque aube, l’abri récupère 1 PV |
| Mécanicien | Soutien | Rare | 3 | Répare 1 PV à une défense voisine à chaque tour |
| Sirène | Soutien | Épique | 4 | Les zombies à 2 cases ou moins marchent vers elle au lieu de l’abri |
| Chef de groupe | Soutien | Épique | 3 | Tous les 3 tours, les unités autour attaquent une fois de plus |
| Panneau solaire | Soutien | Épique | 2 | Projecteurs et clôtures marchent pendant une coupure, clôtures à 2 dégâts |
| Piège à loup | Piège | Commune | 1 | Le premier zombie qui marche dessus subit 5 dégâts |
| Essence | Piège | Commune | 1 | Flaque enflammée : 2 dégâts par tour aux zombies dessus, s'éteint à l'aube |
| Mine | Piège | Rare | 1 | Explose au passage : 6 dégâts sur la case et autour |
| Barbelés | Piège | Commune | 1 | Ne bloque pas : 1 dégât et ralentit chaque zombie qui passe, reste en place |
| Fosse à pieux | Piège | Rare | 4 | 3 dégâts à chaque zombie qui tombe dedans, casse après 4 zombies |
| Bonbonne de gaz | Piège | Épique | 1 | Bloque. Explose quand un zombie la frappe : 5 dégâts sur la case et autour |
| Fumigène | Piège | Commune | 1 | Le premier zombie qui passe libère la fumée : les zombies autour sont perdus 3 tours |
| Appât | Piège | Commune | 3 | Viande crue : 3 zombies s’arrêtent 3 tours pour manger |
| Dynamite | Piège | Épique | 1 | Explose au 8ᵉ tour de la nuit : 8 dégâts sur la case et autour |
| Conserves | Objet | Commune | – | Utilise-la sur l'abri : +3 PV |
| Outils | Objet | Commune | – | Utilise-les sur l'abri : toutes tes unités récupèrent 3 PV |
| Trousse de secours | Objet | Rare | – | Utilise-la sur une de tes unités blessées : elle récupère tous ses PV |
| Café | Objet | Épique | – | Utilise-le sur l’abri : il ne compte pas, et tu joues 1 carte de plus aujourd’hui |
| Carte routière | Objet | Rare | – | Utilise-la sur l’abri : regarde les 3 prochaines cartes de ta pioche et prends-en une |
| Fusée de détresse | Objet | Rare | – | Utilise-la sur l’abri : la nuit prochaine, la horde n’arrive que d’un seul côté |

Règles détaillées :
- « Autour » désigne les 8 cases voisines.
- La portée est mesurée en cases, diagonales comprises.
- Les tireurs visent le zombie le plus proche de la maison, puis le plus blessé.
- Les pièges ne bloquent pas le passage, sauf la Bonbonne de gaz.
- **Pièges durables (v386, proposition d'Amine)** : un piège posé reste sur le plateau et sa carte ne part à la défausse que s'il est détruit, cassé ou désamorcé.
  - **Il s'émousse (v387, idée d'Amine)** : le 1er zombie prend toute sa puissance (dégâts, ou durée pour le Filet, les Fumées et le Steak) ; à chaque zombie suivant, elle tombe au hasard entre la moitié (deux tiers avec au moins un technicien) et la valeur précédente moins 1. Sous le quart de sa puissance de départ, le piège est **bloqué** jusqu'à l'aube. Exemple, Croc-d'ours : 25, 19, 14, 10, 8, 7 puis bloqué. Tirage sans hasard du navigateur : une nuit se rejoue à l'identique. Le chiffre affiché sur le piège est sa puissance actuelle (orange quand il a servi). Le Réveil-matin et le Trou de loup servent une fois par nuit.
  - Puissances de départ (v387) : Croc-de-loup 12, Croc-d'ours 25, Galette d'acier et Éboulement 12 en zone, Éventail d'acier 9, Baril surprise 8 + feu, Gueule de pieux 7, Bélier pendu 10, Réveil-matin 12.
  - À l'aube, chaque **technicien** sur le plateau réarme jusqu'à 3 pièges bloqués. Techniciens : Mécano stock-car, Soudeuse masquée, Mamie Bielle, Professeur Volts, Le Roi de la casse, Bricoleur du dimanche (mot-clé « Technicien »). Sans technicien, le joueur réarme un piège le jour pour 1 énergie (toucher le piège, « Réarmer »).
  - Chaque technicien (3 au plus) donne à tous les pièges +1 nuit de service ; avec au moins un technicien, les pièges s'émoussent moins vite. Le réarmement remet le piège à neuf (pas d'affaiblissement d'une nuit à l'autre, décision d'Amine).
  - **Usure** : un piège casse après 4 nuits où il a servi, plus 1 par technicien ; sa carte part à la défausse. La Nappe de feu et les Tessons agissent en continu : ils s'usent au passage des zombies (15 passages, +3 par technicien). Des crans sous le piège montrent l'usure, une croix montre un piège bloqué.
  - **Désamorcer** : le jour, toucher un piège puis « Désamorcer » le retire (carte en défausse) pour libérer la case.
  - Restent à part : le Butane (il bloque et saute quand on le frappe : détruit), les Ronces de fer (mur tracé) et les flaques offertes (Brasier, pneus en feu), qui s'éteignent à l'aube. L'Orage éteint la Nappe de feu posée (bloquée jusqu'à l'aube).
- **Améliorations de l'abri (v388, décision d'Amine)** : les postes ne se posent plus sur le plateau. On joue la carte et on touche l'abri : elle s'y installe pour toute la partie (sa carte ne revient pas en main). Le plateau reste aux unités, murs et pièges ; l'abri devient la base, comme les reliques d'un roguelite de cartes.
  - **Cartes uniques (v389)** : une carte Poste ne peut être qu'en 1 exemplaire dans un deck, quelle que soit sa rareté ; les decks enregistrés sont corrigés tout seuls.
  - **4 emplacements, un par côté** (nord, sud, est, ouest) : 2 au départ, le 3ᵉ à la nuit 5, le 4ᵉ à la nuit 10. Pas deux fois le même poste. Le jour, toucher l'abri ouvre son écran : on y voit les emplacements et on peut **démonter** une amélioration (sa carte part à la défausse) pour en mettre une autre.
  - **Vue de l'abri sur le plateau (v391, idée d'Amine, remplace l'écran de la v390)** : choisir une carte Poste dans la main floute le plateau (l'abri reste net) et fait sortir de l'abri, un par un avec un rebond, ses 4 emplacements en cercles : améliorations installées (bleu = permanente, orange = coup de nuit, avec son état), emplacement libre en pointillés dorés qui pulse, emplacement fermé avec un cadenas et sa nuit d'ouverture. On touche (ou on y lâche la carte) un cercle libre : la carte s'installe de ce côté, avec un choc, puis la vue se referme. Toucher l'abri sans carte ouvre la même vue pour consulter ; toucher une amélioration l'affiche en grand, avec « Démonter » le jour. Toucher ailleurs referme. Les bonus actifs sont résumés en bas du plateau.
  - **Coupée jusqu'à l'aube** quand un zombie frappe l'abri de son côté (morsure ou crachat). Protéger l'abri garde tout son sens la nuit.
  - Effets sur tout le plateau, plus faibles qu'avant (valeurs à confirmer en jouant) : Nid de pie +1 portée aux tireurs à distance ; Le Boyau −1 dégât reçu par les unités (au moins 1, pas contre les boss) ; Pompe du puits : à l'aube, chaque unité récupère la moitié de ses PV ; Dortoir des sœurs : 1 PV par tour à l'unité la plus blessée ; L'Établi : 1 PV par tour à la défense la plus abîmée ; Radio des secours : +1 dégât à tous les tireurs ; Le Nid d'aiguillage : +1 dégât à tous les Cheminots ; L'Œil de la draisine : +1 dégât au corps à corps. Inchangés : Radio-cintre (+1 carte par jour), Plein Soleil, Vide-grenier.
  - **Coups de l'abri** (les 3 postes dont la place comptait) : un bouton chacun sur le plateau la nuit, **une fois par nuit, gratuit**, sur une case choisie. Porte-voix (Appel) : la horde, boss compris, marche 4 tours vers la case. Monsieur Paille (Leurre) : un épouvantail de 6 PV sur une case libre jusqu'à l'aube, qui attire les zombies à 2 cases, avant les tanks (v441) ; posé à côté d'un Fermier à la fourche, il devient **Bal de paille** (évolution gardée). Projo de chantier (Coup de projo) : la zone visée est éclairée 5 tours, +1 dégât sur les zombies à 2 cases (pas pendant une coupure).
  - Le joueur automatique de l'équilibrage lance un coup dès que 4 zombies sont groupés.
- Les objets se jouent sur la maison (la Trousse sur une unité blessée) et ont un effet immédiat.
- Le feu (essence, lance-flammes, cocktails, explosions) ignore le blindage.

## Les réactions (agir pendant la nuit)

- Les cartes de la catégorie **Réaction** ne se jouent que pendant la nuit, avec l'énergie **gardée** du jour : chaque jour, il faut choisir entre construire et garder de quoi réagir.
- Grenade (1, commune) : 5 dégâts sur la case visée et autour. Tir de l'abri (1, commune) : 6 dégâts au zombie le plus proche de l'abri. Réparation express (1, commune) : une unité récupère 5 PV. Molotov (2, rare) : 2 dégâts en zone et les zombies brûlent 4 tours. Klaxon (2, rare) : tous les zombies (sauf le Colosse) reculent d'une case. Adrénaline (2, épique) : les unités attaquent deux fois pendant 3 tours.
- Chaque personnage commence avec une Grenade.

**v347 : combos de nuit (demande d’Amine : de l’interaction pour créer des combos satisfaisants)**
- **Réactions en chaîne** (automatiques, dans le moteur) :
  - une explosion (Grenade, Galette d’acier, Butane, Réveil-matin, Claymore, piège incendiaire, éboulis) fait sauter les **pièges explosifs voisins**, qui sautent à leur tour avec leurs propres dégâts : cascade, maillon après maillon à l’écran (« Chaîne ×N ») ;
  - une explosion qui touche du **feu** (Nappe de feu ou mur en feu, sur sa case ou autour) **enflamme les zombies soufflés** 3 tours (« Embrasé ! ») ;
  - **feu contagieux** : un zombie qui brûle encore au moins 2 tours enflamme pour 2 tours les zombies de sa case et des 4 cases voisines ; une seule génération (les nouveaux brûlés ne propagent pas), pour ne pas embraser toute la horde. Rien de tout ça sous la Pluie.
- **Leurre au toucher** : gratuit, **une fois par nuit**. Bouton porte-voix en bas à gauche du plateau (touche L sur ordinateur), puis toucher une case : la horde y marche pendant 3 tours. Les boss ne se laissent pas attirer. Sert à regrouper la horde sur ses pièges et ses nappes de feu avant de lancer une Grenade.
- Écartés pour l’instant : détonateur manuel des pièges et compteur de combo (proposés, non retenus par Amine).

**v352 : une habileté unique par tank (demande d’Amine : construire son deck autour de combos)**
Chaque tank a un rôle de combo différent (en plus de l’attirance commune des tanks) :
- **L’Hercule** — Clé de bras (v445) : une attaque sur deux, le zombie empoigné ne bouge ni ne frappe pendant 2 tours (pas les boss). Plus de poussée.
- **Le Moine voisin** — Méditation : +1 dégât par tour de combat (un zombie au contact) sans être touché ; tout est perdu dès qu’il prend un coup. Combo : le Videur à côté le protège.
- **Videur du chapiteau** — Garde du corps : prend à leur place un coup sur deux porté à ses voisins (unités, pas les murs ; v353).
- **Clown de rodéo** — Provocation : le zombie touché ne vise plus que lui 2 tours (sauf boss ; le leurre du joueur reste prioritaire) et les tireurs lui font +2 dégâts.
- **Sœur Mêlée** — soins reçus doublés, soignée même en pleine forme ; le surplus devient un **bouclier** (PV temporaires, limité à ses PV max depuis la v353, perdus à l’aube, pris avant les PV).
- **La Reine du rodéo** — Fer rouge : chaque coup marque le zombie ; toutes tes unités lui font +1 dégât par marque (5 marques au plus sur un boss).
- **Madame Pompon** — chaque chien voisin lui donne +3 PV max et mord le zombie qui la frappe.
- **Le Mastodonte** — Blindage : le zombie qui le frappe prend 1 dégât, +1 par tranche de 10 PV qui lui restent.
- **Le Rempart du 7 h 12** — Mur humain (v445) : un zombie à côté de lui doit l’abattre avant d’avancer (passe avant l’épouvantail, pas les boss). Plus de poussée.
- **Skateur à clé** — ce qu’il répare gagne des piquants (1 dégât à qui le frappe) ; la réparation en trop donne des PV max (+5 au plus par défense).
- **L’Illuminé** — chaque sauvetage d’un voisin libère une onde : +3 PV aux unités et 3 dégâts aux zombies autour de lui.
- **Le Géant du ring** — Tombé (v445) : achève tout zombie à côté de lui à 5 PV ou moins (pas les boss), +3 PV par tombé. Plus de poussée.
- **Le Roi du pogo** — Fosse (v445) : +1 dégât par zombie au contact (+4 au plus), +1 PV par zombie touché.
- **Le Grand Numéro** — Numéro de dressage (v445) : toutes les 3 attaques, le zombie à 3 cases ou moins qui a le plus de voisins se retourne contre eux 2 tours (pas les boss).
- **Le Gladiateur punk** — L’arène : chaque zombie tué près de lui donne +1 dégât à lui et à ses voisins jusqu’à l’aube, +5 au plus (v353).
- **Le Bal des épouvantails** — les zombies qui dansent vers lui (3 cases) prennent feu tous les 2 tours (pas sous la Pluie).
- **Le Convoi des secours** — Brancard blindé : un voisin qui tombe sous 3 PV reçoit 5 PV de bouclier, une fois par nuit (l’Évacuation a été jugée trop forte).
- **Les Chiens farceurs** — Esquive : leur blocage (1 coup sur 3) devient une esquive, et le zombie se blesse (3 dégâts).

## Les factions et leurs chefs

Chaque unité appartient au plus à une faction. Plus il y a d'unités d'une même faction sur la carte, plus la faction est forte (2 paliers). Le **Chef** de la faction (carte légendaire : 1 exemplaire, 3 énergie, 100 points de survie, jamais proposé à l'aube ni au troc) lui fait gagner **un palier** tant qu'il est en vie. Les badges sous la horde montrent le nombre d'unités et les paliers atteints (★).

| Faction | Cartes | Palier 1 | Palier 2 | Chef |
|---|---|---|---|---|
| 👮 Police | Policier, Tireur, Projecteur, Sirène | 3 : les policiers perdent 1 PV de moins par coup | 5 : +1 portée | Le Commissaire (2 dégâts, portée 2) |
| 🎖️ Militaires | Sniper, Mitrailleuse, Fusil à pompe, Mine, Dynamite | 3 : +1 dégât | 5 : mines et dynamite +3 dégâts | La Sergente (3 tirs, portée 3) |
| ⛑️ Soignants | Infirmière, Cuisinier | 2 : soins +1 PV | 4 : toutes les unités +2 PV à l'aube | La Doctoresse (soigne 2 PV chaque tour) |
| 🔥 Pyromanes | Essence, Lance-flammes, Cocktails, Bonbonne, Pneus | 3 : feu +1 dégât par tour | 5 : les zombies qui meurent en brûlant explosent | Le Pyromane (enflamme tout à 2 cases) |
| 🪤 Trappeurs | Piège à loup, Fosse, Barbelés, Fumigène, Appât, Arbalète | 3 : pièges +2 dégâts | 5 : +4 au total | Le Braconnier (3 dégâts, portée 4) |
| 🐕 Fermiers | Chien, Bûcheron, Boucher | 2 : corps à corps +1 dégât | 4 : +1 PV par zombie tué | La Fermière (2 coups de 2, 8 PV) |
| ⚡ Bricoleurs | Clôture, Panneau solaire, Mécanicien, Radio | 3 : clôtures +1 dégât | 5 : clôtures étourdissantes, réparations +1 | L'Ingénieur (répare 2 PV par tour) |
| 🏠 Communauté | Chef de groupe, Moine, Gamin | 2 : l'abri +1 PV à l'aube | 4 : +1 énergie par jour | Le Maire (les voisins attaquent plus souvent) |

| Cheminots (v234) | Rosa du Quai 9, Le Rempart du 7 h 12, Mamie Bielle, L’Hirondelle des wagons, Gros Charbon, La Veuve du Tunnel, Maître Aiguille, Fourgon de fer, Nid d’aiguillage, Butoir, Œil de la draisine | 2 : sur une route, +1 dégât | 5 : tous les 5 tours, un train passe sur la route la plus chargée (4 dégâts à chaque zombie) | Monsieur Terminus (1 dégât, portée 2 ; tous les 4 tours, son sifflet étourdit 1 tour les zombies sur les routes) |

**Les Cheminots (v234)** : 9ᵉ faction, née des 16 illustrations bonus de l’artiste (bande ferroviaire). Thème : **les routes** (la croix de terre au milieu du plateau, `onRoad` dans le moteur), là où passe la horde. Cartes : Rosa du Quai 9 (tireur, commune, 2 énergie, 2 dégâts portée 2, portée 3 sur une route) ; Le Rempart du 7 h 12 (Tank, commune, 3 énergie, 12 PV, repousse de 2 cases) ; Mamie Bielle (soutien, rare, répare 1 PV, 2 PV aux défenses du rail) ; L’Hirondelle des wagons (tireuse, rare, 2 tirs de 1, portée 3) ; Gros Charbon (corps à corps, commune, 2 dégâts et brûle 2 tours) ; La Veuve du Tunnel (tireuse, rare, 3 dégâts à 2 zombies tous les 2 tours, portée 3) ; Maître Aiguille (soutien, épique, tous les 3 tours les zombies à 2 cases reculent d’une case) ; Le Fourgon de fer (défense à tracer, rare, 14 PV, routes seulement, 2 cases par carte) ; Le Nid d’aiguillage (poste, épique, Cheminots à 2 cases : +1 dégât et +1 portée) ; Le Butoir (défense, commune, 6 PV, étourdit 2 tours le premier zombie qui le frappe chaque nuit) ; L’Œil de la draisine (poste, rare, +1 dégât autour sans courant) ; Vos billets ! (objet, rare, pioche 2) ; Retard en gare (réaction, épique, la horde s’arrête 2 tours, les arrivées sont retardées de 2 tours) ; Coup de sifflet (réaction, commune, étourdit 2 tours à 2 cases) ; évolution L’Express de minuit (Fourgon + Gros Charbon : 20 PV, 3 dégâts au contact, charge une fois par nuit dès que 3 zombies sont sur sa ligne ou sa colonne, 6 dégâts à chacun). Illustrations dans `assets/cards_cartoon/` (les deux styles). Sur le plateau, en attendant les sprites de l’artiste : personnages dessinés en code (bleu de travail), objets avec l’allure d’une carte proche (épave, barricade, mirador, projecteur, fortin). Valeurs à confirmer par Amine en jouant.

Tous les paliers sont à 3 et 5 unités.

**Solidarité** : chaque voisin (les 8 cases autour) de la même faction donne +1 dégât, ou +1 soin, ou +1 réparation, au plus +2. Un trait pointillé relie les voisins solidaires sur la carte.

**Riposte du corps à corps** : une unité de corps à corps frappée au contact rend aussitôt le coup (ses dégâts habituels). Le corps à corps a aussi été renforcé : Bûcheron 7 PV / 3 dégâts, Chien 5 PV, Policier 6 PV / 2, Boucher 6 PV / 3, Moine 8 PV / 2 en zone, Agent anti-émeute 11 PV / 2, Chien policier 6 PV, Meute 7 PV, Fermier à la fourche 7 PV / 3, La Fermière 11 PV. Le Lance-flammes passe à portée 2 et 5 PV.

**Rôles (Tank, Soin, DPS)** : une icône sur chaque carte d'unité.
- 🛡️ **Tank** (Policier, Moine, Agent anti-émeute, Fermier à la fourche, Ambulancier, La Fermière, Le Saint ; +3 PV chacun) : **provoque** les zombies à 3 cases ou moins, qui le visent au lieu de l'abri (une fois provoqué, un zombie garde ce tank pour cible jusqu’à sa mort ou son départ, même s’il s’éloigne en contournant un mur, v280) ; **bloque 1 coup sur 3**.
- ❤️ **Soin** (Infirmière, Pharmacienne, Brancardier, Hôpital, Prêtre, Infirmier costaud, Médecin de garde, La Doctoresse, Cantine) : soigne **le double** sur un Tank.
- ⚔️ **DPS** (tous les tireurs et le corps à corps offensif) : **+1 dégât** s'il a un Tank voisin (à couvert).
- **Escouade** : une unité qui a, avec ses voisins, un Tank, un Soin et un DPS gagne +1 dégât (ou +1 soin).
- Quand on touche un Tank pendant la journée, sa zone de provocation s'affiche.

**Alliances** : quand deux factions ont chacune au moins 3 unités sur la carte, elles débloquent un bonus commun (badge 🤝 sous la horde).

| Alliance | Factions | Bonus |
|---|---|---|
| Loi martiale | 👮 + 🎖️ | tireurs +1 portée |
| Pièges incendiaires | 🔥 + 🪤 | les pièges enflamment (3 tours) |
| Médecine de campagne | ⛑️ + 🐕 | corps à corps : +1 PV par zombie tué |
| Arsenal | 🎖️ + ⚡ | les tirs traversent l'armure des Blindés |
| Entraide | ⛑️ + 🏠 | à l'aube, l'abri et toutes les unités +1 PV |
| Patrouille de quartier | 👮 + 🏠 | le corps à corps repousse |
| Battue | 🐕 + 🪤 | corps à corps +1 dégât |
| Court-circuit | 🔥 + ⚡ | clôtures et Tesla enflamment |

**Murs reliés** : des murs voisins (8 cases autour) forment un rempart, relié par une poutre à l'écran. Quand un mur est frappé, c'est le mur le plus solide du rempart qui perd les PV. Le Colosse, lui, détruit toujours le mur qu'il frappe.

**Chaque faction peut se défendre seule** (au moins 3 combattants) :
- ⛑️ Soignants : Ambulancier (8 PV, 1 dégât et recul), Médecin de garde (pistolet, portée 2, se soigne), Infirmier costaud (2 dégâts, soigne ses voisins quand il tue, rare), et La Doctoresse frappe au scalpel (2 dégâts). Palier 1 : soins +1 et +1 dégât.
- ⚡ Bricoleurs : Cloueur (2 tirs de 1, portée 2), et L'Ingénieur tire 2 clous par tour. Palier 1 : +1 dégât à tous les bricoleurs (plus seulement les clôtures).
- 🏠 Communauté : Garde champêtre (2 dégâts tous les 2 tours, portée 3), et Le Maire tire (2 dégâts, portée 2). Palier 1 : +1 portée aux tireurs de la Communauté.

### Cartes de l'extension « factions » (31 cartes)

Pour que chaque faction ait de quoi remplir un deck, 28 unités et 3 réactions ont été ajoutées (à débloquer dans la collection) :

| Carte | Faction | Rareté | Énergie | Effet |
|---|---|---|---|---|
| Agent anti-émeute | 👮 Police | Rare | 2 | Bouclier : 9 PV, ne perd jamais plus de 2 PV par coup, frappe et repousse |
| Chien policier | 👮 Police | Commune | 1 | Mord 2 fois par tour, chaque morsure étourdit le zombie 1 tour |
| Barrage de police | 👮 Police | Commune | 2 | Barrières de police : bloque, 8 PV |
| Tireur d’élite du GIGN | 👮 Police | Épique | 3 | 2 dégâts par tour, portée 3 |
| Mortier | 🎖️ Militaires | Rare | 3 | Tous les 3 tours, un obus sur le groupe le plus serré : 3 dégâts sur la case et autour |
| Sentinelle automatique | 🎖️ Militaires | Rare | 2 | Tourelle : 2 tirs de 1 dégât par tour, portée 2, 6 PV |
| Mine claymore | 🎖️ Militaires | Commune | 2 | Explose au passage : 4 dégâts sur toutes les cases à 2 cases ou moins |
| Bunker | 🎖️ Militaires | Rare | 3 | Bloque, 14 PV, et tire sur les zombies au contact |
| Pharmacienne | ⛑️ Soignants | Rare | 2 | Soigne 1 PV à une unité voisine à chaque tour |
| Hôpital de campagne | ⛑️ Soignants | Épique | 3 | Tous les 2 tours, toutes les unités voisines récupèrent 1 PV |
| Prêtre | ⛑️ Soignants | Rare | 2 | Une fois chacune, les unités voisines qui devraient tomber restent à 1 PV |
| Brancardier | ⛑️ Soignants | Commune | 1 | Soigne 1 PV à une unité voisine tous les 2 tours, 4 PV |
| Brasero | 🔥 Pyromanes | Rare | 2 | Bloque. Tous les 2 tours, 1 dégât et feu aux zombies collés à lui |
| Fût piégé | 🔥 Pyromanes | Commune | 1 | Explose au passage : 4 dégâts autour et les zombies brûlent 3 tours |
| Filet | 🪤 Trappeurs | Commune | 1 | Le zombie qui passe est pris 4 tours, sert 2 fois |
| Piège à ours | 🪤 Trappeurs | Rare | 2 | Le premier zombie qui marche dessus subit 10 dégâts |
| Chasseur | 🪤 Trappeurs | Commune | 2 | 2 dégâts tous les 2 tours, portée 3 |
| Meute de chiens | 🐕 Fermiers | Rare | 2 | 4 morsures de 1 dégât par tour au corps à corps |
| Fermier à la fourche | 🐕 Fermiers | Commune | 2 | 2 dégâts au contact (3 avant la v136) et repousse le zombie d’une case |
| Épouvantail | 🐕 Fermiers | Commune | 1 | Les zombies à 2 cases ou moins marchent vers lui au lieu de l’abri, 6 PV |
| Tourelle bricolée | ⚡ Bricoleurs | Commune | 2 | 1 dégât par tour, portée 2, 4 PV |
| Atelier | ⚡ Bricoleurs | Rare | 3 | Répare 1 PV à toutes les défenses voisines à chaque tour |
| Mur modulaire | ⚡ Bricoleurs | Commune | 2 | Panneaux de tôle : bloque, 9 PV |
| Bobine Tesla | ⚡ Bricoleurs | Épique | 3 | Tous les 2 tours, un arc frappe 3 zombies (2 dégâts). Inactive pendant une coupure |
| Institutrice | 🏠 Communauté | Rare | 2 | Tant qu’elle tient, tu pioches 1 carte de plus chaque jour |
| Marché | 🏠 Communauté | Commune | 2 | À chaque aube, +2 ferraille |
| Vigile | 🏠 Communauté | Commune | 1 | 1 dégât par tour, portée 2, 4 PV |
| Charpentier | 🏠 Communauté | Rare | 2 | À chaque aube, les défenses voisines récupèrent 2 PV |
| Gaz lacrymogène | Réaction | Commune | 1 | Pendant la nuit : les zombies sur la case visée et autour sont perdus 3 tours |
| Napalm | Réaction | Rare | 2 | Pendant la nuit : la case visée et autour s’embrasent (flaques de feu jusqu’à l’aube) |
| Frappe aérienne | Réaction | Épique | 3 | Pendant la nuit : 4 dégâts à tous les zombies |


## Le choix de la nuit

C'est un moment rare : environ 1 aube sur 4, à partir de la nuit 3. Après le troc, on choisit alors la nuit suivante entre deux propositions : une prudente et une risquée, chacune avec un événement différent. Les autres soirs, la nuit est normale, sans bonus.

| Nuit | Horde | Récompense à l'aube |
|---|---|---|
| Tranquille | −30 % | aucune |
| Ordinaire | normale | +6 ferraille |
| De pillage | +40 % | +15 ferraille |
| Sanglante | +70 % | une relique |

## Le mode Survie (v364, seul mode depuis la v368)

**v368 (décision d’Amine) : le mode Classique est retiré, le mode Survie est le seul mode** (hors tutoriel et défi du jour). Le deck se construit pendant la partie.

**Le deck (v368)** : dans la section Deck (3 emplacements), chaque carte débloquée a un état, qui change en la touchant (aube → titulaire → bannie → aube ; clic droit : retour à l’aube) :
- **Titulaire** : les **12 cartes du départ**, toutes différentes (2 rares et 6 unités au plus, ni épique ni chef, 1 carte de victoire au plus) ;
- **Aube** (état par défaut) : les cartes qui peuvent être proposées à l’aube ; il en faut **au moins 30** (moins si la collection est trop petite pour en avoir autant : on ne peut pas bannir sous ce minimum) ;
- **Bannie** : jamais proposée.
Par défaut, le jeu choisit 12 titulaires et met tout le reste à l’aube : un débutant n’a rien à préparer, un joueur aguerri fait sa sélection. Les titulaires peuvent aussi être proposées à l’aube (2ᵉ exemplaire). Données : `META.sv[emplacement] = { tit, ban }` ; règles dans `Z.svTitWhy`, `Z.svError`, `Z.svDefault`, `Z.svPool`. Les cartes spéciales (éditions) se jouent automatiquement depuis la v438 (voir plus bas). Les anciens decks de 20 à 30 cartes ne servent plus qu’à choisir les titulaires par défaut.
- **Main gardée, pioche minimum (v369)** : les cartes non jouées restent en main ; chaque matin on complète jusqu’à 5 cartes avec **au moins 1 nouvelle carte** (2 en v369, 1 depuis la v370, choix d’Amine : plus on joue de cartes, plus on pioche), 7 en main au plus (`SURVIE.drawMin`, `SURVIE.handMax`). De la v365 à la v368, toute la main partait à la défausse à l’aube : ça obligeait à tout jouer et tuait la stratégie. Piocher au moins 2 cartes fait tourner le deck pour que les cartes de l’aube, mélangées dans la pioche, sortent vite.
- (Avant la v368) Kit de départ : 12 cartes **toutes différentes** (v366 ; seul un mur à tracer peut être en 2 exemplaires) tirées du deck choisi (`Z.survieKit`), complétées si besoin par les cartes de base : communes, 2 rares au plus, 1 carte de victoire au plus, ni épique ni chef ; un Tank, un Soin et un DPS d’abord s’il y en a.
- À chaque aube, 3 cartes de **la sélection de l’aube** (collection sauf bannies, `Z.survieOffer`), chacune avec sa raison écrite sous la carte : « Ta bande » (une faction déjà dans le deck), « Il te manque » (le rôle le moins présent ; « À compléter » et la catégorie hors unités la moins présente si le plateau est plein), et une 3ᵉ selon le moment : « Trouvaille » (au hasard) avant la nuit 10, « Évolution avec X » (la carte qui manque pour une évolution secrète) à partir de la nuit 10, « Chef de bande » après chaque nuit de boss (1 chef, de tes bandes d’abord, avec les 2 autres cartes). La carte prise rejoint le deck, **mélangée à une place au hasard dans la pioche** (v365). **Choisir est obligatoire (v378, demande d’Amine : le deck tournait trop vite)** : plus de « Ne rien prendre » ni de retrait gratuit à l’aube ; le deck grossit d’une carte à chaque aube. Jeter une carte se fait au troc (« Jeter une carte », 10 ferraille, hors unités posées).
- **Unités plateau plein (v377, demande d’Amine : l’aube ne proposait presque jamais d’unité)** : quand le deck a déjà assez d’unités pour remplir le plateau (+1), chacune des 3 cartes a **30 %** de chances d’être une unité (`SURVIE.unitChance`) : une unité de ta bande, de ton rôle le plus faible, ou au hasard selon l’emplacement ; après **2 aubes sans unité**, la suivante en propose une à coup sûr (`SURVIE.unitPity`, compteur `st.svNoUnit`). But : pouvoir remplacer une unité faible par une meilleure (on rappelle l’ancienne). Avant, aucune unité n’était proposée dans ce cas, souvent dès la nuit 1 (le kit a jusqu’à 6 unités).
- **Pas de répétition (v367)** : les cartes proposées aux 2 dernières aubes (`st.svRecent`) sont évitées tant qu’il y a d’autres choix, y compris la carte d’évolution et les chefs.
- Plateau plein : quand le deck compte autant d’unités que la limite du plateau plus une, plus d’unité proposée, sauf le chef et la carte d’évolution (deux unités n’en font plus qu’une). Le kit de départ a 6 unités au plus.
- Cartes plus fortes à partir de la nuit 10 : rareté selon la nuit (nuits 1-5 : 75 / 25 / 0 % ; 6-9 : 55 / 35 / 10 ; 10-20 : 15 / 50 / 35 ; 21+ : 5 / 45 / 50), et dès la nuit 10 une commune ne sort que si la rareté tirée l’impose ou s’il n’y a rien d’autre.
- Verrous : exemplaires limités par rareté pour tout le deck (3 / 2 / 1) ; épiques au plus : 1, 2 à la nuit 10, puis +1 toutes les 4 nuits (7 à la nuit 30).

## La collection et les decks

- **Collection** (permanente) : les types de cartes débloqués. On commence avec 22 cartes de base. Chaque partie rapporte des **points de survie** : 10 par nuit survécue, plus 1 tous les 4 zombies. On débloque une carte pour toujours : commune 20 points, rare 45 ; depuis la v418, les épiques et les légendaires ne s’achètent plus, elles se gagnent par un **défi** (voir section v421) ; avant : épique 90, chef légendaire 130 (v150 ; avant : 15 / 35 / 70 / 100). **Cartes offertes (v150)** : en fin de partie (hors défi du jour), 3 cartes face cachée tirées parmi les cartes achetables pas encore débloquées ; on en garde 1 à partir de 5 nuits survécues, 2 à partir de 10, les 3 à partir de 20 (`Z.giftCount`, `Z.giftOffer`). Voir v150. Les parties du défi quotidien ne rapportent pas de points.
- **Decks** : 3 emplacements sauvegardés. Un deck compte 20 à 30 cartes, avec au maximum 3 exemplaires d'une commune, 2 d'une rare, 1 d'une épique. Chaque emplacement commence avec le deck de départ (20 cartes équilibrées).
- **Pendant la partie** : on pioche dans son deck. Une unité posée quitte la pioche ; quand elle est détruite, qu'un piège se déclenche ou qu'elle est remplacée, sa carte revient dans la défausse et peut être repiochée. Les objets et les réactions vont dans la défausse après usage. Les unités offertes par le jeu (lieu, événements, pneus en feu) ne sont pas des cartes et ne reviennent pas.
- Les cartes gagnées à l'aube et au troc sont des **renforts temporaires** : elles ne valent que pour la partie en cours, et ne sont proposées que parmi les cartes de la collection.
- Le personnage ne fixe plus le deck (et depuis la v439, il n’y en a plus qu’un, sans relique).
- Défi quotidien (v151) : une seule nuit, 8 cartes tirées « 1 parmi 3 » dans toutes les cartes (voir « Le défi quotidien »).
- **Affichage de la collection (v126)** : trois états bien distincts. Débloquée : en couleur, pastille verte ✓. À portée (assez de points) : en couleur avec un halo doré et un gros bouton « Débloquer · N pts ». Hors de portée : grisée avec un cadenas et « il en manque N ». Les cartes de victoire ont un trophée. Un résumé indique le nombre de cartes débloquées et à portée, et le filtre « À portée » les isole.
- **Classeur (v213, inspiré de Hearthstone, style artiste seulement)** : avec le style artiste (`html.artx`), le style actuel garde l’ancienne collection (v126) et l’ancien éditeur de deck. la Collection, l’Atelier et l’éditeur de deck deviennent un classeur. Pages de cartes (3 × 3 sur téléphone, 4 × 2 sur tablette, 5 × 2 sur ordinateur) qui se tournent comme un livre autour de la reliure, avec le bruit d’une page (flèches, glisser le doigt, ou ← →). Intercalaires collés à la page (vrais onglets, l’onglet choisi se fond dans la page) : Toutes, les 8 factions, Neutres, Spéciales (si on en a), Évolutions (collection) ; chacun affiche sa progression. Filtre par puces de rôle et de type : Tank, Soin, DPS, Défenses, Pièges, Objets, Réactions (plus de filtre par énergie) ; recherche sur la même ligne, tri et « Débloquées » derrière le bouton « Trier ». Les cartes spéciales sont dans l’onglet Spéciales, et la carte normale montre un coin doré. Étiquette « Nouveau » sur les cartes gagnées depuis la dernière visite (`abri-meta.seenC`). **Atelier** : le déblocage se fait dans ce mode (bouton en bas, avec le nombre de cartes à portée) ; les cartes acquises s’éteignent, celles qu’on peut payer ont un petit bouton discret avec leur prix, les autres gardent le cadenas. **Éditeur de deck** : toucher une carte du classeur l’ajoute (compteur n/max sur la carte) ; le deck est un tiroir en bas sur téléphone (à ouvrir) et une colonne à droite sur ordinateur, en bandeaux couleur crème des cartes (coût, nom, image, ×n) avec la courbe d’énergie ; toucher un bandeau retire la carte. Style artiste (`html.artx`) : onglets et puces en acier, page crème, rouge pour la sélection, pied d’écran et tiroir en plaque d’acier rivetée. Aucune icône emoji (règle d’or) : icônes dessinées seulement.
- **Classeur v214 (style artiste)** : la feuille a de la profondeur (papier ivoire avec grain et fibres, ombre de la reliure à gauche, trois feuilles empilées dessous, coin corné) ; les intercalaires sont sur le côté droit, de la couleur de la feuille, avec le symbole seul (le nom s’affiche au survol). Les lignes du deck ont la couleur crème du papier des cartes.
- **Collection v222 (style artiste, reprise du laboratoire)** : l’écran Collection du style artiste reprend l’interface « Collection » du dépôt `laboratoire-` (`interfaces/collection`) à la place du classeur. Ordinateur : trois colonnes, avec à gauche les filtres (Toutes, les 8 types, Tank, Soin, DPS, Évolutions ; débloquées / total), la recherche et les tris (type, coût, rareté, nom, faction ; débloquées, à débloquer, à portée ; faction) ; au centre la grille qui défile seule ; à droite la grande carte, qui se retourne (dos BARRICARD) quand on en choisit une autre, avec son type, sa faction, son rôle et le bouton « Débloquer » (l’Atelier disparaît de cet écran). Téléphone : la grande carte et ses infos en haut, les filtres en bande qui défile, les tris derrière « Trier », la grille sur 3 colonnes. Inclinaison 3D et reflet au survol de la souris, cartes distribuées à l’ouverture et à chaque changement de filtre, lueur dorée sur la carte choisie ; pastille dorée avec le prix sur les cartes à portée. Code : `src/game-coll.js` (chargé en dernier).
- **Déblocage d’une carte (v268)** : quand on achète une carte, et à la première visite de la collection pour chaque carte gagnée depuis (fin de partie, cartes offertes), la carte grisée se révèle en 3,5 s : réveil (elle se soulève), tremblement de plus en plus fort avec à-coups et poussière, première fissure de lumière, le cadenas saute ; deux grosses secousses font ramifier les fissures et trembler l’écran ; souffle retenu (la lumière déborde) ; flash, la coque grise vole en six éclats ; la carte rebondit en couleurs avec un reflet et des braises. Une carte gagnée reste grise avec son cadenas jusqu’à sa révélation ; plusieurs se révèlent l’une après l’autre. Sur téléphone, après l’achat, la grande carte se referme vers la grille avant l’effet. Sons : grondement, craquements, bris, carillon. Mouvement réduit : la carte reprend simplement ses couleurs. Code : `LcBreak` dans `src/game-coll.js`.
- **Collection et deck v225 (style artiste, demande d’Amine)** : plus de défilement, la grille est en pages (12 cartes en 4 × 3 sur ordinateur, 10 en 5 × 2 sur tablette ou téléphone tourné, 9 en 3 × 3 sur téléphone), avec « ‹ Page 1 / 12 › » en bas entre Accueil et Préparer une partie ; on change aussi de page en glissant le doigt ou avec les flèches du clavier. Changement de page en cascade (choix d’Amine après la démo `demo-anim.html`) : les cartes partent d’un côté, les nouvelles arrivent de l’autre. Les tris disparaissent (ordre fixe : type, coût, nom) ; au-dessus de la grille : recherche et menus Faction, Rareté, État (et Type sur téléphone, où la liste des types de gauche est masquée). Téléphone : toucher une carte ouvre la grande carte par-dessus la grille (elle grandit depuis sa place, suit l’inclinaison du téléphone, se ferme en touchant à côté). **L’éditeur de deck utilise le même écran** : mêmes filtres et même grille (cartes débloquées seulement), le deck à droite sur ordinateur et en tiroir sous la grille sur téléphone ; toucher une carte l’ajoute (sur ordinateur : clic gauche ajoute, clic droit retire un exemplaire, v226), avec un badge 1/3, 2/3… ; **une carte qu’on ne peut plus ajouter est grisée** (maximum atteint ou deck plein) et tremble si on la touche. Effets : reflet qui passe sur les rares et épiques, carte qui s’enfonce au toucher, cadenas qui tremble, prix doré qui luit, éclair sur Terminé quand le deck est complet. En jeu, **les cartes qu’on ne peut pas jouer sont grisées** dans la main (style artiste). v226 : aucune barre de défilement visible dans ces deux écrans ; filtres, recherche et flèches de page ont la forme des boutons du jeu (panneau noir, trait rouge sur le filtre choisi). v227 (style artiste, choix d’Amine sur images) : **onde au clic** sur tous les boutons (un cercle clair part de l’endroit touché, sauf les cartes de la main, coupée en Mode économie) ; **bouton qui reste enfoncé** (filtre, onglet, choix de deck, survivant, lieu, mutation) : 2 px plus bas, creusé, trait rouge en haut. v228 : les menus (Type, Faction, Rareté, État) et le panneau du deck (liste, lignes, en-tête) passent aussi en panneaux noirs, texte crème en capitales condensées, pour ne plus dénoter avec le reste. v229 (choix C2 d’Amine) : sous la liste du deck, la courbe d’énergie et le long rappel des maximums sont remplacés par trois tuiles **Rôles du deck** (Tank, Soin, DPS : nombre de cartes, en rouge s’il vaut 0) et trois pastilles Commune ×3, Rare ×2, Épique ×1.
- **Halo de rareté (v213, style artiste)** : les cartes communes n’ont plus de halo, seulement les rares, épiques et légendaires ; le style actuel garde la règle v186.

## Les survivants nommés

C'est l'identité du jeu : on s'attache à ses survivants, et on les perd.

- Chaque humain posé (tireurs, corps à corps, infirmière, cuisinier, mécanicien, chef de groupe) et chaque chien reçoit un **trait** tiré au hasard. Plus de prénom depuis la v466 (décision d’Amine : comme Hearthstone ou Yu-Gi-Oh, une unité porte le nom de sa carte, rien sous l’unité sauf les étoiles d’une unité dorée).
- Chaque survivant compte ses zombies tués. Toucher une unité affiche sa fiche (nom de carte, trait, victimes, PV).
- À l'aube : le **héros de la nuit** (celui qui a tué le plus) et les **survivants tombés** sont annoncés.
- Un survivant tombé est perdu pour de bon et rejoint le **mémorial** (visible en touchant « Jour X », et sur l'écran de fin).

| Trait | Effet |
|---|---|
| Costaud | +2 PV |
| Fragile | −1 PV |
| Précis | +1 dégât (seulement pour les unités qui attaquent) |
| Myope | −1 portée (seulement pour les tireurs à distance) |
| Increvable | survit une fois à un coup fatal |
| Coriace | récupère 1 PV à chaque aube |
| Aguerri | +1 dégât après 10 zombies tués (seulement pour les unités qui attaquent) |

## Fusion, évolutions et niveaux

Inspiré de *Super Auto Pets*, *Vampire Survivors* et *Rogue Tower* : les unités grandissent pendant la partie.

- **Fusion** : dès que 3 unités du même type et du même nombre d'étoiles sont sur la carte (à la pose de la 3ᵉ), elles fusionnent en une unité avec une étoile de plus, sur la case de la dernière posée. Chaque étoile ajoute les PV de base de la carte (★ = PV ×2, ★★ = PV ×3…) et +1 dégât (ou +1 soin, +1 réparation). Les fusions s'enchaînent : 3 unités ★ donnent une ★★. Le but : garder une chance de survie dans les parties très longues. La fusion crée une **nouvelle carte ★** : les 3 cartes qui la composent repartent toutes en défausse et peuvent être tirées de nouveau (v111). Si l’unité fusionnée tombe, sa carte ★ est perdue ; rappelée en réserve, elle garde ses étoiles, visibles sur sa carte. L'unité dorée garde le trait et les niveaux du survivant le plus aguerri, et cumule les victimes. Pas de fusion pour les pièges, les chefs, les évolutions. Une pose gratuite (événement de l'aube, départ du lieu) ne déclenche pas de fusion.
- **Évolutions secrètes** : deux cartes précises posées (ou déplacées) côte à côte se transforment en une unité unique ✦. Ces unités ne sont jamais dans un deck ni tirées. Elles apparaissent dans la Collection une fois découvertes (sauvegardé dans `abri-meta.evo`). Quand l'évolution tombe, ses 2 cartes d'origine reviennent dans la défausse. L'évolution passe avant la fusion.

| Évolution | Cartes | Effet |
|---|---|---|
| Brigade canine | Policier + Chien | 2 ×2 dégâts, étourdit et repousse, 8 PV |
| Tireur de nuit | Sniper + Projecteur | 3 dégâts à chaque tour, portée illimitée |
| Lance-flammes lourd | Lance-flammes + Bonbonne de gaz | 2 dégâts et feu à tous les zombies à 2 cases |
| Fortin | Épave + Bunker | bloque, 30 PV, 3 dégâts au contact (avant la v34 : Épave + Barricade, retiré car les murs forment maintenant des remparts) |
| Tourelle automatique | Tireur + Mécanicien | 3 tirs de 1, portée 3 |
| Équarrisseur | Bûcheron + Boucher | 3 dégâts en zone, se soigne en tuant |
| Cantine de campagne | Infirmière + Cuisinier | soigne 2 par tour, +2 PV à l'abri à l'aube |
| Bande de gamins | Gamin + Institutrice | 4 tirs de 1, portée 2 |
| Le Saint | Moine + Prêtre | 1 dégât en zone, protège ses voisins d'un coup fatal |
| Traqueur | Arbalète + Chasseur | 2 dégâts à 2 zombies par tour, portée 4 |

- **Niveaux et arbre de talents (v376, un seul arbre, demande d’Amine)** : un survivant gagne un niveau à 20 zombies tués, puis 45, 75, 110… (`lvKills`). Chaque niveau donne **1 point de talent**, dépensé le jour : un « + » vert pulse sur l’unité ; on la touche, puis « Talents ». Un seul écran, sans cadre : l’illustration du survivant en haut, et ses **branches** en dessous (Attaque pour qui fait des dégâts, Défense, Métier selon le rôle), chacune une chaîne de 3 cases. Chaque talent a son icône peinte par l’artiste (v376, style des artefacts, `assets/art/talents/<id>.webp`, grisée tant qu’il est fermé). Chaque case montre son rang (1/2) ; une flèche dorée signale que la case d’avant est au maximum. Toucher une case prenable lui ajoute tout de suite un rang **provisoire** (v442, demande d’Amine : bord vert en pointillés, badge « Provisoire », « − » pour retirer ce rang ; le talent suivant se débloque aussitôt) ; rien n’est appris avant « Valider (N) ». « Annuler » retire les rangs provisoires ; « Fermer » les garde en attente jusqu’à la nuit (choix d’Amine) : « Affronter la nuit » demande alors de les valider ou de les abandonner. Les cases fermées ou sans point restant sont grises avec un cadenas ; les prenables ont un halo vert, celles au maximum sont dorées. Le détail en bas montre l’icône, le nom, le rang, l’effet et ce qui manque. Talents (`TAL_TREE`, `engine.js`) :
  - **Attaque** : Coup appuyé (2 rangs, +1 dégât par rang) → Œil de lynx (+1 portée, tireurs à distance) ou Riposte brutale (+2 dégâts en riposte, corps à corps) → Coup critique (1 attaque sur 4 au double).
  - **Défense** : Endurci (2 rangs, +3 PV max par rang et soin complet) → Esquive (évite 1 coup sur 5) → Increvable (une fois par nuit, survit à un coup mortel avec 1 PV).
  - **Métier** — DPS : Rafale → Sang-froid → Furie ; Tank : Provocation → Peau dure → Inébranlable ; Soin : Mains sûres → Premiers secours → Ange gardien.
  Les unités des anciennes sauvegardes sont converties (`talNorm`) ; les points en trop redeviennent à dépenser. La fusion garde le meilleur rang de chaque talent.
- En partie : la pioche arrive face cachée et se retourne en vol ; la main se courbe en éventail ; la carte survolée ou touchée se lève et grossit ; les cartes jouables ont un liseré vert qui pulse ; la carte posée vole jusqu’à sa case et s’écrase (poussière, petite secousse, son sourd) ; un refus fait trembler la carte (bulle « Pas assez d’énergie », « Se joue la nuit »…) ; la carte glissée se penche dans le sens du mouvement ; les cartes réutilisables non jouées brûlent au début de la nuit ; un reflet passe sur les cartes rares, épiques et légendaires ; une défense frappée tremble et blanchit, une défense détruite vole en éclats ; les 3 cartes de l’aube arrivent face cachée et se retournent avec un éclat de la couleur de leur rareté.
- Menus : grande carte qui grandit depuis sa place, penche sous le doigt avec un reflet (toucher une carte de la collection l’ouvre) ; déblocage avec pièces, cadenas qui saute, éclat et tampon « Obtenue » ; cartes en cascade quand on change de filtre ; deck : la carte ajoutée vole vers le compteur, la carte retirée y revient, liseré doré quand le deck devient complet, cartes déployées en éventail à l’ouverture ; préparation : le deck choisi avance, les autres reculent ; lancement : le deck est battu puis plonge dans la pioche ; récompense : paquet qui tremble puis explose, lueur de la carte face cachée qui annonce sa rareté (change la décision v150 « sans halo »), suspense et éclat pour les épiques et légendaires ; boutons qui rebondissent ; changement d’écran plus glissé.

**v171 : deuxième série d’animations** (même fichier, mêmes règles : court, jamais bloquant, coupé si l’appareil demande moins de mouvement).
- Plateau : une unité au corps à corps fait un pas vers sa cible puis revient, un tireur recule plus net ; fusion avec éclairs dorés et étoile qui tombe sur l’unité ; passage de niveau avec colonne de lumière et « N2 » qui grossit puis se pose ; le nom d’un survivant qui rejoint l’abri s’écrit à la machine ; une unité à moins de 35 % de ses PV respire plus lentement avec une lueur rouge.
- Toucher le plateau (v272, v273) : toute pièce touchée (unités, tours, murs, barbelés, abri) grossit de 30 % puis reprend sa taille avec un léger rebond ; une case vide (rien en main) soulève un peu de poussière et quelques brins d’herbe. Les survivants respirent nettement (ils grandissent de 9 % depuis leurs pieds, 12 % et plus lentement quand ils sont blessés), tours et outils à peine, les murs restent immobiles.
- Nuit : à l’arrivée du boss, bandeau à son nom qui traverse l’écran ; le dernier zombie de la nuit tombe avec un zoom (« Dernier ! ») ; abri à 30 % de PV ou moins : la barre bat comme un cœur et les bords de l’écran pulsent en rouge.
- Économie : chaque point d’énergie dépensé s’éteint en flash, la jauge se rallume une à une au lever du jour ; des pièces de ferraille volent des zombies tués vers le compteur ; la relique choisie tourne en 3D au centre puis file se ranger ; au troc et à la boutique, la ferraille descend chiffre par chiffre et la carte achetée vole vers la main.
- Accueil animé (v174) : braises qui montent, brume qui dérive en bas, logo qui tombe puis se balance comme un panneau, bouton principal qui luit ; v175 : la lune rayonne, les étoiles scintillent et la ville en feu vacille (lueurs posées sur l’image, positions par image dans `HGLOW` de `game-menu.js`). CSS seulement, coupé en Mode économie et si l’appareil demande moins d’animations.
- Menus (les cartes flottantes derrière l’accueil ont été essayées puis retirées à la demande d’Amine) : la mutation choisie se fissure avec une lueur verte ; un succès tombe du haut et rebondit, avec un son de cloche ; les compteurs de l’aube et les points de fin de partie montent par paliers avec un petit tremblement.

**v254 : écran de chargement aux couleurs du jeu** (demande d’Amine). Fond et logo de l’accueil (versions allégées, 150 Ko en tout, gardés hors ligne), barre rouge sang dans le panneau noir, étape et pourcentage, et une astuce de jeu tirée au hasard (15 astuces, une nouvelle toutes les 4,5 s), écrite directement sur le fond. **v255** : en largeur (PC, téléphone tourné), logo, barre et astuce sont regroupés à gauche comme le menu de l’accueil, et le plateau reste visible à droite.

**v244 : écran de chargement et images en arrière-plan** (demande d’Amine).
- Au lancement, un écran « Barricard » avec une barre de progression attend l’essentiel : la page et ses images, les sprites du plateau, les cadres de cartes et les cartes du deck. Il n’apparaît qu’après 0,4 s (donc pas quand tout est déjà sur l’appareil) et jamais plus de 12 s.
- Ensuite, en arrière-plan : les miniatures de toutes les cartes, le reste de l’interface du style artiste, puis les grandes images si la connexion est bonne (4G ou mieux, sans économie de données). Pause pendant la nuit. Tout reste gardé sur l’appareil par le service worker.
- Style artiste : miniatures de ses illustrations aussi (`assets/art_min/cards/`, 41 Ko en moyenne au lieu de 100), sans toucher à ses fichiers.

**v243 : chargement plus rapide des images** (demande d’Amine).
- Les petites cartes (main, collection, decks, listes) affichent une miniature de 320 px (`assets/cards_min/`, 24 Ko en moyenne au lieu de 80) ; la grande carte (zoom, aube, récompense, détail de la collection, grande carte au survol) montre d’abord la miniature puis l’image complète dès qu’elle est chargée. La collection complète passe de 12,8 Mo à 3,5 Mo.
- Les images du plateau (1,6 Mo) se chargent une fois la page affichée, pour ne pas ralentir l’accueil.

**v242 : code plus lisible** (demande d’Amine). Aucun changement de jeu.
- Code formaté par Prettier (vérifié identique une fois compacté), guide `docs/CODE.md` et index généré `docs/CARTE_CODE.md`.
- Retirés : l’ancien écran de choix du survivant et du lieu (remplacé par la préparation), un bouton de tir jamais créé, `tools/simulate.js`.

**v241 : interface plus lisible** (demande d’Amine).
- Énergie : un vrai compteur (gros chiffre, jetons, « énergie ») toujours visible le jour à gauche du texte d’aide, même quand une carte est choisie ; grisé à 0. Le texte d’aide ne répète plus l’énergie.
- Bouton « Affronter la nuit » : quand il ne reste plus d’énergie ou plus rien à jouer, il pulse nettement (lueur dorée et contour) ; contour fixe en Mode économie ou si l’appareil demande moins d’animations.
- Ordinateur et téléphone tourné : le nom du jeu n’est plus affiché dans la barre du haut pendant la partie (il était coupé en « Barric… ») ; il reste sur l’accueil.
- Téléphone en portrait (style actuel) : la fiche de la nuit tient sur une ligne (phrase à gauche, horde à droite ; deux lignes les nuits rouges et de boss, à cause du tampon) ; la pioche et la défausse montent à droite de la ligne d’énergie ; les cartes en main sont plus grandes (68 px au lieu de 49) avec un nom et un coût plus gros, et se chevauchent quand la main est pleine. Le style artiste garde sa propre disposition.

**v240 : le camp prend vie** (`src/game-fx5.js`, demande d’Amine, affichage seulement).
- Répliques : les survivants nommés parlent dans une petite bulle de papier (début de nuit, camarade tombé ou blessé « Pour Lucas ! », carnage, boss abattu, maison attaquée, blessure grave, aube « On a tenu. », et une phrase de temps en temps le jour). Le trait colore parfois la phrase (Myope : « Quelqu’un a vu mes lunettes ? »), les chiens aboient. Au plus 2 bulles à l’écran, 5 par nuit (sauf un camarade tombé), aucune pendant le tutoriel guidé.
- **Répliques à la pose (v450, demande d’Amine)** (`src/game-repliques.js`) : à partir de rare, le personnage posé dit une de ses 2 répliques à voix haute, **en anglais seulement** quelle que soit la langue du jeu, **sans texte à l’écran** (choix d’Amine). Une voix ElevenLabs par personnage, choisie selon le genre de l’illustration, avec une émotion par phrase ; les répliques s’allongent avec la rareté (rares courtes, épiques une phrase, légendaires et évolutions deux phrases). Les communes restent muettes (pour l’instant), les chiens aboient, une fusion ne dit rien. Toujours à la 1re pose du personnage dans la partie, ensuite 1 fois sur 3 ; une évolution ✦ parle toujours. Fichiers `assets/sounds/voix/<carte>1|2.mp3`, chargés à la demande. Une nouvelle unité rare ou plus doit recevoir sa voix et ses 2 enregistrements (vérifié par `tools/test-engine.js`).
- Le jour, le camp s’occupe : les unités respirent, le cuisinier fait fumer sa marmite, mécaniciens et unités à lame font des étincelles, les tireurs nettoient leur arme (reflet), les soigneurs préparent un ✚, les chiens somnolent (« z »), les autres boivent une tasse chaude. La cheminée fume (fumée noire quand l’abri est sous la moitié de ses PV).
- Le monde bouge : la lumière tourne à l’orange à mesure que l’énergie du jour est dépensée ; à l’aube, des corbeaux se posent sur les corps, picorent, puis s’envolent dès qu’on pose une carte ; feuilles (flocons sur la neige, poussière sur le désert et le bitume) poussées par le vent ; la maison garde les traces des nuits (planches clouées dès la nuit 5, griffures dès la nuit 4).

**v189 : bonus de dégâts lisibles** (demande d’Amine : le joueur doit comprendre comment et pourquoi une unité frappe plus fort). Le moteur liste chaque bonus (`Z.dmgParts`) et le calcul des dégâts de la nuit utilise cette même liste : l’affichage ne peut pas mentir. Chaque famille de bonus a sa couleur (Projecteur jaune, Radio bleue, Escouade orange, faction violette, niveau vert, doré or…).
- Pastille ⚔ sous chaque unité qui attaque : dégâts par attaque, blanche sans bonus, dorée avec bonus.
- Unité touchée le jour : un anneau et une flèche colorés partent de chaque source de bonus (Projecteur, Radio, Escouade, Maître-chien) vers l’unité, avec son « +1 ⚔ ».
- Carte choisie dans la main : chaque case où la poser fait gagner des dégâts affiche « +N ⚔ » (total gagné par toutes les unités).
- Après une pose ou un déplacement : « Bonus +1 Projecteur · +1 Escouade » au-dessus de chaque unité qui gagne un bonus, et « −1 … » pour celles qui en perdent.
- Fiche de l’unité en pastilles : PV avec jauge, dégâts, portée, victimes avec jauge du niveau suivant, puis le détail « ⚔ 6 = 2 +1 Niveau +1 Précis +1 Projecteur +1 Escouade ».

**v173 : fiche de fin de partie (« rapport de survie »)** (`src/game-fiche.js`). En haut des écrans de défaite, de départ en hélicoptère et de fin de démo : une feuille de papier usé (bords déchirés, coin corné, coin arraché, bord brûlé, taches, pliures, empreintes de sang, scotch jauni) avec tampon (« TOMBÉ / NUIT n » en rouge, « SECOURU » ou « DÉMO TERMINÉE » en vert), survivant et lieu, mutation, 4 chiffres (nuits, zombies, dégâts, reliques), la **carte MVP** (le plus de dégâts sur la partie, toutes les cartes du même type additionnées), le **survivant MVP** (survivant nommé : éliminations ×2 + PV soignés ; à défaut, la **défense MVP** qui a le plus encaissé), le deck en vignettes et le record. Les chiffres viennent du tableau des combats (`G.mtR`), sans nouvelle règle. Le bouton « Partager la fiche » la redessine en image 1080 × 1350 (format Instagram) : menu de partage du téléphone, ou téléchargement sur PC. Hors ligne (fichier ouvert en local), l’image ne peut pas être créée : le jeu propose une capture d’écran.

## Confort et objectifs (v128)

- **Annuler** : pendant le jour, un bouton « Annuler » apparaît sous la carte après une pose, un déplacement ou un rappel. On peut revenir jusqu'à 10 actions en arrière. Impossible après une carte qui révèle la pioche (Largage, cartes qui montrent les prochaines cartes), et tout est effacé à la tombée de la nuit.
- **Vibrations** (téléphones Android ; l'iPhone ne les permet pas dans le navigateur) : brèche dans l'abri, survivant blessé ou mort, arrivée et mort d'un boss, défaite, succès. Option « Vibrations du téléphone ».
- **Succès** : 28 objectifs permanents (nuits tenues, victoires, Mutations, boss tués, carnages, fusions, évolutions, factions, collection…). Un bandeau les annonce ; la page « Succès » est accessible depuis l'accueil et les statistiques. Ils préparent ceux de Steam et ne changent pas les règles.

## Menu pause et confort (v139)

- **Menu pause** : bouton ⏸ en haut (ou Échap). Pendant la nuit, il fige la horde. Il propose Reprendre, Options, Quitter vers l’accueil (la partie reste sauvegardée ; une nuit quittée en cours sera rejouée depuis le début) et Recommencer une partie (la partie en cours est perdue, sans points de survie). Le jeu se met en pause tout seul si on quitte l’appli pendant la nuit.
- **Raccourcis clavier** (listés dans les options sur ordinateur) : Espace (nuit, vitesse, vague suivante), 1 à 9 (cartes de la main), Échap (annuler la sélection, puis pause), Ctrl+Z (annuler), M (son), D (tableau des combats).
- **Clic droit / appui long** (v140, iPhone compris) : sur n’importe quelle carte (main, collection, deck, bestiaire, aube, troc…), elle s’affiche en grand par-dessus l’écran ; un toucher ou Échap la ferme. Sur le plateau, le clic droit annule la sélection. Dans les menus, les cartes grossissent un peu au survol de la souris.
- **Hors ligne** : une fois chargé, le jeu marche sans internet ; les polices sont dans le jeu.
- **Habillage** : fondu et glissement des écrans, carte qui se soulève au survol de la souris, bandeau « Nuit N » au début de chaque nuit, accueil de nuit avec des zombies qui rôdent autour de la maison.
- **Option daltonisme** : barres de vie bleu/orange (tes unités) et rose (zombies) au lieu de vert/rouge.

## Habillage des menus (v141)

- **Panneaux en bois** (option A choisie par Amine) : planches, grain, clous aux coins, texte clair. Les petites fiches posées dessus (reliques, règles, statistiques) restent en papier.
- **Boutons en planche clouée, texte au pochoir** (v155, style E choisi par Amine) : bois sombre ; bouton principal à 4 clous, texte jaune en majuscules et cadre pointillé ; secondaire à 2 clous, texte crème ; icônes à 1 clou. Un bouton désactivé a le bois terne, la planche enfoncée et le texte effacé ; un bouton verrouillé (contenu du jeu complet dans la démo) a une latte clouée en travers, derrière le texte pour qu’il reste lisible.
- **Boutons en relief** : bombés avec une épaisseur dessous, ils s’enfoncent au clic. Un choix sélectionné reste enfoncé et devient doré (pas de coche). Un choix bloqué est plat et creux.
- **Pas d’emoji** : uniquement les symboles dessinés du jeu.
- **Collection** : halo vert autour des cartes acquises, halo noir et carte grisée pour celles pas encore acquises.
- **Sans défilement** : accueil, préparation de la partie et options tiennent sur l’écran (téléphone 390 × 844 et ordinateur 1280 × 800). Les écrans longs (collection, éditeur de deck, règles) défilent avec une fine barre couleur bois.
- **v142** : vraie texture de bois (image `assets/ui/wood.webp`, générée par `tools/wood.py`, raccordable sans démarcation) et clous ronds (`assets/ui/nail.png`). Quand un écran défile, ses boutons de fin (Retour, Terminé…) restent visibles sur une étagère en bas. Champs de recherche et menus déroulants en papier enfoncé dans le bois. Filtre par rôle (tank, soin, DPS) ou par type dans la collection et l’éditeur de deck. Succès présentés comme les statistiques (tuiles, barre de progression, obtenus puis à obtenir). Le bestiaire ne montre plus que les zombies et les mutations (les cartes du joueur sont dans la Collection). Ajouter ou retirer une carte, ou en acheter une, ne rejoue plus l’animation d’ouverture de l’écran.

## Rôles : tank et DPS (v136)

Constat d'Amine en nuit 24 : l'Agent anti-émeute faisait plus de dégâts que les Snipers. Le tank frappe à chaque tour (il attire la horde) et les bonus fixes (+1 par attaque) profitent surtout aux unités qui attaquent souvent.

- **Tanks à 1 dégât de base** (Policier, Moine, Agent anti-émeute, Ambulancier, Maître-chien, Blindé des secours, Le Saint, La Fermière 2 × 1) ; le Fermier à la fourche passe de 3 à 2. Leur rôle est d'encaisser.
- **Tir de soutien** : un DPS fait +1 dégât, une fois par tour, sur un zombie au contact d'un Tank. Formation récompensée : tank devant, tireurs derrière.
- **Tirs lents** : une unité qui attaque tous les N tours reçoit ses bonus fixes (niveaux, faction, solidarité…) multipliés par N (Sniper : ×2).

## Le tableau des combats (v126)

Inspiré de Details! dans *World of Warcraft*. Le bouton en forme de graphique, en haut de l'écran, l'ouvre et le ferme à tout moment (jour et nuit). Il se met à jour en direct pendant la nuit.
- Onglets : **Dégâts** (total et par tour, zombies tués), **Encaissés** (murs, unités et l'abri), **Soins** donnés (soigneurs et réparateurs), **Reçus**, **Morts** (qui est tombé, blessé ou mort pour de bon, et quel zombie l'a eu).
- Portée : **la nuit** en cours (ou la dernière, le jour) ou **toute la partie**.
- Chaque survivant a sa ligne. Les murs, pièges et cartes sont regroupés par type ; brûlures et saignements ont leur ligne.
- Sur ordinateur et téléphone tourné, il se range dans la colonne de droite ; en portrait, il s'ouvre en bas de l'écran.
- À la fin de la partie (défaite ou départ en hélicoptère), le bouton « Détails de la partie » rouvre ce tableau pour toute la partie.
- Le moteur compte tout dans `st.mtN` (nuit), `st.mtR` (partie) et `st.mtD` (morts).

## Les zombies

Les zombies sont peu nombreux mais coriaces : ils doivent arriver jusqu'aux défenses, pas mourir à la lisière du bois.

| Zombie | PV de base | Vitesse | Dégâts par coup | Particularité |
|---|---|---|---|---|
| Rôdeur | 11 | avance tous les 2 tours | 1 | lent |
| Coureur | 8 | avance chaque tour | 1 | rapide |
| Gonflé | 30 | avance tous les 3 tours | 2 | très lent, 2 dégâts par coup |
| Chien zombie | 4 | avance chaque tour | 1 | rapide et fragile |
| Rampant | 8 | avance tous les 2 tours | 1 | passe sous les défenses (barricades, épaves…) |
| Cracheur | 11 | avance tous les 2 tours | 1 | crache sur ce qui est à 2 cases devant lui ; après 3 crachats sur une défense, il avance au contact (v138) |
| Blindé | 19 | avance tous les 2 tours | 1 | encaisse 1 dégât de moins par coup, sauf le feu |
| Hurleur | 15 | avance tous les 2 tours | 1 | appelle 2 rôdeurs en mourant |
| Le Colosse | 112 | avance tous les 3 tours | 2 | boss de la nuit 10 : détruit une défense d’un coup et frappe l’abri sans mourir |

Leurs PV restent stables jusqu'à la nuit 10, puis augmentent de 12 % par nuit (en plus des mutations).

**v291 (demande d’Amine, jeu trop facile)** : chaque nuit amène **20 % de zombies ordinaires en plus** que les tables de vagues (`WAVE_MULT` dans `engine.js`), avant les autres bonus (lune, nuit rouge, lieu, mutations). Ni le tutoriel (nuit rouge comprise) ni le défi du jour ne changent.

**Nuits de boss sans pause (v434, décision d’Amine)** : les nuits 10, 20, 30… se jouent d’un seul tenant, sans pause ni déplacement des unités pendant la nuit. En échange, le joueur choisit où le boss arrive : il sort par la route la plus proche de son **Tank le plus solide** (le plus de PV) ; sans Tank, par une route tirée au sort une fois par nuit. La route s’affiche en rouge dès le jour et suit le Tank quand on le pose ou le déplace. **v435 (Amine) : un boss par Tank.** Le chef suit le Tank le plus solide, chaque renfort le Tank suivant (nuit 20 : la Mère et un Colosse ; nuit 30 : le Patient Zéro et 2 Colosses, 3 avec la Menace 9). Un boss sans Tank prend une route tirée au sort, de préférence une route qu’aucun autre boss n’emprunte. Chaque route s’affiche en rouge dès le jour. Les boss entrent quand la seconde moitié de la horde arrive (là où commençait l’ancienne 2ᵉ vague). Avant la décision, une simulation (200 nuits, défense fixe) montrait que le repositionnement pendant la pause changeait peu le résultat à la nuit 10 (≈ 11 PV d’abri perdus avec, 12 sans) : pas d’autre compensation.

**v300 (demande d’Amine)** : dès qu’un boss (Colosse, Mère, Patient Zéro) entre sur le plateau, la vitesse de la nuit repasse à ×1 pour qu’on le voie arriver ; le bouton de vitesse permet de réaccélérer aussitôt.
Les zombies apparaissent de façon échelonnée pendant la nuit, à une position aléatoire de la forêt (d'un seul côté après une Fusée de détresse). Les Colosses arrivent à partir du 10ᵉ tour des nuits 10, 20, 30…

**Sapeur** (dès la nuit 4, 1 à 2 par nuit puis de plus en plus) : 12 PV, lent. Bardé d'explosifs, il ne contourne pas les murs : il fonce dedans et se fait sauter. 15 dégâts au rempart (le mur frappé, puis les plus solides du rempart), 6 à une unité, 3 aux unités et aux zombies autour. À l'abri : 3 dégâts. Depuis la v358 : 8 dégâts au rempart (au lieu de 15), et le souffle ne touche pas une unité en diagonale abritée par un mur. Tué avant, il explose quand même (3 autour, abri −1 s'il est collé). Contre lui : le tuer à distance, ou des murs isolés en avant comme leurres.

## Les vagues

Nuits 1 à 10 : table fixe. Ensuite, chaque nuit ajoute des zombies de chaque type (+0,6 rôdeur, +0,36 coureur, +0,24 gonflé, chien, rampant et blindé, +0,18 cracheur, +0,15 hurleur), et un Colosse de plus toutes les 10 nuits.

| Nuit | Rôdeur | Coureur | Gonflé | Chien zombie | Rampant | Cracheur | Blindé | Hurleur | Le Colosse | PV des zombies |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | ×1.00 |
| 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | ×1.00 |
| 3 | 4 | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | ×1.00 |
| 4 | 4 | 1 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | ×1.00 |
| 5 | 4 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | ×1.00 |
| 6 | 4 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | ×1.00 |
| 7 | 5 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | ×1.00 |
| 8 | 5 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | ×1.00 |
| 9 | 5 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | ×1.00 |
| 10 | 5 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | ×1.00 |
| 15 | 8 | 4 | 2 | 2 | 2 | 2 | 2 | 2 | 0 | ×1.60 |
| 20 | 11 | 6 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | ×2.20 |
| 30 | 17 | 9 | 6 | 6 | 6 | 5 | 6 | 4 | 3 | ×3.40 |

## Les événements de l'aube

À partir de la nuit 2, 15 % des aubes proposent une petite histoire avec deux choix (au moins 3 nuits entre deux, jamais deux fois la même tant que les 25 n’ont pas été vues, v111) : un choix risqué qui peut rapporter gros, et un choix prudent. La liste complète est dans `DAWN` (`src/engine.js`). Ils arrivent après la relique éventuelle et avant le choix de la carte.

| Événement | Choix risqué | Choix prudent |
|---|---|---|
| Un inconnu à la porte | L'accueillir : un survivant gratuit, ou 30 % de risque qu'il soit mordu (abri −2 PV) | Fermer la porte |
| Des pillards | Les repousser : +6 ferraille, un défenseur perd 3 PV | Payer 8 ferraille |
| Le supermarché | Fouiller : 60 % +12 ferraille, sinon abri −2 PV | Rester à l'abri |
| Un message radio | Y aller : un survivant gratuit, −1 énergie demain | Ignorer |
| Un chien errant | L'adopter : un chien gratuit | Le chasser |
| Une caisse militaire | L'ouvrir : 50 % une amélioration gratuite, sinon une unité perd 4 PV | La laisser |
| Un mécanicien de passage | Payer 6 ferraille : toutes les unités récupèrent leurs PV | Refuser |
| Un blessé dans le fossé | Soigner : abri −1 PV, toutes les unités +3 PV | Passer son chemin |

## Les mutations de la horde

**Frénésie meurtrière** (v114) : dès la nuit 5, +10 % de PV et de dégâts pour tous les zombies, puis +10 % de plus chaque nuit (nuit 10 : +60 %, nuit 15 : +110 %, nuit 30 : +260 %). **Depuis la v188, elle touche de nouveau les dégâts** (décision d'Amine), sauf pour le Colosse (ses dégâts restent 10, +2 toutes les 10 nuits : avec la frénésie il raserait un mur d'un coup) : les fractions s'accumulent coup après coup pour chaque zombie (1 dégât à +50 % : un coup sur deux à 2), et l'explosion du Sapeur ne change pas. De la v131 à la v187, elle ne touchait que les PV (le tank mourait même soigné en nuit 15). **Curée** : une unité encerclée prend +1 dégât par autre zombie à son contact (+2 au plus, pas le Colosse). **Depuis la v132, les Tanks l'ignorent** ; depuis la v133, le plafond par coup (Agent anti-émeute 2, Sacs de sable 1) s'applique après tous les bonus de dégâts (en nuit 15, un tank soigné par la Doctoresse et l'Hôpital tombait à chaque fois). Avant : un tank qui attire la horde devait être soigné.

Toutes les 4 nuits (nuits 4, 8, 12…), la horde gagne une mutation tirée au hasard, permanente pour toute la partie. Elle est annoncée à l'aube, et le bandeau du haut prévient la veille (« mute à l'aube »). Le but : casser les défenses qui semblaient sûres (par exemple une armée de tireurs) sans ajouter de mécanique à gérer pour le joueur.

| Mutation | Effet |
|---|---|
| Peau épaisse | Les zombies ont +20 % de PV (cumulable) |
| Horde nombreuse | +20 % de zombies chaque nuit (cumulable) |
| Enragés | Les rôdeurs et les coureurs font +1 dégât par coup |
| Carapace | Les rôdeurs encaissent 1 dégât de moins par coup (sauf le feu et les explosions) |
| Régénération | Les zombies récupèrent 1 PV tous les 3 tours |
| Putréfaction | En mourant, un zombie éclabousse les unités autour de lui : 1 dégât |
| Pas pressés | Les zombies lents et très lents avancent plus vite |

## Les personnages

| Personnage | Deck de départ | Relique de départ |
|---|---|---|
| Le survivant | Barricade, Barricade, Épave, Tireur, Tireur, Bûcheron, Piège à loup, Conserves | aucune |
| La policière | Barricade, Clôture, Tireur, Tireur, Sniper, Policier, Projecteur, Conserves | Lunette de visée |
| Le fermier | Barricade, Barricade, Piège à loup, Piège à loup, Mine, Essence, Fosse à pieux, Chien | Manuel du trappeur |
| L’infirmière | Barricade, Épave, Tireur, Bûcheron, Infirmière, Conserves, Outils, Trousse de secours | Marmite de soupe |

## Les lieux

On choisit un lieu après le personnage. Chaque lieu change le départ et une règle.

| Lieu | Effet | Déblocage |
|---|---|---|
| La maison des bois | Ni bonus, ni malus | Dès le départ |
| La ferme | Rivière au nord : la horde arrive par 3 côtés. 2 barricades au départ | Record de 5 nuits |
| La station-service | 2 bonbonnes de gaz et 10 ferraille au départ, l'Essence est gratuite. Horde +15 % | Record de 8 nuits |
| Le centre commercial | Abri à 15 PV. Zombies +15 % de PV | Record de 12 nuits |

## La progression entre les parties

Sauvegardée dans le navigateur : meilleur record, total de nuits survécues, nombre de parties. Les parties du défi quotidien ne comptent pas.

- Personnages : la Policière à 8 nuits au total, le Fermier à 20, l'Infirmière à 35.
- Lieux : selon le record (voir ci-dessus).
- Les cartes se débloquent désormais dans la collection avec les points de survie (voir « La collection et les decks »).
- L'écran d'accueil indique le prochain déblocage ; l'écran de fin liste ce qui vient d'être débloqué.

## Les reliques

Une relique reste active toute la partie. On en choisit 1 parmi 3 toutes les 5 nuits : c'est rare et ça doit compter.

| Relique | Effet |
|---|---|
| Lunette de visée | Tes tireurs ont +1 portée |
| Manuel du trappeur | Tes pièges font +2 dégâts |
| Marmite de soupe | À chaque aube, l’abri récupère 1 PV |
| Grand sac à dos | Tu pioches 1 carte de plus chaque jour |
| Caisse de clous | Tes défenses ont +3 PV |
| Adrénaline | Tes unités au corps à corps font +1 dégât |
| Groupe électrogène | Plus de coupure de courant, clôtures à 2 dégâts |
| Aimant | +3 ferraille à chaque aube |

## La ferraille, le troc et les améliorations

- Chaque zombie éliminé rapporte 1 ferraille, le Colosse 15. Les prix sont élevés : il faut économiser plusieurs nuits pour un achat important.
- À chaque aube, le troc propose :

| Action | Coût | Effet |
|---|---|---|
| La boutique | 5 pour l’ouvrir | 5 objets absents du deck (8 / 14 / 22 / 30 selon la rareté, un exemplaire chacun) et des munitions anti-Colosse (20, 2 au plus). Change à chaque aube |
| Réparer l’abri | 15 | +3 PV à l’abri |
| Améliorer une carte | 25 (+15 par amélioration déjà faite) | Toutes tes cartes de ce type sont améliorées. Plus cher à chaque fois |
| Jeter une carte | 10 | Retire une carte de ton deck |

- Une amélioration vaut pour toutes les cartes de ce type, y compris celles déjà posées, pour toute la partie. Le nom prend un « + ». Elle coûte 25, puis 40, 55… : c'est un investissement rare. Effet selon la carte : +1 dégât (unités qui attaquent), +2 dégâts (pièges qui explosent ou blessent), +4 PV (défenses), +2 PV (soutien), +1 tour (fumigène, appât), +2 PV soignés (Conserves, Outils).

## Les événements

Chaque nuit après la première a 80 % de chances d'avoir un événement (20 % de nuits calmes).

| Événement | Effet |
|---|---|
| Nuit calme | Aucun effet |
| Brouillard | Portée des tireurs −1 |
| Pleine lune | +50 % de zombies |
| Pluie | L'essence ne brûle pas |
| Coupure de courant | Projecteurs et clôtures inactifs |
| Horde affamée | Les rôdeurs deviennent des coureurs |

## L'équilibrage

L'équilibrage est vérifié par simulation (`node tools/balance.js` ; l'ancien `tools/simulate.js`, décrit ci-dessous, a été retiré en v242). Un bot pose ses cartes en testant toutes les possibilités sur une nuit simulée, puis joue la vraie nuit avec un autre tirage aléatoire.

- Le bot joue le Survivant. À l'aube, il choisit comme un joueur : il teste chacune des 3 cartes sur la nuit suivante et garde la meilleure. Il prend une relique au hasard et dépense sa ferraille (réparer si l'abri est à 5 PV ou moins, sinon améliorer). Il joue jusqu'à la chute de l'abri. `HASARD=1 node tools/simulate.js` le fait choisir ses cartes au hasard.
- Cible : le bot tombe en moyenne vers la nuit 7-8, et environ 40 % des zombies arrivent au contact d'une unité ou de l'abri (la simulation affiche cette part).
- Résultat actuel (60 parties) : chute en moyenne à la nuit 4,1 ; 70 % des zombies arrivent au contact. Corrigé ensuite : avant, 22 des 24 trajets entraient dans l'abri par les 2 cases à gauche et à droite de la maison, donc deux murs solides suffisaient presque. Le bot place mieux qu'un débutant, mais Amine trouvait le jeu trop facile : la cible a été durcie.
- Les deux premières nuits sont volontairement plus faciles pour l'apprentissage.
- Un placement au hasard perd généralement dès la nuit 2 : le placement doit compter.

## La direction visuelle

- Vue de dessus, ambiance forêt la nuit, maison au toit rouge au centre.
- Le jour : carte lisible, emplacements visibles quand une carte est sélectionnée.
- **Plateau lumineux** (v157, inspiré d’une maquette d’Amine) : herbe claire en damier avec un léger relief par case, routes de terre beige bordées d’herbe, forêt de feuillus en relief (ombres, rochers, troncs couchés) qui projette son ombre sur le bord du terrain, fleurs et cailloux discrets loin du centre des cases pour ne pas gêner la lecture. Tout reste dessiné en code.
- **Terrains** (v158) : purement graphiques, sans effet sur les règles. Un terrain est tiré au hasard à chaque partie (le même pour tous au défi du jour) et gardé dans la sauvegarde : forêt, automne (feuillages roux, feuilles mortes), neige (sapins enneigés, traces de pas), désert (sable, cactus, route goudronnée), bitume (béton, épaves, blocs, fûts, gravats) et montagne (sapins, rochers, route de gravier). Les lucioles de nuit restent en forêt, automne et montagne.
- **Décors enrichis et relief** (v159) : bitume = immeubles en relief tout autour (façades avec étages et fenêtres vues depuis une caméra au-dessus de la maison, toits avec climatiseurs, ombre portée), trottoir avec lampadaires, passages piétons, et sur les cases marquages de parking, plaques d’égout, flaques, sacs poubelles ; désert = cactus debout et rochers de grès en relief, crânes, virevoltants ; forêt = champignons, flaques ; automne = citrouilles, bottes de foin ; neige = flaques gelées, congères, bonhomme de neige ; montagne = gros rochers parfois enneigés.
- **Contour du plateau** (v162, choix d’Amine parmi plusieurs maquettes) : une clôture basse fait le tour des cases, ouverte sur les 4 routes, pour montrer d’un coup d’œil que les zombies n’entrent que par là. Sa matière suit le terrain : piquets et lisses en bois avec portails ouverts (forêt, automne), grillage enneigé (neige), barbelés (désert), barrières de chantier et cônes (bitume), muret de pierres (montagne). Autour, un cadre en planches clouées en relief (épaisseur visible, ombre sur le plateau, planches en travers dans les coins) fait du terrain un plateau de jeu, dans l’esprit barricade. La nuit, une brume monte de la forêt et des paires d’yeux orange clignotent près des routes d’où viendront les zombies encore à venir. Décor seulement, sans effet sur les règles.
- **Lumière** (v158) : le jour, soleil chaud en haut à gauche, rayons qui filtrent et ombres de nuages qui glissent ; au crépuscule et à l’aube, lumière orangée rasante ; la nuit, plus sombre, teinte bleu lune et halos colorés (orange pour l’abri, le feu et les tirs, blanc-bleu pour les projecteurs, rouge pour la sirène). Allégé en Mode économie, immobile avec « réduire les animations ».
- La nuit : obscurité avec des sources de lumière (maison, projecteurs, flammes, tirs). Les zombies ont des yeux rouges lumineux pour rester visibles. **v299 (choix d’Amine)** : les zombies dessinés par l’artiste ont aussi des yeux lumineux, d’une couleur par famille (rouge : rôdeur, rampant, gonflé, blindé, sapeur ; bleu pâle : coureur ; jaune : chien ; vert : cracheur ; violet : hurleur ; orange : Colosse ; rose : Mère et Patient Zéro, plus gros pour les boss). Ils brillent à fond dans le noir et gardent 30 % de leur éclat dans la lumière ; chaque zombie cligne des yeux à son rythme.
- Retours visuels : traînées de balles, éclairs de tir, coups de hache, explosions, taches de sang qui restent au sol, tremblement d'écran quand la maison est touchée.
- Unités sur un cercle de couleur selon leur rôle : bois (défense), jaune (tireur), rouge-orangé (corps à corps), bleu (soutien), rouge (piège), violet clair (objet).

## Le défi quotidien

Refait en v151 (décision d’Amine) : une seule manche, on gagne ou on perd, avec un score.

- Chaque jour, tout le monde a le même défi (graine tirée de la date, `Z.dailyPlan`) : personnage, lieu, événement de nuit, 0 ou 1 mutation, et **la horde du jour**.
- **La horde** : 3 à 5 types de zombies tirés au sort, parfois un boss (35 %). Elle a la force d’une **nuit 20** (frénésie : PV et dégâts ×2,6), mais son effectif vaut la moitié d’une vraie nuit 20 (`Z.DAILY.scale` = 0,5) parce qu’on n’a que 8 cartes. La horde est affichée avant le tirage.
- **Le tirage** : 8 fois, 1 carte à garder parmi 3, dans toute la collection (même les cartes pas encore débloquées). Les 3 cartes de chaque tirage sont les mêmes pour tout le monde. Une carte proposée ne revient pas dans les tirages suivants.
- **La nuit** : les 8 cartes sont en main, énergie illimitée, limite d’unités relevée à 8, survivants posés au niveau 4 (comme vers la nuit 20). Pas d’aube : la fin de la nuit termine le défi.
- **Score** : 10 par zombie tué ; en cas de victoire, +1000 et +100 par PV d’abri restant. Le meilleur score du jour est gardé dans le navigateur (`abri-defi`).
- Rejouable à volonté ; ne compte pas pour les déblocages ni les statistiques.
- Réglage (v151) : avec le joueur automatique, ~20 % de victoires ; Amine devrait gagner plus souvent.
- Plus tard : certains jours (le dimanche ?), **jouer la horde** contre une défense tirée au sort.
- Pas encore de classement en ligne : il faudra un serveur (ou les classements Steam).

## La révélation progressive (v129)

Comme dans *Balatro*, les systèmes avancés tournent dès le départ, mais leur affichage attend que le joueur les rencontre (souvenir dans `abri-meta.hints`) :

- **Première partie** : « Jouer » lance directement la partie (Survivant, Maison des bois, deck de départ, sans Mutation), sans écran de préparation. Le bouton « Collection et decks » n'apparaît qu'après la 1ʳᵉ partie, avec un badge « Nouveau ! » jusqu'à la première visite.
- **Factions** : pictogramme de faction sur les cartes, compteurs en haut de l'écran, section Factions du panneau et résumé du deck cachés jusqu'au premier bonus de faction (bulle « Bonus de faction »).
- **Niveaux** : la fiche d'une unité n'annonce pas le prochain niveau avant le premier niveau gagné ; l'écran de ce premier niveau explique le principe.
- **Évolutions** : déjà secrètes, révélées à la découverte.
- Option **« Tout afficher dès le départ »** pour les habitués (et pour le test navigateur).

## La démo publique (v153)

Version gratuite sur une page itch.io publique (plus tard : démo Steam pour le Next Fest), pour donner envie et récolter des listes de souhaits. Le jeu complet reste sur une page itch.io privée pour les amis testeurs.

- Un seul code : `DEMO_BUILD` (src/game.js) passe à vrai seulement dans la copie envoyée sur la page de la démo (`.github/workflows/itch.yml`). « ?demo » dans l'adresse l'active pour essayer. Règles dans le moteur : `Z.setDemo`, `Z.demoOk`.
- Envoi (v456) : itch.io refuse les zip de plus de 1000 fichiers ; la copie envoyée regroupe donc les sons en deux paquets (`tools/paquet-sons.js`, `SONS_PAQUET` dans `src/audio.js`). Le site GitHub garde les fichiers séparés.
- **10 nuits**, jusqu'au Colosse : après la nuit 10, écran « Fin de la démo » (score, points, cartes offertes, ce que contient le jeu complet, bouton liste de souhaits Steam dès que `STEAM_URL` est rempli).
- Ouvert : le Survivant et la Policière, la Maison des bois et la Ferme, les cartes communes et rares (collection, aube, troc, boutique, cartes offertes), reliques, événements, succès.
- Fermé (cadenas « Dans le jeu complet ») : la Station-service et le Centre commercial, le Fermier et l'Infirmière, les cartes épiques et légendaires et les chefs de faction. Les nuits 11 à 30, la victoire, les Mutations et le mode infini n'existent pas dans la démo. Le défi du jour reste visible sur l'accueil, avec un cadenas (décision d'Amine : montrer qu'il existe).
- Mode test gardé (décision d'Amine, pour faire tester l'équilibrage), mais limité aux nuits 1 à 10 et aux cartes de la démo. La version complète garde le mode test sans limite.

## Le style artiste (v193)

Les illustrations de l’artiste remplacent les images actuelles petit à petit, sans casser le jeu.

- Chaque image livrée va dans `assets/art/<cards|sprites|relics|ui>/`, **avec le même nom de fichier** que l’image qu’elle remplace (`assets/cards_cartoon/`, `assets/sprites_cartoon/`, `assets/relics/`, `assets/ui/`). Puis `node tools/art-liste.js` met à jour `assets/art/liste.json` et signale les noms qui ne remplacent rien. Le test moteur vérifie que la liste est à jour.
- Options → case « Images de l’artiste (essai) » : bascule tout de suite d’un style à l’autre (cartes, sprites du plateau, reliques, fonds, cadre et dos des cartes, logo, maison fortifiée). Une image pas encore livrée garde l’image actuelle.
- Depuis la v246, plus de case : le style artiste est toujours actif. On peut tester le dépôt sans attendre GitHub Pages sur https://raw.githack.com/champion-game/dernier-abri/main/index.html. `assets/art/` n’est pas envoyé sur itch.io (démo et jeu complet) : les joueurs gardent le style actuel.
- **v194 : premier lot** : les 150 cartes et les 12 zombies (illustrations portrait, découpées des planches de l’artiste) et le nouveau cadre portrait (`assets/art/ui/cadre.webp`, 1024 × 1536, fenêtre et extérieur rendus transparents). Avec ce cadre, `html.artx` change la mise en page de la carte (`src/style.css`, fin du fichier) : illustration dans la fenêtre, coût dans la gemme du haut, dégâts dans la gemme rouge, PV dans la noire, nom et texte sur le parchemin. Les planches sont en basse définition (~300 × 550 par carte) : v195 les agrandit ×4 avec `tools/upscale.py` (Real-ESRGAN, à partir des planches d’origine), puis les ramène à 720 px de large (WebP qualité 72, ~150 Ko par carte). Demander quand même les fichiers d’origine en haute définition, et le cadre avec sa transparence.
- **v231 : illustrations améliorées (184 images) et noms des bandes** : les 150 cartes, les 12 zombies et les 22 reliques de la commande « Barricard_illustrations.xlsx » (cartes et zombies en WebP 600 × 750, qualité 72 ; reliques 192 px, fond transparent). Avec « Images de l'artiste », les cartes prennent un nom adapté à leur illustration et à leur bande (Cirque, Survivalistes, Couvent, Fête foraine, Scouts, Rodéo, Casse, Lotissement, Secours) : table `ARTN` à la fin de `src/game-artx.js`, traduite dans `src/lang-en.js` ; le style actuel garde les anciens noms. Les zombies et les reliques gardent leur nom. Les textes de règles n'ont pas changé (certains citent encore l'ancien métier). Livrées en plus : 16 illustrations d'une bande « Cheminots » qui n'existe pas dans le jeu (gardées hors du jeu, idée pour une 10ᵉ bande). v233 (choix d'Amine : ni bande sur les côtés ni zoom) : dans le style artiste, la carte est plus haute (rapport 100/166 au lieu de 1086/1448) ; le cadre est étiré seulement au niveau de la fenêtre (`border-image`, bords unis), la fenêtre passe au format 0,8 des illustrations, qui s'affichent entières ; coût et parchemin gardent leur taille. Dans la main, les cartes sont un peu plus étroites pour garder la même hauteur.
- **v275 : noms des cartes unifiés** : les noms des bandes (ancienne table `ARTN` de `src/game-artx.js`, appliquée par-dessus le moteur) sont maintenant les vrais noms des cartes dans `src/engine.js` (150 cartes). La table est supprimée. Les textes qui citaient les anciens noms (tutoriel, événements, descriptions d’évolutions, bonus de faction, astuces de chargement) sont corrigés, en français et en anglais.
- **v289** : les effets de la fenêtre (liseré, teinte, particules, reflet du cadre) suivent la fenêtre carrée (plus de trace de l’arche) ; le coût en hexagone (pièges) et en losange (objets, réactions) a les mêmes filets et le même relief que le rond et le carré.
- **v290** : les cartes de la main affichent aussi leur texte (plus gros, lisible une fois agrandies) ; l’emblème de faction en filigrane est centré dans le parchemin, derrière le texte (il était tombé en bas de la carte avec le cadre carré).
- **v288 (choix d’Amine)** : retour au cadre à fenêtre carrée (`cadre-noir.webp`, teinté selon le rôle : `cadre-noir-<type>.webp`) ; les illustrations du 3ᵉ lot sont maintenant carrées (640 × 640) et entièrement visibles. Le nom s’écrit en crème sur le bandeau coloré, le texte sur le parchemin. Les éditions spéciales reprennent leurs cadres carrés (or, acier, sang, holo, glace). Le cadre en arche (`cadre-barricard.webp`) n’est plus utilisé.
- **v286** : la couleur du cadre suit le rôle de la carte, comme le fond des illustrations : DPS orange (tireurs et corps à corps qui frappent), Tank rouge, soutien et soin vert (Sœur Pistole, Frère Carillon…).
- **v285 : cadre aux couleurs du type** (demande d’Amine) : le noir du cadre des cartes prend la couleur de leur type, la même que le fond des illustrations (orange tireurs, rouge corps à corps, vert soutien, gris-bleu défenses, bleu postes, brun pièges, violet objets, rose réactions ; images `assets/art/ui/cadre-barricard-<type>.webp`). La rareté ne teinte plus le cadre (elle reste indiquée par le losange) ; les éditions spéciales et les zombies gardent leur cadre.
- **v284 : les dernières illustrations deviennent des cartes (demande d’Amine)** : Grillage électrifié (nouvelle image) ; **Professeur Hertz** (soutien, 2 énergie, Bricoleurs : tous les 3 tours, étourdit 1 tour les zombies à 2 cases, pas les boss) ; **Le Survolté** se fait maintenant avec Professeur Volts + Professeur Hertz ; **Fumée rouge** (piège, 2 énergie, Trappeurs : les zombies autour s’attaquent entre eux pendant 3 actions) ; **Obus anti-Colosse V2** (réaction, 2 énergie, avec un boss sur la carte : les boss prennent le double de dégâts jusqu’à l’aube) ; **Chien rieur** (corps à corps, 2 énergie, Fermiers : attire à 2 cases, 2 morsures de 1) ; le Chien Bandana devient **Chien moqueur** ; évolution **Les Chiens farceurs** (Chien moqueur + Chien rieur : Tank 12 PV, attire à 3 cases, 2 morsures de 3 ; image faite des deux chiens côte à côte) ; **Mutation génétique** (objet, 3 énergie : l’unité ne peut pas tomber et fait le double de dégâts jusqu’à l’aube, puis elle est détruite).
- **v283 : 3ᵉ lot d’illustrations et refonte des cartes (validée par Amine, fiche par fiche)** :
  - 139 nouvelles illustrations (zip `carte.zip`, release `images-1`) remplacent celles des cartes existantes ; les images carrées sont recadrées au format du cadre (592 × 654).
  - **23 cartes retirées du jeu** (pas reprises par l’artiste) : Petit Lance-Pierre, La Poursuite, Sœur Fournée, Novice à roulettes, La Bibliothécaire, Livreur de pizza, Gaz lacrymo, Le Prophète, Le Maître artificier, Hibou-Curieux, Chien sauveteur, Sac à dos, Carillon de boîtes, Œil-de-Nuit, L’Équarrisseur, La Kermesse, La Bande à vélo, Renarde-Rusée, Rosa du Quai 9, Gros Charbon, Le Butoir, Retard en gare, Rempart de conteneurs. Militaires et Pyromanes n’ont plus de chef. Les sauvegardes et decks qui les contenaient les perdent sans planter. L’Express de minuit se fait maintenant avec Fourgon + Rempart du 7 h 12.
  - **Renommées** : Miss Deux-Colts → Miss One-Colt ; Sœur Lanterne → L’Infirmière.
  - **Valeurs changées** : L’Ananas 10 dégâts ; Tir de couverture 20 ; Molotov 10 (et brûlure 4 tours) ; Bombardement 15 ; Raid aérien 16 dégâts pour 2 énergie ; Rafistolage rend tous les PV ; Klaxon de détresse : recul de 3 cases (arrêté par une défense) ; Orage : 3 tours ; Terre brûlée : 4 énergie, tous les zombies meurent, les boss tombent à 20 % de leurs PV ; Tessons : 2 dégâts par tour pendant 3 tours ; Nid de pie : +2 portée ; Trousseau : une seule fois par partie ; Vos billets ! : 0 énergie ; Fumée verte : zombies « désorientés ».
  - **Nouvelles cartes** : Rangers d’Acier (corps à corps, 2 énergie, 6 PV, 3 dégâts et recul, Communauté) ; Skateur à clé (Tank, 3 énergie, 12 PV, 1 dégât, répare 1 PV à une défense voisine, Bricoleurs) ; La Rubanière (soin, 2 énergie, +2 PV à un voisin tous les 2 tours, Soignants) ; Wagonnet à pieux (défense en bois, 2 énergie, 10 PV, 1 dégât à qui le frappe, Cheminots) ; Le Marabout (soin, 3 énergie, 1 PV à 2 cases tous les 2 tours, et les unités à 2 cases perdent 1 PV de moins par coup, Soignants) ; Le Saute-Viaduc (tireur, 2 énergie, 2 dégâts portée 3, Cheminots) ; deux équipements de corps à corps : La Lame punk (+2 dégâts) et Le Ronin (exécute un zombie ordinaire toutes les 4 attaques).
  - **Nouvelles évolutions ✦** (images en double) : Miss Two-Colts (Miss One-Colt + La Barmaid : 2 tirs de 2, portée 3) ; La Reine des fauves (La Dompteuse + Madame Pompon : Tank depuis la v356, 6 dégâts et étourdit, 14 PV) ; Le Géant du ring (L’Hercule + Videur : Tank 22 PV, 3 dégâts, recul 2) ; Le Gladiateur punk (Videur + Clown de rodéo : Tank 16 PV, perd au plus 3 PV par coup, 3 dégâts et recul) ; Le Survolté (Professeur Volts + Grillage électrifié : arc sur 3 zombies, 2 dégâts, sans courant) ; Le Bal des épouvantails (Monsieur Paille + Clown de rodéo : Tank 16 PV, attire à 3 cases, 3 dégâts et recul) ; Le Grand Final forain (Baril surprise + Brasero : bloque, 12 PV, 2 dégâts et feu autour à chaque tour) ; Le Convoi des secours (Mastodonte + Calibre 50 : Tank 30 PV, 3 tirs de 2) ; Le Roi du pogo (Rangers d’Acier + Clown de rodéo : Tank depuis la v356, 4 dégâts à tous les zombies autour et recul, 14 PV).
  - En attendant leurs sprites, les nouvelles cartes empruntent celui d’une carte proche (`ra` dans `drawUnitInner`). Valeurs à confirmer par Amine en jouant.
- **v276 : matières des murs, enclos, tireurs perchés** (idées 1, 2 et 6 retenues par Amine) :
  - **Matières** (`WALL_MAT`, `engine.js`) : **Bois** (Planches clouées, Pieux taillés, Barrière de piste, Pneus peints) prend feu au contact d’un zombie en feu, d’une flaque en feu ou du Brasero forain : 3 tours à −1 PV par tour, il enflamme les zombies qui le frappent, puis le feu passe aux murs en bois voisins ; une seule fois par nuit et par mur, jamais sous la pluie ; l’Orage et l’aube l’éteignent ; les réparations du bois font +1. **Métal** (Vieille guimbarde, Mur de portières, Grille cadenassée, Porte de chambre forte, Fourgon de fer, Butoir, Rempart de conteneurs, Voiture-fortin, Express de minuit, Grillage électrifié) : un Grillage électrifié alimenté électrise tous les murs de métal reliés à lui (de proche en proche) ; un zombie qui les frappe prend les dégâts du grillage. La pluie renforce le courant (+1). **Pierre** (Mur de sacs, Cages à cailloux, Bunker de jardin) : ne brûle pas, ne conduit pas, un Sapeur ne lui fait que 5 dégâts (plus son souffle de 3 autour). Le Brasero forain n’a pas de matière.
  - **Enclos** : les cases que la horde ne peut pas atteindre depuis les routes sans casser un mur (pas de passage en diagonale entre deux murs) ; teintées de vert le jour ; les unités qui s’y trouvent perdent 1 PV de moins par coup (au moins 1), cumulable avec le Boyau.
  - **Grimpe** : 16 tireurs légers (`PERCH_SHOOTERS` : Miss One-Colt, La Biathlète, Arbalète de camp, Petit Lance-Pierre, Lanceuse de couteaux, Écureuil-Vif, Hibou-Curieux, Papy Ball-trap, La Barmaid, L’Œil des secours, Œil-de-Nuit, Renarde-Rusée, Akela, Rosa du Quai 9, L’Hirondelle des wagons, La Veuve du Tunnel) montent sur un mur simple (`PERCH_WALLS` : murs sans effet propre ; pas le Grillage, les Pneus, le Bunker, le Brasero, le Butoir ni les évolutions) quand on les pose ou les déplace dessus : +1 portée ; les coups au contact frappent le mur (les crachats visent le tireur) ; si le mur tombe, le tireur chute (2 dégâts) et reste sur la case. Déplacé, rappelé ou tombé, le tireur laisse le mur en place. Les mitrailleuses, tourelles, lance-flammes, mortier et Bazooka ne grimpent pas.
- **v196 : refonte de l’interface** d’après la maquette d’Amine (`html.artx` seulement, fin de `src/style.css`) : panneaux en encre sombre usée, titre en bandeau sombre avec un trait rouge, boutons en parchemin à texte noir, bouton principal rouge sang, onglets sombres (le choisi en rouge), interrupteurs rouges dans les Options, étiquette « Jour » en parchemin, fiche de nuit et main sans feutre vert. Police des titres et boutons : Oswald. Mêmes écrans et mêmes options qu’avant.
- **v248 : polices homogènes** (option C choisie par Amine) : Special Elite pour les titres et les documents, Oswald pour les boutons, onglets et chiffres (y compris sur les cartes et la carte de jeu), Atkinson pour le texte.
- **v197 : écran de jeu** d’après la 2e maquette : téléphone en hauteur, grande étiquette « JOUR n » en parchemin à gauche de la fiche de nuit ; piste des nuits en cases sombres (nuit rouge en rouge, nuit en cours en parchemin) ; pastilles en parchemin ; énergie en cases jaunes dans une barre sombre ; bouton Annuler sombre à bord vert. Boutons en métal usé (acier brossé, rayures, rouille, rivets ; principal en tôle peinte rouge écaillée ; onglets et icônes en métal sombre). Le bouton « Affronter la nuit » reste sous la main sur téléphone (à côté, la main serait trop serrée à 390 px).
- **v198 :** métal uniforme (plus de taches de rouille sur les bords des boutons, rayures discrètes, plus de marbrures dans les fonds) ; cadres (panneaux, fiche de nuit, main) à bordure de métal sombre régulière, avec un rivet à chaque coin.
- **v199 : relief** : tôle bosselée éclairée (bruit éclairé en SVG, mélangé en incrustation pour garder la couleur), biseaux, rivets, texte gravé, boutons épais qui s’enfoncent, onglets en touches de métal, champs creusés ; plus aucune rouille, rayure ni trace sur les cadres. « Affronter la nuit » reprend le panneau de la maquette : tôle rouge cabossée, cadre de métal noir à boulons, texte crème cerné de noir, mains de zombies qui montent du bas (dessinées en SVG).
- **v200 : refonte de l’écran de jeu** (maquettes validées par Amine, `html.artx` seulement) :
  - **cadre de carte d’Amine** (`assets/art/ui/cadre.webp`) : coût dans le rond du haut, nom (police condensée) dans le bandeau du haut, texte sur le parchemin, dégâts dans le rond rouge, PV dans le rond blanc ;
  - **plateau d’Amine** (`assets/art/ui/plateau.webp`, 9 × 9 cases + palissade) dessiné comme sol : les 9 × 9 dalles sont les cases jouables, la palissade couvre l’anneau d’où arrivent les zombies ; sprites, noms et bonus des unités inchangés (`src/game-artx.js`) ;
  - **PC (dès 1000 × 600)** : bandeau d’Amine en haut (`assets/art/ui/bandeau.webp`) avec l’étiquette du jour, les icônes et l’abri ; à gauche la fiche de nuit, la piste, les pastilles et les onglets Pioche / Horde / Journal ; au centre le plateau ; à droite la fiche de l’unité touchée et la **grande carte au survol de la souris**, puis « Affronter la nuit » ; en bas la main, avec la défausse à gauche et la pioche à droite ;
  - **téléphone** : bandeau en fond du haut, « Affronter la nuit » carré à droite de la fiche (à côté de la main, les cartes seraient trop petites) ;
  - étiquette du jour : « Nuit rouge dans N » ; cadres en métal fin et foncé ; bouton de vitesse en acier lisible.
- **v201 :** retour au **cadre de carte cartoon** (choix d’Amine) avec les illustrations de l’artiste ; son cadre est gardé dans `assets/art/ui/cadre-amine.webp` (le style artiste s’active désormais avec `plateau.webp`). PC : le plateau prend toute la hauteur de l’écran ; à gauche la fiche de nuit (sans jetons de horde, déjà dans l’onglet Horde), les onglets, puis la défausse et la pioche ; à droite le jour, les icônes, l’abri, la fiche d’unité, la main (3 cartes par rangée) et « Affronter la nuit » ; les deux colonnes ont la même hauteur ; la grande carte au survol s’affiche à gauche de la main, sur le bord du plateau. Le halo des cartes de la main n’apparaît que sur la carte survolée ou choisie.
- **v202 : fonds et logo d’Amine** (`assets/art/ui/fond.webp`, `fond-portrait2.webp`, `barricard.webp`, même nom que les images remplacées) : l’accueil prend toujours ce fond (plus de tirage parmi les anciens) et le nouveau logo ; le même fond, assombri, est derrière l’interface en partie (le bandeau n’est plus utilisé). Accueil animé sur ce décor : feu de camp qui vacille, lanternes, soleil couchant qui pulse (`#axglow`, `src/game-artx.js`), avec les braises, la brume, le logo qui se balance et le bouton qui luit de la v174 ; la lune et les étoiles de l’ancien fond sont retirées.
- **v203 : PC, panneau de droite** : en haut le jour, les icônes et l’abri, puis la fiche d’unité ; en dessous la **carte survolée en grand, sinon la carte choisie** (la fiche d’unité se cache pendant le survol pour lui laisser la place) ; la main en bas du panneau, puis « Affronter la nuit ».
- **v204 : PC** : le plateau garde sa taille maximale (limitée par la hauteur) ; sur grand écran, les deux panneaux prennent toute la largeur restante ; la main est en éventail (cartes à environ un tiers de la largeur du panneau, qui se chevauchent ; la carte survolée ou choisie passe devant) ; plus de cadre autour du plateau.
- **v205** : bouton gris (secondaire) dans le même format que le rouge (tôle bosselée, rivets, épaisseur), en gris sombre. PC : panneau gauche en 3 blocs séparés (nuit et piste ; onglets Pioche / Horde / Journal en vrais intercalaires ; défausse et pioche), avec le fond visible entre eux, le premier bloc aligné sur le panneau « Abri » ; liste du deck en étiquettes de parchemin crème (police des cartes) ; bordure en métal fin ; l’image du plateau est visible en entier (palissade, miradors) derrière le canvas (`#axPlat`), les cases sont un peu plus petites pour qu’elle tienne dans la hauteur.
- **v206 : nuit (PC)** : la palissade s’assombrit en bleu nuit et un brouillard qui dérive couvre tout le contour du plateau (coins compris) en débordant du cadre ; une bande de brume dense noie la limite entre les cases et la palissade ; fondu à l’entrée et à la sortie de la nuit, immobile en Mode économie (`#axFog`, `#axSeam`).
- **v207 : nuit (PC), retour au système de la v195** (demande d’Amine) : plus de brouillard ajouté ; la tombée de la nuit, les nappes de brume du bord et l’aube qui balaie de gauche à droite sont ceux du jeu (canvas), et la partie de l’image du plateau qui dépasse du canvas reçoit exactement le même voile, à la même intensité (`#axNight`, boucle dans `game-artx.js`).
- **v208 : nuit (PC)** : les nappes claires de l’anneau du bord (qui dessinaient un carré) sont retirées dans le style artiste ; à la place, une brume générée (`assets/art/ui/brume.webp`, sans raccord) couvre la limite entre les cases et la palissade et déborde un peu, en deux couches qui dérivent ; son opacité suit la nuit (même rythme que le voile). Immobile en Mode économie.
- **v209 : nuit (PC), animations de la v195 sans bord visible** : la brume générée de la v208 est retirée ; les nappes du bord (ringFog), les bandes de brume qui dérivent (drawFog), le clair de lune et le soleil de l’aube sont dessinés avec les mêmes formules sur un canvas qui déborde du plateau (`#axFx`, `game-artx.js`), donc ils continuent sur la palissade ; le canvas du jeu ne les dessine plus dans ce mode.
- **v210 : éclairage du plateau (PC)** : l’éclairage du jeu (soleil, ombre, rayons, ombres de nuages, crépuscule) est peint sur l’image entière du plateau (`#axPc`), à pleine force sur les 9 × 9 cases jouables puis estompé jusqu’au bord de l’image (plus de carré de jour) ; la teinte bleue et le voile de la nuit et de l’aube y sont appliqués partout de la même façon. Le canvas du jeu a un sol transparent dans ce mode et ne dessine plus cet éclairage.
- **v211 : cadre en acier du plateau (PC)** : double liseré d’acier serré autour du plateau (`#axFrame`) ; l’image, la brume et le canvas sont coupés net sur ce cadre ; le canvas du jeu déborde jusqu’au cadre (marge `PADU` dans `game-draw.js`, 0 hors style artiste), donc la nuit, les lumières, la lune et l’aube sont calculées d’un seul bloc, sans coupure ; `getBoundingClientRect` du canvas renvoie toujours les 11 × 11 cases (clics et animations inchangés) ; la lumière du jour est pleine jusqu’au cadre.
- **v212** : dans le style artiste, les cartes reprennent leurs illustrations cartoon (choix d’Amine) ; les illustrations de l’artiste restent dans `assets/art/cards/`, inutilisées pour l’instant.
- **v215 : pack « maquette » d’Amine** (fin de `src/style.css`, `html.artx` seulement) : panneaux, colonnes, fiche et main en noir charbon à bord gris usé ; boutons secondaires, onglets et boutons icônes en tuiles charbon (l’onglet choisi en rouge) ; boutons principaux et « Affronter la nuit » en tôle rouge sang tachée (droite, mains de zombies conservées) ; étiquette du jour, fiches, pastilles en parchemin aux bords brûlés ; cases d’énergie jaunes à bord sombre. Images générées par `tools/ui_pack2.py` (`assets/art/ui/pack2/css/`, 250 Ko, découpe 9 cases avec `border-image`, états survol / appuyé / inactif). Voir `docs/PACK_GRAPHIQUE.md`.
- **v216 : nouvelle disposition de l’écran de jeu** (maquettes validées par Amine, `html.artx` seulement ; `#ax3` dans `game-artx.js`, fin de `src/style.css`) :
  - **ordinateur** : à gauche le **ciel du jour** (`ciel-jour/nuit/rouge.webp` : « Jour n » et la phrase du jour en haut à gauche, tampon du boss ou de la nuit rouge en encre, sans fond), la piste des nuits, le camp (icônes et chiffres, sans titre), puis **Deck** (dos noir au symbole biohazard), **Réserve** et **Défausse** dans trois formes séparées, et les onglets Pioche / Horde / Journal (la horde n’a plus de panneau à elle) ; au centre le **plateau d’Amine** le plus grand possible (`plateau.webp`, ses 9 × 9 cases calées sur celles du jeu) et le **bac en bois** en bas (`bac-fond.webp` derrière les cartes, `bac-avant.webp` devant : il cache le bas des cartes ; la carte choisie sort du bac) ; plateau et bac passent devant les colonnes s’ils les touchent ; à droite le logo et les icônes centrés sur l’**abri** (`abri.webp`), la grande carte survolée, l’énergie et « Affronter la nuit » (`btn-nuit.webp`) ;
  - **téléphone en hauteur** : ciel et abri en haut, icônes sous l’abri, camp, piste, plateau sur toute la largeur, description de la carte, Deck / Réserve / Défausse et le bouton, puis le bac ;
  - **décor du fond** selon le moment (`decor-jour/nuit/rouge.webp`) : jour pendant la préparation, nuit pendant l’attaque, rouge pour les nuits rouges et les boss ;
  - **formes** : panneau noir (`panneau-noir.webp`), bouton et bac en découpe 9 cases (les coins et les poteaux gardent leur forme) ; ombre nette en bas à droite et léger halo noir derrière chaque forme ; les cartes cartoon ne changent pas ;
  - le téléphone tourné garde la disposition précédente.
- **v217 : nouveau plateau et nouveau bac d’Amine** (une seule image découpée en couches) :
  - plateau : le sol (`plateau-herbe.webp`, cases 107 × 103,33 px à partir de (80, 81)) est peint par le canvas, coupé sur le bord extérieur du cadre ; le cadre (`plateau-bord.webp`) passe devant le canvas et reçoit la même nuit (teinte bleue et voile, même aube) : plus de démarcation à la tombée de la nuit ; les zombies arrivent par les ouvertures des routes ; l’ancien rendu PC (v205 à v211) est coupé dans cette disposition ;
  - bac : fond (`bac2-fond.webp`, découpe 9 cases), cartes, puis planche de devant (`bac2-avant.webp`) qui cache le bas des cartes ; même largeur que le plateau, juste dessous ;
  - abri en panneau noir, texte crème ;
  - ordinateur en plein écran : les colonnes prennent toute la largeur restante et grossissent avec la hauteur de l’écran (zoom jusqu’à × 1,6) ;
  - onglets en formes pleines, Réserve et Deck jamais transparents ;
  - nouveaux noms de fichiers : le téléphone gardait l’ancien `plateau.webp` en mémoire.
- **v218 : découpage du plateau refait au pixel près** : le cadre (`plateau-cadre.webp`) contient le bois, les équerres en fer avec leur forme exacte et les bouts de route des ouvertures ; le canvas est masqué par la forme du plateau (plus de taches de lumière dans les ouvertures ni de bande sombre au bord). Abri : nouvelle image d’Amine (`abri-fort.webp`, panneau noir large).
- **v219-v220 : nouvelles illustrations et cadres de l'artiste** : 150 illustrations carrées (découpées des planches d'Amine, une par carte ; Orage, Talkie-walkie, Réparation express et Frappe au napalm reprennent en attendant une image proche) remplacent toutes les anciennes dans `assets/art/cards/` (les anciens zombies de l'artiste sont retirés : les zombies gardent l'image cartoon). Les cartes du style artiste les affichent de nouveau (fin de la règle v212). **Cadres** (`assets/art/ui/cadre-*.webp`) : toutes les cartes ont le cadre noir ; les éditions spéciales ont le leur (Dorée = or, Blindée = acier, Ensanglantée = sang, Holographique = holo, Fantôme = glace), à la place du liseré coloré. Nom en capitales sur le bandeau du cadre, texte et stats sur le parchemin, plus de losange de rareté.
- **v221 : les formes de la maquette partout** (menus et écrans du style artiste) : panneaux en panneau noir, titres en capitales crème soulignés de rouge ; boutons principaux en tôle rouge (`btn-rouge.webp`, le bouton de la nuit sans les silhouettes) ; boutons secondaires, onglets et icônes en panneau noir (onglet choisi : trait rouge en haut) ; ombre nette et léger halo noir ; accueil sans panneau ; pied des écrans à défilement sans plaque de métal. Champs, menus déroulants et petites étiquettes restent en papier.
- **v250 : boutons rouges et décor en hauteur** : tous les boutons principaux reprennent le style de « Jouer » (panneau noir rougi, halo de braise, sans la respiration réservée à « Jouer ») ; `btn-rouge.webp` ne sert plus. Sur téléphone en hauteur, le décor de la partie (jour, nuit, nuit rouge) couvre tout l’écran, recadré au centre et assombri.
- **v251 : bouton « Affronter la nuit »** : même style que « Jouer » (panneau noir rougi, halo de braise), avec à gauche du texte le sticker de trois zombies rouges cernés de noir fourni par Amine (`assets/art/ui/zombies-nuit.webp`), à l’intérieur du bouton ; il disparaît pendant la nuit (bouton de vitesse).
- **v252 : police du bouton de la nuit** : « Affronter la nuit » s’écrit en Creepster (police d’horreur, `assets/fonts/creepster.woff2`), seule exception aux trois polices ; le bouton de vitesse, pendant la nuit, garde Oswald.
- **v253 : le bouton de la nuit appelle** : quand plus aucune carte de la main n’est jouable (ou plus d’énergie), « Affronter la nuit » respire comme « Jouer » (il grossit un peu, son fond rouge s’éclaire et un halo de braise s’élargit) ; halo fixe en Mode économie.
- **v274 : plateau vivant** (affichage seulement, aucune règle ne change ; maquette validée par Amine) : à la pose, trait de lumière, fissures au sol, les survivants voisins sautent et se tournent vers la nouvelle venue ; au toucher, chaque pièce réagit (vapeur du cuisinier, ✚ du soigneur, fumée du tireur, chien qui sautille, éclats d’un mur, fumée et poussière de l’abri) ; le plateau garde les traces des nuits : chemins piétinés là où la horde passe et taches de sang (parfois une traînée vers la forêt), conservées dans la sauvegarde. Les petites éclaboussures s’effacent à l’aube.
- **v230 : plateau d’Amine avec la forêt** (`plateau-foret.webp`, 1314 × 1093 px, cases de 89 × 85,33 px à partir de (256, 169)) : l’image entière est sous le canvas (`#axBord`, qui reçoit la même nuit que le canvas) ; le canvas (11 × 11 cases) se fond sur ses bords, sa ligne de forêt est visible ; la brume du bord entoure tout le plateau. Dans la forêt, `#axFar` montre les zombies qui arrivent (lus dans `G.pending`, 6 tours à l’avance) : silhouettes sombres aux yeux rouges qui marchent du cadre vers leur route. Les cases sont plus petites qu’avant sur téléphone (environ 24 px au lieu de 36). `plateau-herbe.webp` et `plateau-cadre.webp` ne servent plus.
- **v239 : téléphone (portrait et paysage) : plateau à palissade sans forêt** (choix d’Amine) : `plateau-herbe.webp` (1122 × 1059 px, cases de 107 × 103,33 px à partir de (80, 81)) remplit le cadre et le canvas (11 × 11 cases) est coupé sur le bord de la palissade (`html.axpal`). Les cases passent de 25,6 à 34,4 px en portrait (29,5 à 34,4 en paysage) ; on ne voit plus les zombies arriver de loin (`#axFar` masqué). Le PC garde la forêt.
- **v292 : plateau à routes en croix** (choix d’Amine) : `plateau-herbe.webp` (1254 × 1254 px, cadre métal compris, cases de 87,2 × 90,4 px à partir de (235, 214)) : grille 9 × 9 avec deux routes en croix et la maison au croisement, sur téléphone **et sur PC** (`html.axpal` partout). Les routes sont du décor (les zombies ne les suivent pas). Les cases sont un peu plus petites sur téléphone à cause du cadre. **v293** : les zombies qui arrivent (`#axFar`, yeux rouges) se revoient dans les buissons entre le cadre et la palissade, au bout des routes, sur PC et téléphone. **v294 : continuité** : la silhouette finit sa marche sur la case d'entrée où le zombie apparaît, et le canvas n'est plus coupé sur la grille 9 × 9 (l'anneau extérieur, peint avec la même image, est visible) : le vrai zombie part de là où la silhouette s'arrête.
- **v296 : téléphone en portrait : plateau à palissade sans forêt** (choix d’Amine) : `plateau-mur.webp` (1254 × 1254 px, fond transparent, cases de 120,2 × 116,1 px à partir de (88, 104)) ; la palissade couvre l’anneau d’où arrivent les zombies, plus de cadre de buissons, le canvas (11 × 11 cases) prend toute la largeur (`html.axmur`) : cases d’environ 34 px au lieu de 26. Le canvas (et donc sa lumière de jour, de soir et de nuit) est découpé sur les 9 × 9 cases et les bouts des routes (`axMurMask`, v297) ; la palissade est celle de l’image dessous. **v298 : aussi en paysage sur téléphone** (tout ce qui n’est pas la disposition PC, `html.felton`) ; le PC garde `plateau-herbe.webp`.
- Quand le style artiste sera validé : il deviendra le style par défaut, puis les anciennes images seront retirées (ou gardées en option « classique », au choix d’Amine).
- **Ordinateur, main à droite (v467, validé par Amine)** : le bac en bois et la main passent dans la colonne de droite, juste au-dessus de « Affronter la nuit » ; les cartes y sont rangées en grille de 3, entièrement visibles (essai de cartes superposées refusé). Le plateau prend toute la hauteur de l’écran (+13 % de côté en 1280 × 800, +31 % en 1920 × 1080). La grande carte ne s’affiche qu’au survol, à gauche de la colonne, par-dessus le bord du plateau. Téléphone inchangé.
- **Téléphone tourné (v237, choix d’Amine)** : le style artiste garde le plateau encadré (forêt + cadre en bois) à gauche sur toute la hauteur ; à droite, le ciel du jour, l’abri et les icônes, la piste, la main dans le bac en bois, l’énergie, puis Deck / Réserve / Défausse, le camp et « Affronter la nuit ». La hauteur de l’encoche et de la barre du bas est retirée (plein écran). En portrait, le bac ne dépasse plus 52 % de la largeur du plateau (téléphones allongés).
- **v245 : accueil d’après le modèle d’Amine** (`axTitleHtml` dans `game-artx.js`, fin de `src/style.css`, `html.artx` seulement) : fonds `assets/art/ui/accueil.webp` (PC) et `accueil-portrait.webp` (téléphone), un plateau de figurines sur une table de nuit ; PC : logo, phrase entre deux filets dorés, gros bouton « Jouer » (« Continuer · Jour N » et « Nouvelle partie » s’il y a une sauvegarde), « Collection et decks » et « Défi du jour » en grands boutons avec icône, record et prochain déblocage en texte simple, barre du bas (Règles, Bestiaire, Stats, Succès, Crédits), engrenage des Options en haut à droite ; téléphone : logo dans le ciel, menu sous le plateau, barre de 4 icônes. Tous les boutons sur le panneau noir ; « Jouer » en panneau noir rougi avec lueur de braise et reflet. Animations : entrée au premier affichage (logo qui tombe, boutons qui glissent), halo de la lanterne, étoiles, brume devant la forêt, lucioles, décor qui suit la souris sur PC ; coupées en Mode économie. Crédits et Mode test passent dans les Options (ouvertes depuis l’accueil).
- **v246 : le style artiste devient le style officiel** (pour tout le monde, site et itch.io ; plus de case dans les Options). La liste des images artiste est dans `src/art-liste.js`, connue dès le lancement. Les 427 anciennes images remplacées par une version artiste sont supprimées (images : 68 Mo → 48 Mo) ; celles sans version artiste restent. Les menus ouverts depuis l’accueil gardent son décor, assombri. Accueil : halo de la lanterne plus fort, « Jouer » qui respire avec un simple halo, menu remonté sur téléphone (juste sous les cartes de l’image).

## Le mode test (v130)

Bouton « Mode test » sur l'accueil, pour essayer cartes et nuits : on choisit la nuit de départ (1 à 60), Survivant et Maison des bois, deck de départ, énergie illimitée (99 par jour), 999 ferraille, toutes les cartes proposées à l'aube et au troc. Pendant le jour, « + Carte (test) » ouvre la liste de toutes les cartes (avec recherche) pour en mettre n'importe laquelle en main (8 au plus). Rien n'est enregistré : ni record, ni points, ni succès, ni bulles vues, ni sauvegarde de partie ; la partie en cours normale reste intacte.

**Progression simulée** (v134, cochée par défaut) : en partant de la nuit N, on reçoit 1 relique au hasard par nuit rouge passée (nuits 5, 10…), la horde a sa mutation instable (dès la nuit 6), et chaque survivant posé arrive avec N/6 niveaux (offensifs d'abord s'il attaque). Sans elle, une nuit 15 en test est bien plus dure qu'en vraie partie.

## Le tutoriel

**Tutoriel guidé (v163, revu en v164 avec Amine)** : la toute première partie (et « Rejouer la première nuit guidée » dans les règles) suit 4 journées guidées, puis la nuit rouge sans aide. Une bulle dit quoi faire, la carte à toucher et les cases visées brillent ; pendant ces 4 jours, seule l’action demandée est possible et seules les cases qui brillent l’acceptent (le plan reste intact). Les cartes de construction s’utilisent en entier (4 cases). Un lien « Passer le tutoriel » dans la bulle rend la partie normale. Depuis la v190, une main dessinée montre chaque geste : elle glisse de la carte (ou de l’unité à déplacer) vers la case visée le long d’un pointillé doré, puis la touche ; à l’étape de la nuit, elle tapote « Affronter la nuit ».

Idée : la maison devient un fortin à une seule porte, au nord. La horde arrive par les 4 routes et fait le tour jusqu’à la porte.

| Jour | Ce que fait le joueur | Ce qu’il apprend |
|---|---|---|
| 1 | Bûcheron au nord de la maison ; Barricade sur 4 cases : ouest, est et sud de la maison, et devant le Bûcheron | DPS au corps à corps, murs ; les zombies doivent frapper le Bûcheron (blessé à chaque fois) |
| 2 | Trousse de secours sur le Bûcheron ; Bûcheron décalé à gauche, barricade de devant déplacée à droite de la porte ; Policier dans la porte | soin, déplacement gratuit, Tank (provocation, recul), bonus du DPS à côté d’un Tank |
| 3 | **v452** : Chien moqueur posé devant L’Hercule, ils évoluent en **Le Grand Numéro ✦** ; Casque et plaques sur lui ; Miss One-Colt juste derrière lui | évolution (combo de cartes), équipement, DPS à distance à couvert |
| 4 | Barricade de droite avancée (elle protège le Tireur) ; Tireur décalé à droite ; Infirmière derrière le Policier | Soin, Escouade (annonce « Escouade ! ») |
| 5 | **v452** : Flaque d’essence guidée sur 4 cases devant le Grand Numéro, puis jour libre (l’énergie de L’Ananas est gardée ; **v455** : aussi la nuit, où les autres réactions ne peuvent pas la prendre et où L’Ananas attend que le guide la demande ; elle arrive en main même si le joueur a jeté les siennes) ; la nuit, dès qu’un zombie marche dans l’essence, le guide fait lancer L’Ananas sur la flaque (Boule de feu + Embrasement) | combo d’éléments, réaction de nuit, jouer seul |

```
Jour 4 (M maison, # barricade) :
. . P # .
. B I T .
. # M # .
. . # . .
```

- **v452 (demande d’Amine, 20/12/2026)** : le tuto montre un combo de cartes (évolution, jour 3) et un combo d’éléments (essence + grenade, nuit 5), et doit donner envie de chercher les siens : au jour 3 « Il existe d’autres évolutions : à toi de trouver quelles cartes vont ensemble », et à la dernière aube « 15 autres évolutions et bien d’autres combos se cachent dans tes cartes… retrouve tes découvertes dans le carnet ». Les Ronces de fer sont retirées du tuto. La nuit ne s’arrête pas pendant le guide de L’Ananas : la bulle reste affichée tant que L’Ananas est en main et que la flaque n’a pas brûlé.
- Le deck du tutoriel est le deck de départ plus Trousse de secours, Policier, Flaque d’essence (Barbelés avant la v452) et Matériel lourd. Chaque jour, la main a le nombre normal de cartes : les cartes du jour y remplacent des cartes au hasard. À l’aube des nuits 1 à 3, la carte conseillée (Policier, Tireur, Infirmière) fait partie des 3 propositions et brille, avec une phrase qui explique la nuit passée.
- Règles du moteur (`Z.tutoOn`) : nuits 1 à 4 calmes, par les 4 routes, horde fixe (2, 3, 3, puis 4 Rôdeurs) ; nuit 5 = vraie nuit rouge, sans événement. Pas d’événement de l’aube pendant le tutoriel, et pas de trait « +PV » pour les survivants (le Bûcheron doit être blessé la nuit 1).
- Simulation (100 parties) : Bûcheron blessé la nuit 1 à chaque fois, une unité du tutoriel tombe dans 3 % des parties, escouade formée dans 98 %, maison tombée à la nuit rouge dans 2 %. Le Matériel lourd est au jour 3 (et non 4) : sans lui, le Policier avancé mourait 1 fois sur 5. Un test du moteur vérifie ce scénario sur 40 parties.
- Hors tutoriel aussi, la première escouade formée dans une partie est annoncée en grand (« Escouade ! +1 dégât (ou +1 soin) »).

## Le son

- Tous les sons sont générés en code (Web Audio, `src/audio.js`) : tirs différents selon l'arme, coups au corps à corps, morsures, coups sur l'abri, explosions, grognements, mort d'un survivant, carillon de l'aube, mutation.
- Ambiance de nuit : vent et grondement sourd dont le volume suit l'obscurité.
- Un bouton en haut coupe ou remet le son (choix mémorisé).
- Plus tard : remplacer par des sons d'un pack libre de droits si besoin.

## Le style graphique

**Face des cartes (v44)** : le cadre vide en métal rouillé généré par Amine (`assets/cards/frame.webp`, rivets, barbelés, fenêtre noire en haut, parchemin en bas) sert de gabarit unique. L'illustration de chaque carte se pose dans la fenêtre ; le jeu « imprime » à l'encre sur le parchemin (mode multiply, pour prendre la texture du papier) le nom en police machine à écrire, le texte d'effet, une ligne de pictogrammes monochromes (faction, rôle) avec le type, l'attaque (ou le soin) à gauche et les PV dans une goutte de sang à droite. Le coût est une pièce de métal patinée sur le coin de l'illustration ; la rareté, un petit losange sourd entre l'illustration et le parchemin. Pas d'emoji ni de couleurs vives sur la carte. **Effet qui sort du cadre (v42)** : chaque illustration a une version détourée (`<identifiant>_pop.webp`, fond transparent, faite automatiquement avec un outil de détourage) ; le personnage déborde par le haut et les côtés du cadre, jamais sur le parchemin. Réservé aux cartes très puissantes : les chefs légendaires et les évolutions secrètes. Sur toutes les illustrations, le personnage regarde le joueur (il « casse le 4ᵉ mur »). Dans la main, une version réduite sans le texte d'effet ; sur ordinateur, la carte survolée ou choisie s'affiche en grand à gauche.

**Illustrations des cartes (en test)** : une image par carte, générée par IA, **sans aucun texte ni cadre**, au format portrait 3:4 (768 × 1024), déposée dans `assets/cards/<identifiant>.webp`. Le jeu écrit lui-même le nom, le coût, les stats, la rareté, la faction et le rôle par-dessus, ce qui garde les mises à jour et la traduction faciles. Dans `src/game.js`, `ART_FILES` liste les cartes qui ont leur image, et `ART_TEST` applique une seule image à toutes les cartes pour essayer le rendu. Sans image, la carte garde son icône. À déclarer sur Steam (contenu généré par IA).


- Tout est dessiné en code, dans un seul style : contour sombre autour de chaque forme, ombre portée, ombrage, petits détails (sang, rouille, coutures), palette sombre et désaturée.
- Survivants : une silhouette commune vue de dessus, habillée selon le métier (tenue, couvre-chef, arme, accessoire) avec une couleur de peau variable.
- Zombies : une silhouette commune, chaque type a sa taille, sa peau, ses vêtements et un détail reconnaissable (casque du blindé, pustules du gonflé, os du Colosse…).
- Décision : un pack Kenney a été essayé puis retiré (style trop « cartoon »). Aucun pack du marché ne couvre 16 survivants, 9 zombies, défenses, pièges et décors dans un même style. Pour la sortie Steam, un artiste pourra tout redessiner en partant de ce style.

## Les cartes spéciales (v181)

Des versions rares des unités, à collectionner (comme les cartes dorées de Hearthstone). Une carte spéciale est une carte à part dans la collection, rangée juste après sa carte normale (Boucher, Boucher Dorée…). Elle reste cachée tant qu’elle n’est pas gagnée. Seules les unités (tireurs, corps à corps, soutien) en ont.

| Édition | Effet | Cartes | Comment l’obtenir |
|---|---|---|---|
| Dorée | +1 dégât | unités qui attaquent | 500 zombies tués par ce type de carte, toutes parties confondues |
| Blindée | +50 % de PV | toutes les unités | une unité de ce type survit 20 nuits d’affilée sur le terrain (une blessure remet le compte à zéro) |
| Ensanglantée | récupère 1 PV par zombie tué (2 pour le Boucher, qui s’ajoute à son effet) | unités qui attaquent | 20 passages en convalescence, toutes parties confondues (la nuit de la défaite ne compte pas) |
| Fantôme | ne compte pas dans la limite d’unités (1 au plus depuis la v354, 2 avant : jugée trop forte) | toutes les unités | tirage en fin de partie |
| Holographique | +1 ferraille par zombie tué | unités qui attaquent | tirage en fin de partie |

- **Tirage en fin de partie** : 1 % de chance par nuit survécue (30 % pour une victoire), sur une unité jouée pendant la partie, Fantôme ou Holographique au hasard. Garantie après 10 parties sans tirage gagnant. La carte tirée prend la place d’une des 3 cartes de l’écran de récompense (v183) : elle fait partie du choix.
- **Deck** : 1 exemplaire d’une carte spéciale, une seule spéciale par carte (Boucher Dorée ou Boucher Fantôme, pas les deux), 5 spéciales au plus. Elle compte dans la limite d’exemplaires de sa carte (rare ×2 : 1 Boucher Dorée + 1 Boucher).
- **En partie** : posée, l’unité garde son édition (pion avec halo ou anneau). Fusion et évolution gardent l’édition ; quand l’unité tombe, la carte spéciale revient dans la défausse. Pas de spéciales ni de progression en défi du jour, en démo et en mode test (les spéciales y redeviennent des cartes normales).
- Technique : la carte s’écrit `type~éd` (`butch~dor`, `arm`, `fan`, `holo`, `sang`) ; ces cartes existent dans `Z.U` sans apparaître dans les listes. Sur le terrain, l’unité garde son type et porte `u.ed`. Sauvegarde : `META.eds` (gagnées), `META.edp` (progression), `META.edMiss`.

## L'historique des décisions

- Premier concept « Blackout » (garder une ville alimentée en électricité) : abandonné, jugé pas assez intéressant.
- Le thème de survie zombie a été retenu.
- Une version en cartes et icônes a été jugée trop abstraite : passage à une carte visuelle avec une nuit animée en temps réel, en gardant les cartes pour la construction le jour.
- Le développement se fait à 100 % avec Claude Code.
- Deck de départ réduit à 8 cartes par personnage : avec 40 cartes, un deck complet dès le départ rendrait les parties toutes pareilles.
- La carte choisie à l'aube arrive d'office dans la main du lendemain (demande d'Amine).
- Une seule monnaie (la ferraille) pour le troc : plusieurs ressources seraient trop lourdes sur petit écran.
- Trajets variés et contournement des murs : avant, deux murs à gauche et à droite de la maison bloquaient presque toute la horde.
- Survivants nommés, avec trait et mort définitive : identité du jeu pour Steam (on s'attache, on raconte ses parties).
- Énergie (4 par jour, cartes à 0-3) à la place de « 2 cartes par jour », main conservée d'un jour à l'autre et déplacement d'une unité par jour (Amine : 2 cartes ne laissaient pas de vraie stratégie).
- 8 factions avec un Chef légendaire, à la place des 6 familles.
- Collection permanente et decks construits avant la partie (Amine : plus de stratégie de deck). Deck de 30 cartes au maximum plutôt que 40, pour que la stratégie ne se dilue pas.
- Réactions de nuit, familles et choix de la nuit (rejouabilité et décisions). PV des zombies −25 % (Amine : trop dur), puis +25 % et choix de la nuit rendu rare (1 aube sur 4).
- Amine teste lui-même l'équilibrage ; la simulation n'est plus lancée à chaque changement.
- PV des zombies doublés une seconde fois (Amine était invincible à la nuit 15). Le bot tombe alors vers la nuit 4 : il joue nettement moins bien qu'Amine, la simulation sert surtout à comparer.
- Zombies deux fois plus coriaces mais 40 % moins nombreux (Amine : « les zombies meurent avant d'atteindre mes unités »). Avant, seuls 26 % arrivaient au contact.
- Mutations de la horde toutes les 4 nuits plutôt qu'une gestion de nourriture ou de munitions (demande d'Amine : garder le jeu fun et simple). Elles répondent au problème de l'« armée de tireurs » invincible dès la nuit 5.
- Passage en survie sans fin (demande d'Amine : le jeu finissait trop vite et était trop facile). Ferraille plus rare à dépenser (prix ×2 à ×3), améliorations plus chères à chaque fois, reliques toutes les 5 nuits, rareté des cartes.

- Fusion ×3, évolutions secrètes et niveaux par victimes (demande d'Amine, inspirés des jeux à succès du genre), plus un retour visuel plus fort. Les mutations restent permanentes et cumulatives.
- Premier lot d'illustrations intégré (v44) : 77 cartes, 10 cartes de zombies (bestiaire), nouveau cadre ; sprites générés inutilisables (texte et fond incrustés), le plateau reste dessiné en code.
- Toutes les cartes illustrées (v45) : les 26 manquantes viennent d’un collage (basse résolution, à refaire une par une avant Steam). Premiers sprites vus du dessus (`assets/sprites/<id>.webp`, fond transparent, tournés vers la droite) : Tireur, Barricade, Piège à loup, Rôdeur. Un sprite remplace le dessin en code dès que son image est chargée, sinon le dessin en code reste.
- Sprites (v46) : 75 sprites branchés depuis une planche ChatGPT (basse résolution, environ 120 px chacun). Deux familles : vus du dessus (tournés vers la cible) et vus de 3/4 face caméra (restent droits, se retournent gauche/droite). Les murs se posent en travers de la route, les objets et pièges ne bougent pas. Restent dessinés en code : fen, sht, xbow, mg, molo, kid, swat, hunter, doc, chief_police, axe, monk, riot, k9, pitch, amb, orderly, mech, lead, carp, Chien infecté, Sapeur, Colosse.
- Netteté (v50) : les 31 illustrations en basse résolution (collage et planche des héros) sont agrandies ×4 avec Real-ESRGAN (`tools/upscale.py`), qui reconstruit les détails au lieu de flouter. À refaire en vraie pleine résolution avant Steam si possible.
- Style cartoon (v51-v52) : 98 cartes et 9 zombies cartoon dans `assets/cards_cartoon/`, activables par le bouton « Style des cartes » de l’écran d’accueil (mémorisé sur l’appareil). Les cartes sans image cartoon gardent l’illustration réaliste.
- Sprites cartoon (v53) : 94 sprites vus strictement du dessus (`assets/sprites_cartoon/`), personnages et zombies tournés vers le bas dans l’image, le jeu les fait pivoter vers leur cible. Ils suivent le bouton « Style graphique » de l’accueil ; les sprites manquants (épave, porte, brasero, fortin) gardent la version réaliste.
- Inventaire (v54) : 7 cartes cartoon manquantes comblées avec des images en trop (Fortin, Tourelle automatique, Traqueur, Brasero, Dynamite, Piège à ours, Colosse) et sprite du Fortin. Les images cartoon inutilisées sont rangées dans `assets/extras/` (cartes, sprites, tuiles de sol) pour de futures mises à jour ; le jeu ne les charge pas.
- Cadre usé d'Amine adopté pour toutes les cartes, écriture et symboles à l'encre pour se fondre dans le parchemin (demande d'Amine).
- Cartes au design complet façon Hearthstone, écriture intégrée à la carte (demande d'Amine).
- Portée en losange et portées longues à 4, nouveau zombie Sapeur qui fait sauter les murs (demande d'Amine).
- Rôles Tank / Soin / DPS avec provocation à 3 cases et escouades, remparts redessinés (demande d'Amine).
- Zombies qui calculent leur chemin (contourner ou casser au plus faible), murs voisins fusionnés en remparts, Fortin = Épave + Bunker (demande d'Amine).
- Cartes de construction réutilisables dans la journée puis défaussées le soir, glisser-déposer des cartes, plus aucune portée illimitée (demande d'Amine).
- Carte 9 × 9, murs tracés en ligne (1 énergie par case en plus), portées réduites ; le jeu vise d'abord Steam (PC), en restant jouable sur téléphone (demande d'Amine).
- Zombies ordinaires +20 % de PV (le Colosse non : il était déjà la cause des défaites), munitions anti-Colosse au troc, compte à rebours, Lance-roquettes (demande d'Amine : début trop facile, mort systématique au Colosse).
- Pause en pleine nuit réservée à la nuit du Colosse (2 vagues), avec déplacements libres pendant la pause (demande d'Amine). **Retiré en v434** (voir « Nuits de boss sans pause »).
- Le deck est fermé pendant la partie : plus aucune carte ajoutée (l'aube propose 3 cartes de sa propre pioche pour la main du lendemain, plus d'achat de carte au troc, la Nuit de pillage et les événements donnent de la ferraille, des soins ou un survivant). Héritage relevé à 100 victimes (demande d'Amine).
- Très grosses nuits en 3 vagues avec pause, alliances entre factions, murs reliés, héritage des survivants tombés (demande d'Amine).
- Solidarité entre voisins de même faction, riposte et renfort du corps à corps, combattants pour les Soignants, les Bricoleurs et la Communauté (Amine : des factions ne pouvaient pas se défendre, le corps à corps était injouable).
- Frénésie meurtrière dès la nuit 8 et fusions à plusieurs étoiles (demande d'Amine : difficulté toujours croissante, mais le joueur garde une chance dans les longues parties).
- **La 3D devient la seule version du jeu (v394, décision d’Amine, 11/12/2026)** : personnages, zombies, défenses, postes et pièges en 3D pour tout le monde ; le Mode économie garde les dessins en attendant des images 3D préparées à l’avance. Des 10 essais de la v383, 9 sont gardés ; les Nappes de feu en 3D sont abandonnées (trop coûteuses, les flammes dessinées restent).

## Les questions ouvertes

- Prochaines étapes déjà proposées : lieux (ferme, station-service, centre commercial), déblocages entre les parties, niveaux de difficulté, défi quotidien, succès Steam, tutoriel, journal de fin de partie, expéditions, survivants qui demandent asile, choix entre deux nuits, synergies visibles.

- Lieux différents d'une partie à l'autre (ferme, station-service, centre commercial) ?
- Le nom définitif du jeu.

**v56**
- Équilibrage : tous les DPS à distance gagnent +1 de portée, tous les DPS au corps à corps +2 dégâts par coup (textes des cartes mis à jour).
- Cartes (v58) : faction et rôle imprimés à l’encre en bas de la carte, entre les dégâts et les PV, à côté du type ; le rôle est en couleur (bleu = tank, vert = soin, rouge = DPS). Visibles aussi sur les petites cartes de la main.
- Cartes (v249) : les dégâts sont dans une bulle ronde couleur laiton (épée en filigrane), le soin dans une bulle verte ; les PV d’un tank sont dans un bouclier bleu acier au lieu de la goutte rouge, pour le reconnaître d’un coup d’œil.
- Cartes (v267, option B d’Amine) : plus de pastille faction / rôle en bas de la carte ; un seul filigrane discret dans le parchemin : l’emblème de la bande, avec le pictogramme du rôle en petit dans son coin (le rôle seul pour une carte sans bande).
- Collection et éditeur de deck : recherche par nom ou texte, tri (type, coût, rareté, nom, faction), filtre par faction, et dans la collection filtre débloquées / à débloquer.
- Murs construits (v57) : dessinés en code avec leur propre matériau (bois, sacs de sable, pneus, béton rayé, tôle, acier, épave rouillée). Des murs voisins se raccordent automatiquement par une section continue (moitié du matériau de chacun), avec des poteaux aux extrémités et aux angles ; un mur seul est un tronçon en travers de la route.

**v59** : la nuit s'affiche plus lentement (un tour dure 650 ms au lieu de 430 ms à vitesse ×1). Purement visuel, les règles et l'équilibrage ne changent pas ; les vitesses ×2 et plus restent disponibles.

**v60 : la construction compte**
- Les zombies sortent de la forêt uniquement par les 4 routes (milieu de chaque bord). Le reste du bord est la forêt : ils ne peuvent pas y marcher. Une ligne de 3 murs juste devant une route la ferme vraiment : les zombies doivent la casser. Placer ses murs devient un choix tactique (quelles routes fermer, lesquelles laisser en couloir de tir). Les lieux à côtés limités et les nuits « d'un seul côté » n'utilisent que les routes concernées.
- Constructions à tracer (v61 : barricade, épave, clôture, sacs de sable, pneus, barrières, mur modulaire, barbelés) : une carte donne 4 cases pour la journée, pour le prix de la carte. On les pose comme on veut, une par une ou d’un glissé en ligne, tant qu’il en reste. La carte part à la défausse quand ses 4 cases sont posées, ou le soir. Plusieurs exemplaires de la même carte additionnent leurs cases. Les autres pièges restent en main la journée et se reposent à leur prix normal.
- Ambiance de nuit : musique de nuit (v192, nappe générée en code en secours), hiboux, loups au loin, grognements de zombies et craquements de branches, au hasard ; le volume suit l'obscurité (sons générés en code).

**v62** : constructions à tracer = Barricade, Clôture électrique, Sacs de sable, Pneus, Barrage de police, Mur modulaire, Barbelés (l'Épave n'est plus traçable : elle se pose à l'unité et se fond quand même dans les remparts). Toutes sont dessinées en code, jamais en sprite, quel que soit le style graphique, pour que les tracés se raccordent de façon cohérente : la clôture électrique devient un matériau de rempart (poteaux, 3 fils, étincelles si le courant passe) ; les barbelés voisins se relient en une ligne continue de rouleaux avec piquets aux bouts et aux angles.

**v63 : équilibrage**
- Objectif : tir ≈ 1 dégât par tour et par énergie, corps à corps ≈ 2.
- Chiens : Chien 2 × 2 dégâts, coût 2 ; Chien policier 2 × 1 + étourdit, coût 1 ; Meute 4 × 2, coût 3 ; Brigade canine 2 × 3.
- Tireurs : Tireur et Tourelle bricolée 2 dégâts/tour ; Chasseur et Garde champêtre 2 dégâts à chaque tour ; Arbalète 2 × 2 zombies à chaque tour, coût 3 ; Sniper 5 dégâts tous les 2 tours ; Mitrailleuse s'enraye 1 tour sur 4.
- Construction : Barricade, Sacs de sable et Clôture coûtent 2 ; Épave coûte 2 ; Pneus, Barrage et Mur modulaire donnent 3 cases par carte (4 pour les autres) ; Barbelés restent à 1.
- Zombies : +50 % de PV, intégrés aux PV de base (v64, plus de bonus séparé) : Rôdeur 17, Coureur 12, Gonflé 45, Chien zombie 6, Rampant 12, Cracheur 17, Blindé 29, Hurleur 23, Sapeur 18 ; Colosse inchangé (112).

**v65**
- Le Colosse : 58 PV au lieu de 112 (deux munitions anti-Colosse suffisent à l'abattre).
- Frénésie meurtrière : à partir de la nuit 4, chaque nuit ajoute +10 % de PV et de dégâts à tous les zombies (+10 % nuit 4, +20 % nuit 5… +60 % nuit 9). Elle n'est plus liée aux mutations.
- Plus de choix de la nuit à affronter : la nuit suivante est toujours imposée.

**v66 : les combos se construisent, la horde suit**
- Principe : pas de plafond aux combos. Le joueur doit pouvoir suivre la montée des zombies en construisant ses combos au fil des nuits, sans la dépasser trop tôt.
- Les bonus de dégâts (faction, solidarité, voisins, niveaux, étoiles, traits…) comptent une fois par attaque : pour une unité à plusieurs tirs ou morsures, ils sont répartis entre les coups.
- Paliers de faction à 4, 6 et 8 unités (au lieu de 3 et 5). Nouveau palier 3 : +1 dégât pour toute la faction. Un Chef donne toujours +1 palier (jusqu'au palier 3).
- Solidarité sans limite : +1 par voisin de la même faction (au lieu de +2 au maximum).
- Frénésie meurtrière multiplicative : dès la nuit 4, PV et dégâts des zombies ×1,08 par nuit, cumulatif (+17 % nuit 5, +71 % nuit 10, +152 % nuit 15, +270 % nuit 20).

**v67 : équilibrage V1 (survie infinie honnête)**
- Principe : aucune nuit impossible, aucun multiplicateur exponentiel. La difficulté vient du nombre de zombies, de leur variété, des mutations, des événements, de la pression sur plusieurs routes et des brèches. Pas de plafond aux combos, pas d'adaptation cachée au build du joueur.
- Frénésie meurtrière supprimée.
- PV des zombies : PV de base jusqu'à la nuit 3, puis +8 % des PV de base par nuit (additif, arrondi au-dessus). Rôdeur : 17 → 27 (nuit 10) → 41 (20) → 81 (50).
- Dégâts des zombies : +1 toutes les 20 nuits.
- Nombre de zombies après la nuit 10 : croissance doublée (Rôdeur +1,2 par nuit…). Nuit de pression toutes les 5 nuits : +25 % de zombies.
- Mutations toutes les 5 nuits, au hasard, cumulables : Peau épaisse +15 % PV, Horde nombreuse +15 % de zombies, Enragés +1 dégât, Carapace −1 dégât subi (max −3), Régénération +1 PV/3 tours par cumul, Putréfaction +1 dégât par cumul, Pas pressés (jusqu'à 1 case par tour).
- Brèche : quand un zombie blesse l'abri, tous les autres avancent aussitôt d'une case (une fois par tour).
- L'événement de la nuit est connu dès le matin (déjà le cas).
- Niveaux : 20 kills, puis 25, 30, 35… de plus, sans plafond. Fusion : +120 % des PV de base par étoile (au lieu de +100 %).
- Solidarité : +1 dégât par paire de voisins de la même faction.
- Zones limitées : Fusil à pompe 4 zombies max, Lance-flammes lourd 6 max, Frappe aérienne 10 dégâts en rayon 2 autour de la case visée.
- Mitrailleuse 2 × 3, s'enraye 1 tour sur 3. Chien policier : seule la 1ʳᵉ morsure du tour étourdit. Une seule réparation par case et par tour.
- Constructions : Barricade 7, Sacs 6, Barrage 7, Épave 14, Bunker 16, Porte 18, Fortin 32 PV.
- Colosse : 58 PV à la nuit 10, puis +8 % de ses PV par nuit (88 à la nuit 20). Munition : 15 + 25 % de ses PV max.
- Communauté palier 2 : la 1ʳᵉ carte de chaque jour coûte 1 énergie de moins (au lieu de +1 énergie par jour).

**v68** : 5 énergie par jour au lieu de 4.

**v69 : remparts sans partage des PV**
- Chaque mur garde ses PV : le mur que le zombie frappe encaisse le coup (avant, le mur le plus solide du rempart encaissait tout, donc tous les murs baissaient ensemble et tombaient d'un coup).
- Bonus de liaison : chaque mur gagne +1 PV max par mur voisin relié, jusqu'à +3. Le bonus s'ajoute à la pose et se perd quand un voisin tombe.
- Sapeur : 15 dégâts au mur frappé, le surplus passe aux murs reliés les plus proches.
- Une barre de vie par mur ; l'usure et les brèches se dessinent mur par mur. Les zombies visent toujours le point le plus faible (calcul de chemin inchangé).

**v70** : mise à jour automatique. `version.txt` contient le numéro de la dernière version ; au lancement, si la page chargée est plus ancienne (cache de GitHub Pages ou du téléphone), le jeu se recharge avec une adresse neuve qui contourne les caches (une seule tentative par version).

**v71** : un zombie repoussé (Policier, Klaxon…) n'est plus projeté dans la forêt : contre la lisière, il reste sur place (bug trouvé par les nouveaux tests automatiques, `node tools/test.js`).

**v72** : portée de toutes les unités qui tirent réduite de 1 (Tireur 2, Sniper 4, Mortier 4, Fusil à pompe 1, Médecin de garde, L’Ingénieur et Le Maire au contact…), car le début était trop facile.

**v73** : la stratégie passe avant la quantité.
- **Limite d’unités** : au plus 5 unités sur le terrain (tireurs, corps à corps, soutien, chefs, évolutions), +1 toutes les 10 nuits. Murs et pièges sont illimités. Une pose qui déclenche une fusion ou une évolution reste permise à la limite.
- **Rappel** : le jour, une unité peut être rappelée dans la réserve. Elle garde ses PV, niveaux, étoiles et trait, ne compte plus dans la limite et se repose gratuitement quand on veut.
- **Déplacement libre** : le jour, tout ce qui est posé (unités, murs, pièges) se déplace sans limite. Les murs recalculent leur bonus de liaison.
- **Factions** : paliers à 2, 3 et 5 unités (avant 4, 6, 8). Seules les unités comptent, pas les murs ni les pièges. Palier 3 (équipe complète) : +1 dégât et +2 PV pour toute la faction. Alliances dès 2 unités dans chaque faction.
- **Frénésie meurtrière douce** : moins de zombies en plus chaque nuit (croissance divisée par 2), mais dès la nuit 4 leurs PV montent de 12 % des PV de base par nuit (avant 8 %) et leurs dégâts de +1 toutes les 10 nuits (avant 20). Croissance linéaire, jamais exponentielle. Affichée dans la barre « Cette nuit ».

**v74** : un zombie encore dans la forêt (anneau extérieur) ne peut être ni ciblé ni blessé, par rien (tirs, explosions, réactions, munitions). Il faut qu’il entre sur la carte. Les Cracheurs ne crachent pas depuis la forêt.

**v75** : à l’aube, la carte à prendre en main est choisie uniquement dans la pioche (plus dans la défausse).

**v76** : 33 nouvelles cartes de logistique, toutes illustrées avec les images cartoon de réserve (`assets/extras`). Pas de nouvelle unité : elles attendent leurs sprites.
- **Équipements** (objets posés sur une unité, ils y restent même rappelée ; **v378 : la carte suit son porteur** (sauf la Mutation génétique) : elle ne va pas à la défausse, et y revient quand l’unité quitte le plateau (tombée, remplacée, absorbée par une fusion ou une évolution) ; une pose gratuite n’ajoute pas de carte ; un seul exemplaire de chaque par unité ; icône sur l’unité) : Matériel lourd (+4 PV, Tank bloque 1 coup sur 2), Jumelles (tireur : +1 portée, +1 dégât au-delà de 2 cases), Bandages (+1 PV par kill), Sacoche de soins (soigne 1 PV à un voisin tous les 2 tours), Lampe torche (ignore le Brouillard, +1 dégât sur un zombie intact), Pilules (survit une fois par nuit avec 4 PV), Sac à dos (+1 ferraille par kill de la nuit), Ruban adhésif (unité fusionnée : +1 dégât par étoile), Clés du dépôt (l’unité ne compte plus dans la limite).
- **Postes de soutien** (nouveau type, hors limite d’unités, effet non cumulable : une unité profite d’un seul poste de chaque sorte) : Poste de secours (1 PV tous les 4 tours aux unités voisines), Caisse de munitions (+1 dégât aux tireurs voisins), Mirador (+1 portée aux tireurs voisins), Tranchée (−1 dégât reçu par les unités voisines), Pompe à eau (soin complet à l’aube des voisines), Projecteur de chantier (+1 dégât sur les zombies à 2 cases), Établi (répare les défenses voisines).
- **Défenses** : Palissade (à tracer, 6 PV, pieux : 1 dégât au zombie qui frappe), Grille métallique (10 PV, se répare), Gabions (12 PV, un Sapeur ne lui fait que 5 dégâts).
- **Pièges** : Tronc oscillant (5 dégâts et recul de 2, 3 fois par nuit), Fosse piégée (tue le 1ᵉʳ zombie ordinaire, puis ralentit), Verre brisé (saignement 3 tours), Boîtes de conserve (alerte : +1 dégât aux tireurs 3 tours), Éboulement (6 dégâts en zone).
- **Objets** : Ravitaillement (+6 ferraille), Largage (pioche 3 cartes), Jerrican (+2 énergie demain), Repos (soigne la réserve), Opérateur radio (+1 à la limite d’unités, une fois par partie).
- **Réactions** : Talkie-walkie (relève une unité blessée par la plus solide de la réserve), Orage (zombies −2 tours, le feu s’éteint), Bombardier (8 dégâts sur toute une ligne), Boîte à bruit (les zombies marchent vers la case visée 4 tours).
- En style réaliste, ces cartes affichent leur illustration cartoon (pas d’image réaliste).

**v77** : le style cartoon devient le seul style (le bouton « Style graphique » disparaît). Les 4 cartes sans illustration cartoon (Mur de pneus, Fumigène, Café, Filet) gardent leur image réaliste en attendant.

**v78** : table de jeu. La main est posée sur une table en bois, entre la **pioche** (à gauche, dos de carte et nombre restant) et la **défausse** (à droite, dernière carte visible). Les unités rappelées forment un tas **Réserve** sous la pioche. Toucher un tas montre son contenu (la pioche dans le désordre). Animations : les cartes piochées glissent de la pioche vers la main, les cartes jouées ou tombées volent vers la défausse, et la défausse revient dans la pioche quand celle-ci est vide.

**v79** : affichage en largeur et plein écran.
- Dès que l’écran est plus large que haut (PC, tablette, téléphone tourné), la carte occupe toute la hauteur à gauche et l’interface passe à droite (barre du haut, nuit, horde, factions, info, table de jeu, bouton de nuit). Sur PC, la carte choisie s’affiche en grand dans le panneau de droite et la main passe sur 2 rangées. En hauteur, l’affichage reste en colonne.
- Bouton plein écran (Android, PC). Sur iPhone, le jeu s’installe comme une application via « Partager → Sur l’écran d’accueil » (manifeste, icône de l’abri, ouverture en plein écran) ; un rappel s’affiche sur l’écran d’accueil du jeu.

**v80** : en largeur, le panneau de droite a une largeur fixe (330 px sur téléphone tourné, 440 px sur PC, 520 px sur très grand écran) et l’aire de jeu prend tout le reste : la carte grandit autant que la hauteur le permet, et une forêt dessinée (routes comprises) prolonge le plateau jusqu’aux bords. La carte choisie s’affiche en grand dans le panneau de droite, ou dans le coin de la forêt sur téléphone tourné quand la place manque.

**v81** : en largeur, le plateau prend d’abord toute la hauteur ; la place restante va au panneau de droite (au moins 330 px sur téléphone tourné, 440 px sur PC, au plus 900 px), la forêt ne remplit que ce qui dépasse. Les cartes en main grandissent avec le panneau (jusqu’à 118 px, sur 1 ou 2 rangées). Sur téléphone tourné, la carte choisie s’affiche en grand dans le panneau, à la place des lignes nuit / horde / factions.

**v82 : tri des systèmes** (pour qu’un nouveau joueur comprenne le jeu en jouant ; environ 11 règles au lieu d’une vingtaine).
- **Frénésie meurtrière** : PV de base jusqu’à la nuit 9, puis +10 % à la nuit 10 et +10 % de plus à chaque nuit (nuit 15 : +60 %). Dégâts : +1 toutes les 10 nuits.
- **Factions** : 2 paliers, à 2 survivants (bonus propre à la faction) et à 5 survivants (second bonus et équipe complète : +1 dégât et +2 PV). Seuls les survivants comptent (humains et chiens) : ni les constructions, ni les machines. Le Chef compte pour 2.
- **Retirés** : les alliances (elles poussaient à mélanger les factions), la solidarité (doublon), l’héritage (presque jamais vu), le bouton et le stock de munitions anti-Colosse.
- **Escouade** : seule règle de rôles restante. Un Tank, un Soin et un DPS voisins gagnent chacun +1 dégât (ou +1 soin). Plus de bonus « DPS à côté d’un Tank » ni de « soin double sur un Tank ». Le Tank garde sa provocation et son blocage.
- **Unités et postes** : une unité est un survivant ou une machine qui combat ou soigne (elle compte dans la limite). Les bâtiments sans survivant deviennent des postes de soutien hors limite : Projecteur, Radio, Sirène, Panneau solaire, Hôpital de campagne, Épouvantail, Atelier, Marché. Postes en double retirés : Caisse de munitions (doublon du Projecteur), Poste de secours (de l’Hôpital), Établi (de l’Atelier). Les postes n’ont pas de rôle.
- **Une seule règle de réutilisation** : seules les cartes à tracer (murs en ligne, barbelés, palissade) restent en main pour leurs N cases de la journée. Les autres constructions se jouent comme une carte normale et reviennent à la défausse quand elles tombent.
- **Nuit rouge** : toutes les 5 nuits, +15 % de zombies (v132, calculés sur le total : l'arrondi type par type faisait monter l'ancien +25 % à +40 %), puis à l’aube une mutation et une relique (annoncée dans la barre « Cette nuit »).
- **Munition anti-Colosse** : une carte réaction (achetée au troc, elle arrive en main) qui frappe le Colosse sur la carte.
- **Événements de l’aube** : environ 1 aube sur 4 (au lieu de presque 1 sur 2).

**v83** : soins. Les soigneurs ne soignent plus que les unités (les murs sont pour les réparateurs : Mécanicien, Atelier, Charpentier, Outils). Deux familles : **soin à distance** (Infirmière portée 2, Brancardier portée 3, La Doctoresse portée 2 ; portée affichée en vert) et **soin au contact** (Pharmacienne, Hôpital de campagne, Cantine, Sacoche de soins : les 8 cases autour). La Trousse de secours et les soins de l’aube des Soignants ne visent plus que les unités.

**v84** : les réparateurs (Mécanicien, Atelier, Charpentier, L’Ingénieur) réparent aussi les postes de soutien, pas seulement les murs. Textes des Chefs mis à jour (« compte pour 2 » au lieu de « gagne un palier »).

**v85** : le Colosse ne détruit plus une défense d’un coup. Il fait 10 dégâts par coup aux défenses, postes et unités à la nuit 10, +2 toutes les 10 nuits (12 à la nuit 20, 14 à la nuit 30). Le Tank peut bloquer ses coups (1 sur 3). Il reste très lent, fonce tout droit, ignore la provocation et le recul, et frappe l’abri sans mourir.

**v86 : rythme de la horde et convalescence.**
- **Nombre de zombies** : il monte jusqu’à la nuit 10. Après chaque Colosse, une **nuit de répit** (nuits 11, 21, 31…) a 30 % de zombies en moins, puis le nombre remonte. Au-delà de la nuit 10, la croissance est logarithmique (de plus en plus lente), jamais exponentielle.
- **Frénésie meurtrière** : un niveau de plus après chaque Colosse, cumulable (niveau 1 dès la nuit 11, 2 dès la nuit 21…). Chaque niveau : +60 % des PV de base et +1 dégât pour tous les zombies, Colosse compris. C’est elle qui porte la difficulté, plus le nombre.
- **Mutations** : toutes les 5 nuits, une nouvelle mutation remplace la précédente, comme un affixe. Une seule active à la fois.
- **Convalescence** : une unité qui tombe pour la 1ʳᵉ fois part blessée en réserve. Elle garde étoiles, niveaux, trait et équipements, ne peut pas être reposée le lendemain, et revient avec tous ses PV le surlendemain. Elle garde une cicatrice : à la chute suivante, elle meurt pour de bon (mémorial). La carte Repos guérit les blessés tout de suite ; le Talkie-walkie ne peut pas faire entrer un blessé.

**v87** :
- **Convalescence de 3 nuits** : une unité tombée la nuit N revient au jour N+4, avec tous ses PV.
- **Route du Colosse** : sa route s’affiche en rouge (flèche animée de la route jusqu’à l’abri) ; depuis la v434, dès le jour de la nuit de boss.
- **Conseils au bon moment** : une bulle, une seule fois par joueur, la première fois qu’une situation arrive (fusion, évolution, bonus de faction, équipe complète, escouade, limite d’unités, poste, équipement, unité blessée, nuit rouge, Colosse, pause, nuit de répit, mutation). Les cartes, elles, se débloquent déjà progressivement (22 au départ, les autres achetées avec les points).
- **Sensations** : chiffres de dégâts plus gros et orange à partir de 10 (avec secousse), éclaboussure et anneau à chaque mort, éclair et secousse à la mort des gros zombies, secousse plus forte quand l’abri est touché.

**v88** : premiers sons enregistrés. 30 grognements de zombies (OpenGameArt, CC0 : artisticdude et saturn91), dans `assets/sounds/` (236 Ko au total, sources dans `CREDITS.md`). Ils remplacent les grognements générés (début de vague, Hurleur, ambiance de nuit) et accompagnent la mort des zombies, avec une hauteur au hasard. Si un fichier manque, le son généré reprend le relais.

**v89** : images manquantes et 6 nouveaux survivants (sprites de la planche cartoon, illustrations de la réserve).
- Illustrations cartoon de Mur de pneus, Fumigène, Café et Filet (objets posés sur un fond de nuit flou tiré des autres cartes) ; sprite cartoon du Brasero.
- **Maître-chien** (Police, Tank, 12 PV, 2 dégâts) : les chiens voisins font +1 dégât.
- **Soudeuse** (Bricoleurs, réparatrice) : répare 2 PV par tour à une défense ou un poste voisin.
- **Éclaireur** (Trappeurs, DPS, portée 4, 2 dégâts) : marque le zombie touché 2 tours (+1 dégât de chaque coup).
- **Assassin** (Militaires, DPS, 3 dégâts au contact) : toutes les 4 attaques, tue d’un coup un zombie ordinaire (jamais le Colosse).
- **Infirmière de campagne** (Soignants, soin à distance portée 2) : à l’aube, les unités en réserve non blessées récupèrent 2 PV.
- **Électricien** (Bricoleurs) : plus de coupure de courant et clôtures à 2 dégâts tant qu’il est sur la carte ; répare 1 PV par tour.

**v90** : sons d’interface enregistrés (Kenney Interface Sounds, CC0) : toucher une carte, poser une carte, fusion, niveau, évolution, rappel en réserve. Les tirs, explosions et coups restent générés en attendant un pack d’armes.

**v91** : tirs, sniper, fusil à pompe, explosions, coups au corps à corps, impacts sur les zombies, morsures, coups sur l’abri et défenses détruites utilisent des sons enregistrés (Kenney Impact Sounds et 25 CC0 bang SFX), avec une hauteur au hasard. Lecture par Web Audio sur le site (léger même avec beaucoup de tirs), lecteur audio classique en fichier local, son généré en secours.

**v92** : écran d’options (accueil et écran de la partie) : langue (français ; anglais en préparation), volume des effets sonores, volume de la musique et de l’ambiance, vitesse de la nuit au départ (×1, ×2, ×4 ; le bouton de vitesse passe de ×1 à ×2 puis ×4), secousses de l’écran, texte plus grand. Réglages enregistrés sur l’appareil. Textes de l’accueil mis à jour (convalescence, équipe complète au lieu des alliances).

**v93** : nettoyage et aspect jeu de société.
- Les images réalistes (cartes, sprites, zombies : environ 11 Mo) sont archivées dans `archive/realiste/` et ne sont plus chargées. Le cadre des cartes passe dans `assets/ui/`. 4 évolutions (Lance-flammes lourd, Équarrisseur, Bande de gamins, Le Saint) gardent leur ancienne image en attendant une version cartoon.
- Jeu de société : table en bois sous le jeu, plateau encadré (bois) avec ses cases imprimées, unités et postes en pions de carton (face crème, liseré de la couleur du type), zombies sur socles de figurines, énergie en cubes de bois, événement de la nuit sur une bande de papier, main sur un tapis de feutre vert. En largeur, le plateau est posé sur la table (plus de forêt prolongée).

**v95** : haut de l’écran en éléments de jeu de société. **Fiche de nuit** en papier : l’événement, des jetons ronds de zombies (tête et nombre), un jeton de frénésie, et un tampon « Nuit rouge », « Répit » ou « Colosse » ; la toucher ouvre le détail de la nuit. **Piste des nuits** : 10 cases de la dizaine en cours, un pion sur la nuit actuelle, cases rouges (nuits rouges), vertes (répit) et tête de mort (Colosse). **Jetons** : mutation (violet, à toucher pour lire son effet), ferraille (pièce), unités et factions en jetons de carton.

**v96** : essai de pions illustrés (image de la carte) à la place des sprites, abandonné à la demande d’Amine : les sprites cartoon vus du dessus font déjà penser à des pions de jeu de plateau, on les garde. Correction : la nuit, le tampon de la fiche (« Colosse »…) ne chevauche plus le texte de l’événement.

**v97** : plateau homogénéisé en jeu de plateau. Tous les pions reposent sur un **socle de carton** commun (épaisseur, ombre, liseré) : rond crème liseré de la couleur du type pour les survivants, rond rouge sang pour les zombies (Colosse plus vif), carré pour les postes et les murs isolés, tuile plate pour les pièges. L’abri est posé sur une grande tuile carrée. Les noms sont imprimés sur de petites étiquettes de papier. Les sprites restent ceux d’origine.

**v98** : plateau plus épuré, à la demande d’Amine. Les pièges n’ont plus de socle (ni de halo) : seuls les survivants, les zombies, les postes et l’abri ont le leur. Les jetons de faction utilisent les pictogrammes à l’encre des cartes au lieu des émojis (aussi dans l’aide et la liste des cartes ; le texte de l’accueil sur les factions est mis à jour). La fiche de nuit devient une tuile de plateau : carton épais, cadre imprimé, rivets aux coins, titre sur une plaque sombre et jetons posés dans une zone imprimée « La horde ».

**v333** : les survivants, les postes et les murs isolés passent sur un **socle métal** (gris sombre biseauté, tranche visible, ombre, liseré fin de la couleur du type), décidé par Amine pour renforcer l’effet figurine, surtout avec la 3D. Le socle montre l’état de la pièce : fusion = liseré or doublé et plaque dorée à l’avant (remplace l’anneau qui pulse), évolution = liseré violet avec un reflet qui tourne, blessé (moins de 35 % de PV) = socle fissuré et liseré pâli (remplace la tache rouge). Les zombies gardent leur socle rouge et l’abri sa tuile. À venir : animations du pion (soulevé au toucher, pose avec rebond, bascule à la mort).

**v335** : en 3D, tous les survivants de corps à corps (armes à une main, à deux mains, bouclier, poings) prennent la **garde de boxe** au repos (`boxeGarde`), choisie par Amine sur la maquette `tools/3d/maquette-repos.html`. Leur garde « en garde » et leurs coups ne changent pas.

**v99** : nouveau gabarit de carte fourni par Amine (`assets/ui/cadre.webp`), plus cartoon et jeu de société : cadre d’ardoise à liseré doré, rivets, fenêtre d’illustration à coins coupés et cartouche de parchemin. Le cadre est posé par-dessus l’illustration (fenêtre transparente) ; nom, texte et stats sont recalés sur le parchemin. L’ancien cadre en métal rouillé est archivé (`archive/cadre_ancien.webp`).

**v100** : dos des cartes fourni par Amine (`assets/ui/dos.webp` : parchemin et bleu nuit, rose des vents dorée) pour la pioche (avec l’épaisseur du paquet) et les cartes qui volent de la pioche vers la main. Il remplace le dos rouge rayé.

**v101** : logo du jeu (`assets/ui/logo.svg`, aussi intégré en SVG dans `game.js`) : pleine lune, maison en ombre chinoise avec une fenêtre allumée, arbres morts, panneau de bois cloué « Dernier Abri », sous-titre « Une nuit de plus ». L’accueil est allégé : les règles sont derrière un bouton **Règles du jeu** (texte mis à jour : nuit rouge, mutation comme affixe, frénésie, répit ; rôles en pictogrammes). Tous les écrans (accueil, aube, troc, collection, options…) deviennent des fiches de papier posées sur la table, comme la fiche de nuit. Correction : au lancement, les cartes ne volent plus vers la main tant qu’un écran couvre le plateau ; l’animation se joue à sa fermeture.

**v102** : en haut de l’écran, la fiche de nuit, la piste des nuits et les jetons (unités, factions, mutation, ferraille) sont posés sur un tapis de feutre vert, le même que sous la main : le plateau est encadré par deux tapis de jeu. « Aucun effet » n’est plus écrit sur la fiche d’une nuit calme.

**v103** : correction de la v102 selon Amine : pas de tapis autour de la zone du haut ; c’est la fiche de nuit elle-même qui est en feutre vert (comme sous la main), avec le nom de l’événement sur une étiquette de papier et les jetons de la horde dans une zone plus sombre du feutre. La piste et les jetons restent posés sur la table.

**v104** : le nom de la nuit et « La horde » sont écrits directement sur le feutre (sans étiquette), pour un plateau plus épuré.

**v105** : l’intitulé « La horde » est retiré de la fiche de nuit : les jetons de zombies suffisent.

**v106** : la fiche de nuit n’écrit plus l’effet de la nuit. Chaque type de nuit a une phrase courte et poétique (champ `p` de `EVENTS` : « Le vent retient son souffle. », « La brume avale les silhouettes. », « La lune pleine les appelle tous. », « L’eau noie les flammes et les pas. », « Plus une lueur. Rien que leurs râles. », « Ils ont faim. Ils courent. »). Toucher la fiche ouvre le détail : la phrase, l’effet de la nuit, la nuit rouge, le répit, le Colosse, la frénésie et chaque type de zombie. Quand une fusée annonce la direction de la horde, la fiche l’indique à la place de la phrase.

**v107** : sur la fiche de nuit, la phrase poétique remplace le nom de la nuit (« La brume avale les silhouettes. » au lieu de « Brouillard ») ; le nom et l’effet restent dans le détail. La fusée s’affiche en petit à droite quand elle annonce la direction de la horde.

**v358** (équilibrage validé par Amine, d’après le rapport v357 : tireurs trop faibles face au corps à corps, murs presque inutiles) :
- Tous les tireurs gagnent **+1 portée** (plafond 5) : les portées n’avaient pas été revues au passage à la grande carte.
- **Souffle arrêté par les murs** : une unité en diagonale d’une explosion de Sapeur ne prend rien si l’une des deux cases entre elles porte un mur. Le **Sapeur** ne fait plus que **8 dégâts** au rempart (15 avant ; pierre toujours 5).
- Les crachats ne passaient déjà jamais par-dessus un mur (le Cracheur frappe le mur au contact).
- Corps à corps : **une seule riposte par tour** ; Méditation du Moine plafonnée à **+3**.
- Cartes : Lanceuse de couteaux coûte 2 (3 avant) ; Sœur Pistole portée 3 (1 avant la v358) ; Monsieur Terminus 2 dégâts ; Ronces de fer coûtent 2 ; pièges à 2 d’énergie +1 dégât (Galette d’acier 7, Éboulement 7, Gueule de pieux 4, Bélier pendu 6, Croc-d’ours 11, Éventail d’acier 5).
- Écartés par Amine : tir à couvert, zombie bloqué, murs à 1, blindage de l’abri, murs qui durcissent. Le Calibre 50 reste puissant (récompense rare : une carte forte doit être rare ou difficile à poser).

**v357** : Le Grand Numéro (Hercule + Chien moqueur) devient Tank et passe de 8 à 14 PV, comme la Reine des fauves et le Roi du pogo (v356) : une évolution née d’un Tank reste un Tank.

**v108** : les 4 dernières évolutions (Lance-flammes lourd, Équarrisseur, Le Saint, Bande de gamins) ont enfin leur illustration cartoon, tirée de la planche « Cartes héros » d’Amine et agrandie ×4 (Real-ESRGAN) ; la Bande de gamins réunit les deux vignettes d’enfants. Les anciennes images réalistes sont archivées dans `archive/evolutions_realistes/`. Toutes les cartes sont désormais en style cartoon.

**v109** : les 4 évolutions reçoivent les grandes illustrations cartoon générées par Amine (Lance-flammes lourd, Équarrisseur, Le Saint, Bande de gamins), à la place des vignettes agrandies de la v108. Correction : le Mur de pneus, le Fumigène, le Café et le Filet avaient leur illustration depuis la v89 mais elle n’était pas déclarée dans le jeu (pictogramme à la place) ; un test du moteur vérifie maintenant que chaque illustration de `assets/cards_cartoon/` est bien déclarée.

**v110** : page **Évolutions secrètes**, ouverte par un bouton en haut de la Collection (avec le compteur « n/10 découvertes »). Les évolutions découvertes en partie s’affichent en grande carte avec leur recette (ex. « Policier + Chien ») ; les autres en silhouette (sprite vu du dessus en ombre sur fond violet), « ??? », avec un indice : la première carte de la recette (« Indice : Sniper + ? »). L’ancienne liste en bas de la Collection est supprimée.

**v111** (demandes d’Amine) :
- **Énergie** : retour à **4 énergies** par jour (`ENERGY=4`).
- **Événements de l’aube** : 25 événements au lieu de 8 (17 nouveaux : convoi abandonné, pharmacie, enfant seul, armurerie, groupe électrogène, marchande ambulante, église en ruine, soldat déserteur, incendie, carnet de survie, loups, hélicoptère écrasé, bibliothèque, deux survivants armés, orage, fouilleurs, ferme abandonnée). Ils sont plus rares : 15 % des aubes, au moins 3 nuits entre deux, et jamais deux fois le même tant que tous n’ont pas été vus dans la partie (`st.seenEv`, `st.lastEv`).
- **Boutique** (remplace l’achat direct de munitions au troc) : 5 ferraille pour l’ouvrir ; elle propose 5 objets (objets et réactions, jamais d’unité) absents du deck, même non débloqués, un exemplaire de chacun (8 / 14 / 22 / 30 ferraille selon la rareté), plus des munitions anti-Colosse (20 ferraille). Elle change à chaque aube. Les achats arrivent en main et rejoignent le deck pour la partie.
- **Munitions anti-Colosse** : 2 au plus en ta possession (main, pioche, défausse), et **usage unique** (elles ne reviennent plus en défausse) : le Colosse ne peut plus être abattu d’une salve.
- **Fusion** : elle crée une **nouvelle carte ★** ; les 3 cartes qui la composent repartent toutes en défausse. Si l’unité fusionnée tombe, sa carte ★ est perdue ; rappelée en réserve, elle garde ses étoiles, visibles sur sa carte (bandeau doré ★, cadre qui brille) et sur le tas de la réserve.
- **Haut de l’écran** : la piste des nuits prend toute la largeur ; mutation et ferraille sont au bout de la rangée des jetons (toujours visibles, la rangée défile si elle déborde) ; zone des zombies resserrée.

**v112** : **première nuit guidée**. À la toute première partie, le jeu met le Tireur et la Barricade dans la main et guide pas à pas : choisir le Tireur (la carte pulse en doré), le poser sur la case qui brille au-dessus de la maison, choisir la Barricade, la poser sur la case qui brille de la route du sud, puis « Affronter la nuit » (le bouton pulse). La bulle du guide remplace la ligne d’info pendant ces étapes. Le joueur reste libre de faire autrement ; le guide s’arrête au lancement de la nuit, puis les bulles habituelles (nuit, aube) prennent le relais. Les Règles du jeu proposent « Rejouer la première nuit guidée ».

**v113** (équilibrage validé par Amine, d’après le rapport v112) :
- **Frénésie meurtrière** : +25 % des PV de base toutes les 5 nuits (au lieu de +60 % d’un coup après chaque Colosse), pour éviter le saut brutal entre la nuit 10 et la nuit 15 ; +1 dégât après chaque Colosse, comme avant.
- **Essence** : 1 dégât par tour au lieu de 2 (de loin la carte la plus rentable).
- **Assassin** : 2 dégâts au lieu de 3. **Meute de chiens** : 4 morsures de 1 au lieu de 2.
- **Chef de groupe** : les unités autour attaquent une fois de plus tous les 2 tours au lieu de 3 (Le Maire garde 3). **Ambulancier** : 2 dégâts au lieu de 1.

**v114** (demande d’Amine) : la frénésie meurtrière commence à la nuit 5 (+10 %) et grandit de +10 % chaque nuit ; elle s’applique désormais aux **dégâts** des zombies autant qu’à leurs PV (avant, seuls les PV montaient : les combats duraient plus longtemps sans jamais menacer les tanks). Le +1 dégât après chaque Colosse est supprimé (remplacé par cette montée continue). Nouvelle règle de **curée** : +1 dégât par autre zombie au contact de l’unité frappée, +2 au plus.

**v115** : performance pendant les grosses nuits.
- Mesure (Chromium, nuit chargée) : le dessin du jeu prend 1,5 à 2,7 ms par image ; le plus coûteux est l’obscurité de la nuit (1 à 2 ms).
- Obscurité dessinée à mi-résolution et lumières réutilisant un même disque dégradé préparé une fois : 0,35 à 0,8 ms (≈ 2,5× plus rapide), sans différence visible. Lueur de l’abri limitée à sa zone.
- Plafonds : 10 sons en même temps, 220 particules, 24 lumières.
- **Mode économie** (Options) pour les petits téléphones : plateau à résolution normale au lieu de doublée, 5 sons, 70 particules, 12 lumières, ni flous ni ombres portées sur les cartes et l’interface.

**v116** : **victoire et niveaux de Menace** (décision d’Amine).
- **Victoire** : tenir **30 nuits** (`WIN_NIGHT`). La nuit 30 est une nuit du Colosse (« Colosse final » sur la fiche, phrase « Dernière nuit : les secours arrivent à l’aube »). À l’aube, écran « Les secours sont là ! » : +100 + 50 × Menace points de survie, et la Menace suivante se débloque. Deux choix :
  - **Partir avec les secours** : la partie se termine en victoire (points des 30 nuits en plus).
  - **Rester** : mode infini, pour le score ; la victoire reste acquise. La frénésie (+10 % par nuit) fixe une limite naturelle, vers la nuit 35 à 50.
- **Menace** (0 à 10, choisie dans « Préparer la partie », niveaux cumulatifs, chaque victoire débloque le suivant) :
  1. Horde coriace : +10 % de PV dès la nuit 1.
  2. Réveil difficile : 3 énergies le premier jour.
  3. Sans répit : plus de nuit de répit.
  4. Pénurie : boutique à 10 ferraille, un zombie ordinaire sur deux rapporte de la ferraille.
  5. Mutation précoce : une mutation dès la nuit 1.
  6. Curée : jusqu’à +3 dégâts.
  7. Blessures profondes : convalescence de 4 nuits.
  8. Nuits de sang : nuits rouges à +40 % de zombies (au lieu de +15 %).
  9. Double Colosse : un Colosse de plus à chaque nuit du Colosse.
  10. Dernier Abri : abri −3 PV max, frénésie dès la nuit 3.
- L’accueil affiche la meilleure Menace vaincue et le nombre de victoires ; la Menace en cours s’affiche à côté du jour (« M3 »). Le défi du jour reste en Menace 0.
- Note : la Menace 8 devait faire revenir les nuits rouges toutes les 4 nuits ; elle les rend plutôt plus fortes, pour ne pas décaler mutations et reliques.

**v117** : vocabulaire (décision d’Amine, plus dans le thème) : les niveaux de difficulté de la v116 s’appellent **Mutations** (« Mutation de la horde » 0 à 10, « Mutation 3 vaincue ») au lieu de Menaces, et les affixes qui changent toutes les 5 nuits s’appellent **mutations instables**. Le niveau 5 devient « Instabilité précoce : une mutation instable dès la nuit 1 ». Dans le code, les niveaux restent `menace` / `MENACES` et les affixes `muts` / `MUTS`.

**v118** (décision d’Amine) : les **évolutions** fonctionnent comme la fusion : elles créent une **nouvelle carte** (avec son illustration), et les 2 cartes de la recette repartent aussitôt dans la défausse. Règle commune aux cartes fusionnées ★ et évoluées ✦ : elles n’entrent jamais dans le deck ni la défausse et ne se piochent jamais ; blessées, elles partent en réserve (convalescence) ; détruites, elles disparaissent.

**v119** : récompenses de victoire.
- **22 reliques** (8 avant, 14 nouvelles). Disponibles tout de suite : Sifflet de dresseur (chiens +2 PV, +1 dégât), Trousse de chirurgien (soins +1), Gilet pare-balles (tanks bloquent 1 coup sur 2), Coffre de pillard (boutique à 6 cartes), Carnet de troc (amélioration −10 ferraille), Ceinture de cartouches (3 munitions), Pacte du sang (+1 énergie par jour, abri −1 PV à chaque aube), Appât vivant (+50 % de ferraille par zombie, +15 % de zombies). Débloquées par les victoires (`lock` = niveau de Mutation vaincu) : Sérum expérimental (M0 : convalescence 2 nuits), Cloche d’église (M2 : unités +2 PV à l’aube), Carnet de recettes (M4 : fusion à 2 unités), Plan de l’abri (M6 : abri +3 PV max), Insigne du sauveteur (M8 : +1 unité), Fanion des secours (M10 : +1 énergie par jour). En partie, seules les reliques débloquées peuvent sortir (`st.relicPool`).
- **Relique de départ** : chaque victoire ajoute une relique au hasard (parmi celles débloquées) à la réserve du joueur ; avant une partie, il peut en choisir une (« Préparer la partie »), en plus de celle de son personnage.
- **Dos de carte doré** débloqué à la première victoire (activé tout de suite, réglable dans les Options).

**v120** : illustrations d’Amine intégrées et **cartes de victoire**.
- Les 22 reliques ont chacune leur icône (`assets/relics/<id>.webp`).
- Écran de victoire : l’hélicoptère des secours (`assets/ui/heli.webp`).
- **Maison fortifiée** (`assets/ui/shelter_fort.webp`) : récompense de la première victoire avec le dos doré, réglable dans les Options (« Abri »).
- **10 cartes de victoire** (légendaires, champ `vic` = niveau de Mutation à vaincre). Elles ne s’achètent pas et ne sortent pas en boutique : une victoire les ajoute à la collection, puis le joueur les met dans son deck (1 exemplaire).
  - M0 Hélicoptère de ravitaillement (objet, 1) : +2 énergie et pioche 2 cartes.
  - M1 Mitrailleuse lourde (tireur, 3) : 3 tirs de 2, portée 2, ne s’enraye pas, 6 PV.
  - M2 Radio militaire (poste, 2) : les tireurs à 2 cases ou moins font +1 dégât.
  - M3 Médecin militaire (soin, 2) : 2 PV tous les 2 tours, portée 3.
  - M4 Mur de conteneurs (défense, 3) : 20 PV, anti-sapeur.
  - M5 Tireur des secours (tireur, 3) : 6 dégâts tous les 2 tours, portée 4.
  - M6 Champ de mines (piège, 2) : 8 dégâts en zone, 3 fois.
  - M7 Chien de sauvetage (corps à corps, 2) : 2 morsures de 2, soigne 1 PV à un voisin tous les 2 tours.
  - M8 Frappe au napalm (réaction, 2) : 4 dégâts en zone puis feu.
  - M9 Blindé des secours (tank, 3) : 30 PV, 2 dégâts, repousse.

**v122** : plus d’émojis dans le jeu. Toutes les icônes (aide, détail de la nuit, aube, victoire, mémorial, cadenas, options, rôles, factions, équipements sur les pions, compteur de victimes, Colosse sur la piste) sont des pictogrammes à l’encre dessinés en code (`GLY` dans `game.js`), dans le style des pictogrammes des cartes. Restent seulement les signes typographiques ★ (étoiles de fusion), ✦ (évolution) et ✓.

**v123** : finition de l’interface.
- **Règles du jeu** en fiches illustrées (le but, le jour, la nuit, l’aube, rôles et escouade, factions, fusion et évolutions, remparts, survivants, la horde, Mutations de la horde), avec un sommaire pour sauter à une fiche. Les règles qui étaient dans « Voir les cartes et les zombies » y ont été déplacées ; cette page devient **Cartes et bestiaire** (catalogue des cartes, des zombies et des mutations instables).
- **Animations de fin** : défaite avec secousse, voile rouge et tampon « Tombé » ; victoire avec l’hélicoptère qui arrive, lueur dorée et tampon « Victoire » ; l’hélicoptère repart quand on part avec les secours. Coupées en mode économie et si le système demande moins d’animations.
- **Statistiques** (bouton sur l’accueil) : record, victoires, meilleure Mutation, parties, nuits et zombies au total, les 10 dernières parties (`META.hist`), les cartes les plus jouées (`META.played`). Le défi du jour n’y compte pas.

**v124** : sons de La Sonothèque fournis par Amine (voir `CREDITS.md`) : grillons et insectes en boucle sous l’ambiance de nuit (volume selon l’obscurité et le réglage « Musique et ambiance »), vraies chouettes à la place du hibou synthétique, page qui tourne quand on pioche ou choisit la carte de l’aube, pistolet qu’on arme quand on pose un tireur, et un 3ᵉ coup de fusil à pompe.

**v125** : 20 sons de plus trouvés par Amine (Pixabay, Sound Fishing ; voir `CREDITS.md`) : arbalète et arc, lance-flammes, mort des zombies (corps qui tombe), mutation instable, oiseaux de l’aube, rugissement du Colosse à son arrivée, corne au début d’une nuit rouge, hélicoptère et carillon de victoire, carillon de relique, canon (mortier, lance-roquettes), aboiements des chiens, 3 grognements de zombies de plus, variantes d’impacts (flèche, tomahawk). Ambiances météo en boucle : orage pendant la Pluie, tonnerre et vent pendant la Coupure de courant (les grillons baissent).

**v146** : version anglaise complète (décision d’Amine).
- Le français reste la langue source. Chaque texte affiché passe par `_t` (`src/i18n.js`) : `_t('Texte')` ou `` _t`Texte avec ${trou}` ``. La traduction est dans `src/lang-en.js` (clé = texte français exact, `{0}`, `{1}`… = trous).
- Langue : Options → Langue (le jeu se recharge). Par défaut, celle du navigateur (français si le navigateur est en français, anglais sinon).
- Vocabulaire anglais : abri = shelter, ferraille = scrap, PV = HP, portée = range (P2 → R2), niveau N1 → L1, troc = barter, réserve = reserve, pioche = draw pile, défausse = discard pile, Colosse = Colossus, Mère = Mother, Patient Zéro = Patient Zero, frénésie meurtrière = killing frenzy, curée = killing spree, « Une nuit de plus » = « One more night ».
- `tools/test-engine.js` vérifie que chaque texte du code a sa traduction (mêmes trous) et fait tourner le moteur en anglais ; `tools/test-browser.js` joue aussi une partie en anglais et signale tout texte visible qui ressemble à du français.

**v147** : nouvelle identité visuelle de l’accueil (illustrations d’Amine).
- Logo « Barricard — One More Night » (`assets/ui/barricard.webp`), le même dans toutes les langues ; il remplace le logo SVG de la v101.
- Image d’ambiance (`assets/ui/keyart.webp`) derrière l’accueil et les écrans ouverts depuis l’accueil (règles, défi, bestiaire, statistiques, succès, options…). Pendant une partie (pause, aube…), le plateau assombri reste derrière, sans l’image.
- Accueil : textes dans des bandeaux de papier ; crédits et version en petit texte clair, sans bandeau.

**v148** : image d’ambiance en deux formats : `keyart-portrait.webp` (841 × 1870) sur les écrans en hauteur (téléphone), `keyart.webp` (2000 × 1125 depuis la v149) sur les écrans en largeur ; voile sombre allégé.

**v167** : nouvelle image d’ambiance (palissade, survivants et zombies, milieu vide pour le menu) : `fond.webp` (1672 × 941) en largeur, `fond-portrait.webp` (841 × 1870) en hauteur, survivants en haut. En hauteur, la phrase d’accroche de l’accueil est retirée pour que le logo se pose sur la palissade.

**v168** : en hauteur, `fond-portrait2.webp` : survivants sur une palissade au tiers de l’écran. Sur téléphone, le logo (plus petit) monte dans le ciel et le menu commence juste sous la palissade, pour que les survivants restent visibles.

**v169** : en largeur (PC), l’image d’accueil est tirée au hasard à chaque démarrage parmi 6 (`fond.webp`, `fond-2.webp` à `fond-6.webp`, survivants différents). Easter egg : `fond-zombies.webp` (zombies sur la palissade, survivants en bas), environ 1 démarrage sur 25 (poids dans `FONDS`, `game-menu.js`).

**v187** (demande d’Amine) : **ruée de l’aube**. Avant, quand le temps de la nuit s’écoulait, les zombies restants disparaissaient : 2 tanks et 2 soigneurs avec peu de dégâts tenaient la horde jusqu’à la fin sans la tuer. Désormais, à la fin du temps, les zombies restants ignorent la provocation des tanks et les leurres, vont 2× plus vite et foncent sur l’abri ; les zombies pas encore arrivés ne viennent plus. Après 40 tours de ruée (`Z.RUSH_MAX`), ceux qui restent mordent l’abri et la nuit se termine. Il faut donc assez de dégâts pour finir la horde.

**v186** : un seul code de halo pour toutes les cartes (main, collection, decks, aube, boutique, récompense) : couleur de la rareté (commune verte, rare bleue, épique violette, légendaire orange) ou de l’édition pour une carte spéciale. Collection : une carte acquise a son halo de rareté (avant : vert), une carte pas encore acquise reste grisée. Éditeur de deck : les cartes hors du deck sont atténuées, sans halo.

**v185** : récompense : tampon « Choisie » sur fond transparent, encre usée et double cadre ; plus de rareté écrite sous les cartes, le halo de rareté suffit ; une carte spéciale a le halo de son édition.

**v184** : récompense : une carte choisie reçoit un tampon « Choisie » à l’encre verte (au lieu de la pastille ✓) ; sous la carte spéciale, sa vraie rareté (l’édition est déjà écrite en haut de la carte).

**v183** : écran de récompense : la carte spéciale tirée fait partie des 3 cartes ; toucher une carte retournée la valide (tampon vert), la toucher encore annule, plus de fenêtre de confirmation ; les cartes validées sont ajoutées en touchant Continuer.

**v182** : la Fantôme ou l’Holographique tirée en fin de partie s’affiche sur l’écran de récompense, avec les 3 cartes offertes.

**v355** (demande d’Amine) : dans la collection et l’éditeur de deck, chaque carte spéciale obtenue apparaît juste après sa carte normale (avant : seulement dans le filtre Spéciales).

**v354** (choix d’Amine) : une seule unité Fantôme hors limite au lieu de 2 (+2 unités sur 5 en début de partie, c’était l’édition de loin la plus forte).

**v181** : cartes spéciales (éditions Dorée, Blindée, Ensanglantée, Fantôme, Holographique), à collectionner ; voir « Les cartes spéciales ».

**v180** : grand écran PC (tapis vert à gauche), l’espace vide sous la piste des nuits devient un panneau à 3 onglets ; le joueur choisit, le choix est retenu (`abri-ftab`).
- **Pioche** : une ligne par sorte de carte (couleur du type, nom, illustration, exemplaires restants), barre de répartition par type ; les cartes absentes de la pioche (main, défausse) sont grisées. Lignes plus fines quand la liste ne tient pas, puis défilement.
- **Horde** : chaque zombie de la nuit avec son nombre, ses PV réels (frénésie, mutations, lieu : `Z.zMaxHp`), ses dégâts et son effet ; total de PV ; zombies nouveaux la nuit suivante en ombre (`Z.newcomers`).
- **Journal** : zombies tués, nuits tenues, dégâts infligés, survivants perdus ; graphique des zombies tués par nuit (`st.hist`, noté à chaque `endNight`) ; meilleure carte et carte la plus frappée de la nuit précédente (tableau des combats).
- Les piles (pioche, réserve, défausse) passent côte à côte en bas du tapis.

**v150** : cartes offertes en fin de partie, et prix des cartes relevés d’environ 30 %.
- Après une défaite ou un départ en hélicoptère (pas au défi du jour) : 5 nuits survécues ou plus → 1 carte à choisir parmi 3 ; 10 ou plus → 2 parmi 3 ; 20 ou plus → les 3. Tirage parmi les cartes achetables pas encore débloquées (jamais les cartes de victoire), moins de 3 si presque tout est débloqué.
- Écran « Récompense » : les 3 cartes arrivent face cachée (dos de carte, sans halo) ; on touche pour retourner (animation 3D), le halo dit la rareté (commune vert, rare bleu, épique violet, légendaire orange) ; on retouche pour prendre, avec une fenêtre de confirmation.
- Le tirage est enregistré dès la fin de partie (`META.gift`) : fermer le jeu ne permet pas de retirer, l’écran revient au prochain passage par l’accueil.
- Prix : commune 20, rare 45, épique 90, chef 130 (total pour tout acheter : environ 5 600 points au lieu de 4 300).

**v165** : curseurs PC. Avec une souris, le jeu affiche ses propres curseurs (32 px, `assets/cursors/`) : normal, clic possible, pose interdite (carte sélectionnée qui ne peut pas aller sur cette case) et glisser. Trois styles au choix dans les options (Survivant par défaut, Rouille, Zombie) ou le curseur du système. Options : case « Plein écran » (même effet que le bouton du haut) et touche F.

**v166 : la nuit plus spectaculaire** (affichage seulement, règles inchangées)
- Mur qui cède : éclats de son matériau, secousse, et au plus une fois toutes les 12 s un zoom sur la brèche et « LE MUR CÈDE ! ».
- Multi-éliminations : comptées par attaque (une même unité, un même piège ou une même réaction), plus par tour. 2 = Doublé, 3 = Triplé, 4-5 = Carnage ×N, 6 et plus = MASSACRE ×N avec un petit ralenti et zoom. Elles récompensent le placement (zombies entassés dans un couloir), pas le nombre total de zombies.
- Couloirs de mort : le jour, les cases du chemin probable des zombies couvertes par au moins 2 unités qui attaquent sont teintées en rouge (plus foncé à 3 et 4+, avec une cible dès 3) ; la nuit, la teinte reste discrète. Calcul dans le moteur (`Z.killZones`), sans effet sur les règles.

**v192 : vraies musiques** (ElevenLabs, voir `CREDITS.md`). Boucles : menu (accueil, collection, options), jour (pose des cartes), nuit, boss (nuits de boss, nuit rouge et nuit sanglante). Une fois : aube (écran de l’aube), défaite, victoire (avec l’hélicoptère). Fondu enchaîné entre les morceaux et à chaque tour de boucle ; la boucle baisse pendant l’aube. Réglage « Musique et ambiance ». Les insectes, chouettes et zombies lointains restent sous la musique de nuit ; la nappe et les notes générées en code ne servent plus que si le fichier ne charge pas. Le son se coupe quand le jeu passe en arrière-plan.

**v230 : quatrième série d’animations** (`src/game-fx3.js`, validée par Amine ; affichage seulement, coupé si le système demande moins d’animations, allégé en Mode économie)
- Gel court et ralentis : retirés en v269 (Amine) : la nuit ne s’arrête et ne ralentit jamais, même brièvement, pour garder le rythme.
- Morts selon l’arme : lance-flammes et feu (cendres et braises qui montent, corps calciné), explosions (morceaux projetés, restes au sol), arbalète (flèche plantée dans le corps), corps à corps (trait de lame) ; les autres gardent la giclée rouge.
- Corps et douilles au sol jusqu’à l’aube : chaque arme à feu éjecte une douille ; le rayon de l’aube fait partir corps et douilles en fumée.
- Pluie (nuit « Pluie ») et orage (« Coupure de courant ») visibles : gouttes sur tout le plateau, éclairs toutes les 5 à 12 s qui éclairent la horde, tonnerre.
- Réactions : les voisins sursautent quand un survivant tombe ; l’unité qui fait un carnage lève le poing (deux sauts), toutes le font à la mort d’un boss.
- Le jour, une unité au hasard fait un petit geste toutes les 1,5 à 3,5 s (regarder autour, petit saut, se retourner).
- À la tombée de la nuit, la lumière de l’abri s’allume en vacillant.
- Ordinateur (style artiste) : le plateau avance doucement (jusqu’à +1,8 %) quand la horde approche de l’abri.

**v191 : interface et animations** (affichage seulement, règles inchangées ; tout est réduit en Mode économie)
- Avant → après : une carte choisie montre sur chaque unité qu’elle améliore ce qui change (équipement, soin : ⚔ et ♥ avant → après ; fusion : ★★ sur les unités absorbées ; évolution : ✦ et le nom sur le partenaire).
- Zones non couvertes : un bouton en haut (cadre avec un rond) colore en rouge, le jour, les cases du chemin des zombies qu’aucune unité qui attaque n’atteint. Le choix est gardé.
- Bouton de la nuit : il brille et pulse quand plus aucune carte de la main n’est payable, et reste un peu terne tant qu’il reste de quoi jouer.
- Nuit rouge : petite cinématique (ciel rouge, caméra qui avance, « NUIT ROUGE » et le titre tapé à la machine, rugissement lointain).
- Gros zombie abattu (Gonflé, Blindé) : zoom à l’endroit, au plus une fois toutes les 5 s ; boss : zoom plus long.
- Maison touchée : les bords de l’écran s’allument en rouge un court instant.
- Aube : un rayon de soleil balaie la carte en diagonale ; les zombies encore debout restent figés et partent en fumée quand il les touche.

## v406 : rareté et puissance, effets spéciaux des légendaires (décision d’Amine, 12/12/2026)

- Règle : la puissance suit la rareté. Commune = référence, rare = un peu plus forte ou un petit effet, épique = un mécanisme unique, légendaire = **un effet qu’aucune autre carte n’a** (et environ 1,5 fois une commune).
- Les 8 légendaires qui n’étaient que des chiffres plus gros reçoivent un effet :
  - La Dompteuse : chaque tir étourdit le zombie 1 tour (pas les boss).
  - Akela : une fois par nuit, réarme chaque piège bloqué ou émoussé à 2 cases ou moins.
  - Calibre 50 : 2 tirs au lieu de 3 (il était le tireur le plus fort), mais chaque balle touche aussi le zombie juste derrière.
  - L’Œil des secours : double dégâts contre les boss et les Sapeurs.
  - Toubib des secours : une fois par nuit, relève avec la moitié de ses PV une unité qui tombe à 3 cases ou moins.
  - Champ de mines : se réarme tout seul à chaque aube.
  - Pluie de caisses : en plus, la prochaine carte jouée du jour coûte 0.
  - Radio des secours : en plus du +1 dégât, les tireurs collés à l’abri tirent une fois de plus tous les 3 tours.
- Suite prévue : recaler les communes trop fortes (Baril surprise, Caniche savant, Clown de rodéo, Croc-de-loup) et les rares et épiques trop faibles (Meute bleue, Frère Carillon, Chien rieur, Gueule de pieux, Butane, Réveil-matin, Lanceuse de couteaux).

## v408 : cartes recalées selon leur rareté (décision d’Amine, 12/12/2026)

- Communes trop rentables : Baril surprise 1 → 2 énergie ; Caniche savant 1 → 2 énergie ; Clown de rodéo 10 → 8 PV et bonus des tireurs sur le zombie provoqué +2 → +1 ; Croc-de-loup 12 → 9 dégâts ; Fend-la-Bûche 5 → 4 dégâts mais 7 → 8 PV (pour qu’il survive toujours à la nuit 1 du tutoriel).
- Rares renforcées : Meute bleue 3 → 2 énergie ; Frère Carillon 2 → 3 dégâts ; Chien rieur 5 → 9 PV ; Biathlète 5 → 6 dégâts ; Gueule de pieux 7 → 14 dégâts ; Bélier pendu 10 → 14 dégâts ; Fumée rouge 3 → 5 actions.
- Épiques renforcées : Lanceuse de couteaux 2 → 3 dégâts ; Bazooka : roquette de 4 dégâts sur le groupe le plus serré (case et autour), toujours 5 fois plus contre les gros ; Tour à éclairs : 4 zombies au lieu de 3 ; Réveil-matin 3 → 2 énergie et 12 → 15 dégâts ; Butane 5 → 12 dégâts.
- Commune faible : Sœur Pistole 1 → 2 dégâts.
- Murs et soigneurs non touchés : le test d’équilibrage ne sait pas encore les mesurer.

## v411 : soutiens, un rôle par carte et une progression (décision d’Amine, 12/12/2026)

- Pas de montée gratuite des soins avec la frénésie (refusée par Amine) : les soutiens montent comme les autres, par les niveaux.
- **Expérience des soutiens** : 5 PV soignés ou réparés comptent comme 1 zombie tué (`Z.xpOf`). La fiche d’une unité de soutien affiche ses PV soignés ou réparés et la barre du niveau suivant.
- **Arbre Métier des réparateurs** (techniciens posés comme unités) : Clé de 12 (+1 réparation), Double poste (2 défenses par tour), Maître d’œuvre (défenses voisines +2 PV max).
- **Portée** : plus aucun soigneur au corps à corps ; les soigneurs, fragiles, soignent à 2 ou 3 cases. Seuls les réparateurs travaillent au contact, derrière leur mur.
- **Rôles** : Sœur Bicyclette soin ciblé (inchangée) ; L’Infirmière soin d’urgence (3 PV tous les 2 tours, seulement sous la moitié des PV, 3 cases) ; Sœur Alambic soin de zone (+1 PV à toutes les unités à 2 cases, tous les 2 tours) ; La Rubanière soin des tanks (+3 PV sur un Tank à 3 cases, sinon +1) ; Le Marabout soin de groupe (+2 PV à toutes les unités à 2 cases tous les 3 tours, plus « 1 PV de moins par coup ») ; La Mère Abbesse soin polyvalent (unités d’abord, sinon la défense la plus abîmée, 3 cases) ; Mécano stock-car blindage (une défense pleine gagne jusqu’à +4 PV max) ; Bricoleur du dimanche répare la maison (+2 PV à l’aube) ; Le Roi de la casse reconstruction (une défense voisine détruite se relève à moitié, une fois par nuit).
- Rythme mesuré (route nord, 12 parties, nuits 1 à 10) : un soigneur seul gagne environ autant d’expérience qu’un tireur (11 à 13 contre 14 à la nuit 10) ; la Rubanière près d’un Tank environ 30 ; la Mère Abbesse, qui soigne 2 PV par tour, environ 70.

## v412 : montée de niveau visible (décision d’Amine, 12/12/2026)

- La nuit, quand une unité franchit un seuil d’expérience (kills, ou soins et réparations), une colonne de lumière dorée monte sur elle, un anneau s’élargit au sol, « NIVEAU N » s’affiche au-dessus et le son de niveau joue. La nuit ne s’arrête pas.
- Le jour, tant qu’une unité a un point de talent à dépenser, deux chevrons dorés de grade flottent (v413, dorés depuis la v443, demande d’Amine) au-dessus de sa tête (ils remplacent le petit « + » du coin de la case), et « Affronter la nuit » porte une pastille « N talents ».
- Pas de récapitulatif à l’aube ni d’ouverture automatique de l’arbre de talents (options écartées par Amine).

## v418 : combos d’éléments, version 1 (décision d’Amine, 13/12/2026)

Amine veut des combos actifs, pas des effets passifs : des surfaces au sol réagissent aux éléments (feu, courant, explosion). Les pièges communs posent les surfaces, les unités et réactions les déclenchent. Chaque combo affiche son nom en grand, avec son son.

- **Flaque d’essence** (ancienne Nappe de feu, même carte) : ralentit les zombies (1 tour) sans s’user. Au premier feu (zombie en feu de n’importe quelle source, tir de feu, cocktail, explosion, Allumette), **toute la flaque reliée s’embrase** (« Embrasement ») : 6 dégâts aux zombies sur et autour, ils brûlent 3 tours, puis la flaque brûle 3 tours (2 dégâts par tour). Brûlée, elle reste sèche jusqu’à l’aube, où elle se remplit.
- **Boule de feu** : une explosion sur de l’essence porte une case plus loin (rayon 2) et enflamme tous les zombies soufflés.
- **Butane** : frappée, elle ne saute plus seule, elle **fuit** : nuage de gaz sur sa case et autour, 5 tours. Le feu ou une explosion fait sauter tout le nuage relié (« Déflagration ») : 12 dégâts à chaque zombie dedans, qui brûle 3 tours, et le souffle fait sauter les pièges explosifs et allume l’essence autour. Soufflée par une explosion voisine, elle saute comme avant.
- **Bouche d’incendie** (nouveau piège commun, 1 énergie, durable, illustration provisoire de la Pompe du puits) : mouille sa case et autour. **Électrocution** : un courant qui arrive dans l’eau (Grillage électrifié ou mur de métal électrifié frappé, arcs de la Tour à éclairs et du Survolté) frappe tous les zombies de l’eau reliée à 2 cases : 3 dégâts, étourdis 2 tours (pas les boss). **Vapeur** : le feu touche l’eau, les zombies autour s’éteignent et perdent 2 tours.
- **Pluie** : tout le plateau est mouillé (le feu ne prend toujours pas).
- **Allumette** (ancien Brasier, rare, 1 énergie) : les zombies de la zone visée brûlent 3 tours, et toute l’essence et tout le gaz du plateau s’enflamment. Elle ne laisse plus de flaques en feu.
- **Orage** : la foudre frappe les zombies dans l’eau (4 dégâts, tous sous la Pluie) ; il éteint les flammes mais laisse les flaques d’essence.
- Le Molotov et les cocktails de La Barmaid allument la surface où ils tombent ; le Bombardement et les roquettes font sauter le gaz et l’essence. Le Géant de feu enflamme enfin ses cibles (annoncé sur la carte, jamais appliqué avant).
- **v420 (demande d’Amine)** : les flaques voisines de même type (essence, eau, gaz) se dessinent comme une seule flaque, sans couture ; pour les règles, elles agissaient déjà ensemble (une flaque reliée s’embrase ou s’électrise d’un coup).
- **v422 (demande d’Amine)** : la Flaque d’essence et la Bouche d’incendie se **tracent** comme les défenses (Bouche d’incendie retirée en v423) : une carte pose 4 flaques d’essence ou 2 Bouches d’incendie dans la journée (1ʳᵉ pose payée, les suivantes gratuites), une par une ou d’un glissé en ligne. Elles restent sur le plateau d’une nuit à l’autre. Les flaques en feu des pneus gardent leur propre marque (`blaze`) et s’éteignent à l’aube.
- **v423 (Amine : « la bouche d’incendie c’est trop », « une seule bouche à poser »)** : la Bouche d’incendie ne se trace plus : une carte = une bouche, qui mouille sa case et les 8 autour. Seule la Flaque d’essence se trace (4 flaques par carte).
- **v424 (choix d’Amine)** : l’eau seule ralentit : un zombie qui entre dans l’eau d’une Bouche d’incendie perd 1 tour (pas les boss, et pas sous la Pluie, où tout le plateau est mouillé).
- **v425 (demande d’Amine)** : flaques en relief (bord sombre creusé et ombre portée, reflet du ciel qui glisse sur l’eau, éclats clairs sur l’eau et l’essence) ; la Bouche d’incendie devient un vrai objet 3D (borne rouge en fonte, bouchons, chaîne, bande blanche, jet d’eau quand elle agit), avec un dessin de repli en Mode économie.
- **v426 (décisions d’Amine)** : une Flaque d’essence allumée brûle **jusqu’à la fin de la nuit** (2 dégâts par tour), puis elle a disparu à l’aube (sa carte est déjà à la défausse : c’est sa durabilité) ; une flaque jamais allumée reste. La Bouche d’incendie **bloque et a 10 PV** : les zombies peuvent la détruire ; détruite, son eau reste jusqu’à l’aube puis sèche.
- **v427 (choix d’Amine sur une page de démo)** : animations des combos. Embrasement : le feu **court de case en case** dans la flaque depuis la case touchée (170 ms par case). Électrocution : une **onde bleue traverse l’eau** depuis le point touché, avec des étincelles sur les bords, et frappe chaque zombie quand elle l’atteint ; le zombie clignote en bleu (3D). Déflagration : le nuage vire au jaune puis à l’orange depuis l’impact, éclair blanc, onde de choc, fumée noire. Vapeur : jet de vapeur blanche. Foudre : éclair du ciel sur l’eau, plateau blanchi. Boule de feu : gouttes enflammées projetées sur l’essence voisine. Les règles ne changent pas.
- **v428 (combos, version 2, go d’Amine)** : **Bidon d’huile** (piège commun, 1 énergie, se trace en 3 cases) : ralentit comme l’essence ; un zombie repoussé sur l’huile glisse jusqu’au bout de la flaque puis d’une case, et déclenche le piège où il s’arrête (**Glissade**, pas les boss) ; au feu elle s’embrase comme l’essence et brûle à 3 par tour. **Fumée verte** : laisse un nuage 3 tours ; le feu ou une explosion le rend toxique (**Fumée toxique**, 2 dégâts par tour). **Extincteur** (réaction rare, 2 énergies) : gèle les zombies de la zone 3×3 2 tours (1 pour un boss), les éteint et éteint les flaques en feu ; le prochain coup de 4 ou plus sur un zombie gelé le brise, dégâts doublés (**Bris de glace**). L’Allumette enflamme aussi l’huile et la fumée. Illustrations provisoires : Bidon d’huile = Jerrican, Extincteur = Inondation.
- **v429** : les cartes qui déclenchent un combo le disent : sur la grande carte, une ligne « Combo : … » (feu : allume l’essence, l’huile, le gaz et la fumée ; courant : électrocute dans l’eau ; explosion : fait sauter le gaz, embrase l’essence et l’huile ; poussée : fait glisser sur l’huile) ; en petit, une pastille COMBO. Liste calculée par `Z.comboTags`. Le gaz et la fumée sont dessinés en relief (ombre au sol, boules éclairées par le haut).
- **v430 (combos, version 3)** : **Sang** : un zombie tué, un zombie qui saigne (Tessons) et le Steak pendu laissent du sang sur leur case jusqu’à l’aube. **Curée** : les chiens (Chien, Meute, K9, Brigade canine, Chien rieur) visent d’abord un zombie qui saigne ou sur du sang et lui mordent +2. **Ligne à haute tension** : la ferraille (Ronces de fer, Croc-de-loup, Croc-d’ours) reliée à un Grillage électrifié alimenté est sous tension : le zombie qui marche dessus est électrocuté (dégâts du Grillage) et le courant passe dans l’eau. **Professeur Volts** : l’eau qui touche un Grillage électrifié ou de la ferraille sous tension électrocute ses zombies tous les 2 tours.
- **v431 (choix d’Amine)** : pas de nouveau chef Pyromane : son pouvoir va au **Géant de feu** (évolution existante). Tant qu’il est sur le plateau, les flaques en feu (essence, huile) font +2 dégâts par tour et l’Embrasement fait double dégâts (12).
- **v433 (Amine)** : une flaque d’essence ou d’huile qui a brûlé ne disparaît plus d’un coup : à chaque aube, elle s’éteint et perd une case (4, 3, 2, 1, puis plus rien). Elle peut se rallumer la nuit suivante. Remplace la règle v426 « brûlée, elle a disparu à l’aube ».
- À venir (accord d’Amine pour tout) : version 2 (huile et Glissade, fumée toxique, Extincteur et gel), version 3 (sang et Curée, ferraille et Ligne à haute tension, Pyromane et Professeur Volts).

## v421 : défis de déblocage et légendaires qui cassent le jeu (décision d’Amine, 13/12/2026)

Inspiré des jeux à succès (Balatro, Vampire Survivors : on débloque par des défis, et on a le droit de casser le jeu).

- **Défis** (`DEFIS`, `data-partie.js`) : les 25 épiques et les 7 chefs légendaires ne s’achètent plus et ne sont plus offerts en fin de partie. Chacun se gagne en réussissant son défi, qui annonce son style (« Tuer 5 zombies d’un seul coup » → Réveil-matin, « Tuer 120 zombies avec la Police » → La Dompteuse…). Genres : nuits tenues, zombies tués par une faction ou une catégorie en une partie, PV soignés ou réparés, survivants d’une faction en même temps, zombies tués d’un coup ou en une nuit, fusion, boss, reliques, ferraille, zombies tués par un même survivant. Vérifiés après chaque pose, chaque nuit et chaque coup multiple (`Z.defisReussis`, `defiCheck` dans `game.js`), pas pendant le défi du jour ni en mode test. Bandeau « Carte débloquée » ; dans la collection, la carte verrouillée affiche son défi. Les cartes déjà possédées le restent. Communes et rares : toujours achetables.
- **Légendaires qui multiplient** (`chefMult`, `chefSoinMult`, `engine.js`) : chaque chef en jeu double quelque chose, et les doublements se cumulent (entre eux et avec la Mutation génétique) :
  - La Dompteuse : un zombie qu’elle étourdit prend double dégâts ;
  - Akela : les pièges à 2 cases ou moins de lui font double dégâts ;
  - La Reine du rodéo : à 3 marques de Fer rouge, le zombie prend double dégâts ;
  - La Présidente : les unités collées à elle font double dégâts ;
  - Monsieur Terminus : les Cheminots font double dégâts aux zombies sur les routes ;
  - La Mère Abbesse : les soins donnés à 3 cases ou moins d’elle sont doublés ;
  - Le Roi de la casse : réparations doublées pour les défenses et postes à 2 cases ou moins de lui.
- **Mode infini sans plafond** : après la nuit 30, les plafonds des bonus du joueur sautent (Méditation du Moine, bonus des techniciens sur les pièges, marques du Fer rouge sur les boss). Les malus (curée) restent plafonnés.
- **Le montrer** : un coup de 25 dégâts ou plus s’affiche en très gros chiffre orange et secoue l’écran ; la fiche de fin montre le « plus gros coup » de la partie (à la place du nombre de reliques).

## v437 : 9 légendaires au lieu de 15 (décision d’Amine, 17/12/2026)

- Restent légendaires : les 7 chefs de faction (ceux qui doublent) et deux cartes de victoire sans équivalent, Pluie de caisses et Terre brûlée.
- Passent épiques (toujours cartes de victoire, mêmes déblocages en Mutation, jamais à l’aube) : Calibre 50, L’Œil des secours, Toubib des secours, Champ de mines, Radio des secours, Le Mastodonte. Leur force correspond à celle d’une épique, sans changement de chiffres.
- Akela : 3 dégâts par tour (au lieu de tous les 2 tours) et 6 PV (au lieu de 4), pour tenir au front près de ses pièges.
- La Présidente : son rythme joue tous les 2 tours, comme le Coach (avant : tous les 3 tours, moins bien qu’une épique).

## v438 : cartes spéciales jouables en mode Survie (décision d’Amine, 17/12/2026)

- Depuis la v368 (Survie seul mode), les spéciales gagnées ne se jouaient plus : titulaires et cartes de l’aube ne prenaient que la carte normale.
- Maintenant, automatiquement : une spéciale possédée remplace sa carte normale, au départ (titulaires) comme à l’aube. 5 au plus par partie (`ED_MAX`), une seule par carte (le 2ᵉ exemplaire reste normal). Si plusieurs éditions d’une carte sont possédées, la plus forte passe : Fantôme, Dorée, Blindée, Ensanglantée, Holographique (`edSwap`, `game.js`).
- À l’aube, la spéciale proposée a son cadre et son halo d’édition, et la ligne « Spéciale Dorée : +1 dégât » sous la carte.
- Toujours sans spéciale : défi du jour, démo, mode test, tutoriel.

## v440 : une seule Fantôme à la fois (décision d’Amine, 19/12/2026)

- Problème : avec plusieurs Fantôme possédées, le deck pouvait en recevoir jusqu’à 5, alors qu’une seule unité Fantôme compte hors limite sur le plateau (`FAN_MAX`) : les autres n’étaient que des cartes normales.
- Maintenant : le deck ne contient qu’**une Fantôme à la fois** (pioche, main, défausse et plateau). Une autre carte dont tu possèdes la Fantôme prend son édition suivante possédée (Dorée, Blindée, Ensanglantée, Holographique), sinon reste normale. Si la Fantôme est jetée au troc, une nouvelle peut revenir à l’aube (`edSwap`, `game.js`).

## v441 : l'épouvantail prime sur les tanks (décision d’Amine, 19/12/2026)

- Avant : un zombie visait l'attirant le plus proche (épouvantail ou tank), et restait accroché au tank qu'il visait.
- Maintenant : un zombie à portée d'un épouvantail (Monsieur Paille 2 cases, Bal des épouvantails 3 cases) le vise, même si un tank est plus près, et lâche le tank auquel il était accroché. Le tank garde les zombies hors de portée de l'épouvantail.
- Restent au-dessus : le Porte-voix et la Provocation du Fermier à la fourche (2 tours, sur le zombie touché).

**v445 (Amine) : vraies capacités pour les tanks qui ne faisaient que pousser.** La poussée vers les pièges n’était pas une capacité propre. L’Hercule (Clé de bras), le Rempart du 7 h 12 (Mur humain), le Roi du pogo (Fosse), le Grand Numéro (Numéro de dressage) et le Géant du ring (Tombé) ont chacun un pouvoir lié à leur personnage ; les évolutions ont les plus forts (puissance selon la rareté). La poussée ne déclenche plus les pièges.

## v448 : le carnet des combos et des évolutions (décision d’Amine, 20/12/2026)

- Maquette validée : https://claude.ai/artifact/WbEpFY7XaZStPc4jFnwjNe. Le carnet s’ouvre depuis la Collection (boutons « Combos » et « Évolutions »), en deux onglets.
- **Combos** (`Z.COMBOS`, 11 aujourd’hui) : la première fois qu’un combo se déclenche, il entre dans le carnet, rapporte **+10 points de survie** et révèle un indice d’évolution ; un bandeau l’annonce sans arrêter la nuit. **Aucun total affiché** (Amine : « 11/11 » donnerait l’impression d’un jeu limité) : l’onglet dit « Combos (5) », et la liste finit par « D’autres combos restent à découvrir… ». Les 2 prochains combos non trouvés montrent leur premier élément (« Feu + ? »).
- **Maîtrise** : chaque combo a une médaille (trouvé, bronze, argent, or) selon son record : l’ampleur d’un seul combo pour Embrasement (cases), Boule de feu, Déflagration, Électrocution, Vapeur, Foudre (zombies) ; le nombre total de déclenchements pour les autres. Chaque nouvelle médaille révèle un indice de plus.
- **Évolutions** : le total reste affiché (4/16), c’est une collection à compléter. Une évolution est cachée (« ? ») tant qu’aucun indice ne la révèle ; un indice montre sa silhouette et une des deux cartes, un second indice la deuxième carte.
- Pas encore fait (dans la maquette) : les récompenses de paliers (cadre, dos de carte, titre).
- **v451 (demande d’Amine : « utilise les boutons et panneaux du jeu »)** : le carnet reprend les onglets des Options, les tuiles et les lignes des Succès, et les bulles d’astuce ; plus de style à part.


## v453 : nuit épurée, combos lisibles (décision d’Amine, 20/12/2026)

- Le joueur doit toujours comprendre ce qui se passe, sans bandeau ni panneau en plus : l’interface s’épure.
- La nuit, les petits mots (« Réarmé », « Esquive ! »…) deviennent un éclat de couleur ; restent les chiffres de dégâts, les combos, les boss, l’abri touché, les unités blessées, la brèche.
- Un combo montre sa cause : un trait part de la carte qui le déclenche jusqu’à la zone, les 2 cases clignotent, puis un seul nom, plus gros. Un même combo ne s’affiche qu’une fois toutes les 5 s (il compte quand même pour le carnet).
- Une couleur par élément, partout : orange feu/essence/explosion, ambre huile/poussée, bleu eau/courant, vert gaz/fumée, rouge sang/curée. Pastille de cette couleur sur les petites cartes (à la place de l’étiquette « COMBO »).
- Le jour, la carte tenue entoure d’un halo les cartes du plateau avec qui elle ferait un combo.

## v459 : plans de construction (décision d’Amine, 22/12/2026)

- But : donner plus de place à la construction. Certaines formes de défenses et de pièges forment un **plan** : son nom s’affiche sur ses cases quand il se forme, le jour, et il donne un bonus la nuit. Les formes sont relues à chaque tour : un mur qui tombe peut casser un plan.
- **Rempart** : au moins 4 défenses en ligne droite (un tireur perché garde son mur dessous) ; chacune perd 1 PV de moins par coup (au moins 1, pas contre les boss).
- **Fortin** : un tireur dans un enclos (la horde ne peut pas l’atteindre sans casser une défense) : +1 portée. Quatre défenses autour d’une case suffisent, car les zombies ne passent pas en diagonale entre deux murs.
- **Chicane** : un piège (qui ne bloque pas) avec une défense de chaque côté, face à face : +3 dégâts.
- **Nid de tireur** : un tireur perché sur un mur qui fait partie d’un Rempart : +1 dégât.
- v460 : le jour, chaque plan est encadré en doré sur le plateau, avec son nom sur une étiquette (le nom qui flottait une seconde ne se lisait pas).
- Carnet, onglet **Plans** : la première fois qu’un plan se forme, +10 points de survie et un indice d’évolution, comme un combo. Chaque nuit commencée avec un plan compte pour sa médaille (bronze 3 nuits, argent 10, or 25). Les plans pas encore trouvés montrent un indice (« Un piège bien encadré… »).
- Autres pistes proposées et pas faites : murs qui progressent et se réparent un peu à l’aube, renforcer les murs avec la ferraille, chemin de la horde visible le jour.

## v461 : roue d’actions sur le plateau (décision d’Amine, 22/12/2026)

- Toucher un élément posé (unité, piège, mur), le jour ou pendant la pause de la nuit, ouvre une petite roue de boutons ronds autour de lui (maquette A choisie par Amine).
- Chaque action a toujours la même place : en haut l’action du moment (Talents, en doré avec le nombre de points ; ou Réarmer pour un piège bloqué, 1 énergie), à droite Déplacer, en bas Fiche (la carte en grand), à gauche ce qui retire l’élément (Rappeler pour une unité, Désamorcer en rouge pour un piège). Au bord de l’écran, un bouton prend la première place libre.
- Pendant la pause de la nuit : Déplacer et Fiche seulement. Toucher une case bleue déplace toujours l’élément directement ; « Déplacer » replie la roue pour dégager les cases. Retoucher l’élément ferme la roue.
- v464 (demande d’Amine) : boutons rapprochés de l’élément (ils touchent sa case) et reste du plateau légèrement flouté et assombri pour les faire ressortir (sans flou en Mode économie).
