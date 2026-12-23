"""Goblin Defend towers: one GLB (gd2-towers.glb) holding all 16 towers.

Each tower is a root empty named by its type with child meshes named
<type>_<part>. Moving parts have their pivot as origin and an object-level
NLA track named <type>|Fire, so the NLA_TRACKS export merges each tower's
tracks into one clip. Built at game scale: origin at the base centre, front
-Y in Blender (+Z in three), footprint inside the 0.9 plinth.

blender -b --python towers.py -- [--render]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
from gdlib import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RENDER = "--render" in ARGS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

ACCENT = {
    "watch": "#c0493b", "archer": "#b8402f", "mage": "#3f72b5", "siege": "#9a6440",
    "drum": "#e3ba4f", "totem": "#e981ad", "mine": "#f2d35e", "poison": "#71da57",
    "chain": "#8adfff", "cannon": "#9ba1a8", "sniper": "#a6d6a9", "flame": "#ff7845",
    "curse": "#b87ae0", "quake": "#bca36c", "executioner": "#ee6565", "prism": "#7ef5eb",
}
for k, c in ACCENT.items():
    PAL["a_" + k] = c
    GLOWS["t_" + k] = (c, 1.8)
    # The band around each tower's floor: its accent, a little darker, so the
    # type reads from straight above without outshining the tower itself.
    PAL["b_" + k] = "#" + "".join("%02x" % int(int(c[i:i + 2], 16) * 0.86) for i in (1, 3, 5))
PAL.update({"b_mine": "#d9a83a", "b_quake": "#c98a3c", "b_cannon": "#6f7f94", "b_siege": "#d08a3e",
            "b_sniper": "#5fa866", "floor": "#a39a86", "roof_red2": "#d95f4d", "roof_grn": "#3f8f4c",
            "roof_grn2": "#5bb063", "lava_c": "#ffb04a", "blade": "#dfe7ee"})


class Tower:
    def __init__(self, name, at):
        self.name = name
        self.root = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(self.root)
        self.root.location = at
        self.objs = {}

    def builder(self, part):
        return Builder("%s_%s" % (self.name, part))

    def make(self, b, pivot=(0, 0, 0)):
        ob = b.join()
        ob.data.transform(Matrix.Translation(-Vector(pivot)))
        ob.parent = self.root
        ob.location = pivot
        self.objs[ob.name.split("_", 1)[1]] = ob
        return ob

    def fire(self, part, keys, rest_scale=None):
        """keys: [(frame, rot deg, loc delta from the pivot, scale)]"""
        ob = self.objs[part]
        p = Vector(ob.location)
        if rest_scale is not None:
            ob.scale = (rest_scale,) * 3
        object_action(ob, "%s|Fire" % self.name,
                      [(f, r, None if l is None else tuple(p + Vector(l)), s) for f, r, l, s in keys])


# shared pieces ------------------------------------------------------------

def base(b, r=0.36, h=0.12, color="stone2"):
    """A cut-stone slab with the tower's colour as a band around the floor."""
    kind = b.name.split("_")[0]
    b.add("cyl", (2 * r, 2 * r, h), (0, 0, h / 2), color=color, seg=8, bevel=0.015)
    b.add("cyl", (2 * r - 0.05, 2 * r - 0.05, 0.03), (0, 0, h + 0.004), color="b_" + kind, seg=8)
    b.add("cyl", (2 * r - 0.17, 2 * r - 0.17, 0.03), (0, 0, h + 0.012), color="floor", seg=8)
    for i in range(4):  # corner stones
        a = math.pi / 2 * i + math.pi / 4
        b.add("box", (0.09, 0.13, 0.05), ((r - 0.045) * math.cos(a), (r - 0.045) * math.sin(a), h + 0.012),
              (0, 0, math.degrees(a)), color="stone", taper=0.8)


def tiled_roof(b, z, side, h, colors, tiers=3):
    """Overlapping square courses: from above they read as tiles, not a slab."""
    q = math.sqrt(2)
    for i in range(tiers):
        lo, hi = side * (1 - i / tiers), side * max(0.0, 1 - (i + 1.35) / tiers)
        b.add("cyl", (lo * q, lo * q, h / tiers * 1.25), (0, 0, z + h * (i + 0.6) / tiers), (0, 0, 45),
              color=colors[i % len(colors)], seg=4, taper=max(0.02, hi / lo))


def crenels(b, r, z, n, s=0.1, color="stone", off=0.0):
    for i in range(n):
        a = 2 * math.pi * i / n + off
        b.add("box", (s * 0.8, s, s), (r * math.cos(a), r * math.sin(a), z), (0, 0, math.degrees(a)),
              color=color, bevel=0.01)


def diamond(b, loc, w, h, glow, seg=6):
    x, y, z = loc
    hu, hl = h * 0.6, h * 0.4
    b.add("cone", (w, w, hu), (x, y, z + hu / 2), glow=glow, seg=seg)
    b.add("cone", (w, w, hl), (x, y, z - hl / 2), (180, 0, 0), glow=glow, seg=seg)


def hbow(b, c, span=0.36, color="wood2", arrow=True):
    """A bow lying flat, facing -Y, grip at c."""
    x, y, z = c
    b.add("box", (0.05, 0.04, 0.05), c, color="leather")
    for s in (-1, 1):
        b.add("box", (span / 2, 0.03, 0.03), (x + s * span / 4, y + 0.03, z), (0, 0, s * 22), color=color, bevel=0.006)
    b.add("box", (span * 0.92, 0.008, 0.008), (x, y + 0.075, z), color="rope")
    if arrow:
        b.add("box", (0.016, 0.3, 0.016), (x, y - 0.06, z + 0.01), color="plank")
        b.add("cone", (0.04, 0.04, 0.06), (x, y - 0.23, z + 0.01), (90, 0, 0), color="iron", seg=4)
        b.add("box", (0.05, 0.03, 0.005), (x, y + 0.08, z + 0.01), color="a_watch")


def flag(b, at, h, color):
    x, y, z = at
    b.add("cyl", (0.03, 0.03, h), (x, y, z + h / 2), color="wood3", seg=6)
    b.add("box", (0.16, 0.012, 0.11), (x + 0.085, y, z + h - 0.07), color=color, bevel=0.003)
    b.add("cone", (0.05, 0.05, 0.05), (x, y, z + h + 0.02), color="gold", seg=6)


def recoil(T, part, back=0.06):
    T.fire(part, [(0, None, (0, 0, 0), 1), (3, None, (0, back, 0), (0.85, 1, 1)),
                  (5, None, (0, -back * 0.6, 0), (1.12, 1, 1)), (14, None, (0, 0, 0), 1)])


# towers -------------------------------------------------------------------

def t_watch(T):
    b = T.builder("body")
    base(b, 0.34, 0.1)
    for sx in (-0.21, 0.21):
        for sy in (-0.21, 0.21):
            b.add("cyl", (0.09, 0.09, 0.7), (sx, sy, 0.45), color="wood2", seg=6, taper=0.75)
    for s in (-1, 1):
        for a in (-38, 38):
            b.add("box", (0.035, 0.035, 0.52), (0, s * 0.215, 0.44), (0, a, 0), color="wood3")
            b.add("box", (0.035, 0.035, 0.52), (s * 0.215, 0, 0.44), (a, 0, 0), color="wood3")
    b.add("box", (0.64, 0.64, 0.06), (0, 0, 0.8), color="plank", bevel=0.01)
    for s in (-1, 1):
        b.add("box", (0.62, 0.03, 0.03), (0, s * 0.3, 0.95), color="wood")
        b.add("box", (0.03, 0.62, 0.03), (s * 0.3, 0, 0.95), color="wood")
        for t in (-1, 0, 1):
            b.add("box", (0.035, 0.035, 0.13), (t * 0.29, s * 0.3, 0.89), color="wood2")
            b.add("box", (0.035, 0.035, 0.13), (s * 0.3, t * 0.29, 0.89), color="wood2")
    for sx in (-0.27, 0.27):
        for sy in (-0.27, 0.27):
            b.add("box", (0.04, 0.04, 0.34), (sx, sy, 1.0), color="wood2")
    tiled_roof(b, 1.17, 0.76, 0.36, ("roof_red", "roof_red2"))
    b.add("box", (0.74, 0.74, 0.04), (0, 0, 1.17), color="wood3", bevel=0.01)
    flag(b, (0, 0, 1.48), 0.26, "a_watch")
    T.make(b)
    b = T.builder("bow")
    hbow(b, (0, -0.2, 0.92))
    T.make(b, (0, -0.2, 0.92))
    recoil(T, "bow")


def t_archer(T):
    b = T.builder("body")
    base(b)
    b.add("cyl", (0.56, 0.56, 0.64), (0, 0, 0.44), color="stone", seg=10, taper=0.88, bevel=0.01)
    b.add("cyl", (0.56, 0.56, 0.05), (0, 0, 0.5), color="stone3", seg=10)
    b.add("cyl", (0.68, 0.68, 0.08), (0, 0, 0.79), color="stone2", seg=10, bevel=0.01)
    crenels(b, 0.3, 0.88, 10, 0.1, "stone", off=math.pi / 10)
    b.add("box", (0.15, 0.04, 0.22), (0, -0.265, 0.23), color="wood3", bevel=0.01)
    b.add("cyl", (0.15, 0.04, 0.15), (0, -0.265, 0.34), (90, 0, 0), color="wood3", seg=10)
    for a in (0, 120, 240):
        r = math.radians(a + 90)
        b.add("box", (0.05, 0.04, 0.12), (0.255 * math.cos(r), 0.255 * math.sin(r), 0.62), (0, 0, a + 90 + 90),
              color="black")
    b.add("box", (0.14, 0.012, 0.22), (0.17, -0.29, 0.63), (0, 0, -30), color="a_archer")
    b.add("cyl", (0.5, 0.5, 0.02), (0, 0, 0.835), color="a_archer", seg=10)
    b.add("cyl", (0.36, 0.36, 0.02), (0, 0, 0.845), color="plank", seg=10)
    b.add("cyl", (0.2, 0.2, 0.08), (0, 0, 0.87), color="iron", seg=8)
    T.make(b)
    b = T.builder("rail")
    b.add("box", (0.08, 0.44, 0.06), (0, 0.0, 0.94), color="wood", bevel=0.01)
    b.add("box", (0.03, 0.3, 0.03), (0, -0.06, 0.985), color="plank")
    b.add("pyramid", (0.05, 0.05, 0.08), (0, -0.24, 0.985), (90, 0, 0), color="iron")
    b.add("box", (0.1, 0.1, 0.05), (0, 0.2, 0.94), color="iron2", bevel=0.01)
    T.make(b, (0, 0, 0.94))
    b = T.builder("arms")
    for s in (-1, 1):
        b.add("box", (0.26, 0.05, 0.045), (s * 0.13, -0.18, 0.95), (0, 0, s * 18), color="wood2", bevel=0.008)
        b.add("box", (0.04, 0.04, 0.04), (s * 0.255, -0.14, 0.95), color="iron")
    b.add("box", (0.5, 0.008, 0.008), (0, -0.13, 0.955), color="rope")
    T.make(b, (0, -0.18, 0.95))
    T.fire("arms", [(0, None, None, 1), (2, None, None, (0.72, 1, 1)), (6, None, None, (1.1, 1, 1)),
                    (12, None, None, 1)])
    T.fire("rail", [(0, None, (0, 0, 0), None), (2, None, (0, 0.07, 0), None), (12, None, (0, 0, 0), None)])


def t_mage(T):
    b = T.builder("body")
    base(b)
    b.add("cyl", (0.58, 0.58, 0.72), (0, 0, 0.48), color="stone", seg=12, bevel=0.01)
    for z in (0.26, 0.8):
        b.add("cyl", (0.62, 0.62, 0.05), (0, 0, z), color="stone3", seg=12)
    b.add("cyl", (0.68, 0.68, 0.06), (0, 0, 0.87), color="stone2", seg=12)
    crenels(b, 0.3, 0.94, 12, 0.09, "stone")
    for s in (-1, 1):
        b.add("cyl", (0.2, 0.2, 0.62), (s * 0.31, 0.14, 0.5), color="stone2", seg=8, bevel=0.008)
        b.add("cyl", (0.24, 0.24, 0.04), (s * 0.31, 0.14, 0.82), color="stone3", seg=8)
        b.add("cone", (0.28, 0.28, 0.36), (s * 0.31, 0.14, 1.02), color="roof_blue", seg=8)
        b.add("cone", (0.04, 0.04, 0.08), (s * 0.31, 0.14, 1.23), color="gold", seg=6)
    for a in (-90, -30, 210):
        r = math.radians(a)
        b.add("box", (0.06, 0.03, 0.14), (0.29 * math.cos(r), 0.29 * math.sin(r), 0.56), (0, 0, a + 90), glow="frost")
    b.add("box", (0.15, 0.04, 0.22), (0, -0.29, 0.22), color="wood3", bevel=0.01)
    b.add("cyl", (0.5, 0.5, 0.02), (0, 0, 0.905), color="a_mage", seg=12)
    b.add("cyl", (0.22, 0.22, 0.1), (0, 0, 0.93), color="frost", seg=8)
    for i in range(5):
        a = 2 * math.pi * i / 5
        b.add("cone", (0.06, 0.06, 0.14), (0.15 * math.cos(a), 0.15 * math.sin(a), 0.98), (0, 0, 0), color="ice", seg=5)
    T.make(b)
    b = T.builder("crystal")
    diamond(b, (0, 0, 1.2), 0.2, 0.36, "frost")
    for i in range(3):
        a = 2 * math.pi * i / 3
        b.add("cone", (0.05, 0.05, 0.1), (0.17 * math.cos(a), 0.17 * math.sin(a), 1.2), glow="frost", seg=4)
    T.make(b, (0, 0, 1.2))
    T.fire("crystal", [(0, (0, 0, 0), (0, 0, 0), 1), (5, (0, 0, 70), (0, 0, 0.08), 1.35),
                       (15, (0, 0, 120), (0, 0, 0), 1)])


def t_siege(T):
    b = T.builder("body")
    base(b, 0.36, 0.08)
    for s in (-1, 1):
        b.add("box", (0.06, 0.62, 0.07), (s * 0.19, 0, 0.18), color="wood2", bevel=0.008)
        b.add("box", (0.06, 0.06, 0.42), (s * 0.17, 0.02, 0.38), (0, 0, 0), color="wood", bevel=0.008)
        # The stop beam is carried by braces from the front rail and tied back
        # to the post tops: the tower turns to aim, and a beam held up by
        # nothing showed as a stray plank above the frame from behind.
        b.add("box", (0.05, 0.05, 0.46), (s * 0.17, -0.195, 0.39), (-20, 0, 0), color="wood2", bevel=0.006)
        b.add("box", (0.05, 0.19, 0.05), (s * 0.17, -0.05, 0.6), color="wood2", bevel=0.006)
        for y in (-0.21, 0.21):
            b.add("cyl", (0.22, 0.22, 0.05), (s * 0.255, y, 0.16), (0, 90, 0), color="wood3", seg=10, bevel=0.006)
            b.add("cyl", (0.07, 0.07, 0.06), (s * 0.265, y, 0.16), (0, 90, 0), color="iron", seg=6)
    for y in (-0.27, 0.27):
        b.add("box", (0.44, 0.06, 0.06), (0, y, 0.18), color="wood2", bevel=0.006)
    b.add("box", (0.4, 0.06, 0.06), (0, -0.12, 0.6), color="wood", bevel=0.008)
    b.add("box", (0.2, 0.03, 0.05), (0, -0.08, 0.6), color="leather")
    b.add("cyl", (0.06, 0.06, 0.4), (0, 0.04, 0.36), (0, 90, 0), color="iron", seg=8)
    b.add("cyl", (0.13, 0.13, 0.18), (0, 0.04, 0.36), (0, 90, 0), color="rope", seg=10)
    for i in range(4):
        b.add("box", (0.3, 0.115, 0.03), (0, -0.19 + i * 0.125, 0.15), color="plank" if i % 2 else "wood")
    for s in (-1, 1):  # painted caps, so the frame reads as one machine
        b.add("box", (0.085, 0.085, 0.05), (s * 0.17, 0.02, 0.625), color="b_siege", taper=0.7)
        for y in (-0.31, 0.31):
            b.add("box", (0.075, 0.05, 0.085), (s * 0.19, y, 0.18), color="iron")
    for i, (x, y) in enumerate([(0.24, -0.3), (0.3, -0.24), (0.27, -0.33)]):
        b.add("ico", (0.09, 0.09, 0.09), (x, y, 0.13), color="stone3", sub=1)
    T.make(b)
    b = T.builder("arm")
    # Cocked, the arm lies back and down from the axle with its bucket resting
    # just above the rear crossbar, inside the rails: the tower turns to aim,
    # so an arm reaching past the frame read as a loose beam from most sides.
    b.add("box", (0.06, 0.27, 0.05), (0, 0.15, 0.305), (-26, 0, 0), color="wood", bevel=0.008)
    b.add("cyl", (0.23, 0.23, 0.07), (0, 0.235, 0.27), (-26, 0, 0), color="b_siege", seg=10, bevel=0.006)
    b.add("ico", (0.18, 0.18, 0.17), (0, 0.225, 0.335), color="stone3", sub=1)
    T.make(b, (0, 0.04, 0.36))
    T.fire("arm", [(0, (0, 0, 0), None, None), (5, (146, 0, 0), None, None), (8, (136, 0, 0), None, None),
                   (20, (0, 0, 0), None, None)])


def t_drum(T):
    b = T.builder("body")
    base(b)
    for sx in (-0.19, 0.19):
        for sy in (-0.19, 0.19):
            b.add("box", (0.05, 0.05, 0.26), (sx, sy, 0.24), color="wood2")
    b.add("cyl", (0.56, 0.56, 0.32), (0, 0, 0.52), color="cloth_red", seg=14, bevel=0.01)
    for z in (0.37, 0.67):
        b.add("cyl", (0.6, 0.6, 0.04), (0, 0, z), color="gold", seg=14)
    b.add("cyl", (0.52, 0.52, 0.02), (0, 0, 0.69), color="bone2", seg=14)
    b.add("cyl", (0.2, 0.2, 0.012), (0, 0, 0.7), glow="t_drum", seg=14)
    for i in range(10):
        a = 2 * math.pi * i / 10
        b.add("pyramid", (0.09, 0.012, 0.075), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.702),
              (90, 0, math.degrees(a) + 90), color="cloth_red")
    for i in range(10):
        a = 2 * math.pi * i / 10
        b.add("box", (0.02, 0.02, 0.27), (0.285 * math.cos(a), 0.285 * math.sin(a), 0.52), (0, 22, math.degrees(a) + 90),
              color="rope")
    for s in (-1, 1):
        flag(b, (s * 0.27, 0.27, 0.12), 0.72, "a_drum")
    T.make(b)
    for s, n in ((-1, "stickL"), (1, "stickR")):
        b = T.builder(n)
        b.add("cyl", (0.035, 0.035, 0.26), (s * 0.17, -0.02, 0.84), (0, 90, 0), color="wood", seg=6)
        b.add("sphere", (0.075, 0.075, 0.075), (s * 0.04, -0.02, 0.84), color="bone2", seg=8)
        T.make(b, (s * 0.3, -0.02, 0.84))
        T.fire(n, [(0, (0, 0, 0), None, None), (3, (0, s * 22, 0), None, None), (6, (0, -s * 20, 0), None, None),
                   (14, (0, 0, 0), None, None)])


def t_totem(T):
    b = T.builder("body")
    base(b)
    for z, w, c in ((0.25, 0.3, "wood"), (0.48, 0.27, "wood2"), (0.72, 0.32, "wood")):
        b.add("box", (w, w, 0.22), (0, 0, z), color=c, bevel=0.015)
        b.add("box", (w * 0.7, 0.02, 0.04), (0, -w / 2 - 0.005, z - 0.06), color="teeth")
        for s in (-1, 1):
            b.add("box", (0.06, 0.02, 0.05), (s * w * 0.22, -w / 2 - 0.005, z + 0.04), glow="t_totem")
        b.add("box", (w + 0.02, w + 0.02, 0.03), (0, 0, z + 0.115), color="a_totem")
    b.add("box", (0.06, 0.08, 0.08), (0, -0.19, 0.7), color="wood2", bevel=0.01)
    for s in (-1, 1):
        b.add("box", (0.28, 0.05, 0.12), (s * 0.28, 0, 0.66), (0, -s * 22, 0), color="a_totem", bevel=0.01)
        b.add("box", (0.18, 0.05, 0.07), (s * 0.3, 0, 0.56), (0, -s * 12, 0), color="wood3", bevel=0.006)
        b.add("box", (0.09, 0.056, 0.13), (s * 0.385, 0, 0.702), (0, -s * 22, 0), color="gold")
        b.add("box", (0.07, 0.056, 0.125), (s * 0.27, 0, 0.657), (0, -s * 22, 0), color="white")
    b.add("cyl", (0.26, 0.26, 0.06), (0, 0, 0.87), color="gold", seg=8, bevel=0.006)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        b.add("cone", (0.05, 0.05, 0.1), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.93), color="gold", seg=4)
    T.make(b)
    b = T.builder("crystal")
    diamond(b, (0, 0, 1.08), 0.2, 0.32, "t_totem")
    T.make(b, (0, 0, 1.08))
    T.fire("crystal", [(0, (0, 0, 0), None, 1), (4, (0, 0, 30), None, 1.5), (14, (0, 0, 60), None, 1)])


def t_mine(T):
    b = T.builder("body")
    base(b, 0.36, 0.1, "stone3")
    b.add("ico", (0.66, 0.5, 0.5), (0, 0.1, 0.26), color="stone3", sub=1)
    b.add("ico", (0.32, 0.3, 0.3), (0.2, 0.2, 0.44), color="stone2", sub=1)
    b.add("ico", (0.24, 0.24, 0.22), (-0.22, 0.18, 0.38), color="stone2", sub=1)
    for x, y, z, w in ((-0.08, 0.1, 0.5, 0.12), (0.02, 0.2, 0.5, 0.09), (-0.2, 0.02, 0.41, 0.1),
                       (0.06, 0.02, 0.48, 0.08), (0.27, 0.16, 0.56, 0.1), (-0.25, 0.2, 0.47, 0.08)):
        b.add("ico", (w, w, w), (x, y, z), (20, 30, 0), glow="gold", sub=1)
    b.add("ico", (0.2, 0.16, 0.1), (-0.05, 0.27, 0.42), color="moss", sub=1)
    for s in (-1, 1):
        b.add("box", (0.05, 0.05, 0.3), (s * 0.12, -0.17, 0.25), color="wood", bevel=0.006)
    b.add("box", (0.34, 0.07, 0.06), (0, -0.17, 0.42), color="wood", bevel=0.006)
    b.add("box", (0.2, 0.04, 0.27), (0, -0.155, 0.24), color="black")
    b.add("sphere", (0.06, 0.06, 0.06), (0.17, -0.21, 0.36), glow="ember", seg=8)
    for s in (-1, 1):
        b.add("box", (0.02, 0.24, 0.02), (s * 0.06, -0.3, 0.12), color="iron")
    for y in (-0.22, -0.3, -0.38):
        b.add("box", (0.18, 0.03, 0.015), (0, y, 0.11), color="wood3")
    b.add("box", (0.2, 0.17, 0.11), (-0.22, -0.24, 0.19), (180, 0, 0), color="iron2", bevel=0.01, taper=0.8)
    for i, (x, y) in enumerate([(-0.25, -0.25), (-0.19, -0.22), (-0.22, -0.28)]):
        b.add("ico", (0.08, 0.08, 0.08), (x, y, 0.26), glow="gold", sub=1)
    for x in (-0.29, -0.15):
        b.add("cyl", (0.07, 0.07, 0.02), (x, -0.31, 0.14), (90, 0, 0), color="wood3", seg=8)
    b.add("cyl", (0.06, 0.06, 0.5), (0.14, 0.14, 0.62), color="wood2", seg=6)
    T.make(b)
    b = T.builder("crane")
    b.add("box", (0.045, 0.4, 0.045), (0.14, 0.0, 0.86), color="wood", bevel=0.006)
    b.add("box", (0.008, 0.008, 0.16), (0.14, -0.18, 0.78), color="rope")
    b.add("cyl", (0.12, 0.12, 0.08), (0.14, -0.18, 0.68), color="wood3", seg=8)
    b.add("ico", (0.1, 0.1, 0.07), (0.14, -0.18, 0.73), glow="gold", sub=1)
    b.add("box", (0.1, 0.08, 0.08), (0.14, 0.18, 0.86), color="stone3", bevel=0.01)
    T.make(b, (0.14, 0.14, 0.86))
    T.fire("crane", [(0, (0, 0, 0), None, None), (6, (0, 0, 50), (0, 0, 0.0), None), (10, (0, 0, 40), None, None),
                     (20, (0, 0, 0), None, None)])


def t_poison(T):
    b = T.builder("body")
    base(b)
    for s in (-1, 1):
        x, y = s * 0.19, 0.12
        b.add("cyl", (0.26, 0.26, 0.28), (x, y, 0.26), color="wood2", seg=10, bevel=0.01)
        for z in (0.17, 0.35):
            b.add("cyl", (0.275, 0.275, 0.03), (x, y, z), color="iron", seg=10)
        b.add("cyl", (0.22, 0.22, 0.01), (x, y, 0.4), glow="poison", seg=10)
        b.add("sphere", (0.05, 0.05, 0.05), (x + 0.04, y - 0.02, 0.41), glow="poison", seg=6)
        b.add("cyl", (0.04, 0.04, 0.2), (s * 0.1, 0.06, 0.48), (0, s * 50, 0), color="brass", seg=6)
    b.add("cyl", (0.2, 0.2, 0.2), (0, -0.02, 0.22), color="iron", seg=8)
    b.add("sphere", (0.38, 0.38, 0.36), (0, -0.02, 0.5), color="a_poison", seg=12, ring=8, smooth=True)
    b.add("cyl", (0.4, 0.4, 0.03), (0, -0.02, 0.5), color="iron", seg=12)
    b.add("cyl", (0.1, 0.1, 0.16), (0, -0.02, 0.74), color="iron2", seg=8)
    b.add("cyl", (0.16, 0.16, 0.04), (0, -0.02, 0.83), color="brass", seg=8)
    b.add("sphere", (0.07, 0.07, 0.07), (0, -0.02, 0.88), glow="poison", seg=8)
    b.add("cyl", (0.08, 0.08, 0.22), (0, -0.25, 0.56), (90, 0, 0), color="brass", seg=8)
    b.add("cyl", (0.12, 0.12, 0.04), (0, -0.36, 0.56), (90, 0, 0), color="iron", seg=8)
    b.add("sphere", (0.07, 0.07, 0.07), (0.1, -0.15, 0.66), color="white", seg=8)
    T.make(b)
    b = T.builder("puff")
    b.add("ico", (0.16, 0.16, 0.16), (0, -0.42, 0.56), glow="poison", sub=1)
    b.add("ico", (0.1, 0.1, 0.1), (0.07, -0.47, 0.6), glow="poison", sub=1)
    b.add("ico", (0.09, 0.09, 0.09), (-0.06, -0.46, 0.53), glow="poison", sub=1)
    T.make(b, (0, -0.4, 0.56))
    T.fire("puff", [(0, None, (0, 0, 0), 0.01), (4, None, (0, -0.06, 0.02), 1.5), (14, None, (0, -0.12, 0.06), 0.01)],
           rest_scale=0.01)


def t_chain(T):
    b = T.builder("body")
    base(b, 0.36, 0.1, "slate")
    b.add("cyl", (0.42, 0.42, 0.05), (0, 0, 0.15), color="brass", seg=10)
    b.add("cyl", (0.1, 0.1, 0.72), (0, 0, 0.52), color="iron", seg=8)
    for z, w in ((0.3, 0.3), (0.42, 0.26), (0.54, 0.22), (0.66, 0.18), (0.78, 0.14)):
        b.add("cyl", (w, w, 0.035), (0, 0, z), color="brass", seg=10, bevel=0.005)
    b.add("sphere", (0.12, 0.12, 0.12), (0, 0, 0.9), color="iron2", seg=10, ring=6, smooth=True)
    for s in (-1, 1):
        x, y = s * 0.25, 0.12
        b.add("cyl", (0.06, 0.06, 0.38), (x, y, 0.31), color="iron", seg=6)
        for z in (0.3, 0.42):
            b.add("cyl", (0.14, 0.14, 0.03), (x, y, z), color="brass", seg=8)
        diamond(b, (x, y, 0.56), 0.08, 0.14, "chain")
    T.make(b)
    b = T.builder("crystal")
    diamond(b, (0, 0, 1.06), 0.18, 0.3, "chain")
    T.make(b, (0, 0, 1.06))
    T.fire("crystal", [(0, (0, 0, 0), (0, 0, 0), 1), (3, (0, 0, 30), (0, 0, 0.12), 1.4), (6, (0, 0, 45), (0, 0, 0.03), 1.1),
                       (14, (0, 0, 60), (0, 0, 0), 1)])


def t_cannon(T):
    b = T.builder("body")
    base(b)
    for s in (-1, 1):
        b.add("box", (0.05, 0.38, 0.16), (s * 0.11, 0.02, 0.25), color="wood", bevel=0.01)
        b.add("cyl", (0.26, 0.26, 0.05), (s * 0.18, -0.04, 0.25), (0, 90, 0), color="wood3", seg=10, bevel=0.006)
        b.add("cyl", (0.07, 0.07, 0.07), (s * 0.2, -0.04, 0.25), (0, 90, 0), color="iron", seg=6)
    b.add("cyl", (0.04, 0.04, 0.42), (0, -0.04, 0.25), (0, 90, 0), color="iron", seg=6)
    b.add("box", (0.14, 0.24, 0.05), (0, 0.24, 0.16), color="wood2", bevel=0.006)
    for i in range(3):
        b.add("box", (0.15, 0.1, 0.02), (0, 0.06 - i * 0.11, 0.155), color="plank" if i % 2 else "wood")
    for s in (-1, 1):
        b.add("box", (0.056, 0.3, 0.03), (s * 0.11, 0.02, 0.335), color="a_archer")
    for x, y, z in ((0.24, 0.22, 0.16), (0.3, 0.16, 0.16), (0.27, 0.19, 0.22)):
        b.add("sphere", (0.08, 0.08, 0.08), (x, y, z), color="iron", seg=8, ring=5, smooth=True)
    b.add("cyl", (0.1, 0.1, 0.14), (-0.26, 0.22, 0.19), color="wood2", seg=8)
    T.make(b)
    b = T.builder("barrel")
    d = Vector((0, -math.sin(math.radians(75)), math.cos(math.radians(75))))
    p = Vector((0, 0, 0.36))
    b.add("sphere", (0.18, 0.18, 0.18), tuple(p), color="iron", seg=10, ring=6, smooth=True)
    b.add("cyl", (0.16, 0.16, 0.44), tuple(p + d * 0.2), (75, 0, 0), color="iron", seg=10, taper=0.82)
    for t, w in ((0.05, 0.19), (0.24, 0.16)):
        b.add("cyl", (w, w, 0.03), tuple(p + d * t), (75, 0, 0), color="gold", seg=10)
    b.add("cyl", (0.17, 0.17, 0.05), tuple(p + d * 0.42), (75, 0, 0), color="iron2", seg=10)
    b.add("cyl", (0.1, 0.1, 0.005), tuple(p + d * 0.445), (75, 0, 0), color="black", seg=10)
    T.make(b, tuple(p))
    T.fire("barrel", [(0, None, (0, 0, 0), 1), (2, None, (0, 0.1, -0.01), (1.08, 0.9, 1.08)), (12, None, (0, 0, 0), 1)])


def t_sniper(T):
    b = T.builder("body")
    base(b, 0.32, 0.1)
    for sx in (-0.15, 0.15):
        for sy in (-0.15, 0.15):
            b.add("cyl", (0.07, 0.07, 1.26), (sx, sy, 0.72), color="wood2", seg=6, taper=0.8)
    for z in (0.36, 0.8):
        for s in (-1, 1):
            for a in (-42, 42):
                b.add("box", (0.03, 0.03, 0.38), (0, s * 0.15, z), (0, a, 0), color="wood3")
                b.add("box", (0.03, 0.03, 0.38), (s * 0.15, 0, z), (a, 0, 0), color="wood3")
    b.add("box", (0.5, 0.5, 0.05), (0, 0, 1.36), color="plank", bevel=0.01)
    for s in (-1, 1):
        b.add("box", (0.48, 0.025, 0.025), (0, s * 0.235, 1.48), color="wood")
        b.add("box", (0.025, 0.48, 0.025), (s * 0.235, 0, 1.48), color="wood")
    for sx in (-0.21, 0.21):
        for sy in (-0.21, 0.21):
            b.add("box", (0.035, 0.035, 0.3), (sx, sy, 1.52), color="wood2")
    tiled_roof(b, 1.67, 0.58, 0.27, ("roof_grn", "roof_grn2"))
    b.add("sphere", (0.06, 0.06, 0.06), (0, 0, 1.95), color="gold", seg=6)
    b.add("box", (0.56, 0.56, 0.03), (0, 0, 1.665), color="wood3")
    b.add("box", (0.1, 0.012, 0.2), (0.2, -0.26, 1.25), color="a_sniper")
    T.make(b)
    b = T.builder("bow")
    hbow(b, (0, -0.17, 1.44), span=0.42, color="wood3")
    T.make(b, (0, -0.17, 1.44))
    recoil(T, "bow", 0.07)


def t_flame(T):
    b = T.builder("body")
    base(b, 0.36, 0.1, "stone3")
    b.add("box", (0.52, 0.48, 0.42), (0, 0, 0.32), color="stone3", bevel=0.02)
    for z in (0.2, 0.36):
        b.add("box", (0.54, 0.5, 0.03), (0, 0, z), color="stone2")
    b.add("box", (0.56, 0.52, 0.06), (0, 0, 0.55), color="iron", bevel=0.01)
    b.add("box", (0.44, 0.4, 0.02), (0, 0, 0.578), glow="ember")
    for i in range(5):
        b.add("box", (0.035, 0.46, 0.04), (-0.18 + i * 0.09, 0, 0.592), color="iron")
    for s in (-1, 1):
        b.add("box", (0.52, 0.05, 0.05), (0, s * 0.225, 0.6), color="iron2")
        b.add("box", (0.05, 0.5, 0.05), (s * 0.245, 0, 0.6), color="iron2")
    b.add("box", (0.24, 0.03, 0.18), (0, -0.235, 0.27), glow="flame")
    b.add("cyl", (0.24, 0.03, 0.24), (0, -0.235, 0.36), (90, 0, 0), glow="flame", seg=10)
    for x in (-0.07, 0, 0.07):
        b.add("box", (0.02, 0.04, 0.26), (x, -0.25, 0.3), color="iron")
    b.add("cyl", (0.2, 0.2, 0.44), (0, 0.05, 0.8), color="stone2", seg=8, taper=0.8, bevel=0.01)
    b.add("cyl", (0.22, 0.22, 0.05), (0, 0.05, 1.02), color="iron", seg=8)
    b.add("cyl", (0.12, 0.12, 0.01), (0, 0.05, 1.045), glow="ember", seg=8)
    for x, y in ((-0.27, -0.27), (-0.2, -0.3), (0.28, -0.25)):
        b.add("ico", (0.09, 0.09, 0.07), (x, y, 0.13), color="black", sub=1)
    b.add("ico", (0.05, 0.05, 0.04), (-0.23, -0.29, 0.17), glow="ember", sub=1)
    T.make(b)
    b = T.builder("flame")
    b.add("cone", (0.18, 0.18, 0.3), (0, 0.05, 1.19), glow="flame", seg=7)
    b.add("cone", (0.1, 0.1, 0.2), (0.02, 0.06, 1.16), glow="ember", seg=6)
    b.add("cone", (0.08, 0.08, 0.16), (-0.06, 0.02, 1.12), glow="flame", seg=5)
    T.make(b, (0, 0.05, 1.05))
    T.fire("flame", [(0, None, None, 1), (4, None, None, (1.35, 1.35, 1.9)), (8, None, None, (1.15, 1.15, 1.4)),
                     (15, None, None, 1)])


def t_curse(T):
    b = T.builder("body")
    base(b, 0.36, 0.12, "slate")
    for s in (-1, 1):
        b.add("box", (0.11, 0.11, 0.62), (s * 0.22, 0, 0.43), color="night2", bevel=0.012, taper=0.85)
        b.add("box", (0.04, 0.012, 0.1), (s * 0.22, -0.06, 0.45), glow="curse")
        b.add("cone", (0.06, 0.06, 0.22), (s * 0.31, 0, 0.88), (0, s * 35, 0), color="bone", seg=6)
    b.add("box", (0.62, 0.14, 0.12), (0, 0, 0.78), color="night", bevel=0.015)
    b.add("sphere", (0.15, 0.13, 0.14), (0, -0.06, 0.82), color="bone", seg=10, ring=6, smooth=True)
    for s in (-1, 1):
        b.add("sphere", (0.035, 0.02, 0.035), (s * 0.035, -0.125, 0.83), glow="curse", seg=6)
    b.add("box", (0.2, 0.156, 0.126), (0, 0, 0.782), color="a_curse")
    for s in (-1, 1):
        b.add("box", (0.05, 0.15, 0.13), (s * 0.27, 0, 0.782), color="gold")
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6
        b.add("box", (0.05, 0.025, 0.01), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.15), (0, 0, math.degrees(a)), glow="curse")
    b.add("cyl", (0.24, 0.24, 0.1), (0, 0, 0.17), color="night2", seg=8)
    b.add("cyl", (0.18, 0.18, 0.01), (0, 0, 0.225), glow="curse", seg=8)
    for i in range(5):
        a = 2 * math.pi * i / 5 + 0.3
        b.add("cone", (0.04, 0.04, 0.12), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.17), color="night2", seg=4)
    T.make(b)
    b = T.builder("crystal")
    diamond(b, (0, 0, 1.06), 0.2, 0.34, "t_curse")
    for i in range(3):
        a = 2 * math.pi * i / 3
        b.add("ico", (0.05, 0.05, 0.05), (0.18 * math.cos(a), 0.18 * math.sin(a), 1.04), glow="curse", sub=1)
    T.make(b, (0, 0, 1.06))
    T.fire("crystal", [(0, (0, 0, 0), None, 1), (6, (0, 0, 80), None, 1.4), (15, (0, 0, 120), None, 1)])


def t_quake(T):
    b = T.builder("body")
    base(b, 0.36, 0.12, "stone2")
    # Two beams with the hammer hanging between them: under a single one the
    # head, the whole point of the tower, was hidden from the game's camera.
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.add("box", (0.065, 0.065, 0.92), (sx * 0.25, sy * 0.2, 0.58), color="wood2", bevel=0.008)
            b.add("box", (0.08, 0.08, 0.06), (sx * 0.25, sy * 0.2, 1.06), color="b_quake", taper=0.7)
        b.add("box", (0.06, 0.42, 0.06), (sx * 0.25, 0, 0.98), color="wood3")
    for sy in (-1, 1):
        b.add("box", (0.5, 0.055, 0.06), (0, sy * 0.2, 1.0), color="wood", bevel=0.008)
    b.add("cyl", (0.04, 0.04, 0.5), (0, 0, 0.98), (0, 90, 0), color="iron", seg=6)
    b.add("cyl", (0.34, 0.34, 0.08), (0, 0, 0.16), color="stone3", seg=8, bevel=0.01)
    for a in (20, 70, 100, 160, 205, 250, 290, 335):
        r = math.radians(a)
        b.add("box", (0.13, 0.022, 0.012), (0.23 * math.cos(r), 0.23 * math.sin(r), 0.15), (0, 0, a), color="lava_c")
    for x, y in ((0.3, -0.24), (-0.3, 0.24)):
        b.add("ico", (0.09, 0.09, 0.07), (x, y, 0.15), color="stone3", sub=1)
    T.make(b)
    b = T.builder("hammer")
    b.add("box", (0.33, 0.29, 0.2), (0, 0, 0.6), color="iron", bevel=0.02)
    b.add("box", (0.35, 0.31, 0.05), (0, 0, 0.63), color="b_quake", bevel=0.006)
    b.add("box", (0.1, 0.24, 0.02), (0, 0, 0.705), color="b_quake")
    b.add("pyramid", (0.13, 0.13, 0.07), (0, 0, 0.74), color="blade")
    b.add("box", (0.016, 0.016, 0.24), (0, 0, 0.84), color="rope")
    T.make(b, (0, 0, 0.6))
    T.fire("hammer", [(0, None, (0, 0, 0), 1), (3, None, (0, 0, 0.12), 1), (6, None, (0, 0, -0.3), (1.15, 1.15, 0.85)),
                      (9, None, (0, 0, -0.29), 1), (20, None, (0, 0, 0), 1)])


def t_executioner(T):
    b = T.builder("body")
    base(b, 0.36, 0.12, "stone2")
    for s in (-1, 1):
        b.add("box", (0.07, 0.07, 0.86), (s * 0.19, 0, 0.55), color="wood2", bevel=0.008)
        b.add("box", (0.04, 0.04, 0.78), (s * 0.15, -0.045, 0.53), color="wood3")
        b.add("box", (0.05, 0.05, 0.3), (s * 0.19, 0.12, 0.27), (25, 0, 0), color="wood3")
    # The beam sits behind the blade, which leans back: edge-on under the beam
    # it was invisible from above.
    b.add("box", (0.52, 0.08, 0.09), (0, 0.09, 1.0), color="wood", bevel=0.01)
    for s in (-1, 1):
        b.add("box", (0.09, 0.2, 0.05), (s * 0.19, 0.03, 0.995), color="iron")
        b.add("cone", (0.07, 0.07, 0.12), (s * 0.24, 0.09, 1.1), color="blade", seg=4)
    b.add("box", (0.2, 0.1, 0.105), (0, 0.09, 1.0), color="a_executioner")
    b.add("box", (0.2, 0.2, 0.02), (0, -0.23, 0.142), color="b_executioner")
    b.add("box", (0.3, 0.18, 0.12), (0, 0, 0.2), color="wood3", bevel=0.01)
    b.add("cyl", (0.1, 0.03, 0.1), (0, -0.09, 0.25), (90, 0, 0), color="black", seg=8)
    b.add("box", (0.1, 0.1, 0.005), (0.06, 0.03, 0.262), color="red")
    b.add("sphere", (0.1, 0.09, 0.09), (0.25, -0.22, 0.17), color="bone", seg=8, ring=5, smooth=True)
    b.add("sphere", (0.08, 0.07, 0.07), (-0.27, -0.2, 0.16), color="bone", seg=8, ring=5, smooth=True)
    T.make(b)
    b = T.builder("blade")
    b.add("panel", (1, 0.03, 1), (0, -0.05, 0.83), (-42, 0, 0), color="blade",
          pts=[(-0.15, 0, 0.1), (0.15, 0, 0.1), (0.15, 0, -0.04), (-0.15, 0, -0.15)])
    b.add("box", (0.33, 0.07, 0.07), (0, 0.0, 0.9), (-42, 0, 0), color="iron", bevel=0.008)
    b.add("box", (0.008, 0.008, 0.06), (0, 0, 0.96), color="rope")
    T.make(b, (0, 0, 0.84))
    T.fire("blade", [(0, None, (0, 0, 0), None), (3, None, (0, 0, -0.5), None), (8, None, (0, 0, -0.5), None),
                     (18, None, (0, 0, 0), None)])


def t_prism(T):
    b = T.builder("body")
    base(b, 0.36, 0.12, "stone")
    b.add("cyl", (0.3, 0.3, 0.1), (0, 0, 0.18), color="stone2", seg=6, bevel=0.01)
    b.add("cyl", (0.2, 0.2, 0.52), (0, 0, 0.48), color="stone", seg=6, taper=0.8, bevel=0.01)
    for z in (0.3, 0.72):
        b.add("cyl", (0.24, 0.24, 0.035), (0, 0, z), color="gold", seg=6)
    for i in range(3):
        a = 2 * math.pi * i / 3 + math.pi / 2
        b.add("box", (0.035, 0.035, 0.36), (0.13 * math.cos(a), 0.13 * math.sin(a), 0.9),
              (0, 0, 0), color="gold", bevel=0.005)
        b.add("sphere", (0.05, 0.05, 0.05), (0.13 * math.cos(a), 0.13 * math.sin(a), 1.09), color="gold", seg=6)
        b.add("box", (0.2, 0.03, 0.012), (0.17 * math.cos(a + 1.05), 0.17 * math.sin(a + 1.05), 0.152),
              (0, 0, math.degrees(a + 1.05)), color="gold")
        b.add("cone", (0.1, 0.1, 0.24), (0.27 * math.cos(a + 1.05), 0.27 * math.sin(a + 1.05), 0.24),
              (0, 0, 0), glow="t_prism", seg=4)
    T.make(b)
    b = T.builder("prism")
    diamond(b, (0, 0, 1.0), 0.24, 0.4, "t_prism", seg=3)
    T.make(b, (0, 0, 1.0))
    T.fire("prism", [(0, (0, 0, 0), None, 1), (5, (0, 0, 70), None, 1.35), (15, (0, 0, 120), None, 1)])


TOWERS = ["watch", "archer", "mage", "siege", "drum", "totem", "mine", "poison",
          "chain", "cannon", "sniper", "flame", "curse", "quake", "executioner", "prism"]

reset()
for i, n in enumerate(TOWERS):
    T = Tower(n, ((i % 4) * 1.3, -(i // 4) * 1.5, 0))
    globals()["t_" + n](T)

path = os.path.join(OUT, "gd2-towers.glb")
size = export(path, mode="NLA_TRACKS")
tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
print("BUILT towers %d bytes %d tris" % (size, tris))

if RENDER:
    for i, n in enumerate(TOWERS):
        b = Builder("plinth%d" % i)
        b.add("box", (0.9, 0.9, 0.16), ((i % 4) * 1.3, -(i // 4) * 1.5, -0.08), color="#4f7fd0", bevel=0.01)
        b.join()
    studio(res=(1400, 1400), target=(1.95, -2.25, 0.4), dist=12, elev=55, azim=-15, ortho=6.4)
    ground(size=30)
    bpy.context.scene.frame_set(0)
    render(os.path.join(OUT, "prev-towers.png"))
    # mid-fire frame for every tower: drive each object's NLA strip directly
    for ob in bpy.data.objects:
        ad = ob.animation_data
        if ad and ad.nla_tracks:
            ad.action = ad.nla_tracks[0].strips[0].action
    bpy.context.scene.frame_set(4)
    render(os.path.join(OUT, "prev-towers-fire.png"))
