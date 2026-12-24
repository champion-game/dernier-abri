# Maquette du plateau de Barricard dans Blender. Usage : python3 plateau.py tel|pc sortie.png
import bpy, bmesh, math, random, sys
from mathutils import Matrix, Vector
MODE = sys.argv[-2]; OUT = sys.argv[-1]
import os; TERRAIN = os.environ.get('TERRAIN', 'desert')
BEAU = MODE.startswith('beau'); NUIT = MODE == 'beaunuit'
if BEAU: MODE = 'tel'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
SHEAR = 0.5  # même cisaillement que les objets 3D du jeu : le haut d'un objet monte de 0,5 × sa hauteur à l'écran

# ---------- matières ----------
def principled(name, rough=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    return m, m.node_tree, b
def ramp_noise(name, cols, scale, rough=0.9, detail=4, voro=None):
    m, nt, b = principled(name, rough)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = scale; tx.inputs['Detail'].default_value = detail
    nt.links.new(tc.outputs['Object'], tx.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB'); cr = r.color_ramp; cr.interpolation = 'CONSTANT'
    for i, (p, c) in enumerate(cols):
        e = cr.elements[i] if i < 2 else cr.elements.new(p)
        e.position = p; e.color = c
    nt.links.new(tx.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    return m
def solid(name, c, rough=0.8, metal=0.0):
    m, nt, b = principled(name, rough); b.inputs['Base Color'].default_value = c; b.inputs['Metallic'].default_value = metal
    return m
def hexc(h, a=1):
    h = h.lstrip('#'); s = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in s) + (a,)

# herbe : aplats francs (style BD) avec cases marquées d'un léger sillon
def mat_herbe():
    m, nt, b = principled('herbe', 0.95)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 0.9; n1.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB'); cr = r.color_ramp; cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0; cr.elements[0].color = hexc('#6f7f1e')
    cr.elements[1].position = 0.45; cr.elements[1].color = hexc('#879a26')
    e = cr.elements.new(0.62); e.color = hexc('#a1ad34')
    nt.links.new(n1.outputs['Fac'], r.inputs['Fac'])
    # sillon des cases : min(fract(x), 1-fract(x)) < 0.02
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    def edge(sock):
        f = nt.nodes.new('ShaderNodeMath'); f.operation = 'PINGPONG'; f.inputs[1].default_value = 0.5
        nt.links.new(sock, f.inputs[0]); return f.outputs[0]
    mn = nt.nodes.new('ShaderNodeMath'); mn.operation = 'MINIMUM'
    nt.links.new(edge(sep.outputs[0]), mn.inputs[0]); nt.links.new(edge(sep.outputs[1]), mn.inputs[1])
    lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.018
    nt.links.new(mn.outputs[0], lt.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(lt.outputs[0], mix.inputs['Factor']); nt.links.new(r.outputs['Color'], mix.inputs[6])
    mix.inputs[7].default_value = hexc('#3d4a10')
    fac = nt.nodes.new('ShaderNodeMath'); fac.operation = 'MULTIPLY'; fac.inputs[1].default_value = 0.55
    nt.links.new(lt.outputs[0], fac.inputs[0]); nt.links.new(fac.outputs[0], mix.inputs['Factor'])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m
HERBE = mat_herbe()
TERRE = ramp_noise('terre', [(0, hexc('#8a5626')), (0.5, hexc('#a8692f')), (0.7, hexc('#c27d3a'))], 2.2)
TACHE = ramp_noise('tache', [(0, hexc('#a5772f')), (0.55, hexc('#b98738'))], 3)
JAUNE = solid('jaune', hexc('#f2b51f'), 0.6)
BOIS = ramp_noise('bois', [(0, hexc('#1e1c18')), (0.45, hexc('#2c2a26')), (0.7, hexc('#46423c'))], 3)
BOIS2 = ramp_noise('bois2', [(0, hexc('#252320')), (0.5, hexc('#34312c')), (0.75, hexc('#4a453e'))], 3)
FER = solid('fer', hexc('#7a7876'), 0.5, 0.3)
FER2 = solid('ferfonce', hexc('#535252'), 0.5, 0.4)
ROUILLE = solid('rouille', hexc('#7b4524'), 0.8)
PIERRE = ramp_noise('pierre', [(0, hexc('#626262')), (0.5, hexc('#7a7876'))], 6)
BOULON = solid('boulon', hexc('#2a2826'), 0.4, 0.5)
def bois_veine(name, axe, c0, c1, c2):
    m, nt, b = principled(name, 0.85)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.2, 18, 18) if axe == 'x' else (18, 1.2, 18)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 6
    nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB'); cr = r.color_ramp
    cr.elements[0].position = 0.35; cr.elements[0].color = hexc(c0)
    cr.elements[1].position = 0.62; cr.elements[1].color = hexc(c1)
    e = cr.elements.new(0.72); e.color = hexc(c2)
    nt.links.new(nz.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    # fentes sombres : bruit très fin seuillé, multiplié
    cr2 = nt.nodes.new('ShaderNodeTexNoise'); cr2.inputs['Scale'].default_value = 3.0
    nt.links.new(mp.outputs['Vector'], cr2.inputs['Vector'])
    th = nt.nodes.new('ShaderNodeMath'); th.operation = 'GREATER_THAN'; th.inputs[1].default_value = 0.66
    nt.links.new(cr2.outputs['Fac'], th.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    nt.links.new(th.outputs[0], mx.inputs['Factor']); nt.links.new(r.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (0.25, 0.25, 0.25, 1)
    nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
BOIS_X = bois_veine('boisx', 'x', '#1c1a17', '#2e2b27', '#4c4840')
BOIS_Y = bois_veine('boisy', 'y', '#1c1a17', '#2e2b27', '#4c4840')
BOIS_X2 = bois_veine('boisx2', 'x', '#22201c', '#36322d', '#57524a')
BOIS_Y2 = bois_veine('boisy2', 'y', '#22201c', '#36322d', '#57524a')
ACIER = ramp_noise('acier', [(0, hexc('#5e5a55')), (0.55, hexc('#75706a')), (0.8, hexc('#4e4a46'))], 6, rough=0.45)
ACIER.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0.35
ROCHER = ramp_noise('rocher', [(0, hexc('#8c8580')), (0.5, hexc('#aaa29a')), (0.72, hexc('#c2bab0'))], 5)
TOUFFE = solid('touffe', hexc('#ab7a52'), 0.9)
TOUFFE2 = solid('touffe2', hexc('#6b5a2e'), 0.9)
FLEUR = solid('fleur', hexc('#f6f2e4'), 0.7)
BUISSON = ramp_noise('buisson', [(0, hexc('#34461a')), (0.5, hexc('#4c6420')), (0.72, hexc('#6c822c'))], 4)
SAC = ramp_noise('sac', [(0, hexc('#8a7a55')), (0.5, hexc('#a39169'))], 12)

objs = []
ENCRE = bpy.data.collections.new('encre'); S.collection.children.link(ENCRE)
FLAT = ('sol', 'fleur', 'touffe', 'touffe2', 'jaune')
def add(o, m):
    if m: o.data.materials.append(m)
    if not (m and m.name in FLAT):
        for c in o.users_collection: c.objects.unlink(o)
        ENCRE.objects.link(o)
    objs.append(o); return o
def cube(loc, size, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 2
    return add(o, m)
def cyl(loc, r, d, m, rot=(0, 0, 0), v=8):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc, rotation=rot); return add(bpy.context.object, m)
def cone(loc, r, d, m, v=6, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, depth=d, location=loc, rotation=rot); return add(bpy.context.object, m)
def rock(loc, r, m=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=loc); o = bpy.context.object
    o.scale = (random.uniform(0.8, 1.3), random.uniform(0.8, 1.2), random.uniform(0.45, 0.7)); o.rotation_euler.z = random.uniform(0, 6)
    return add(o, m or PIERRE)

# repère : 1 case = 1 m ; jeu (gx, gy) -> Blender (gx, -gy) ; cases jouables 1..9 couvrent [1, 10]
C = 5.5  # centre du plateau (milieu de la case 5)
def P(gx, gy, z=0): return (gx, -gy, z)
ROAD = (5.0, 6.0)

# ---------- sol : une seule plaque peinte (sol.py) ----------
EXT = 15.0 if MODE == 'pc' else 11.4
bpy.ops.mesh.primitive_plane_add(size=1, location=P(C, C, 0)); g = bpy.context.object; g.scale = (EXT, EXT, 1)
SOL, nt, b = principled('sol', 0.95)
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(sys.argv[-4]); tex.interpolation = 'Cubic'
nt.links.new(tex.outputs['Color'], b.inputs['Base Color']); nt.links.new(tex.outputs['Alpha'], b.inputs['Alpha'])
add(g, SOL)
# touffes d'herbe : une seule maille, des centaines de copies
def au_pied_du_mur():
    # le long de l'intérieur du rempart, comme l'herbe qui pousse au pied de la palissade dessinée
    t = random.uniform(1.0, 10.0); d = random.uniform(1.0, 1.18); side = random.randrange(4)
    return [(t, d), (t, 11 - d), (d, t), (11 - d, t)][side]
def tuft_mesh(name, n, mat, h=0.13, blades=5, rb=0.018, ou=None):
    bm = bmesh.new()
    for i in range(n):
        gx, gy = ou() if ou else (random.uniform(1.05, 9.95), random.uniform(1.05, 9.95))
        if abs(gx - C) < 0.55 or abs(gy - C) < 0.55: continue
        bx, by, _ = P(gx, gy)
        s = random.uniform(0.6, 1.3)
        for j in range(blades):
            a = j / blades * 6.28 + random.uniform(-0.3, 0.3); lean = random.uniform(0.02, 0.05) * s * (1.6 if TERRAIN == 'pelouse' else 1)
            r = rb * s
            v1 = bm.verts.new((bx + math.cos(a + 1.6) * r, by + math.sin(a + 1.6) * r, 0))
            v2 = bm.verts.new((bx - math.cos(a + 1.6) * r, by - math.sin(a + 1.6) * r, 0))
            v3 = bm.verts.new((bx + math.cos(a) * lean * 2, by + math.sin(a) * lean * 2, h * s * random.uniform(0.7, 1.1)))
            bm.faces.new((v1, v2, v3))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
    return add(o, mat)
TUF = {'pelouse': ('#d4c434', '#56701e', 30), 'herbe': ('#86a33e', '#3f5a22', 110), 'desert': ('#ab7a52', '#6b5a2e', 90), 'ville': ('#6b5a2e', '#535252', 40), 'neige': ('#8a7a5e', '#5a4a3a', 35), 'brulee': ('#3a3530', '#602b22', 60)}[TERRAIN]
TOUFFE.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexc(TUF[0])
TOUFFE2.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexc(TUF[1])
if TERRAIN == 'pelouse':  # touffes jaunes en étoile, peu nombreuses mais bien visibles, comme le dessin d'Amine
    # touffe fournie = pied sombre + couronne claire au même endroit
    libre = [(random.uniform(1.1, 9.9), random.uniform(1.1, 9.9)) for i in range(30)]
    pied = [au_pied_du_mur() for i in range(80)]
    def suite(lst):
        it = iter(lst); return lambda: next(it)
    tuft_mesh('touffes2', 30, TOUFFE2, 0.07, 16, 0.03, suite(libre))
    tuft_mesh('touffes', 30, TOUFFE, 0.12, 26, 0.032, suite(libre))
    tuft_mesh('touffes4', 80, TOUFFE2, 0.07, 12, 0.03, suite(pied))
    tuft_mesh('touffes3', 80, TOUFFE, 0.11, 20, 0.032, suite(pied))
else:
    tuft_mesh('touffes', TUF[2], TOUFFE, 0.17); tuft_mesh('touffes2', TUF[2] * 2 // 3, TOUFFE2, 0.12)
for i in range(11 if TERRAIN == 'pelouse' else 18):  # bouquets de petites fleurs blanches
    gx, gy = random.uniform(1.2, 9.8), random.uniform(1.2, 9.8)
    if abs(gx - C) < 0.8 or abs(gy - C) < 0.8: continue
    for j in range(random.randint(3, 6)):
        fx, fy = gx + random.uniform(-0.16, 0.16), gy + random.uniform(-0.16, 0.16)
        bpy.ops.mesh.primitive_cylinder_add(vertices=5, radius=0.055, depth=0.01, location=P(fx, fy, 0.06)); add(bpy.context.object, FLEUR)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.02, depth=0.012, location=P(fx, fy, 0.067)); add(bpy.context.object, JAUNE)
for i in range(12 if TERRAIN == 'pelouse' else 22):
    gx, gy = random.uniform(1.15, 9.85), random.uniform(1.15, 9.85)
    if abs(gx - C) < 0.7 or abs(gy - C) < 0.7: continue
    rock(P(gx, gy, 0.02), random.uniform(0.03, 0.05), ROCHER)

# ---------- palissade (anneau des cases 0 et 10), ouverture sur les routes ----------
PAL = 0.6 if MODE == 'tel' else 0.55   # position du mur dans la case de l'anneau (0 = bord extérieur, 1 = bord des cases jouables)
H = 0.36
WT = 0.5 if MODE == 'tel' else 0.5
def wall_run(side, t0, t1):
    # palissade comme le dessin d'Amine : trois longues planches sombres posées en long, une lisse basse
    # côté intérieur avec ses petites plaques, un tuyau au pied, et de grosses brides d'acier rivetées
    def at(t, d=0.0):
        if side == 0: return (t, PAL + 0.08 - d)
        if side == 1: return (t, 11 - PAL + d)
        if side == 2: return (PAL - d, t)
        return (11 - PAL + d, t)
    def long_box(tc, d, L, w, z, h, m, rz=0.0):
        gx, gy = at(tc, d)
        sz = (L, w, h) if side < 2 else (w, L, h)
        return cube(P(gx, gy, z), sz, m, rot=(0, 0, rz), bevel=0.012)
    L = t1 - t0
    long_box((t0 + t1) / 2, 0.0, L, WT - 0.02, (H - 0.06) / 2, H - 0.06, FER2)  # âme sombre : pas de jour entre les planches
    # planches en tronçons de 1,2 à 2 m, joints décalés d'une rangée à l'autre
    for row, (d, hh) in enumerate(((0.15, H), (0.0, H + 0.04), (-0.15, H - 0.02))):
        t = t0 + (0.6 if row == 1 else 0.0) * random.random()
        start = t0
        while start < t1 - 0.05:
            seg = min(random.uniform(1.2, 2.0), t1 - start)
            long_box(start + seg / 2, d, seg - 0.02, 0.14, hh / 2, hh, (BOIS_X if side < 2 else BOIS_Y) if (row + int(start)) % 3 else (BOIS_X2 if side < 2 else BOIS_Y2),
                     random.uniform(-0.006, 0.006))
            start += seg
    # lisse basse côté intérieur + petites plaques boulonnées
    long_box((t0 + t1) / 2, -0.27, L, 0.08, 0.13, 0.26, BOIS_X2 if side < 2 else BOIS_Y2)
    k = 0.3
    while k < L - 0.1:
        gx, gy = at(t0 + k, -0.31)
        cube(P(gx, gy, 0.2), (0.07, 0.015, 0.1) if side < 2 else (0.015, 0.07, 0.1), FER, bevel=0.004)
        k += 0.55
    # tuyau au pied, côté intérieur
    gx, gy = at((t0 + t1) / 2, -0.33)
    cyl(P(gx, gy, 0.04), 0.025, L, FER2, rot=(0, math.pi / 2, 0) if side < 2 else (math.pi / 2, 0, 0), v=8)
    # brides d'acier : plaque en travers qui déborde vers l'extérieur, retour sur la face, deux rivets
    k = 0.9
    while k < L - 0.4:
        gx, gy = at(t0 + k, 0.06)
        cube(P(gx, gy, H + 0.07), (0.3, WT + 0.3, 0.06) if side < 2 else (WT + 0.3, 0.3, 0.06), ACIER, bevel=0.022)
        ox, oy = at(t0 + k, WT / 2 + 0.18)
        cube(P(ox, oy, H / 2 + 0.05), (0.3, 0.06, H + 0.12) if side < 2 else (0.06, 0.3, H + 0.12), ACIER, bevel=0.02)
        for d in (WT * 0.05, WT * 0.45):
            bx, by = at(t0 + k, d)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=0.04, location=P(bx, by, H + 0.1)); add(bpy.context.object, BOULON)
        k += 1.75
    # embouts d'acier au bord des ouvertures
    for tt in (t0 + 0.05, t1 - 0.05):
        gx, gy = at(tt, 0.0)
        cube(P(gx, gy, H / 2 + 0.03), (0.12, WT + 0.06, H + 0.06) if side < 2 else (WT + 0.06, 0.12, H + 0.06), ACIER, bevel=0.012)
LO, HI = (0.0 if MODE == 'tel' else 0.0), 11.0
for side in range(4):
    wall_run(side, PAL + WT / 2 + 0.06, ROAD[0] - 0.11)
    wall_run(side, ROAD[1] + 0.11, 11 - PAL - WT / 2 - 0.06)
# coins : gros bloc d'acier riveté et poutre d'acier en biais vers l'extérieur
for gx in (PAL, 11 - PAL):
    for gy in (PAL, 11 - PAL):
        cube(P(gx, gy, H / 2 + 0.06), (WT + 0.1, WT + 0.1, H + 0.12), ACIER, bevel=0.03)
        for (ox, oy) in ((0.2, 0.2), (-0.2, 0.2), (0.2, -0.2), (-0.2, -0.2)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=5, radius=0.045, location=P(gx + ox, gy + oy, H + 0.13)); add(bpy.context.object, BOULON)
        sx, sy = (-1 if gx < 5 else 1), (-1 if gy < 5 else 1)
        cube(P(gx + sx * 0.26, gy + sy * 0.26, H + 0.16), (0.62, 0.17, 0.06), ACIER, rot=(0, 0, -math.pi / 4 * sx * sy), bevel=0.015)
for side in range(4):
    for t in ROAD:
        gx, gy = {0: (t, PAL), 1: (t, 11 - PAL), 2: (PAL, t), 3: (11 - PAL, t)}[side]
        pass
ROUGE = ramp_noise('rouge', [(0, hexc('#460101')), (0.5, hexc('#520101')), (0.7, hexc('#602b22'))], 10)
for gx in (PAL, 11 - PAL):
    for gy in (PAL, 11 - PAL):
        pass
# coins intérieurs : sacs de sable et cailloux, comme le dessin d'Amine
for (gx, gy) in ((1.35, 1.35), (9.65, 1.35), (1.35, 9.65), (9.65, 9.65)):
    for j in range(3):
        if j == 0: rock(P(gx, gy, 0.06), 0.22, ROCHER)
        else: rock(P(gx + random.uniform(-0.25, 0.25), gy + random.uniform(-0.25, 0.25), 0.03), random.uniform(0.03, 0.05), ROCHER)

# ---------- PC : buissons autour et cadre d'acier ----------
if MODE == 'pc':
    for i in range(120):
        while True:
            gx, gy = random.uniform(-1.2, 12.2), random.uniform(-0.9, 12.0)
            if (gx < 0.05 or gx > 10.95 or gy < 0.05 or gy > 10.95) and not (ROAD[0] < gx < ROAD[1] or ROAD[0] < gy < ROAD[1]): break
        for j in range(3):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(0.2, 0.34),
                location=P(gx + random.uniform(-0.15, 0.15), gy + random.uniform(-0.15, 0.15), 0.12))
            o = bpy.context.object; o.scale.z = 0.75; add(o, BUISSON)
    # cadre d'acier : quatre poutres biseautées + rivets + équerres d'angle
    x0, x1, y0, y1 = -1.62, 12.62, -1.3, 12.42
    W = 0.42
    for (a, b, horiz, fixed) in ((x0, x1, True, y0), (x0, x1, True, y1), (y0, y1, False, x0), (y0, y1, False, x1)):
        m = (a + b) / 2
        if horiz: cube(P(m, fixed, 0.1), (b - a + W, W, 0.2), ACIER, bevel=0.05)
        else: cube(P(fixed, m, 0.1), (W, b - a + W, 0.2), ACIER, bevel=0.05)
        t = a + 0.5
        while t < b - 0.3:
            loc = P(t, fixed, 0.21) if horiz else P(fixed, t, 0.21)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=4, radius=0.05, location=loc); add(bpy.context.object, BOULON)
            t += 1.0
    for (gx, gy) in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        cube(P(gx, gy, 0.25), (0.7, 0.7, 0.1), FER, rot=(0, 0, math.pi / 4), bevel=0.03)

# ---------- maison (démonstration seulement) ----------
if BEAU:
    MUR = ramp_noise('murmaison', [(0, hexc('#6b5038')), (0.5, hexc('#7d5f43'))], 14)
    TOIT = ramp_noise('toit', [(0, hexc('#3c2a22')), (0.5, hexc('#55392b'))], 18)
    for i in range(7):
        cube(P(5.5, 5.12 + i * 0.13, 0.28), (0.84, 0.12, 0.56), MUR, bevel=0.01)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.72, depth=0.42, location=P(5.5, 5.5, 0.77), rotation=(0, 0, math.pi / 4)); add(bpy.context.object, TOIT)
    cube(P(5.5, 5.94, 0.2), (0.22, 0.03, 0.36), BOIS2)
    cube(P(5.2, 5.94, 0.36), (0.16, 0.02, 0.14), solid('vitre', hexc('#ffcf6a'), 0.3))
    # caisses et sacs de sable posés près de la maison
    for (x, y) in ((6.3, 6.4), (4.6, 4.6), (6.4, 4.5)):
        cube(P(x, y, 0.14), (0.28, 0.28, 0.28), BOIS2, rot=(0, 0, random.uniform(0, 1)), bevel=0.02)
# ---------- cisaillement (vue du jeu) ----------
SH = Matrix(((1, 0, 0, 0), (0, 1, 0 if BEAU else SHEAR, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
bpy.context.view_layer.update()
for o in objs:
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers):
        o.select_set(True); bpy.ops.object.modifier_apply(modifier=md.name); o.select_set(False)
    o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
    o.data.transform(SH)

# ---------- lumière : soleil haut à gauche (comme le jeu), ciel doux ----------
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(16), math.radians(-10), math.radians(-35)))
sun = bpy.context.object.data; sun.energy = 1.9; sun.angle = math.radians(6); sun.color = (1, 0.96, 0.88)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True
bg = S.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.55, 0.62, 0.75, 1); bg.inputs['Strength'].default_value = 0.6

# ---------- rendu calé sur la grille de l'image actuelle ----------
# tel : plateau-mur.webp, cases 120,2 × 116,1 px à partir de (88, 104) ; pc : plateau-herbe.webp, cases 87,2 × 90,4 px à partir de (235, 214)
cw, ch, x0p, y0p = (120.2, 116.1, 88, 104) if MODE == 'tel' else (87.2, 90.4, 235, 214)
gx0, gx1 = 1 - x0p / cw, 1 + (1254 - x0p) / cw
gy0, gy1 = 1 - y0p / ch, 1 + (1254 - y0p) / ch
PXM = 128  # pixels par mètre au rendu, avant remise à 1254 × 1254
S.render.resolution_x = round((gx1 - gx0) * PXM); S.render.resolution_y = round((gy1 - gy0) * PXM)
bpy.ops.object.camera_add(location=((gx0 + gx1) / 2, -(gy0 + gy1) / 2, 30), rotation=(0, 0, 0))
cam = bpy.context.object; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(gx1 - gx0, gy1 - gy0); cam.data.clip_end = 100
S.camera = cam
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = int(sys.argv[-3]) if sys.argv[-3].isdigit() else 32
S.cycles.use_denoising = True; S.cycles.max_bounces = 4
S.render.film_transparent = (MODE == 'tel')
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'
# encre : contour noir (Freestyle) comme les personnages
S.render.use_freestyle = True; S.render.line_thickness_mode = 'ABSOLUTE'; S.render.line_thickness = 2.2
ls = S.view_layers[0].freestyle_settings.linesets[0]
ls.select_by_collection = True; ls.collection = ENCRE; ls.select_by_visibility = True; ls.select_silhouette = True; ls.select_border = True; ls.select_crease = False
ls.linestyle = ls.linestyle or bpy.data.linestyles.new('encre'); ls.linestyle.color = (0.04, 0.03, 0.03); ls.linestyle.thickness = 2.2
if os.environ.get('MASQUE'):
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name not in ENCRE.all_objects: o.hide_render = True
    for o in list(ENCRE.all_objects):
        if o.data.materials and o.data.materials[0].name in ('pierre', 'rocher'): o.hide_render = True
    S.cycles.samples = 1; S.cycles.use_denoising = False; S.render.use_freestyle = False; S.render.film_transparent = True
S.render.filepath = OUT
if BEAU:
    S.render.resolution_x, S.render.resolution_y = 1200, 760
    cam.data.type = 'PERSP'; cam.data.lens = 34
    cam.location = (14.6, -15.2, 8.6); cam.rotation_euler = (math.radians(62), 0, math.radians(43))
    S.render.film_transparent = False
    if NUIT:
        sun.energy = 0.25; sun.color = (0.55, 0.65, 1.0); bg.inputs['Strength'].default_value = 0.08; bg.inputs['Color'].default_value = (0.15, 0.2, 0.4, 1)
        for (x, y, z, e, c) in ((5.5, 6.2, 0.5, 60, (1, 0.6, 0.25)), (5.2, 6.0, 0.36, 15, (1, 0.75, 0.35)), (3.2, 7.8, 0.3, 35, (1, 0.35, 0.1))):
            bpy.ops.object.light_add(type='POINT', location=P(x, y, z)); L = bpy.context.object.data; L.energy = e; L.color = c; L.shadow_soft_size = 0.1
bpy.ops.render.render(write_still=True)
