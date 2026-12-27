# Version pixel art (branche à part) : transforme les images du jeu en pixel art, aux mêmes dimensions.
# Chaque image est réduite (moyenne des pixels), ramenée à une petite palette de couleurs, puis agrandie sans lissage :
# le code du jeu n'a rien à changer (mêmes noms, mêmes tailles). Lancer depuis la racine du dépôt :
#   python3 tools/pixel-art.py
# Les images d'origine restent sur main ; cette branche garde les images transformées.
import glob
import os
import sys

from PIL import Image, ImageEnhance

# dossier : (largeur visée en « gros pixels » ou None pour diviser la taille par `pas`, nombre de couleurs, pas)
REGLES = {
    'assets/art/cards': (128, 32, None),
    'assets/art_min/cards': (128, 32, None),
    'assets/cards_cartoon': (128, 32, None),
    'assets/cards_min': (128, 32, None),
    # les sprites du plateau ne sont pas transformés ici : le plateau entier est déjà dessiné en basse résolution
    'assets/art/relics': (48, 16, None),
    'assets/art/talents': (48, 16, None),
    'assets/art/ui': (None, 24, 4),
    'assets/art/ui/pack': (None, 16, 3),
    'assets/art/ui/pack2': (None, 16, 3),
    'assets/art/ui/pack2/css': (None, 16, 3),
    'assets/ui': (None, 20, 4),
    'assets/boot': (None, 24, 4),
}


def pixeliser(chemin, largeur, couleurs, pas):
    im = Image.open(chemin)
    im.load()
    w, h = im.size
    alpha = im.mode in ('RGBA', 'LA', 'P') and 'A' in im.convert('RGBA').getbands()
    im = im.convert('RGBA')
    pw = largeur if largeur else max(8, round(w / pas))
    pw = min(pw, w)
    ph = max(1, round(h * pw / w))
    # réduction nette (Lanczos) puis accentuation : les contours d'encre de l'artiste survivent à la réduction
    petit = im.resize((pw, ph), Image.LANCZOS)
    # un peu plus de couleur et de contraste : le pixel art vit d'aplats francs
    # les pixels transparents prennent la couleur moyenne de l'image : ils ne gaspillent pas de place dans la palette
    fond = Image.new('RGBA', petit.size, petit.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0)) + (255,))
    rgb = Image.alpha_composite(fond, petit).convert('RGB')
    rgb = ImageEnhance.Color(rgb).enhance(1.18)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.08)
    if largeur and largeur >= 96:  # illustrations de cartes seulement : sur les petites images, l'accentuation fait du bruit
        rgb = ImageEnhance.Sharpness(rgb).enhance(1.6)
    pal = rgb.quantize(colors=couleurs, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE).convert('RGB')
    sortie = pal.convert('RGBA')
    if alpha:
        # bords nets : un pixel est plein ou vide
        a = petit.getchannel('A').point(lambda v: 255 if v >= 110 else 0)
        sortie.putalpha(a)
    grand = sortie.resize((w, h), Image.NEAREST)
    if not alpha:
        grand = grand.convert('RGB')
    ext = os.path.splitext(chemin)[1].lower()
    if ext == '.webp':
        grand.save(chemin, 'WEBP', lossless=True, quality=60, method=4)
    elif ext == '.png':
        grand.save(chemin, 'PNG')
    else:
        grand.convert('RGB').save(chemin, 'JPEG', quality=92)


def main():
    n = 0
    for dossier, (largeur, couleurs, pas) in REGLES.items():
        for chemin in sorted(glob.glob(dossier + '/*')):
            if not chemin.lower().endswith(('.webp', '.png', '.jpg', '.jpeg')):
                continue
            try:
                pixeliser(chemin, largeur, couleurs, pas)
                n += 1
            except Exception as e:  # une image illisible ne bloque pas les autres
                print('ignorée :', chemin, e, file=sys.stderr)
    print(n, 'images transformées')


if __name__ == '__main__':
    main()
