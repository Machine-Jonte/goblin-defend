"""Bones, weights and clips for the goblin, and the game file.

blender -b out/low.blend --python rig.py
blender -b out/toon_low.blend --python rig.py -- toon     (the cartoon one, same bones)
blender -b out/reforged_low.blend --python rig.py -- reforged     (the Reforged-style one, same bones and clips)
blender -b out/lowpoly_low.blend --python rig.py -- lowpoly     (the low-poly one)
Writes out/rigged.blend (clay and low mesh on one skeleton) and out/goblin.glb.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
scene = bpy.context.scene
P = lambda x, f, z: Vector((x, -f, z))
SH, EL, WR = (.158, 0, .742), (.262, -.012, .612), (.352, .035, .482)
HAND = (.402, .055, .395)
TOON = "toon" in sys.argv
REFORGED = "reforged" in sys.argv
LOWPOLY = "lowpoly" in sys.argv
NAME = "lowpoly" if LOWPOLY else "toon" if TOON else "reforged" if REFORGED else "goblin"
HIP, KNEE, ANKLE, BALL, TOE = (.078, 0, .405), (.112, .035, .245), (.118, -.02, .085), (.124, .072, .03), (.128, .16, .02)

# name: (head, tail, parent)
BONES = {
    "root": ((0, 0, 0), (0, .1, 0), None),
    "hips": ((0, 0, .43), (0, 0, .53), "root"), "spine": ((0, 0, .53), (0, 0, .64), "hips"), "chest": ((0, 0, .64), (0, -.01, .785), "spine"),
    "neck": ((0, -.01, .785), (0, .015, .87), "chest"), "head": ((0, .015, .87), (0, .03, 1.2), "neck"),
    "cap1": ((.012, -.15, 1.2), (.036, -.255, 1.175), "head"), "cap2": ((.036, -.255, 1.175), (.058, -.325, 1.03), "cap1"),
    "scarf1": ((.065, -.11, .80), (.08, -.24, .79), "chest"), "scarf2": ((.08, -.24, .79), (.09, -.38, .775), "scarf1"), "scarf3": ((.09, -.38, .775), (.09, -.57, .765), "scarf2"),
    "loinF": ((.01, .135, .47), (.01, .15, .21), "hips"), "loinB": ((-.006, -.135, .47), (-.006, -.16, .24), "hips"),
}
EAR = (.175, .03, 1.01), (.53, -.075, 1.105)
NECK, FACE, EARX, EARZ = .80, .845, .175, .86           # where the head starts, and the ears
if TOON:
    SH, EL, WR, HAND = (.105, 0, .505), (.205, -.012, .425), (.292, .03, .335), (.345, .05, .265)
    HIP, KNEE, ANKLE, BALL, TOE = (.066, 0, .30), (.086, .022, .185), (.092, -.012, .075), (.108, .085, .035), (.115, .17, .025)
    EAR = (.20, .02, .805), (.60, -.11, .975)
    NECK, FACE, EARX, EARZ = .555, .585, .205, .70
    BONES.update({
        "hips": ((0, 0, .32), (0, 0, .39), "root"), "spine": ((0, 0, .39), (0, 0, .455), "hips"), "chest": ((0, 0, .455), (0, 0, .55), "spine"),
        "neck": ((0, 0, .55), (0, .01, .60), "chest"), "head": ((0, .01, .60), (0, .02, .95), "neck"),
        "cap1": ((.01, -.17, 1.08), (.03, -.32, 1.09), "head"), "cap2": ((.03, -.32, 1.09), (.075, -.50, .85), "cap1"),
        "scarf1": ((.08, -.13, .575), (.10, -.24, .58), "chest"), "scarf2": ((.10, -.24, .58), (.115, -.37, .57), "scarf1"), "scarf3": ((.115, -.37, .57), (.13, -.55, .59), "scarf2"),
        "loinF": ((0, .14, .365), (0, .19, .12), "hips"), "loinB": ((0, -.14, .365), (0, -.19, .2), "hips"),
    })
if LOWPOLY:
    SH, EL, WR, HAND = (.128, -.004, .645), (.222, -.022, .545), (.306, .032, .440), (.350, .055, .365)
    HIP, KNEE, ANKLE, BALL, TOE = (.074, 0, .375), (.104, .036, .225), (.110, -.022, .080), (.116, .085, .030), (.122, .16, .02)
    EAR = (.17, .01, .89), (.57, -.13, 1.02)
    NECK, FACE, EARX, EARZ = .70, .735, .17, .80
    BONES.update({
        "hips": ((0, 0, .39), (0, 0, .47), "root"), "spine": ((0, 0, .47), (0, 0, .56), "hips"), "chest": ((0, 0, .56), (0, 0, .69), "spine"),
        "neck": ((0, 0, .69), (0, .01, .75), "chest"), "head": ((0, .01, .75), (0, .02, 1.1), "neck"),
        "cap1": ((.02, -.13, 1.19), (.056, -.268, 1.168), "head"), "cap2": ((.056, -.268, 1.168), (.086, -.352, .99), "cap1"),
        "scarf1": ((.07, -.11, .72), (.085, -.21, .735), "chest"), "scarf2": ((.085, -.21, .735), (.10, -.32, .72), "scarf1"), "scarf3": ((.10, -.32, .72), (.11, -.46, .73), "scarf2"),
        "loinF": ((0, .13, .385), (0, .18, .15), "hips"), "loinB": ((0, -.12, .385), (0, -.17, .24), "hips"),
    })
for s, k in ((".L", 1), (".R", -1)):
    m = lambda q: (q[0] * k, q[1], q[2])
    BONES.update({
        "ear" + s: (m(EAR[0]), m(EAR[1]), "head"),
        "arm" + s: (m(SH), m(EL), "chest"), "fore" + s: (m(EL), m(WR), "arm" + s), "hand" + s: (m(WR), m(HAND), "fore" + s),
        "thigh" + s: (m(HIP), m(KNEE), "hips"), "shin" + s: (m(KNEE), m(ANKLE), "thigh" + s), "foot" + s: (m(ANKLE), m(BALL), "shin" + s), "toe" + s: (m(BALL), m(TOE), "foot" + s),
    })
arm = bpy.data.objects.new("rig", bpy.data.armatures.new("rig"))
scene.collection.objects.link(arm)


def only(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


only(arm)
bpy.ops.object.mode_set(mode="EDIT")
for name, (h, t, parent) in BONES.items():
    b = arm.data.edit_bones.new(name)
    b.head, b.tail = P(*h), P(*t)
    b.roll = 0
    if parent:
        b.parent = arm.data.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")
names = list(BONES)
ix = {n: i for i, n in enumerate(names)}

# ================= weights =================
# Heat from the bones, on a light copy of the whole skin; everything else reads from it.
skin = bpy.data.objects["skin"]
soft = ("root", "cap1", "cap2", "scarf1", "scarf2", "scarf3", "loinF", "loinB")
for n in soft:
    arm.data.bones[n].use_deform = False
for quads in (9000, 8000, 10000, 7000, 12000, 6000):   # the heat solver gives up on some meshes: try the next
    proxy = bpy.data.objects.new("proxy", skin.data.copy())
    scene.collection.objects.link(proxy)
    d = proxy.modifiers.new("d", "DECIMATE")
    d.ratio = quads / (len(proxy.data.polygons) * 2)
    only(proxy)
    bpy.ops.object.modifier_apply(modifier="d")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=.0008)
    bpy.ops.mesh.dissolve_degenerate(threshold=.0005)
    bpy.ops.mesh.delete_loose()
    bpy.ops.object.mode_set(mode="OBJECT")
    only(proxy, arm)
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    W = np.zeros((len(proxy.data.vertices), len(names)))
    gi = {g.index: ix[g.name] for g in proxy.vertex_groups if g.name in ix}
    for v in proxy.data.vertices:
        for g in v.groups:
            if g.group in gi:
                W[v.index, gi[g.group]] = g.weight
    bare = W.sum(1) < 1e-3
    print("proxy", len(W), "without weights", int(bare.sum()))
    if bare.mean() < .1:
        break
    bpy.data.objects.remove(proxy)
for n in soft[1:]:
    arm.data.bones[n].use_deform = True
arm.data.bones["root"].use_deform = False
co = np.array([v.co for v in proxy.data.vertices])
if bare.any():
    ok = np.nonzero(~bare)[0]
    for i in np.nonzero(bare)[0]:
        W[i] = W[ok[np.argmin(((co[ok] - co[i]) ** 2).sum(1))]]
# Face and ears: the head is hard, the ear bends from its root on.
face = np.clip((co[:, 2] - FACE) / .05, 0, 1) * (np.hypot(co[:, 0], 0) < .7)
ears = np.clip((np.abs(co[:, 0]) - EARX) / .12, 0, 1) * (co[:, 2] > EARZ)
hard = np.zeros_like(W)
hard[:, ix["head"]] = 1 - ears
hard[:, ix["ear.L"]] = ears * (co[:, 0] > 0)
hard[:, ix["ear.R"]] = ears * (co[:, 0] < 0)
W = W * (1 - face[:, None]) + hard * face[:, None]
W[:, ix["head"]] *= co[:, 2] > NECK
W /= W.sum(1, keepdims=True)
edges = np.array([e.vertices[:] for e in proxy.data.edges])
for _ in range(4):                               # rounder joints
    s, n = np.zeros_like(W), np.zeros(len(W))
    np.add.at(s, edges[:, 0], W[edges[:, 1]]), np.add.at(s, edges[:, 1], W[edges[:, 0]])
    np.add.at(n, edges.ravel(), 1)
    W = W * .5 + s / np.maximum(n, 1)[:, None] * .5
tree = BVHTree.FromPolygons(co.tolist(), [p.vertices[:] for p in proxy.data.polygons])
polys = [p.vertices[:] for p in proxy.data.polygons]


def from_skin(q):
    out = np.zeros((len(q), len(names)))
    for i, c in enumerate(q):
        at, _, f, _ = tree.find_nearest(Vector(c))
        v = list(polys[f])
        k = 1 / (np.linalg.norm(co[v] - np.array(at), axis=1) + 1e-4)
        out[i] = (W[v] * k[:, None]).sum(0) / k.sum()
    return out


def one(q, bone):
    out = np.zeros((len(q), len(names)))
    out[:, ix[bone]] = 1
    return out


ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))


def chain(q, along, stops, first):
    """Weight handed on from bone to bone along a line."""
    out = one(q, first)
    for (a, b, bone) in stops:
        t = ramp(along, a, b)[:, None]
        out = out * (1 - t) + one(q, bone) * t
    return out


HEAD = ("rim", "stitches", "brows", "eye", "mouth", "tongue", "fang", "patch")


def weigh_toon(part, q):
    x, f, z = q[:, 0], -q[:, 1], q[:, 2]
    pick = lambda bone: sum(one(q, bone + s) * ((x > 0) == (s == ".L"))[:, None] for s in (".L", ".R"))
    if part.startswith(HEAD):
        return one(q, "head")
    if part in ("skin", "belly", "strap") or part.startswith("inner"):
        return from_skin(q)
    if part == "cap":
        return chain(q, -f, ((.13, .25, "cap1"), (.30, .42, "cap2")), "head")
    if part in ("acorn", "cup"):
        return one(q, "cap2")
    if part == "scarf":
        return one(q, "chest") * .6 + one(q, "neck") * .4
    if part == "tails":
        return chain(q, -f, ((.12, .18, "scarf1"), (.22, .30, "scarf2"), (.34, .42, "scarf3")), "chest")
    if part == "hide":
        t = (ramp(-z, -.36, -.25) * .45)[:, None] * ramp(np.abs(x), .0, .06)[:, None]
        return one(q, "hips") * (1 - t) + pick("thigh") * t
    if part in ("flap", "belt"):
        t = ramp(-z, -.36, -.30)[:, None]
        return one(q, "hips") * (1 - t) + one(q, "loinF") * t
    if part == "button":
        return np.where((z > .4)[:, None], one(q, "chest"), one(q, "hips"))
    if part.startswith("pouch"):
        return one(q, "hips")
    return {"armbands": lambda: pick("fore"), "shinbands": lambda: pick("shin"), "claws": lambda: pick("toe"), "rings": lambda: pick("ear"),
            "blade": lambda: one(q, "hand.R"), "grip": lambda: one(q, "hand.R")}[part]()


def weigh_lowpoly(part, q):
    x, f, z = q[:, 0], -q[:, 1], q[:, 2]
    if part in ("head", "eyes", "teeth"):
        return one(q, "head")
    if part == "ears":
        return from_skin(q)
    if part == "cap":
        return chain(q, -f, ((.12, .21, "cap1"), (.26, .34, "cap2")), "head")
    if part == "tails":
        return chain(q, -f, ((.10, .15, "scarf1"), (.19, .24, "scarf2"), (.29, .36, "scarf3")), "chest")
    if part in ("flap", "belt"):
        t = ramp(-z, -.385, -.32)[:, None]
        return one(q, "hips") * (1 - t) + one(q, "loinF") * t
    if part == "hide":
        t = (ramp(-z, -.385, -.27) * .5)[:, None] * ramp(np.abs(x), .0, .07)[:, None]
        return one(q, "hips") * (1 - t) + sum(one(q, "thigh" + s) * ((x > 0) == (s == ".L"))[:, None] for s in (".L", ".R")) * t
    return weigh_toon(part, q)


def weigh_reforged(part, q):
    """The gear only this one has; None for what it shares with the first."""
    x, f, z = q[:, 0], -q[:, 1], q[:, 2]
    pick = lambda bone: sum(one(q, bone + s) * ((x > 0) == (s == ".L"))[:, None] for s in (".L", ".R"))
    plate = one(q, "chest") * .55 + one(q, "arm.R") * .45
    if part == "jerkin":
        return from_skin(q)
    if part == "shoulder":
        return plate
    if part == "belt":                           # its loose end swings with the cloth
        t = ramp(-z, -.455, -.375)[:, None] * (f > .12)[:, None]
        return one(q, "hips") * (1 - t) + one(q, "loinF") * t
    if part == "flap":
        t = ramp(-z, -.455, -.375)[:, None]
        return one(q, "hips") * (1 - t) + one(q, "loinF") * t
    if part == "skirt":
        t = (ramp(-z, -.45, -.31) * .55)[:, None] * ramp(np.abs(x), .0, .07)[:, None]
        return one(q, "hips") * (1 - t) + pick("thigh") * t
    if part == "bracers":
        return pick("fore")
    if part == "shins":
        return pick("shin")
    if part == "iron":
        out = one(q, "hips")
        for where, w in ((z > .60, one(q, "chest")), ((x < -.10) & (z > .62), plate), (z > .95, one(q, "head")), ((np.abs(x) > .235) & (z < .70), pick("fore"))):
            out = np.where(where[:, None], w, out)
        return out
    return None


def weigh(part, q):
    if LOWPOLY:
        return weigh_lowpoly(part, q)
    if TOON:
        return weigh_toon(part, q)
    if REFORGED and weigh_reforged(part, q) is not None:
        return weigh_reforged(part, q)
    x, f, z = q[:, 0], -q[:, 1], q[:, 2]
    side = np.where(x > 0, 0, 1)
    pick = lambda bone: sum(one(q, bone + s) * (side == i)[:, None] for i, s in enumerate((".L", ".R")))
    if part in ("skin", "face", "body"):
        return from_skin(q)
    if part == "strap":
        return from_skin(q)
    if part == "buckle":
        return one(q, "chest")
    if part == "cap":
        s = -f * .75 + (1.24 - z) * .25 * (f < -.2) + 0
        return chain(q, s, ((.095, .175, "cap1"), (.19, .25, "cap2")), "head")
    if part == "acorn":
        return one(q, "cap2")
    if part == "scarf":
        t = ramp(z, .775, .84)[:, None] * .55
        return one(q, "chest") * (1 - t) + one(q, "neck") * t
    if part == "tails":
        return chain(q, -f, ((.10, .17, "scarf1"), (.20, .29, "scarf2"), (.34, .44, "scarf3")), "chest")
    if part in ("hide", "belt"):
        t = ramp(-z, -.455, -.375)[:, None]
        out = one(q, "hips")
        front, back = ((f > .118) & (np.abs(x - .0) < .115))[:, None], ((f < -.118) & (np.abs(x) < .12))[:, None]
        if part == "belt":
            front, back = (z < .455)[:, None], np.zeros((len(q), 1), bool)
        out = np.where(front, out * (1 - t) + one(q, "loinF") * t, np.where(back, out * (1 - t) + one(q, "loinB") * t, out))
        if part == "hide":                       # the sides give a little with the thighs
            g = (ramp(-z, -.44, -.34) * .35)[:, None] * ~(front | back)
            out = out * (1 - g) + pick("thigh") * g
        return out
    if part in ("pouch", "toggle"):
        return one(q, "hips")
    if part == "limbs":
        return np.where((z > .36)[:, None], pick("fore"), pick("shin"))
    if part in ("blade", "grip"):
        return one(q, "hand.R")
    if part == "eyes":
        return one(q, "head")
    if part == "horn":
        ring = (z > .80) & (np.abs(x) > .3)
        return np.where((z > .80)[:, None], np.where(ring[:, None], pick("ear"), one(q, "head")), np.where((z > .2)[:, None], pick("hand"), pick("toe")))
    raise KeyError(part)


for col in ("low", "high"):
    for ob in bpy.data.collections[col].objects:
        q = np.zeros(len(ob.data.vertices) * 3)
        ob.data.vertices.foreach_get("co", q)
        w = weigh(ob.name.replace("low_", ""), q.reshape(-1, 3))
        keep = np.argsort(-w, 1)[:, :4]          # four bones a corner, as the game draws them
        k = np.take_along_axis(w, keep, 1)
        k[k < .015] = 0
        k /= k.sum(1, keepdims=True)
        for n in names:
            ob.vertex_groups.new(name=n)
        k = np.round(k * 128) / 128              # in steps, so corners can be handed over in batches
        for j in range(4):
            order = np.lexsort((k[:, j], keep[:, j]))
            a = np.stack([keep[order, j], k[order, j]], 1)
            cut = np.nonzero((np.diff(a, axis=0) != 0).any(1))[0] + 1
            for grp in np.split(order, cut):
                if k[grp[0], j] > 0:
                    ob.vertex_groups[int(keep[grp[0], j])].add(grp.tolist(), float(k[grp[0], j]), "ADD")
        ob.parent = arm
        ob.modifiers.new("rig", "ARMATURE").object = arm
bpy.data.objects.remove(proxy)

# ================= clips =================
FPS = 60
scene.render.fps = FPS
rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}
order = [n for n in names]
tau = 2 * math.pi
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
# Turns as a person would say them: + is forward / to the goblin's left / up at its left.
pitch = lambda a: Quaternion(X, math.radians(a))     # nods forwards
yaw = lambda a: Quaternion(Z, math.radians(a))       # turns to its left
roll = lambda a: Quaternion(Y, math.radians(a))      # leans to its right


def solve(turns, moves, legs):
    """Pose matrices from turns about the body's own axes (all given in rest directions), legs by reaching."""
    M = {}
    for n in order:
        if legs and n[:-2] in ("thigh", "shin", "foot", "toe"):
            continue
        parent = BONES[n][2]
        base = M[parent] @ rest[parent].inverted() if parent else Matrix()
        head = rest[n].translation
        q = turns.get(n, Quaternion())
        t = Matrix.Translation(moves.get(n, Vector()))
        M[n] = base @ t @ Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ rest[n]
    if legs:
        H = M["hips"] @ rest["hips"].inverted()
        for s, (ankle, foot, toe, out) in legs.items():
            hip, kn, an = (rest[b + s].translation for b in ("thigh", "shin", "foot"))
            a, b = (kn - hip).length, (an - kn).length
            top = H @ hip
            to = ankle - top
            L = min(to.length, (a + b) * .997)
            to = to.normalized()
            knee_dir = (P(out * (1 if s == ".L" else -1), 1, .1))
            knee_dir = (knee_dir - to * knee_dir.dot(to)).normalized()
            c = (a * a + L * L - b * b) / (2 * a * L)
            c = max(-1, min(1, c))
            knee = top + to * (a * c) + knee_dir * (a * math.sqrt(1 - c * c))
            end = top + to * L

            def aim(bone, frm, tow, v0, v1):
                # Turn the rest bone onto the new line, keeping the knee side in front.
                def frame(d, side):
                    d = d.normalized()
                    side = (side - d * side.dot(d)).normalized()
                    return Matrix((side, d, side.cross(d))).transposed()
                R = frame(v1, knee_dir) @ frame(v0, P(0, 1, .1)).transposed()
                return Matrix.Translation(frm) @ R.to_4x4() @ Matrix.Translation(-rest[bone].translation) @ rest[bone]
            M["thigh" + s] = aim("thigh" + s, top, knee, kn - hip, knee - top)
            M["shin" + s] = aim("shin" + s, knee, end, an - kn, end - knee)
            fr = rest["foot" + s].translation
            splay = yaw((9 if s == ".L" else -9))
            Rf = (splay @ pitch(foot)).to_matrix().to_4x4()
            M["foot" + s] = Matrix.Translation(end) @ Rf @ Matrix.Translation(-fr) @ rest["foot" + s]
            tr = rest["toe" + s].translation
            Tb = M["foot" + s] @ rest["foot" + s].inverted()
            M["toe" + s] = Tb @ Matrix.Translation(tr) @ pitch(toe).to_matrix().to_4x4() @ Matrix.Translation(-tr) @ rest["toe" + s]
    return M


def key(M, frame):
    for n in order:
        parent = BONES[n][2]
        pb = arm.pose.bones[n]
        local = (rest[parent].inverted() @ rest[n]).inverted() @ (M[parent].inverted() @ M[n]) if parent else rest[n].inverted() @ M[n]
        pb.rotation_mode = "QUATERNION"
        q = local.to_quaternion()
        if n in last and last[n].dot(q) < 0:
            q.negate()
        last[n] = q
        pb.rotation_quaternion = q
        pb.keyframe_insert("rotation_quaternion", frame=frame)
        if n in ("hips", "root"):
            pb.location = local.translation
            pb.keyframe_insert("location", frame=frame)


STRIDE = .36 if TOON else .42 if LOWPOLY else .46                         # seconds for both steps
SPEED = 2.2 / .74                                    # how fast the ground goes by at this size
DUTY = .30 if TOON else .32 if LOWPOLY else .34                                           # share of the stride a foot is down
K = .70 if TOON else .90 if LOWPOLY else 1                               # how long the legs are
lerp = lambda a, b, t: a + (b - a) * t
ease = lambda t: t * t * (3 - 2 * t)


def spline(keys, t):
    """A closed curve through (time, value) points."""
    n = len(keys)
    t %= 1
    for i in range(n):
        t0, v0 = keys[i]
        t1, v1 = keys[(i + 1) % n]
        if i == n - 1:
            t1 += 1
        u = t if t >= keys[0][0] else t + 1
        if t0 <= u <= t1:
            tp, vp = keys[i - 1]
            tn, vn = keys[(i + 2) % n]
            tp -= 1 if tp > t0 else 0
            tn += 1 if tn < t1 else 0
            m0, m1 = (v1 - vp) / (t1 - tp), (vn - v0) / (tn - t0)
            h = t1 - t0
            k = (u - t0) / h
            return (2 * k ** 3 - 3 * k * k + 1) * v0 + (k ** 3 - 2 * k * k + k) * h * m0 + (-2 * k ** 3 + 3 * k * k) * v1 + (k ** 3 - k * k) * h * m1
    return keys[0][1]


def run(t, amount=1):
    """One moment of the run. The left foot lands at 0, the right at a half."""
    s2 = lambda ph: math.sin(2 * tau * (t - ph))        # twice a stride
    s1 = lambda ph: math.sin(tau * (t - ph))
    travel = SPEED * STRIDE * DUTY
    # Lowest just after a landing, highest in the middle of the flight.
    z = -.035 * K + .030 * math.cos(2 * tau * (t - .42))
    moves = {"hips": P(.012 * s1(-.08), .008 * s2(.0), z)}
    lean = 21
    twist = 15 * math.cos(tau * (t - .02))                # hips go with the leading leg
    turns = {
        "hips": yaw(-twist * .75) @ pitch(lean * .45 + 2.5 * s2(.1)) @ roll(5 * s1(.08)),
        "spine": yaw(twist * .85) @ pitch(lean * .35 + 2 * s2(.15)) @ roll(-4 * s1(.08)),
        "chest": yaw(twist * .95) @ pitch(lean * .35 + 2 * s2(.2)) @ roll(-4 * s1(.1)),
        "neck": yaw(-twist * .45) @ pitch(-lean * .35 - 2 * s2(.2)) @ roll(1.5 * s1(.1)),
        "head": yaw(-twist * .6) @ pitch(-lean * .55 - 3.5 * s2(.27)) @ roll(3.5 * s1(.18)),
        "cap1": pitch(-9 * s2(.36) + 2) @ yaw(7 * s1(.3)), "cap2": pitch(-20 * s2(.45) - 14) @ yaw(13 * s1(.38)),
        "ear.L": roll(9 * s2(.34) + 5) @ yaw(16 + 6 * s2(.3)), "ear.R": roll(-9 * s2(.34) - 5) @ yaw(-16 - 6 * s2(.3)),
        "scarf1": pitch(-24 + 9 * s2(.30)) @ yaw(8 * s1(.25)), "scarf2": pitch(3 + 13 * s2(.42)) @ yaw(12 * s1(.36)), "scarf3": pitch(2 + 17 * s2(.55)) @ yaw(16 * s1(.48)),
        "loinF": pitch(-28 + 14 * s2(.12)) @ yaw(4 * s1(0)), "loinB": pitch(16 + 13 * s2(.3)) @ yaw(4 * s1(.1)),
    }
    for s, k, ph in ((".L", 1, .5), (".R", -1, 0.0)):       # arms go against the legs
        w = math.cos(tau * (t - ph - .04))                      # +1: this arm in front
        a = lerp(-52, 44, (w + 1) / 2) if k > 0 else lerp(-50, 22, (w + 1) / 2)     # the knife stays low
        bend = lerp(62, 86, (w + 1) / 2) + 8 * s2(.1) if k > 0 else lerp(52, 50, (w + 1) / 2) + 6 * s2(.1)
        flare = 10 if k > 0 else 15
        turns["arm" + s] = yaw(-k * (8 + 10 * max(0, w))) @ pitch(-a) @ roll(-k * flare)
        turns["fore" + s] = pitch(-bend) @ yaw(-k * 12)
        turns["hand" + s] = pitch(14 * math.cos(tau * (t - ph - .14))) @ (roll(0) if k > 0 else pitch(16) @ yaw(10) @ roll(38))
    legs = {}
    for s, k, ph in ((".L", 1, 0), (".R", -1, .5)):
        u = (t - ph) % 1
        an = rest["foot" + s].translation
        x = an.x * .72 + .012 * k
        reach = .150 if TOON else .190 if LOWPOLY else .215
        if u < DUTY:
            q = u / DUTY
            f = reach - travel * q
            foot = spline(((0, -10), (.16, 2), (.52, 3), (.78, 26), (.999, 55)), q * .999)
            foot = [-10, 1, 2, 24, 54]
            foot = float(np.interp(q, [0, .16, .5, .77, 1], foot))
            # the heel lifts as the foot rolls over its ball
            ball = rest["toe" + s].translation - an
            up = (pitch(foot) @ ball) if foot > 0 else (pitch(foot) @ Vector((0, .02, -an.z))) - Vector((0, .02, 0)) + Vector((0, 0, -0))
            h = an.z + (ball.z - up.z if foot > 0 else 0)
            fx = f + (0 if foot <= 0 else -((pitch(foot) @ ball).y - ball.y) * -1)
            toe = -max(0, foot) * .8
        else:
            q = (u - DUTY) / (1 - DUTY)
            ball = rest["toe" + s].translation - an
            off = pitch(54) @ ball
            f0, h0 = reach - travel + (off.y - ball.y), an.z + ball.z - off.z
            keysf = [0, .22, .48, .74, 1]
            fx = float(np.interp(q, np.linspace(0, 1, 60), smooth_path([(0, f0), (.18, f0 - .085 * K), (.45, -.03), (.74, reach + .055 * K), (1, reach)])))
            h = float(np.interp(q, np.linspace(0, 1, 60), smooth_path([(0, h0), (.20, .245 * K), (.45, .275 * K), (.74, .185 * K), (1, an.z)])))
            foot = float(np.interp(q, np.linspace(0, 1, 60), smooth_path([(0, 54), (.22, 82), (.48, 38), (.76, -14), (1, -10)])))
            toe = float(np.interp(q, [0, .2, .6, 1], [-43, -4, 6, -6]))
        legs[s] = (Vector((x, -(fx + .0), h)), foot, toe, .14)
    if amount < 1:
        pass
    return turns, moves, legs


def smooth_path(pts):
    ts, vs = [p[0] for p in pts], [p[1] for p in pts]
    n = len(ts)
    m = [(vs[min(i + 1, n - 1)] - vs[max(i - 1, 0)]) / (ts[min(i + 1, n - 1)] - ts[max(i - 1, 0)]) for i in range(n)]
    out = []
    for t in np.linspace(0, 1, 60):
        i = min(max(0, int(np.searchsorted(ts, t, side="right")) - 1), n - 2)
        h = ts[i + 1] - ts[i]
        k = (t - ts[i]) / h
        out.append((2 * k ** 3 - 3 * k * k + 1) * vs[i] + (k ** 3 - 2 * k * k + k) * h * m[i] + (-2 * k ** 3 + 3 * k * k) * vs[i + 1] + (k ** 3 - k * k) * h * m[i + 1])
    return out


def idle(t):
    b = math.sin(tau * t)
    c = math.sin(tau * t - .9)
    turns = {
        "hips": pitch(6), "spine": pitch(7 + 1.5 * b), "chest": pitch(6 + 2 * b), "neck": pitch(-9 - 1.5 * b), "head": pitch(-9 - 1 * c) @ yaw(5 * math.sin(tau * t + .4)) @ roll(2 * c),
        "cap1": pitch(-3 * c), "cap2": pitch(-5 * math.sin(tau * t - 1.6)), "ear.L": roll(3 * c + 2) @ yaw(8), "ear.R": roll(-3 * c - 2) @ yaw(-8),
        "scarf1": pitch(-58 + 2 * b), "scarf2": pitch(-26 + 3 * c), "scarf3": pitch(-10 + 4 * c), "loinF": pitch(-9 + c), "loinB": pitch(-9 - c),
        "arm.L": pitch(-6 - 2 * b) @ roll(-6), "arm.R": pitch(-12 - 2 * b) @ roll(8), "fore.L": pitch(-26 - 3 * c), "fore.R": pitch(-34 - 3 * c), "hand.R": pitch(16),
    }
    legs = {}
    for s, k, f in ((".L", 1, .06), (".R", -1, -.05)):
        an = rest["foot" + s].translation
        legs[s] = (Vector((an.x * 1.06, -(-an.y + f * K), an.z)), 0, 0, .25)
    return turns, {"hips": P(0, -.01, (-.032 + .006 * b) * K)}, legs


arm.animation_data_create()
for name, length, fn in (("Walk", STRIDE, run), ("Idle", 1.6, idle)):
    last = {}
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    frames = int(round(length * FPS))
    step_ = 1 if name == "Walk" else 6
    for i in range(0, frames + 1, step_):
        t = min(i, frames) / frames
        key(solve(*fn(t % 1)), i)
    if frames % step_:
        key(solve(*fn(0)), frames)
    tr = arm.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 0, act).name = name
    arm.animation_data.action = None
    tr.mute = True
for tr in arm.animation_data.nla_tracks:
    tr.mute = False

# ================= the game file =================
low = [o for o in bpy.data.collections["low"].objects]
bpy.ops.object.select_all(action="DESELECT")
copies = []
for o in low:
    c = o.copy()
    c.data = o.data.copy()
    scene.collection.objects.link(c)
    copies.append(c)
only(*copies)
bpy.ops.object.join()
one_ = bpy.context.view_layer.objects.active
one_.name = NAME
only(one_, arm)
common = dict(use_selection=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_yup=True, export_skins=True, export_def_bones=False,
              export_optimize_animation_size=True, export_all_influences=False, export_extras=False, export_force_sampling=True, export_apply=False, export_vertex_color="ACTIVE")
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NAME + ".glb"), export_format="GLB", export_image_format="WEBP", export_image_quality=88, **common)
print("triangles", len(one_.data.polygons), "bones", len(names), "file KB", os.path.getsize(os.path.join(OUT, NAME + ".glb")) // 1024)
bpy.data.objects.remove(one_)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "rigged.blend" if NAME == "goblin" else NAME + "_rigged.blend"))
