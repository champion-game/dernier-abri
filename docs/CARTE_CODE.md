# Carte du code (générée)

Fichier généré par `node tools/carte-code.js` (lancé aussi par `node tools/test.js`). **Ne pas modifier à la main.**
Guide écrit à la main : `docs/CODE.md`. Les numéros de ligne permettent `sed -n 'N,Mp' fichier | cut -c1-300`.

## Ordre de chargement (index.html)

1. `src/i18n.js` (57 lignes)
2. `src/lang-en.js` (3046 lignes)
3. `src/data-cartes.js` (2310 lignes)
4. `src/data-horde.js` (133 lignes)
5. `src/data-partie.js` (93 lignes)
6. `src/engine.js` (5570 lignes)
7. `src/audio.js` (1012 lignes)
8. `src/art-liste.js` (3 lignes)
9. `src/game.js` (1971 lignes)
10. `src/game-draw.js` (8112 lignes)
11. `src/game-ui.js` (3069 lignes)
12. `src/game-screens.js` (1960 lignes)
13. `src/game-menu.js` (912 lignes)
14. `src/game-anim.js` (1317 lignes)
15. `src/game-fiche.js` (686 lignes)
16. `src/game-fx2.js` (355 lignes)
17. `src/game-artx.js` (930 lignes)
18. `src/game-coll.js` (1269 lignes)
19. `src/game-carnet.js` (161 lignes)
20. `src/game-fx3.js` (569 lignes)
21. `src/game-fx5.js` (894 lignes)
22. `src/game-repliques.js` (174 lignes)
23. `src/game-load.js` (216 lignes)
24. `src/game-accueil.js` (267 lignes)
25. `src/game-menufx.js` (299 lignes)
26. `src/game-3d.js` (2091 lignes)

## Fonctions enveloppées

Un fichier chargé plus tard remplace la fonction par une version qui appelle l’ancienne (`const r0 = render; render = function () { r0.apply(this, arguments); … }`).
Pour modifier ou déboguer une de ces fonctions, **regarder toute la chaîne**, dans l’ordre (la dernière enveloppe s’exécute en premier).

| Fonction | Définie dans | Enveloppée ensuite par (ordre de chargement) |
|---|---|---|
| `frameInner` | game-draw.js:7501 | game-artx.js:445, game-fx3.js:484, game-fx5.js:150 |
| `collectionScreen` | game-screens.js:1164 | game-anim.js:433, game-coll.js:1251 |
| `deckEditor` | game-screens.js:1133 | game-anim.js:441, game-coll.js:1260 |
| `drawFloats` | game-draw.js:6927 | game-fx5.js:741, game-fx5.js:887 |
| `syncZ` | game-draw.js:2392 | game-fx2.js:201, game-artx.js:698 |
| `unitAnim` | game-draw.js:3315 | game-fx3.js:330, game-3d.js:149 |
| `buildGround` | game-draw.js:1310 | game-artx.js:38 |
| `drawFX` | game-draw.js:6815 | game-fx5.js:631 |
| `drawPlace` | game-draw.js:7441 | game-fx3.js:318 |
| `drawRamparts` | game-draw.js:5325 | game-3d.js:190 |
| `drawShelter` | game-draw.js:5838 | game-fx5.js:501 |
| `drawSpr` | game.js:287 | game-3d.js:101 |
| `drawUnit` | game-draw.js:3408 | game-3d.js:135 |
| `drawUnitInner` | game-draw.js:3529 | game-3d.js:178 |
| `drawWires` | game-draw.js:5509 | game-3d.js:195 |
| `drawZombie` | game-draw.js:5970 | game-3d.js:120 |
| `lights` | game-draw.js:7129 | game-fx3.js:381 |
| `placeHints` | game-draw.js:8103 | game-fx2.js:246 |
| `pushSpriteEyes` | game-draw.js:2852 | game-3d.js:130 |
| `ringFog` | game-draw.js:2103 | game-artx.js:405 |

## Ajouts aux fonctions (avant / après)

Depuis la v394, un fichier chargé plus tard ajoute un effet à une fonction de l’interface avec `avant('nom', fn)` ou `apres('nom', fn)` (`src/game.js`) ; la fonction de base `nom` lance `nomBase` entre les deux. Les « avant » tournent du dernier inscrit au premier, les « après » dans l’ordre ci-dessous.

| Fonction | Base | Ajouts (ordre de chargement) |
|---|---|---|
| `render` | game-ui.js:805 | après game-fx2.js:260, après game-artx.js:94, après game-artx.js:166, après game-artx.js:359, après game-artx.js:395, après game-artx.js:546, après game-artx.js:595, après game-fx5.js:794 |
| `playEvents` | game-ui.js:10 | après game-anim.js:1009, après game-fx2.js:324, après game-fx3.js:76, après game-fx5.js:104, après game-fx5.js:768 |
| `applyArt` | game.js:371 | après game-artx.js:82, après game-artx.js:354, après game-artx.js:549, après game-artx.js:920 |
| `feltLayout` | game-ui.js:2901 | avant game-artx.js:537, après game-artx.js:540, après game-artx.js:659 |
| `show` | game-screens.js:834 | après game-anim.js:1295, avant game-menufx.js:269, après game-menufx.js:279 |
| `showAch` | game.js:1015 | avant game-anim.js:1245, après game-anim.js:1248, après game-menufx.js:241 |
| `resumeWave` | game-ui.js:2714 | avant game-anim.js:999, après game-anim.js:1002 |
| `tapCell` | game-ui.js:2548 | avant game-ui.js:3056, après game-ui.js:3063 |
| `title` | game-menu.js:494 | avant game-artx.js:326, après game-artx.js:334 |
| `axGlow` | game-artx.js:259 | après game-accueil.js:251 |
| `dawnStep` | game-screens.js:30 | après game-anim.js:332 |
| `giftScreen` | game-screens.js:500 | après game-anim.js:765 |
| `hide` | game-screens.js:893 | avant game-menufx.js:27 |
| `keepEnd` | game-menu.js:633 | avant game-fiche.js:203 |
| `mergeFx` | game-ui.js:1794 | après game-anim.js:846 |
| `nightBanner` | game-menu.js:267 | après game-fx2.js:283 |
| `optionsScreen` | game-screens.js:706 | après game-artx.js:909 |
| `pilesHtml` | game.js:1808 | après game-artx.js:581 |
| `shelHit` | game-ui.js:743 | après game-fx2.js:346 |
| `zoomCf` | game-menu.js:290 | après game-anim.js:345 |

## Actions des boutons

Un bouton `data-a="nom"` appelle `ACT.nom` (objet `ACT` de `game-screens.js`, ligne 1237).

testmode:1238 · teststart:1245 · tcards:1263 · tadd:1279 · options:1285 · optab:1287 · optclose:1296 · presume:1303 · pquit:1308 · prestart:1312 · prestart2:1316 · pmenu:1325 · closeov:1326 · bpick:1330 · artstyle:1338 · new:1345 · prepdeck:1356 · preprel:1368 · prepmen:1372 · start:1378 · edit:1398 · dkp:1399 · cfam:1407 · crole:1418 · cpg:1429 · cfmore:1433 · atel:1437 · dkdraw:1444 · dkm:1448 · dkreset:1457 · svc:1466 · svaube:1497 · coll:1505 · mdet:1513 · achs:1514 · gift:1515 · gyes:1516 · gno:1517 · gdone:1518 · mback:1519 · evo:1523 · unlock:1524 · load:1537 · title:1542 · close:1543 · rules:1544 · stats:1548 · rgo:1549 · retuto:1553 · deck:1565 · dawn:1573 · talsel:1575 · talmoins:1589 · talannul:1598 · tal:1606 · talclose:1618 · talnuitval:1624 · talnuitsans:1634 · relic:1640 · evc:1645 · todraft:1663 · draft:1664 · shop:1681 · trocclose:1682 · day:1743 · nightpick:1744 · nightgo:1750 · daily:1754 · wish:1757 · dpick:1767 · peek:1772

Ajoutées ou remplacées ailleurs : unlock (game-anim.js:523) · dkp (game-anim.js:549) · dkm (game-anim.js:583) · prepdeck (game-anim.js:615) · start (game-anim.js:729) · gift (game-anim.js:798) · relic (game-anim.js:1152) · prepmen (game-anim.js:1228) · fshare (game-fiche.js:680) · credits (game-artx.js:902) · carnet (game-carnet.js:160)

## Fichier par fichier

Sections (commentaires `/* ---------- … */`, `// ---`, `// ===`) puis fonctions définies, avec leur ligne.

### src/i18n.js

> Traduction (v146). Le français est la langue source : chaque texte affiché passe par _t,

_t:19 _tPage:41

### src/lang-en.js

> Dictionnaire anglais (v146) : clé = texte français exact, valeur = traduction. {0}, {1}… =

(aucune fonction nommée)

### src/data-cartes.js

> Données des cartes : cartes jouables (U), évolutions, traits des survivants nommés, coûts 

- **398** extension : nouvelles cartes de faction
- **921** v89 : 6 nouveaux survivants
- **986** v120 : cartes de victoire (vic = niveau de Mutation à vaincre pour la débloquer ; jamais e
- **1084** v76 : logistique (équipements, postes de soutien, nouvelles défenses, pièges, objets et ré

### src/data-horde.js

> Données de la horde : types de zombies, événements de la nuit, mutations, niveaux de Menac

(aucune fonction nommée)

### src/data-partie.js

> Données de la partie : reliques, personnages, boutique.

(aucune fonction nommée)

### src/engine.js

> Moteur du jeu : règles pures, sans DOM. Utilisé par le jeu (navigateur) et par les outils 

- **1** (début) : roleOf:47 vacate:136 masterBuilderBonus:158 dogsAround:163 baseOf:193 edOf:196 ck:200 talNorm:222 talTabs:241 talList:251 talLock:266 talReq:276 talTake:288 levelUp:295 talAuto:303 waveCount:401 famCounts:423 famLevel:432 famLevels:439 allies:453 wallGroup:459 enclosed:479 electrified:498 igniteWall:524 breakWall:531 burnWalls:542 sol:562 nightOffers:576 hurt:594 recruit:605 dawnEvent:1187 resolveDawn:1199 testProgress:1218 mutate:1233 zhit:1261 moves:1359
- **1384** chemins des zombies : blockCosts:1390 field:1422 abriteParUnMur:1458 sapBlast:1466 pathStep:1485 killZones:1503 back:1538 shuffle:1547
- **1555** état d'une partie : newState:1571 unlocks:1613
- **1619** collection et deck (entre les parties) : giftOffer:1629 defiProgres:1642 edKill:1711 killScrap:1717 applyMenace:1739 deckError:1749 newDay:1770
- **1808** améliorations et reliques : statistiques réelles d'une carte : upgDesc:1810 stat:1827 upgrade:1877 addRelic:1881 relicChoices:1891 draftChoices:1897
- **1915** mode Survie (v364) : le deck se construit pendant la partie : survieKit:1942 svTitWhy:1988 svError:2003 svDefault:2011 survieOffer:2023 dailyPlan:2137 dailyState:2171 storeOffer:2192 buyStore:2205 pay:2211 fireAmmo:2223
- **2243** pose des cartes : frees:2259 canMove:2272 move:2276 wallLinks:2288 fixLinks:2295 recall:2303 placeBench:2314 useCharges:2337 lineCells:2349 placeLine:2365 canPlace:2379 place:2405
- **2496** fusion et évolutions : absorb:2512 merge:2537 mkey:2590 mtr:2596 cure:2609 blessWave:2630 reviveFall:2643 rebuildWall:2656 lose:2668 applyItem:2744
- **2777** la nuit : waveList:2788 broodDeath:2835 zMaxHp:2841 newcomers:2845 spawn:2850 bigNight:2861 nightEdges:2866 bossRoads:2872 bossList:2895 nextWave:2905 resetTankNight:2911 startNight:2916 chefsEnJeu:2978 chefMult:2986 chefSoinMult:3013 hit:3027 explode:3084 blastTrap:3121 spreadFire:3154 wetCells:3216 zoneFrom:3226 distZone:3236 comboTxt:3248 igniteCell:3253 embrase:3262 deflagrate:3295 vapeur:3320 electrocute:3334 comboTags:3461 voltsEau:3477 toxify:3489 smokeCloud:3496 glisse:3503 blastSurfaces:3524 leakGas:3534 surfaceTick:3543 lureTarget:3571 nearestLure:3597 squad:3621 dmgParts:3633 pushZombie:3701 charmZombie:3715 pinZombies:3729 zombieBehind:3743 attack:3752 healTurn:3890 strike:3957 tankRetort:4123 trapKind:4160 trapLife:4178 trapRoll:4184 spendTrap:4191 dullTrap:4200 wearFlowTrap:4219 rearmTrap:4224 rearmNearTraps:4229 serviceTraps:4238 rearm:4270 disarm:4277 enter:4283 step:4390 reduireFlaques:4802 endNight:4816 canReact:4904 lure:4922 cutAbri:4929 abriDawn:4937 abriTick:4945 mostHurt:4972 canCoup:4993 coup:5001 abriRemove:5022 abriMigrate:5030 react:5041 runNight:5238

### src/audio.js

> Sons du jeu : générés en code avec Web Audio, plus des grognements de zombies enregistrés 

(aucune fonction nommée)

### src/art-liste.js

> Généré par node tools/art-liste.js : images du style artiste présentes dans assets/art/ (n

(aucune fonction nommée)

### src/game.js

> Rendu canvas, interface et boucle de jeu. Dépend de src/engine.js (global Z).

- **1** (début) : avant:9 apres:12 lancerAjouts:16 avecAjouts:24 signalerErreur:141 loadSprites:264 sprK:281 drawSpr:287 hdArt:353 applyArt:368 applyArtBase:371 cardStats:414 ajouterDefsCartouches:496 cartoucheSvg:500 seen:526 novice:533 cardLook:558 bonusCoins:616 isNewCard:637 markCardSeen:644 cardFace:702 saveOpt:809 applyOpt:817 applyCur:837 toggleFs:856 unpause:878 R:886
- **917** state
- **919** progression entre les parties (localStorage) : trimCopies:921 loadMeta:929 endTest:953 saveMeta:958 ach:999 showAch:1012 showAchBase:1015 deckCanAdd:1048 svDeck:1057 edSwap:1083 edGain:1096 edCommit:1105 edDrop:1135 achCheck:1161 defiCheck:1187 achNight:1200 achScreen:1209 tuto:1228 guideNuitFlaque:1265 tutoGardeAnanas:1288 guideStep:1292 guideOk:1460 tutoTip:1485 tutoHand:1497 tutoPicks:1520 tutoEnd:1525 newGame:1540 fillHand:1589 drawCards:1604 syncBoard:1636 rebuildPos:1668 cellRect:1679 fly:1684 animPiles:1746 pilesHtml:1805 pilesHtmlBase:1808
- **1878** sauvegarde (localStorage, marche aussi dans Electron/Tauri) : save:1881 loadSave:1906 clearSave:1933 resume:1939

### src/game-draw.js

> Dernier Abri : dessin de la carte (canvas), effets visuels et boucle d’affichage.

- **3** canvas setup : fit:30 rng:50 leafTree:214 pineTree:267 rockDeco:308 logDeco:331 cactus:359 deadBush:387 carWreck:407 concreteBlock:434 barrel:451 rubble:476 deadTree:492 roofDeco:506 lampPost:583 puddle:604 manhole:614 mushroom:632 tumbleweed:649 skull:658 pumpkin:680 hayBale:705 snowdrift:728 snowman:742 boulderBig:772 buildCity:783 cityRing:800 proj:884 poly:888 tone:896 building3d:901 cactus3d:973 rock3d:1041 ringItem:1106 dirtRoad:1137 drawWoods:1229 setBiome:1302 buildGround:1310 boardEdge:1764 boardFrame:1948 ringFog:2103 drawEdgeNight:2128 clearDecals:2171 splat:2174
- **2186** v274 : idée 8, le plateau garde les traces des nuits : resetMarks:2197 sampleHordeTrail:2205 buildTrail:2221 drawHordeTrail:2239 drawBloodMark:2252 addBloodMark:2287 redrawDecals:2294
- **2302** live visual state : vib:2322 camZoom:2337 shake:2342 jit:2352 zFacing:2358 zpos:2375 syncZ:2392
- **2443** dessin : un seul style pour tout le jeu (contour sombre, ombre portée, ombrage, petits dét : ell:2445 circ:2452 line:2459 oEll:2469 oCirc:2473 oLine:2477 oRect:2481 rrect:2487 oRound:2491 shade:2500 person:2668 dogShape:2793 zombieBlinkOpen:2835 lightAt:2841 pushSpriteEyes:2852 hpBar:2887 shieldBar:2892 drawBars:2895 socle:2916 etatDuSocle:2971 cheminSocle:2977 fissuresSocle:2989 peindreSocleMetal:3015 socleMetal:3095 refletEvolution:3112 trackBoard:3146 cracks:3237 crater:3258 groundCrack:3283 wallJit:3307 unitAnim:3315 drawUnit:3408 drawUnitInner:3529 wallSect:4299 wallPost:4531 drawPerched:4609 feuLayout:4628 feuPoint:4697 feuCellPath:4712 feuTongue:4733 drawTrapStates:4744 surfCenter:4789 surfSafe:4794 drawSurfaces:4801 surfBlobPath:4820 surfGlints:4863 drawWater:4884 drawFuel:4926 drawHydrant:4969 drawGas:4995 drawBlood:4999 drawSmoke:5025 drawNuage:5044 drawFireBeds:5093 feuFlame:5143 drawFireFlames:5150 drawCurrent:5270 drawEnclosure:5298 murRelief:5316 drawRamparts:5325 wireSect:5482 wirePost:5505 drawWires:5509 drawGuide:5586 guideHand:5616 drawKillZones:5685 drawBossRoute:5721 drawAbriUpgrades:5782 drawShelter:5838 zAnim:5941 drawZombie:5970
- **6122** effects : addFX:6123
- **6128** v336 : les tirs partent de la bouche de l'arme : debutBouche:6140 noterBouche:6148 pointeImage:6158 noterBoucheImage:6199 boucheArme:6208 drawTir:6219 drawEclairBouche:6265
- **6292** v432 : tir « puissant » (option B choisie par Amine, maquette tools/3d/maquette-tirs.html) : tirPuissant:6299 impactTir:6364 drawTirChaud:6386 drawFlammeTir:6425 drawSolTir:6472 drawEtincelle:6489 drawFumeeTir:6502 drawImpactFort:6519 drawGoutteTir:6543 drawGrassBlade:6566 tapScale:6581 tapZoom:6592 boardTapFx:6601 risePuff:6649 pieceTapReact:6665 poseImpactFx:6691 drawPoseFx:6716 burst:6747 drawHealBolt:6766 drawHealGlow:6790 drawFX:6815 floatTxt:6924 drawFloats:6927 mkGlow:6997 drawSky:7018 drawGlow:7099 lights:7129 drawFog:7226 drawAmbient:7240 drawSpriteEyes:7318 drawDark:7349 suivreEtatPage:7407 frame:7414 drawPlace:7441 titleDeco:7448 frameInner:7501 safeTxt:7759
- **7769** portée d'une unité touchée (v303, proposition C) : reachCells:7773 reachOutlinePath:7779 drawHealCross:7792 drawReticle:7801 drawReachZone:7823 edAura:7867 dmgCached:7958 bTag:7964 dmgBadge:7982 dmgLinks:8003 placeGain:8068 placeHints:8103

### src/game-ui.js

> Dernier Abri : interface du jour et de la nuit (fiche, main, plateau, déroulé de la nuit).

- **3** combat events → visuals : playEvents:7 playEventsBase:10 weaponSoundByKind:616 sndPan:623 showHeal:631
- **662** UI : ficheHtml:664 trackHtml:695 tagsHtml:712 shelHit:740 shelHitBase:743 placerActionsTelephone:764 trocSync:783 majHtml:796 render:802 renderBase:805 boutonsNiveau:1060 clicBoutonsAction:1069 fireAmmo:1111 updatePreview:1135 curAt:1339 useBuild:1360 spentTrace:1368 countPlay:1376 placeLineUI:1387 dmgInfo:1437 dmgSnap:1451 bonusMsg:1459 ficheUnite:1503 unitLine:1511 trapStateLine:1609 boutonsPiege:1620 actionPiege:1629 hint:1730 showHint:1739 checkHints:1767 mergeFx:1791 mergeFxBase:1794 chainFx:1834 comboFx:1856
- **1869** v427 : animations des combos d'éléments : halo:1878 eclairEcran:1897 zigzag:1909 embraseFx:1941 ondeFx:1954 zapFx:2003 nuee:2038 deflagFx:2047 vapeurFx:2086 foudreFx:2115 bouleFx:2127 toxiqueFx:2153 glisseFx:2163 gelFx:2184 brisFx:2192 lureFx:2200 lureReady:2208 lureBtn:2212 toggleLure:2226 playLure:2233 coupReady:2246 coupBtns:2249 playCoup:2277 abriPostSel:2318 abvEl:2322 abvSlotHtml:2334 abriOvSync:2341 abvKeep:2389 abvClose:2405 abvClick:2415 abriPutSlot:2426 playReact:2451 snapUndo:2490 doUndo:2505 squadFx:2532 tapCell:2545 tapCellBase:2548 peekScreen:2686 wavePause:2699 resumeWave:2711 resumeWaveBase:2714 countBosses:2729 slowOnBoss:2732 night:2737 noterErreurNuit:2820 afficherPertesDuTour:2829 finDeNuit:2849 feltLayout:2898 feltLayoutBase:2901 ftPioche:2944 ftHorde:2968 ftJournal:2984 feltTabs:3012

### src/game-screens.js

> Dernier Abri : écrans (aube, options, collection, decks, préparation) et actions des bouto

- **3** l'aube : relique, carte pour demain, boutique : dawn:5 afterRelic:21 dawnStep:27 dawnStepBase:30 survieWhy:69 survieDraft:88 dawnScreen:110 dawnTxt:118 piegesAube:153 talPourquoi:167 talVue:175 talProvNettoyer:183 talValider:194 talFete:204 talentScreen:211 talAvertir:278 shopScreen:285 trocHtml:293 storeScreen:308 listScreen:322 removeCard:327 nightScreen:338 nextDay:352 victory:366 leaveWin:426 wishBtn:450 demoEnd:455 giftStart:482 giftLeft:492 giftScreen:497 giftScreenBase:500 giftSync:517 giftTap:538 giftTake:562 giftDone:565 statsScreen:583 logRun:607 end:622 zombieFace:684 optionsScreen:701 optionsScreenBase:706 optionsSelecteurs:764 runInfo:774 pfoot:813 show:831 showBase:834 countUp:872 hide:890 hideBase:893
- **901** collection, decks et préparation de la partie : takeLegacy:903 ensureMeta:915 prepScreen:961 cfOpen:1002 cfPool:1012 cfList:1022 cfTabs:1038 cfBar:1056 cfPips:1075 cfBookHTML:1083 cfBook:1094 cfSync:1127 deckEditor:1133 collectionScreen:1164 cfApply:1226 evoScreen:1234 nextUnlockTxt:1904 abriTag:1920 abriScreen:1926 abriDetail:1932

### src/game-menu.js

> Dernier Abri : défi quotidien, tableau des combats, menu pause, raccourcis, accueil et dém

- **3** défi du jour (v151) : une seule nuit contre la horde du jour, 8 cartes tirées « 1 parmi 3  : dailyEnd:9 dailyBest:13 dailyScreen:34 dailyDraft:44 dailyStart:54 dailyOver:63 pauseMenu:214 derniereErreurNuit:227 abortNight:238 nightBanner:264 nightBannerBase:267 zoomCf:287 zoomCfBase:290 zoomClose:305 title:491 titleBase:494 meterHead:549 meterBody:554 meterSync:585 keepEnd:630 keepEndBase:633 detScreen:636 detSync:643 muteIcon:662 iosHint:671 hglowFit:874

### src/game-anim.js

> v170 : animations de cartes inspirées de Hearthstone (main, plateau, menus).

- **1** (début) : aEl:5 aAnim:12 aDone:19
- **28** main : éventail, cartes jouables, refus : handFx:31 shakeCard:60 refuseBubble:76 refuseFx:87
- **137** glisser : la carte se penche dans le sens du mouvement
- **160** pose : la carte vole jusqu'à la case et s'écrase : placeFx:161 landFx:177
- **191** fin du jour : les cartes réutilisables non jouées brûlent : burnFx:192
- **229** nuit : une défense détruite vole en éclats : shardsFx:230
- **262** aube : les 3 cartes au choix arrivent face cachée et se retournent : dealPicks:263 goldBurst:319
- **344** grande carte : elle grandit depuis sa place, penche sous le doigt, reflet qui suit : zoomTilt:366
- **399** collection : cascade, déblocage : cascade:401 coinsFx:459 unlockFx:492
- **534** decks : ajout, retrait, deck complet : popEl:536 deckDone:600
- **613** préparation : le deck choisi avance, les autres reculent
- **645** lancement : le deck est battu puis plonge dans la pioche : launchFx:646
- **740** récompense : paquet qui tremble puis explose, retournement selon la rareté : packFx:741 revealFx:772
- **824** v171 : deuxième série (unités, nuit, économie, menus) : cvPt:826 bolt:831 fuseCardsFx:889 lvFx:946 typeFx:976 bossBanner:990 ejectCartridge:1026 spinChangedCoins:1051 renderFx:1071 countUpAnime:1255 endPts:1286

### src/game-fiche.js

> v173 : fiche de fin de partie (« rapport de survie ») en haut des écrans de fin, et son im

- **1** (début) : ficheData:7 ficheEdge:78 rapportHtml:131 ficheInsert:174
- **218** image à partager (1080 × 1350) : fRound:227 fCover:236 fFit:247 ficheCanvas:256 ficheShare:637

### src/game-fx2.js

> ======== v191 : interface et animations, troisième série ========

- **11** 1 : avant → après : simG:13 uStats:16 upgLines:31 upgPrev:41 drawUpg:120
- **138** 3 : trous de la défense : drawHoles:140 holesSync:168
- **191** 9 : aube : drawDawn:216
- **259** 5 : bouton de la nuit
- **282** 6 : nuit rouge
- **322** 7 : gros zombie abattu
- **345** 8 : maison touchée

### src/game-artx.js

> v200 : refonte du jeu dans le style artiste (html.artx seulement) : plateau dessiné d'Amin

- **1** (début) : axPalSet:18 axGround:57 axPlat:63 axBig:112 axGlow:256 axGlowBase:259 axGlowHtml:302 axHome:342 axPad:376 axLay:387 axMurRoads:419 axMurMask:427
- **460** v216 : nouvelle disposition du style artiste, d'après les maquettes d'Amine : ax3Build:468 ax3Put1:482 ax3Put:501 ax3Back:518 ax3Phase:530 ax3Zoom:642 brumeDecoupee:723 axFarDraw:745
- **855** v245 : accueil du style artiste sur le modèle d'Amine : axPlayHtml:860 axBigBtn:865 axTitleHtml:868

### src/game-coll.js

> ---------- collection du style artiste (v222) ----------

- **1** (début) : lcItem:45 lcDkItem:63 lcInfo:71 lcDetail:99 lcBase:107 lcWithSpecials:115 lcList:120 lcPrechargerVoisines:126 lcCells:138 lcDeckSide:157 lcScreen:171 lcFill:233 lcPage:252 lcSearch:292 lcShow:298 lcOvPlace:352 lcOvOpen:365 lcOvClose:398 lcOri:432 lcGyro:445 lcNo:462 lcReset:627
- **656** déblocage d’une carte : la coque grise tremble, se fissure de lumière et vole en éclats (v : lcbGeometry:675 lcbCanvas:715 lcbResize:725 lcbEmit:733 lcbDrawParticles:736 lcbFrame:795 lcbStart:816 lcBreak:1207 lcBreakNew:1224 lcBreakBuy:1239

### src/game-carnet.js

> v448 : le carnet des combos et des évolutions (maquette validée par Amine le 20/12/2026).

carnetNouvelIndice:38 carnetRecette:56 carnetSauverPlusTard:63 carnetCombo:68 carnetAnnonce:84 carnetRecordTxt:100 carnetSuivantTxt:104 carnetOnglets:115 carnetCombosHtml:123 carnetEvoHtml:143 carnetScreen:156

### src/game-fx3.js

> v230 : quatrième série d'effets (validée par Amine). Affichage seulement, aucune règle ne 

fx3Reset:67 fx3Events:81 fx3DawnK:221 fx3Corpses:227 fx3Idle:364 fx3Weather:407 fx3Layer:469 fx3Cam:546

### src/game-fx5.js

> v240 : le camp prend vie (demande d'Amine). Affichage seulement, aucune règle ne change.

- **1** (début) : fx5On:64 fx5Named:71 fx5Line:80 fx5Say:87 fx5Events:109 fx5Tick:158 fx5Edge:227 fx5Crows:236 fx5Shoo:265 fx5Crow:272 fx5Chores:359 fx5Smoke:469 fx5Marks:509 fx5Leaves:563 fx5Dusk:613 fx5Wrap:658 fx5Bubbles:672
- **750** v412 : montée de niveau visible (décision d'Amine) : nivUnites:756 nivSynchro:765 pastilleTalents:802 nivChevrons:813 nivDessin:827

### src/game-repliques.js

> v450 : les personnages parlent quand on les pose (demande d'Amine, comme dans les jeux de 

repliquePose:157

### src/game-load.js

> v244 : chargement des images (v254 : étape, pourcentage et astuces sur l'écran de chargeme

preloadImg:14 inCache:33 preloadUi:44 preloadCards:50 bootUrls:61 bootStepLabel:74 bootBar:81 bootTips:110 bootEnd:129 preloadBoot:140 preloadBigOk:164 preloadIdle:170 preloadBackground:184 preloadQueue:206

### src/game-accueil.js

> v301 : nouvel accueil d'Amine (maquette-accueil.html validée) : son image de fond telle qu

accMatrice:92 accSceneHtml:101 accPlacer:141 accAmbiance:167 accScene:219 accLogo:243

### src/game-menufx.js

> v302 : animations des menus (validées par Amine sur la maquette)

- **8** 1 : fermeture en fondu : closeGhost:10
- **33** 3 : vague au toucher et lueur qui suit la souris : rippleAt:35
- **89** 4 : le panneau grésille comme un poste radio : radioCrackle:90
- **111** 5 : l'onglet choisi glisse vers le nouveau : slideTabs:114
- **146** 8 : barres qui se remplissent : growBars:147
- **166** 9 : boutique : refusePrice:169 rememberBuy:183 buyFx:188
- **215** 7 : succès : sparksAround:216
- **264** show : tout ce qui joue quand un écran s'affiche

### src/game-3d.js

> v304 : personnages en 3D dans le vrai jeu. v394 : la 3D est la seule version (sauf Mode éc

- **630** Zombies en 3D en direct
- **1052** Survivants en 3D en direct (v316)
- **1146** v329 : le pack 3D (tourelles, chiens-cowboys, groupes, véhicules)
- **1736** v331 : défenses, postes et pièges en 3D (src/objets-3d.js)
- **1924** rendu : les animations d'abord, puis les images à refaire

## src/style.css

17963 lignes. Les règles s’empilent par version : **à sélecteur égal, la dernière l’emporte**. Le style artiste est sous `html.artx` (1380 lignes). Chercher un sélecteur avec `grep -n` plutôt que par section.

- 1 polices intégrées au jeu (licence SIL OFL), pour jouer sans internet
- 2 v252 : Creepster, police d'horreur réservée au bouton « Affronter la nuit »
- 75 Layout: one-screen phone app — header, night forecast, live top-down map (canvas), hand of
- 897 fusion (doré) et évolution (violet) dans la fiche d'unité
- 905 alliance active et annonce des très grosses nuits
- 911 munitions anti-Colosse : stock, bouton de tir, compte à rebours
- 934 écran d'ordinateur (version Steam) : colonne et carte plus larges
- 944 carte de construction déjà utilisée aujourd'hui (réutilisable), et carte en cours de gliss
- 966 rôle de l'unité (Tank, Soin, DPS) en bas à gauche de la carte
- 975 illustration de carte (image sans texte) : remplit le haut de la carte, le texte du jeu re
- 1000 ---------- face de carte : le gabarit cartoon d'Amine (assets/ui/cadre.webp, fenêtre et ex
- 1048 effet qui sort du cadre : l'illustration et le personnage détouré occupent une même « scèn
- 1265 version de la main : pas de texte d'effet, le nom et les stats en plus grand
- 1312 main : la carte remplace le bouton
- 1349 choix de l'aube : de grandes cartes
- 1367 collection et deck : une grille de cartes
- 1394 aperçu en grand de la carte survolée ou choisie (ordinateur)
- 1412 faction / rôle à l'encre en bas de la carte
- 1430 recherche et tri des cartes
- 1472 v73 : limite d'unités, réserve, rappel
- 1495 v78 : table de jeu (pioche, main, défausse, réserve)
- 1664 v79 : disposition — en hauteur, l'interface entoure la carte ; en largeur (PC, tablette, t
- 1751 téléphone tourné : peu de hauteur, on resserre
- 1884 v87 : conseils au bon moment
- 1918 v92 : options
- 1982 v93 : aspect jeu de société — table en bois, plateau encadré, cubes d'énergie, bande de pa
- 2060 en largeur, le plateau est posé sur la table : on retire la forêt prolongée
- 2069 v95 : fiche de nuit, piste des nuits, jetons
- 2313 v98 : icônes de faction à l'encre (mêmes pictogrammes que sur les cartes)
- 2354 v98 : la fiche de nuit devient une tuile de plateau (carton épais, cadre imprimé, rivets, 
- 2493 v100 : dos des cartes d'Amine (assets/ui/dos.webp) pour la pioche et les cartes qui volent
- 2515 v101 : logo sur l'accueil, règles du jeu dans leur propre écran
- 2532 v101 : les écrans (accueil, aube, troc, collection…) deviennent des fiches de papier posée
- 2609 v102 : tapis de feutre vert sous la fiche de nuit, la piste et les jetons, comme sous la m
- 2628 v103 : pas de tapis autour ; c'est la fiche de nuit elle-même qui devient un tapis de feut
- 2670 v104 : nom de la nuit écrit directement sur le feutre, sans étiquette
- 2685 v105 : plus d'intitulé « La horde », les jetons parlent d'eux-mêmes
- 2693 v106 : une phrase courte et poétique par type de nuit ; l'effet est dans le détail (touche
- 2702 v107 : la phrase remplace le nom de la nuit sur la fiche
- 2709 v110 : page des évolutions secrètes
- 2742 v111 : carte d'une unité fusionnée : bandeau d'étoiles dorées et cadre qui brille
- 2786 v111 : piste des nuits sur toute la largeur ; mutation et ferraille au bout de la rangée d
- 2837 v112 : première nuit guidée : la carte et le bouton à toucher pulsent en doré
- 2879 v115 : mode économie (petits téléphones) : pas de flous ni d'ombres portées calculées, pas
- 2899 v116 : niveaux de Menace et victoire
- 2924 v119 : dos de carte doré (récompense de la première victoire)
- 2939 v120 : icônes des reliques, hélicoptère et carte de victoire
- 2982 v122 : icônes à l'encre à la place des émojis
- 3037 v123 : règles en fiches illustrées
- 3101 statistiques
- 3162 animations de fin de partie
- 3258 v126 : collection, trois états bien lisibles (débloquée, à portée, hors de portée)
- 3399 v126 : tableau des combats (feutre vert comme la fiche de nuit)
- 3573 en portrait : il s'ouvre en haut, par-dessus la fiche de nuit et la piste (la carte et la 
- 3584 sur ordinateur et téléphone tourné : rangé dans la colonne de droite, dans l'espace libre
- 3607 téléphone tourné : pas de place dans la colonne, il flotte au-dessus de la carte
- 3620 v126 : le tableau des combats dans l'écran de fin de partie
- 3636 v128 : succès (bandeau et page)
- 3738 révélation progressive (v129)
- 3750 mode test
- 3787 v139 : grande carte et raccourcis clavier
- 3824 pas de menu « enregistrer l'image » de l'iPhone sur les cartes (appui long = grande carte)
- 3831 menus : la carte grossit un peu au survol de la souris
- 3857 v139 : transitions d'écran
- 3884 main : la carte se soulève au survol de la souris
- 3894 bandeau « Nuit N »
- 3948 ===== v141 : panneaux en bois (option A), boutons en relief, halos de la collection =====
- 4074 petites fiches de papier posées sur le bois : texte sombre
- 4127 boutons en relief : bombés, s'enfoncent au clic ; choisi = enfoncé et doré ; bloqué = plat
- 4234 collection : halo de rareté = carte acquise (règle v186 en fin de fichier), halo noir = pa
- 4253 boutons secondaires côte à côte, pour que les menus tiennent sans défiler
- 4348 ===== v142 : vraie texture de bois (raccordable, sans démarcation), clous ronds =====
- 4359 boutons toujours visibles en bas des écrans qui défilent : une étagère en bois
- 4385 titres des fiches de papier (règles) en encre sombre
- 4396 champs de texte et menus déroulants : papier enfoncé dans le bois, flèche dessinée
- 4436 barre de recherche et filtres : planche sombre, comme le reste
- 4456 range (volume) aux couleurs du jeu
- 4460 succès : tuiles comme les statistiques, fiches de papier
- 4525 ===== v143 =====
- 4526 symboles de mutation et textes d'alerte : rouge vif sur le bois
- 4530 troc : article impossible = fiche de papier grisée, encore lisible
- 4555 filtres collés en haut : fond opaque, les cartes passent dessous sans se voir
- 4569 v147 : image d'ambiance derrière les menus hors partie (accueil et ses écrans), nouveau lo
- 4580 v168 : en hauteur, sans phrase d'accroche ; le logo monte dans le ciel et le menu commence
- 4632 v150 : récompense de fin de partie. Cartes face cachée (sans halo), on touche pour retourn
- 4858 défi du jour (v151) : la horde du jour, le tirage et le score
- 4903 démo (v153) : étiquette sous le logo
- 4929 v154 : tout ce qui est verrouillé reste lisible, simplement grisé (demande d'Amine)
- 4946 ===== v155 : boutons en planche clouée, texte au pochoir (style E choisi par Amine) =====
- 5033 grisé 1
- 5056 grisé 2
- 5085 icônes du haut
- 5113 v155 : icône des bulles d’aide à taille de texte (elle couvrait l’écran)
- 5120 v161 : abri touché (barre qui tremble, bord de l’écran qui rougit)
- 5159 curseurs PC (option « Curseur de la souris »)
- 5201 ---------- v170 : animations de cartes (game-anim.js) ----------
- 5202 main en éventail : rotate et translate restent séparés de transform (sélection, survol)
- 5233 carte jouable : liseré vert qui pulse (en phase d'un dessin à l'autre grâce à --ph)
- 5254 refus : bulle au-dessus de la carte
- 5286 pioche : la carte se retourne en vol
- 5313 reflet qui passe sur les cartes rares, épiques et légendaires (main, grande carte, choix, 
- 5339 grande carte : penche sous le doigt, reflet qui suit
- 5359 fin du jour : la carte brûle depuis les bords
- 5415 aube : cartes au choix face cachée, éclat de la couleur de la rareté
- 5444 collection : pièces, cadenas, éclat et tampon « Obtenue »
- 5558 deck complet : liseré doré
- 5579 lancement : le deck est battu au centre de l'écran
- 5598 récompense : paquet qui tremble puis explose
- 5699 carte face cachée : sa lueur annonce la rareté (blanc, bleu, violet, doré)
- 5761 boutons : ils s'enfoncent puis rebondissent
- 5778 changement d'écran : glissement un peu plus marqué
- 5788 Mode économie et appareils qui demandent moins de mouvement : pas d'effet en boucle
- 5813 ---------- v171 : deuxième série d'animations ----------
- 5814 boss : bandeau qui traverse l'écran
- 5870 abri presque détruit : barre qui bat, bords rouges qui pulsent
- 5919 ferraille : pièces de métal
- 5928 relique : tourne au centre puis file se ranger
- 5976 mutation : le chiffre se fissure, lueur verte
- 6017 succès : la médaille tombe et rebondit
- 6075 ---------- v173 : fiche de fin de partie (game-fiche.js) : rapport de survie sur papier us
- 6448 v174 : accueil animé (brume qui dérive au pied de la palissade, braises qui montent, logo 
- 6588 v175 : lueurs posées sur l'image d'accueil (#hglow suit le cadrage « cover » de l'image, v
- 6697 v179 : grand écran PC : tapis vert collé à gauche (fiche de nuit, piste, jetons, pioche, d
- 7111 v181 : éditions spéciales (cartes de collection) : liseré coloré sur le cadre (.cf-ed), ef
- 7155 v429 : ce que la carte déclenche sur les surfaces ; en petit, un coin orangé
- 7214 Dorée
- 7248 Blindée
- 7274 Fantôme
- 7301 Holographique
- 7333 Ensanglantée
- 7399 v184 : carte choisie à la récompense : un tampon à l'encre sur l'illustration (remplace la
- 7451 v185 : plus de rareté écrite sous les cartes offertes : le halo suffit ; une carte spécial
- 7467 v186 : un seul code de halo partout : la couleur de la rareté (commune verte, rare bleue, 
- 7520 v189 : fiche d'unité en pastilles (PV, dégâts, portée, victimes) et détail des bonus de dé
- 7616 tutoriel : main qui montre le geste
- 7658 v191 : bouton des trous, bouton de la nuit vivant, nuit rouge, maison touchée
- 7760 ===== v196 : refonte de l'interface du style artiste (maquette d'Amine) — seulement sous h
- 7781 Trois polices, trois rôles (v248) :
- 7806 panneaux : encre sombre usée, liseré clair très fin
- 7826 titre : bandeau sombre, capitales condensées, trait rouge à gauche
- 7888 fiches de papier : parchemin crème, bord noir
- 7907 boutons : parchemin, texte noir en capitales ; principal : rouge sang ; plus de bois ni de
- 7966 icônes du haut : carrés sombres
- 7980 onglets, choix, quantités : cases sombres ; le choisi en rouge
- 8024 champs, menus déroulants, barre de filtres, étagère du bas
- 8062 curseurs et cases : rouge ; les cases des Options deviennent des interrupteurs
- 8104 succès et barres de progression
- 8121 écran de jeu : fiche de nuit, main, tableau et tapis PC en encre sombre (plus de feutre ve
- 8144 jour en cours : étiquette de parchemin, comme sur la maquette
- 8170 v197 : écran de jeu d'après la 2e maquette d'Amine
- 8171 téléphone en hauteur : grande étiquette « JOUR n » posée à gauche de la fiche de nuit
- 8215 piste des nuits : cases sombres, nuit rouge en rouge sang, nuit en cours en parchemin
- 8253 pastilles (survivants, menaces, ferraille) : parchemin à bord noir
- 8276 énergie : cases jaunes dans une barre sombre ; Annuler : bouton sombre à bord vert
- 8300 zombies de la horde : jetons ronds à liseré, chiffre sur pastille claire
- 8304 v197 : boutons en métal usé (demande d'Amine) : acier brossé, rayures, rouille et rivets ;
- 8344 onglets et icônes : métal sombre bruni, le choisi en tôle rouge
- 8370 v198 : métal uniforme (plus de taches de rouille sur les bords, rayures discrètes) ; cadre
- 8426 ===== v199 : relief (demande d'Amine) : métal éclairé et bosselé, biseaux, texte gravé ; p
- 8447 panneaux et cadres : tôle épaisse bosselée, éclairée d'en haut, biseau clair en haut et so
- 8483 boutons secondaires : plaque d'acier brossé épaisse, texte gravé
- 8506 bouton principal : tôle peinte en rouge, bosselée
- 8524 onglets : touches de métal, la choisie enfoncée et rouge
- 8562 champs creusés dans le métal
- 8579 « Affronter la nuit » : le panneau de la maquette (tôle rouge cabossée, cadre de métal noi
- 8611 ===== v200 : refonte du jeu (maquettes validées par Amine), style artiste seulement (html.
- 8612 v201 : retour au cadre cartoon (choix d'Amine) avec les illustrations de l'artiste ; son c
- 8613 ---- PC (html.felton) : bandeau en haut, colonne d'infos à gauche, plateau au centre, fich
- 8719 bandeau : étiquette du jour à gauche, icônes et abri à droite
- 8767 cadres en métal fin et foncé : colonnes, plateau, main
- 8790 pioche à droite de la main, défausse à gauche
- 8856 ---- téléphone en hauteur : bandeau en fond du haut, bouton carré « Affronter la nuit » à 
- 8925 bouton de vitesse (nuit) : plaque d'acier lisible
- 8941 ===== v201 : PC — plateau sur toute la hauteur, colonnes gauche et droite de même hauteur 
- 9063 ===== v202 : fonds d'Amine à l'accueil et derrière le jeu, lueurs de l'accueil sur ce déco
- 9158 v203 : PC — panneau de droite : jour et icônes, fiche d'unité, grande carte (survolée ou c
- 9205 v204 : PC — le plateau garde sa taille maximale ; sur grand écran, les panneaux prennent t
- 9239 ===== v205 : PC — panneau gauche en 3 blocs (nuit, onglets Pioche/Horde/Journal, défausse 
- 9432 ===== v206 : nuit (PC) — hors du canvas, l'image du plateau s'assombrit exactement comme l
- 9436 v208 : nuit (PC) — canvas des brumes de la v195 prolongées sur la palissade (#axFx), fondu
- 9440 v211 : PC — cadre en acier serré autour du plateau ; le canvas du jeu déborde jusqu'au cad
- 9448 ===== v213 : collection et decks en classeur (style artiste seulement) (inspiré de Hearths
- 9484 intercalaires : de vrais onglets de classeur, collés à la page ; l’onglet choisi se fond d
- 9562 recherche + bouton Filtres sur une ligne ; les menus s’ouvrent dessous
- 9612 puces de rôle et de type
- 9648 le classeur : une page de papier réglé à anneaux
- 9694 page qui tourne comme un livre, autour de la reliure à gauche
- 9794 repères : « Nouveau », carte spéciale cachée derrière (coin doré)
- 9823 Atelier : les cartes acquises s’éteignent, celles qu’on peut payer brillent
- 9850 éditeur de deck : toucher une carte l’ajoute ; le deck est un tiroir en bas (téléphone) ou
- 10094 v415 : conseil de bannir quand l'aube dépasse 60 cartes (préparation et éditeur de deck)
- 10218 ===== v213 : le classeur dans le style artiste (acier, papier crème, rouge, capitales Oswa
- 10382 le pied de la collection et le tiroir du deck : même plaque d’acier rivetée, liseré rouge
- 10459 v214 (style artiste) : feuille avec de la profondeur (pile de pages, reliure, coin corné) 
- 10583 v214 : lignes du deck de la même couleur crème que le papier des cartes (cadre.webp)
- 10603 ===== v215 : pack « maquette » d'Amine (style artiste seulement) : images en découpe 9 cas
- 10625 boutons secondaires : tuile charbon, texte crème
- 10646 bouton principal : tôle rouge sang tachée, texte crème cerné de noir
- 10672 « Affronter la nuit » : droit, mains de zombies par-dessus la tôle, sous le texte
- 10692 onglets : tuile charbon, le choisi en rouge
- 10702 boutons icônes (son, musique, plein écran)
- 10714 étiquette du jour : parchemin brûlé
- 10722 fiches et pastilles en papier : parchemin aux bords brûlés
- 10745 énergie : cases jaunes à bord sombre
- 10754 ===== v216 : nouvelle disposition du style artiste (maquettes d'Amine) : #ax3 (game-artx.j
- 10796 formes communes : panneau noir
- 10806 ciel du jour : jour (ou nuit) en haut à gauche, phrase dessous, tampon à côté
- 10944 piste des nuits
- 11001 camp : icônes et chiffres, sans pastilles
- 11059 Deck (dos noir biohazard), Réserve et Défausse : trois formes séparées
- 11187 onglets Pioche / Horde / Journal : liste en lignes sombres, liseré de couleur, illustratio
- 11252 colonne de droite : logo et icônes centrés sur l'abri, abri, grande carte, énergie, bouton
- 11394 v251 : « Affronter la nuit » au style de « Jouer » (panneau noir rougi, halo de braise), a
- 11427 fond rouge du bouton, comme « Jouer »
- 11442 sticker de zombies, à gauche du texte et à l'intérieur du bouton
- 11457 police d'horreur sur « Affronter la nuit » (le bouton de vitesse, pendant la nuit, garde O
- 11463 v253 : plus de carte jouable, « Affronter la nuit » brille et respire comme « Jouer ».
- 11539 ---- ordinateur ----
- 11583 ---- téléphone en hauteur ----
- 11584 v250 : le décor couvre tout l'écran, recadré au centre et assombri (avant : bande de 270 p
- 11703 v452 : la bulle d'astuce a 14 px de cadre et 8 px de marge : plafonnée à 40 % (44 px), son
- 11761 v230 : plateau d'Amine avec la forêt (plateau-foret.webp) : l'image entière est sous le ca
- 11827 v217 : bac de cartes en 3 couches : le fond (découpe 9 cases : les poteaux et la planche d
- 11906 v217 : abri en panneau noir, texte crème
- 11926 v217 : onglets en formes pleines (panneau noir) ; l'onglet ouvert a un trait rouge en haut
- 11947 v217 : Deck, Réserve et Défausse toujours pleins ; vides ou pendant la nuit, seuls le chif
- 11955 v217 : ordinateur : plateau et bac (même largeur, comme l'image d'Amine) au centre, colonn
- 11987 v217 : téléphone : bac de la largeur du plateau, aussi haut que la place le permet
- 12021 v219 : nouveaux cadres de carte de l'artiste (assets/art/ui/cadre-*.webp, fenêtre transpar
- 12125 ===== v219 : les formes de la maquette d'Amine partout dans le style artiste (menus, écran
- 12175 v250 : les boutons rouges reprennent le style de « Jouer » (panneau noir rougi, halo de br
- 12246 v219 : accueil sans panneau (les boutons et les fiches se posent directement sur le fond)
- 12253 v219 : pied des écrans à défilement (Options, Préparer la partie…) : plus de plaque de mét
- 12271 ===== v222 : collection du style artiste reprise du laboratoire (interfaces/collection) : 
- 12487 une carte de la grille : inclinaison 3D, reflet, lueur dorée quand elle est choisie
- 12539 v268 : déblocage d’une carte (game-coll.js, LcBreak) : coque grise, fissures de lumière, é
- 12547 v270 : les cartes de la collection respirent légèrement, décalées les unes des autres
- 12709 cartes distribuées : elles tombent de haut en tournant
- 12727 grande carte : se retourne, flotte, s’incline au survol
- 12886 ordinateur : trois colonnes comme le laboratoire, la grille défile seule
- 13016 v223 : grand écran : colonnes gauche et droite limitées à 440 px (sinon elles s'étirent et
- 13021 v224 : écart plateau / colonnes de 12 px, jusqu'à 50 px quand l'écran a de la place (choix
- 13025 ===== v225 : collection et deck sur le même écran, en pages (plus de défilement) =====
- 13113 bas de l’écran : pages au-dessus des boutons sur téléphone, sur une ligne sur ordinateur
- 13163 téléphone : grande carte par-dessus la grille
- 13244 deck sur téléphone : le tiroir reste dans la page, sous la grille
- 13259 effets des cartes
- 13387 ordinateur : trois colonnes, rien ne défile
- 13492 v225 : en jeu, une carte qu’on ne peut pas jouer est grisée (style artiste)
- 13505 v226 : pas de barre de défilement dans la collection et le deck ; formes du jeu (panneau n
- 13599 v227 : onde au clic sur les boutons (src/game-artx.js)
- 13631 v227 : bouton qui reste enfoncé (filtre, onglet, option choisie) : 2 px plus bas, creusé, 
- 13671 v228 : menus et panneau du deck dans le style du reste (panneaux noirs, texte crème, Oswal
- 13708 v416 : téléphone, quatre filtres côte à côte : moins de marge pour que « Faction » ne soit
- 13803 v229 : sous la liste du deck, les rôles (Tank, Soin, DPS) en tuiles et les maximums par ra
- 13911 v232 : carte plus haute dans le style artiste (choix d'Amine : ni bande ni zoom). Les illu
- 13998 v237 : téléphone tourné en style artiste : plateau encadré à gauche sur toute la hauteur, 
- 14106 v292 : plateau à routes en croix d'Amine (plateau-herbe.webp, 1254 × 1254 px, cadre compri
- 14136 v296 : téléphone en portrait : plateau à palissade sans forêt (plateau-mur.webp, cases de 
- 14165 v241 : interface plus lisible (demande d'Amine)
- 14166 1 : compteur d'énergie toujours visible le jour : gros chiffre, jetons, à gauche du texte
- 14177 3 : le nom du jeu, coupé sur ordinateur (« Barric… »), n'est plus affiché pendant la parti
- 14183 7 : plus d'énergie (ou plus rien à jouer) : le bouton de la nuit appelle clairement
- 14215 téléphone en portrait
- 14217 ===== v245 : accueil du style artiste sur le modèle d'Amine (game-artx.js, axTitleHtml) ==
- 14234 v246 : les menus ouverts depuis l'accueil gardent son décor, assombri derrière le panneau
- 14296 textes posés sur le décor, sans fiche beige
- 14357 grands boutons (Collection et decks, Défi du jour) : panneau noir, icône, filet, libellé
- 14392 « Jouer » : panneau noir rougi (version B)
- 14435 « Jouer » respire : il grossit un peu et son halo s'élargit
- 14462 barre du bas
- 14545 PC peu haut et téléphone tourné : tout se resserre
- 14583 téléphone en hauteur : logo dans le ciel, menu sous le plateau, barre de 4 icônes
- 14668 entrée : le logo tombe et rebondit, les boutons glissent depuis la gauche, la barre monte 
- 14725 lueurs du décor : étoiles, brume devant la forêt, lucioles
- 14807 v246 : flamme de la lanterne de l'accueil plus forte (halo large qui vacille, mélangé en l
- 14839 v248 : chiffres et étiquette de type des cartes en Oswald (lisibles en petit)
- 14844 v249 : dégâts dans une bulle ronde (laiton, épée en filigrane), soin en vert ; PV d'un tan
- 14914 v256 : téléphone tourné (large mais peu haut) : les 13 familles de la collection ne tienne
- 14936 v257 : accueil sur PC : logo et boutons centrés en hauteur dans la colonne de gauche
- 14942 v257 : collection sur téléphone tourné : 2 lignes de 5 cartes, grande carte plus haute ave
- 14981 ===== v261 : énergie en cartouches de fusil (dessinées en SVG, cartoucheSvg dans game.js),
- 15021 ===== v258 : points de la collection : écrou de ferraille sur le panneau noir =====
- 15048 v260 : le décor de l'accueil reste fixe (ne suit plus la souris) ; lueurs et animations ga
- 15053 v263 : nouveau cadre de carte d'Amine (assets/art/ui/cadre-barricard.webp, 728 × 1106, fen
- 15104 reflet qui balaie l'illustration de temps en temps (coupé en mode économie et si l'apparei
- 15124 v402 : le reflet glisse par transform (de -60 % à 130 % de la carte, soit 475 % de sa larg
- 15171 dégâts et PV posés sur le bord bas du cadre : le parchemin reste au texte
- 15209 v263 : coût, dégâts et PV en relief : pièces bombées (reflet en haut, ombre en bas, bord m
- 15245 reflet bombé en haut de la pièce + éclat qui la traverse
- 15289 chiffres gravés : clair en haut, ombre en bas, contour sombre
- 15313 v263 : carte survolée (souris) ou touchée : elle grandit et monte au-dessus du bac pour se
- 15353 v263 : fenêtre de choix de cartes plus grande, pour bien voir les cartes
- 15362 v263 : onglets Pioche / Horde / Journal repliés : seule la rangée d'onglets reste
- 15369 v264 : identité visuelle des cartes (game.js : cardLook). Couleurs de rôle de l'artiste :
- 15398 liseré lumineux autour de l'illustration, teinte en bas de l'illustration, petite vie : da
- 15409 au-dessus du cadre (sinon caché par son ombre intérieure), en lumière douce qui éclaire le
- 15496 emblème de la bande (faction) imprimé en filigrane dans le parchemin
- 15521 pierre de coût : couleur du rôle et forme selon le type (rond survivant, carré défense et 
- 15541 Holographique : reflet arc-en-ciel qui glisse sur la carte, et paillettes
- 15579 Légendaire animée : braises qui montent et lueur dorée qui respire
- 15605 ===== v266 : idées validées pour les cartes (docs/IDEES_CARTES.md) =====
- 15606 12 : lumière de la scène : chaude le jour, bleue la nuit, rouge pendant la nuit rouge (htm
- 15627 11 : cadre métallique : un reflet glisse sur les ornements du cadre seulement (masque = le
- 15685 9 : bonus visibles : pièce verte, petite flèche, et elle grossit la première fois qu'on la
- 15734 10 : carte nouvelle : bandeau NOUVEAU et reflet (main) ; dans la collection, le même refle
- 15782 Mode économie et appareils qui demandent moins de mouvement : pas d'effet en boucle
- 15801 7 : douille éjectée quand on dépense de l'énergie (game-anim.js : ejectCartridge)
- 15816 4 : pièce qui tourne quand sa valeur change ; la tranche est une ombre qui glisse sur le c
- 15843 1 : récompense face cachée : une carte rare jaillit avec un éclat doré (game-anim.js : gol
- 15902 6 : défausse qui brûle : la carte se consume de bas en haut (masque qui monte), ligne de b
- 15962 5 : fusion spectaculaire (game-anim.js : fuseCardsFx)
- 16006 2 : carte avec une épaisseur : feuillets empilés (translateZ) et dos, sous la grande carte
- 16037 v267 (option B) : faction et rôle en un seul filigrane : plus de pastille en bas de la car
- 16060 v288 (choix d’Amine) : retour au cadre à fenêtre carrée (assets/art/ui/cadre-noir.webp, 63
- 16100 éditions spéciales : leur propre cadre carré de l’artiste
- 16155 v290 : les petites cartes (main) affichent aussi leur texte, plus gros pour rester lisible
- 16181 v289 : effets de la fenêtre (liseré, teinte, particules, reflet du métal) suivent la fenêt
- 16220 v289 : coût des pièges (hexagone) et des objets et réactions (losange) : même relief que l
- 16260 v295 : sur ordinateur, tout bouton cliquable grossit un peu au survol (demande d’Amine).
- 16271 ===== v301 : nouvel accueil d'Amine (game-accueil.js, maquette-accueil.html) =====
- 16310 téléphone : le bas de l'image se fond dans le noir sous le menu
- 16317 PC : voile sombre à gauche derrière le menu
- 16581 logo : respire avec une lueur rouge, tremble à chaque éclair
- 16602 boutons : les anciens boutons de l'accueil, mais ils ne grossissent plus (ni au survol ni 
- 16628 v302 : animations des menus (game-menufx.js) ; rien en Mode économie ni en « mouvement réd
- 16629 1 : copie du panneau qui s'efface à la fermeture
- 16648 2 : cascade, un bloc après l'autre (--mi posé par show)
- 16659 3 : boutons qui s'enfoncent, vague au toucher, lueur sous la souris
- 16693 4 : lignes de balayage d'un vieux poste radio à l'ouverture
- 16723 5 : reflet rouge qui glisse de l'ancien onglet au nouveau ; interrupteurs qui rebondissent
- 16746 6 : la pause floute et assombrit le plateau peu à peu
- 16762 7 : médaille du succès (reflet, éclats) et cadenas qui secoue
- 16807 8 : reflet sur les barres une fois remplies
- 16820 9 : trop cher, le prix secoue en rouge
- 16846 v347 : bouton du leurre (la nuit) : lueur ambrée tant qu'il est disponible, allumé quand i
- 16877 v347 : en style artiste, le leurre est posé sur le coin bas gauche du plateau, en gros pou
- 16898 v388 : coups de l'abri (Porte-voix, Monsieur Paille, Projo), empilés au-dessus du leurre
- 16935 v391 : vue de l'abri sur le plateau : plateau flouté, abri net, 4 emplacements en cercles
- 16995 les cercles sortent de l'abri un par un, avec un petit rebond
- 17038 l'amélioration qui vient d'être installée arrive avec un choc
- 17104 au nord, le nom passe au-dessus du cercle (sinon il touche l'abri)
- 17169 v359 : « Rappeler » et « Annuler » sur téléphone, posés sur le mur du bas du plateau (touj
- 17214 v360 : téléphone : la fiche d'une unité touchée (PV, dégâts, bonus) ne passe plus sous « A
- 17242 les cases bleues et « Rappeler » (sur le plateau) suffisent : la phrase d'aide laisse la p
- 17246 fiche d'unité ouverte : la bulle du tutoriel se retire le temps de la lire (sinon la main 
- 17250 v362 : diagnostic d'erreur (signalerErreur, game.js) : petite bande en haut de l'écran, un
- 17269 essai Survie : raison de la proposition sous la carte de l'aube
- 17280 v368 : deck Survie : carte titulaire (cadre doré) et carte bannie (éteinte)
- 17299 v370 : l'aube sur un seul écran (bandeau de mutation, résultat d'événement, carte choisie,
- 17342 v372 : bouton du troc (le jour), bilan d'une ligne, détail de la nuit replié
- 17378 v376 : un seul arbre de talents : portrait en haut, branches en colonnes, cases illustrées
- 17417 le tronc : un trait sous le portrait, une barre qui relie les branches, un trait vers chac
- 17535 v377 : icônes peintes des talents ; grisées tant que le talent est fermé
- 17581 v377 : détail du talent choisi, bandeau sombre comme l'arbre
- 17629 v442 : talents provisoires (bord vert en pointillés, « − » pour retirer), cases grises et 
- 17730 v403 : fluidité sur PC. La nuit (sauf cartes jouables) ou sous un écran ouvert, les reflet
- 17740 v412 : pastille « N talents » sur « Affronter la nuit » quand un point de talent attend d'
- 17773 ===== Options en onglets (v416) : une liste de réglages façon jeu, plus de menus déroulant
- 17816 une ligne par réglage : le nom à gauche, la commande à droite
- 17839 volumes : nom et valeur au-dessus, curseur sur toute la largeur
- 17883 flèches dessinées en CSS (pas de caractère spécial)
- 17909 ===== v416 : écran du jour sur téléphone, tailles minimales de texte et zones à toucher ==
- 17910 « Nuit rouge dans N » était à 8 px : information importante, on la rend lisible
- 17925 les petits boutons du haut (pause, son…) gardent leur taille mais se touchent sur 44 px de
- 17935 ferraille du bouton Troc : petite pastille dans le coin (elle tombait sous le bouton, comm
- 17954 v451 : carnet des combos (game-carnet.js) : lignes des Succès, pastille teintée selon la m
