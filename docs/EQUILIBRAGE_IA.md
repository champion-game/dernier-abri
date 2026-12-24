# Dernier Abri : dossier d'équilibrage

## Consigne pour l'IA

Tu es game designer spécialisé en équilibrage de roguelites et de tower defense.
Voici toutes les règles et toutes les valeurs du jeu « Dernier Abri ». Analyse-les et propose un équilibrage.

Objectifs du créateur :
- La survie est sans fin : le score est le nombre de nuits survécues.
- Les zombies doivent devenir de plus en plus puissants. Le joueur doit pouvoir suivre cette montée en construisant de bons combos (factions, voisins, niveaux, fusions), sans jamais la dépasser durablement. Il ne faut pas plafonner les combos.
- Les zombies doivent arriver jusqu'au corps à corps : les tirs ne doivent pas tout tuer avant.
- La construction (murs, pièges) doit être aussi importante que les troupes.
- Chaque carte doit avoir une raison d'être jouée ; aucune ne doit dominer.

Ce que j'attends de toi :
1. Les déséquilibres que tu repères (cartes trop fortes ou trop faibles, bonus qui s'emballent, courbe de difficulté), avec le calcul qui le montre (par exemple dégâts par tour et par énergie).
2. Des modifications chiffrées et précises (« Tireur : 2 → 1 dégât »), classées par priorité.
3. Pour chaque modification, l'effet attendu sur la partie.
4. Si tu proposes une nouvelle règle, décris-la en une ou deux phrases simples.

## Règles générales

- Plateau de 11×11 cases, l'abri au centre (10 PV). Le bord est une forêt infranchissable, sauf 4 routes au milieu de chaque bord : les zombies n'entrent que par ces routes.
- Chaque jour : 4 énergie, pioche de 5 cartes (main de 8 au maximum). On pose des cartes autour de l'abri, puis la nuit se joue toute seule en temps réel, tour par tour.
- Deck fermé de 20 à 30 cartes, construit avant la partie avec les cartes débloquées. Exemplaires max : commune 3, rare 2, épique 1, légendaire 1.
- Deck de départ : Planches clouées, Planches clouées, Planches clouées, Grillage électrifié, Vieille guimbarde, Miss One-Colt, Miss One-Colt, Miss One-Colt, La Biathlète, Fend-la-Bûche, Fend-la-Bûche, Chien moqueur, Sœur Bicyclette, Croc-de-loup, Croc-de-loup, Galette d'acier, Garde-manger, Caisse à outils, L'Ananas, L'Ananas.
- À l'aube : choisir une carte du deck à avoir en main le lendemain, un événement à choix, et un troc contre de la ferraille.
- On peut déplacer une unité par jour.
- L'abri perd des PV quand un zombie l'atteint ; à 0 PV la partie est perdue.

### Constructions
- Cartes à tracer : Planches clouées, Grillage électrifié, Mur de sacs, Pneus peints, Barrière de piste, Mur de portières, Ronces de fer, Pieux taillés, Le Fourgon de fer, Flaque d’essence, Bidon d’huile. Une carte donne 4 cases pour la journée (3 pour Pneus peints, Barrière de piste, Mur de portières), pour le prix de la carte. Les cases se posent une par une ou en ligne ; la carte part à la défausse une fois ses cases posées ou le soir.
- Les autres pièges restent en main la journée et se reposent à leur prix normal.
- Des murs voisins forment un rempart : chaque mur garde ses PV (le mur frappé encaisse) et gagne +1 PV max par mur voisin relié, jusqu’à +3.
- Les zombies calculent leur chemin : entrer sur une case libre coûte 1, sur un mur ou une unité coûte ses PV (pour un rempart, les PV de tout le rempart). Ils contournent si le détour coûte moins cher que de casser.

### Rôles
- Tank : les zombies à 3 cases ou moins le visent au lieu de l'abri ; il bloque 1 coup sur 3 ; les soins sur lui sont doublés.
- DPS : +1 dégât s'il a un Tank voisin.
- Escouade : une unité qui a, avec ses voisins, un Tank, un Soin et un DPS gagne +1 dégât (ou +1 soin).

### Bonus de dégâts (ils s'additionnent sans plafond)
Dégâts d'une attaque = dégâts de base + projecteur voisin (+1) + niveaux (+1 par niveau d'attaque) + étoiles de fusion (+1 par étoile) + trait (Précis +1, Aguerri +1 après 10 kills) + souvenir d'héritage (+1) + solidarité (+1 par paire de voisins de la même faction, sans limite) + faction au palier 1 (+1 pour Militaires, Bricoleurs, Soignants ; +1 au corps à corps pour Fermiers) + faction au palier 3 (+1 pour toute la faction) + alliance chasse (+1 au corps à corps) + Tank voisin pour un DPS (+1) + escouade (+1).
Pour une unité qui tire ou mord plusieurs fois, ce bonus total compte une fois par attaque et se répartit entre les coups.
Le Chef de groupe et le Maire donnent des attaques en plus ; la carte Adrénaline double les attaques pendant 3 tours.

### Progression des unités
- Niveaux : à 20 zombies tués, puis 25, 30, 35… de plus (sans plafond), une unité choisit +1 dégât ou +3 PV.
- Fusion : 3 unités identiques avec le même nombre d'étoiles fusionnent en une unité avec une étoile de plus (+120 % des PV de base et +1 dégât par étoile, sans plafond).
- Évolutions secrètes (deux cartes côte à côte → une unité unique) : Le Grand Numéro = L'Hercule + Chien moqueur ; Le Géant de feu = Cracheur de feu + Butane ; Voiture-fortin = Vieille guimbarde + Bunker de jardin ; Manège à balles = Miss One-Colt + Mécano stock-car ; L'Illuminé = Le Moine voisin + L'Exorciste ; L’Express de minuit = Le Fourgon de fer + Le Rempart du 7 h 12 ; Miss Two-Colts = Miss One-Colt + La Barmaid ; La Reine des fauves = La Dompteuse + Madame Pompon ; Le Géant du ring = L'Hercule + Videur du chapiteau ; Le Gladiateur punk = Videur du chapiteau + Clown de rodéo ; Le Survolté = Professeur Volts + Professeur Hertz ; Les Chiens farceurs = Chien moqueur + Chien rieur ; Le Bal des épouvantails = Monsieur Paille + Clown de rodéo ; Le Grand Final forain = Baril surprise + Brasero forain ; Le Convoi des secours = Le Mastodonte + Calibre 50 ; Le Roi du pogo = Rangers d’Acier + Clown de rodéo.
- Traits aléatoires des survivants : Costaud (+2 PV), Fragile (−1 PV), Précis (+1 dégât), Myope (−1 portée), Increvable (survit une fois à un coup fatal), Coriace (récupère 1 PV à chaque aube), Aguerri (+1 dégât après 10 zombies tués).

### Synergies entre cartes
Écrites dans la capacité de chaque carte : Renfort (tant qu'elle est sur le plateau), À la pose (depuis la main), Dernier souffle (quand l'unité tombe la nuit). Voisin = les 8 cases autour.

### Reliques (une toutes les 5 nuits)
- Lunette de visée : Tes tireurs ont +1 portée.
- Manuel du trappeur : Tes pièges font +2 dégâts.
- Marmite de soupe : À chaque aube, l’abri récupère 1 PV.
- Grand sac à dos : Tu pioches 1 carte de plus chaque jour.
- Caisse de clous : Tes défenses ont +3 PV.
- Adrénaline : Tes unités au corps à corps font +1 dégât.
- Groupe électrogène : Plus de coupure de courant, Grillages électrifiés à 2 dégâts.
- Aimant : +3 ferraille à chaque aube.
- Sifflet de dresseur : Tes chiens ont +2 PV et +1 dégât.
- Trousse de chirurgien : Tes soins rendent 1 PV de plus.
- Gilet pare-balles : Tes tanks bloquent 1 coup sur 2 au lieu de 1 sur 3.
- Coffre de pillard : La boutique propose 6 cartes au lieu de 5.
- Carnet de troc : Améliorer une carte coûte 10 ferraille de moins.
- Ceinture de cartouches : Tu peux avoir 3 munitions anti-Colosse au lieu de 2.
- Pacte du sang : +1 énergie chaque jour, mais l’abri perd 1 PV à chaque aube.
- Appât vivant : +50 % de ferraille par zombie, mais +15 % de zombies.
- Sérum expérimental : La convalescence ne dure que 2 nuits.
- Cloche d’église : À chaque aube, toutes tes unités récupèrent 2 PV.
- Carnet de recettes : Tes fusions ne demandent que 2 unités identiques.
- Plan de l’abri : L’abri a +3 PV max.
- Insigne du sauveteur : +1 unité sur le terrain.
- Fanion des secours : +1 énergie chaque jour.

## La horde

- Nombre de zombies par nuit (nuits 1 à 10), puis + croissance par nuit au-delà :
  - Rôdeur : 2, 2, 4, 4, 4, 4, 5, 5, 5, 5 ; ensuite +0,6 par nuit
  - Coureur : 0, 0, 1, 1, 1, 1, 2, 2, 2, 2 ; ensuite +0,36 par nuit
  - Gonflé : 0, 0, 1, 1, 1, 1, 1, 1, 1, 1 ; ensuite +0,24 par nuit
  - Chien zombie : 0, 0, 0, 1, 1, 1, 1, 1, 1, 1 ; ensuite +0,24 par nuit
  - Rampant : 0, 0, 1, 1, 1, 1, 1, 1, 1, 1 ; ensuite +0,24 par nuit
  - Cracheur : 0, 0, 0, 0, 1, 1, 1, 1, 1, 1 ; ensuite +0,18 par nuit
  - Blindé : 0, 0, 0, 0, 1, 1, 1, 1, 1, 1 ; ensuite +0,24 par nuit
  - Hurleur : 0, 0, 0, 0, 0, 1, 1, 1, 1, 1 ; ensuite +0,15 par nuit
  - Sapeur : 0, 0, 0, 1, 1, 1, 1, 2, 2, 2 ; ensuite +0,2 par nuit
- Le Colosse : 58 PV, 1 la nuit 10, 2 la nuit 20, etc. Les nuits du Colosse se jouent en 2 vagues avec une pause pour déplacer ses troupes. Munitions anti-Colosse : 2 en stock maximum.
- PV des zombies : PV de base jusqu'à la nuit 3, puis +8 % des PV de base par nuit (additif, arrondi au-dessus). Le Colosse : 58 PV à la nuit 10, puis +8 % par nuit.
- Dégâts des zombies : +1 toutes les 20 nuits.
- Nuits de pression : toutes les 5 nuits, +25 % de zombies. Brèche : quand un zombie blesse l'abri, tous les autres avancent aussitôt d'une case.
- Pas de frénésie ni de multiplicateur exponentiel. Munition anti-Colosse : 15 dégâts + 25 % des PV max du Colosse.
- Mutations : toutes les 5 nuits, la horde gagne une mutation permanente au hasard : Peau épaisse (Les zombies ont +15 % de PV) ; Horde nombreuse (+15 % de zombies chaque nuit) ; Enragés (Les rôdeurs et les coureurs font +1 dégât par coup) ; Carapace (Les rôdeurs encaissent 1 dégât de moins par coup, sauf le feu et les explosions) ; Régénération (Les zombies récupèrent 1 PV tous les 3 tours) ; Putréfaction (En mourant, un zombie éclabousse les unités autour de lui : 1 dégât) ; Pas pressés (Les zombies lents et très lents avancent d’un cran plus vite).
- Événements de nuit possibles : Nuit calme ; Brouillard (Portée des tireurs −1) ; Pleine lune (+50 % de zombies) ; Pluie (L'essence ne brûle pas) ; Coupure de courant (La Poursuite, Grillage électrifié, Tour à éclairs et Projo de chantier inactifs) ; Horde affamée (Les rôdeurs deviennent des coureurs).
- Un tour de nuit : chaque unité attaque selon sa cadence, puis chaque zombie avance d'une case selon sa vitesse ou frappe ce qui le bloque.

### Zombies
| Zombie | PV de base | Dégâts | Vitesse | Capacité |
|---|---|---|---|---|
| Rôdeur | 17 | 1 | 1 case / 2 tours | lent |
| Coureur | 12 | 1 | 1 case / 1 tour | rapide |
| Gonflé | 45 | 2 | 1 case / 3 tours | très lent, 2 dégâts par coup |
| Chien zombie | 6 | 1 | 1 case / 1 tour | rapide et fragile |
| Rampant | 12 | 1 | 1 case / 2 tours | passe sous les défenses (barricades, épaves…) |
| Cracheur | 17 | 1 | 1 case / 2 tours | crache sur ce qui est à 2 cases devant lui, puis avance après 3 crachats |
| Blindé | 29 | 1 | 1 case / 2 tours | encaisse 1 dégât de moins par coup, sauf le feu |
| Hurleur | 23 | 1 | 1 case / 2 tours | appelle 2 rôdeurs en mourant |
| Sapeur | 18 | 3 | 1 case / 2 tours | fonce sur les murs et explose : 8 dégâts au rempart, 3 autour, même s’il est tué avant |
| Le Colosse | 58 | 2 | 1 case / 3 tours | boss de la nuit 10, et renfort des nuits 20 et 30 : 10 dégâts par coup sur tes défenses et tes unités (+2 toutes les 10 nuits), fonce tout droit et frappe l’abri sans mourir |
| La Mère | 50 | 2 | 1 case / 3 tours | boss de la nuit 20 : fonce tout droit et frappe comme le Colosse, pond un rampant tous les 4 tours (6 au plus) et en libère 2 en mourant |
| Le Patient Zéro | 42 | 2 | 1 case / 2 tours | boss final de la nuit 30 : plus rapide et plus fragile que le Colosse, frappe aussi fort ; les zombies à 2 cases de lui avancent bien plus vite (sauf les plus rapides) |

## Les cartes
Colonnes : coût en énergie, rareté, PV, dégâts par coup, portée (losange, en cases), cadence, rôle, capacité. ✦ = évolution secrète (ne se joue pas, se forme sur le plateau).


### Défenses

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Planches clouées | 2 | commune | 7 | — | — | — | — | Planches clouées : bloque les zombies, 7 PV |
| Vieille guimbarde | 2 | rare | 14 | — | — | — | — | Carcasse de voiture : bloque, 14 PV |
| Grillage électrifié | 2 | commune | 5 | — | — | — | — | Grillage électrifié : bloque, 5 PV, 1 dégât à chaque zombie qui le frappe |
| Mur de sacs | 2 | commune | 6 | — | — | — | — | Bloque, 6 PV, ne perd jamais plus de 1 PV par coup |
| Porte de chambre forte | 3 | épique | 18 | — | — | — | — | Bloque, 18 PV, seulement sur une case collée à l’abri |
| Pneus peints | 2 | rare | 8 | — | — | — | — | Bloque, 8 PV, laisse une flaque d’essence en tombant |
| Barrière de piste | 2 | commune | 7 | — | — | — | — | Barrières de police : bloque, 7 PV |
| Bunker de jardin | 3 | rare | 16 | 1 | 1 | chaque tour | — | Bloque, 16 PV, et tire sur les zombies au contact |
| Brasero forain | 2 | rare | 5 | — | — | — | — | Bloque. Tous les 2 tours, 1 dégât et feu aux zombies collés à lui. Renfort : le Cracheur de feu et la Barmaid collés à lui ont +1 portée |
| Mur de portières | 2 | commune | 9 | — | — | — | — | Panneaux de tôle : bloque, 9 PV |
| Pieux taillés | 2 | commune | 6 | — | — | — | — | Pieux taillés : bloque, 6 PV, 1 dégât à chaque zombie qui la frappe |
| Grille cadenassée | 2 | rare | 10 | — | — | — | — | Bloque, 10 PV, récupère 1 PV tous les 4 tours |
| Cages à cailloux | 3 | rare | 12 | — | — | — | — | Bloque, 12 PV. Un Sapeur ne lui fait que 5 dégâts |
| ✦ Voiture-fortin | — | — | 32 | 3 | 1 | chaque tour | — | Vieille guimbarde et Bunker de jardin soudés : bloque, 32 PV, et frappe les zombies au contact (3 dégâts) |
| Le Fourgon de fer | 2 | rare | 14 | — | — | — | — | Bloque, 14 PV, seulement sur une route |
| ✦ L’Express de minuit | — | — | 20 | 3 | 1 | chaque tour | — | Fourgon et Rempart du 7 h 12 : bloque, 20 PV, frappe au contact (3 dégâts). Une fois par nuit, dès que 3 zombies sont sur sa ligne ou sa colonne, il charge : 6 dégâts à chacun |
| Wagonnet à pieux | 2 | commune | 10 | — | — | — | — | Bloque, 10 PV, 1 dégât à chaque zombie qui le frappe |
| ✦ Le Grand Final forain | — | — | 12 | — | — | — | — | Baril surprise et Brasero : bloque, 12 PV, à chaque tour 2 dégâts et feu aux zombies collés à lui |

### Tireurs (distance)

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Miss One-Colt | 2 | commune | 3 | 2 | 3 | chaque tour | DPS | 2 dégâts par tour, portée 3. À la pose : si un autre tireur est là, elle gagne +1 portée pour la partie |
| La Biathlète | 3 | rare | 2 | 6 | 5 | 1 tour sur 2 | DPS | 6 dégâts tous les 2 tours, portée 5 |
| Calibre 12 | 3 | épique | 4 | 2 | 2 | chaque tour | DPS | 2 dégâts aux 4 zombies les plus proches à 2 cases |
| Arbalète de camp | 3 | rare | 3 | 2 ×2 | 3 | chaque tour | DPS | À chaque tour, 2 dégâts à 2 zombies différents, portée 3. Renfort : +2 dégâts sur un zombie retenu par un filet ou un steak |
| Cracheur de feu | 2 | rare | 5 | 1 | 3 | chaque tour | DPS | 1 dégât à 3 cases et enflamme le zombie : 1 dégât par tour pendant 3 tours, 5 PV. Dernier souffle : les brûlures durent 2 tours de plus jusqu’à l’aube |
| Tondeuse de guerre | 3 | épique | 3 | 2 ×3 | 3 | chaque tour | DPS | 3 tirs de 2 dégâts par tour, portée 3, s’enraye 1 tour sur 3. Dernier souffle : tes tireurs voisins font +1 dégât par tir jusqu’à l’aube |
| La Barmaid | 3 | épique | 2 | 2 | 3 | 1 tour sur 3 | DPS | Tous les 3 tours, un cocktail sur le groupe le plus serré : 2 dégâts et feu, portée 3. Renfort : un zombie qui meurt en brûlant explose (2 dégâts autour) |
| Lanceuse de couteaux | 2 | épique | 4 | 3 | 3 | chaque tour | DPS | Couteaux lourds : 3 dégâts par tour, portée 3. Renfort : vise d’abord un zombie étourdi ou empoigné et lui fait +2 dégâts |
| Mortier potager | 3 | rare | 3 | 3 | 5 | 1 tour sur 3 | DPS | Tous les 3 tours, un obus sur le groupe le plus serré : 3 dégâts sur la case et autour |
| Tourelle-caméra | 2 | rare | 6 | 1 ×2 | 3 | chaque tour | DPS | Tourelle : 2 tirs de 1 dégât par tour, portée 3, 6 PV. À la pose : si une autre Tourelle est là, +1 tir par tour pour la partie |
| Écureuil-Vif | 2 | commune | 3 | 2 | 3 | chaque tour | DPS | 2 dégâts par tour, portée 3. Dernier souffle : tous tes pièges émoussés ou bloqués se réarment |
| Tourelle à jante | 2 | commune | 4 | 2 | 3 | chaque tour | DPS | Tourelle : 2 dégâts par tour, portée 3, 4 PV. Dernier souffle : tes autres Tourelles et toutes tes défenses récupèrent 5 PV |
| Tour à éclairs | 3 | épique | 4 | 2 ×4 | 3 | 1 tour sur 2 | DPS | Tourelle : tous les 2 tours, un arc frappe 4 zombies (2 dégâts) et passe dans l’eau. Inactive pendant une coupure |
| Sœur Pistole | 2 | commune | 4 | 2 | 3 | chaque tour | Soin | Pistolet : 2 dégâts par tour, portée 3, et récupère 1 PV tous les 2 tours. Renfort : +1 dégât à côté d’un autre soigneur |
| La Couvreuse | 2 | commune | 4 | 1 ×2 | 3 | chaque tour | DPS | Cloueuse pneumatique : 2 tirs de 1 dégât par tour, portée 3 |
| Papy Ball-trap | 2 | commune | 4 | 2 | 3 | chaque tour | DPS | Fusil de chasse : 2 dégâts par tour, portée 3. Renfort : tes tireurs voisins font +1 dégât au 1ᵉʳ coup du tour |
| La Dompteuse | 3 | légendaire | 5 | 2 | 3 | chaque tour | DPS | 2 dégâts par tour, portée 3, et chaque tir étourdit le zombie 1 tour (pas les boss). Un zombie qu’elle étourdit prend double dégâts |
| Akela | 3 | légendaire | 6 | 3 | 4 | chaque tour | DPS | 3 dégâts par tour, portée 4. Une fois par nuit, réarme chaque piège bloqué ou émoussé à 2 cases ou moins. Les pièges à 2 cases ou moins de lui font double dégâts |
| Bazooka | 3 | épique | 4 | 4 | 3 | 1 tour sur 2 | DPS | Tous les 2 tours, une roquette sur le groupe le plus serré : 4 dégâts sur la case et autour, 5 fois plus contre le Colosse et les Gonflés. Portée 3 |
| Calibre 50 | 3 | épique | 6 | 2 ×2 | 3 | chaque tour | DPS | 2 tirs de 2 dégâts par tour, portée 3, sans jamais s’enrayer. Chaque balle touche aussi le zombie juste derrière |
| L'Œil des secours | 3 | épique | 4 | 6 | 5 | 1 tour sur 2 | DPS | 6 dégâts tous les 2 tours, portée 5. Double dégâts contre les boss et les Sapeurs |
| ✦ Le Géant de feu | — | — | 7 | 2 | 3 | chaque tour | DPS | 2 dégâts à 6 zombies au plus à 3 cases, qui brûlent ensuite 3 tours. Pyromane : tant qu’il est là, les flaques en feu font +2 dégâts par tour et l’Embrasement fait double dégâts |
| ✦ Manège à balles | — | — | 7 | 1 ×3 | 3 | chaque tour | DPS | Montée par le Mécano stock-car : 3 tirs de 1 dégât par tour, portée 3 |
| Monsieur Terminus | 3 | légendaire | 5 | 2 | 3 | chaque tour | DPS | 2 dégâts par tour, portée 3. Tous les 4 tours, son sifflet étourdit 1 tour les zombies sur les routes. Tous les 5 tours, un train passe sur la route la plus chargée : 4 dégâts à chaque zombie |
| L’Hirondelle des wagons | 2 | rare | 3 | 1 ×2 | 4 | chaque tour | DPS | 2 tirs de 1 dégât par tour, portée 4, sur le zombie le plus proche de l’abri |
| La Veuve du Tunnel | 3 | rare | 3 | 3 ×2 | 4 | 1 tour sur 2 | DPS | Tous les 2 tours, son carreau transperce : 3 dégâts à 2 zombies différents, portée 4 |
| Le Saute-Viaduc | 2 | commune | 3 | 2 | 4 | chaque tour | DPS | 2 dégâts par tour, portée 4 |
| ✦ Miss Two-Colts | — | — | 6 | 2 ×2 | 4 | chaque tour | DPS | Miss One-Colt et La Barmaid : 2 tirs de 2 dégâts par tour, portée 4 |
| ✦ Le Survolté | — | — | 8 | 2 ×3 | 3 | chaque tour | DPS | Professeur Volts et Professeur Hertz : un arc frappe 3 zombies à 3 cases (2 dégâts) à chaque tour, même sans courant |

### Corps à corps

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Fend-la-Bûche | 2 | commune | 8 | 4 | 1 | chaque tour | DPS | 4 dégâts par tour au corps à corps, 8 PV |
| Chien moqueur | 2 | commune | 5 | 2 ×2 | 1 | chaque tour | DPS | Mord 2 fois par tour (2 dégâts) au corps à corps, 5 PV. À la pose : si un Chien est déjà là, prends un Chien dans ta pioche (1 fois par jour) |
| L'Hercule | 2 | commune | 9 | 1 | 1 | chaque tour | Tank | 1 dégât. Clé de bras : une attaque sur deux, il empoigne le zombie, qui ne peut plus bouger ni frapper pendant 2 tours (pas les boss). 9 PV |
| Gros Couperet | 2 | rare | 6 | 5 | 1 | chaque tour | DPS | 5 dégâts au contact, récupère 1 PV à chaque zombie tué. Renfort : tes voisins au corps à corps font +1 dégât au 1ᵉʳ coup du tour |
| Le Moine voisin | 2 | rare | 11 | 1 | 1 | chaque tour | Tank | 1 dégât à tous les zombies autour. Méditation : +1 dégât par tour de combat sans être touché (+3 au plus), tout est perdu s’il est touché. 11 PV |
| Videur du chapiteau | 2 | rare | 14 | 1 | 1 | chaque tour | Tank | Garde du corps : prend un coup sur deux à la place de ses voisins. 14 PV, perd 2 PV par coup au plus, 1 dégât et repousse. Dernier souffle : bouclier de 4 PV à ses voisins jusqu’à l’aube |
| Caniche savant | 2 | commune | 6 | 1 ×2 | 1 | chaque tour | DPS | Mord 2 fois par tour (1 dégât) ; la 1ʳᵉ morsure du tour étourdit le zombie 1 tour |
| La Meute bleue | 2 | rare | 7 | 1 ×4 | 1 | chaque tour | DPS | 4 morsures de 1 dégât par tour au corps à corps. Renfort : +1 morsure par autre Chien sur le plateau (+2 au plus) |
| Clown de rodéo | 2 | commune | 8 | 2 | 1 | chaque tour | Tank | 2 dégâts et repousse. Provocation : le zombie touché ne vise plus que lui pendant 2 tours et tes tireurs lui font +1 dégât. 8 PV |
| Sœur Mêlée | 2 | commune | 11 | 1 | 1 | chaque tour | Tank | Reçoit des soins doublés, même en pleine forme : le soin en trop devient un bouclier (jusqu’à ses PV max, perdu à l’aube). 11 PV, 1 dégât et repousse. Dernier souffle : toutes tes unités récupèrent 4 PV |
| Frère Carillon | 2 | rare | 7 | 3 | 1 | chaque tour | Soin | 3 dégâts au contact. À chaque zombie tué, ses voisins récupèrent 1 PV |
| La Reine du rodéo | 3 | légendaire | 14 | 1 ×2 | 1 | chaque tour | Tank | 2 coups par tour, 14 PV. Fer rouge : chaque coup marque le zombie, tes unités lui font +1 dégât par marque. À 3 marques, il prend double dégâts |
| Madame Pompon | 2 | rare | 12 | 1 | 1 | chaque tour | Tank | Tank : 12 PV, 1 dégât. Chaque chien voisin fait +1 dégât, lui donne +3 PV max et mord le zombie qui la frappe |
| Le Samouraï | 3 | épique | 5 | 2 | 1 | chaque tour | DPS | 2 dégâts au contact. Toutes les 4 attaques, il tue d’un coup un zombie ordinaire (pas le Colosse). Dernier souffle : l’unité de corps à corps la plus proche reprend ce pouvoir jusqu’à l’aube |
| Le Mastodonte | 3 | épique | 30 | 1 | 1 | chaque tour | Tank | Tank : 30 PV, 1 dégât et repousse. Blindage : le zombie qui le frappe prend 1 dégât, +1 par tranche de 10 PV qu’il lui reste |
| ✦ Le Grand Numéro | — | — | 14 | 3 ×2 | 1 | chaque tour | Tank | L’Hercule et son Caniche savant : Tank, 14 PV, 2 morsures de 3 dégâts qui étourdissent. Numéro de dressage : tous les 3 tours, un zombie à 3 cases ou moins se retourne contre ses voisins pendant 2 tours (pas les boss) |
| ✦ L'Illuminé | — | — | 13 | 1 | 1 | chaque tour | Tank | 1 dégât à tous les zombies autour ; ses voisins survivent une fois à un coup fatal, et chaque sauvetage libère une onde : +3 PV aux unités et 3 dégâts aux zombies autour de lui |
| Le Rempart du 7 h 12 | 3 | commune | 12 | 1 | 1 | chaque tour | Tank | 12 PV, 1 dégât. Mur humain : un zombie à côté de lui ne peut plus le contourner, il doit l’abattre avant d’avancer (pas les boss). Dernier souffle : les défenses voisines ne perdent aucun PV pendant 3 tours |
| Rangers d’Acier | 2 | commune | 6 | 3 | 1 | chaque tour | DPS | 3 dégâts au contact et repousse le zombie d’une case, 6 PV |
| Skateur à clé | 3 | rare | 12 | 1 | 1 | chaque tour | Tank | Tank : 12 PV, 1 dégât, répare 1 PV par tour à une défense ou un poste voisin. Ce qu’il répare gagne des piquants (1 dégât à qui le frappe) ; la réparation en trop donne des PV max (+5 au plus) |
| ✦ La Reine des fauves | — | — | 14 | 6 | 1 | chaque tour | Tank | La Dompteuse et Madame Pompon : Tank, le tigre frappe 6 dégâts au contact et étourdit 1 tour, 14 PV |
| ✦ Le Géant du ring | — | — | 22 | 3 | 1 | chaque tour | Tank | L’Hercule et le Videur : Tank, 22 PV, 3 dégâts. Tombé : il achève tout zombie à côté de lui qui a 5 PV ou moins (pas les boss), et chaque tombé lui rend 3 PV |
| ✦ Le Gladiateur punk | — | — | 16 | 3 | 1 | chaque tour | Tank | Le Videur et le Clown : Tank, 16 PV, ne perd jamais plus de 3 PV par coup, 3 dégâts et repousse. L’arène : chaque zombie tué près de lui donne +1 dégât à lui et ses voisins jusqu’à l’aube (+5 au plus) |
| ✦ Le Bal des épouvantails | — | — | 16 | 3 | 1 | chaque tour | Tank | Monsieur Paille et le Clown : les zombies à 3 cases viennent danser vers lui et prennent feu après 2 tours de danse ; 3 dégâts et repousse, 16 PV |
| ✦ Le Convoi des secours | — | — | 30 | 2 ×3 | 2 | chaque tour | Tank | Le Mastodonte et le Calibre 50 : Tank, 30 PV, 3 tirs de 2 dégâts par tour, portée 2. Brancard blindé : un voisin qui tombe sous 3 PV reçoit 5 PV de bouclier (une fois par nuit) |
| ✦ Le Roi du pogo | — | — | 14 | 4 | 1 | chaque tour | Tank | Les Rangers et le Clown : Tank, 14 PV, 4 dégâts à tous les zombies autour. Fosse : +1 dégât par zombie au contact (+4 au plus) et +1 PV par zombie touché |
| Chien rieur | 2 | rare | 9 | 1 ×2 | 1 | chaque tour | DPS | Son rire attire les zombies à 2 cases ou moins ; mord 2 fois par tour (1 dégât), 9 PV. Dernier souffle : tes Chiens font +1 dégât par coup jusqu’à l’aube |
| ✦ Les Chiens farceurs | — | — | 12 | 3 ×2 | 1 | chaque tour | Tank | Chien moqueur et Chien rieur : Tank, 12 PV, attirent les zombies à 3 cases, 2 morsures de 3 dégâts. Esquive : 1 coup sur 3 les rate et le zombie se blesse (3 dégâts) |

### Soutien

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Sœur Bicyclette | 1 | commune | 2 | soin +1 | — | — | Soin | Soin à distance : 1 PV tous les 2 tours à l’unité la plus blessée à 2 cases ou moins |
| Mécano stock-car | 2 | rare | 3 | — | — | — | — | Blindage : répare 1 PV par tour à une défense ou un poste voisin ; une défense pleine gagne des PV max (+4 au plus). Renfort : tes Tourelles voisines font +1 dégât au 1ᵉʳ coup du tour |
| Le Coach | 3 | épique | 3 | — | — | — | — | Tous les 2 tours, les unités autour attaquent une fois de plus |
| Sœur Alambic | 2 | rare | 3 | soin +1 | — | — | Soin | Soin de zone : tous les 2 tours, +1 PV à toutes les unités à 2 cases ou moins |
| L'Exorciste | 2 | rare | 3 | — | — | — | Soin | Une fois chacune, les unités voisines qui devraient tomber restent à 1 PV |
| Bricoleur du dimanche | 2 | rare | 4 | — | — | — | — | À chaque aube, la maison récupère 2 PV |
| La Mère Abbesse | 3 | légendaire | 5 | 2 | 1 | chaque tour | Soin | Soigne 2 PV à chaque tour à l’unité la plus blessée à 3 cases ou moins (sans blessé, à la défense la plus abîmée), et coups de scalpel au contact (2 dégâts). Les soins donnés à 3 cases ou moins d’elle sont doublés |
| Le Roi de la casse | 3 | légendaire | 6 | 1 ×2 | 1 | chaque tour | — | Répare 2 PV aux défenses voisines et tire 2 clous (portée 1) à chaque tour. Une fois par nuit, relève une défense voisine détruite avec la moitié de ses PV. Les réparations à 2 cases ou moins de lui sont doublées |
| La Présidente | 3 | légendaire | 5 | 2 | 1 | chaque tour | — | Les unités autour attaquent plus souvent, et elle tire (2 dégâts, portée 1). Les unités collées à elle font double dégâts |
| Soudeuse masquée | 2 | commune | 4 | — | — | — | — | Répare 2 PV par tour à une défense ou un poste voisin. À la pose : les défenses voisines gagnent +4 PV max (1 fois par défense) |
| L’Infirmière | 2 | commune | 3 | soin +3 | — | — | Soin | Soin d’urgence : 3 PV tous les 2 tours à une unité sous la moitié de ses PV, à 3 cases ou moins. À l’aube, les unités en réserve (non blessées) récupèrent 2 PV. À la pose : si un autre soigneur est là, ton unité la plus blessée est soignée à fond |
| Professeur Volts | 2 | rare | 4 | — | — | — | — | Tant qu’il est sur la carte : plus de coupure de courant et Grillages électrifiés à 2 dégâts. L’eau qui touche un Grillage électrifié est sous tension : tous les 2 tours, elle électrocute les zombies dedans. Répare 1 PV par tour à une défense ou un poste voisin |
| Toubib des secours | 2 | épique | 5 | soin +2 | — | — | Soin | Soin à distance : 2 PV tous les 2 tours à l’unité la plus blessée à 3 cases ou moins. Une fois par nuit, une unité qui tombe à 3 cases ou moins se relève avec la moitié de ses PV |
| Mamie Bielle | 2 | rare | 3 | — | — | — | — | Répare 1 PV par tour à une défense ou un poste voisin, 2 PV aux défenses du rail |
| Maître Aiguille | 2 | épique | 4 | — | — | — | — | Tous les 3 tours, les zombies à 2 cases ou moins reculent d’une case (pas le Colosse) |
| La Rubanière | 2 | rare | 3 | soin +1 | — | — | Soin | Soin des tanks : tous les 2 tours, bande un Tank blessé à 3 cases ou moins (+3 PV) ; sans Tank blessé, +1 PV à l’unité la plus blessée |
| Le Marabout | 3 | épique | 3 | soin +2 | — | — | Soin | Soin de groupe : tous les 3 tours, +2 PV à toutes les unités à 2 cases ou moins. Ces unités perdent aussi 1 PV de moins par coup |
| Professeur Hertz | 2 | rare | 3 | — | — | — | — | Tous les 3 tours, une onde étourdit 1 tour les zombies à 2 cases ou moins (pas les boss) |

### Pièges

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Croc-de-loup | 1 | commune | — | — | — | — | — | Chaque zombie qui marche dessus subit 9 dégâts, puis le piège s’émousse |
| Flaque d’essence | 1 | commune | — | — | — | — | — | Ralentit les zombies. Au premier feu (zombie en feu, tir de feu, explosion), toute la flaque s’embrase : 6 dégâts autour, puis 2 par tour jusqu’à la fin de la nuit. À chaque aube après avoir brûlé, elle s’éteint et perd une case |
| Galette d'acier | 2 | rare | — | — | — | — | — | Explose au passage : 12 dégâts sur la case et autour, puis s’émousse |
| Ronces de fer | 2 | commune | — | — | — | — | — | Ne bloque pas : 1 dégât et ralentit chaque zombie qui passe, reste en place |
| Gueule de pieux | 2 | rare | — | — | — | — | — | 14 dégâts à chaque zombie qui tombe dedans, puis le piège s’émousse |
| Butane | 2 | épique | 1 | — | — | — | — | Bloque. Frappée, elle fuit : nuage de gaz autour pendant 5 tours. Le feu ou une explosion fait sauter tout le nuage : 12 dégâts à chaque zombie dedans |
| Fumée verte | 1 | commune | — | — | — | — | — | Chaque zombie qui passe libère la fumée : les zombies autour sont désorientés 3 tours, puis le piège s’émousse. Le nuage reste 3 tours : le feu le rend toxique, 2 dégâts par tour aux zombies dedans |
| Steak pendu | 1 | commune | — | — | — | — | — | Viande crue : chaque zombie qui passe s’arrête 3 tours pour manger, puis le steak s’émousse |
| Réveil-matin | 2 | épique | — | — | — | — | — | Explose au 8ᵉ tour de la nuit : 15 dégâts sur la case et autour |
| Éventail d'acier | 2 | commune | — | — | — | — | — | Explose au passage : 9 dégâts sur toutes les cases à 2 cases ou moins, puis s’émousse |
| Baril surprise | 2 | commune | — | — | — | — | — | Explose au passage : 8 dégâts autour et les zombies brûlent 3 tours, puis s’émousse |
| Filet de capture | 1 | commune | — | — | — | — | — | Le zombie qui passe est pris 4 tours, puis le filet s’émousse |
| Croc-d'ours | 2 | rare | — | — | — | — | — | Chaque zombie qui marche dessus subit 25 dégâts, puis le piège s’émousse |
| Champ de mines | 2 | épique | — | — | — | — | — | Explose au passage : 8 dégâts sur la case et autour, 3 fois. Se réarme tout seul à chaque aube |
| Bélier pendu | 2 | rare | — | — | — | — | — | 14 dégâts et repousse de 2 cases, puis le piège s’émousse |
| Trou de loup | 2 | rare | — | — | — | — | — | Le premier zombie ordinaire qui passe y meurt. Ensuite, le trou ralentit les suivants |
| Tessons | 1 | commune | — | — | — | — | — | Les zombies qui passent saignent : 2 dégâts par tour pendant 3 tours |
| Bidon d’huile | 1 | commune | — | — | — | — | — | Ralentit les zombies. Un zombie repoussé sur l’huile glisse jusqu’au bout de la flaque, puis d’une case : s’il y a un piège, il se déclenche. Au premier feu, elle s’embrase comme l’essence et brûle plus fort : 3 par tour jusqu’à la fin de la nuit. À chaque aube après avoir brûlé, elle s’éteint et perd une case |
| Bouche d’incendie | 1 | commune | 10 | — | — | — | — | Bloque, 10 PV. Mouille sa case et autour : les zombies y sont ralentis. Le courant (Grillage électrifié, arcs, Orage) électrocute les zombies dans l’eau : 3 dégâts et étourdis 2 tours. Le feu s’y change en vapeur qui désoriente. Détruite, son eau sèche à l’aube |
| Éboulement | 2 | rare | — | — | — | — | — | Des rochers tombent au passage : 12 dégâts sur la case et autour, puis s’émousse |
| Fumée rouge | 2 | rare | — | — | — | — | — | Chaque zombie qui passe libère la fumée : les zombies autour s’attaquent entre eux pendant 5 actions, puis le piège s’émousse |

### Objets (jour)

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Garde-manger | 1 | commune | — | — | — | — | — | Utilise-la sur l'abri : +3 PV |
| Caisse à outils | 2 | commune | — | — | — | — | — | Utilise-les sur l'abri : toutes tes unités récupèrent 3 PV |
| Boîte à pharmacie | 1 | rare | — | — | — | — | — | Utilise-la sur une de tes unités blessées : elle récupère tous ses PV |
| Café brûlant | 0 | épique | — | — | — | — | — | Utilise-le sur l’abri : gratuit, +2 énergie aujourd’hui |
| Carte et boussole | 1 | rare | — | — | — | — | — | Utilise-la sur l’abri : regarde les 3 prochaines cartes de ta pioche et prends-en une |
| Fusée rouge | 1 | rare | — | — | — | — | — | Utilise-la sur l’abri : la nuit prochaine, la horde n’arrive que d’un seul côté |
| Pluie de caisses | 1 | légendaire | — | — | — | — | — | Utilise-le sur l’abri : +2 énergie aujourd’hui, pioche 2 cartes, et ta prochaine carte du jour coûte 0 |
| Casque et plaques | 1 | commune | — | — | — | — | — | Équipement : l’unité gagne 4 PV max. Un Tank équipé bloque 1 coup sur 2 |
| Jumelles | 1 | rare | — | — | — | — | — | Équipement d’un tireur : +1 portée, et +1 dégât sur les zombies à plus de 2 cases |
| Bandages | 1 | commune | — | — | — | — | — | Équipement : l’unité récupère 1 PV à chaque zombie qu’elle tue |
| Musette de soins | 2 | rare | — | — | — | — | — | Équipement : tous les 2 tours, l’unité soigne 1 PV à un voisin blessé |
| Lampe torche | 1 | commune | — | — | — | — | — | Équipement : ignore le Brouillard, +1 dégât sur les zombies encore intacts |
| Cachets | 1 | rare | — | — | — | — | — | Équipement : une fois par nuit, l’unité qui devrait tomber reste debout avec 4 PV |
| Scotch américain | 1 | rare | — | — | — | — | — | Équipement d’une unité fusionnée : +1 dégât par étoile |
| Trousseau | 3 | épique | — | — | — | — | — | Équipement : l’unité ne compte plus dans la limite d’unités (une seule fois par partie) |
| Caisse de matériel | 1 | commune | — | — | — | — | — | Utilise-le sur l’abri : +6 ferraille |
| Colis du ciel | 2 | rare | — | — | — | — | — | Utilise-le sur l’abri : pioche 3 cartes |
| Jerrican | 1 | commune | — | — | — | — | — | Utilise-le sur l’abri : +2 énergie demain |
| Lit de camp | 0 | commune | — | — | — | — | — | Utilise-le sur l’abri : les unités en réserve récupèrent tous leurs PV, et les blessés sont guéris tout de suite |
| Voix des secours | 3 | épique | — | — | — | — | — | Utilise-le sur l’abri : +1 unité à la limite, pour toute la partie (une seule fois par partie) |
| Vos billets ! | 0 | rare | — | — | — | — | — | Utilise-la sur l’abri : pioche 2 cartes |
| La Lame punk | 2 | rare | — | — | — | — | — | Équipement d’un combattant au corps à corps : +2 dégâts |
| Le Ronin | 3 | épique | — | — | — | — | — | Équipement d’un combattant au corps à corps : toutes les 4 attaques, il tue d’un coup un zombie ordinaire (pas les boss) |
| Mutation génétique | 3 | épique | — | — | — | — | — | Sur une unité : jusqu’à l’aube, elle ne peut pas tomber et fait le double de dégâts. Elle est détruite à la fin de la nuit |

### Réactions (nuit)

| Carte | Coût | Rareté | PV | Dégâts | Portée | Cadence | Rôle | Capacité |
|---|---|---|---|---|---|---|---|---|
| Allumette | 1 | rare | — | — | — | — | — | Pendant la nuit : les zombies de la case visée et autour brûlent 3 tours, et toute l’essence, toute l’huile, tout le gaz et toute la fumée du plateau s’enflamment |
| Extincteur | 2 | rare | — | — | — | — | — | Pendant la nuit : les zombies de la case visée et autour sont gelés 2 tours (1 pour un boss) et s’éteignent. Le prochain coup de 4 ou plus sur un zombie gelé le brise : dégâts doublés. Éteint aussi les flaques en feu de la zone |
| Bombardement | 3 | épique | — | — | — | — | — | Pendant la nuit : 15 dégâts à tous les zombies à 2 cases ou moins de la case visée |
| L'Ananas | 1 | commune | — | — | — | — | — | Pendant la nuit : 10 dégâts sur la case visée et autour |
| Tir de couverture | 1 | commune | — | — | — | — | — | Pendant la nuit : 20 dégâts au zombie le plus proche de l’abri |
| Rafistolage | 1 | commune | — | — | — | — | — | Pendant la nuit : une de tes unités récupère tous ses PV |
| Molotov | 2 | rare | — | — | — | — | — | Pendant la nuit : 10 dégâts sur la case visée et autour, et les zombies y brûlent 4 tours |
| Klaxon de détresse | 2 | rare | — | — | — | — | — | Pendant la nuit : tous les zombies reculent de 3 cases (arrêtés par une défense) |
| Shoot d'adrénaline | 2 | épique | — | — | — | — | — | Pendant la nuit : tes unités attaquent deux fois pendant 3 tours |
| Terre brûlée | 4 | légendaire | — | — | — | — | — | Pendant la nuit : tous les zombies meurent, les boss tombent à 20 % de leurs PV |
| Talkie-walkie | 1 | commune | — | — | — | — | — | Pendant la nuit : une unité blessée part en réserve, la plus solide de la réserve prend sa place |
| Orage | 2 | rare | — | — | — | — | — | Pendant la nuit : tous les zombies perdent 3 tours et le feu s’éteint. La foudre frappe les zombies dans l’eau : 4 dégâts |
| Raid aérien | 2 | épique | — | — | — | — | — | Pendant la nuit : 16 dégâts à tous les zombies de la ligne visée |
| Obus anti-Colosse | 1 | rare | — | — | — | — | — | Pendant la nuit, quand un boss est sur la carte (Colosse, Mère, Patient Zéro) : un tir qui lui inflige 15 dégâts plus le quart de ses PV max, sans armure. Usage unique |
| Radiocassette | 1 | commune | — | — | — | — | — | Pendant la nuit : les zombies marchent vers la case visée pendant 4 tours |
| Coup de sifflet | 1 | commune | — | — | — | — | — | Pendant la nuit : les zombies à 2 cases ou moins de la case visée sont étourdis 2 tours |
| Obus anti-Colosse V2 | 2 | rare | — | — | — | — | — | Pendant la nuit, quand un boss est sur la carte : les boss prennent le double de dégâts jusqu’à l’aube |

## Troc de l'aube (ferraille)
- Réparer l’abri : +3 PV à l’abri (15 ferraille).
- La boutique : 5 objets qui ne sont pas dans ton deck, et des munitions anti-Colosse. Elle change à chaque visite (5 ferraille).
- Améliorer une carte : Toutes tes cartes de ce type sont améliorées. Plus cher à chaque fois (25 ferraille, +15 à chaque achat).
- Jeter une carte : Retire une carte de ton deck (10 ferraille).
