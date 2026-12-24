import sys
from PIL import Image, ImageEnhance
im = Image.open(sys.argv[1])
if len(sys.argv) > 4:  # contour noir franc autour de la clôture (masque rendu à part), comme le dessin d'Amine
    from PIL import ImageFilter
    m = Image.open(sys.argv[4]).getchannel('A').point(lambda v: 255 if v > 100 else 0)
    big = m.filter(ImageFilter.MaxFilter(7))
    ring = Image.eval(Image.merge('RGB', (big, m, m)), lambda v: v).split()
    contour = Image.composite(Image.new('L', m.size, 255), Image.new('L', m.size, 0), big)
    contour = Image.composite(Image.new('L', m.size, 0), contour, m)
    noir = Image.new('RGBA', m.size, (16, 14, 12, 255))
    im = im.convert('RGBA'); im.paste(noir, (0, 0), contour)
im = im.resize((1254, 1254), Image.LANCZOS)
a = im.getchannel('A'); rgb = im.convert('RGB')
rgb = ImageEnhance.Contrast(ImageEnhance.Color(rgb).enhance(1.0)).enhance(1.22)
rgb.putalpha(a); rgb.save(sys.argv[2]); rgb.save(sys.argv[3], quality=88, method=4)
