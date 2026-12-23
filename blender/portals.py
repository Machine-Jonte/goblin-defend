"""Goblin Defend gates: gd2-portals.glb, two nodes the game puts on its portals.

gate-entrance  where creatures come out: a dark horned arch with a skull
gate-exit      the keep's own gate: cream stone, gold trim, blue roofs

Both share the game's opening: 0.84 to each side, straight up to 1.62, then a
half circle. Nothing may reach into it, because creatures walk through and are
cut off at the magic, which hangs 0.315 in front of the middle (-Y here).
The camera looks down steeply, so tops carry the detail.

blender -b --python portals.py -- [--render]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from gdlib import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RENDER = "--render" in ARGS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
SPRING = 1.62

PAL.update(ash="#6a5f78", ash2="#574c66", ash3="#453b54", ash4="#7a6d86",
           cream="#efe3c8", cream2="#dfd0af", cream3="#cfbe9b", royal="#4a90ea", royal2="#3a78cc")
GLOWS.update(gate_red=("#ff3a04", 0.7), gate_blue=("#3fb0ff", 0.9))


def on_arch(angle, r, y=0):
    """A point on the half circle; angle 0 is the right-hand spring."""
    return (r * math.cos(angle), y, SPRING + r * math.sin(angle))


def horn(b, s, steps=8, seg=7):
    """One swept horn. It curls in the plane that faces the camera (sideways
    and up-and-back), so its curve shows from high above."""
    up, side = Vector((0, 0.72, 0.69)), Vector((s, 0, 0))
    across = up.cross(side)
    bm = bmesh.new()
    rings = []
    for i in range(steps + 1):
        t = i / steps
        turn = t * math.radians(128)
        mid = Vector((s * 1.14, -0.16, 2.0)) + side * 0.74 * math.sin(turn) + up * 0.74 * (1 - math.cos(turn))
        out = side * math.sin(turn) - up * math.cos(turn)
        r = 0.23 * (1 - t) ** 0.65 + 0.004
        rings.append([bm.verts.new(mid + (out * math.cos(k) + across * math.sin(k)) * r)
                      for k in (2 * math.pi * j / seg for j in range(seg))])
    for p, q in zip(rings, rings[1:]):
        for j in range(seg):
            bm.faces.new([p[j], p[(j + 1) % seg], q[(j + 1) % seg], q[j]])
    bm.faces.new(rings[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = b.add("box", color="bone")
    me = ob.data
    bm.to_mesh(me)
    bm.free()
    me.color_attributes.clear() if hasattr(me.color_attributes, "clear") else None
    attr = me.color_attributes.get("Color") or me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    for n, p in enumerate(me.polygons):
        p.use_smooth = False
        c = srgb(PAL["bone2" if n // seg % 2 and n // seg < 5 else "white" if n // seg >= steps - 2 else "bone"])
        for li in p.loop_indices:
            attr.data[li].color_srgb = c


def entrance():
    b = Builder("gate-entrance")
    # Pillars: rough courses that lean and overhang a little.
    for s in (-1, 1):
        for row, (w, d, dx, c) in enumerate(((0.52, 0.7, 0.07, "ash3"), (0.46, 0.7, 0.04, "ash2"),
                                              (0.5, 0.74, 0.06, "ash"), (0.45, 0.68, 0.03, "ash2"))):
            b.add("box", (w, d, 0.42), (s * (0.85 + w / 2), 0.0, 0.2 + row * 0.405), (0, 0, s * (row % 2 * 5 - 2)),
                  color=c, bevel=0.035)
        # Molten seams on the face the player sees.
        for x, z, h, tilt in ((1.08, 0.5, 0.42, 14), (1.13, 0.86, 0.34, -20), (1.06, 1.22, 0.4, 12)):
            b.add("box", (0.055, 0.05, h), (s * x, -0.365, z), (0, s * tilt, 0), glow="gate_red")
        # Rubble and ember crystals at the foot.
        b.add("ico", (0.42, 0.4, 0.34), (s * 1.52, -0.1, 0.24), (10, 20, s * 30), color="ash3", sub=1, bevel=0.015)
        b.add("ico", (0.28, 0.26, 0.22), (s * 1.44, -0.36, 0.3), (0, 20, s * 50), color="ash2", sub=1, bevel=0.012)
        for x, y, h, tilt in ((1.55, 0.14, 0.8, 14), (1.72, -0.04, 0.62, 26), (1.46, 0.34, 0.6, 4)):
            b.add("cone", (0.2, 0.2, h), (s * x, y, 0.3 + h / 2), (0, s * tilt, 0), glow="gate_red", seg=5)
    # Arch stones: uneven, with a seam of fire along the crown between them.
    n = 8
    for j in range(n):
        a = math.pi * (j + 0.5) / n
        thick = (0.46, 0.56, 0.48, 0.58, 0.58, 0.48, 0.56, 0.46)[j]
        depth = (0.7, 0.78, 0.7, 0.8, 0.8, 0.7, 0.78, 0.7)[j]
        r = 0.86 + thick / 2
        b.add("box", (0.41, depth, thick), on_arch(a, r), (0, 90 - math.degrees(a), 0),
              color=("ash2", "ash", "ash3", "ash4")[j % 4], bevel=0.035)
        if j:
            k = math.pi * j / n
            b.add("box", (0.05, 0.72, 0.06), on_arch(k, 1.3), (0, 90 - math.degrees(k), 0), glow="gate_red")
    # Stone thorns radiating out of the crown.
    for deg, size in ((22, 0.4), (62, 0.44), (118, 0.44), (158, 0.4)):
        a = math.radians(deg)
        b.add("cone", (0.24, 0.24, size), on_arch(a, 1.4 + size / 2, 0.12), (0, 90 - deg, 0), color="ash4", seg=5)
    # Two great horns, sweeping out from the shoulders and up towards the player.
    for s in (-1, 1):
        horn(b, s)
        b.add("cyl", (0.46, 0.46, 0.14), (s * 1.18, -0.1, 2.09), (0, s * 70, 0), color="ash3", seg=8, bevel=0.02)
    # The skull on the keystone, tipped back so it looks up at the camera.
    start = len(b.parts)
    b.add("ico", (0.66, 0.6, 0.6), (0, 0, 0.12), color="bone", sub=2, bevel=0)
    b.add("box", (0.4, 0.3, 0.26), (0, -0.2, -0.17), color="bone2", bevel=0.03, taper=1.2)
    b.add("box", (0.6, 0.16, 0.1), (0, -0.25, 0.17), (-12, 0, 0), color="bone", bevel=0.025)
    for s in (-1, 1):
        b.add("cyl", (0.21, 0.21, 0.1), (s * 0.145, -0.27, 0.05), (90, 0, 0), color="black", seg=8)
        b.add("cyl", (0.13, 0.13, 0.12), (s * 0.145, -0.285, 0.05), (90, 0, 0), glow="gate_red", seg=8)
        b.add("cone", (0.13, 0.13, 0.34), (s * 0.3, -0.02, 0.4), (0, s * 28, 0), color="bone2", seg=6)
    b.add("cone", (0.09, 0.05, 0.12), (0, -0.36, -0.06), color="black", seg=3)
    for x in (-0.13, -0.045, 0.045, 0.13):
        b.add("box", (0.06, 0.06, 0.12), (x, -0.36, -0.28), color="teeth", bevel=0.01)
    b.turn(start, (0, 0, 0), (-38, 0, 0))
    m = Matrix.Translation((0, -0.36, 2.98)) @ Matrix.Scale(1.02, 4)
    for ob in b.parts[start:]:
        ob.data.transform(m)
    return b.join()


def exit_gate():
    b = Builder("gate-exit")
    for s in (-1, 1):
        b.add("box", (0.52, 0.8, 0.2), (s * 1.11, 0, 0.1), color="cream3", bevel=0.03)
        for row in range(3):
            b.add("box", (0.42, 0.64, 0.42), (s * 1.06, 0, 0.4 + row * 0.415), color=("cream", "cream2", "cream")[row], bevel=0.03)
        b.add("box", (0.5, 0.74, 0.1), (s * 1.1, 0, 1.6), color="gold", bevel=0.02)
        # A round turret at each shoulder, in the towers' own blue and gold.
        x, y = s * 1.56, 0.04
        b.add("cyl", (0.74, 0.74, 0.2), (x, y, 0.1), color="cream3", seg=10, bevel=0.025)
        b.add("cyl", (0.6, 0.6, 1.5), (x, y, 0.9), color="cream2", seg=10, r2=0.92)
        b.add("cyl", (0.72, 0.72, 0.2), (x, y, 1.7), color="cream", seg=10, bevel=0.025)
        b.add("cyl", (0.78, 0.78, 0.07), (x, y, 1.82), color="gold", seg=10, bevel=0.012)
        b.add("cone", (0.86, 0.86, 0.72), (x, y, 2.2), color="royal", seg=10)
        b.add("cyl", (0.5, 0.5, 0.05), (x, y, 2.14), color="gold", seg=10)
        b.add("ico", (0.15, 0.15, 0.17), (x, y, 2.58), color="gold", sub=1)
        b.add("box", (0.16, 0.06, 0.34), (x, y - 0.29, 1.1), glow="gate_blue")
        b.add("box", (0.24, 0.05, 0.06), (x, y - 0.29, 1.31), color="gold", bevel=0.01)
    n = 9
    for j in range(n):
        a = math.pi * (j + 0.5) / n
        key = j == n // 2
        thick = 0.54 if key else 0.42
        b.add("box", (0.385, 0.78 if key else 0.64, thick), on_arch(a, 0.86 + thick / 2), (0, 90 - math.degrees(a), 0),
              color="gold" if key else ("cream", "cream2")[j % 2], bevel=0.03)
        if not key:  # a blue tile let into every stone's back, edged by the gold band
            b.add("box", (0.23, 0.34, 0.05), on_arch(a, 1.29), (0, 90 - math.degrees(a), 0), color=("royal", "royal2")[j % 2], bevel=0.012)
    segs = 18
    for j in range(segs):  # gold band round the front of the opening
        a = math.pi * (j + 0.5) / segs
        b.add("box", (0.175, 0.06, 0.07), on_arch(a, 0.9, -0.335), (0, 90 - math.degrees(a), 0), color="gold")
    # The crest: a shining stone in a crown.
    b.add("cyl", (0.62, 0.62, 0.14), (0, -0.02, 3.07), color="gold", seg=10, bevel=0.02)
    for i in range(5):
        a = 2 * math.pi * i / 5 - math.pi / 2
        b.add("cone", (0.17, 0.17, 0.26), (0.25 * math.cos(a), -0.02 + 0.25 * math.sin(a), 3.24), color="gold", seg=4)
    b.add("ico", (0.36, 0.36, 0.46), (0, -0.02, 3.28), glow="gate_blue", sub=1)
    # One low doorstep; anything taller hides the magic from above.
    b.add("box", (1.9, 0.24, 0.08), (0, -0.46, 0.05), color="cream", bevel=0.02)
    return b.join()


reset()
objs = [entrance(), exit_gate()]
# Sunlight on top of the glow would wash it out to pink, so the glowing parts
# hardly take any light of their own.
for key in ("gate_red", "gate_blue"):
    bsdf = next(n for n in mat_glow(key).node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if not bsdf.inputs["Base Color"].is_linked:
        bsdf.inputs["Base Color"].default_value = (0.12, 0.12, 0.12, 1)
    else:
        print("BUILT base colour is linked")
path = os.path.join(OUT, "gd2-portals.glb")
print("BUILT portals %d bytes" % export(path, animations=False))

if RENDER:
    objs[0].location.x, objs[1].location.x = -2.4, 2.4
    studio(res=(1400, 800), target=(0, 0, 1.3), dist=12, elev=float(os.environ.get("ELEV", 55)), azim=0, ortho=9)
    ground(size=40)
    render(os.path.join(OUT, "prev-portals.png"))
