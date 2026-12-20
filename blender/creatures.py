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


def humanoid(b, p):
    """A biped weighted to root/hips/chest/head/armL/armR/legL/legR.
    p holds proportions and colours; returns the bone list."""
    hip = p.get("hip", 0.5)
    sh = p.get("shoulder", 0.95)       # shoulder height
    sw = p.get("sw", 0.25)             # shoulder half-width
    hz = p.get("headz", 1.12)          # head centre
    hs = p.get("head", 0.36)           # head size
    hy = p.get("heady", 0.0)           # head forward offset (hunch)
    tw, td = p.get("torso", (0.4, 0.28))
    lw = p.get("legw", 0.13)
    aw = p.get("armw", 0.1)
    alen = p.get("arm", 0.5)
    skin, skin2 = p["skin"], p.get("skin2", p["skin"])
    top = p.get("top", skin)           # torso colour
    pants = p.get("pants", skin2)
    boot = p.get("boot", skin2)
    hunch = p.get("hunch", 0)
    bev = 0.025

    # legs: thigh + shin as one tapered block, a foot that points forward
    def leg(s):
        bn = "legL" if s > 0 else "legR"
        x = s * p.get("legx", 0.12)
        if p.get("robe"):
            if p.get("feet", True):
                b.add("box", (lw * 1.1, lw * 1.8, 0.08), (x, -lw * 0.4, 0.04), color=boot, bone=bn, bevel=0.025)
            return
        b.add("box", (lw, lw * 1.1, hip - 0.08), (x, 0, 0.08 + (hip - 0.08) / 2), color=pants, bone=bn, bevel=bev, taper=1.15)
        b.add("box", (lw * 1.15, lw * 1.9, 0.09), (x, -lw * 0.35, 0.045), color=boot, bone=bn, bevel=0.03)
    b.mirror(leg)
    # pelvis and torso
    b.add("box", (tw * 0.95, td * 0.95, 0.16), (0, 0, hip + 0.02), color=pants, bone="hips", bevel=bev)
    tz0, tz1 = hip + 0.08, sh + 0.06
    b.add("box", (tw, td, tz1 - tz0), (0, hy * 0.4, (tz0 + tz1) / 2), rot=(-hunch, 0, 0), color=top, bone="chest", bevel=0.04, taper=p.get("ttaper", 1.12))
    # head
    hb = b.add("box", (hs, hs * 0.92, hs * 0.9), (0, hy, hz), color=skin, bone="head", bevel=0.05)
    # arms hang from the shoulder: upper+fore block, then a hand
    def arm(s):
        bn = "armL" if s > 0 else "armR"
        x = s * (sw + aw * 0.3)
        b.add("box", (aw * 1.35, aw * 1.35, aw * 1.1), (x, hy * 0.3, sh), color=p.get("shoulderc", top), bone=bn, bevel=0.03)
        b.add("box", (aw, aw, alen), (x, hy * 0.3, sh - alen / 2), color=p.get("sleeve", skin), bone=bn, bevel=bev, taper=1.2)
        b.add("box", (aw * 1.25, aw * 1.25, aw * 1.2), (x, hy * 0.3 - 0.01, sh - alen - aw * 0.4), color=p.get("hand", skin), bone=bn, bevel=0.03)
    b.mirror(arm)
    bones = [
        ("root", (0, 0, 0), (0, 0, 0.2), None),
        ("hips", (0, 0, hip), (0, 0, hip + 0.15), "root"),
        ("chest", (0, 0, hip + 0.1), (0, 0, sh), "hips"),
        ("head", (0, hy, sh + 0.05), (0, hy, hz + hs / 2), "chest"),
        ("armL", (sw + aw * 0.3, hy * 0.3, sh), (sw + aw * 0.3, hy * 0.3, sh + 0.12), "chest"),
        ("armR", (-sw - aw * 0.3, hy * 0.3, sh), (-sw - aw * 0.3, hy * 0.3, sh + 0.12), "chest"),
        ("legL", (p.get("legx", 0.12), 0, hip), (p.get("legx", 0.12), 0, hip + 0.12), "hips"),
        ("legR", (-p.get("legx", 0.12), 0, hip), (-p.get("legx", 0.12), 0, hip + 0.12), "hips"),
    ]
    hand = lambda s: (s * (sw + aw * 0.3), hy * 0.3 - 0.01, sh - alen - aw * 0.4)
    return bones, dict(hz=hz, hs=hs, hy=hy, sh=sh, sw=sw, aw=aw, alen=alen, hip=hip, tw=tw, td=td, hand=hand)


def face(b, g, eye="eye_yellow", ears=None, earc=None, teeth=True, nose=None, brow=None):
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46  # face plane
    for s in (-1, 1):
        b.add("box", (hs * 0.2, 0.03, hs * 0.13), (s * hs * 0.21, fy, hz + hs * 0.06), color="black", bone="head", glow=eye)
        if brow:
            b.add("box", (hs * 0.28, 0.05, 0.04), (s * hs * 0.2, fy - 0.005, hz + hs * 0.2), rot=(0, s * 14, 0), color=brow, bone="head", bevel=0.01)
        if ears:
            el = ears
            b.add("cone", (hs * 0.22, hs * 0.12, el), (s * (hs * 0.5 + el * 0.4), hy + 0.02, hz + hs * 0.08), rot=(-10, s * 98, 0), color=earc, bone="head", seg=4)
    if nose:
        b.add("cone", (hs * 0.16, hs * 0.16, hs * 0.22), (0, fy - hs * 0.08, hz - hs * 0.04), rot=(90, 0, 0), color=nose, bone="head", seg=4)
    if teeth:
        b.add("box", (hs * 0.55, 0.03, hs * 0.08), (0, fy, hz - hs * 0.28), color="black", bone="head")
        for s in (-1, 1):
            b.add("cone", (0.04, 0.04, 0.07), (s * hs * 0.17, fy - 0.01, hz - hs * 0.2), rot=(0, 0, 0), color="teeth", bone="head", seg=4)


# ---- animation -------------------------------------------------------------
# Bones point up with roll 0: local X = world X (rot X < 0 swings a limb
# forward, toward -Y), local Y = up (twist), local Z = world -Y (lean).

def walk_biped(rig, swing=32, arm=28, bob=0.035, lean=6, extra=None, n=24, arms_out=0):
    h = n // 2
    k = {
        "legL": [(0, (-swing, 0, 0), None), (h, (swing, 0, 0), None), (n, (-swing, 0, 0), None)],
        "legR": [(0, (swing, 0, 0), None), (h, (-swing, 0, 0), None), (n, (swing, 0, 0), None)],
        "armL": [(0, (arm, 0, arms_out), None), (h, (-arm, 0, arms_out), None), (n, (arm, 0, arms_out), None)],
        "armR": [(0, (-arm, 0, -arms_out), None), (h, (arm, 0, -arms_out), None), (n, (-arm, 0, -arms_out), None)],
        "hips": [(0, (0, 6, 0), (0, 0, 0)), (n // 4, None, (0, bob, 0)), (h, (0, -6, 0), (0, 0, 0)), (3 * n // 4, None, (0, bob, 0)), (n, (0, 6, 0), (0, 0, 0))],
        "chest": [(0, (-lean, -5, 0), None), (h, (-lean, 5, 0), None), (n, (-lean, -5, 0), None)],
        "head": [(0, (0, 4, 0), None), (h, (0, -4, 0), None), (n, (0, 4, 0), None)],
    }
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


def death_biped(rig, extra=None, back=True):
    # Topple over the heels, a small bounce, limbs go slack. The game clamps
    # the last frame and sinks the body away.
    d = 1 if back else -1
    k = {
        "root": [(0, (0, 0, 0), (0, 0, 0)), (4, (d * -8, 0, 0), (0, 0, 0)), (14, (d * -88, 0, 0), (0, 0, 0)), (17, (d * -80, 0, 0), None), (20, (d * -88, 0, 0), None), (30, (d * -88, 0, 0), None)],
        "chest": [(0, (0, 0, 0), None), (6, (12, 0, 0), None), (14, (-6, 0, 6), None), (30, (-6, 0, 6), None)],
        "head": [(0, (0, 0, 0), None), (8, (20, 0, 0), None), (16, (-25, 15, 0), None), (30, (-20, 20, 0), None)],
        "armL": [(0, (0, 0, 0), None), (6, (-120, 0, 30), None), (16, (-150, 0, 70), None), (30, (-150, 0, 75), None)],
        "armR": [(0, (0, 0, 0), None), (6, (-110, 0, -35), None), (16, (-140, 0, -65), None), (30, (-145, 0, -70), None)],
        "legL": [(0, (0, 0, 0), None), (8, (-30, 0, 0), None), (16, (-10, 0, 8), None), (30, (-10, 0, 8), None)],
        "legR": [(0, (0, 0, 0), None), (8, (10, 0, 0), None), (16, (0, 0, -6), None), (30, (0, 0, -6), None)],
    }
    if extra:
        k.update(extra)
    return action(rig, "Death", k, 30)


# ---- creatures -------------------------------------------------------------

def ghoul(b):
    p = dict(skin="ghoul", skin2="ghoul2", top="ghoul", pants="ghoul", boot="ghoul2", hunch=16, heady=-0.1,
             arm=0.5, armw=0.1, hip=0.42, shoulder=0.84, headz=1.06, head=0.46, torso=(0.4, 0.3), ttaper=0.88,
             sleeve="ghoul", hand="ghoul2", legw=0.12)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.3, earc="ghoul2", brow="ghoul2", nose="ghoul2")
    # ragged loincloth wrapped round the hips, rope belt, ribs showing
    b.add("box", (0.42, 0.32, 0.14), (0, 0, 0.42), color="cloth_brown", bone="hips", bevel=0.02, taper=0.95)
    b.add("box", (0.2, 0.05, 0.2), (0, -0.15, 0.3), rot=(-8, 0, 0), color="cloth_brown", bone="hips", bevel=0.01, taper=1.25)
    b.add("box", (0.43, 0.33, 0.04), (0, 0, 0.5), color="rope", bone="hips", bevel=0.01)
    for i in range(3):
        b.add("box", (0.26, 0.03, 0.025), (0, -0.165 + i * 0.012, 0.6 + i * 0.07), color="ghoul2", bone="chest")
    # hunched spine bumps
    for i in range(3):
        b.add("cone", (0.07, 0.07, 0.08), (0, 0.16 - i * 0.01, 0.62 + i * 0.09), rot=(-80, 0, 0), color="ghoul2", bone="chest", seg=4)
    # claws
    for s in (-1, 1):
        for j in (-1, 0, 1):
            b.add("cone", (0.025, 0.025, 0.07), (s * (g["sw"] + 0.03) + j * 0.03, -0.06, g["sh"] - g["alen"] - 0.1), rot=(180, 0, 0), color="bone", bone="armL" if s > 0 else "armR", seg=4)
    return bones, dict(walk=dict(arm=36, swing=30, lean=10, arms_out=6))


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


for n in NAMES or list(CREATURES):
    build(n)
