# Plateau fait dans Blender (v469)

Les images du plateau `assets/art/ui/plateau-mur.webp` (téléphone) et `plateau-herbe.webp` (PC) sont rendues
par Blender sans écran, avec le module Python `bpy` (`pip install bpy`, Blender 5.3, Python 3.13).
Elles gardent exactement le calage des anciennes images dessinées (`AXIm` dans `src/game-artx.js`).

- `pelouse.py` : texture peinte du sol (herbe olive marbrée, brins, traces de terre, dalles à joint noir, routes).
- `plateau.py` : la scène (palissade, brides d'acier, touffes, fleurs, cailloux ; buissons et cadre d'acier sur PC),
  cisaillée de 0,5 comme les objets 3D du jeu, contour Freestyle sur ce qui a du relief.
- `post.py` : contour noir franc autour de la clôture (masque rendu à part), contraste, image finale 1254 × 1254.

Refaire les deux images (environ 2 min chacune, dans un dossier de travail) :

```
python3 -I tools/blender/pelouse.py 11.4 sol-tel.png 0.34
TERRAIN=pelouse python3 -I tools/blender/plateau.py sol-tel.png 12 tel brut-tel.png
MASQUE=1 TERRAIN=pelouse python3 -I tools/blender/plateau.py sol-tel.png 1 tel masque-tel.png
python3 -I tools/blender/post.py brut-tel.png tel.png assets/art/ui/plateau-mur.webp masque-tel.png

python3 -I tools/blender/pelouse.py 15 sol-pc.png -5
TERRAIN=pelouse python3 -I tools/blender/plateau.py sol-pc.png 12 pc brut-pc.png
MASQUE=1 TERRAIN=pelouse python3 -I tools/blender/plateau.py sol-pc.png 1 pc masque-pc.png
python3 -I tools/blender/post.py brut-pc.png pc.png assets/art/ui/plateau-herbe.webp masque-pc.png
```
