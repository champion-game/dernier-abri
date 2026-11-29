"""Plateau de Barricard refait dans Blender, d'après le plateau de l'artiste (v331, essai).

Modèle : assets/art/ui/plateau-mur.webp (le plateau affiché sur téléphone) :
herbe olive avec taches de terre, grille de lignes noires fines, routes en croix avec pointillés jaunes,
palissade de planches anthracite cerclée de fer (plaques rivetées, jambes de force, gros coins),
touffes jaunes le long du mur, cailloux et fleurs blanches. Pas de maison ni de cartes : le jeu les dessine par-dessus.

9 x 9 cases visibles de 1,2 m (même échelle que les modèles 3D du jeu), comme l'image de l'artiste.
Relancer : pip install bpy, puis
  python tools/3d/blender/plateau.py [dossier_de_sortie]
Variables : ECHANTILLONS (40), TAILLE (1000), RENDUS (dessus,haut,nuit).
Produit plateau.blend et plateau-dessus.png (vue du jeu), plateau-haut.png (penchée de 20°), plateau-nuit.png.
"""

import math
import os
import random
import sys

import bpy  # bpy d'abord : il rend bmesh disponible
import bmesh  # noqa: E402

SORTIE = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else os.path.dirname(__file__)
os.makedirs(SORTIE, exist_ok=True)

N = 11  # cases par côté, comme Z.N
CASE = 1.2
MID = N // 2
NV = 9  # cases visibles : l'image de l'artiste montre 9 x 9 cases, calées sur les cases 1 à 9 du jeu
DEMI = NV * CASE / 2  # 5,4 m : bord intérieur du mur
MUR = 0.85  # épaisseur de la palissade
rnd = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def rgb(h):
    """Couleur hexadécimale (prise dans l'image de l'artiste) → linéaire."""
    h = h.lstrip('#')
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---------- matières ----------
def noeuds(nom):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def prise(noeud, nom, type_='RGBA', sortie=False):
    """Le nœud Mix a des prises du même nom pour chaque type : prendre celle du bon type."""
    liste = noeud.outputs if sortie else noeud.inputs
    return next(p for p in liste if p.name == nom and p.type == type_)


def matiere(nom, couleur, rugosite=0.9, variante=None, metal=0.0, emission=0.0):
    m, nt, bsdf = noeuds(nom)
    bsdf.inputs['Roughness'].default_value = rugosite
    bsdf.inputs['Metallic'].default_value = metal
    if variante:  # une teinte tirée au hasard par objet
        info = nt.nodes.new('ShaderNodeObjectInfo')
        rampe = nt.nodes.new('ShaderNodeValToRGB')
        rampe.color_ramp.elements[0].color = (*rgb(couleur), 1)
        rampe.color_ramp.elements[1].color = (*rgb(variante), 1)
        nt.links.new(info.outputs['Random'], rampe.inputs['Fac'])
        nt.links.new(rampe.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = (*rgb(couleur), 1)
    if emission:
        bsdf.inputs['Emission Color'].default_value = (*rgb(couleur), 1)
        bsdf.inputs['Emission Strength'].default_value = emission
    return m


def matiere_peinte(nom, couleurs, echelle, details=8.0, etirement=(1, 1, 1), rugosite=0.95):
    """Sol peint : un bruit choisit entre plusieurs couleurs (positions, couleur hexa)."""
    m, nt, bsdf = noeuds(nom)
    bsdf.inputs['Roughness'].default_value = rugosite
    coord = nt.nodes.new('ShaderNodeNewGeometry')  # position dans le monde : taches à la même échelle partout
    etire = nt.nodes.new('ShaderNodeMapping')
    etire.inputs['Scale'].default_value = etirement
    tex = nt.nodes.new('ShaderNodeTexNoise')
    tex.inputs['Scale'].default_value = echelle
    tex.inputs['Detail'].default_value = details
    tex.inputs['Roughness'].default_value = 0.62
    rampe = nt.nodes.new('ShaderNodeValToRGB')
    el = rampe.color_ramp.elements
    for _ in range(len(couleurs) - 2):
        el.new(0.5)
    for e, (pos, c) in zip(el, couleurs):
        e.position = pos
        e.color = (*rgb(c), 1)
    nt.links.new(coord.outputs['Position'], etire.inputs['Vector'])
    nt.links.new(etire.outputs['Vector'], tex.inputs['Vector'])
    nt.links.new(tex.outputs['Fac'], rampe.inputs['Fac'])
    # fines stries d'herbe ou de terre, multipliées par-dessus
    stries = nt.nodes.new('ShaderNodeTexNoise')
    stries.inputs['Scale'].default_value = echelle * 9
    mult = nt.nodes.new('ShaderNodeMix')
    mult.data_type = 'RGBA'
    mult.blend_type = 'MULTIPLY'
    mult.inputs['Factor'].default_value = 0.35
    clair = nt.nodes.new('ShaderNodeMapRange')
    clair.inputs['To Min'].default_value = 0.7
    nt.links.new(etire.outputs['Vector'], stries.inputs['Vector'])
    nt.links.new(stries.outputs['Fac'], clair.inputs['Value'])
    nt.links.new(rampe.outputs['Color'], prise(mult, 'A'))
    nt.links.new(clair.outputs['Result'], prise(mult, 'B'))
    nt.links.new(prise(mult, 'Result', sortie=True), bsdf.inputs['Base Color'])
    return m


M = {
    # couleurs relevées dans plateau-mur.webp
    'herbe': matiere_peinte(
        'herbe',
        [(0.38, '#6a6a10'), (0.48, '#887816'), (0.57, '#9c8620'), (0.63, '#ac8a3c'), (0.69, '#ba905a')],
        0.9,
    ),
    'route': matiere_peinte(
        'route', [(0.35, '#94602f'), (0.5, '#bf7f45'), (0.65, '#a86e3c')], 1.4
    ),
    'ligne': matiere('ligne', '#141208'),
    'pointille': matiere('pointille', '#f2c21c', rugosite=0.6),
    'planche': matiere('planche', '#1b1a19', variante='#242220'),
    'planche_sombre': matiere('planche_sombre', '#0c0b0b', variante='#121110'),
    'fer': matiere('fer', '#575756', rugosite=0.5, metal=0.5, variante='#666462'),
    'fer_sombre': matiere('fer_sombre', '#2a2b2e', rugosite=0.5, metal=0.6),
    'rivet': matiere('rivet', '#c9c8c4', rugosite=0.3, metal=0.9),
    'touffe': matiere('touffe', '#b5a522', variante='#e0cc40'),
    'fleur': matiere('fleur', '#f4f0d8'),
    'coeur': matiere('coeur', '#e8c23a'),
    'caillou': matiere('caillou', '#8f8273', variante='#a99a88'),
    'fond': matiere('fond', '#0b0a09'),
    'lanterne': matiere('lanterne', '#ffcf6a', emission=0.0),
}


# ---------- formes ----------
def maillage_cube(nom, biseau=0.0):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    if biseau:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=biseau, segments=2, affect='EDGES', profile=0.5)
    bm.to_mesh(me)
    bm.free()
    return me


def maillage_cylindre(nom, cotes=10, rayon_haut=0.5):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=cotes, radius1=0.5, radius2=rayon_haut, depth=1.0)
    bm.to_mesh(me)
    bm.free()
    return me


def maillage_caillou(nom, graine):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.5)
    r = random.Random(graine)
    for v in bm.verts:
        v.co *= 0.88 + r.random() * 0.2
        v.co.z = max(v.co.z, -0.1)  # dessous plat
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = False
    return me


FORME = {
    'cube': maillage_cube('cube'),
    'planche': maillage_cube('planche', 0.02),
    'plaque': maillage_cube('plaque', 0.04),
    'cyl': maillage_cylindre('cyl'),
    'cone': maillage_cylindre('cone', 6, 0.0),
    'cailloux': [maillage_caillou(f'caillou{i}', i) for i in range(5)],
}

collections = {}
SANS_CONTOUR = 'Sol_sans_contour'  # herbe fine et lignes : un contour encré les noircirait


def collection(nom):
    if nom not in collections:
        c = bpy.data.collections.new(nom)
        scene.collection.children.link(c)
        collections[nom] = c
    return collections[nom]


def piece(forme, mat, pos, taille, rot=(0, 0, 0), groupe='Palissade'):
    """Pose une pièce ; `pos` = centre de sa base (x, y, z du dessous)."""
    me = FORME[forme] if isinstance(forme, str) else forme
    o = bpy.data.objects.new(forme if isinstance(forme, str) else 'caillou', me)
    o.scale = taille
    o.rotation_euler = rot
    o.location = (pos[0], pos[1], pos[2] + taille[2] / 2)
    collection(groupe).objects.link(o)
    if len(me.materials) == 0:
        me.materials.append(None)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = M[mat]
    return o


# ---------- sol : herbe, routes, pointillés, grille ----------
piece('cube', 'herbe', (0, 0, -0.2), (2 * DEMI + 0.4, 2 * DEMI + 0.4, 0.2), groupe=SANS_CONTOUR)
for sens in (0, 1):
    long_ = 2 * (DEMI + MUR)  # la route s'arrête au bord extérieur du mur
    taille = (long_, CASE * 0.98, 0.01) if sens == 0 else (CASE * 0.98, long_, 0.01)
    piece('cube', 'route', (0, 0, 0.002 * sens), taille, groupe=SANS_CONTOUR)
    # pointillés jaunes au milieu de la route, coupés au carrefour
    t = -DEMI - MUR
    while t < DEMI + MUR - 0.3:
        if abs(t + 0.2) > CASE * 0.6:
            pos = (t + 0.2, 0, 0.01) if sens == 0 else (0, t + 0.2, 0.01)
            taille = (0.5, 0.1, 0.004) if sens == 0 else (0.1, 0.5, 0.004)
            piece('cube', 'pointille', pos, taille, groupe=SANS_CONTOUR)
        t += 0.8
for k in range(NV + 1):  # grille de lignes fines, sur l'herbe comme sur la route
    t = -DEMI + k * CASE
    piece('cube', 'ligne', (t, 0, 0.012), (0.035, 2 * DEMI, 0.003), groupe=SANS_CONTOUR)
    piece('cube', 'ligne', (0, t, 0.012), (2 * DEMI, 0.035, 0.003), groupe=SANS_CONTOUR)
    for j in range(NV + 1):  # petit point aux croisements, comme dans l'image
        piece('cyl', 'ligne', (t, -DEMI + j * CASE, 0.012), (0.07, 0.07, 0.004), groupe=SANS_CONTOUR)


def sur_route(x, y, marge=0.15):
    return abs(x) < CASE / 2 + marge or abs(y) < CASE / 2 + marge


def touffe(x, y, s=1.0):
    for _ in range(rnd.randint(5, 9)):
        a = rnd.uniform(0, 6.28)
        piece(
            'cone',
            'touffe',
            (x + rnd.uniform(-0.05, 0.05) * s, y + rnd.uniform(-0.05, 0.05) * s, 0),
            (0.06 * s, 0.06 * s, rnd.uniform(0.22, 0.36) * s),
            (math.cos(a) * 0.9, math.sin(a) * 0.9, 0),
            groupe=SANS_CONTOUR,
        )


def fleurs(x, y):
    for _ in range(rnd.randint(3, 5)):
        fx, fy = x + rnd.uniform(-0.18, 0.18), y + rnd.uniform(-0.18, 0.18)
        for p in range(5):
            a = p * 1.2566
            piece('cyl', 'fleur', (fx + math.cos(a) * 0.025, fy + math.sin(a) * 0.025, 0.02), (0.035, 0.035, 0.01), groupe=SANS_CONTOUR)
        piece('cyl', 'coeur', (fx, fy, 0.025), (0.025, 0.025, 0.01), groupe=SANS_CONTOUR)


def caillou(x, y, s):
    # pierre = bloc biseauté penché ; les petites sans contour pour ne pas faire de taches noires
    rot = (0, 0, rnd.uniform(0, 6))
    piece(rnd.choice(FORME['cailloux']), 'caillou', (x, y, -0.04), (s, s * 0.8, s * 0.55), rot, groupe=SANS_CONTOUR)


# touffes jaunes serrées le long du mur, plus quelques-unes dans l'herbe
for cote in range(4):
    for _ in range(26):
        t = rnd.uniform(-DEMI + 0.2, DEMI - 0.2)
        d = DEMI - rnd.uniform(0.05, 0.3)
        x, y = [(t, d), (d, t), (t, -d), (-d, t)][cote]
        if not sur_route(x, y, 0.1):
            touffe(x, y, rnd.uniform(0.8, 1.3))
for _ in range(60):
    x, y = rnd.uniform(-DEMI + 0.4, DEMI - 0.4), rnd.uniform(-DEMI + 0.4, DEMI - 0.4)
    if not sur_route(x, y):
        touffe(x, y, rnd.uniform(0.7, 1.1))
for _ in range(7):
    x, y = rnd.uniform(-DEMI + 0.6, DEMI - 0.6), rnd.uniform(-DEMI + 0.6, DEMI - 0.6)
    if not sur_route(x, y):
        fleurs(x, y)
# gros cailloux dans les coins, petits cailloux épars
for sx in (-1, 1):
    for sy in (-1, 1):
        caillou(sx * (DEMI - 0.5), sy * (DEMI - 0.5), rnd.uniform(0.55, 0.65))
for _ in range(14):
    x, y = rnd.uniform(-DEMI + 0.3, DEMI - 0.3), rnd.uniform(-DEMI + 0.3, DEMI - 0.3)
    if not sur_route(x, y):
        caillou(x, y, rnd.uniform(0.08, 0.16))


# ---------- palissade de planches anthracite cerclée de fer ----------
def plaque_rivetee(x, y, lx, ly, z, rot=0.0):
    """Plaque de fer clair biseautée avec deux rivets, comme celles de l'artiste."""
    piece('plaque', 'fer', (x, y, z), (lx, ly, 0.08), (0, 0, rot))
    ca, sa = math.cos(rot), math.sin(rot)
    long_ = max(lx, ly)
    axe = (ca, sa) if lx >= ly else (-sa, ca)
    for s in (-0.3, 0.3):
        piece('cyl', 'rivet', (x + axe[0] * s * long_, y + axe[1] * s * long_, z + 0.08), (0.07, 0.07, 0.025))


def palissade():
    porte = CASE / 2 + 0.02  # demi-largeur des passages des routes
    bord_int = DEMI
    for cote in range(4):
        rot = cote * math.pi / 2
        ca, sa = math.cos(rot), math.sin(rot)

        def monde(u, v):
            """Repère du côté : u le long du mur, v vers l'extérieur."""
            return (u * ca - v * sa, u * sa + v * ca) if cote % 2 == 0 else (u * ca - v * sa, u * sa + v * ca)

        def boite(forme, mat, u, v, lu, lv, z, h, rz=0.0):
            x, y = monde(u, v)
            piece(forme, mat, (x, y, z), (lu, lv, h), (0, 0, rot + rz))

        for sgn in (-1, 1):
            u0, u1 = porte, DEMI + MUR
            lu, uc = u1 - u0, sgn * (u0 + u1) / 2
            # deux larges planches posées le long du côté, et un liteau intérieur
            boite('planche', 'planche', uc, bord_int + MUR * 0.68, lu, MUR * 0.5, 0, 0.5)
            boite('planche', 'planche', uc, bord_int + MUR * 0.28, lu, MUR * 0.36, 0, 0.44)
            boite('planche', 'planche_sombre', uc, bord_int + 0.04, lu, 0.1, 0, 0.36)
            # joints des planches (fentes sombres)
            for k in range(2):
                u = sgn * (u0 + 0.6 + k * 1.9 + rnd.uniform(-0.2, 0.2))
                boite('cube', 'planche_sombre', u, bord_int + MUR * 0.5, 0.04, MUR * 0.9, 0.44, 0.07)
            # plaques de fer qui traversent le mur, régulièrement
            for k, u in enumerate((porte + 0.25, porte + 1.75, DEMI - 0.35)):
                x, y = monde(sgn * u, bord_int + MUR * 0.55)
                if cote % 2 == 0:
                    plaque_rivetee(x, y, 0.42, MUR * 1.25, 0.5, rot)
                else:  # côtés gauche et droit : jambes de force en biais, comme sur l'image
                    plaque_rivetee(x, y, 0.36, MUR * 1.2, 0.5, rot + sgn * 0.5)
            # petites pattes de fer sur le liteau intérieur
            for k in range(3):
                u = sgn * (porte + 0.9 + k * 1.3)
                boite('plaque', 'fer_sombre', u, bord_int + 0.05, 0.12, 0.16, 0.36, 0.06)
            # poteau de fer au bord du passage
            boite('plaque', 'fer_sombre', sgn * (porte + 0.12), bord_int + MUR * 0.5, 0.28, MUR + 0.1, 0, 0.62)
            boite('plaque', 'fer', sgn * (porte + 0.12), bord_int + MUR * 0.5, 0.32, 0.4, 0.62, 0.05)
    # coins : gros poteau carré cerclé de fer et poutre en biais
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = DEMI + MUR / 2
            piece('plaque', 'planche_sombre', (sx * c, sy * c, 0), (MUR + 0.2, MUR + 0.2, 0.62))
            piece('plaque', 'fer_sombre', (sx * c, sy * c, 0.62), (MUR + 0.26, MUR + 0.26, 0.08))
            piece('plaque', 'fer', (sx * c, sy * c, 0.7), (0.5, 0.5, 0.05))
            for dx in (-0.16, 0.16):
                for dy in (-0.16, 0.16):
                    piece('cyl', 'rivet', (sx * c + dx, sy * c + dy, 0.75), (0.07, 0.07, 0.025))
            # grosse poutre en biais posée sur le coin, comme sur l'image
            piece('plaque', 'planche', (sx * (c + 0.15), sy * (c + 0.15), 0.78), (0.5, 1.5, 0.2), (0, 0, -sx * sy * math.pi / 4))
            piece('plaque', 'fer', (sx * (c + 0.15), sy * (c + 0.15), 0.98), (0.56, 0.3, 0.04), (0, 0, -sx * sy * math.pi / 4))


palissade()


# ---------- lumières, caméras, rendu ----------
monde = bpy.data.worlds.new('monde')
monde.use_nodes = True
fond = monde.node_tree.nodes['Background']
scene.world = monde

soleil = bpy.data.objects.new('soleil', bpy.data.lights.new('soleil', 'SUN'))
scene.collection.objects.link(soleil)
soleil.data.angle = math.radians(8)
lune_fill = bpy.data.objects.new('lune', bpy.data.lights.new('lune', 'POINT'))
lune_fill.location = (0, 0, 3)
lune_fill.data.color = (1.0, 0.62, 0.3)
lune_fill.data.shadow_soft_size = 0.5
scene.collection.objects.link(lune_fill)


def camera(nom, ortho, pos, rot, ech=16.0, focale=40):
    cam = bpy.data.cameras.new(nom)
    if ortho:
        cam.type = 'ORTHO'
        cam.ortho_scale = ech
    else:
        cam.lens = focale
    cam.clip_end = 200
    o = bpy.data.objects.new(nom, cam)
    o.location = pos
    o.rotation_euler = rot
    scene.collection.objects.link(o)
    return o


ENCADRE = 2 * (DEMI + MUR) + 0.5
cam_dessus = camera('vue_du_jeu', True, (0, 0, 30), (0, 0, 0), ech=ENCADRE)
cam_haut = camera('vue_de_haut', False, (0, -7.8, 22.5), (math.radians(20), 0, 0), focale=40)

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(os.environ.get('ECHANTILLONS', 40))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
try:
    scene.view_settings.view_transform = 'Standard'  # couleurs de l'artiste sans délavage
except Exception:
    pass
scene.render.film_transparent = True  # fond transparent, comme plateau-mur.webp
scene.render.image_settings.color_mode = 'RGBA'
scene.render.use_freestyle = True
scene.render.line_thickness_mode = 'ABSOLUTE'
scene.render.line_thickness = 1.6
ls = bpy.context.view_layer.freestyle_settings.linesets[0]
ls.select_by_visibility = True
ls.select_crease = True
ls.select_silhouette = True
ls.select_border = True
bpy.context.view_layer.freestyle_settings.crease_angle = math.radians(120)
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new('encre')
ls.linestyle.color = (0.0, 0.0, 0.0)
ls.select_by_collection = True
ls.collection = collection(SANS_CONTOUR)
ls.collection_negation = 'EXCLUSIVE'


def ambiance(nuit):
    if nuit:
        fond.inputs['Color'].default_value = (0.05, 0.07, 0.14, 1)
        fond.inputs['Strength'].default_value = 1.0
        soleil.data.color = (0.6, 0.7, 1.0)
        soleil.data.energy = 1.6
        soleil.rotation_euler = (math.radians(18), math.radians(-14), 0)
        lune_fill.data.energy = 120
    else:
        # lumière presque verticale et ambiance forte : rendu à plat comme une illustration
        fond.inputs['Color'].default_value = (1, 1, 1, 1)
        fond.inputs['Strength'].default_value = 0.38
        soleil.data.color = (1.0, 0.96, 0.88)
        soleil.data.energy = 3.1
        soleil.rotation_euler = (math.radians(24), math.radians(-18), 0)
        lune_fill.data.energy = 0


def rendre(nom, cam, largeur, hauteur, nuit=False):
    ambiance(nuit)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = largeur, hauteur
    scene.render.filepath = os.path.join(SORTIE, nom)
    bpy.ops.render.render(write_still=True)
    print('rendu :', scene.render.filepath)


ambiance(False)
scene.camera = cam_dessus
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, 'plateau.blend'))
taille = int(os.environ.get('TAILLE', 1000))
quoi = os.environ.get('RENDUS', 'dessus,haut,nuit').split(',')
if 'dessus' in quoi:
    rendre('plateau-dessus.png', cam_dessus, taille, taille)
if 'haut' in quoi:
    rendre('plateau-haut.png', cam_haut, taille, int(taille * 1.08))
if 'nuit' in quoi:
    rendre('plateau-nuit.png', cam_dessus, taille, taille, nuit=True)
