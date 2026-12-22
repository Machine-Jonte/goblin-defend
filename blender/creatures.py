"""Goblin Defend creatures: one rigged GLB per creature, clips Walk/Idle/Death.

blender -b --python creatures.py -- [names...] [--render]
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from gdlib import *

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RENDER = "--render" in ARGS
NAMES = [a for a in ARGS if not a.startswith("--")]


# Head profiles, in units of the head size: rings of (z, half width, front, back).
# The front stays at -0.46 where the eyes sit, so face() fits all of them.
HEADS = {
    # a wide brow and cheeks over a small chin
    "goblin": [(-0.50, 0.17, -0.40, 0.02), (-0.34, 0.33, -0.47, 0.22), (-0.06, 0.48, -0.46, 0.42), (0.18, 0.52, -0.46, 0.47), (0.38, 0.41, -0.36, 0.42), (0.50, 0.2, -0.16, 0.24)],
    # low forehead, heavy jaw
    "brute": [(-0.50, 0.34, -0.42, 0.12), (-0.28, 0.48, -0.52, 0.32), (0.0, 0.49, -0.46, 0.42), (0.2, 0.46, -0.45, 0.44), (0.36, 0.36, -0.30, 0.38), (0.44, 0.18, -0.12, 0.2)],
    # a round cranium on narrow cheekbones
    "skull": [(-0.40, 0.24, -0.42, 0.05), (-0.16, 0.34, -0.46, 0.28), (0.02, 0.46, -0.46, 0.44), (0.24, 0.5, -0.45, 0.5), (0.42, 0.38, -0.32, 0.4), (0.52, 0.18, -0.14, 0.22)],
    # a great helm: flat sides, a keel at the front
    "helm": [(-0.50, 0.32, -0.46, 0.3, 0.42), (-0.1, 0.44, -0.54, 0.42, 0.42), (0.08, 0.47, -0.48, 0.45, 0.42), (0.34, 0.42, -0.38, 0.42, 0.4), (0.50, 0.2, -0.16, 0.24, 0.4)],
    "block": [(-0.46, 0.42, -0.44, 0.38, 0.2), (0.1, 0.5, -0.46, 0.46, 0.2), (0.45, 0.4, -0.34, 0.4, 0.24)],
}


def profile_at(rings, z):
    if z <= rings[0][0]:
        return rings[0][1:4]
    for a, c in zip(rings, rings[1:]):
        if z <= c[0]:
            t = (z - a[0]) / (c[0] - a[0])
            return tuple(a[i] + (c[i] - a[i]) * t for i in (1, 2, 3))
    return rings[-1][1:4]


def shell(b, g, zs, grow, color, bone="head", back=0.0):
    """Something worn on the head: a bandana, a helmet, a hood. It follows the
    head's own profile, `grow` (head units) outside it."""
    rings = []
    for z in zs:
        w, yf, yb = profile_at(HEADS[g["kind"]], z)
        rings.append((z + (grow if z >= 0.49 else 0), w + grow, yf - grow, yb + grow + back))
    hs = g["hs"]
    return b.add("loft", (hs, hs, hs), (0, g["hy"], g["hz"]), pts=rings, color=color, bone=bone)


def limb(b, p0, p1, w0, w1, color, bone, bevel=0.02):
    """A bevelled block from p0 to p1, w0 wide at p0 and w1 at p1."""
    d = [p1[i] - p0[i] for i in range(3)]
    ln = math.sqrt(sum(c * c for c in d))
    rx = -math.degrees(math.asin(d[1] / ln))
    ry = math.degrees(math.atan2(d[0], d[2]))
    mid = tuple((p0[i] + p1[i]) / 2 for i in range(3))
    b.add("box", (w0, w0, ln), mid, rot=(rx, ry, 0), color=color, bone=bone, bevel=bevel, taper=w1 / w0)


def humanoid(b, p):
    """A biped weighted to root/hips/chest/head/armL/armR/legL/legR.
    p holds proportions and colours; returns the bone list."""
    hip = p.get("hip", 0.5)
    sh = p.get("shoulder", 0.95)       # shoulder height
    sw = p.get("sw", 0.25)             # shoulder half-width
    hz = p.get("headz", 1.12)          # head centre
    hs = p.get("head", 0.36)           # head size
    hy = p.get("heady", 0.0)           # head forward offset (hunch)
    kind = p.get("kind", "goblin")     # head profile, None when a hood hides it
    tw, td = p.get("torso", (0.4, 0.28))
    lw = p.get("legw", 0.13)
    aw = p.get("armw", 0.1)
    alen = p.get("arm", 0.5)
    bend = p.get("bend", (50, 50))     # how far each forearm (left, right) reaches forward from hanging
    out = p.get("out", 0.06)           # how far the elbows stand off the body
    skin, skin2 = p["skin"], p.get("skin2", p["skin"])
    top = p.get("top", skin)           # torso colour
    pants = p.get("pants", skin2)
    boot = p.get("boot", skin2)
    hunch = p.get("hunch", 0)
    lx = p.get("legx", 0.12)

    # legs: ankle, calf, a knee that pushes forward, thigh; and a foot
    def leg(s):
        bn = "legL" if s > 0 else "legR"
        x = s * lx
        if p.get("robe"):
            if p.get("feet", True):
                b.add("box", (lw * 1.1, lw * 1.8, 0.08), (x, -lw * 0.4, 0.04), color=boot, bone=bn, bevel=0.025)
            return
        h = hip + 0.04
        b.add("loft", (lw, lw, h), (x, 0, 0), pts=[(0.12, 0.40, -0.40, 0.44), (0.34, 0.50, -0.50, 0.58), (0.52, 0.46, -0.66, 0.40), (0.98, 0.62, -0.60, 0.62)], color=pants, bone=bn)
        b.add("box", (lw * 1.3, lw * 2.0, 0.1), (x + s * 0.01, -lw * 0.4, 0.05), rot=(0, 0, s * 8), color=boot, bone=bn, bevel=0.03, taper=0.85)
    b.mirror(leg)
    # pelvis, then a torso with a waist, a ribcage and sloping shoulders
    b.add("box", (tw * 0.92, td * 0.92, 0.16), (0, 0, hip + 0.02), color=pants, bone="hips", bevel=0.025)
    tz0, tz1 = hip + 0.06, sh + 0.09
    tt = p.get("ttaper", 1.12)
    b.add("loft", (tw, td, tz1 - tz0), (0, hy * 0.4, (tz0 + tz1) / 2), rot=(hunch, 0, 0), color=top, bone="chest",
          pts=[(-0.5, 0.45, -0.44, 0.44), (-0.18, 0.47, -0.48, 0.46), (0.22, 0.53 * tt, -0.53 * tt, 0.50 * tt), (0.4, 0.50 * tt, -0.42 * tt, 0.46 * tt), (0.5, 0.26 * tt, -0.24 * tt, 0.28 * tt)])
    if kind:
        b.add("loft", (hs, hs, hs), (0, hy, hz), pts=HEADS[kind], color=skin, bone="head")
    # arms: shoulder cap, upper arm down and out, forearm bent forward, fist
    ax, ay = sw + aw * 0.3, hy * 0.3
    def joints(s):
        bd = math.radians(bend[0 if s > 0 else 1])
        el = (s * (ax + out), ay + 0.05, sh - alen * 0.46)
        fl = alen * 0.5
        return (s * ax, ay, sh), el, (el[0] - s * 0.015, el[1] - math.sin(bd) * fl, el[2] - math.cos(bd) * fl)
    def arm(s):
        bn = "armL" if s > 0 else "armR"
        s0, el, hd = joints(s)
        b.add("box", (aw * 1.5, aw * 1.5, aw * 1.2), (s0[0], s0[1], s0[2] + 0.01), rot=(0, s * 12, 0), color=p.get("shoulderc", top), bone=bn, bevel=0.03, taper=0.8)
        limb(b, s0, (el[0], el[1], el[2] - aw * 0.2), aw * 1.12, aw * 0.92, p.get("sleeve", skin), bn)
        limb(b, el, hd, aw * 0.95, aw * 1.15, p.get("fore", p.get("sleeve", skin)), bn)
        b.add("box", (aw * 1.35, aw * 1.45, aw * 1.2), hd, rot=(-bend[0 if s > 0 else 1], 0, 0), color=p.get("hand", skin), bone=bn, bevel=0.03)
    b.mirror(arm)
    bones = [
        ("root", (0, 0, 0), (0, 0, 0.2), None),
        ("hips", (0, 0, hip), (0, 0, hip + 0.15), "root"),
        ("chest", (0, 0, hip + 0.1), (0, 0, sh), "hips"),
        ("head", (0, hy, sh + 0.05), (0, hy, hz + hs / 2), "chest"),
        ("armL", (ax, ay, sh), (ax, ay, sh + 0.12), "chest"),
        ("armR", (-ax, ay, sh), (-ax, ay, sh + 0.12), "chest"),
        ("legL", (lx, 0, hip), (lx, 0, hip + 0.12), "hips"),
        ("legR", (-lx, 0, hip), (-lx, 0, hip + 0.12), "hips"),
    ]
    return bones, dict(hz=hz, hs=hs, hy=hy, sh=sh, sw=sw, aw=aw, alen=alen, hip=hip, tw=tw, td=td, kind=kind,
                       hand=lambda s: joints(s)[2], elbow=lambda s: joints(s)[1], ax=ax, ay=ay)


def bracer(b, g, s, color, w=1.3, t=0.55, ln=0.4):
    """A cuff round the forearm, t of the way from the elbow to the fist."""
    el, hd = g["elbow"](s), g["hand"](s)
    at = lambda k: tuple(el[i] + (hd[i] - el[i]) * k for i in range(3))
    limb(b, at(t - ln / 2), at(t + ln / 2), g["aw"] * w, g["aw"] * w * 1.12, color, "armL" if s > 0 else "armR", bevel=0.01)


def face(b, g, eye="eye_yellow", ears=None, earc=None, teeth=True, nose=None, brow=None):
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46  # face plane
    for s in (-1, 1):
        b.add("box", (hs * 0.2, 0.03, hs * 0.13), (s * hs * 0.21, fy, hz + hs * 0.06), color="black", bone="head", glow=eye)
        if brow:
            b.add("box", (hs * 0.28, 0.05, 0.04), (s * hs * 0.2, fy - 0.005, hz + hs * 0.2), rot=(0, s * 14, 0), color=brow, bone="head", bevel=0.01)
        if ears:
            el = ears
            b.add("cone", (hs * 0.2, hs * 0.3, el), (s * (hs * 0.46 + el * 0.42), hy + 0.05, hz + hs * 0.08), rot=(0, s * 84, s * 16), color=earc, bone="head", seg=4)
    if nose:
        b.add("cone", (hs * 0.16, hs * 0.16, hs * 0.22), (0, fy - hs * 0.08, hz - hs * 0.04), rot=(90, 0, 0), color=nose, bone="head", seg=4)
    if teeth:
        b.add("box", (hs * 0.55, 0.03, hs * 0.08), (0, fy, hz - hs * 0.28), color="black", bone="head")
        for s in (-1, 1):
            b.add("cone", (0.04, 0.04, 0.07), (s * hs * 0.17, fy - 0.01, hz - hs * 0.2), rot=(0, 0, 0), color="teeth", bone="head", seg=4)


# ---- animation -------------------------------------------------------------
# Bones point up with roll 0: local X = world X (rot X < 0 swings a limb
# forward, toward -Y), local Y = up (twist), local Z = world -Y (lean).

def walk_biped(rig, swing=32, arm=28, bob=0.035, lean=6, extra=None, n=24, arms_out=0, sway=0.02, roll=3, lift=0.05, arm_r=None, nod=2):
    """One stride in n frames, sampled from sines so nothing stops dead at the
    ends of a swing. The foot lifts while its leg comes forward, the hips shift
    over the standing leg, and arms and head trail the hips a little. sway, roll
    and lift are what tell a troll's trudge from a runner's scurry; arm_r is a
    smaller swing for the hand that carries a weapon."""
    if arm_r is None:
        arm_r = arm
    k = {bn: [] for bn in ("legL", "legR", "armL", "armR", "hips", "chest", "head")}
    for f in range(0, n + 1, 2):
        t = 2 * math.pi * f / n
        c, s = math.cos(t), math.sin(t)
        ca, c2 = math.cos(t - 0.45), math.cos(2 * t - 0.5)
        k["legL"].append((f, (-swing * c, 0, 0), (0, lift * max(0.0, -s), 0)))
        k["legR"].append((f, (swing * c, 0, 0), (0, lift * max(0.0, s), 0)))
        k["armL"].append((f, (arm * ca, 0, arms_out), None))
        k["armR"].append((f, (-arm_r * ca, 0, -arms_out), None))
        k["hips"].append((f, (0, 7 * c, -roll * s), (sway * s, bob * abs(s) - bob * 0.3, 0)))
        k["chest"].append((f, (lean + nod * c2, -9 * ca, roll * 1.3 * s), None))
        k["head"].append((f, (-lean * 0.5 - nod * c2, 4 * ca, -roll * 0.6 * s), None))
    if extra:
        k.update(extra)
    return action(rig, "Walk", k, n)


def idle_biped(rig, extra=None, n=48):
    k = {
        "chest": [(0, (0, 0, 0), None, 1.0), (n // 2, (-3, 0, 0), None, (1.03, 1.0, 1.03)), (n, (0, 0, 0), None, 1.0)],
        "head": [(0, (0, -6, 0), None), (n // 2, (4, 6, 0), None), (n, (0, -6, 0), None)],
        "armL": [(0, (0, 0, 4), None), (n // 2, (-4, 0, 8), None), (n, (0, 0, 4), None)],
        "armR": [(0, (0, 0, -4), None), (n // 2, (-4, 0, -8), None), (n, (0, 0, -4), None)],
        "hips": [(0, None, (0, 0, 0)), (n // 2, None, (0, -0.015, 0)), (n, None, (0, 0, 0))],
    }
    if extra:
        k.update(extra)
    return action(rig, "Idle", k, n)


# Last poses. The game clamps the last frame and sinks the body away.
DEATHS = {
    # thrown over the heels, a small bounce, limbs go slack
    "back": {
        "root": [(0, (0, 0, 0), (0, 0, 0)), (4, (8, 0, 0), (0, 0.03, 0)), (13, (-84, 0, 0), (0, 0.04, 0)), (17, (-78, 0, 0), (0, 0.09, 0)), (21, (-88, 0, 0), (0, 0.04, 0)), (30, (-88, 0, 0), (0, 0.04, 0))],
        "chest": [(0, (0, 0, 0), None), (6, (18, 0, 0), None), (14, (-6, 0, 6), None), (30, (-6, 0, 6), None)],
        "head": [(0, (0, 0, 0), None), (5, (25, 0, 0), None), (14, (-25, 15, 0), None), (18, (5, 18, 0), None), (30, (-15, 24, 0), None)],
        "armL": [(0, (0, 0, 0), None), (7, (-110, 0, 30), None), (16, (-140, 0, 70), None), (30, (-140, 0, 75), None)],
        "armR": [(0, (0, 0, 0), None), (7, (-100, 0, -35), None), (16, (-130, 0, -65), None), (30, (-130, 0, -70), None)],
        "legL": [(0, (0, 0, 0), None), (9, (-45, 0, 0), None), (17, (-8, 0, 10), None), (30, (-10, 0, 10), None)],
        "legR": [(0, (0, 0, 0), None), (9, (-15, 0, 0), None), (17, (0, 0, -6), None), (30, (0, 0, -8), None)],
    },
    # spun round by the last hit and flung on its side
    "spin": {
        "root": [(0, (0, 0, 0), (0, 0, 0)), (4, (0, 50, 6), (0, 0.10, 0)), (9, (0, 150, 40), (0, 0.22, 0)), (15, (0, 215, 84), (0, 0.10, 0)), (18, (0, 220, 78), (0, 0.14, 0)), (22, (0, 222, 86), (0, 0.10, 0)), (30, (0, 222, 86), (0, 0.10, 0))],
        "chest": [(0, (0, 0, 0), None), (6, (10, 25, 0), None), (16, (14, -10, 0), None), (30, (16, -12, 0), None)],
        "head": [(0, (0, 0, 0), None), (6, (10, 40, 0), None), (16, (20, -25, 10), None), (30, (24, -30, 12), None)],
        "armL": [(0, (0, 0, 0), None), (6, (-30, 0, 95), None), (16, (-70, 0, 40), None), (30, (-75, 0, 30), None)],
        "armR": [(0, (0, 0, 0), None), (6, (-30, 0, -95), None), (16, (-90, 0, -50), None), (30, (-95, 0, -45), None)],
        "legL": [(0, (0, 0, 0), None), (8, (-40, 0, 20), None), (16, (-35, 0, 4), None), (30, (-35, 0, 2), None)],
        "legR": [(0, (0, 0, 0), None), (8, (40, 0, -20), None), (16, (25, 0, -4), None), (30, (25, 0, -2), None)],
    },
    # the knees go, a sway, then a heavy fall on the face
    "front": {
        "root": [(0, (0, 0, 0), (0, 0, 0)), (6, (-6, 0, 0), (0, -0.04, 0)), (11, (10, 0, 4), (0, -0.16, 0)), (15, (18, 0, -3), (0, -0.16, 0)), (22, (86, 0, 0), (0, 0.1, 0)), (25, (81, 0, 0), (0, 0.13, 0)), (30, (87, 0, 0), (0, 0.1, 0))],
        "chest": [(0, (0, 0, 0), None), (6, (-12, 0, 0), None), (15, (12, 0, 0), None), (22, (0, 0, 0), None), (30, (0, 0, 0), None)],
        "head": [(0, (0, 0, 0), None), (6, (-22, 0, 0), None), (15, (22, 0, 8), None), (22, (-18, 24, 0), None), (30, (-14, 34, 0), None)],
        "armL": [(0, (0, 0, 0), None), (6, (-30, 0, 40), None), (15, (12, 0, 14), None), (22, (-120, 0, 45), None), (30, (-125, 0, 50), None)],
        "armR": [(0, (0, 0, 0), None), (6, (-30, 0, -40), None), (15, (12, 0, -14), None), (22, (-100, 0, -55), None), (30, (-105, 0, -60), None)],
        "legL": [(0, (0, 0, 0), None), (11, (34, 0, 4), None), (15, (30, 0, 4), None), (22, (0, 0, 8), None), (30, (0, 0, 10), None)],
        "legR": [(0, (0, 0, 0), None), (11, (28, 0, -4), None), (15, (24, 0, -4), None), (22, (0, 0, -8), None), (30, (0, 0, -10), None)],
    },
    # whatever held it together lets go: the body drops into a heap and the head rolls off
    "crumble": {
        "root": [(0, None, (0, 0, 0)), (30, None, (0, 0, 0))],
        "hips": [(0, (0, 0, 0), (0, 0, 0)), (4, (0, 0, 5), (0, 0.03, 0)), (12, (0, 14, -8), (0, -0.33, 0)), (15, (0, 16, -4), (0, -0.28, 0)), (18, (0, 16, -8), (0, -0.33, 0)), (30, (0, 16, -8), (0, -0.33, 0))],
        "chest": [(0, (0, 0, 0), None), (4, (-10, 0, 0), None), (13, (26, 0, 10), (0, -0.08, 0)), (18, (62, 0, 16), (0, -0.12, 0)), (30, (66, 0, 16), (0, -0.12, 0))],
        "head": [(0, (0, 0, 0), (0, 0, 0)), (5, (0, 0, 0), (0, 0.10, 0)), (12, (40, 40, 0), (0.16, 0.06, 0.1)), (18, (120, 70, 30), (0.30, 0.10, 0.34)), (24, (200, 90, 60), (0.42, 0.12, 0.36)), (30, (214, 96, 66), (0.44, 0.12, 0.36))],
        "armL": [(0, (0, 0, 0), None), (6, (-40, 0, 50), None), (16, (-60, 0, 74), (0.08, -0.1, 0)), (30, (-60, 0, 78), (0.08, -0.1, 0))],
        "armR": [(0, (0, 0, 0), None), (6, (-30, 0, -50), None), (16, (-50, 0, -70), (-0.1, -0.1, 0)), (30, (-50, 0, -74), (-0.1, -0.1, 0))],
        "legL": [(0, (0, 0, 0), None), (12, (-74, 0, 26), None), (30, (-80, 0, 30), None)],
        "legR": [(0, (0, 0, 0), None), (12, (66, 0, -30), None), (30, (74, 0, -34), None)],
    },
}


def death_biped(rig, extra=None, back=True):
    """extra["style"] names one of DEATHS; its other keys replace whole bones."""
    extra = dict(extra or {})
    k = dict(DEATHS[extra.pop("style", "back" if back else "front")])
    k.update(extra)
    return action(rig, "Death", k, 30)


# ---- creatures -------------------------------------------------------------

def ghoul(b):
    # The commonest creature: hunched, long-armed, all claws and ears.
    p = dict(skin="ghoul", skin2="ghoul2", top="ghoul2", pants="ghoul2", boot="ghoul3", hunch=16, heady=-0.13,
             arm=0.56, armw=0.1, hip=0.42, shoulder=0.84, headz=1.04, head=0.46, torso=(0.42, 0.3), ttaper=1.0,
             sleeve="ghoul", hand="ghoul3", legw=0.12, shoulderc="ghoul", bend=(62, 48), out=0.09)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.32, earc="ghoul3", brow="ghoul3", nose="ghoul2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # torn cloth round the hips, a rope belt, ribs
    b.add("box", (0.42, 0.32, 0.14), (0, 0, 0.42), color="cloth_brown", bone="hips", bevel=0.02, taper=0.95)
    for (x, l, r) in [(-0.1, 0.16, 6), (0.03, 0.22, -3), (0.14, 0.13, -8)]:
        b.add("box", (0.12, 0.04, l), (x, -0.155, 0.37 - l / 2), rot=(-8, r, 0), color="cloth_brown", bone="hips", taper=1.3)
    b.add("box", (0.43, 0.33, 0.04), (0, 0, 0.5), color="rope", bone="hips", bevel=0.01)
    for i in range(3):
        b.add("box", (0.28, 0.03, 0.03), (0, -0.165 - i * 0.022, 0.6 + i * 0.075), color="ghoul", bone="chest")
    # bony ridge from the crown down the hunched back: the line you see from above
    for (y, z, h, bn) in [(hy + 0.06, hz + 0.25, 0.12, "head"), (hy + 0.19, hz + 0.17, 0.13, "head"), (0.1, 0.94, 0.15, "chest"), (0.15, 0.82, 0.14, "chest"), (0.165, 0.7, 0.12, "chest")]:
        b.add("cone", (0.07, 0.11, h), (0, y, z), rot=(-24 if bn == "head" else -58, 0, 0), color="bone2", bone=bn, seg=4)
    for s in (-1, 1):
        x, y, z = g["hand"](s)
        for j in (-1, 0, 1):
            b.add("cone", (0.034, 0.034, 0.14), (x + j * 0.042, y - 0.1, z - 0.04), rot=(68, 0, j * 8), color="bone", bone="armL" if s > 0 else "armR", seg=4)
    return bones, dict(walk=dict(arm=30, swing=30, lean=12, arms_out=6, sway=0.035, roll=6, lift=0.05), death={"style": "back"})


CREATURES = {"ghoul": ghoul}
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "roster.py")).read())


def build(name):
    reset()
    b = Builder(name)
    bones, anim = CREATURES[name](b)
    mesh = b.join()
    rig = armature(name, bones)
    bind(mesh, rig)
    if "custom" in anim:
        anim["custom"](rig)
    else:
        walk_biped(rig, **anim.get("walk", {}))
        idle_biped(rig, extra=anim.get("idle"))
        death_biped(rig, extra=anim.get("death"), back=anim.get("back", True))
    path = os.path.join(OUT, "gd2-%s.glb" % name)
    size = export(path)
    tris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)
    print("BUILT %s %d bytes %d tris" % (name, size, tris))
    if RENDER:
        studio(res=(700, 700), target=(0, 0, 0.62), dist=3.0)
        ground()
        ad = rig.animation_data
        # three poses side by side: rest, mid-walk, dead
        ad.action = bpy.data.actions["Walk"]
        bpy.context.scene.frame_set(6)
        render(os.path.join(OUT, "prev-%s-walk.png" % name))
        bpy.context.scene.frame_set(0)
        render(os.path.join(OUT, "prev-%s-walk0.png" % name))
        ad.action = bpy.data.actions["Death"]
        bpy.context.scene.frame_set(30)
        render(os.path.join(OUT, "prev-%s-death.png" % name))
        ad.action = None
        for pb in rig.pose.bones:
            pb.rotation_euler = (0, 0, 0)
        bpy.context.scene.frame_set(0)
        render(os.path.join(OUT, "prev-%s-rest.png" % name))


if not globals().get("GD_NOBUILD"):
    for n in NAMES or list(CREATURES):
        build(n)
