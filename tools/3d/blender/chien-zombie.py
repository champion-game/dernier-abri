# Chien zombie de Barricard, construit entièrement par script dans Blender (5.x).
# Lancer : python chien-zombie.py   (avec le module bpy : pip install bpy)
#      ou : blender --background --python chien-zombie.py
# Produit assets/3d/chien-zombie.glb (pour le jeu) et tools/3d/blender/chien-zombie.blend (à ouvrir dans Blender).
#
# Repère Blender : Z en haut, le chien regarde vers -Y (devient +Z dans three.js, comme les autres modèles).
# Taille : 1 m du museau à la queue, 0,55 m au garrot : il tient dans une case du plateau (1,2 m).
import math
import os

import bpy  # avant bmesh : le module bpy installe bmesh et mathutils
import bmesh
from mathutils import Vector

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, '..', '..', '..'))
SORTIE_GLB = os.path.join(RACINE, 'assets', '3d', 'chien-zombie.glb')
SORTIE_BLEND = os.path.join(ICI, 'chien-zombie.blend')
IMAGES = 30  # images par seconde des animations

# Couleurs du dessin du jeu (assets/art/sprites/z_zdog.webp) : poil noir, marques feu, collier rouge, plaies
POIL = (0.11, 0.10, 0.11)
POIL2 = (0.20, 0.18, 0.18)
FEU = (0.55, 0.32, 0.13)
PEAU = (0.42, 0.30, 0.26)
PLAIE = (0.40, 0.08, 0.07)
POURRI = (0.38, 0.45, 0.25)
OS = (0.85, 0.80, 0.66)


def vider_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = IMAGES


# ---------- Matériaux ----------
def materiau(nom, couleur, emission=0.0, attribut=False):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*couleur, 1)
    bsdf.inputs['Roughness'].default_value = 0.9
    if emission:
        bsdf.inputs['Emission Color'].default_value = (*couleur, 1)
        bsdf.inputs['Emission Strength'].default_value = emission
    if attribut:
        # couleur peinte sur les sommets (poil, marques feu, plaies, côtes)
        att = m.node_tree.nodes.new('ShaderNodeVertexColor')
        att.layer_name = 'Couleur'
        m.node_tree.links.new(att.outputs['Color'], bsdf.inputs['Base Color'])
    return m


# ---------- Corps : un squelette de sommets habillé par le modificateur Skin ----------
# (nom, position, rayon) ; les arêtes relient les sommets comme les os
POINTS = {
    'bassin': ((0, 0.27, 0.42), 0.125),
    'taille': ((0, 0.06, 0.43), 0.1),  # taille creusée : le chien est décharné
    'poitrail': ((0, -0.16, 0.42), 0.155),
    'cou': ((0, -0.27, 0.49), 0.088),
    'crane': ((0, -0.34, 0.56), 0.098),
    'museau': ((0, -0.47, 0.52), 0.058),
    'truffe': ((0, -0.53, 0.515), 0.032),
    'queue1': ((0, 0.36, 0.44), 0.03),
    'queue2': ((0, 0.45, 0.49), 0.022),
    'queue3': ((0, 0.53, 0.47), 0.014),
}
for c, s in (('g', 1), ('d', -1)):
    POINTS.update(
        {
            f'epaule_{c}': ((s * 0.11, -0.17, 0.36), 0.062),
            f'coude_{c}': ((s * 0.12, -0.15, 0.22), 0.04),
            f'poignet_{c}': ((s * 0.12, -0.17, 0.08), 0.03),
            f'patteAv_{c}': ((s * 0.12, -0.215, 0.025), 0.034),
            f'hanche_{c}': ((s * 0.11, 0.26, 0.37), 0.075),
            f'grasset_{c}': ((s * 0.12, 0.2, 0.24), 0.05),  # le genou du chien, vers l'avant
            f'jarret_{c}': ((s * 0.12, 0.3, 0.12), 0.03),  # le talon, vers l'arrière
            f'patteAr_{c}': ((s * 0.12, 0.275, 0.025), 0.034),
        }
    )
ARETES = [
    ('bassin', 'taille'),
    ('taille', 'poitrail'),
    ('poitrail', 'cou'),
    ('cou', 'crane'),
    ('crane', 'museau'),
    ('museau', 'truffe'),
    ('bassin', 'queue1'),
    ('queue1', 'queue2'),
    ('queue2', 'queue3'),
]
for c in 'gd':
    ARETES += [
        ('poitrail', f'epaule_{c}'),
        (f'epaule_{c}', f'coude_{c}'),
        (f'coude_{c}', f'poignet_{c}'),
        (f'poignet_{c}', f'patteAv_{c}'),
        ('bassin', f'hanche_{c}'),
        (f'hanche_{c}', f'grasset_{c}'),
        (f'grasset_{c}', f'jarret_{c}'),
        (f'jarret_{c}', f'patteAr_{c}'),
    ]


def creer_corps():
    noms = list(POINTS)
    me = bpy.data.meshes.new('ChienCorps')
    me.from_pydata([POINTS[n][0] for n in noms], [(noms.index(a), noms.index(b)) for a, b in ARETES], [])
    obj = bpy.data.objects.new('ChienCorps', me)
    bpy.context.collection.objects.link(obj)
    skin = obj.modifiers.new('Peau', 'SKIN')
    skin.use_smooth_shade = True
    for i, n in enumerate(noms):
        r = POINTS[n][1]
        sv = me.skin_vertices[0].data[i]
        # corps un peu plus haut que large, pattes rondes
        # corps large vu du dessus (en jeu on le voit d'en haut), un peu moins haut
        sv.radius = (r * 1.15, r * 0.95) if n in ('bassin', 'taille', 'poitrail', 'cou') else (r, r)
    me.skin_vertices[0].data[noms.index('bassin')].use_root = True
    sub = obj.modifiers.new('Lissage', 'SUBSURF')
    sub.levels = 2
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier='Peau')
    bpy.ops.object.modifier_apply(modifier='Lissage')
    sculpter_corps(obj)
    peindre_corps(obj)
    obj.data.materials.append(materiau('Poil', POIL, attribut=True))
    return obj


def sculpter_corps(obj):
    # bosses osseuses : colonne en dents de scie, hanches et omoplates saillantes, ventre rentré
    for v in obj.data.vertices:
        x, y, z = v.co
        if z > 0.3 and -0.5 < y < 0.36:
            v.co.x *= 1.3  # tronc et tête plus larges : en jeu, on le voit du dessus
            x = v.co.x
        if abs(x) < 0.04 and 0.0 < y < 0.3 and z > 0.47:
            v.co.z += 0.012 * max(0, math.sin(y * 70))  # vertèbres
        if 0.38 < z < 0.5 and abs(abs(y - 0.24)) < 0.05 and abs(x) > 0.06:
            v.co.z += 0.015  # pointes des hanches
        if -0.05 < y < 0.15 and z < 0.38 and abs(x) < 0.07:
            v.co.z += 0.03  # ventre creusé
        if y < -0.48 and z > 0.5:
            v.co.y -= 0.004  # museau un peu plus long


def bruit(x, y, z):
    return math.sin(x * 41 + y * 13) * math.cos(y * 37 - z * 23) * math.sin(z * 31 + x * 17)


def peindre_corps(obj):
    me = obj.data
    att = me.color_attributes.new('Couleur', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        x, y, z = v.co
        c = POIL
        if z < 0.37 and -0.2 < y < 0.25 and abs(x) < 0.06:
            c = POIL2  # ventre
        if z < 0.11 or (y < -0.45 and z < 0.53) or (-0.41 < y < -0.36 and 0.57 < z < 0.61 and abs(x) > 0.02):
            c = FEU  # bas des pattes, museau, sourcils (marques feu du dessin)
        if -0.3 < y < -0.18 and 0.33 < z < 0.43 and abs(x) < 0.05:
            c = FEU  # tache du poitrail
        # côtes qui percent le poil sur les flancs
        if -0.12 < y < 0.06 and 0.3 < z < 0.46 and abs(x) > 0.05 and math.sin(y * 95) > 0.55:
            c = OS
        n = bruit(x, y, z)
        if n > 0.55 and z > 0.25:
            c = PEAU  # poil tombé (gale)
        if n > 0.78 and z > 0.3:
            c = POURRI if y > 0 else PLAIE
        att.data[v.index].color = (*c, 1)


# ---------- Pièces rigides : oreilles, yeux, dents, mâchoire, collier ----------
def piece(nom, maille, mat, pos, echelle=(1, 1, 1), rot=(0, 0, 0)):
    obj = bpy.data.objects.new(nom, maille)
    bpy.context.collection.objects.link(obj)
    obj.location, obj.scale, obj.rotation_euler = pos, echelle, rot
    obj.data.materials.append(mat)
    return obj


def cone(r=1, h=1, n=8):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=0, depth=h)
    me = bpy.data.meshes.new('cone')
    bm.to_mesh(me)
    bm.free()
    return me


def sphere(n=12):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n // 2), radius=1)
    me = bpy.data.meshes.new('sphere')
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return me


def tore(r, e, n=24):
    bm = bmesh.new()
    pts = []
    for i in range(n):
        a = i / n * math.tau
        anneau = []
        for j in range(8):
            b = j / 8 * math.tau
            rr = r + e * math.cos(b)
            anneau.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), e * math.sin(b))))
        pts.append(anneau)
    for i in range(n):
        for j in range(8):
            a, b = pts[i], pts[(i + 1) % n]
            bm.faces.new((a[j], b[j], b[(j + 1) % 8], a[(j + 1) % 8]))
    me = bpy.data.meshes.new('tore')
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return me


def creer_pieces():
    m_poil = materiau('PoilUni', POIL)
    m_peau = materiau('Gencive', (0.35, 0.06, 0.07))
    m_os = materiau('Dent', OS)
    m_oeil = materiau('Oeil', (1.0, 0.42, 0.1), emission=4.0)
    m_collier = materiau('Collier', (0.62, 0.12, 0.1))
    m_acier = materiau('Clou', (0.62, 0.64, 0.66))
    m_rose = materiau('Oreille', (0.45, 0.22, 0.22))
    p = {}
    # oreilles : une dressée, une déchirée et tombante
    p['oreille_g'] = piece('OreilleG', cone(0.035, 0.11), m_poil, (0.055, -0.31, 0.665), (1, 0.45, 1), (0.25, -0.3, 0))
    p['oreille_d'] = piece('OreilleD', cone(0.035, 0.07), m_poil, (-0.06, -0.31, 0.635), (1, 0.45, 1), (0.9, 0.9, 0))
    p['oreille_g2'] = piece('OreilleGint', cone(0.022, 0.08), m_rose, (0.055, -0.318, 0.66), (1, 0.3, 1), (0.25, -0.3, 0))
    # yeux qui luisent
    for c, s in (('g', 1), ('d', -1)):
        p['oeil_' + c] = piece('Oeil' + c.upper(), sphere(), m_oeil, (s * 0.048, -0.41, 0.59), (0.016, 0.012, 0.014))
    # crocs du haut, sous le museau
    for i, x in enumerate((-0.03, -0.012, 0.012, 0.03)):
        h = 0.035 if abs(x) > 0.02 else 0.018
        p[f'croc{i}'] = piece(f'Croc{i}', cone(0.008, h, 6), m_os, (x, -0.49, 0.485), rot=(math.pi, 0, 0))
    # mâchoire du bas, mobile (os « machoire ») : gencive, langue pendante, crocs
    p['machoire'] = piece('Machoire', sphere(), m_peau, (0, -0.45, 0.465), (0.04, 0.085, 0.022))
    p['machoire_poil'] = piece('MachoirePoil', sphere(), materiau('Menton', FEU), (0, -0.44, 0.455), (0.045, 0.08, 0.022))
    for i, x in enumerate((-0.028, 0.028)):
        p[f'crocBas{i}'] = piece(f'CrocBas{i}', cone(0.007, 0.03, 6), m_os, (x, -0.51, 0.485))
    # collier rouge à clous
    p['collier'] = piece('Collier', tore(0.086, 0.015), m_collier, (0, -0.255, 0.49), rot=(math.radians(65), 0, 0))
    for i in range(8):
        a = i / 8 * math.tau
        d = Vector((math.cos(a) * 0.103, 0, math.sin(a) * 0.103))
        d.rotate(bpy.data.objects['Collier'].rotation_euler)
        p[f'clou{i}'] = piece(
            f'Clou{i}', cone(0.009, 0.022, 6), m_acier, Vector((0, -0.255, 0.49)) + d, rot=(math.radians(65) + a, 0, 0)
        )
    return p


# ---------- Squelette ----------
# (os, tête, queue, parent) ; tous les os ont l'axe X latéral : une rotation X plie dans le plan du chien
OS_LISTE = [
    ('racine', (0, 0.05, 0.0), (0, -0.15, 0.0), None),
    ('dos', (0, 0.27, 0.42), (0, 0.06, 0.43), 'racine'),
    ('poitrine', (0, 0.06, 0.43), (0, -0.16, 0.42), 'dos'),
    ('cou', (0, -0.16, 0.42), (0, -0.3, 0.52), 'poitrine'),
    ('tete', (0, -0.3, 0.52), (0, -0.53, 0.515), 'cou'),
    ('machoire', (0, -0.36, 0.47), (0, -0.52, 0.46), 'tete'),
    ('queue1', (0, 0.3, 0.43), (0, 0.4, 0.465), 'dos'),
    ('queue2', (0, 0.4, 0.465), (0, 0.47, 0.49), 'queue1'),
    ('queue3', (0, 0.47, 0.49), (0, 0.54, 0.47), 'queue2'),
]
for c, s in (('g', 1), ('d', -1)):
    OS_LISTE += [
        (f'bras_{c}', (s * 0.11, -0.17, 0.36), (s * 0.12, -0.15, 0.22), 'poitrine'),
        (f'avantBras_{c}', (s * 0.12, -0.15, 0.22), (s * 0.12, -0.17, 0.08), f'bras_{c}'),
        (f'patteAv_{c}', (s * 0.12, -0.17, 0.08), (s * 0.12, -0.24, 0.02), f'avantBras_{c}'),
        (f'cuisse_{c}', (s * 0.11, 0.26, 0.37), (s * 0.12, 0.2, 0.24), 'dos'),
        (f'jambe_{c}', (s * 0.12, 0.2, 0.24), (s * 0.12, 0.3, 0.12), f'cuisse_{c}'),
        (f'tarse_{c}', (s * 0.12, 0.3, 0.12), (s * 0.12, 0.275, 0.03), f'jambe_{c}'),
        (f'patteAr_{c}', (s * 0.12, 0.275, 0.03), (s * 0.12, 0.235, 0.015), f'tarse_{c}'),
    ]


def creer_squelette():
    arm = bpy.data.armatures.new('ChienOs')
    obj = bpy.data.objects.new('ChienZombie', arm)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    for nom, tete, queue, parent in OS_LISTE:
        b = arm.edit_bones.new(nom)
        b.head, b.tail = tete, queue
        # axe Z de l'os choisi pour que son axe X reste latéral (X = Y × Z)
        y = (Vector(queue) - Vector(tete)).normalized()
        b.align_roll(Vector((1, 0, 0)).cross(y))
        if parent:
            b.parent = arm.edit_bones[parent]
            b.use_connect = (Vector(tete) - arm.edit_bones[parent].tail).length < 1e-4
    arm.edit_bones['machoire'].use_deform = False  # la mâchoire est une pièce rigide
    arm.edit_bones['racine'].use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in obj.pose.bones:
        pb.rotation_mode = 'XYZ'
    return obj


def lier(corps, pieces, squelette):
    # peau pondérée automatiquement, pièces rigides attachées à leur os
    bpy.ops.object.select_all(action='DESELECT')
    corps.select_set(True)
    squelette.select_set(True)
    bpy.context.view_layer.objects.active = squelette
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    attaches = {'machoire': 'machoire', 'machoire_poil': 'machoire', 'crocBas0': 'machoire', 'crocBas1': 'machoire'}
    for cle, obj in pieces.items():
        os_ = attaches.get(cle) or ('cou' if cle.startswith(('collier', 'clou')) else 'tete')
        monde = obj.matrix_world.copy()
        obj.parent = squelette
        obj.parent_type = 'BONE'
        obj.parent_bone = os_
        bpy.context.view_layer.update()
        obj.matrix_world = monde


# ---------- Animations ----------
def poser(sq, t, rot, loc=None):
    # rot : {os: (x, y, z) en degrés} ; loc : {os: (x, y, z)} ; clé à l'image t (en secondes)
    f = round(t * IMAGES) + 1
    for nom, (x, y, z) in rot.items():
        pb = sq.pose.bones[nom]
        pb.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
        pb.keyframe_insert('rotation_euler', frame=f)
    for nom, v in (loc or {}).items():
        pb = sq.pose.bones[nom]
        pb.location = v
        pb.keyframe_insert('location', frame=f)


REPOS = {n: (0, 0, 0) for n, *_ in OS_LISTE}


def nouvelle_action(sq, nom):
    for pb in sq.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    act = bpy.data.actions.new(nom)
    act.use_fake_user = True
    sq.animation_data.action = act
    return act


def pattes(phase, amp, avant=True, arriere=True):
    # trot : pattes en diagonale (avant gauche avec arrière droite)
    r = {}
    for c, dec in (('g', 0), ('d', math.pi)):
        if avant:
            a = math.sin(phase + dec)
            r[f'bras_{c}'] = (amp * a, 0, 0)
            r[f'avantBras_{c}'] = (-amp * 0.8 * max(0, -math.cos(phase + dec)), 0, 0)
            r[f'patteAv_{c}'] = (amp * 0.5 * max(0, math.cos(phase + dec)), 0, 0)
        if arriere:
            b = math.sin(phase + dec + math.pi)
            r[f'cuisse_{c}'] = (amp * b, 0, 0)
            r[f'jambe_{c}'] = (amp * 0.7 * max(0, math.cos(phase + dec + math.pi)), 0, 0)
            r[f'tarse_{c}'] = (-amp * 0.5 * max(0, math.cos(phase + dec + math.pi)), 0, 0)
    return r


def animer(sq):
    sq.animation_data_create()
    # attente : voûté, tête basse qui grogne en secouant la gueule, queue qui tressaille (2 s, en boucle)
    nouvelle_action(sq, 'attente')
    for i in range(17):
        t = i * 0.125
        k = math.sin(t / 2 * math.tau)
        poser(
            sq,
            t,
            {
                **REPOS,
                'dos': (8 + 3 * k, 0, 0),
                'poitrine': (-4 * k, 0, 0),
                'cou': (34 + 5 * k, 0, 9 * math.sin(t * math.pi)),
                'tete': (-22 - 4 * k, 0, 6 * math.sin(t * 2 * math.pi)),
                'machoire': (-(10 + 14 * abs(math.sin(t * 9))), 0, 0),
                'queue1': (-18 + 8 * math.sin(t * 11), 0, 14 * math.sin(t * 5)),
                'queue2': (14, 0, 0),
                'bras_g': (-10, 0, 0),
                'bras_d': (-6, 0, 0),
                'avantBras_g': (8, 0, 0),
                'cuisse_g': (12, 0, 0),
                'cuisse_d': (8, 0, 0),
                'jambe_g': (10, 0, 0),
                'jambe_d': (8, 0, 0),
            },
            {'racine': (0, 0, 0.03 + 0.008 * k)},
        )
    # course : galop boiteux, le dos ondule, la tête pique, gueule ouverte (0,5 s, en boucle)
    nouvelle_action(sq, 'course')
    for i in range(16):
        t = i * 0.5 / 15
        ph = t / 0.5 * math.tau
        poser(
            sq,
            t,
            {
                **REPOS,
                **pattes(ph, 55),
                'dos': (12 * math.sin(ph), 0, 0),
                'poitrine': (-12 * math.sin(ph), 0, 0),
                'cou': (20 + 14 * math.sin(ph + 1), 0, 0),
                'tete': (-14, 0, 0),
                'machoire': (-26 - 8 * math.sin(ph * 2), 0, 0),
                'queue1': (-35, 0, 18 * math.sin(ph)),
                'queue2': (15, 0, 0),
            },
            {'racine': (0, 0, -0.06 * abs(math.sin(ph)) + 0.02)},
        )
    # attaque : se ramasse, bondit, mord deux fois en secouant la tête, revient (1,1 s) ;
    # l'élan reste court (6 cm) : le cou et la gueule font le geste, le chien ne sort pas de sa case
    nouvelle_action(sq, 'attaque')
    cles = [
        (0.0, 0, 0.03, 0, 0, -10, 0),
        (0.3, -0.04, 0.09, 40, -30, -15, 0),  # ramassé, arrière-train fléchi, tête rentrée
        (0.48, 0.05, -0.06, -30, 30, -70, 0),  # bond, gueule grande ouverte
        (0.58, 0.06, -0.02, -14, 20, -4, 0),  # morsure
        (0.68, 0.055, -0.01, -14, 22, -8, 25),  # secoue la proie
        (0.78, 0.055, -0.01, -14, 22, -50, -25),
        (0.88, 0.06, -0.02, -14, 20, -4, 0),  # seconde morsure
        (1.1, 0, 0.03, 0, 0, -10, 0),
    ]
    for t, avance, bas, plie, tete, gueule, secoue in cles:
        poser(
            sq,
            t,
            {
                **REPOS,
                'dos': (plie * 0.5, 0, 0),
                'poitrine': (-plie * 0.2, 0, 0),
                'cou': (-plie * 0.7, 0, secoue),
                'tete': (tete * 0.6, 0, secoue * 0.6),
                'machoire': (gueule, 0, 0),
                'cuisse_g': (plie * 1.2, 0, 0),
                'cuisse_d': (plie * 1.2, 0, 0),
                'jambe_g': (plie, 0, 0),
                'jambe_d': (plie, 0, 0),
                'tarse_g': (-plie * 0.6, 0, 0),
                'tarse_d': (-plie * 0.6, 0, 0),
                'bras_g': (-plie * 1.5, 0, 0),
                'bras_d': (-plie * 1.3, 0, 0),
                'avantBras_g': (max(0, -plie) * 1.5, 0, 0),
                'avantBras_d': (max(0, -plie) * 1.2, 0, 0),
                'queue1': (-30, 0, secoue),
            },
            {'racine': (0, avance, bas)},
        )
    # touché : recule d'un coup, tête rejetée de côté, couine (0,5 s)
    nouvelle_action(sq, 'touche')
    for t, k in ((0, 0), (0.08, 1), (0.3, 0.6), (0.5, 0)):
        poser(
            sq,
            t,
            {
                **REPOS,
                'dos': (14 * k, 0, 0),
                'cou': (-30 * k, 0, 40 * k),
                'tete': (-18 * k, 0, 15 * k),
                'machoire': (-45 * k, 0, 0),
                'bras_g': (-28 * k, 0, 0),
                'bras_d': (-20 * k, 0, 0),
                'cuisse_g': (18 * k, 0, 0),
                'cuisse_d': (18 * k, 0, 0),
                'queue1': (35 * k, 0, 0),
            },
            {'racine': (0, -0.07 * k, 0.04 * k)},
        )
    # mort : les pattes lâchent, il s'effondre sur le flanc, un dernier spasme (1,6 s, reste au sol)
    nouvelle_action(sq, 'mort')
    for t, k, flanc, spasme in ((0, 0, 0, 0), (0.25, 0.5, 0, 0), (0.6, 0.9, 0.6, 0), (0.9, 1, 1, 0), (1.15, 1, 1, 1), (1.6, 1, 1, 0)):
        poser(
            sq,
            t,
            {
                **REPOS,
                'racine': (0, 88 * flanc, 0),
                'dos': (-10 * k, 0, 0),
                'cou': (-25 * k, 0, 0),
                'tete': (-20 * k + 10 * spasme, 0, 0),
                'machoire': (-35 * k, 0, 0),
                'bras_g': (45 * k - 15 * spasme, 0, 0),
                'bras_d': (-30 * k, 0, 0),
                'avantBras_g': (30 * k, 0, 0),
                'cuisse_g': (-35 * k + 15 * spasme, 0, 0),
                'cuisse_d': (25 * k, 0, 0),
                'jambe_g': (20 * k, 0, 0),
                'queue1': (30 * k, 0, 0),
            },
            {'racine': (0, 0, -0.22 * k)},
        )
    sq.animation_data.action = bpy.data.actions['attente']


def exporter():
    os.makedirs(os.path.dirname(SORTIE_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=SORTIE_GLB,
        export_format='GLB',
        export_animations=True,
        export_animation_mode='ACTIONS',
        export_yup=True,
        export_vertex_color='ACTIVE',
        export_frame_range=False,
    )
    bpy.ops.wm.save_as_mainfile(filepath=SORTIE_BLEND)
    # Blender garde l'ancienne version en .blend1 : inutile dans le dépôt
    if os.path.exists(SORTIE_BLEND + '1'):
        os.remove(SORTIE_BLEND + '1')


def principal():
    vider_scene()
    corps = creer_corps()
    pieces = creer_pieces()
    squelette = creer_squelette()
    lier(corps, pieces, squelette)
    animer(squelette)
    exporter()
    print('Chien zombie :', len(corps.data.vertices), 'sommets ->', SORTIE_GLB)


principal()
