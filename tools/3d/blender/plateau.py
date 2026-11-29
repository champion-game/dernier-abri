"""Maquette du plateau de Barricard modélisé dans Blender (essai, v330).

Plateau 11 x 11 cases de 1,2 m (même échelle que les modèles 3D du jeu), routes en croix,
maison au centre, cadre en bois et fer, portails aux sorties des routes, forêt autour,
et trois cartes posées pour donner l'échelle (planches clouées, vieux tacot, sacs de sable).

Relancer : pip install bpy, puis
  python tools/3d/blender/plateau.py [dossier_de_sortie]
Produit plateau.blend et trois rendus : plateau-jour.png (vue du jeu), plateau-nuit.png, plateau-34.png.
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
CASE = 1.2  # une case fait 1,2 m
MID = N // 2
DEMI = N * CASE / 2  # 6,6 m
rnd = random.Random(23)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- matières ----------
def matiere(nom, couleur, rugosite=0.85, variante=None, emission=0.0, metal=0.0, bruit=0.0):
    """Matière simple ; `variante` = seconde couleur tirée au hasard par objet ; `bruit` = taches."""
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rugosite
    bsdf.inputs['Metallic'].default_value = metal
    col = (*couleur, 1)
    sortie_couleur = None
    if variante:
        info = nt.nodes.new('ShaderNodeObjectInfo')
        rampe = nt.nodes.new('ShaderNodeValToRGB')
        rampe.color_ramp.elements[0].color = col
        rampe.color_ramp.elements[1].color = (*variante, 1)
        nt.links.new(info.outputs['Random'], rampe.inputs['Fac'])
        sortie_couleur = rampe.outputs['Color']
    if bruit:
        tex = nt.nodes.new('ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = 6
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = bruit
        # le nœud Mix a des prises A/B pour chaque type : prendre celles en couleur
        entree_a = next(i for i in mix.inputs if i.name == 'A' and i.type == 'RGBA')
        entree_b = next(i for i in mix.inputs if i.name == 'B' and i.type == 'RGBA')
        if sortie_couleur:
            nt.links.new(sortie_couleur, entree_a)
        else:
            entree_a.default_value = col
        # taches douces : le bruit est ramené entre 0,6 et 1 avant de multiplier
        clair = nt.nodes.new('ShaderNodeMapRange')
        clair.inputs['To Min'].default_value = 0.6
        nt.links.new(tex.outputs['Fac'], clair.inputs['Value'])
        nt.links.new(clair.outputs['Result'], entree_b)
        sortie_couleur = next(o for o in mix.outputs if o.name == 'Result' and o.type == 'RGBA')
    if sortie_couleur:
        nt.links.new(sortie_couleur, bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = col
    if emission:
        bsdf.inputs['Emission Color'].default_value = col
        bsdf.inputs['Emission Strength'].default_value = emission
    return m


def rgb(h):
    """Couleur hexadécimale → linéaire (Blender travaille en linéaire)."""
    h = h.lstrip('#')
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    'terre': matiere('terre', rgb('#3a2a1c'), bruit=0.5),
    'herbe': matiere('herbe', rgb('#7d9a3a'), variante=rgb('#a3ad48'), bruit=0.35),
    'touffe': matiere('touffe', rgb('#5d7f2a'), variante=rgb('#9fb04a')),
    'chemin': matiere('chemin', rgb('#c08a55'), variante=rgb('#b37b48'), bruit=0.45),
    'orniere': matiere('orniere', rgb('#a87447')),
    'bois': matiere('bois', rgb('#6b4428'), variante=rgb('#5a3820'), bruit=0.4),
    'bois_clair': matiere('bois_clair', rgb('#9b6a3e'), variante=rgb('#86582f'), bruit=0.35),
    'fer': matiere('fer', rgb('#4a4d52'), rugosite=0.45, metal=0.8),
    'rivet': matiere('rivet', rgb('#9a9ea4'), rugosite=0.3, metal=1.0),
    'toit': matiere('toit', rgb('#7a3326'), variante=rgb('#5e2a20'), bruit=0.3),
    'pierre': matiere('pierre', rgb('#7d7a72'), variante=rgb('#5f5d58'), bruit=0.4),
    'fenetre': matiere('fenetre', rgb('#ffb347'), emission=2.0),
    'lanterne': matiere('lanterne', rgb('#ffcf6a'), emission=4.0),
    'sapin': matiere('sapin', rgb('#2f4a22'), variante=rgb('#46642c'), bruit=0.25),
    'feuillu': matiere('feuillu', rgb('#55702c'), variante=rgb('#7a8a34'), bruit=0.3),
    'tronc': matiere('tronc', rgb('#4a3020')),
    'sol_foret': matiere('sol_foret', rgb('#33401f'), variante=rgb('#3c3a20'), bruit=0.6),
    'rouille': matiere('rouille', rgb('#8e3b22'), variante=rgb('#6d4a2a'), bruit=0.6, rugosite=0.7),
    'vitre': matiere('vitre', rgb('#1d2830'), rugosite=0.2),
    'pneu': matiere('pneu', rgb('#1a1a1a')),
    'sable': matiere('sable', rgb('#b9a273'), variante=rgb('#a08a5c'), bruit=0.3),
    'fleur': matiere('fleur', rgb('#f2e6a0'), variante=rgb('#e08aa0')),
}


# ---------- formes de base (un maillage partagé par forme) ----------
def maillage_cube(nom, biseau=0.0):
    me = bpy.data.meshes.new(nom)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    if biseau:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=biseau, segments=2, affect='EDGES', profile=0.5)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = False
    return me


def maillage_cylindre(nom, cotes=12, rayon_haut=0.5):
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
        v.co *= 0.75 + r.random() * 0.5
    bm.to_mesh(me)
    bm.free()
    return me


def maillage_prisme(nom):
    """Toit à deux pentes : prisme triangulaire de 1 x 1 x 1, faîte le long de x."""
    me = bpy.data.meshes.new(nom)
    v = [(-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0), (-0.5, 0, 1), (0.5, 0, 1)]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    me.from_pydata(v, [], f)
    return me


FORME = {
    'cube': maillage_cube('cube'),
    'case': maillage_cube('case', 0.04),
    'planche': maillage_cube('planche', 0.015),
    'cyl': maillage_cylindre('cyl'),
    'cyl8': maillage_cylindre('cyl8', 8),
    'cone': maillage_cylindre('cone', 8, 0.0),
    'prisme': maillage_prisme('prisme'),
    'cailloux': [maillage_caillou(f'caillou{i}', i) for i in range(4)],
}

collections = {}
SANS_CONTOUR = 'Decor_sans_contour'  # petits détails : un contour encré les noircirait


def collection(nom):
    if nom not in collections:
        c = bpy.data.collections.new(nom)
        scene.collection.children.link(c)
        collections[nom] = c
    return collections[nom]


def piece(forme, mat, pos, taille, rot=(0, 0, 0), groupe='Plateau'):
    """Pose une pièce : `pos` = centre de la base pour un cube (x, y, z_bas)."""
    me = forme if not isinstance(forme, str) else FORME[forme]
    o = bpy.data.objects.new('piece', me)
    o.scale = taille
    o.rotation_euler = rot
    o.location = (pos[0], pos[1], pos[2] + taille[2] / 2)
    collection(groupe).objects.link(o)
    if len(me.materials) == 0:
        me.materials.append(None)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = M[mat]
    return o


def centre_case(r, c):
    return ((c - MID) * CASE, (MID - r) * CASE)


def est_route(r, c):
    return r == MID or c == MID


# ---------- plateau ----------
piece('cube', 'terre', (0, 0, -0.45), (N * CASE + 1.6, N * CASE + 1.6, 0.33))  # socle sous les cases : visible dans les joints
for r in range(N):
    for c in range(N):
        x, y = centre_case(r, c)
        route = est_route(r, c)
        haut = 0.26 if route else 0.3  # les routes sont un peu plus basses que l'herbe
        piece('case', 'chemin' if route else 'herbe', (x, y, -0.3), (1.16, 1.16, haut))
        if route:
            continue
        # touffes d'herbe et petites fleurs : décor léger, pour ne pas gêner la lecture des cartes
        for _ in range(rnd.randint(2, 5)):
            tx, ty = x + rnd.uniform(-0.45, 0.45), y + rnd.uniform(-0.45, 0.45)
            for k in range(3):
                h = rnd.uniform(0.08, 0.16)
                piece(
                    'cone',
                    'touffe',
                    (tx + rnd.uniform(-0.04, 0.04), ty + rnd.uniform(-0.04, 0.04), 0),
                    (0.05, 0.05, h),
                    (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 0),
                    groupe=SANS_CONTOUR,
                )
        if rnd.random() < 0.25:
            piece('cyl8', 'fleur', (x + rnd.uniform(-0.4, 0.4), y + rnd.uniform(-0.4, 0.4), 0), (0.07, 0.07, 0.03), groupe=SANS_CONTOUR)
        if rnd.random() < 0.12:
            s = rnd.uniform(0.14, 0.26)
            piece(rnd.choice(FORME['cailloux']), 'pierre', (x + rnd.uniform(-0.35, 0.35), y + rnd.uniform(-0.35, 0.35), -s * 0.3), (s, s * 0.9, s * 0.6))

# ornières le long des deux routes (tout le plateau)
for sens in (0, 1):
    for d in (-0.2, 0.2):
        for i in range(N):
            if i == MID:
                continue
            t = (i - MID) * CASE
            pos = (t, d, -0.06) if sens == 0 else (d, t, -0.06)
            taille = (1.1, 0.07, 0.05) if sens == 0 else (0.07, 1.1, 0.05)
            piece('cube', 'orniere', pos, taille, groupe=SANS_CONTOUR)


# ---------- maison au centre ----------
def maison():
    g = 'Maison'
    piece('case', 'pierre', (0, 0, -0.04), (1.18, 1.0, 0.1), groupe=g)  # dalle
    # murs en rondins
    for k in range(6):
        piece('cyl', 'bois', (0, -0.36, 0.06 + k * 0.1), (0.1, 0.1, 0.96), (0, math.pi / 2, 0), groupe=g)
        piece('cyl', 'bois', (0, 0.36, 0.06 + k * 0.1), (0.1, 0.1, 0.96), (0, math.pi / 2, 0), groupe=g)
        piece('cyl', 'bois', (-0.44, 0, 0.06 + k * 0.1), (0.1, 0.1, 0.8), (math.pi / 2, 0, 0), groupe=g)
        piece('cyl', 'bois', (0.44, 0, 0.06 + k * 0.1), (0.1, 0.1, 0.8), (math.pi / 2, 0, 0), groupe=g)
    piece('cube', 'bois', (0, 0, 0.06), (0.86, 0.7, 0.6), groupe=g)
    # toit à deux pentes avec débord, et faîtage
    piece('prisme', 'toit', (0, 0, 0.66), (1.2, 1.02, 0.42), groupe=g)
    piece('cube', 'bois', (0, 0, 1.06), (1.24, 0.08, 0.06), groupe=g)
    for k in range(5):  # rangées de bardeaux, visibles du dessus
        for s in (-1, 1):
            y = s * (0.08 + k * 0.09)
            z = 0.66 + 0.42 * (1 - abs(y) / 0.51) - 0.01
            piece('cube', 'toit', (0, y, z), (1.2, 0.02, 0.025), (s * -0.69, 0, 0), groupe=g)
    # cheminée en pierre
    piece('cube', 'pierre', (0.3, 0.18, 0.6), (0.16, 0.16, 0.6), groupe=g)
    piece('cube', 'fer', (0.3, 0.18, 1.2), (0.19, 0.19, 0.04), groupe=g)
    # porte, fenêtres allumées barricadées
    piece('cube', 'bois_clair', (0, -0.42, 0.06), (0.2, 0.04, 0.38), groupe=g)
    for x in (-0.28, 0.28):
        piece('cube', 'fenetre', (x, -0.42, 0.24), (0.16, 0.03, 0.14), groupe=g)
        piece('cube', 'bois_clair', (x, -0.44, 0.24), (0.22, 0.02, 0.035), (0, 0.5, 0), groupe=g)
    for y in (-0.14, 0.14):
        piece('cube', 'fenetre', (0.5, y, 0.24), (0.03, 0.14, 0.14), groupe=g)
    # perron et lanterne
    piece('planche', 'bois_clair', (0, -0.52, 0.02), (0.5, 0.16, 0.05), groupe=g)
    piece('cube', 'lanterne', (0.16, -0.46, 0.46), (0.05, 0.05, 0.07), groupe=g)


maison()
for o in collection('Maison').objects:
    o.location = (o.location.x * 1.35, o.location.y * 1.35, o.location.z * 1.35)
    o.scale = o.scale * 1.35


# ---------- cadre en bois et fer, portails ----------
def cadre():
    g = 'Cadre'
    bord = DEMI + 0.4  # milieu de la poutre
    porte = CASE / 2 + 0.1
    for cote in range(4):
        rot = cote * math.pi / 2
        ca, sa = math.cos(rot), math.sin(rot)

        def place(x, y):  # repère du côté → monde
            return (x * ca - y * sa, x * sa + y * ca)

        long_ = DEMI + 0.7 - porte
        for sgn in (-1, 1):
            cx = sgn * (porte + long_ / 2)
            for k in range(3):  # trois planches empilées
                x, y = place(cx, bord)
                taille = (long_, 0.58, 0.14) if cote % 2 == 0 else (0.58, long_, 0.14)
                piece('planche', 'bois', (x, y, -0.2 + k * 0.15), taille, groupe=g)
            # poteaux cerclés de fer
            for t in (porte + 0.2, DEMI / 2 + 0.6):
                x, y = place(sgn * t, bord)
                piece('planche', 'bois', (x, y, -0.2), (0.4, 0.4, 0.82), groupe=g)
                piece('cube', 'fer', (x, y, 0.42), (0.44, 0.44, 0.08), groupe=g)
                piece('cube', 'fer', (x, y, 0.1), (0.43, 0.43, 0.05), groupe=g)
        # portail : deux grands poteaux, traverse et lanterne
        for sgn in (-1, 1):
            x, y = place(sgn * (porte + 0.2), bord)
            piece('planche', 'bois', (x, y, 0.62), (0.3, 0.3, 0.7), groupe=g)
        x, y = place(0, bord)
        taille = (2 * porte + 0.7, 0.22, 0.18) if cote % 2 == 0 else (0.22, 2 * porte + 0.7, 0.18)
        piece('planche', 'bois_clair', (x, y, 1.28), taille, groupe=g)
        piece('cube', 'lanterne', (x, y, 1.08), (0.12, 0.12, 0.16), groupe=g)
        piece('cube', 'fer', (x, y, 1.24), (0.15, 0.15, 0.04), groupe=g)
        lum = bpy.data.lights.new(f'lanterne{cote}', 'POINT')
        lum.color = (1.0, 0.62, 0.25)
        lum.energy = 0
        lum.shadow_soft_size = 0.2
        ol = bpy.data.objects.new(f'lanterne{cote}', lum)
        ol.location = (x, y, 1.0)
        collection('Lumieres_nuit').objects.link(ol)
    # coins : équerres de fer et rivets
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * bord, sy * bord
            piece('planche', 'bois', (x, y, -0.2), (0.7, 0.7, 0.62), groupe=g)
            piece('cube', 'fer', (x, y, 0.42), (0.78, 0.78, 0.06), groupe=g)
            for dx in (-0.22, 0.22):
                for dy in (-0.22, 0.22):
                    piece('cyl8', 'rivet', (x + dx, y + dy, 0.48), (0.08, 0.08, 0.04), groupe=g)


cadre()


# ---------- forêt autour ----------
def foret():
    g = 'Foret'
    piece('cube', 'sol_foret', (0, 0, -0.42), (70, 70, 0.06), groupe=g)
    for sens in (0, 1):  # les routes continuent dans la forêt
        for sgn in (-1, 1):
            c = sgn * (DEMI + 0.8 + 15)
            pos = (c, 0, -0.38) if sens == 0 else (0, c, -0.38)
            taille = (30, 1.5, 0.04) if sens == 0 else (1.5, 30, 0.04)
            piece('cube', 'chemin', pos, taille, groupe=g)
    for _ in range(900):
        x, y = rnd.uniform(-30, 30), rnd.uniform(-30, 30)
        if max(abs(x), abs(y)) < DEMI + 2.8 or min(abs(x), abs(y)) < 1.8:
            continue
        if rnd.random() < 0.78:  # sapin : tronc + trois cônes
            h = rnd.uniform(1.6, 3.0)
            piece('cyl8', 'tronc', (x, y, -0.4), (0.18, 0.18, h * 0.3), groupe=g)
            for k in range(3):
                rad = h * (0.42 - k * 0.1)
                piece('cone', 'sapin', (x, y, -0.4 + h * (0.18 + k * 0.22)), (rad * 2, rad * 2, h * 0.5), (0, 0, rnd.random() * 6), groupe=g)
        else:  # feuillu
            s = rnd.uniform(1.0, 1.8)
            piece('cyl8', 'tronc', (x, y, -0.4), (0.2, 0.2, s * 0.6), groupe=g)
            piece(rnd.choice(FORME['cailloux']), 'feuillu', (x, y, -0.4 + s * 0.4), (s * 1.4, s * 1.4, s * 1.1), groupe=g)
    for _ in range(80):
        x, y = rnd.uniform(-20, 20), rnd.uniform(-20, 20)
        if max(abs(x), abs(y)) < DEMI + 1.2:
            continue
        s = rnd.uniform(0.3, 0.7)
        piece(rnd.choice(FORME['cailloux']), 'pierre', (x, y, -0.5), (s, s, s * 0.7), groupe=g)


foret()


# ---------- trois cartes posées, pour l'échelle ----------
def planches_clouees(r, c):
    x, y = centre_case(r, c)
    g = 'Cartes'
    for dy in (-0.3, 0.3):  # deux tréteaux en X
        for s in (-1, 1):
            piece('planche', 'bois', (x, y + dy, -0.04), (0.06, 0.06, 0.62), (0, s * 0.5, 0), groupe=g)
    for k in range(3):
        piece('planche', 'bois_clair', (x + 0.05, y, 0.12 + k * 0.13), (0.06, 1.0, 0.11), (rnd.uniform(-0.06, 0.06), 0, 0), groupe=g)
    for k in range(3):
        piece('cyl8', 'rivet', (x + 0.09, y + rnd.uniform(-0.4, 0.4), 0.15 + k * 0.13), (0.03, 0.03, 0.02), (0, math.pi / 2, 0), groupe=g)


def vieux_tacot(r, c):
    x, y = centre_case(r, c)
    g = 'Cartes'
    piece('case', 'rouille', (x, y, 0.1), (0.62, 1.08, 0.24), (0, 0, 0.12), groupe=g)
    piece('case', 'rouille', (x + 0.02, y - 0.06, 0.34), (0.54, 0.56, 0.2), (0, 0, 0.12), groupe=g)
    piece('cube', 'vitre', (x + 0.02, y - 0.06, 0.36), (0.5, 0.58, 0.14), (0, 0, 0.12), groupe=g)
    for dx in (-0.31, 0.31):
        for dy in (-0.34, 0.36):
            ca, sa = math.cos(0.12), math.sin(0.12)
            px, py = x + dx * ca - dy * sa, y + dx * sa + dy * ca
            piece('cyl', 'pneu', (px, py, 0.0), (0.24, 0.24, 0.1), (0, math.pi / 2, 0.12), groupe=g)


def sacs_de_sable(r, c):
    x, y = centre_case(r, c)
    g = 'Cartes'
    for rang, n in ((0, 4), (1, 3)):
        for k in range(n):
            px = x - 0.42 + k * 0.28 + rang * 0.14
            piece('case', 'sable', (px, y, -0.02 + rang * 0.15), (0.3, 0.42, 0.17), (0, 0, rnd.uniform(-0.1, 0.1)), groupe=g)


planches_clouees(MID, 3)
vieux_tacot(MID - 1, MID + 1)
sacs_de_sable(MID + 2, MID - 1)


# ---------- éclairage, caméras, rendu ----------
monde = bpy.data.worlds.new('monde')
monde.use_nodes = True
fond = monde.node_tree.nodes['Background']
scene.world = monde

soleil = bpy.data.objects.new('soleil', bpy.data.lights.new('soleil', 'SUN'))
scene.collection.objects.link(soleil)
soleil.data.angle = math.radians(4)

lampe_maison = bpy.data.objects.new('lampe_maison', bpy.data.lights.new('lampe_maison', 'POINT'))
lampe_maison.location = (0, -0.75, 0.5)
lampe_maison.data.color = (1.0, 0.6, 0.25)
collection('Lumieres_nuit').objects.link(lampe_maison)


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


cam_jeu = camera('vue_du_jeu', True, (0, 0, 30), (0, 0, 0), ech=17.2)
# vue de haut légèrement penchée (20° depuis la verticale) : grille lisible, volumes visibles
cam_haut = camera('vue_de_haut', False, (0, -8.6, 24), (math.radians(20), 0, 0), focale=42)
cam_34 = camera('vue_34', False, (0, -17.5, 13.5), (math.radians(52), 0, 0), focale=38)

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(os.environ.get('ECHANTILLONS', 40))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception:
    pass
# contour encré, comme les illustrations du jeu
scene.render.use_freestyle = True
scene.render.line_thickness_mode = 'ABSOLUTE'
scene.render.line_thickness = 1.1
ls = bpy.context.view_layer.freestyle_settings.linesets[0]
ls.select_by_visibility = True
ls.select_crease = True
ls.select_silhouette = True
ls.select_border = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new('encre')
ls.linestyle.color = (0.08, 0.05, 0.03)
ls.select_by_collection = True
ls.collection = collection(SANS_CONTOUR)
ls.collection_negation = 'EXCLUSIVE'


def ambiance(nuit):
    if nuit:
        fond.inputs['Color'].default_value = (0.02, 0.03, 0.07, 1)
        fond.inputs['Strength'].default_value = 1.2
        soleil.data.color = (0.55, 0.65, 1.0)
        soleil.data.energy = 1.4
        soleil.rotation_euler = (math.radians(40), math.radians(-25), math.radians(30))
        M['fenetre'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12
        M['lanterne'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 8
        for o in collection('Lumieres_nuit').objects:
            o.data.energy = 18 if o.name.startswith('lanterne') else 20
    else:
        fond.inputs['Color'].default_value = (0.55, 0.62, 0.7, 1)
        fond.inputs['Strength'].default_value = 0.9
        soleil.data.color = (1.0, 0.9, 0.72)
        soleil.data.energy = 3.6
        soleil.rotation_euler = (math.radians(38), math.radians(28), math.radians(-35))
        M['fenetre'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2
        M['lanterne'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3
        for o in collection('Lumieres_nuit').objects:
            o.data.energy = 0


def rendre(nom, cam, largeur, hauteur, nuit=False):
    ambiance(nuit)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = largeur, hauteur
    scene.render.filepath = os.path.join(SORTIE, nom)
    bpy.ops.render.render(write_still=True)
    print('rendu :', scene.render.filepath)


ambiance(False)
scene.camera = cam_jeu
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, 'plateau.blend'))
taille = int(os.environ.get('TAILLE', 1000))
quoi = os.environ.get('RENDUS', 'jour,nuit,34').split(',')
if 'jour' in quoi:
    rendre('plateau-jour.png', cam_jeu, taille, taille)
if 'nuit' in quoi:
    rendre('plateau-nuit.png', cam_jeu, taille, taille, nuit=True)
if 'haut' in quoi:
    rendre('plateau-haut.png', cam_haut, taille, int(taille * 1.08))
    rendre('plateau-haut-nuit.png', cam_haut, taille, int(taille * 1.08), nuit=True)
if '34' in quoi:
    rendre('plateau-34.png', cam_34, int(taille * 1.3), taille)
