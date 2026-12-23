"""Goblin Defend props: gd2-props.glb, the nodes the game clones by name (ds()).

spawn-round   entrance portal, scaled 1.6 by the game, sits at y -0.18
detail-rocks  obstacle rocks, the game normalises the footprint to 0.86
weapon-ammo-arrow    flies with lookAt, so the tip points -Y here (+Z in three)
weapon-ammo-boulder  catapult shot, scaled 0.9

blender -b --python props.py -- [--render]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from gdlib import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RENDER = "--render" in ARGS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")


def spawn():
    b = Builder("spawn-round")
    b.add("cyl", (1.0, 1.0, 0.2), (0, 0, 0.1), color="stone2", seg=12, bevel=0.02)
    b.add("cyl", (0.92, 0.92, 0.04), (0, 0, 0.21), color="stone3", seg=12)
    for i in range(8):  # broken outer kerb
        a = 2 * math.pi * (i + 0.5) / 8
        b.add("box", (0.09, 0.2, 0.09), (0.47 * math.cos(a), 0.47 * math.sin(a), 0.19), (0, 0, math.degrees(a)),
              color="stone3" if i % 2 else "stone", bevel=0.01, taper=0.85)
    b.add("cyl", (0.7, 0.7, 0.02), (0, 0, 0.23), glow="portal", seg=16)
    b.add("cyl", (0.4, 0.4, 0.025), (0, 0, 0.235), color="night", seg=16)
    b.add("cyl", (0.16, 0.16, 0.03), (0, 0, 0.24), glow="portal", seg=12)
    for i in range(3):  # the swirl: three arms curling out of the middle
        for k in range(3):
            a = 2 * math.pi * i / 3 + k * 0.55
            r = 0.1 + k * 0.045
            b.add("box", (0.075, 0.035 - k * 0.007, 0.012), (r * math.cos(a), r * math.sin(a), 0.249),
                  (0, 0, math.degrees(a) + 62), glow="portal")
    for i in range(8):
        a = 2 * math.pi * i / 8
        b.add("box", (0.1, 0.06, 0.04), (0.42 * math.cos(a), 0.42 * math.sin(a), 0.225), (0, 0, math.degrees(a)),
              color="stone", bevel=0.008)
    for i in range(4):
        a = 2 * math.pi * i / 4 + math.pi / 4
        x, y = 0.44 * math.cos(a), 0.44 * math.sin(a)
        b.add("box", (0.1, 0.1, 0.34), (x, y, 0.37), (0, 0, math.degrees(a)), color="stone", bevel=0.012, taper=0.8)
        b.add("cone", (0.06, 0.06, 0.08), (x, y, 0.58), glow="portal", seg=4)
        b.add("cone", (0.05, 0.05, 0.14), (x * 1.12, y * 1.12, 0.5), (0, 0, 0), color="bone", seg=5)
    return b.join()


def rocks():
    b = Builder("detail-rocks")
    b.add("ico", (0.62, 0.55, 0.52), (0, 0.04, 0.2), (14, 8, 20), color="stone3", sub=1, bevel=0.012)
    b.add("ico", (0.38, 0.34, 0.36), (0.26, -0.18, 0.13), (0, 22, 50), color="stone2", sub=1, bevel=0.01)
    b.add("ico", (0.32, 0.3, 0.28), (-0.27, -0.2, 0.1), (20, 0, 80), color="stone", sub=1, bevel=0.01)
    b.add("ico", (0.2, 0.18, 0.14), (-0.1, -0.33, 0.06), color="stone2", sub=1)
    b.add("ico", (0.26, 0.26, 0.12), (-0.05, 0.08, 0.43), color="moss", sub=1)
    b.add("ico", (0.14, 0.14, 0.07), (0.25, -0.16, 0.26), color="moss", sub=1)
    for x, y in ((0.32, 0.22), (-0.34, 0.16), (0.05, -0.36)):
        b.add("cone", (0.08, 0.08, 0.1), (x, y, 0.05), color="grass", seg=4)
    return b.join()


def arrow():
    b = Builder("weapon-ammo-arrow")
    b.add("cyl", (0.03, 0.03, 0.42), (0, 0.02, 0), (90, 0, 0), color="plank", seg=6)
    b.add("cyl", (0.042, 0.042, 0.03), (0, -0.155, 0), (90, 0, 0), color="a_fletch", seg=6)
    b.add("cone", (0.07, 0.07, 0.1), (0, -0.22, 0), (90, 0, 0), color="iron", seg=4)
    for r in (0, 90):
        b.add("wedge", (0.012, 0.1, 0.08), (0, 0.19, 0), (0, r, 0), color="a_fletch")
    return b.join()


def boulder():
    b = Builder("weapon-ammo-boulder")
    b.add("ico", (0.28, 0.26, 0.25), (0, 0, 0), (10, 20, 0), color="stone2", sub=1, bevel=0.01)
    b.add("ico", (0.1, 0.08, 0.1), (-0.09, 0.07, -0.04), color="stone", sub=1)
    b.add("ico", (0.12, 0.1, 0.06), (0.06, -0.04, 0.11), color="stone3", sub=1)
    return b.join()


PAL["a_fletch"] = "#c0493b"
reset()
objs = [spawn(), rocks(), arrow(), boulder()]
path = os.path.join(OUT, "gd2-props.glb")
size = export(path, animations=False)
print("BUILT props %d bytes" % size)

if RENDER:
    for ob, x in zip(objs, (0, 1.4, 2.4, 3.1)):
        ob.location.x = x
    objs[2].location.z = 0.3
    objs[3].location.z = 0.15
    studio(res=(1200, 600), target=(1.5, 0, 0.2), dist=8, elev=45, azim=-20, ortho=4.4)
    ground(size=30)
    render(os.path.join(OUT, "prev-props.png"))
