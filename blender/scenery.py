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
    "fall1": "#e8b04a", "fall2": "#d98f3a",
    "bush1": "#5fae45", "bush2": "#79c255",
    "bark": "#8a5a3a", "bark2": "#a87a52", "cut": "#e2c48e",
    "rock1": "#c9c3b2", "rock2": "#aea896", "rock3": "#e0dbc9", "mossl": "#8cc35c",
    "petal_w": "#fbf6ea", "petal_y": "#f6d04a", "petal_p": "#ef8fb4", "petal_b": "#8fb4f0", "stem": "#4f9a3f",
    "cap": "#d8453a", "dot": "#fbf3e2", "stalk": "#efe4cc",
    "hay": "#e9c86a", "hay2": "#d5ad4c",
})


def tree_round():
    b = Builder("tree-round")
    b.add("cyl", (0.26, 0.26, 1.0), (0, 0, 0.5), color="bark", seg=6, taper=0.7)
    b.add("ico", (1.5, 1.5, 1.3), (0, 0, 1.55), color="tl1", sub=1)
    b.add("ico", (1.0, 1.0, 0.9), (0.35, -0.3, 2.05), color="tl2", sub=1)
    b.add("ico", (0.8, 0.8, 0.7), (-0.45, 0.25, 1.25), color="tl3", sub=1)
    return b.join()


def tree_tall():
    b = Builder("tree-tall")
    b.add("cyl", (0.22, 0.22, 1.3), (0, 0, 0.65), color="bark", seg=6, taper=0.7)
    b.add("ico", (1.2, 1.2, 1.3), (0, 0, 1.55), color="tl3", sub=1)
    b.add("ico", (1.0, 1.0, 1.1), (0.1, 0.05, 2.35), color="tl1", sub=1)
    b.add("ico", (0.6, 0.6, 0.6), (-0.05, -0.1, 2.95), color="tl4", sub=1)
    return b.join()


def tree_pine():
    b = Builder("tree-pine")
    b.add("cyl", (0.22, 0.22, 0.6), (0, 0, 0.3), color="bark", seg=6)
    for i, (w, h, z, c) in enumerate(((1.5, 1.1, 0.95, "pine3"), (1.2, 1.0, 1.55, "pine1"), (0.85, 0.9, 2.1, "pine2"))):
        b.add("cone", (w, w, h), (0, 0, z), (0, 0, i * 20), color=c, seg=7)
    return b.join()


def tree_autumn():
    b = Builder("tree-autumn")
    b.add("cyl", (0.24, 0.24, 1.0), (0, 0, 0.5), color="bark", seg=6, taper=0.7)
    b.add("ico", (1.3, 1.3, 1.2), (0, 0, 1.5), color="fall1", sub=1)
    b.add("ico", (0.8, 0.8, 0.75), (0.3, 0.25, 2.0), color="fall2", sub=1)
    return b.join()


def bush():
    b = Builder("bush")
    b.add("ico", (0.8, 0.75, 0.6), (0, 0, 0.25), color="bush1", sub=1)
    b.add("ico", (0.55, 0.55, 0.5), (0.35, 0.15, 0.22), color="bush2", sub=1)
    b.add("ico", (0.5, 0.5, 0.42), (-0.32, -0.12, 0.18), color="bush1", sub=1)
    return b.join()


def bush_flower():
    b = Builder("bush-flower")
    b.add("ico", (0.75, 0.7, 0.55), (0, 0, 0.24), color="bush2", sub=1)
    b.add("ico", (0.45, 0.45, 0.4), (-0.3, 0.2, 0.2), color="bush1", sub=1)
    for x, y, z, c in ((0.1, -0.3, 0.42, "petal_p"), (-0.25, -0.15, 0.45, "petal_w"), (0.28, 0.12, 0.44, "petal_p"),
                       (-0.05, 0.25, 0.5, "petal_w"), (-0.38, 0.28, 0.36, "petal_p")):
        b.add("ico", (0.11, 0.11, 0.08), (x, y, z), color=c, sub=1)
    return b.join()


def rock_big():
    b = Builder("rock-big")
    b.add("ico", (1.1, 0.9, 0.75), (0, 0, 0.25), (0, 0, 15), color="rock1", sub=1)
    b.add("ico", (0.6, 0.55, 0.5), (0.5, -0.3, 0.15), (0, 0, 40), color="rock2", sub=1)
    b.add("ico", (0.55, 0.45, 0.14), (-0.05, 0.05, 0.6), color="mossl", sub=1)
    return b.join()


def rock_small():
    b = Builder("rock-small")
    b.add("ico", (0.45, 0.4, 0.32), (0, 0, 0.1), (0, 0, 20), color="rock3", sub=1)
    b.add("ico", (0.28, 0.25, 0.2), (0.3, 0.15, 0.06), color="rock2", sub=1)
    return b.join()


def flowers():
    b = Builder("flowers")
    spots = ((0, 0, "petal_y"), (0.22, 0.1, "petal_w"), (-0.18, 0.16, "petal_p"), (0.08, -0.22, "petal_w"),
             (-0.24, -0.12, "petal_b"), (0.3, -0.15, "petal_p"))
    for i, (x, y, c) in enumerate(spots):
        h = 0.22 + 0.06 * (i % 3)
        b.add("cyl", (0.025, 0.025, h), (x, y, h / 2), color="stem", seg=4)
        b.add("ico", (0.12, 0.12, 0.06), (x, y, h + 0.02), color=c, sub=1)
    for x, y in ((0.1, 0.05), (-0.1, -0.02), (0.15, -0.1)):
        b.add("cone", (0.12, 0.12, 0.14), (x, y, 0.07), color="tl2", seg=4)
    return b.join()


def mushrooms():
    b = Builder("mushrooms")
    for x, y, s in ((0, 0, 1.0), (0.2, 0.12, 0.7), (-0.15, 0.16, 0.55)):
        b.add("cyl", (0.08 * s, 0.08 * s, 0.18 * s), (x, y, 0.09 * s), color="stalk", seg=6)
        b.add("sphere", (0.3 * s, 0.3 * s, 0.2 * s), (x, y, 0.19 * s), color="cap", seg=8, ring=4)
        b.add("ico", (0.05 * s, 0.05 * s, 0.03 * s), (x + 0.06 * s, y - 0.05 * s, 0.28 * s), color="dot", sub=1)
    return b.join()


def stump():
    b = Builder("stump")
    b.add("cyl", (0.55, 0.55, 0.35), (0, 0, 0.175), color="bark", seg=8, taper=0.85)
    b.add("cyl", (0.44, 0.44, 0.02), (0, 0, 0.355), color="cut", seg=8)
    for a in (20, 140, 260):
        r = math.radians(a)
        b.add("box", (0.3, 0.12, 0.1), (0.3 * math.cos(r), 0.3 * math.sin(r), 0.05), (0, 0, a), color="bark", bevel=0.02)
    return b.join()


def log():
    b = Builder("log")
    b.add("cyl", (0.32, 0.32, 1.3), (0, 0, 0.16), (0, 90, 0), color="bark2", seg=7)
    for x in (-0.655, 0.655):
        b.add("cyl", (0.26, 0.26, 0.02), (x, 0, 0.16), (0, 90, 0), color="cut", seg=7)
    b.add("ico", (0.3, 0.25, 0.1), (0.2, 0, 0.32), color="mossl", sub=1)
    return b.join()


def fence():
    b = Builder("fence")
    for x in (-0.8, 0, 0.8):
        b.add("box", (0.1, 0.1, 0.6), (x, 0, 0.3), color="bark2", bevel=0.015)
    for z in (0.22, 0.45):
        b.add("box", (1.75, 0.06, 0.09), (0, 0, z), color="plank", bevel=0.01)
    return b.join()


def haystack():
    b = Builder("haystack")
    b.add("cyl", (0.9, 0.9, 0.55), (0, 0, 0.275), color="hay", seg=9, taper=0.85)
    b.add("cone", (0.8, 0.8, 0.45), (0, 0, 0.77), color="hay2", seg=9)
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
