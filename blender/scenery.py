"""Goblin Defend scenery: gd2-scenery.glb, the pieces scattered around the board.

Each node is one mesh with the single vertex-colour paint material, so the
game draws every kind as one InstancedMesh. Sizes are in board tiles (1 m).

blender -b --python scenery.py -- [--render]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from gdlib import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RENDER = "--render" in ARGS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

PAL.update({
    "tl1": "#6cb84a", "tl2": "#86c95a", "tl3": "#559f3e", "tl4": "#9bd468",
    "pine1": "#4f9a4f", "pine2": "#62ae5a", "pine3": "#3f8644",
    "fall1": "#e8b04a", "fall2": "#d98f3a", "fall3": "#f2c65e",
    "bush1": "#5fae45", "bush2": "#79c255", "bush3": "#4c9639",
    "bark": "#8a5a3a", "bark2": "#a87a52", "cut": "#e2c48e",
    "rock1": "#c9c3b2", "rock2": "#aea896", "rock3": "#e0dbc9", "mossl": "#8cc35c",
    "petal_w": "#fbf6ea", "petal_y": "#f6d04a", "petal_p": "#ef8fb4", "petal_b": "#8fb4f0", "stem": "#4f9a3f",
    "cap": "#d8453a", "dot": "#fbf3e2", "stalk": "#efe4cc",
    "hay": "#e9c86a", "hay2": "#d5ad4c",
})


def leaves(b, clumps):
    """Leaf clumps (x, y, z, width, height, colour), each turned its own way so
    no two show the same facets."""
    for i, (x, y, z, w, h, c) in enumerate(clumps):
        b.add("ico", (w, w, h), (x, y, z), (i * 23 % 40 - 20, i * 31 % 36 - 18, i * 47), color=c, sub=1)


def trunk(b, w, h):
    b.add("cyl", (w, w, h), (0, 0, h / 2), color="bark", seg=6, taper=0.62)
    for a in (30, 150, 270):  # roots
        r = math.radians(a)
        b.add("cone", (w * 0.6, w * 0.6, w * 1.6), (w * 0.62 * math.cos(r), w * 0.62 * math.sin(r), w * 0.3),
              (0, -38, a), color="bark", seg=4)


def tree_round():
    b = Builder("tree-round")
    trunk(b, 0.28, 1.0)
    leaves(b, ((0, 0, 1.45, 1.4, 1.15, "tl1"), (0.5, 0.2, 1.35, 0.8, 0.7, "tl3"), (-0.48, 0.2, 1.3, 0.85, 0.75, "tl3"),
               (0.05, -0.5, 1.4, 0.8, 0.7, "tl1"), (0.3, -0.25, 1.95, 0.9, 0.75, "tl2"), (-0.25, 0.05, 2.1, 0.75, 0.65, "tl4")))
    for x, y, z in ((0.62, -0.3, 1.75), (-0.15, -0.62, 1.6), (-0.6, -0.05, 1.66), (-0.25, -0.26, 2.12)):
        b.add("ico", (0.15, 0.15, 0.15), (x, y, z), color="cap", sub=1)
    return b.join(reach=0.9)


def tree_tall():
    b = Builder("tree-tall")
    trunk(b, 0.24, 1.3)
    leaves(b, ((0, 0, 1.5, 1.25, 1.15, "tl3"), (0.36, -0.25, 1.4, 0.7, 0.7, "tl1"), (-0.36, 0.2, 1.65, 0.75, 0.75, "tl3"),
               (0.08, 0.04, 2.2, 1.0, 1.0, "tl1"), (-0.25, -0.22, 2.4, 0.6, 0.6, "tl2"), (0.02, -0.02, 2.9, 0.62, 0.7, "tl4")))
    return b.join(reach=0.9)


def tree_pine():
    b = Builder("tree-pine")
    trunk(b, 0.24, 0.6)
    # Each tier has seven drooping points turned against the tier below: from
    # above the tree is a star, not a disc.
    for i, (w, h, z, c) in enumerate(((1.55, 0.8, 0.8, "pine3"), (1.28, 0.75, 1.2, "pine1"), (1.0, 0.7, 1.6, "pine1"),
                                      (0.7, 0.75, 2.05, "pine2"))):
        b.add("cone", (w, w, h), (0, 0, z), (0, 0, i * 26), color=c, seg=7)
        for k in range(7):
            a = 2 * math.pi * k / 7 + math.radians(i * 26)
            b.add("cone", (w * 0.26, w * 0.26, w * 0.3), (w * 0.43 * math.cos(a), w * 0.43 * math.sin(a), z - h * 0.46),
                  (0, 115, math.degrees(a)), color=c, seg=3)
    return b.join(reach=0.7)


def tree_autumn():
    b = Builder("tree-autumn")
    trunk(b, 0.26, 1.0)
    leaves(b, ((0, 0, 1.45, 1.25, 1.05, "fall1"), (0.42, 0.25, 1.45, 0.75, 0.65, "fall2"), (-0.42, 0.12, 1.3, 0.75, 0.65, "fall2"),
               (0.02, -0.42, 1.4, 0.7, 0.6, "fall3"), (0.12, 0.05, 2.0, 0.85, 0.7, "fall3")))
    for x, y, r in ((0.5, -0.45, 20), (-0.45, -0.5, 70), (-0.6, 0.35, 130), (0.2, -0.75, 200)):
        b.add("box", (0.13, 0.09, 0.015), (x, y, 0.015), (0, 0, r), color="fall2")
    return b.join(reach=0.9)


def bush():
    b = Builder("bush")
    leaves(b, ((0, 0, 0.27, 0.78, 0.6, "bush1"), (0.35, 0.15, 0.2, 0.55, 0.45, "bush2"), (-0.33, -0.1, 0.17, 0.5, 0.4, "bush3"),
               (0.1, -0.28, 0.16, 0.45, 0.36, "bush1"), (-0.08, 0.06, 0.5, 0.42, 0.3, "bush2")))
    return b.join(reach=0.45)


def bush_flower():
    b = Builder("bush-flower")
    leaves(b, ((0, 0, 0.25, 0.74, 0.54, "bush2"), (-0.3, 0.2, 0.2, 0.48, 0.4, "bush1"), (0.3, -0.08, 0.17, 0.42, 0.36, "bush1")))
    for x, y, z, c in ((0.1, -0.26, 0.42, "petal_p"), (-0.2, -0.13, 0.47, "petal_w"), (0.26, 0.12, 0.42, "petal_p"),
                       (0.02, 0.16, 0.52, "petal_w"), (-0.38, 0.24, 0.4, "petal_p"), (0.38, -0.16, 0.34, "petal_w")):
        b.add("cyl", (0.14, 0.14, 0.05), (x, y, z), (x * -40, y * 40, x * 300), color=c, seg=5, taper=1.25)
        b.add("ico", (0.05, 0.05, 0.05), (x, y, z + 0.03), color="petal_y", sub=1)
    return b.join(reach=0.45)


def rock_big():
    b = Builder("rock-big")
    b.add("ico", (1.05, 0.88, 0.8), (0, 0, 0.25), (12, 8, 15), color="rock1", sub=1, bevel=0.02)
    b.add("ico", (0.6, 0.55, 0.52), (0.48, -0.28, 0.15), (20, 0, 40), color="rock2", sub=1)
    b.add("ico", (0.42, 0.4, 0.34), (-0.45, -0.3, 0.1), (0, 25, 70), color="rock3", sub=1)
    b.add("ico", (0.62, 0.5, 0.16), (-0.05, 0.05, 0.59), (0, 6, 0), color="mossl", sub=1)
    for x, y in ((0.2, -0.5), (0.7, 0.05), (-0.62, 0.05)):
        b.add("cone", (0.12, 0.12, 0.2), (x, y, 0.08), (0, 0, 30), color="tl2", seg=4)
    return b.join(reach=0.5)


def rock_small():
    b = Builder("rock-small")
    b.add("ico", (0.45, 0.4, 0.34), (0, 0, 0.1), (15, 0, 20), color="rock3", sub=1, bevel=0.012)
    b.add("ico", (0.28, 0.25, 0.22), (0.3, 0.15, 0.06), (0, 20, 50), color="rock2", sub=1)
    b.add("ico", (0.18, 0.16, 0.05), (-0.03, 0.03, 0.26), color="mossl", sub=1)
    return b.join()


def flowers():
    b = Builder("flowers")
    spots = ((0, 0, "petal_y"), (0.22, 0.1, "petal_w"), (-0.18, 0.16, "petal_p"), (0.08, -0.22, "petal_w"),
             (-0.24, -0.12, "petal_b"), (0.3, -0.15, "petal_p"))
    for i, (x, y, c) in enumerate(spots):
        h = 0.22 + 0.06 * (i % 3)
        b.add("cyl", (0.025, 0.025, h), (x, y, h / 2), color="stem", seg=4)
        b.add("cyl", (0.12, 0.12, 0.04), (x, y, h + 0.01), (12, 0, i * 25), color=c, seg=5, taper=1.4)
        b.add("ico", (0.055, 0.055, 0.045), (x, y, h + 0.035), color="petal_w" if c == "petal_y" else "petal_y", sub=1)
    for x, y in ((0.1, 0.05), (-0.1, -0.02), (0.15, -0.1)):
        b.add("cone", (0.12, 0.12, 0.14), (x, y, 0.07), color="tl2", seg=4)
    return b.join()


def mushrooms():
    b = Builder("mushrooms")
    for x, y, s in ((0, 0, 1.0), (0.2, 0.12, 0.7), (-0.15, 0.16, 0.55)):
        b.add("cyl", (0.08 * s, 0.08 * s, 0.18 * s), (x, y, 0.09 * s), color="stalk", seg=6)
        b.add("sphere", (0.3 * s, 0.3 * s, 0.2 * s), (x, y, 0.19 * s), color="cap", seg=8, ring=4)
        for dx, dy, dz in ((0.05, -0.05, 0.275), (-0.07, 0.02, 0.268), (0.03, 0.08, 0.262)):
            b.add("ico", (0.06 * s, 0.06 * s, 0.035 * s), (x + dx * s, y + dy * s, dz * s), color="dot", sub=1)
    return b.join()


def stump():
    b = Builder("stump")
    b.add("cyl", (0.55, 0.55, 0.35), (0, 0, 0.175), color="bark", seg=8, taper=0.85)
    b.add("cyl", (0.42, 0.42, 0.02), (0, 0, 0.352), color="cut", seg=8)
    b.add("cyl", (0.28, 0.28, 0.012), (0, 0, 0.36), color="bark2", seg=8)
    b.add("cyl", (0.22, 0.22, 0.014), (0, 0, 0.363), color="cut", seg=8)
    b.add("ico", (0.2, 0.24, 0.12), (0.2, -0.12, 0.3), color="mossl", sub=1)
    for a in (20, 140, 260):
        r = math.radians(a)
        b.add("box", (0.3, 0.12, 0.1), (0.3 * math.cos(r), 0.3 * math.sin(r), 0.05), (0, 0, a), color="bark", bevel=0.02)
    return b.join()


def log():
    b = Builder("log")
    b.add("cyl", (0.32, 0.32, 1.3), (0, 0, 0.16), (0, 90, 0), color="bark2", seg=7)
    for x in (-0.655, 0.655):
        b.add("cyl", (0.26, 0.26, 0.02), (x, 0, 0.16), (0, 90, 0), color="cut", seg=7)
    b.add("ico", (0.34, 0.27, 0.1), (0.22, 0, 0.31), color="mossl", sub=1)
    b.add("cyl", (0.12, 0.12, 0.22), (-0.25, -0.1, 0.32), (30, 0, 0), color="bark2", seg=6, taper=0.8)
    b.add("cyl", (0.33, 0.33, 0.05), (-0.45, 0, 0.16), (0, 90, 0), color="bark", seg=7)
    return b.join()


def fence():
    b = Builder("fence")
    for x in (-0.8, 0, 0.8):
        b.add("box", (0.1, 0.1, 0.6), (x, 0, 0.3), color="bark2", bevel=0.015)
        b.add("pyramid", (0.13, 0.13, 0.08), (x, 0, 0.635), color="cut")
    for z in (0.22, 0.45):
        b.add("box", (1.75, 0.06, 0.09), (0, 0, z), color="plank", bevel=0.01)
    return b.join()


def haystack():
    b = Builder("haystack")
    b.add("cyl", (0.9, 0.9, 0.55), (0, 0, 0.275), color="hay", seg=9, taper=0.85)
    b.add("cyl", (0.92, 0.92, 0.06), (0, 0, 0.3), color="bark2", seg=9)
    b.add("cone", (0.96, 0.96, 0.32), (0, 0, 0.66), color="hay2", seg=9)
    b.add("cone", (0.6, 0.6, 0.36), (0, 0, 0.86), (0, 0, 20), color="hay", seg=7)
    b.add("cyl", (0.05, 0.05, 0.2), (0, 0, 1.06), color="bark", seg=5)
    return b.join()


reset()
objs = [tree_round(), tree_tall(), tree_pine(), tree_autumn(), bush(), bush_flower(), rock_big(), rock_small(),
        flowers(), mushrooms(), stump(), log(), fence(), haystack()]
path = os.path.join(OUT, "gd2-scenery.glb")
size = export(path, animations=False)
print("BUILT scenery %d bytes" % size)

if RENDER:
    for i, ob in enumerate(objs):
        ob.location = ((i % 5) * 2.2, -(i // 5) * 2.4, 0)
    studio(res=(1400, 900), target=(4.4, -2.4, 0.6), dist=20, elev=45, azim=-20, ortho=12)
    ground(size=40)
    render(os.path.join(OUT, "prev-scenery.png"))
