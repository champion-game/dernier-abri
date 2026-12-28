# Carte du code (générée)

Fichier généré par `node tools/carte-code.js` (lancé aussi par `node tools/test.js`). **Ne pas modifier à la main.**
Guide écrit à la main : `docs/CODE.md`. Les numéros de ligne permettent `sed -n 'N,Mp' fichier | cut -c1-300`.

## Ordre de chargement (index.html)

1. `src/i18n.js` (57 lignes)
2. `src/lang-en.js` (3084 lignes)
3. `src/data-cartes.js` (2215 lignes)
4. `src/data-horde.js` (133 lignes)
5. `src/data-partie.js` (93 lignes)
6. `src/engine.js` (5839 lignes)
7. `src/audio.js` (1046 lignes)
8. `src/art-liste.js` (3 lignes)
9. `src/game.js` (2001 lignes)
10. `src/game-draw.js` (8146 lignes)
11. `src/game-ui.js` (3178 lignes)
12. `src/game-screens.js` (1935 lignes)
13. `src/game-menu.js` (905 lignes)
14. `src/game-anim.js` (1317 lignes)
15. `src/game-fiche.js` (729 lignes)
16. `src/game-fx2.js` (355 lignes)
17. `src/game-artx.js` (942 lignes)
18. `src/game-coll.js` (1266 lignes)
19. `src/game-carnet.js` (291 lignes)
20. `src/game-roue.js` (210 lignes)
21. `src/game-fx3.js` (569 lignes)
22. `src/game-fx5.js` (894 lignes)
23. `src/game-repliques.js` (174 lignes)
24. `src/game-load.js` (216 lignes)
25. `src/game-accueil.js` (267 lignes)
26. `src/game-menufx.js` (299 lignes)
27. `src/game-3d.js` (2109 lignes)

## Fonctions enveloppées

Un fichier chargé plus tard remplace la fonction par une version qui appelle l’ancienne (`const r0 = render; render = function () { r0.apply(this, arguments); … }`).
Pour modifier ou déboguer une de ces fonctions, **regarder toute la chaîne**, dans l’ordre (la dernière enveloppe s’exécute en premier).

| Fonction | Définie dans | Enveloppée ensuite par (ordre de chargement) |
|---|---|---|
| `frameInner` | game-draw.js:7532 | game-artx.js:452, game-fx3.js:484, game-fx5.js:150 |
| `collectionScreen` | game-screens.js:1139 | game-anim.js:433, game-coll.js:1248 |
| `deckEditor` | game-screens.js:1108 | game-anim.js:441, game-coll.js:1257 |
| `drawFloats` | game-draw.js:6938 | game-fx5.js:741, game-fx5.js:887 |
| `syncZ` | game-draw.js:2392 | game-fx2.js:201, game-artx.js:710 |
| `unitAnim` | game-draw.js:3315 | game-fx3.js:330, game-3d.js:149 |
| `buildGround` | game-draw.js:1310 | game-artx.js:38 |
| `drawFX` | game-draw.js:6815 | game-fx5.js:631 |
| `drawPlace` | game-draw.js:7452 | game-fx3.js:318 |
| `drawRamparts` | game-draw.js:5325 | game-3d.js:190 |
| `drawShelter` | game-draw.js:5838 | game-fx5.js:501 |
| `drawSpr` | game.js:287 | game-3d.js:101 |
| `drawUnit` | game-draw.js:3408 | game-3d.js:135 |
| `drawUnitInner` | game-draw.js:3529 | game-3d.js:178 |
| `drawWires` | game-draw.js:5509 | game-3d.js:195 |
| `drawZombie` | game-draw.js:5970 | game-3d.js:120 |
| `lights` | game-draw.js:7140 | game-fx3.js:381 |
| `placeHints` | game-draw.js:8137 | game-fx2.js:246 |
| `pushSpriteEyes` | game-draw.js:2852 | game-3d.js:130 |
| `ringFog` | game-draw.js:2103 | game-artx.js:405 |

## Ajouts aux fonctions (avant / après)

Depuis la v394, un fichier chargé plus tard ajoute un effet à une fonction de l’interface avec `avant('nom', fn)` ou `apres('nom', fn)` (`src/game.js`) ; la fonction de base `nom` lance `nomBase` entre les deux. Les « avant » tournent du dernier inscrit au premier, les « après » dans l’ordre ci-dessous.

| Fonction | Base | Ajouts (ordre de chargement) |
|---|---|---|
| `render` | game-ui.js:846 | après game-fx2.js:260, après game-artx.js:94, après game-artx.js:166, après game-artx.js:359, après game-artx.js:395, après game-artx.js:558, après game-artx.js:607, après game-carnet.js:188, après game-roue.js:205, après game-fx5.js:794 |
| `playEvents` | game-ui.js:10 | après game-anim.js:1009, après game-fx2.js:324, après game-fx3.js:76, après game-fx5.js:104, après game-fx5.js:768 |
| `applyArt` | game.js:371 | après game-artx.js:82, après game-artx.js:354, après game-artx.js:561, après game-artx.js:932 |
| `show` | game-screens.js:834 | après game-anim.js:1295, après game-roue.js:206, avant game-menufx.js:269, après game-menufx.js:279 |
| `feltLayout` | game-ui.js:3010 | avant game-artx.js:549, après game-artx.js:552, après game-artx.js:671 |
| `showAch` | game.js:1036 | avant game-anim.js:1245, après game-anim.js:1248, après game-menufx.js:241 |
| `hide` | game-screens.js:893 | après game-roue.js:207, avant game-menufx.js:27 |
| `resumeWave` | game-ui.js:2823 | avant game-anim.js:999, après game-anim.js:1002 |
| `tapCell` | game-ui.js:2656 | avant game-ui.js:3165, après game-ui.js:3172 |
| `title` | game-menu.js:487 | avant game-artx.js:326, après game-artx.js:334 |
| `axGlow` | game-artx.js:259 | après game-accueil.js:251 |
| `dawnStep` | game-screens.js:30 | après game-anim.js:332 |
| `giftScreen` | game-screens.js:508 | après game-anim.js:765 |
| `keepEnd` | game-menu.js:626 | avant game-fiche.js:250 |
| `mergeFx` | game-ui.js:1820 | après game-anim.js:846 |
| `nightBanner` | game-menu.js:260 | après game-fx2.js:283 |
| `optionsScreen` | game-screens.js:714 | après game-artx.js:921 |
| `pilesHtml` | game.js:1835 | après game-artx.js:593 |
| `shelHit` | game-ui.js:784 | après game-fx2.js:346 |
| `zoomCf` | game-menu.js:283 | après game-anim.js:345 |

## Actions des boutons

Un bouton `data-a="nom"` appelle `ACT.nom` (objet `ACT` de `game-screens.js`, ligne 1212).

testmode:1213 · teststart:1220 · tcards:1238 · tadd:1254 · options:1260 · optab:1262 · optclose:1271 · presume:1278 · pquit:1283 · prestart:1287 · prestart2:1291 · pmenu:1300 · closeov:1301 · bpick:1305 · artstyle:1313 · new:1320 · prepdeck:1331 · preprel:1343 · prepmen:1347 · start:1353 · edit:1373 · dkp:1374 · cfam:1382 · crole:1393 · cpg:1404 · cfmore:1408 · atel:1412 · dkdraw:1419 · dkm:1423 · dkreset:1432 · svc:1441 · svaube:1472 · coll:1480 · mdet:1488 · achs:1489 · gift:1490 · gyes:1491 · gno:1492 · gdone:1493 · mback:1494 · evo:1498 · unlock:1499 · load:1512 · title:1517 · close:1518 · rules:1519 · stats:1523 · rgo:1524 · retuto:1528 · deck:1540 · dawn:1548 · talsel:1550 · talmoins:1564 · talannul:1573 · tal:1581 · talclose:1593 · talnuitval:1599 · talnuitsans:1609 · relic:1615 · evc:1620 · todraft:1638 · draft:1639 · shop:1656 · trocclose:1657 · day:1718 · nightpick:1719 · nightgo:1725 · daily:1729 · wish:1732 · dpick:1742 · peek:1747

Ajoutées ou remplacées ailleurs : unlock (game-anim.js:523) · dkp (game-anim.js:549) · dkm (game-anim.js:583) · prepdeck (game-anim.js:615) · start (game-anim.js:729) · gift (game-anim.js:798) · relic (game-anim.js:1152) · prepmen (game-anim.js:1228) · fshare (game-fiche.js:723) · credits (game-artx.js:914) · carnet (game-carnet.js:160) · carnetplans (game-carnet.js:290)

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

- **418** extension : nouvelles cartes
- **967** v89 : 6 nouveaux survivants
- **1039** v120 : cartes de victoire (vic = niveau de Mutation à vaincre pour la débloquer ; jamais e
- **1137** v76 : logistique (équipements, postes de soutien, nouvelles défenses, pièges, objets et ré

### src/data-horde.js

> Données de la horde : types de zombies, événements de la nuit, mutations, niveaux de Menac

(aucune fonction nommée)

### src/data-partie.js

> Données de la partie : reliques, personnages, boutique.

(aucune fonction nommée)

### src/engine.js

> Moteur du jeu : règles pures, sans DOM. Utilisé par le jeu (navigateur) et par les outils 

- **1** (début) : roleOf:47 vacate:132 masterBuilderBonus:154 dogsAround:159 baseOf:189 edOf:192 ck:196 talNorm:218 talTabs:237 talList:247 talLock:262 talReq:272 talTake:284 levelUp:291 talAuto:299 waveCount:397
- **412** synergies entre cartes (remplacent les factions, décision d'Amine, 24/12/2026) : poser:497 dernierSouffle:562 aide:587 lienAvec:604 unitesLiees:616 wallGroup:621 enclosed:641 rempartLines:694 isChicane:711 planList:720 planSets:749 electrified:759 igniteWall:784 breakWall:791 burnWalls:802 sol:823 nightOffers:837 hurt:855 recruit:866 dawnEvent:1448 resolveDawn:1460 testProgress:1479 mutate:1494 zhit:1522 moves:1620
- **1645** chemins des zombies : blockCosts:1651 field:1683 abriteParUnMur:1719 sapBlast:1727 pathStep:1747 killZones:1765 back:1800 shuffle:1809
- **1817** état d'une partie : newState:1833 unlocks:1875
- **1881** collection et deck (entre les parties) : giftOffer:1891 defiProgres:1904 edKill:1977 killScrap:1983 applyMenace:2005 deckError:2015 newDay:2036
- **2070** améliorations et reliques : statistiques réelles d'une carte : upgDesc:2072 stat:2089 upgrade:2139 addRelic:2143 relicChoices:2153 draftChoices:2159
- **2177** mode Survie (v364) : le deck se construit pendant la partie : survieKit:2204 svTitWhy:2250 svError:2265 svDefault:2273 survieOffer:2285 dailyPlan:2399 dailyState:2433 storeOffer:2454 buyStore:2467 pay:2473 fireAmmo:2485
- **2505** pose des cartes : frees:2521 canMove:2534 move:2538 wallLinks:2550 fixLinks:2557 recall:2565 placeBench:2576 useCharges:2599 lineCells:2610 placeLine:2626 canPlace:2639 place:2665
- **2749** fusion et évolutions : absorb:2765 merge:2793 mkey:2846 mtr:2852 cure:2865 blessWave:2886 reviveFall:2899 rebuildWall:2912 lose:2924 applyItem:3002
- **3035** la nuit : waveList:3046 broodDeath:3093 zMaxHp:3099 newcomers:3103 spawn:3108 bigNight:3119 nightEdges:3124 bossRoads:3130 bossList:3153 nextWave:3163 resetTankNight:3169 startNight:3174 chefsEnJeu:3236 chefMult:3244 chefSoinMult:3269 hit:3283 explode:3345 blastTrap:3382 spreadFire:3413 wetCells:3475 zoneFrom:3485 distZone:3495 comboTxt:3508 igniteCell:3514 embrase:3523 deflagrate:3556 vapeur:3581 electrocute:3595 comboTags:3722 voltsEau:3738 toxify:3750 smokeCloud:3757 glisse:3764 blastSurfaces:3785 leakGas:3795 surfaceTick:3804 lureTarget:3832 nearestLure:3858 squad:3882 dmgParts:3894 pushZombie:3965 charmZombie:3979 pinZombies:3993 zombieBehind:4007 attack:4016 healTurn:4168 strike:4235 tankRetort:4384 trapKind:4421 trapLife:4437 trapRoll:4443 spendTrap:4450 dullTrap:4459 wearFlowTrap:4478 rearmTrap:4483 rearmNearTraps:4488 serviceTraps:4497 rearm:4529 disarm:4536 enter:4542 step:4649 reduireFlaques:5077 endNight:5091 canReact:5167 lure:5185 cutAbri:5192 abriDawn:5200 abriTick:5208 mostHurt:5235 canCoup:5256 coup:5264 abriRemove:5285 abriMigrate:5293 react:5304 runNight:5500

### src/audio.js

> Sons du jeu : générés en code avec Web Audio, plus des grognements de zombies enregistrés 

(aucune fonction nommée)

### src/art-liste.js

> Généré par node tools/art-liste.js : images du style artiste présentes dans assets/art/ (n

(aucune fonction nommée)

### src/game.js

> Rendu canvas, interface et boucle de jeu. Dépend de src/engine.js (global Z).

- **1** (début) : avant:9 apres:12 lancerAjouts:16 avecAjouts:24 signalerErreur:141 loadSprites:264 sprK:281 drawSpr:287 hdArt:353 applyArt:368 applyArtBase:371 cardStats:414 ajouterDefsCartouches:488 cartoucheSvg:492 seen:518 novice:525 cardLook:539 bonusCoins:590 isNewCard:611 markCardSeen:618 surfaceDe:688 elemDe:693 casesCombo:705 cardFace:724 saveOpt:830 applyOpt:838 applyCur:858 toggleFs:877 unpause:899 R:907
- **938** state
- **940** progression entre les parties (localStorage) : trimCopies:942 loadMeta:950 endTest:974 saveMeta:979 ach:1020 showAch:1033 showAchBase:1036 deckCanAdd:1069 svDeck:1078 edSwap:1104 edGain:1117 edCommit:1126 edDrop:1156 achCheck:1182 defiCheck:1208 achNight:1221 achScreen:1230 tuto:1249 guideNuitFlaque:1286 tutoGardeAnanas:1311 guideStep:1316 guideOk:1484 tutoTip:1509 tutoHand:1521 tutoPicks:1544 tutoEnd:1549 newGame:1564 fillHand:1616 drawCards:1631 syncBoard:1663 rebuildPos:1695 cellRect:1706 fly:1711 animPiles:1773 pilesHtml:1832 pilesHtmlBase:1835
- **1905** sauvegarde (localStorage, marche aussi dans Electron/Tauri) : save:1908 loadSave:1933 clearSave:1963 resume:1969

### src/game-draw.js

> Dernier Abri : dessin de la carte (canvas), effets visuels et boucle d’affichage.

- **3** canvas setup : fit:30 rng:50 leafTree:214 pineTree:267 rockDeco:308 logDeco:331 cactus:359 deadBush:387 carWreck:407 concreteBlock:434 barrel:451 rubble:476 deadTree:492 roofDeco:506 lampPost:583 puddle:604 manhole:614 mushroom:632 tumbleweed:649 skull:658 pumpkin:680 hayBale:705 snowdrift:728 snowman:742 boulderBig:772 buildCity:783 cityRing:800 proj:884 poly:888 tone:896 building3d:901 cactus3d:973 rock3d:1041 ringItem:1106 dirtRoad:1137 drawWoods:1229 setBiome:1302 buildGround:1310 boardEdge:1764 boardFrame:1948 ringFog:2103 drawEdgeNight:2128 clearDecals:2171 splat:2174
- **2186** v274 : idée 8, le plateau garde les traces des nuits : resetMarks:2197 sampleHordeTrail:2205 buildTrail:2221 drawHordeTrail:2239 drawBloodMark:2252 addBloodMark:2287 redrawDecals:2294
- **2302** live visual state : vib:2322 camZoom:2337 shake:2342 jit:2352 zFacing:2358 zpos:2375 syncZ:2392
- **2443** dessin : un seul style pour tout le jeu (contour sombre, ombre portée, ombrage, petits dét : ell:2445 circ:2452 line:2459 oEll:2469 oCirc:2473 oLine:2477 oRect:2481 rrect:2487 oRound:2491 shade:2500 person:2668 dogShape:2793 zombieBlinkOpen:2835 lightAt:2841 pushSpriteEyes:2852 hpBar:2887 shieldBar:2892 drawBars:2895 socle:2916 etatDuSocle:2971 cheminSocle:2977 fissuresSocle:2989 peindreSocleMetal:3015 socleMetal:3095 refletEvolution:3112 trackBoard:3146 cracks:3237 crater:3258 groundCrack:3283 wallJit:3307 unitAnim:3315 drawUnit:3408 drawUnitInner:3529 wallSect:4299 wallPost:4531 drawPerched:4609 feuLayout:4628 feuPoint:4697 feuCellPath:4712 feuTongue:4733 drawTrapStates:4744 surfCenter:4789 surfSafe:4794 drawSurfaces:4801 surfBlobPath:4820 surfGlints:4863 drawWater:4884 drawFuel:4926 drawHydrant:4969 drawGas:4995 drawBlood:4999 drawSmoke:5025 drawNuage:5044 drawFireBeds:5093 feuFlame:5143 drawFireFlames:5150 drawCurrent:5270 drawEnclosure:5298 murRelief:5316 drawRamparts:5325 wireSect:5482 wirePost:5505 drawWires:5509 drawGuide:5586 guideHand:5616 drawKillZones:5685 drawBossRoute:5721 drawAbriUpgrades:5782 drawShelter:5838 zAnim:5941 drawZombie:5970
- **6122** effects : addFX:6123
- **6128** v336 : les tirs partent de la bouche de l'arme : debutBouche:6140 noterBouche:6148 pointeImage:6158 noterBoucheImage:6199 boucheArme:6208 drawTir:6219 drawEclairBouche:6265
- **6292** v432 : tir « puissant » (option B choisie par Amine, maquette tools/3d/maquette-tirs.html) : tirPuissant:6299 impactTir:6364 drawTirChaud:6386 drawFlammeTir:6425 drawSolTir:6472 drawEtincelle:6489 drawFumeeTir:6502 drawImpactFort:6519 drawGoutteTir:6543 drawGrassBlade:6566 tapScale:6581 tapZoom:6592 boardTapFx:6601 risePuff:6649 pieceTapReact:6665 poseImpactFx:6691 drawPoseFx:6716 burst:6747 drawHealBolt:6766 drawHealGlow:6790 drawFX:6815 floatTxt:6928 drawFloats:6938 mkGlow:7008 drawSky:7029 drawGlow:7110 lights:7140 drawFog:7237 drawAmbient:7251 drawSpriteEyes:7329 drawDark:7360 suivreEtatPage:7418 frame:7425 drawPlace:7452 haloCombos:7454 titleDeco:7479 frameInner:7532 safeTxt:7794
- **7804** portée d'une unité touchée (v303, proposition C) : reachCells:7808 reachOutlinePath:7814 drawHealCross:7827 drawReticle:7836 drawReachZone:7858 edAura:7902 dmgCached:7993 bTag:7999 dmgBadge:8017 dmgLinks:8038 placeGain:8103 placeHints:8137

### src/game-ui.js

> Dernier Abri : interface du jour et de la nuit (fiche, main, plateau, déroulé de la nuit).

- **3** combat events → visuals : playEvents:7 playEventsBase:10 weaponSoundByKind:627 sndPan:634 showHeal:642 lienFx:675 poseLiens:693
- **711** UI : ficheHtml:713 trackHtml:744 tagsHtml:761 shelHit:781 shelHitBase:784 placerActionsTelephone:805 trocSync:824 majHtml:837 render:843 renderBase:846 boutonsNiveau:1086 clicBoutonsAction:1095 fireAmmo:1137 updatePreview:1161 curAt:1365 useBuild:1386 spentTrace:1394 countPlay:1402 placeLineUI:1413 dmgInfo:1464 dmgSnap:1478 bonusMsg:1486 ficheUnite:1530 unitLine:1538 trapStateLine:1642 boutonsPiege:1653 actionPiege:1662 hint:1758 showHint:1767 checkHints:1795 mergeFx:1817 mergeFxBase:1820 chainFx:1860 comboFx:1886 comboGeste:1918 caseClignote:1957
- **1977** v427 : animations des combos d'éléments : halo:1986 eclairEcran:2005 zigzag:2017 embraseFx:2049 ondeFx:2062 zapFx:2111 nuee:2146 deflagFx:2155 vapeurFx:2194 foudreFx:2223 bouleFx:2235 toxiqueFx:2261 glisseFx:2271 gelFx:2292 brisFx:2300 lureFx:2308 lureReady:2316 lureBtn:2320 toggleLure:2334 playLure:2341 coupReady:2354 coupBtns:2357 playCoup:2385 abriPostSel:2426 abvEl:2430 abvSlotHtml:2442 abriOvSync:2449 abvKeep:2497 abvClose:2513 abvClick:2523 abriPutSlot:2534 playReact:2559 snapUndo:2598 doUndo:2613 squadFx:2640 tapCell:2653 tapCellBase:2656 peekScreen:2795 wavePause:2808 resumeWave:2820 resumeWaveBase:2823 countBosses:2838 slowOnBoss:2841 night:2846 noterErreurNuit:2929 afficherPertesDuTour:2938 finDeNuit:2958 feltLayout:3007 feltLayoutBase:3010 ftPioche:3053 ftHorde:3077 ftJournal:3093 feltTabs:3121

### src/game-screens.js

> Dernier Abri : écrans (aube, options, collection, decks, préparation) et actions des bouto

- **3** l'aube : relique, carte pour demain, boutique : dawn:5 afterRelic:21 dawnStep:27 dawnStepBase:30 survieWhy:77 survieDraft:96 dawnScreen:118 dawnTxt:126 piegesAube:161 talPourquoi:175 talVue:183 talProvNettoyer:191 talValider:202 talFete:212 talentScreen:219 talAvertir:286 shopScreen:293 trocHtml:301 storeScreen:316 listScreen:330 removeCard:335 nightScreen:346 nextDay:360 victory:374 leaveWin:434 wishBtn:458 demoEnd:463 giftStart:490 giftLeft:500 giftScreen:505 giftScreenBase:508 giftSync:525 giftTap:546 giftTake:570 giftDone:573 statsScreen:591 logRun:615 end:630 zombieFace:692 optionsScreen:709 optionsScreenBase:714 optionsSelecteurs:772 runInfo:782 pfoot:813 show:831 showBase:834 countUp:872 hide:890 hideBase:893
- **901** collection, decks et préparation de la partie : takeLegacy:903 ensureMeta:915 prepScreen:961 cfOpen:989 cfList:1001 cfTabs:1016 cfBar:1031 cfPips:1050 cfBookHTML:1058 cfBook:1069 cfSync:1102 deckEditor:1108 collectionScreen:1139 cfApply:1201 evoScreen:1209 nextUnlockTxt:1879 abriTag:1895 abriScreen:1901 abriDetail:1907

### src/game-menu.js

> Dernier Abri : défi quotidien, tableau des combats, menu pause, raccourcis, accueil et dém

- **3** défi du jour (v151) : une seule nuit contre la horde du jour, 8 cartes tirées « 1 parmi 3  : dailyEnd:9 dailyBest:13 dailyScreen:34 dailyDraft:44 dailyStart:54 dailyOver:63 pauseMenu:207 derniereErreurNuit:220 abortNight:231 nightBanner:257 nightBannerBase:260 zoomCf:280 zoomCfBase:283 zoomClose:298 title:484 titleBase:487 meterHead:542 meterBody:547 meterSync:578 keepEnd:623 keepEndBase:626 detScreen:629 detSync:636 muteIcon:655 iosHint:664 hglowFit:867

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

- **1** (début) : ficheData:7 ficheEdge:92 rapportHtml:145 ficheInsert:188 ficheDefiInsert:219
- **265** image à partager (1080 × 1350) : fRound:274 fCover:283 fFit:294 ficheCanvas:303 ficheShare:680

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

- **1** (début) : axPalSet:18 axGround:57 axPlat:63 axBig:112 axGlow:256 axGlowBase:259 axGlowHtml:302 axHome:342 axPad:376 axLay:387 axMurRoads:422 axMurMask:434
- **467** v216 : nouvelle disposition du style artiste, d'après les maquettes d'Amine : ax3Build:475 ax3Put1:489 ax3Put:508 ax3Back:530 ax3Phase:542 ax3Zoom:654 brumeDecoupee:735 axFarDraw:757
- **867** v245 : accueil du style artiste sur le modèle d'Amine : axPlayHtml:872 axBigBtn:877 axTitleHtml:880

### src/game-coll.js

> ---------- collection du style artiste (v222) ----------

- **1** (début) : lcItem:45 lcDkItem:63 lcInfo:71 lcDetail:98 lcBase:106 lcWithSpecials:114 lcList:119 lcPrechargerVoisines:125 lcCells:137 lcDeckSide:156 lcScreen:170 lcFill:230 lcPage:249 lcSearch:289 lcShow:295 lcOvPlace:349 lcOvOpen:362 lcOvClose:395 lcOri:429 lcGyro:442 lcNo:459 lcReset:624
- **653** déblocage d’une carte : la coque grise tremble, se fissure de lumière et vole en éclats (v : lcbGeometry:672 lcbCanvas:712 lcbResize:722 lcbEmit:730 lcbDrawParticles:733 lcbFrame:792 lcbStart:813 lcBreak:1204 lcBreakNew:1221 lcBreakBuy:1236

### src/game-carnet.js

> v448 : le carnet des combos et des évolutions (maquette validée par Amine le 20/12/2026).

carnetNouvelIndice:38 carnetRecette:56 carnetSauverPlusTard:63 carnetCombo:68 carnetAnnonce:84 carnetRecordTxt:100 carnetSuivantTxt:104 carnetOnglets:115 carnetCombosHtml:123 carnetEvoHtml:143 carnetScreen:156 planVerif:171 plansJour:192 planAnnonce:232 planNuitTenue:249 carnetPlansHtml:272

### src/game-roue.js

> v461 : roue d'actions (choix d'Amine, maquette A). Quand on touche un élément posé (unité,

roueVisible:29 roueActions:38 rouePlaces:63 roueCentre:86 roueSync:98 roueFond:140 roueGarderNomsVisibles:154 roueFiche:193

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
- **1070** Survivants en 3D en direct (v316)
- **1164** v329 : le pack 3D (tourelles, chiens-cowboys, groupes, véhicules)
- **1754** v331 : défenses, postes et pièges en 3D (src/objets-3d.js)
- **1942** rendu : les animations d'abord, puis les images à refaire

## src/style.css

18230 lignes. Les règles s’empilent par version : **à sélecteur égal, la dernière l’emporte**. Le style artiste est sous `html.artx` (1404 lignes). Chercher un sélecteur avec `grep -n` plutôt que par section.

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
- 7155 v429 : ce que la carte déclenche sur les surfaces
- 7159 v452 : en petit, une pastille de la couleur de l'élément (remplace l'étiquette « COMBO »)
- 7215 Dorée
- 7249 Blindée
- 7275 Fantôme
- 7302 Holographique
- 7334 Ensanglantée
- 7400 v184 : carte choisie à la récompense : un tampon à l'encre sur l'illustration (remplace la
- 7452 v185 : plus de rareté écrite sous les cartes offertes : le halo suffit ; une carte spécial
- 7468 v186 : un seul code de halo partout : la couleur de la rareté (commune verte, rare bleue, 
- 7521 v189 : fiche d'unité en pastilles (PV, dégâts, portée, victimes) et détail des bonus de dé
- 7617 tutoriel : main qui montre le geste
- 7659 v191 : bouton des trous, bouton de la nuit vivant, nuit rouge, maison touchée
- 7761 ===== v196 : refonte de l'interface du style artiste (maquette d'Amine) — seulement sous h
- 7782 Trois polices, trois rôles (v248) :
- 7807 panneaux : encre sombre usée, liseré clair très fin
- 7827 titre : bandeau sombre, capitales condensées, trait rouge à gauche
- 7889 fiches de papier : parchemin crème, bord noir
- 7908 boutons : parchemin, texte noir en capitales ; principal : rouge sang ; plus de bois ni de
- 7967 icônes du haut : carrés sombres
- 7981 onglets, choix, quantités : cases sombres ; le choisi en rouge
- 8025 champs, menus déroulants, barre de filtres, étagère du bas
- 8063 curseurs et cases : rouge ; les cases des Options deviennent des interrupteurs
- 8105 succès et barres de progression
- 8122 écran de jeu : fiche de nuit, main, tableau et tapis PC en encre sombre (plus de feutre ve
- 8145 jour en cours : étiquette de parchemin, comme sur la maquette
- 8171 v197 : écran de jeu d'après la 2e maquette d'Amine
- 8172 téléphone en hauteur : grande étiquette « JOUR n » posée à gauche de la fiche de nuit
- 8216 piste des nuits : cases sombres, nuit rouge en rouge sang, nuit en cours en parchemin
- 8254 pastilles (survivants, menaces, ferraille) : parchemin à bord noir
- 8277 énergie : cases jaunes dans une barre sombre ; Annuler : bouton sombre à bord vert
- 8301 zombies de la horde : jetons ronds à liseré, chiffre sur pastille claire
- 8305 v197 : boutons en métal usé (demande d'Amine) : acier brossé, rayures, rouille et rivets ;
- 8345 onglets et icônes : métal sombre bruni, le choisi en tôle rouge
- 8371 v198 : métal uniforme (plus de taches de rouille sur les bords, rayures discrètes) ; cadre
- 8427 ===== v199 : relief (demande d'Amine) : métal éclairé et bosselé, biseaux, texte gravé ; p
- 8448 panneaux et cadres : tôle épaisse bosselée, éclairée d'en haut, biseau clair en haut et so
- 8484 boutons secondaires : plaque d'acier brossé épaisse, texte gravé
- 8507 bouton principal : tôle peinte en rouge, bosselée
- 8525 onglets : touches de métal, la choisie enfoncée et rouge
- 8563 champs creusés dans le métal
- 8580 « Affronter la nuit » : le panneau de la maquette (tôle rouge cabossée, cadre de métal noi
- 8612 ===== v200 : refonte du jeu (maquettes validées par Amine), style artiste seulement (html.
- 8613 v201 : retour au cadre cartoon (choix d'Amine) avec les illustrations de l'artiste ; son c
- 8614 ---- PC (html.felton) : bandeau en haut, colonne d'infos à gauche, plateau au centre, fich
- 8720 bandeau : étiquette du jour à gauche, icônes et abri à droite
- 8768 cadres en métal fin et foncé : colonnes, plateau, main
- 8791 pioche à droite de la main, défausse à gauche
- 8857 ---- téléphone en hauteur : bandeau en fond du haut, bouton carré « Affronter la nuit » à 
- 8926 bouton de vitesse (nuit) : plaque d'acier lisible
- 8942 ===== v201 : PC — plateau sur toute la hauteur, colonnes gauche et droite de même hauteur 
- 9064 ===== v202 : fonds d'Amine à l'accueil et derrière le jeu, lueurs de l'accueil sur ce déco
- 9159 v203 : PC — panneau de droite : jour et icônes, fiche d'unité, grande carte (survolée ou c
- 9206 v204 : PC — le plateau garde sa taille maximale ; sur grand écran, les panneaux prennent t
- 9240 ===== v205 : PC — panneau gauche en 3 blocs (nuit, onglets Pioche/Horde/Journal, défausse 
- 9433 ===== v206 : nuit (PC) — hors du canvas, l'image du plateau s'assombrit exactement comme l
- 9437 v208 : nuit (PC) — canvas des brumes de la v195 prolongées sur la palissade (#axFx), fondu
- 9441 v211 : PC — cadre en acier serré autour du plateau ; le canvas du jeu déborde jusqu'au cad
- 9449 ===== v213 : collection et decks en classeur (style artiste seulement) (inspiré de Hearths
- 9485 intercalaires : de vrais onglets de classeur, collés à la page ; l’onglet choisi se fond d
- 9563 recherche + bouton Filtres sur une ligne ; les menus s’ouvrent dessous
- 9613 puces de rôle et de type
- 9649 le classeur : une page de papier réglé à anneaux
- 9695 page qui tourne comme un livre, autour de la reliure à gauche
- 9795 repères : « Nouveau », carte spéciale cachée derrière (coin doré)
- 9824 Atelier : les cartes acquises s’éteignent, celles qu’on peut payer brillent
- 9851 éditeur de deck : toucher une carte l’ajoute ; le deck est un tiroir en bas (téléphone) ou
- 10095 v415 : conseil de bannir quand l'aube dépasse 60 cartes (préparation et éditeur de deck)
- 10219 ===== v213 : le classeur dans le style artiste (acier, papier crème, rouge, capitales Oswa
- 10383 le pied de la collection et le tiroir du deck : même plaque d’acier rivetée, liseré rouge
- 10460 v214 (style artiste) : feuille avec de la profondeur (pile de pages, reliure, coin corné) 
- 10584 v214 : lignes du deck de la même couleur crème que le papier des cartes (cadre.webp)
- 10604 ===== v215 : pack « maquette » d'Amine (style artiste seulement) : images en découpe 9 cas
- 10626 boutons secondaires : tuile charbon, texte crème
- 10647 bouton principal : tôle rouge sang tachée, texte crème cerné de noir
- 10673 « Affronter la nuit » : droit, mains de zombies par-dessus la tôle, sous le texte
- 10693 onglets : tuile charbon, le choisi en rouge
- 10703 boutons icônes (son, musique, plein écran)
- 10715 étiquette du jour : parchemin brûlé
- 10723 fiches et pastilles en papier : parchemin aux bords brûlés
- 10746 énergie : cases jaunes à bord sombre
- 10755 ===== v216 : nouvelle disposition du style artiste (maquettes d'Amine) : #ax3 (game-artx.j
- 10797 formes communes : panneau noir
- 10807 ciel du jour : jour (ou nuit) en haut à gauche, phrase dessous, tampon à côté
- 10945 piste des nuits
- 11002 camp : icônes et chiffres, sans pastilles
- 11060 Deck (dos noir biohazard), Réserve et Défausse : trois formes séparées
- 11188 onglets Pioche / Horde / Journal : liste en lignes sombres, liseré de couleur, illustratio
- 11253 colonne de droite : logo et icônes centrés sur l'abri, abri, grande carte, énergie, bouton
- 11395 v251 : « Affronter la nuit » au style de « Jouer » (panneau noir rougi, halo de braise), a
- 11428 fond rouge du bouton, comme « Jouer »
- 11443 sticker de zombies, à gauche du texte et à l'intérieur du bouton
- 11458 police d'horreur sur « Affronter la nuit » (le bouton de vitesse, pendant la nuit, garde O
- 11464 v253 : plus de carte jouable, « Affronter la nuit » brille et respire comme « Jouer ».
- 11540 ---- ordinateur ----
- 11584 ---- téléphone en hauteur ----
- 11585 v250 : le décor couvre tout l'écran, recadré au centre et assombri (avant : bande de 270 p
- 11704 v452 : la bulle d'astuce a 14 px de cadre et 8 px de marge : plafonnée à 40 % (44 px), son
- 11762 v230 : plateau d'Amine avec la forêt (plateau-foret.webp) : l'image entière est sous le ca
- 11828 v217 : bac de cartes en 3 couches : le fond (découpe 9 cases : les poteaux et la planche d
- 11907 v217 : abri en panneau noir, texte crème
- 11927 v217 : onglets en formes pleines (panneau noir) ; l'onglet ouvert a un trait rouge en haut
- 11948 v217 : Deck, Réserve et Défausse toujours pleins ; vides ou pendant la nuit, seuls le chif
- 11956 v217 : ordinateur : plateau et bac (même largeur, comme l'image d'Amine) au centre, colonn
- 11988 v217 : téléphone : bac de la largeur du plateau, aussi haut que la place le permet
- 12022 v219 : nouveaux cadres de carte de l'artiste (assets/art/ui/cadre-*.webp, fenêtre transpar
- 12126 ===== v219 : les formes de la maquette d'Amine partout dans le style artiste (menus, écran
- 12176 v250 : les boutons rouges reprennent le style de « Jouer » (panneau noir rougi, halo de br
- 12247 v219 : accueil sans panneau (les boutons et les fiches se posent directement sur le fond)
- 12254 v219 : pied des écrans à défilement (Options, Préparer la partie…) : plus de plaque de mét
- 12272 ===== v222 : collection du style artiste reprise du laboratoire (interfaces/collection) : 
- 12488 une carte de la grille : inclinaison 3D, reflet, lueur dorée quand elle est choisie
- 12540 v268 : déblocage d’une carte (game-coll.js, LcBreak) : coque grise, fissures de lumière, é
- 12548 v270 : les cartes de la collection respirent légèrement, décalées les unes des autres
- 12710 cartes distribuées : elles tombent de haut en tournant
- 12728 grande carte : se retourne, flotte, s’incline au survol
- 12887 ordinateur : trois colonnes comme le laboratoire, la grille défile seule
- 13017 v223 : grand écran : colonnes gauche et droite limitées à 440 px (sinon elles s'étirent et
- 13022 v224 : écart plateau / colonnes de 12 px, jusqu'à 50 px quand l'écran a de la place (choix
- 13026 ===== v225 : collection et deck sur le même écran, en pages (plus de défilement) =====
- 13114 bas de l’écran : pages au-dessus des boutons sur téléphone, sur une ligne sur ordinateur
- 13164 téléphone : grande carte par-dessus la grille
- 13245 deck sur téléphone : le tiroir reste dans la page, sous la grille
- 13260 effets des cartes
- 13388 ordinateur : trois colonnes, rien ne défile
- 13493 v225 : en jeu, une carte qu’on ne peut pas jouer est grisée (style artiste)
- 13506 v226 : pas de barre de défilement dans la collection et le deck ; formes du jeu (panneau n
- 13600 v227 : onde au clic sur les boutons (src/game-artx.js)
- 13632 v227 : bouton qui reste enfoncé (filtre, onglet, option choisie) : 2 px plus bas, creusé, 
- 13672 v228 : menus et panneau du deck dans le style du reste (panneaux noirs, texte crème, Oswal
- 13709 v416 : téléphone, quatre filtres côte à côte : moins de marge pour que « Faction » ne soit
- 13804 v229 : sous la liste du deck, les rôles (Tank, Soin, DPS) en tuiles et les maximums par ra
- 13912 v232 : carte plus haute dans le style artiste (choix d'Amine : ni bande ni zoom). Les illu
- 13999 v237 : téléphone tourné en style artiste : plateau encadré à gauche sur toute la hauteur, 
- 14107 v292 : plateau à routes en croix d'Amine (plateau-herbe.webp, 1254 × 1254 px, cadre compri
- 14137 v296 : téléphone en portrait : plateau à palissade sans forêt (plateau-mur.webp, cases de 
- 14166 v241 : interface plus lisible (demande d'Amine)
- 14167 1 : compteur d'énergie toujours visible le jour : gros chiffre, jetons, à gauche du texte
- 14178 3 : le nom du jeu, coupé sur ordinateur (« Barric… »), n'est plus affiché pendant la parti
- 14184 7 : plus d'énergie (ou plus rien à jouer) : le bouton de la nuit appelle clairement
- 14216 téléphone en portrait
- 14218 ===== v245 : accueil du style artiste sur le modèle d'Amine (game-artx.js, axTitleHtml) ==
- 14235 v246 : les menus ouverts depuis l'accueil gardent son décor, assombri derrière le panneau
- 14297 textes posés sur le décor, sans fiche beige
- 14358 grands boutons (Collection et decks, Défi du jour) : panneau noir, icône, filet, libellé
- 14393 « Jouer » : panneau noir rougi (version B)
- 14436 « Jouer » respire : il grossit un peu et son halo s'élargit
- 14463 barre du bas
- 14546 PC peu haut et téléphone tourné : tout se resserre
- 14584 téléphone en hauteur : logo dans le ciel, menu sous le plateau, barre de 4 icônes
- 14669 entrée : le logo tombe et rebondit, les boutons glissent depuis la gauche, la barre monte 
- 14726 lueurs du décor : étoiles, brume devant la forêt, lucioles
- 14808 v246 : flamme de la lanterne de l'accueil plus forte (halo large qui vacille, mélangé en l
- 14840 v248 : chiffres et étiquette de type des cartes en Oswald (lisibles en petit)
- 14845 v249 : dégâts dans une bulle ronde (laiton, épée en filigrane), soin en vert ; PV d'un tan
- 14915 v256 : téléphone tourné (large mais peu haut) : les 13 familles de la collection ne tienne
- 14937 v257 : accueil sur PC : logo et boutons centrés en hauteur dans la colonne de gauche
- 14943 v257 : collection sur téléphone tourné : 2 lignes de 5 cartes, grande carte plus haute ave
- 14982 ===== v261 : énergie en cartouches de fusil (dessinées en SVG, cartoucheSvg dans game.js),
- 15022 ===== v258 : points de la collection : écrou de ferraille sur le panneau noir =====
- 15049 v260 : le décor de l'accueil reste fixe (ne suit plus la souris) ; lueurs et animations ga
- 15054 v263 : nouveau cadre de carte d'Amine (assets/art/ui/cadre-barricard.webp, 728 × 1106, fen
- 15105 reflet qui balaie l'illustration de temps en temps (coupé en mode économie et si l'apparei
- 15125 v402 : le reflet glisse par transform (de -60 % à 130 % de la carte, soit 475 % de sa larg
- 15172 dégâts et PV posés sur le bord bas du cadre : le parchemin reste au texte
- 15210 v263 : coût, dégâts et PV en relief : pièces bombées (reflet en haut, ombre en bas, bord m
- 15246 reflet bombé en haut de la pièce + éclat qui la traverse
- 15290 chiffres gravés : clair en haut, ombre en bas, contour sombre
- 15314 v263 : carte survolée (souris) ou touchée : elle grandit et monte au-dessus du bac pour se
- 15354 v263 : fenêtre de choix de cartes plus grande, pour bien voir les cartes
- 15363 v263 : onglets Pioche / Horde / Journal repliés : seule la rangée d'onglets reste
- 15370 v264 : identité visuelle des cartes (game.js : cardLook). Couleurs de rôle de l'artiste :
- 15399 liseré lumineux autour de l'illustration, teinte en bas de l'illustration, petite vie : da
- 15410 au-dessus du cadre (sinon caché par son ombre intérieure), en lumière douce qui éclaire le
- 15497 emblème de la bande (faction) imprimé en filigrane dans le parchemin
- 15522 pierre de coût : couleur du rôle et forme selon le type (rond survivant, carré défense et 
- 15542 Holographique : reflet arc-en-ciel qui glisse sur la carte, et paillettes
- 15580 Légendaire animée : braises qui montent et lueur dorée qui respire
- 15606 ===== v266 : idées validées pour les cartes (docs/IDEES_CARTES.md) =====
- 15607 12 : lumière de la scène : chaude le jour, bleue la nuit, rouge pendant la nuit rouge (htm
- 15628 11 : cadre métallique : un reflet glisse sur les ornements du cadre seulement (masque = le
- 15686 9 : bonus visibles : pièce verte, petite flèche, et elle grossit la première fois qu'on la
- 15735 10 : carte nouvelle : bandeau NOUVEAU et reflet (main) ; dans la collection, le même refle
- 15783 Mode économie et appareils qui demandent moins de mouvement : pas d'effet en boucle
- 15802 7 : douille éjectée quand on dépense de l'énergie (game-anim.js : ejectCartridge)
- 15817 4 : pièce qui tourne quand sa valeur change ; la tranche est une ombre qui glisse sur le c
- 15844 1 : récompense face cachée : une carte rare jaillit avec un éclat doré (game-anim.js : gol
- 15903 6 : défausse qui brûle : la carte se consume de bas en haut (masque qui monte), ligne de b
- 15963 5 : fusion spectaculaire (game-anim.js : fuseCardsFx)
- 16007 2 : carte avec une épaisseur : feuillets empilés (translateZ) et dos, sous la grande carte
- 16038 v267 (option B) : faction et rôle en un seul filigrane : plus de pastille en bas de la car
- 16061 v288 (choix d’Amine) : retour au cadre à fenêtre carrée (assets/art/ui/cadre-noir.webp, 63
- 16101 éditions spéciales : leur propre cadre carré de l’artiste
- 16156 v290 : les petites cartes (main) affichent aussi leur texte, plus gros pour rester lisible
- 16182 v289 : effets de la fenêtre (liseré, teinte, particules, reflet du métal) suivent la fenêt
- 16221 v289 : coût des pièges (hexagone) et des objets et réactions (losange) : même relief que l
- 16261 v295 : sur ordinateur, tout bouton cliquable grossit un peu au survol (demande d’Amine).
- 16272 ===== v301 : nouvel accueil d'Amine (game-accueil.js, maquette-accueil.html) =====
- 16311 téléphone : le bas de l'image se fond dans le noir sous le menu
- 16318 PC : voile sombre à gauche derrière le menu
- 16582 logo : respire avec une lueur rouge, tremble à chaque éclair
- 16603 boutons : les anciens boutons de l'accueil, mais ils ne grossissent plus (ni au survol ni 
- 16629 v302 : animations des menus (game-menufx.js) ; rien en Mode économie ni en « mouvement réd
- 16630 1 : copie du panneau qui s'efface à la fermeture
- 16649 2 : cascade, un bloc après l'autre (--mi posé par show)
- 16660 3 : boutons qui s'enfoncent, vague au toucher, lueur sous la souris
- 16694 4 : lignes de balayage d'un vieux poste radio à l'ouverture
- 16724 5 : reflet rouge qui glisse de l'ancien onglet au nouveau ; interrupteurs qui rebondissent
- 16747 6 : la pause floute et assombrit le plateau peu à peu
- 16763 7 : médaille du succès (reflet, éclats) et cadenas qui secoue
- 16808 8 : reflet sur les barres une fois remplies
- 16821 9 : trop cher, le prix secoue en rouge
- 16847 v347 : bouton du leurre (la nuit) : lueur ambrée tant qu'il est disponible, allumé quand i
- 16878 v347 : en style artiste, le leurre est posé sur le coin bas gauche du plateau, en gros pou
- 16899 v388 : coups de l'abri (Porte-voix, Monsieur Paille, Projo), empilés au-dessus du leurre
- 16936 v391 : vue de l'abri sur le plateau : plateau flouté, abri net, 4 emplacements en cercles
- 16996 les cercles sortent de l'abri un par un, avec un petit rebond
- 17039 l'amélioration qui vient d'être installée arrive avec un choc
- 17105 au nord, le nom passe au-dessus du cercle (sinon il touche l'abri)
- 17170 v359 : « Rappeler » et « Annuler » sur téléphone, posés sur le mur du bas du plateau (touj
- 17215 v360 : téléphone : la fiche d'une unité touchée (PV, dégâts, bonus) ne passe plus sous « A
- 17243 les cases bleues et « Rappeler » (sur le plateau) suffisent : la phrase d'aide laisse la p
- 17247 fiche d'unité ouverte : la bulle du tutoriel se retire le temps de la lire (sinon la main 
- 17251 v362 : diagnostic d'erreur (signalerErreur, game.js) : petite bande en haut de l'écran, un
- 17270 essai Survie : raison de la proposition sous la carte de l'aube
- 17281 v368 : deck Survie : carte titulaire (cadre doré) et carte bannie (éteinte)
- 17300 v370 : l'aube sur un seul écran (bandeau de mutation, résultat d'événement, carte choisie,
- 17343 v372 : bouton du troc (le jour), bilan d'une ligne, détail de la nuit replié
- 17379 v376 : un seul arbre de talents : portrait en haut, branches en colonnes, cases illustrées
- 17418 le tronc : un trait sous le portrait, une barre qui relie les branches, un trait vers chac
- 17536 v377 : icônes peintes des talents ; grisées tant que le talent est fermé
- 17582 v377 : détail du talent choisi, bandeau sombre comme l'arbre
- 17630 v442 : talents provisoires (bord vert en pointillés, « − » pour retirer), cases grises et 
- 17731 v403 : fluidité sur PC. La nuit (sauf cartes jouables) ou sous un écran ouvert, les reflet
- 17741 v412 : pastille « N talents » sur « Affronter la nuit » quand un point de talent attend d'
- 17774 ===== Options en onglets (v416) : une liste de réglages façon jeu, plus de menus déroulant
- 17816 une ligne par réglage : le nom à gauche, la commande à droite
- 17839 volumes : nom et valeur au-dessus, curseur sur toute la largeur
- 17883 flèches dessinées en CSS (pas de caractère spécial)
- 17909 ===== v416 : écran du jour sur téléphone, tailles minimales de texte et zones à toucher ==
- 17910 « Nuit rouge dans N » était à 8 px : information importante, on la rend lisible
- 17925 les petits boutons du haut (pause, son…) gardent leur taille mais se touchent sur 44 px de
- 17935 ferraille du bouton Troc : petite pastille dans le coin (elle tombait sous le bouton, comm
- 17954 v451 : carnet des combos (game-carnet.js) : lignes des Succès, pastille teintée selon la m
- 17963 ===== v457 : ordinateur, main à droite (demande d'Amine) : le plateau prend toute la haute
- 17973 le porte-cartes garde ses proportions de bois, calculées sur la largeur de la colonne (--a
- 17999 v465 : cartes en grille de 3, entièrement visibles (choix d'Amine après l'essai des cartes
- 18042 v461 : roue d'actions autour de l'élément touché sur le plateau (game-roue.js, maquette A 
- 18059 Mode économie : pas de flou (coûteux), seulement l'assombrissement
- 18159 ouverture : les boutons sortent du centre l'un après l'autre
- 18184 ===== v474 : bouton de la nuit pendant la vague : vitesse en gros, consigne en petit =====
- 18202 v474 : téléphone, la case Deck cède un peu de place à Réserve et Défausse (« Défausse » dé
- 18206 v474 : PC, cadre d'aide du jour : les cartouches d'énergie à gauche, le texte à droite (il
- 18218 v474 : phrase du ciel sur une étiquette de papier : lisible même devant les miradors sombr
