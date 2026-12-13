# Carte du code (générée)

Fichier généré par `node tools/carte-code.js` (lancé aussi par `node tools/test.js`). **Ne pas modifier à la main.**
Guide écrit à la main : `docs/CODE.md`. Les numéros de ligne permettent `sed -n 'N,Mp' fichier | cut -c1-300`.

## Ordre de chargement (index.html)

1. `src/i18n.js` (57 lignes)
2. `src/lang-en.js` (2928 lignes)
3. `src/data-cartes.js` (2307 lignes)
4. `src/data-horde.js` (133 lignes)
5. `src/data-partie.js` (115 lignes)
6. `src/engine.js` (5371 lignes)
7. `src/audio.js` (969 lignes)
8. `src/art-liste.js` (3 lignes)
9. `src/game.js` (1870 lignes)
10. `src/game-draw.js` (7823 lignes)
11. `src/game-ui.js` (3042 lignes)
12. `src/game-screens.js` (1891 lignes)
13. `src/game-menu.js` (898 lignes)
14. `src/game-anim.js` (1317 lignes)
15. `src/game-fiche.js` (694 lignes)
16. `src/game-fx2.js` (355 lignes)
17. `src/game-artx.js` (930 lignes)
18. `src/game-coll.js` (1269 lignes)
19. `src/game-fx3.js` (558 lignes)
20. `src/game-fx5.js` (894 lignes)
21. `src/game-load.js` (216 lignes)
22. `src/game-accueil.js` (267 lignes)
23. `src/game-menufx.js` (299 lignes)
24. `src/game-3d.js` (2018 lignes)

## Fonctions enveloppées

Un fichier chargé plus tard remplace la fonction par une version qui appelle l’ancienne (`const r0 = render; render = function () { r0.apply(this, arguments); … }`).
Pour modifier ou déboguer une de ces fonctions, **regarder toute la chaîne**, dans l’ordre (la dernière enveloppe s’exécute en premier).

| Fonction | Définie dans | Enveloppée ensuite par (ordre de chargement) |
|---|---|---|
| `frameInner` | game-draw.js:7212 | game-artx.js:445, game-fx3.js:483, game-fx5.js:150 |
| `collectionScreen` | game-screens.js:1112 | game-anim.js:433, game-coll.js:1251 |
| `deckEditor` | game-screens.js:1081 | game-anim.js:441, game-coll.js:1260 |
| `drawFloats` | game-draw.js:6587 | game-fx5.js:741, game-fx5.js:887 |
| `syncZ` | game-draw.js:2392 | game-fx2.js:201, game-artx.js:698 |
| `unitAnim` | game-draw.js:3315 | game-fx3.js:330, game-3d.js:149 |
| `buildGround` | game-draw.js:1310 | game-artx.js:38 |
| `drawFX` | game-draw.js:6482 | game-fx5.js:631 |
| `drawPlace` | game-draw.js:7100 | game-fx3.js:318 |
| `drawRamparts` | game-draw.js:5273 | game-3d.js:190 |
| `drawShelter` | game-draw.js:5778 | game-fx5.js:501 |
| `drawSpr` | game.js:287 | game-3d.js:101 |
| `drawUnit` | game-draw.js:3408 | game-3d.js:135 |
| `drawUnitInner` | game-draw.js:3529 | game-3d.js:178 |
| `drawWires` | game-draw.js:5457 | game-3d.js:195 |
| `drawZombie` | game-draw.js:5910 | game-3d.js:120 |
| `lights` | game-draw.js:6789 | game-fx3.js:381 |
| `placeHints` | game-draw.js:7814 | game-fx2.js:246 |
| `pushSpriteEyes` | game-draw.js:2852 | game-3d.js:130 |
| `ringFog` | game-draw.js:2103 | game-artx.js:405 |

## Ajouts aux fonctions (avant / après)

Depuis la v394, un fichier chargé plus tard ajoute un effet à une fonction de l’interface avec `avant('nom', fn)` ou `apres('nom', fn)` (`src/game.js`) ; la fonction de base `nom` lance `nomBase` entre les deux. Les « avant » tournent du dernier inscrit au premier, les « après » dans l’ordre ci-dessous.

| Fonction | Base | Ajouts (ordre de chargement) |
|---|---|---|
| `render` | game-ui.js:833 | après game-fx2.js:260, après game-artx.js:94, après game-artx.js:166, après game-artx.js:359, après game-artx.js:395, après game-artx.js:546, après game-artx.js:595, après game-fx5.js:794 |
| `playEvents` | game-ui.js:10 | après game-anim.js:1009, après game-fx2.js:324, après game-fx3.js:76, après game-fx5.js:104, après game-fx5.js:768 |
| `applyArt` | game.js:371 | après game-artx.js:82, après game-artx.js:354, après game-artx.js:549, après game-artx.js:920 |
| `feltLayout` | game-ui.js:2874 | avant game-artx.js:537, après game-artx.js:540, après game-artx.js:659 |
| `show` | game-screens.js:764 | après game-anim.js:1295, avant game-menufx.js:269, après game-menufx.js:279 |
| `showAch` | game.js:995 | avant game-anim.js:1245, après game-anim.js:1248, après game-menufx.js:241 |
| `resumeWave` | game-ui.js:2725 | avant game-anim.js:999, après game-anim.js:1002 |
| `tapCell` | game-ui.js:2566 | avant game-ui.js:3029, après game-ui.js:3036 |
| `title` | game-menu.js:480 | avant game-artx.js:326, après game-artx.js:334 |
| `axGlow` | game-artx.js:259 | après game-accueil.js:251 |
| `dawnStep` | game-screens.js:30 | après game-anim.js:332 |
| `giftScreen` | game-screens.js:424 | après game-anim.js:765 |
| `hide` | game-screens.js:823 | avant game-menufx.js:27 |
| `keepEnd` | game-menu.js:619 | avant game-fiche.js:206 |
| `mergeFx` | game-ui.js:1825 | après game-anim.js:846 |
| `nightBanner` | game-menu.js:253 | après game-fx2.js:283 |
| `optionsScreen` | game-screens.js:636 | après game-artx.js:909 |
| `pilesHtml` | game.js:1707 | après game-artx.js:581 |
| `shelHit` | game-ui.js:771 | après game-fx2.js:346 |
| `zoomCf` | game-menu.js:276 | après game-anim.js:345 |

## Actions des boutons

Un bouton `data-a="nom"` appelle `ACT.nom` (objet `ACT` de `game-screens.js`, ligne 1193).

testmode:1194 · teststart:1201 · tcards:1219 · tadd:1235 · options:1241 · optab:1243 · optclose:1252 · presume:1259 · pquit:1264 · prestart:1268 · prestart2:1272 · pmenu:1281 · closeov:1282 · bpick:1286 · artstyle:1294 · new:1301 · prepdeck:1312 · prepch:1317 · preppl:1321 · preprel:1332 · prepmen:1336 · start:1342 · edit:1362 · dkp:1363 · cfam:1371 · crole:1382 · cpg:1393 · cfmore:1397 · atel:1401 · dkdraw:1408 · dkm:1412 · dkreset:1421 · svc:1430 · svaube:1461 · coll:1469 · mdet:1477 · achs:1478 · gift:1479 · gyes:1480 · gno:1481 · gdone:1482 · mback:1483 · evo:1487 · unlock:1488 · load:1501 · title:1506 · close:1507 · rules:1508 · stats:1512 · rgo:1513 · retuto:1517 · deck:1529 · dawn:1537 · talsel:1539 · tal:1543 · talclose:1558 · relic:1563 · evc:1568 · todraft:1586 · draft:1587 · shop:1604 · trocclose:1605 · day:1666 · nightpick:1667 · nightgo:1673 · daily:1677 · wish:1680 · dpick:1690 · peek:1695

Ajoutées ou remplacées ailleurs : unlock (game-anim.js:523) · dkp (game-anim.js:549) · dkm (game-anim.js:583) · prepdeck (game-anim.js:615) · start (game-anim.js:729) · gift (game-anim.js:798) · relic (game-anim.js:1152) · prepmen (game-anim.js:1228) · fshare (game-fiche.js:688) · credits (game-artx.js:902)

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

- **397** extension : nouvelles cartes de faction
- **920** v89 : 6 nouveaux survivants
- **985** v120 : cartes de victoire (vic = niveau de Mutation à vaincre pour la débloquer ; jamais e
- **1083** v76 : logistique (équipements, postes de soutien, nouvelles défenses, pièges, objets et ré

### src/data-horde.js

> Données de la horde : types de zombies, événements de la nuit, mutations, niveaux de Menac

(aucune fonction nommée)

### src/data-partie.js

> Données de la partie : reliques, personnages, boutique.

(aucune fonction nommée)

### src/engine.js

> Moteur du jeu : règles pures, sans DOM. Utilisé par le jeu (navigateur) et par les outils 

- **1** (début) : roleOf:47 vacate:136 masterBuilderBonus:158 dogsAround:163 baseOf:193 edOf:196 ck:200 talNorm:222 talTabs:241 talList:251 talLock:266 talReq:276 talTake:288 levelUp:295 talAuto:303 waveCount:401 famCounts:423 famLevel:432 famLevels:439 allies:453 wallGroup:459 enclosed:479 electrified:498 igniteWall:523 breakWall:530 burnWalls:541 sol:561 nightOffers:575 hurt:593 recruit:604 dawnEvent:1186 resolveDawn:1198 testProgress:1217 mutate:1232 zhit:1260 moves:1356
- **1380** chemins des zombies : blockCosts:1386 field:1418 abriteParUnMur:1454 sapBlast:1462 pathStep:1481 killZones:1499 back:1540 shuffle:1549
- **1557** état d'une partie : newState:1571 unlocks:1657
- **1667** collection et deck (entre les parties) : giftOffer:1677 defiProgres:1690 edKill:1759 killScrap:1765 applyMenace:1787 deckError:1797 newDay:1818
- **1859** améliorations et reliques : statistiques réelles d'une carte : upgDesc:1861 stat:1878 upgrade:1928 addRelic:1932 relicChoices:1942 draftChoices:1948
- **1966** mode Survie (v364) : le deck se construit pendant la partie : survieKit:1993 svTitWhy:2039 svError:2054 svDefault:2062 survieOffer:2074 dailyPlan:2188 dailyState:2219 storeOffer:2240 buyStore:2253 pay:2259 fireAmmo:2271
- **2291** pose des cartes : frees:2307 canMove:2320 move:2324 wallLinks:2336 fixLinks:2343 recall:2351 placeBench:2362 useCharges:2385 lineCells:2397 placeLine:2413 canPlace:2427 place:2453
- **2544** fusion et évolutions : absorb:2560 merge:2585 mkey:2638 mtr:2644 cure:2657 blessWave:2678 reviveFall:2691 rebuildWall:2704 lose:2716 applyItem:2792
- **2825** la nuit : waveList:2836 broodDeath:2884 zMaxHp:2890 newcomers:2900 spawn:2905 bigNight:2915 nextWave:2919 resetTankNight:2925 startNight:2930 chefsEnJeu:3001 chefMult:3009 chefSoinMult:3036 hit:3050 explode:3106 blastTrap:3144 spreadFire:3177 wetCells:3222 zoneFrom:3232 distZone:3242 comboTxt:3253 igniteCell:3258 embrase:3267 deflagrate:3291 vapeur:3317 electrocute:3331 toxify:3359 smokeCloud:3366 glisse:3373 blastSurfaces:3394 leakGas:3404 surfaceTick:3413 lureTarget:3441 nearestLure:3450 squad:3474 dmgParts:3486 pushZombie:3554 zombieBehind:3589 attack:3598 healTurn:3722 strike:3789 tankRetort:3955 trapKind:3992 trapLife:4010 trapRoll:4016 spendTrap:4023 dullTrap:4032 wearFlowTrap:4051 rearmTrap:4056 rearmNearTraps:4061 serviceTraps:4070 rearm:4102 disarm:4109 enter:4115 step:4214 endNight:4623 canReact:4711 lure:4729 cutAbri:4736 abriDawn:4744 abriTick:4752 mostHurt:4779 canCoup:4800 coup:4808 abriRemove:4829 abriMigrate:4837 react:4848 runNight:5045

### src/audio.js

> Sons du jeu : générés en code avec Web Audio, plus des grognements de zombies enregistrés 

(aucune fonction nommée)

### src/art-liste.js

> Généré par node tools/art-liste.js : images du style artiste présentes dans assets/art/ (n

(aucune fonction nommée)

### src/game.js

> Rendu canvas, interface et boucle de jeu. Dépend de src/engine.js (global Z).

- **1** (début) : avant:9 apres:12 lancerAjouts:16 avecAjouts:24 signalerErreur:141 loadSprites:264 sprK:281 drawSpr:287 hdArt:353 applyArt:368 applyArtBase:371 cardStats:414 ajouterDefsCartouches:494 cartoucheSvg:498 seen:524 novice:531 cardLook:556 bonusCoins:614 isNewCard:635 markCardSeen:642 cardFace:683 saveOpt:789 applyOpt:797 applyCur:817 toggleFs:836 unpause:858 R:866
- **897** state
- **899** progression entre les parties (localStorage) : trimCopies:901 loadMeta:909 endTest:933 saveMeta:938 ach:979 showAch:992 showAchBase:995 deckCanAdd:1028 svDeck:1037 edGain:1058 edCommit:1067 edDrop:1097 achCheck:1123 defiCheck:1149 achNight:1162 achScreen:1171 tuto:1190 guideStep:1221 guideOk:1365 tutoTip:1386 tutoHand:1398 tutoPicks:1421 tutoEnd:1426 newGame:1441 fillHand:1488 drawCards:1503 syncBoard:1535 rebuildPos:1567 cellRect:1578 fly:1583 animPiles:1645 pilesHtml:1704 pilesHtmlBase:1707
- **1777** sauvegarde (localStorage, marche aussi dans Electron/Tauri) : save:1780 loadSave:1805 clearSave:1832 resume:1838

### src/game-draw.js

> Dernier Abri : dessin de la carte (canvas), effets visuels et boucle d’affichage.

- **3** canvas setup : fit:30 rng:50 leafTree:214 pineTree:267 rockDeco:308 logDeco:331 cactus:359 deadBush:387 carWreck:407 concreteBlock:434 barrel:451 rubble:476 deadTree:492 roofDeco:506 lampPost:583 puddle:604 manhole:614 mushroom:632 tumbleweed:649 skull:658 pumpkin:680 hayBale:705 snowdrift:728 snowman:742 boulderBig:772 buildCity:783 cityRing:800 proj:884 poly:888 tone:896 building3d:901 cactus3d:973 rock3d:1041 ringItem:1106 dirtRoad:1137 drawWoods:1229 setBiome:1302 buildGround:1310 boardEdge:1764 boardFrame:1948 ringFog:2103 drawEdgeNight:2128 clearDecals:2171 splat:2174
- **2186** v274 : idée 8, le plateau garde les traces des nuits : resetMarks:2197 sampleHordeTrail:2205 buildTrail:2221 drawHordeTrail:2239 drawBloodMark:2252 addBloodMark:2287 redrawDecals:2294
- **2302** live visual state : vib:2322 camZoom:2337 shake:2342 jit:2352 zFacing:2358 zpos:2375 syncZ:2392
- **2443** dessin : un seul style pour tout le jeu (contour sombre, ombre portée, ombrage, petits dét : ell:2445 circ:2452 line:2459 oEll:2469 oCirc:2473 oLine:2477 oRect:2481 rrect:2487 oRound:2491 shade:2500 person:2668 dogShape:2793 zombieBlinkOpen:2835 lightAt:2841 pushSpriteEyes:2852 hpBar:2887 shieldBar:2892 drawBars:2895 socle:2916 etatDuSocle:2971 cheminSocle:2977 fissuresSocle:2989 peindreSocleMetal:3015 socleMetal:3095 refletEvolution:3112 trackBoard:3146 cracks:3237 crater:3258 groundCrack:3283 wallJit:3307 unitAnim:3315 drawUnit:3408 drawUnitInner:3529 wallSect:4299 wallPost:4531 drawPerched:4609 feuLayout:4628 feuPoint:4697 feuCellPath:4712 feuTongue:4733 drawTrapStates:4744 surfCenter:4789 surfSafe:4794 drawSurfaces:4801 surfBlobPath:4819 surfGlints:4862 drawWater:4883 drawFuel:4925 drawHydrant:4968 drawGas:4994 drawSmoke:4998 drawNuage:5017 drawFireBeds:5041 feuFlame:5091 drawFireFlames:5098 drawCurrent:5218 drawEnclosure:5246 murRelief:5264 drawRamparts:5273 wireSect:5430 wirePost:5453 drawWires:5457 drawGuide:5534 guideHand:5564 drawKillZones:5633 drawBossRoute:5667 drawAbriUpgrades:5722 drawShelter:5778 zAnim:5881 drawZombie:5910
- **6062** effects : addFX:6063
- **6068** v336 : les tirs partent de la bouche de l'arme : debutBouche:6080 noterBouche:6088 pointeImage:6098 noterBoucheImage:6139 boucheArme:6148 drawTir:6159 drawEclairBouche:6205 drawGrassBlade:6233 tapScale:6248 tapZoom:6259 boardTapFx:6268 risePuff:6316 pieceTapReact:6332 poseImpactFx:6358 drawPoseFx:6383 burst:6414 drawHealBolt:6433 drawHealGlow:6457 drawFX:6482 floatTxt:6584 drawFloats:6587 mkGlow:6657 drawSky:6678 drawGlow:6759 lights:6789 drawFog:6886 drawAmbient:6900 drawSpriteEyes:6978 drawDark:7009 suivreEtatPage:7067 frame:7074 drawPlace:7100 titleDeco:7159 frameInner:7212 safeTxt:7470
- **7480** portée d'une unité touchée (v303, proposition C) : reachCells:7484 reachOutlinePath:7490 drawHealCross:7503 drawReticle:7512 drawReachZone:7534 edAura:7578 dmgCached:7669 bTag:7675 dmgBadge:7693 dmgLinks:7714 placeGain:7779 placeHints:7814

### src/game-ui.js

> Dernier Abri : interface du jour et de la nuit (fiche, main, plateau, déroulé de la nuit).

- **3** combat events → visuals : playEvents:7 playEventsBase:10 weaponSoundByKind:644 sndPan:651 showHeal:659
- **690** UI : ficheHtml:692 trackHtml:723 tagsHtml:740 shelHit:768 shelHitBase:771 placerActionsTelephone:792 trocSync:811 majHtml:824 render:830 renderBase:833 boutonsNiveau:1087 clicBoutonsAction:1096 fireAmmo:1138 updatePreview:1162 curAt:1366 useBuild:1387 spentTrace:1395 countPlay:1403 placeLineUI:1414 dmgInfo:1464 dmgSnap:1478 bonusMsg:1486 ficheUnite:1530 unitLine:1538 trapStateLine:1636 boutonsPiege:1647 actionPiege:1656 hint:1760 showHint:1769 checkHints:1797 mergeFx:1822 mergeFxBase:1825 chainFx:1865 comboFx:1879
- **1890** v427 : animations des combos d'éléments : halo:1899 eclairEcran:1918 zigzag:1930 embraseFx:1962 ondeFx:1975 zapFx:2024 nuee:2059 deflagFx:2068 vapeurFx:2107 foudreFx:2136 bouleFx:2148 toxiqueFx:2174 glisseFx:2183 gelFx:2203 brisFx:2211 lureFx:2219 lureReady:2227 lureBtn:2231 toggleLure:2245 playLure:2252 coupReady:2265 coupBtns:2268 playCoup:2296 abriPostSel:2337 abvEl:2341 abvSlotHtml:2353 abriOvSync:2360 abvKeep:2408 abvClose:2424 abvClick:2434 abriPutSlot:2445 playReact:2470 snapUndo:2508 doUndo:2523 squadFx:2550 tapCell:2563 tapCellBase:2566 peekScreen:2697 wavePause:2710 resumeWave:2722 resumeWaveBase:2725 countBosses:2740 slowOnBoss:2743 night:2748 feltLayout:2871 feltLayoutBase:2874 ftPioche:2917 ftHorde:2941 ftJournal:2957 feltTabs:2985

### src/game-screens.js

> Dernier Abri : écrans (aube, options, collection, decks, préparation) et actions des bouto

- **3** l'aube : relique, carte pour demain, boutique : dawn:5 afterRelic:21 dawnStep:27 dawnStepBase:30 survieWhy:69 survieDraft:85 dawnScreen:105 dawnTxt:113 piegesAube:148 talPourquoi:162 talentScreen:166 shopScreen:209 trocHtml:217 storeScreen:232 listScreen:246 removeCard:251 nightScreen:262 nextDay:276 victory:290 leaveWin:350 wishBtn:374 demoEnd:379 giftStart:406 giftLeft:416 giftScreen:421 giftScreenBase:424 giftSync:441 giftTap:462 giftTake:486 giftDone:489 statsScreen:507 logRun:531 end:546 zombieFace:614 optionsScreen:631 optionsScreenBase:636 optionsSelecteurs:694 runInfo:704 pfoot:743 show:761 showBase:764 countUp:802 hide:820 hideBase:823
- **831** collection, decks et préparation de la partie : takeLegacy:833 ensureMeta:845 prepScreen:891 cfOpen:950 cfPool:960 cfList:970 cfTabs:986 cfBar:1004 cfPips:1023 cfBookHTML:1031 cfBook:1042 cfSync:1075 deckEditor:1081 collectionScreen:1112 cfApply:1174 evoScreen:1181 nextUnlockTxt:1826 abriTag:1851 abriScreen:1857 abriDetail:1863

### src/game-menu.js

> Dernier Abri : défi quotidien, tableau des combats, menu pause, raccourcis, accueil et dém

- **3** défi du jour (v151) : une seule nuit contre la horde du jour, 8 cartes tirées « 1 parmi 3  : dailyEnd:9 dailyBest:13 dailyScreen:34 dailyDraft:44 dailyStart:54 dailyOver:63 pauseMenu:214 abortNight:224 nightBanner:250 nightBannerBase:253 zoomCf:273 zoomCfBase:276 zoomClose:291 title:477 titleBase:480 meterHead:535 meterBody:540 meterSync:571 keepEnd:616 keepEndBase:619 detScreen:622 detSync:629 muteIcon:648 iosHint:657 hglowFit:860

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

- **1** (début) : ficheData:7 ficheEdge:81 rapportHtml:134 ficheInsert:177
- **221** image à partager (1080 × 1350) : fRound:230 fCover:239 fFit:250 ficheCanvas:259 ficheShare:645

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

### src/game-fx3.js

> v230 : quatrième série d'effets (validée par Amine). Affichage seulement, aucune règle ne 

fx3Reset:67 fx3Events:81 fx3DawnK:221 fx3Corpses:227 fx3Idle:364 fx3Weather:407 fx3Layer:468 fx3Cam:535

### src/game-fx5.js

> v240 : le camp prend vie (demande d'Amine). Affichage seulement, aucune règle ne change.

- **1** (début) : fx5On:64 fx5Named:71 fx5Line:80 fx5Say:87 fx5Events:109 fx5Tick:158 fx5Edge:227 fx5Crows:236 fx5Shoo:265 fx5Crow:272 fx5Chores:359 fx5Smoke:469 fx5Marks:509 fx5Leaves:563 fx5Dusk:613 fx5Wrap:658 fx5Bubbles:672
- **750** v412 : montée de niveau visible (décision d'Amine) : nivUnites:756 nivSynchro:765 pastilleTalents:802 nivChevrons:813 nivDessin:827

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

- **628** Zombies en 3D en direct
- **1050** Survivants en 3D en direct (v316)
- **1144** v329 : le pack 3D (tourelles, chiens-cowboys, groupes, véhicules)
- **1663** v331 : défenses, postes et pièges en 3D (src/objets-3d.js)
- **1851** rendu : les animations d'abord, puis les images à refaire

## src/style.css

17831 lignes. Les règles s’empilent par version : **à sélecteur égal, la dernière l’emporte**. Le style artiste est sous `html.artx` (1378 lignes). Chercher un sélecteur avec `grep -n` plutôt que par section.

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
- 7196 Dorée
- 7230 Blindée
- 7256 Fantôme
- 7283 Holographique
- 7315 Ensanglantée
- 7381 v184 : carte choisie à la récompense : un tampon à l'encre sur l'illustration (remplace la
- 7433 v185 : plus de rareté écrite sous les cartes offertes : le halo suffit ; une carte spécial
- 7449 v186 : un seul code de halo partout : la couleur de la rareté (commune verte, rare bleue, 
- 7502 v189 : fiche d'unité en pastilles (PV, dégâts, portée, victimes) et détail des bonus de dé
- 7598 tutoriel : main qui montre le geste
- 7640 v191 : bouton des trous, bouton de la nuit vivant, nuit rouge, maison touchée
- 7742 ===== v196 : refonte de l'interface du style artiste (maquette d'Amine) — seulement sous h
- 7763 Trois polices, trois rôles (v248) :
- 7788 panneaux : encre sombre usée, liseré clair très fin
- 7808 titre : bandeau sombre, capitales condensées, trait rouge à gauche
- 7870 fiches de papier : parchemin crème, bord noir
- 7889 boutons : parchemin, texte noir en capitales ; principal : rouge sang ; plus de bois ni de
- 7948 icônes du haut : carrés sombres
- 7962 onglets, choix, quantités : cases sombres ; le choisi en rouge
- 8006 champs, menus déroulants, barre de filtres, étagère du bas
- 8044 curseurs et cases : rouge ; les cases des Options deviennent des interrupteurs
- 8086 succès et barres de progression
- 8103 écran de jeu : fiche de nuit, main, tableau et tapis PC en encre sombre (plus de feutre ve
- 8126 jour en cours : étiquette de parchemin, comme sur la maquette
- 8152 v197 : écran de jeu d'après la 2e maquette d'Amine
- 8153 téléphone en hauteur : grande étiquette « JOUR n » posée à gauche de la fiche de nuit
- 8197 piste des nuits : cases sombres, nuit rouge en rouge sang, nuit en cours en parchemin
- 8235 pastilles (survivants, menaces, ferraille) : parchemin à bord noir
- 8258 énergie : cases jaunes dans une barre sombre ; Annuler : bouton sombre à bord vert
- 8282 zombies de la horde : jetons ronds à liseré, chiffre sur pastille claire
- 8286 v197 : boutons en métal usé (demande d'Amine) : acier brossé, rayures, rouille et rivets ;
- 8326 onglets et icônes : métal sombre bruni, le choisi en tôle rouge
- 8352 v198 : métal uniforme (plus de taches de rouille sur les bords, rayures discrètes) ; cadre
- 8408 ===== v199 : relief (demande d'Amine) : métal éclairé et bosselé, biseaux, texte gravé ; p
- 8429 panneaux et cadres : tôle épaisse bosselée, éclairée d'en haut, biseau clair en haut et so
- 8465 boutons secondaires : plaque d'acier brossé épaisse, texte gravé
- 8488 bouton principal : tôle peinte en rouge, bosselée
- 8506 onglets : touches de métal, la choisie enfoncée et rouge
- 8544 champs creusés dans le métal
- 8561 « Affronter la nuit » : le panneau de la maquette (tôle rouge cabossée, cadre de métal noi
- 8593 ===== v200 : refonte du jeu (maquettes validées par Amine), style artiste seulement (html.
- 8594 v201 : retour au cadre cartoon (choix d'Amine) avec les illustrations de l'artiste ; son c
- 8595 ---- PC (html.felton) : bandeau en haut, colonne d'infos à gauche, plateau au centre, fich
- 8701 bandeau : étiquette du jour à gauche, icônes et abri à droite
- 8749 cadres en métal fin et foncé : colonnes, plateau, main
- 8772 pioche à droite de la main, défausse à gauche
- 8838 ---- téléphone en hauteur : bandeau en fond du haut, bouton carré « Affronter la nuit » à 
- 8907 bouton de vitesse (nuit) : plaque d'acier lisible
- 8923 ===== v201 : PC — plateau sur toute la hauteur, colonnes gauche et droite de même hauteur 
- 9045 ===== v202 : fonds d'Amine à l'accueil et derrière le jeu, lueurs de l'accueil sur ce déco
- 9140 v203 : PC — panneau de droite : jour et icônes, fiche d'unité, grande carte (survolée ou c
- 9187 v204 : PC — le plateau garde sa taille maximale ; sur grand écran, les panneaux prennent t
- 9221 ===== v205 : PC — panneau gauche en 3 blocs (nuit, onglets Pioche/Horde/Journal, défausse 
- 9414 ===== v206 : nuit (PC) — hors du canvas, l'image du plateau s'assombrit exactement comme l
- 9418 v208 : nuit (PC) — canvas des brumes de la v195 prolongées sur la palissade (#axFx), fondu
- 9422 v211 : PC — cadre en acier serré autour du plateau ; le canvas du jeu déborde jusqu'au cad
- 9430 ===== v213 : collection et decks en classeur (style artiste seulement) (inspiré de Hearths
- 9466 intercalaires : de vrais onglets de classeur, collés à la page ; l’onglet choisi se fond d
- 9544 recherche + bouton Filtres sur une ligne ; les menus s’ouvrent dessous
- 9594 puces de rôle et de type
- 9630 le classeur : une page de papier réglé à anneaux
- 9676 page qui tourne comme un livre, autour de la reliure à gauche
- 9776 repères : « Nouveau », carte spéciale cachée derrière (coin doré)
- 9805 Atelier : les cartes acquises s’éteignent, celles qu’on peut payer brillent
- 9832 éditeur de deck : toucher une carte l’ajoute ; le deck est un tiroir en bas (téléphone) ou
- 10076 v415 : conseil de bannir quand l'aube dépasse 60 cartes (préparation et éditeur de deck)
- 10200 ===== v213 : le classeur dans le style artiste (acier, papier crème, rouge, capitales Oswa
- 10364 le pied de la collection et le tiroir du deck : même plaque d’acier rivetée, liseré rouge
- 10441 v214 (style artiste) : feuille avec de la profondeur (pile de pages, reliure, coin corné) 
- 10565 v214 : lignes du deck de la même couleur crème que le papier des cartes (cadre.webp)
- 10585 ===== v215 : pack « maquette » d'Amine (style artiste seulement) : images en découpe 9 cas
- 10607 boutons secondaires : tuile charbon, texte crème
- 10628 bouton principal : tôle rouge sang tachée, texte crème cerné de noir
- 10654 « Affronter la nuit » : droit, mains de zombies par-dessus la tôle, sous le texte
- 10674 onglets : tuile charbon, le choisi en rouge
- 10684 boutons icônes (son, musique, plein écran)
- 10696 étiquette du jour : parchemin brûlé
- 10704 fiches et pastilles en papier : parchemin aux bords brûlés
- 10727 énergie : cases jaunes à bord sombre
- 10736 ===== v216 : nouvelle disposition du style artiste (maquettes d'Amine) : #ax3 (game-artx.j
- 10778 formes communes : panneau noir
- 10788 ciel du jour : jour (ou nuit) en haut à gauche, phrase dessous, tampon à côté
- 10926 piste des nuits
- 10983 camp : icônes et chiffres, sans pastilles
- 11041 Deck (dos noir biohazard), Réserve et Défausse : trois formes séparées
- 11169 onglets Pioche / Horde / Journal : liste en lignes sombres, liseré de couleur, illustratio
- 11234 colonne de droite : logo et icônes centrés sur l'abri, abri, grande carte, énergie, bouton
- 11376 v251 : « Affronter la nuit » au style de « Jouer » (panneau noir rougi, halo de braise), a
- 11409 fond rouge du bouton, comme « Jouer »
- 11424 sticker de zombies, à gauche du texte et à l'intérieur du bouton
- 11439 police d'horreur sur « Affronter la nuit » (le bouton de vitesse, pendant la nuit, garde O
- 11445 v253 : plus de carte jouable, « Affronter la nuit » brille et respire comme « Jouer ».
- 11521 ---- ordinateur ----
- 11565 ---- téléphone en hauteur ----
- 11566 v250 : le décor couvre tout l'écran, recadré au centre et assombri (avant : bande de 270 p
- 11739 v230 : plateau d'Amine avec la forêt (plateau-foret.webp) : l'image entière est sous le ca
- 11805 v217 : bac de cartes en 3 couches : le fond (découpe 9 cases : les poteaux et la planche d
- 11884 v217 : abri en panneau noir, texte crème
- 11904 v217 : onglets en formes pleines (panneau noir) ; l'onglet ouvert a un trait rouge en haut
- 11925 v217 : Deck, Réserve et Défausse toujours pleins ; vides ou pendant la nuit, seuls le chif
- 11933 v217 : ordinateur : plateau et bac (même largeur, comme l'image d'Amine) au centre, colonn
- 11965 v217 : téléphone : bac de la largeur du plateau, aussi haut que la place le permet
- 11999 v219 : nouveaux cadres de carte de l'artiste (assets/art/ui/cadre-*.webp, fenêtre transpar
- 12103 ===== v219 : les formes de la maquette d'Amine partout dans le style artiste (menus, écran
- 12153 v250 : les boutons rouges reprennent le style de « Jouer » (panneau noir rougi, halo de br
- 12224 v219 : accueil sans panneau (les boutons et les fiches se posent directement sur le fond)
- 12231 v219 : pied des écrans à défilement (Options, Préparer la partie…) : plus de plaque de mét
- 12249 ===== v222 : collection du style artiste reprise du laboratoire (interfaces/collection) : 
- 12465 une carte de la grille : inclinaison 3D, reflet, lueur dorée quand elle est choisie
- 12517 v268 : déblocage d’une carte (game-coll.js, LcBreak) : coque grise, fissures de lumière, é
- 12525 v270 : les cartes de la collection respirent légèrement, décalées les unes des autres
- 12687 cartes distribuées : elles tombent de haut en tournant
- 12705 grande carte : se retourne, flotte, s’incline au survol
- 12864 ordinateur : trois colonnes comme le laboratoire, la grille défile seule
- 12994 v223 : grand écran : colonnes gauche et droite limitées à 440 px (sinon elles s'étirent et
- 12999 v224 : écart plateau / colonnes de 12 px, jusqu'à 50 px quand l'écran a de la place (choix
- 13003 ===== v225 : collection et deck sur le même écran, en pages (plus de défilement) =====
- 13091 bas de l’écran : pages au-dessus des boutons sur téléphone, sur une ligne sur ordinateur
- 13141 téléphone : grande carte par-dessus la grille
- 13222 deck sur téléphone : le tiroir reste dans la page, sous la grille
- 13237 effets des cartes
- 13365 ordinateur : trois colonnes, rien ne défile
- 13470 v225 : en jeu, une carte qu’on ne peut pas jouer est grisée (style artiste)
- 13483 v226 : pas de barre de défilement dans la collection et le deck ; formes du jeu (panneau n
- 13577 v227 : onde au clic sur les boutons (src/game-artx.js)
- 13609 v227 : bouton qui reste enfoncé (filtre, onglet, option choisie) : 2 px plus bas, creusé, 
- 13649 v228 : menus et panneau du deck dans le style du reste (panneaux noirs, texte crème, Oswal
- 13686 v416 : téléphone, quatre filtres côte à côte : moins de marge pour que « Faction » ne soit
- 13781 v229 : sous la liste du deck, les rôles (Tank, Soin, DPS) en tuiles et les maximums par ra
- 13889 v232 : carte plus haute dans le style artiste (choix d'Amine : ni bande ni zoom). Les illu
- 13976 v237 : téléphone tourné en style artiste : plateau encadré à gauche sur toute la hauteur, 
- 14084 v292 : plateau à routes en croix d'Amine (plateau-herbe.webp, 1254 × 1254 px, cadre compri
- 14114 v296 : téléphone en portrait : plateau à palissade sans forêt (plateau-mur.webp, cases de 
- 14143 v241 : interface plus lisible (demande d'Amine)
- 14144 1 : compteur d'énergie toujours visible le jour : gros chiffre, jetons, à gauche du texte
- 14155 3 : le nom du jeu, coupé sur ordinateur (« Barric… »), n'est plus affiché pendant la parti
- 14161 7 : plus d'énergie (ou plus rien à jouer) : le bouton de la nuit appelle clairement
- 14193 téléphone en portrait
- 14195 ===== v245 : accueil du style artiste sur le modèle d'Amine (game-artx.js, axTitleHtml) ==
- 14212 v246 : les menus ouverts depuis l'accueil gardent son décor, assombri derrière le panneau
- 14274 textes posés sur le décor, sans fiche beige
- 14335 grands boutons (Collection et decks, Défi du jour) : panneau noir, icône, filet, libellé
- 14370 « Jouer » : panneau noir rougi (version B)
- 14413 « Jouer » respire : il grossit un peu et son halo s'élargit
- 14440 barre du bas
- 14523 PC peu haut et téléphone tourné : tout se resserre
- 14561 téléphone en hauteur : logo dans le ciel, menu sous le plateau, barre de 4 icônes
- 14646 entrée : le logo tombe et rebondit, les boutons glissent depuis la gauche, la barre monte 
- 14703 lueurs du décor : étoiles, brume devant la forêt, lucioles
- 14785 v246 : flamme de la lanterne de l'accueil plus forte (halo large qui vacille, mélangé en l
- 14817 v248 : chiffres et étiquette de type des cartes en Oswald (lisibles en petit)
- 14822 v249 : dégâts dans une bulle ronde (laiton, épée en filigrane), soin en vert ; PV d'un tan
- 14892 v256 : téléphone tourné (large mais peu haut) : les 13 familles de la collection ne tienne
- 14914 v257 : accueil sur PC : logo et boutons centrés en hauteur dans la colonne de gauche
- 14920 v257 : collection sur téléphone tourné : 2 lignes de 5 cartes, grande carte plus haute ave
- 14959 ===== v261 : énergie en cartouches de fusil (dessinées en SVG, cartoucheSvg dans game.js),
- 14999 ===== v258 : points de la collection : écrou de ferraille sur le panneau noir =====
- 15026 v260 : le décor de l'accueil reste fixe (ne suit plus la souris) ; lueurs et animations ga
- 15031 v263 : nouveau cadre de carte d'Amine (assets/art/ui/cadre-barricard.webp, 728 × 1106, fen
- 15082 reflet qui balaie l'illustration de temps en temps (coupé en mode économie et si l'apparei
- 15102 v402 : le reflet glisse par transform (de -60 % à 130 % de la carte, soit 475 % de sa larg
- 15149 dégâts et PV posés sur le bord bas du cadre : le parchemin reste au texte
- 15187 v263 : coût, dégâts et PV en relief : pièces bombées (reflet en haut, ombre en bas, bord m
- 15223 reflet bombé en haut de la pièce + éclat qui la traverse
- 15267 chiffres gravés : clair en haut, ombre en bas, contour sombre
- 15291 v263 : carte survolée (souris) ou touchée : elle grandit et monte au-dessus du bac pour se
- 15331 v263 : fenêtre de choix de cartes plus grande, pour bien voir les cartes
- 15340 v263 : onglets Pioche / Horde / Journal repliés : seule la rangée d'onglets reste
- 15347 v264 : identité visuelle des cartes (game.js : cardLook). Couleurs de rôle de l'artiste :
- 15376 liseré lumineux autour de l'illustration, teinte en bas de l'illustration, petite vie : da
- 15387 au-dessus du cadre (sinon caché par son ombre intérieure), en lumière douce qui éclaire le
- 15474 emblème de la bande (faction) imprimé en filigrane dans le parchemin
- 15499 pierre de coût : couleur du rôle et forme selon le type (rond survivant, carré défense et 
- 15519 Holographique : reflet arc-en-ciel qui glisse sur la carte, et paillettes
- 15557 Légendaire animée : braises qui montent et lueur dorée qui respire
- 15583 ===== v266 : idées validées pour les cartes (docs/IDEES_CARTES.md) =====
- 15584 12 : lumière de la scène : chaude le jour, bleue la nuit, rouge pendant la nuit rouge (htm
- 15605 11 : cadre métallique : un reflet glisse sur les ornements du cadre seulement (masque = le
- 15663 9 : bonus visibles : pièce verte, petite flèche, et elle grossit la première fois qu'on la
- 15712 10 : carte nouvelle : bandeau NOUVEAU et reflet (main) ; dans la collection, le même refle
- 15760 Mode économie et appareils qui demandent moins de mouvement : pas d'effet en boucle
- 15779 7 : douille éjectée quand on dépense de l'énergie (game-anim.js : ejectCartridge)
- 15794 4 : pièce qui tourne quand sa valeur change ; la tranche est une ombre qui glisse sur le c
- 15821 1 : récompense face cachée : une carte rare jaillit avec un éclat doré (game-anim.js : gol
- 15880 6 : défausse qui brûle : la carte se consume de bas en haut (masque qui monte), ligne de b
- 15940 5 : fusion spectaculaire (game-anim.js : fuseCardsFx)
- 15984 2 : carte avec une épaisseur : feuillets empilés (translateZ) et dos, sous la grande carte
- 16015 v267 (option B) : faction et rôle en un seul filigrane : plus de pastille en bas de la car
- 16038 v288 (choix d’Amine) : retour au cadre à fenêtre carrée (assets/art/ui/cadre-noir.webp, 63
- 16078 éditions spéciales : leur propre cadre carré de l’artiste
- 16133 v290 : les petites cartes (main) affichent aussi leur texte, plus gros pour rester lisible
- 16159 v289 : effets de la fenêtre (liseré, teinte, particules, reflet du métal) suivent la fenêt
- 16198 v289 : coût des pièges (hexagone) et des objets et réactions (losange) : même relief que l
- 16238 v295 : sur ordinateur, tout bouton cliquable grossit un peu au survol (demande d’Amine).
- 16249 ===== v301 : nouvel accueil d'Amine (game-accueil.js, maquette-accueil.html) =====
- 16288 téléphone : le bas de l'image se fond dans le noir sous le menu
- 16295 PC : voile sombre à gauche derrière le menu
- 16559 logo : respire avec une lueur rouge, tremble à chaque éclair
- 16580 boutons : les anciens boutons de l'accueil, mais ils ne grossissent plus (ni au survol ni 
- 16606 v302 : animations des menus (game-menufx.js) ; rien en Mode économie ni en « mouvement réd
- 16607 1 : copie du panneau qui s'efface à la fermeture
- 16626 2 : cascade, un bloc après l'autre (--mi posé par show)
- 16637 3 : boutons qui s'enfoncent, vague au toucher, lueur sous la souris
- 16671 4 : lignes de balayage d'un vieux poste radio à l'ouverture
- 16701 5 : reflet rouge qui glisse de l'ancien onglet au nouveau ; interrupteurs qui rebondissent
- 16724 6 : la pause floute et assombrit le plateau peu à peu
- 16740 7 : médaille du succès (reflet, éclats) et cadenas qui secoue
- 16785 8 : reflet sur les barres une fois remplies
- 16798 9 : trop cher, le prix secoue en rouge
- 16824 v347 : bouton du leurre (la nuit) : lueur ambrée tant qu'il est disponible, allumé quand i
- 16855 v347 : en style artiste, le leurre est posé sur le coin bas gauche du plateau, en gros pou
- 16876 v388 : coups de l'abri (Porte-voix, Monsieur Paille, Projo), empilés au-dessus du leurre
- 16913 v391 : vue de l'abri sur le plateau : plateau flouté, abri net, 4 emplacements en cercles
- 16973 les cercles sortent de l'abri un par un, avec un petit rebond
- 17016 l'amélioration qui vient d'être installée arrive avec un choc
- 17082 au nord, le nom passe au-dessus du cercle (sinon il touche l'abri)
- 17147 v359 : « Rappeler » et « Annuler » sur téléphone, posés sur le mur du bas du plateau (touj
- 17192 v360 : téléphone : la fiche d'une unité touchée (PV, dégâts, bonus) ne passe plus sous « A
- 17220 les cases bleues et « Rappeler » (sur le plateau) suffisent : la phrase d'aide laisse la p
- 17224 fiche d'unité ouverte : la bulle du tutoriel se retire le temps de la lire (sinon la main 
- 17228 v362 : diagnostic d'erreur (signalerErreur, game.js) : petite bande en haut de l'écran, un
- 17247 essai Survie : raison de la proposition sous la carte de l'aube
- 17258 v368 : deck Survie : carte titulaire (cadre doré) et carte bannie (éteinte)
- 17277 v370 : l'aube sur un seul écran (bandeau de mutation, résultat d'événement, carte choisie,
- 17320 v372 : bouton du troc (le jour), bilan d'une ligne, détail de la nuit replié
- 17356 v376 : un seul arbre de talents : portrait en haut, branches en colonnes, cases illustrées
- 17395 le tronc : un trait sous le portrait, une barre qui relie les branches, un trait vers chac
- 17513 v377 : icônes peintes des talents ; grisées tant que le talent est fermé
- 17559 v377 : détail du talent choisi, bandeau sombre comme l'arbre
- 17608 v403 : fluidité sur PC. La nuit (sauf cartes jouables) ou sous un écran ouvert, les reflet
- 17618 v412 : pastille « N talents » sur « Affronter la nuit » quand un point de talent attend d'
- 17651 ===== Options en onglets (v416) : une liste de réglages façon jeu, plus de menus déroulant
- 17694 une ligne par réglage : le nom à gauche, la commande à droite
- 17717 volumes : nom et valeur au-dessus, curseur sur toute la largeur
- 17761 flèches dessinées en CSS (pas de caractère spécial)
- 17787 ===== v416 : écran du jour sur téléphone, tailles minimales de texte et zones à toucher ==
- 17788 « Nuit rouge dans N » était à 8 px : information importante, on la rend lisible
- 17803 les petits boutons du haut (pause, son…) gardent leur taille mais se touchent sur 44 px de
- 17813 ferraille du bouton Troc : petite pastille dans le coin (elle tombait sous le bouton, comm
