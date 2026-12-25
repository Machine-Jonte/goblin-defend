"""The sculpt itself, caught mid-run on a forest floor. Cycles.

blender -b out/rigged.blend --python beauty.py -- out.png width height samples [phase]
"""
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
a = sys.argv[sys.argv.index("--") + 1:]
NAME, RW, RH, SPP = a[0], int(a[1]), int(a[2]), int(a[3])
PHASE = float(a[4]) if len(a) > 4 else .40
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
s = bpy.context.scene
random.seed(4)
V = Vector
srgb = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)) + (1,)

# ---- the goblin ----
bpy.data.collections["low"].hide_render = True
bpy.data.collections["high"].hide_render = False
rig = bpy.data.objects["rig"]
for t in rig.animation_data.nla_tracks:
    t.mute = True
act = bpy.data.actions["Walk"]
rig.animation_data.action = act
f = act.frame_range[1] * PHASE
s.frame_set(int(f), subframe=f % 1)
for o in bpy.data.collections["high"].objects:
    t = o.data.materials[0].node_tree
    b = t.nodes["Principled BSDF"]
    t.links.new(b.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
    fine = t.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = {"skin": 95, "cap": 130, "eyes": 1}.get(o.name, 160)
    fine.inputs["Detail"].default_value = 5
    geo = t.nodes.new("ShaderNodeTexCoord")
    t.links.new(geo.outputs["Object"], fine.inputs["Vector"])
    bump = t.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0 if o.name == "eyes" else .30
    bump.inputs["Distance"].default_value = .004
    t.links.new(fine.outputs[0], bump.inputs["Height"])
    t.links.new(bump.outputs[0], b.inputs["Normal"])
    if o.name == "skin":
        b.inputs["Subsurface Weight"].default_value = .32
        b.inputs["Subsurface Radius"].default_value = (1, .55, .2)
        b.inputs["Subsurface Scale"].default_value = .022
        b.inputs["Coat Weight"].default_value = .12
        b.inputs["Coat Roughness"].default_value = .38
    if o.name == "eyes":
        b.inputs["Coat Weight"].default_value = 1
        b.inputs["Coat Roughness"].default_value = .03
    if o.name == "horn":
        b.inputs["Coat Weight"].default_value = .4


def material(name, col, rough=.9, second=None, scale=8, bump=0, trans=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(col)
    b.inputs["Roughness"].default_value = rough
    if trans:
        b.inputs["Subsurface Weight"].default_value = trans
        b.inputs["Subsurface Radius"].default_value = (.6, 1, .2)
        b.inputs["Subsurface Scale"].default_value = .03
    if second is not None or bump:
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 8
        c = t.nodes.new("ShaderNodeTexCoord")
        t.links.new(c.outputs["Object"], n.inputs["Vector"])
        if second is not None:
            r = t.nodes.new("ShaderNodeValToRGB")
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .40, .60
            r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = srgb(col), srgb(second)
            t.links.new(n.outputs[0], r.inputs[0])
            t.links.new(r.outputs[0], b.inputs["Base Color"])
        if bump:
            k = t.nodes.new("ShaderNodeBump")
            k.inputs["Strength"].default_value = .8
            k.inputs["Distance"].default_value = bump
            t.links.new(n.outputs[0], k.inputs["Height"])
            t.links.new(k.outputs[0], b.inputs["Normal"])
    return m


def obj(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if smooth:
        me.shade_smooth()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    s.collection.objects.link(o)
    return o


def put(o, at, turn=0, size=1, tilt=(0, 0)):
    c = bpy.data.objects.new(o.name, o.data)
    c.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt[0], 4, "X") @ Matrix.Rotation(tilt[1], 4, "Y") @ Matrix.Scale(size, 4)
    s.collection.objects.link(c)
    return c


# ---- the ground: a trodden path through moss ----
def height(x, y):
    path = math.exp(-((x - .12 * math.sin(y * 1.3)) / .62) ** 2)
    return (noise.fractal(V((x * .9, y * .9, 3)), 1, 2, 4) * .10 + noise.fractal(V((x * 5, y * 5, 1)), 1, 2, 4) * .018) * (1 - .85 * path) + (1 - path) * .085 - .005 + max(0, y - 2.2) * .10


N = 420
xs, ys = np.linspace(-5, 5, N), np.linspace(-3, 9, N)
earth = material("earth", 0x4a3421, .95, 0x33251a, 7, .02)
g = obj("ground", [(x, y, height(x, y)) for y in ys for x in xs], [(j * N + i, j * N + i + 1, (j + 1) * N + i + 1, (j + 1) * N + i) for j in range(N - 1) for i in range(N - 1)], earth)
# moss where nobody walks, mixed in per point so the edge is soft
def mossy(x, y):
    d = abs(x - .12 * math.sin(y * 1.3)) + .20 * noise.noise(V((x * 3, y * 3, 0))) + .12 * noise.noise(V((x * 11, y * 11, 5))) + .06 * noise.noise(V((x * 30, y * 30, 9)))
    return min(1, max(0, (d - .44) / .16))


at_ = g.data.attributes.new("mossy", "FLOAT", "POINT")
at_.data.foreach_set("value", [mossy(v.co.x, v.co.y) for v in g.data.vertices])
t = earth.node_tree
ramp = next(n for n in t.nodes if n.type == "VALTORGB")
green = t.nodes.new("ShaderNodeValToRGB")
green.color_ramp.elements[0].position, green.color_ramp.elements[1].position = .35, .65
green.color_ramp.elements[0].color, green.color_ramp.elements[1].color = srgb(0x34501a), srgb(0x5d7a26)
fine = t.nodes.new("ShaderNodeTexNoise")
fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 60, 8
co_ = t.nodes.new("ShaderNodeTexCoord")
t.links.new(co_.outputs["Object"], fine.inputs["Vector"])
t.links.new(fine.outputs[0], green.inputs[0])
fac, mix = t.nodes.new("ShaderNodeAttribute"), t.nodes.new("ShaderNodeMix")
fac.attribute_name, mix.data_type = "mossy", "RGBA"
t.links.new(fac.outputs["Fac"], mix.inputs["Factor"])
t.links.new(ramp.outputs[0], mix.inputs["A"]), t.links.new(green.outputs[0], mix.inputs["B"])
t.links.new(mix.outputs["Result"], t.nodes["Principled BSDF"].inputs["Base Color"])
grit = t.nodes.new("ShaderNodeBump")
grit.inputs["Strength"].default_value, grit.inputs["Distance"].default_value = .9, .012
t.links.new(fine.outputs[0], grit.inputs["Height"])
old = next(n for n in t.nodes if n.type == "BUMP" and n != grit)
t.links.new(old.outputs[0], grit.inputs["Normal"])
t.links.new(grit.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])


def on(x, y, up=0):
    return V((x, y, height(x, y) + up))


off = lambda x, y: abs(x - .12 * math.sin(y * 1.3))
# grass and moss tufts
def blade(h, w, bend):
    v, f_ = [], []
    for i in range(6):
        t = i / 5
        c = V((0, bend * t * t, h * t))
        k = w * (1 - t) ** .7
        v += [c - V((k, 0, 0)), c + V((k, 0, 0))]
        if i:
            f_.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    return v, f_


def tuft(n, h, w, spread):
    v, f_ = [], []
    for _ in range(n):
        q, e = blade(h * random.uniform(.5, 1.1), w, h * random.uniform(.2, .8))
        m = Matrix.Translation((random.gauss(0, spread), random.gauss(0, spread), 0)) @ Matrix.Rotation(random.uniform(0, 6.3), 4, "Z")
        f_ += [tuple(len(v) + i for i in k) for k in e]
        v += [m @ p for p in q]
    return v, f_


greens = [material("g%d" % i, c, .7, trans=.3) for i, c in enumerate((0x4f7a24, 0x6c9430, 0x3c6426, 0x88a03a))]
tufts = [obj("tuft", *tuft(16, .16, .0045, .03), m) for m in greens]
short = [obj("short", *tuft(26, .045, .0035, .035), m) for m in greens]


# ferns
def fern(n, L):
    v, f_ = [], []
    for k in range(n):
        a_ = k * 2 * math.pi / n + random.uniform(-.25, .25)
        l = L * random.uniform(.75, 1.1)
        rise = random.uniform(.7, 1.0)
        spine = lambda t: V((l * t * (.55 + .3 * t), 0, l * rise * (t - .62 * t * t)))
        R = Matrix.Rotation(a_, 4, "Z")
        for i in range(2, 22):
            t = i / 22
            c, d = spine(t), (spine(t + .02) - spine(t - .02)).normalized()
            w = l * .20 * math.sin(math.pi * min(1, t * 1.02) ** .75) + .004
            for side in (1, -1):
                tip = c + V((0, side * w, 0)) + d * w * .45 + V((0, 0, -w * .28))
                b0, b1 = c - d * l * .019, c + d * l * .019
                mid = (c + tip) / 2 + V((0, 0, w * .07))
                q = [b0, mid - d * l * .017, tip, mid + d * l * .017, b1]
                f_.append(tuple(range(len(v), len(v) + 5)) if side == 1 else tuple(reversed(range(len(v), len(v) + 5))))
                v += [R @ p for p in q]
        for i in range(12):
            t0, t1 = i / 12, (i + 1) / 12
            r0, r1 = .004 * (1 - t0) + .001, .004 * (1 - t1) + .001
            q = [spine(t0) + V((0, r0, 0)), spine(t0) - V((0, r0, 0)), spine(t1) - V((0, r1, 0)), spine(t1) + V((0, r1, 0))]
            f_.append(tuple(range(len(v), len(v) + 4)))
            v += [R @ p for p in q]
    return v, f_


ferns = [obj("fern", *fern(random.randint(7, 10), random.uniform(.55, .75)), greens[i % 3]) for i in range(4)]


def lump(name, mat, rough_, seed, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub)
    o = bpy.context.object
    o.name = name
    for v in o.data.vertices:
        v.co *= 1 + rough_ * noise.fractal(v.co * 1.3 + V((seed, 0, 0)), 1, 2, 5)
    o.data.shade_smooth()
    o.data.materials.append(mat)
    return o


stone = material("stone", 0x6a6a60, .85, 0x4a5030, 3, .05)
stones = [lump("stone", stone, .35, i * 7) for i in range(3)]
for i in range(420):
    x, y = random.uniform(-2.2, 2.2), random.uniform(-1.6, 4)
    if off(x, y) < .75 and random.random() < .85 or off(x, y) >= .75 and random.random() < .5:
        k = random.uniform(.004, .009) if i % 6 else random.uniform(.01, .024)
        if math.hypot(x, y) > .3:
            put(random.choice(stones), on(x, y, k * .3), random.uniform(0, 6), k)
for x, y, k in ((-1.15, .9, .26), (1.25, 1.7, .36), (-1.7, 2.6, .5), (1.0, -.45, .10), (-.88, -.35, .085)):
    put(random.choice(stones), on(x, y, k * .3), random.uniform(0, 6), k)

for i in range(5200):
    x, y = random.uniform(-3.6, 3.6), random.uniform(-1.9, 6)
    d = off(x, y)
    if d < .5 + random.uniform(-.1, .25):
        continue
    tall = random.random() < .38
    put(random.choice(tufts if tall else short), on(x, y, -.004), random.uniform(0, 6.3), random.uniform(.6, 1.25))
for x, y, k in ((-1.05, .35, .9), (1.12, .55, .95), (-1.5, 1.4, 1.2), (1.75, 1.0, 1.2), (-.95, 2.3, 1.1), (1.15, 2.9, 1.2), (-2.1, .4, 1.2), (2.2, 2.2, 1.4), (-2.3, 3.2, 1.6), (.95, 4.2, 1.3), (-1.3, 4.4, 1.5), (2.6, .2, 1.1), (-1.32, -.85, .62), (1.38, -.8, .6)):
    put(random.choice(ferns), on(x, y, -.02), random.uniform(0, 6), k)

# dry leaves
def leaf():
    v = []
    for i in range(7):
        t = i / 6
        w = .5 * math.sin(math.pi * t) ** .8 * .55
        v += [V((-w, t - .5, .18 * t * t + .12 * w)), V((0, t - .5, .18 * t * t)), V((w, t - .5, .18 * t * t + .12 * w))]
    return v, [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(6) for j in range(2)]


leaves = [obj("leaf", *leaf(), material("leaf%d" % i, c, .8, trans=.2)) for i, c in enumerate((0x9a5a22, 0x7a4a20, 0xb8862c))]
for i in range(150):
    x, y = random.uniform(-1.6, 1.6), random.uniform(-1.7, 4)
    if math.hypot(x, y) > .25:
        put(random.choice(leaves), on(x, y, .010), random.uniform(0, 6.3), random.uniform(.03, .065), (random.uniform(-.3, .3), random.uniform(-.4, .4)))


# trunks and a fallen log
def trunk(points, radii, mat, n=40, k=90, seed=0):
    v, f_ = [], []
    pts = [V(p) for p in points]
    for i in range(k):
        t = i / (k - 1) * (len(pts) - 1)
        j = min(int(t), len(pts) - 2)
        u = t - j
        c, r = pts[j].lerp(pts[j + 1], u), radii[j] + (radii[j + 1] - radii[j]) * u
        d = (pts[j + 1] - pts[j]).normalized()
        e1 = d.orthogonal().normalized() if abs(d.z) < .9 else V((1, 0, 0))
        e2 = d.cross(e1)
        for m in range(n):
            a_ = m / n * 2 * math.pi
            q = e1 * math.cos(a_) + e2 * math.sin(a_)
            bark = abs(noise.noise(V((a_ * 3.2 + seed, i * .05, 0)))) * .22 + noise.noise(V((a_ * 1.2, i * .06, seed))) * .16
            v.append(c + q * r * (.92 + bark))
    for i in range(k - 1):
        for m in range(n):
            f_.append((i * n + m, i * n + (m + 1) % n, (i + 1) * n + (m + 1) % n, (i + 1) * n + m))
    f_ += [tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))]
    return obj("trunk", v, f_, mat)


bark = material("bark", 0x3d2b1d, .95, 0x4b4a26, 5, .04)
for i, (x, y, r) in enumerate(((-1.75, 3.4, .30), (1.55, 3.9, .26), (-.55, 6.2, .30), (2.9, 4.8, .42), (-3.3, 4.6, .45), (.75, 7.4, .34), (-1.9, 7.2, .3), (2.0, 7.0, .3), (-2.6, 1.8, .34))):
    z = height(x, y)
    trunk([(x, y, z - .1), (x + .02, y, z + .25), (x + .06, y, z + 1.4), (x + .10, y + .1, 6.5)], [r * 1.7, r * 1.08, r * .92, r * .75], bark, seed=i * 5)
trunk([(-2.2, 1.75, .26), (-1.2, 1.62, .27), (-.72, 1.55, .25)], [.20, .19, .17], bark, seed=77)
# mushrooms
capm = material("cap_", 0xb03a22, .35)
stem = material("stem", 0xe2d4b4, .7, trans=.3)
dots = material("dots", 0xf2e6cc, .8)
def lathe(prof, mat, n=28):
    v = [V((r * math.cos(k / n * 2 * math.pi), r * math.sin(k / n * 2 * math.pi), z)) for r, z in prof for k in range(n)]
    return obj("lathe", v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)], mat)


capo = lathe([(.001, 1.32), (.18, 1.30), (.36, 1.2), (.48, 1.05), (.52, .92), (.48, .88), (.1, .95)], capm)
stemo = lathe([(.15, 0), (.12, .2), (.09, .6), (.10, .97)], stem)
for x, y, k in ((-.80, .12, .13), (-.90, .22, .09), (-.73, .24, .065), (.86, .10, .10), (.95, .20, .07), (-.62, 1.42, .10)):
    tl = (random.uniform(-.15, .15), random.uniform(-.15, .15))
    put(capo, on(x, y), 0, k, tl), put(stemo, on(x, y), 0, k, tl)
    for _ in range(9):
        a_, r = random.uniform(0, 6.3), random.uniform(.08, .44)
        z = 1.32 - .95 * r * r * 1.35
        d_ = put(stones[0], (0, 0, 0))
        d_.data = d_.data.copy()
        d_.data.materials[0] = dots
        d_.matrix_world = Matrix.Translation(on(x, y)) @ Matrix.Rotation(tl[0], 4, "X") @ Matrix.Rotation(tl[1], 4, "Y") @ Matrix.Scale(k, 4) @ Matrix.Translation((r * math.cos(a_), r * math.sin(a_), z)) @ Matrix.Scale(random.uniform(.025, .05), 4)
for o in tufts + short + ferns + stones + leaves + [capo, stemo]:
    o.hide_render = True

# ---- light: a low warm sun through the trees, cool shade, a glow behind ----
w = bpy.data.worlds.new("w")
s.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.26, .42, .46, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .42


def area(at, to, size, power, col):
    l = bpy.data.lights.new("a", "AREA")
    l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new("a", l)
    o.location = at
    o.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    return o


area((2.0, -2.3, 2.7), (0, 0, .75), .9, 135, (1, .86, .66))          # key
area((-2.6, -1.6, 1.3), (0, 0, .7), 2.2, 26, (.62, .82, 1))            # fill
area((-1.7, 2.3, 2.3), (0, 0, .85), .6, 150, (1, .62, .28))           # rim, left
area((1.9, 2.2, 1.9), (0, 0, .8), .7, 95, (.72, 1, .62))              # rim, right
area((0, 8.5, 4.5), (0, 3, .4), 4, 900, (1, .82, .5))                   # the clearing
# mist
m = bpy.data.materials.new("mist")
m.use_nodes = True
t = m.node_tree
t.nodes.remove(t.nodes["Principled BSDF"])
vs = t.nodes.new("ShaderNodeVolumeScatter")
vs.inputs["Density"].default_value = .042
vs.inputs["Color"].default_value = (.85, .95, .85, 1)
t.links.new(vs.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs["Volume"])
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 5.2, 2.4))
bpy.context.object.scale = (14, 8.4, 6)
bpy.context.object.data.materials.append(m)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
s.collection.objects.link(cam)
s.camera = cam
eye, at = V((.42, -3.45, .80)), V((.02, -.02, .665))
cam.location = eye
cam.rotation_euler = (at - eye).to_track_quat("-Z", "Y").to_euler()
cam.data.sensor_fit = "VERTICAL"
cam.data.angle = math.radians(26)
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = (V((.0, -.24, 1.0)) - eye).length
cam.data.dof.aperture_fstop = 1.6

s.render.engine = "CYCLES"
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "METAL"
p.get_devices()
for d in p.devices:
    d.use = d.type == "METAL"
s.cycles.device = "GPU"
s.cycles.samples = SPP
s.cycles.use_denoising = True
s.cycles.volume_bounces = 0
s.cycles.sample_clamp_indirect = 6
s.render.resolution_x, s.render.resolution_y = RW, RH
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.view_settings.exposure = .25
s.render.filepath = os.path.join(OUT, NAME)
bpy.ops.render.render(write_still=True)
print("rendered", s.render.filepath)
