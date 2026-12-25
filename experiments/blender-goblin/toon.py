"""The same goblin, drawn the way a cel-shaded cartoon would: big head, big eyes, few bold shapes.

blender -b --python toon.py
Flat colours on the corners, no textures. Writes out/toon_low.blend for rig.py.
Colour alpha says how thick the ink line round a piece is: 1 full, 0 none (what is drawn on the face).
"""
import bpy, bmesh, copy, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from sdf import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
VOX = .005
began = time.time()


def P(x, f, z):  # to the left, to the front, up
    return (x, -f, z)


def rgb(h):
    c = np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255
    return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)


GREEN, LIGHT, DARK, PINK = 0x86cc45, 0xc6e86c, 0x2f6f33, 0xf49a68
LEATHER, BROWN, UMBER = 0xbf6c2b, 0x7f4826, 0x573017
RED, CREAM, BONE, STRAW = 0xe5432e, 0xffe9bd, 0xf6ecd2, 0xe0bd7c

SH, EL, WR = np.array([.105, 0, .505]), np.array([.205, -.012, .425]), np.array([.292, .03, .335])
HIP, KNEE, ANKLE = np.array([.066, 0, .30]), np.array([.086, .022, .185]), np.array([.092, -.012, .075])
d_ = unit(WR - EL)
w_ = unit(np.array([0, 1, 0]) - d_ * d_[1])
n_ = np.cross(d_, w_)
if n_[0] > 0:
    n_ = -n_
hand = lambda d, w, n: WR + d_ * d + w_ * w + n_ * n
flip = lambda pts, s: [P(s * q[0], q[1], q[2]) for q in pts]
new = lambda lo=(-.75, -.6, -.02), hi=(.75, .7, 1.35): Clay(lo, hi, VOX)


# ================= shapes =================
def body():
    t = new((-.3, -.3, .2), (.3, .3, .65))
    t.add(ball(P(0, .015, .395), (.128, .118, .115)))
    t.add(ball(P(0, 0, .49), (.105, .085, .09)), .08)
    return t


def skin():
    c = new()
    c.add(ball(P(0, .015, .395), (.128, .118, .115)))
    c.add(ball(P(0, 0, .49), (.105, .085, .09)), .08)
    c.add(cone(P(0, 0, .5), P(0, .01, .62), .06, .07), .03)
    for s in (1, -1):
        c.add(tube(flip([SH * [.6, 1, 1], SH, EL, WR], s), [.05, .046, .036, .040]), .03)
        c.add(tube(flip([HIP, KNEE, ANKLE], s), [.062, .046, .044]), .03)
        # a big flat foot with three fat toes
        c.add(cone(P(s * .094, -.03, .05), P(s * .112, .10, .042), .046, .052), .03)
        for x, f in ((-.042, .145), (.004, .168), (.048, .142)):
            c.add(ball(P(s * (.112 + x), f, .032), (.030, .040, .031)), .014)
        # a mitten of a hand
        c.add(ball(flip([hand(.045, 0, .004)], s)[0], .050), .025)
        for w in (-.040, 0, .040):
            f = [hand(.06, w, .0), hand(.112, w * 1.35, .004), hand(.142, w * 1.45, .030)] if s > 0 else [hand(.06, w, 0), hand(.116, w, .016), hand(.112, w, .058), hand(.082, w, .07)]
            c.add(tube(flip(f, s), [.024, .024, .021] if s > 0 else [.026, .025, .023, .02]), .003)
        t = [hand(.01, .03, .004), hand(.045, .078, .020), hand(.076, .092, .040)] if s > 0 else [hand(.01, .03, .01), hand(.045, .056, .05), hand(.085, .03, .085)]
        c.add(tube(flip(t, s), [.026, .024, .020]), .012)
    # the head, wider than the body
    h = new()
    h.add(ball(P(0, .01, .82), (.240, .220, .205)))
    h.add(ball(P(0, .055, .70), (.205, .165, .115)), .09)
    h.both("add", ball(P(.135, .12, .70), (.075, .075, .062)), .05)
    h.add(tube([P(0, .19, .775), P(0, .29, .785), P(0, .372, .754), P(0, .418, .69)], [.044, .056, .053, .027], 8), .035)
    for s in (1, -1):
        ax = P(0, .74, .67)
        h.add(tube([P(s * .19, .02, .80), P(s * .32, -.01, .862), P(s * .47, -.055, .93), P(s * .625, -.12, .985)], [.050, .098, .074, .004], 8, flat=(ax, .30)), .03)
    c.add((h.sample, h.lo, h.lo + h.n * h.v), .02)
    return c


RIM = lambda f: .905 + .20 * f                              # the cap sits back on the head
CR = (.268, .252, .225)


def cap():
    c = new()
    c.add(ball(P(0, -.005, .865), CR))
    c.add(tube([P(0, -.05, 1.0), P(.01, -.17, 1.09), P(.03, -.31, 1.09), P(.06, -.44, .99), P(.075, -.50, .85)], [.15, .125, .092, .062, .030], 8), .06)
    c.cut(func(lambda p: p[2] - (.905 - .20 * p[1]), (-1, -1, 0), (1, .30, 1.1)))
    # two bold folds where the tail bends
    for a, b, d in (((.0, -.26, 1.21), (.0, -.27, .98), .16), ((.05, -.41, 1.13), (.03, -.36, .95), .12)):
        c.cut(torus(P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), d * .78, .012, rot(90 - 20, 0, 0)), .03)
    return c


def rim_point(a, k=1.0):
    f = 0
    for _ in range(12):
        z = RIM(f)
        r = math.sqrt(max(0, 1 - ((z - .865) / CR[2]) ** 2))
        f = -.005 + CR[1] * r * math.sin(a) * k
    return P(CR[0] * r * math.cos(a) * k, f, z)


def rim():
    c = new((-.4, -.4, .7), (.4, .4, 1.1))
    pts = [rim_point(i / 24 * 2 * math.pi) for i in range(25)]
    return c.add(tube(pts, .034, 3))


def stitches():
    c = new((-.4, -.4, .7), (.4, .4, 1.15))
    for i in range(10):
        a = (i + .5) / 10 * 2 * math.pi
        o, up = np.array(rim_point(a, 1.0)), np.array([0, 0, 1.])
        out = unit(np.array([o[0], o[1], 0]))
        c.add(tube([o + out * .036 - up * .018, o + out * .040 + up * .006, o + out * .016 + up * .040, o - out * .012 + up * .062], [.011, .013, .013, .011]))
    return c


def acorn():
    c = new((-.2, .3, .6), (.3, .7, 1.0))
    c.add(ball(P(.08, -.51, .795), (.036, .036, .044)))
    return c.add(cone(P(.08, -.51, .75), P(.08, -.51, .742), .012, .006), .02)


def acorn_cup():
    c = new((-.2, .3, .6), (.3, .7, 1.0))
    return c.add(ball(P(.079, -.508, .825), (.047, .047, .030)))


def scarf():
    c = new((-.4, -.4, .4), (.4, .4, .8))
    c.add(torus(P(0, .012, .575), .118, .046, rot(-8, 0, 0), (1.05, .95)))
    c.add(torus(P(0, .02, .535), .112, .036, rot(-10, 6, 0), (1.05, .98)), .012)
    return c.add(ball(P(.075, -.12, .575), (.045, .04, .042)), .01)


TAILS = [((.075, -.13, .575), (.09, -.26, .60), (.10, -.40, .585), (.115, -.56, .60)), ((.09, -.125, .56), (.145, -.22, .555), (.19, -.33, .54), (.23, -.43, .55))]


def tails():
    c = new((-.3, 0, .4), (.5, .7, .8))
    for (pts, r) in zip(TAILS, ([.030, .052, .066, .072], [.028, .046, .056, .060])):
        c.add(tube([P(*q) for q in pts], r, 8, flat=((.25, 0, 1), .20)), .0)
        e, b = np.array(pts[-1]), np.array(pts[-2])
        d = unit(e - b)
        c.cut(ball(P(*(e + d * r[-1] * 1.0)), (r[-1] * .62, r[-1] * .95, .09)), .006)
    return c


def skirt():
    c = new((-.35, -.35, .1), (.35, .35, .5))

    def f(p):
        a = np.arctan2(p[0], -p[1])
        z = p[2]
        r = np.sqrt(p[0] ** 2 + ((p[1] + .008) / .93) ** 2) - (.128 + np.maximum(.37 - z, 0) * .42)
        saw = np.abs(((a / (2 * np.pi) * 7) % 1) - .5) * 2
        return smax(smax(np.abs(r) - F(.013), z - F(.375), F(.01)), (F(.205) + F(.065) * saw - z) * F(.75), F(.012))
    return c.add(func(f, (-.3, -.3, .15), (.3, .3, .42)))


def flap():
    c = new((-.2, -.35, .05), (.2, 0, .5))

    def f(p):
        t = np.clip((.375 - p[2]) / .26, 0, 1.2)
        w = np.abs(p[0]) - (.056 + .022 * t)
        d = np.abs(p[1] + .142 + .055 * t) - F(.012)
        low = .118 + .040 * (1 - np.abs(np.abs(p[0]) - .038) / .038)
        return smax(smax(w, d, F(.012)), smax(p[2] - F(.385), (p[2] * -1 + F(.27) - low) * F(.7), F(.01)), F(.008))
    return c.add(func(f, (-.12, -.26, .08), (.12, -.10, .40)))


def belt():
    c = new((-.3, -.3, .2), (.3, .3, .5))
    c.add(torus(P(0, .008, .372), .134, .024, None, (1, .94)))
    c.add(ball(P(-.075, .135, .37), .036), .008)
    for x in (-.100, -.060):
        c.add(tube([P(-.078, .15, .36), P(x, .172, .315), P(x - .002, .178, .262)], [.017, .018, .022]), .006)
    return c


SN = unit((.80, 0, .60))
SC = float(SN @ np.array(P(0, 0, .455)))


def strap(t):
    c = new((-.3, -.3, .2), (.3, .3, .65))
    return c.add(func(lambda p: smax(t.sample(p) - F(.016), np.abs(dot(p, SN.astype(F)) - F(SC)) - F(.026), F(.008)), (-.2, -.2, .3), (.2, .2, .6)))


def pouch():
    c = new((-.0, -.2, .15), (.35, .25, .5))
    return c.add(box(P(.178, -.03, .315), (.040, .062, .052), .024, rot(0, -8, 12)))


def pouch_flap():
    c = new((-.0, -.2, .15), (.35, .25, .5))
    return c.add(box(P(.182, -.03, .343), (.050, .070, .030), .022, rot(0, -8, 12)))


def button():
    c = new((-.3, -.3, .15), (.35, .25, .6))
    c.add(ball(P(.235, -.02, .325), .016))
    return c.add(ball(P(-.018, .112, .47), (.026, .022, .026)))


def bands(which):
    c = new((-.45, -.3, 0), (.45, .3, .6))
    for s in (1, -1):
        if which == "arm":
            a, b, r = EL + (WR - EL) * .42, EL + (WR - EL) * .98, .054
        else:
            a, b, r = KNEE + (ANKLE - KNEE) * .28, KNEE + (ANKLE - KNEE) * .86, .057
        a, b = flip([a, b], s)
        k = unit(np.array(b) - np.array(a))
        shape = cone(a, b, r * .96, r)
        m, h = (np.array(a) + np.array(b)) / 2, np.linalg.norm(np.array(b) - np.array(a)) / 2
        c.add(func(lambda p, shape=shape, k=k.astype(F), m=m, h=h: smax(shape[0](p), np.abs(dot(sub(p, m), k)) - F(h), F(.022)), shape[1], shape[2]))
    return c


def claws():
    c = new((-.45, -.35, -.02), (.45, .3, .5))
    for s in (1, -1):
        for x, f in ((-.042, .145), (.004, .168), (.048, .142)):
            c.add(cone(P(s * (.112 + x), f + .024, .038), P(s * (.112 + x * 1.1), f + .062, .018), .019, .005))
    return c


def rings():
    c = new((-.6, -.2, .7), (.6, .3, 1.0))
    return c.both("add", torus(P(.395, -.015, .786), .044, .0135, rot(90, 0, 18)))


def blade():
    c = new((-.6, -.7, .0), (.0, .1, .6))
    pts = [hand(.092, .045, .036), hand(.090, .13, .036), hand(.075, .24, .036), hand(.045, .345, .036), hand(.0, .425, .036)]
    ax = P(-n_[0], n_[1], n_[2])
    c.add(tube(flip(pts, -1), [.034, .052, .062, .050, .004], 10, flat=(ax, .30)))
    for w, d, r in ((.17, .152, .020), (.255, .148, .017)):
        c.cut(cone(*[flip([hand(d, w, n)], -1)[0] for n in (-.05, .12)], r, r), .004)
    return c


def grip():
    c = new((-.6, -.4, .0), (.0, .2, .6))
    c.add(cone(*flip([hand(.092, -.085, .036), hand(.092, .055, .036)], -1), .021, .021))
    c.add(ball(flip([hand(.092, -.09, .036)], -1)[0], .031), .006)
    return c.add(ball(flip([hand(.092, .058, .036)], -1)[0], .036), .006)


def brows():
    c = new((-.3, -.35, .75), (.3, .1, 1.0))
    return c.both("add", tube([P(.030, .238, .842), P(.085, .238, .880), P(.150, .205, .912), P(.215, .125, .915)], [.019, .027, .024, .008], 8))


# ================= to low meshes with clean normals =================
low = bpy.data.collections.new("low")
high = bpy.data.collections.new("high")
total = 0


def build(name, verts, faces, normals, col, ink=1., cuts=()):
    """cuts: [(point, direction, colour)]: beyond that plane the piece has another colour."""
    global total
    me = bpy.data.meshes.new("low_" + name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if cuts:
        bm = bmesh.new()
        bm.from_mesh(me)
        for pt, d, _ in cuts:
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector(pt), plane_no=Vector(d), dist=.0015)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.to_mesh(me)
        bm.free()
    me.shade_smooth()
    co = np.array([v.co for v in me.vertices])
    me.normals_split_custom_set_from_vertices([tuple(map(float, n)) for n in (normals(co) if callable(normals) else normals)])
    a = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    data = np.ones((len(me.loops), 4))
    for poly in me.polygons:
        c = rgb(col)
        for pt, d, other in cuts:
            if (np.array(poly.center) - np.array(pt)) @ np.array(d) > 0:
                c = rgb(other)
        data[poly.loop_start:poly.loop_start + poly.loop_total, :3] = c
    data[:, 3] = ink
    a.data.foreach_set("color", data.astype(F).ravel())
    me.materials.append(MAT)
    ob = bpy.data.objects.new("low_" + name, me)
    low.objects.link(ob)
    total += sum(len(p.vertices) - 2 for p in me.polygons)
    return ob


def tidy(clay, tris):
    pts, quads = clay.mesh()
    me = bpy.data.meshes.new("t")
    me.from_pydata(pts.tolist(), [], quads.tolist())
    ob = bpy.data.objects.new("t", me)
    bpy.context.scene.collection.objects.link(ob)
    d = ob.modifiers.new("d", "DECIMATE")
    d.ratio = tris / (2 * len(quads))
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = np.array([v.co for v in e.vertices]), [tuple(p.vertices) for p in e.polygons]
    bpy.data.objects.remove(ob)
    return out


def piece(name, clay, tris, col, ink=1., cuts=(), soft=6, bury=None):
    v, f = tidy(clay, tris)
    if bury is not None:                       # never seen: under another piece
        inside = np.array([bury_.sample(v.T.astype(F)) < -.008 for bury_ in bury]).any(0)
        f = [q for q in f if not all(inside[i] for i in q)]
        used = sorted({i for q in f for i in q})
        at = {i: k for k, i in enumerate(used)}
        v, f = v[used], [tuple(at[i] for i in q) for q in f]
    c = copy.copy(clay)
    c.smooth(soft)                              # shading from a smoother shape: calm shadow edges
    return build(name, v, f, lambda q: c.normals(q).T, col, ink, cuts), c


def drawn(name, onto, normals, C, U, W, D, shape, col, lift):
    """A flat shape thrown onto a piece along D. shape: rows of (u, w) points, every row equally long."""
    tree = BVHTree.FromPolygons([v.co[:] for v in onto.data.vertices], [p.vertices[:] for p in onto.data.polygons])
    C, U, W, D = (np.array(k, dtype=float) for k in (C, U, W, D))
    v = []
    for row in shape:
        for u, w in row:
            o = C + U * u + W * w
            hit = tree.ray_cast(Vector(o - D * .4), Vector(D))[0]
            v.append(np.array(hit) if hit is not None else o)
    v = np.array(v)
    n = normals.normals(v).T
    v = v - D * lift
    k = len(shape[0])
    f = []
    for r in range(len(shape) - 1):
        for i in range(k - 1):
            f += [(r * k + i, r * k + i + 1, (r + 1) * k + i + 1), (r * k + i, (r + 1) * k + i + 1, (r + 1) * k + i)]
    a, b, c = (v[[t[i] for t in f]] for i in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    if (np.cross(b - a, c - a) @ D).sum() > 0:
        f = [t[::-1] for t in f]
    f = [t for t, s in zip(f, area) if s > 1e-8]
    used = sorted({i for t in f for i in t})
    at = {i: j for j, i in enumerate(used)}
    return build(name, v[used], [tuple(at[i] for i in t) for t in f], n[used], col, 0.)


def oval(cu, cw, a, b, tilt=0, n=5, rows=9, top=None):
    """Rows across an oval; top(u) cuts it off from above."""
    out, c, s = [], math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
    for r in range(rows):
        t = -math.cos(r / (rows - 1) * math.pi)
        half = math.sqrt(max(0, 1 - t * t))
        row = []
        for i in range(n):
            x, y = a * half * (2 * i / (n - 1) - 1), b * t
            u, w = cu + x * c - y * s, cw + x * s + y * c
            row.append((u, min(w, top(u)) if top else w))
        out.append(row)
    return out


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    low = bpy.data.collections.new("low")
    high = bpy.data.collections.new("high")
    for k in (low, high):
        bpy.context.scene.collection.children.link(k)
    MAT = bpy.data.materials.new("toon")
    MAT.use_nodes = True
    t = MAT.node_tree
    vc = t.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    t.links.new(vc.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
    t.nodes["Principled BSDF"].inputs["Roughness"].default_value = 1

    S, T = skin(), body()
    pts, quads = S.mesh()
    me = bpy.data.meshes.new("skin")
    me.from_pydata(pts.tolist(), [], quads.tolist())
    high.objects.link(bpy.data.objects.new("skin", me))
    C, SK = cap(), skirt()
    s_, sn = piece("skin", S, 3000, GREEN, soft=8, bury=[C])
    c_, cn = piece("cap", C, 620, LEATHER, soft=8)
    piece("rim", rim(), 380, BROWN)
    piece("stitches", stitches(), 320, CREAM, .4)
    piece("acorn", acorn(), 90, 0xd9922f)
    piece("cup", acorn_cup(), 90, UMBER)
    piece("scarf", scarf(), 340, RED, soft=16, bury=[S])
    e0, b0 = np.array(TAILS[0][3]), np.array(TAILS[0][2])
    piece("tails", tails(), 320, RED)
    piece("hide", SK, 420, BROWN)
    fl, _ = piece("flap", flap(), 170, RED, cuts=[((0, 0, .205), (0, 0, -1), CREAM), ((0, 0, .182), (0, 0, -1), RED)])
    piece("belt", belt(), 420, STRAW, bury=[S])
    piece("strap", strap(T), 260, UMBER, bury=[S])
    piece("pouch", pouch(), 130, LEATHER)
    piece("pouchflap", pouch_flap(), 130, UMBER)
    piece("button", button(), 100, BONE, .6)
    piece("armbands", bands("arm"), 240, BROWN, bury=[S])
    piece("shinbands", bands("shin"), 240, STRAW, bury=[S])
    piece("claws", claws(), 190, BONE, .5, bury=[S])
    piece("rings", rings(), 260, BONE, .7)
    piece("blade", blade(), 340, 0xfdf6e3, soft=2)
    piece("grip", grip(), 150, UMBER, bury=[S])
    piece("brows", brows(), 240, DARK, .7, bury=[S])

    # ---- the face, drawn on ----
    X, Z, B = (1, 0, 0), (0, 0, 1), (0, 1, 0)
    for s, side in ((1, "L"), (-1, "R")):
        lid = lambda u, k=0, s=s: .862 + (u * s - .05) * .42 + k          # an angry straight top
        look = -.012 * 1
        D = unit((-s * .32, 1, 0))
        U = unit((1 * D[1], -D[0], 0))
        c = (s * .108, 0, 0)
        at = lambda u: u + s * .108
        draw = lambda n, sh, col, lift: drawn("eye%s_%s" % (n, side), s_, sn, c, U, Z, D, sh, col, lift)
        draw("line", oval(0, .800, .088, .098, -s * 8, n=9, rows=11, top=lambda u: lid(at(u), .014)), 0x1d3a1c, .004)
        draw("white", oval(0, .798, .076, .086, -s * 8, n=9, rows=11, top=lambda u: lid(at(u))), 0xfffdf0, .007)
        draw("iris", oval(-s * .018, .800, .046, .062, 0, top=lambda u: lid(at(u))), 0xffb612, .010)
        draw("pupil", oval(-s * .022, .800, .024, .046, 0, n=3, top=lambda u: lid(at(u))), 0x23140c, .013)
        draw("glint", oval(-s * .022 + .018, .826, .013, .016, 0, n=3, rows=6, top=lambda u: lid(at(u), -.004)), 0xffffff, .016)
        ax = -np.array(P(0, .74, .67))
        ue, we = unit((s * .43, .13, .15)), None
        ue = unit(ue - ax * (ue @ ax))
        we = unit(np.cross(ue, ax))
        ear = []
        for r in range(9):
            t = r / 8
            half = .062 * math.sin(math.pi * min(1, t * .94 + .06) ** .62) * (1 - .10 * t)
            ear.append([(-.13 + .33 * t, half * (2 * i / 4 - 1)) for i in range(5)])
        drawn("inner_" + side, s_, sn, P(s * .38, -.03, .893), ue, we, ax, ear, PINK, .005)
    # a lopsided grin with two fangs
    grin = []
    for r in range(4):
        row = []
        for i in range(21):
            u = -1 + 2 * i / 20
            mid = .625 + .055 * u * u + .014 * u
            h = .034 * (1 - u ** 4) ** .8
            row.append((u * .165, mid + h * (.9 - 1.9 * r / 3)))
        grin.append(row)
    drawn("mouth", s_, sn, (0, 0, 0), X, Z, B, grin, 0x4a1420, .005)
    drawn("tongue", s_, sn, (0, 0, 0), X, Z, B, oval(.02, .606, .062, .013, 4), 0xe0584a, .008)
    for i, (u, w, h, up) in enumerate(((-.088, .026, .050, -1), (.095, .028, .054, -1), (-.045, .020, .030, 1), (.052, .020, .030, 1))):
        z = .625 + .055 * (u / .165) ** 2 + .014 * u / .165
        z0 = z + .030 if up < 0 else z - .032
        rows = [[(u + w * (1 - t) ** .8 * k + 0, z0 + up * h * t) for k in (-1, 0, 1)] for t in (0, .35, .7, 1)]
        drawn("fang%d" % i, s_, sn, (0, 0, 0), X, Z, B, rows, 0xfffbea, .010)
    drawn("belly", s_, sn, (0, 0, 0), X, Z, B, oval(0, .425, .078, .072, 0), LIGHT, .004)
    # a patch on the cap, where the player looks down on it
    pa = [[(-.05 + .1 * i / 4 + .008 * (r % 2), -.05 + .1 * r / 4) for i in range(5)] for r in range(5)]
    dn = unit((-.45, .35, -1))
    pu = unit(np.cross(dn, (0, 1, .2)))
    pw = np.cross(dn, pu)
    for nme, k, col, l in (("patchrim", 1.18, CREAM, .004), ("patch", .92, 0x5a9a30, .007)):
        drawn(nme, c_, cn, P(.13, .05, 1.02), pu, pw, dn, [[(u * k, w * k) for u, w in row] for row in pa], col, l)
    for o in low.objects:
        print(o.name[4:], len(o.data.polygons), end="  ")
    print("\ntoon triangles", total, "%.1fs" % (time.time() - began))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "toon_low.blend"))
