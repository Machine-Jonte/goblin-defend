"""Sculpts and paints one unit: blender -b --python sculpt.py -- <name> [voxel]
Reads out/<name>.json (export.mjs), and <name>.py for what is sculpted by hand.
Writes out/<name>_high.blend and out/<name>_pieces.json."""
import sys, os, time, json, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
import numpy as np
import openvdb
from mathutils.bvhtree import BVHTree
from sdf import *
from paint import *

ARGS = sys.argv[sys.argv.index("--") + 1:]
NAME, VOX = ARGS[0], float(ARGS[1]) if len(ARGS) > 1 else .0035
OUT = os.path.join(HERE, "out")
began = time.time()
kit = json.load(open(os.path.join(OUT, NAME + ".json")))
try:
    own = importlib.import_module(NAME)
except ModuleNotFoundError:
    own = None
get = lambda key, other: getattr(own, key, other)
if own:
    own.VOX = VOX

MATTE, METAL, GLOSS, GLOW = 1, .75, .5, .25
SKIN = get("SKIN", set())
for i, s in enumerate(kit["parts"]):
    s["id"] = i
    s["bone"] = kit["bones"][s["bone"]]["name"]
    s["rule"] = kit["gears"][s["gear"] - 1] if s["gear"] else []
    at = np.array(s["at"], dtype=float).reshape(-1, 3)
    s["at"] = np.stack([at[:, 0], -at[:, 2], at[:, 1]], 1)
    s["tris"] = np.array(s["tris"]).reshape(-1, 3)
    s["color"] = np.array(s["color"], dtype=F).reshape(-1, 3)
    if s["mat"] == METAL:
        s["stuff"] = "metal"
    elif s["mat"] in (GLOSS, GLOW):
        s["stuff"] = "glow" if s["mat"] == GLOW else "gloss"
    elif s["hex"] in SKIN:
        s["stuff"] = "skin"
drop = get("drop", lambda s: False)
solids = [s for s in kit["parts"] if not drop(s)]


def field(s, v, lo, n):
    """A solid as distances on the grid of a clay. Flat and thin things are let out a little."""
    m = openvdb.FloatGrid.createLevelSetFromPolygons((s["at"] - lo) / v, triangles=s["tris"].astype(np.uint32), transform=openvdb.createLinearTransform(1.0), halfWidth=6.0)
    a = np.full(n, 6.0, dtype=F)
    m.copyToArray(a)
    return a * F(v)


class Heap:
    """Solids of one gear, melted together; it remembers whose surface is where."""
    def __init__(self, solids, melt, puff):
        p = np.concatenate([s["at"] for s in solids])
        self.solids = solids
        self.clay = c = Clay(p.min(0) - .03, p.max(0) + .03, VOX)
        self.owner = np.zeros(c.n, dtype=np.int16)
        near = np.full(c.n, F(1))
        for i, s in enumerate(solids):
            lo = np.clip(np.floor((s["at"].min(0) - .028 - c.lo) / c.v).astype(int), 0, c.n)
            hi = np.clip(np.ceil((s["at"].max(0) + .028 - c.lo) / c.v).astype(int) + 1, 0, c.n)
            w = tuple(slice(a, b) for a, b in zip(lo, hi))
            d = field(s, float(c.v), c.lo + lo * c.v, tuple(hi - lo)) - F(puff)
            if s["stuff"] in ("wood", "moss", "hide", None):
                d = d - self.grain(s, w, lo)
            mine = d < near[w]
            near[w] = np.where(mine, d, near[w])
            self.owner[w] = np.where(mine, i, self.owner[w])
            c.d[w] = smin(c.d[w], d, F(melt))
        c.smooth(3 if melt > .01 else 1)

    def grain(self, s, w, lo):
        c = self.clay
        p = np.stack(np.meshgrid(*[c.lo[i] + np.arange(w[i].start, w[i].stop, dtype=F) * c.v for i in range(3)], indexing="ij"))
        if s["stuff"] == "moss":
            return .007 * fbm(p, 45, 2, s["id"])
        if s["stuff"] == "wood":                                  # long grooves the way the piece runs
            axis = np.linalg.svd(s["at"] - s["at"].mean(0), full_matrices=False)[2][0].astype(F)
            along = dot(p, axis)
            q = p - axis.reshape(3, 1, 1, 1) * along * F(.90)
            return .0045 * -np.maximum(0, noise(q, 62, s["id"])) + .002 * noise(q, 25, s["id"] + 3)
        return .0035 * fbm(p, 14, 2, s["id"])

    def bones(self, p):
        c = self.clay
        i = np.clip(np.round((p.T - c.lo) / c.v).astype(int), 0, c.n - 1)
        return np.array([s["bone"] for s in self.solids])[self.owner[i[:, 0], i[:, 1], i[:, 2]]]

    def look(self, pts):
        """For each point: colour, kind, bone, and which solid."""
        c = self.clay
        i = np.clip(np.round((pts - c.lo) / c.v).astype(int), 0, c.n - 1)
        who = self.owner[i[:, 0], i[:, 1], i[:, 2]]
        col = np.zeros((len(pts), 3), dtype=F)
        for k in np.unique(who):
            s = self.solids[k]
            tree = BVHTree.FromPolygons(s["at"].tolist(), s["tris"].tolist())
            for j in np.nonzero(who == k)[0]:
                at, _, f, _ = tree.find_nearest(pts[j])
                a, b, e = (s["at"][v] for v in s["tris"][f])
                u, v, w = b - a, e - a, np.array(at) - a
                uu, uv, vv, wu, wv = u @ u, u @ v, v @ v, w @ u, w @ v
                den = uu * vv - uv * uv or 1e-12
                y, z = (vv * wu - uv * wv) / den, (uu * wv - uv * wu) / den
                cs = s["color"][s["tris"][f]]
                col[j] = cs[0] * max(0, 1 - y - z) + cs[1] * y + cs[2] * z
        return np.clip(col, 0, 1), who


def shades(c):
    """The light and the dark a painter would mix from a colour: warmer up, cooler down."""
    m = c.max(1, keepdims=True)
    light = np.clip(c * 1.75 + m * np.array([.10, .07, .01], dtype=F), 0, 1)
    dark = c * np.array([.33, .29, .36], dtype=F)
    return light, dark


def paint_heap(heap):
    def paint(p, n, cav, ao):
        c, who = heap.look(p.T)
        light, dark = shades(c)
        stuff = np.array([s["stuff"] or "hide" for s in heap.solids])[who]
        seed = np.array([s["id"] % 40 for s in heap.solids])[who]
        fine, wide = cav
        b = brush(p, 9, (1, 1, .6), 12)
        f = np.where(stuff == "wood", brush(p, 3, (1, 1, .25), 40), brush(p, 59, (1, 1, .6), 31))
        dye = (1 + .16 * (((seed * 7919) % 13) / 6 - 1) * (stuff == "wood"))[:, None]             # no two planks alike
        k = np.select([stuff == "skin", stuff == "bone", stuff == "wood"], [.10, .08, .20], .15)
        out = c * dye
        out = mixc(out, light, step(-.15, .85, n[2] + .10 * b - .15 * n[1]) * .42)
        out = mixc(out, dark, step(.25, -.85, n[2] + .10 * b) * .50)
        out = mixc(out, dark, step(.02, .26, wide) * .50)
        out = mixc(out, light, step(.03, .22, -wide) * .34)
        out = out * (1 + k * (b + .7 * f))[:, None]
        out = mixc(out, np.minimum(1, light * 1.25), step(.04, .16, -fine) * np.where(stuff == "skin", .55, .75))
        out = mixc(out, dark * .55, step(.05, .22, fine) * .75)
        is_metal = stuff == "metal"
        if is_metal.any():
            v = n[2] + .12 * b - .25 * n[1]
            m = mixc(c, np.minimum(1, c * 2.1 + .06), step(.25, .75, v) * .75)
            m = mixc(m, c * .3, step(.25, .02, v) * step(-.55, -.25, v) * .75)
            m = mixc(m, rgb(0x8f5b38), step(.02, .20, wide + .05 * b) * .3)
            m = mixc(m, np.minimum(1, c * 2.6 + .16), step(.06, .22, -fine) * .7)
            out = np.where(is_metal[:, None], mixc(m, c * .15, step(.05, .22, fine) * .8), out)
        glow = stuff == "glow"
        out = np.where(glow[:, None], mixc(c, np.minimum(1, c * 1.6 + .1), step(.0, .9, n[2])), out)
        return out, .8, rgb(0x33201c)
    return paint


NAMES = [b["name"] for b in kit["bones"]]
pieces = []          # name, clay, paint, rule, more


def piece(name, clay, paint, rule=(), tris=1., area=1., bone=None, soft=0, reach=.022, deep=.0045, kind=MATTE, dense=None, keep=None):
    """bone: its name, or bones for points; soft: how far it bends; dense, keep: for points, where
    to spend triangles and what to keep though something hides it."""
    pieces.append(dict(name=name, clay=clay, paint=paint, rule=[list(r) for r in rule], tris=tris, area=area, bone=bone, soft=soft, reach=reach, deep=deep, kind=kind, dense=dense, keep=keep, solids=1))


if own and hasattr(own, "build"):
    own.build(piece)
groups = {}
for s in solids:
    kind = s["stuff"] if s["stuff"] in ("skin", "moss", "metal", "gloss", "glow") else "hard"
    groups.setdefault((s["gear"], kind), []).append(s)
for (gear, kind), some in groups.items():
    melt, puff = {"skin": (.035, .002), "moss": (.02, .002)}.get(kind, (.0015, .003))
    heap = Heap(some, get("MELT", {}).get(kind, melt), puff)
    piece("kit%d_%s" % (gear, kind), heap.clay, paint_heap(heap), some[0]["rule"], area=get("AREA", 1.) if not gear else .8, bone=heap.bones, soft=5 if kind == "skin" else 0, kind=some[0]["mat"], reach=.012 if kind == "skin" else .022)
    pieces[-1]["solids"] = len(some)
print("%.1fs clay done" % (time.time() - began), flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
info = []
for q in pieces:
    clay = q["clay"]
    pts, quads = clay.mesh()
    if len(quads) < 20:
        continue
    n, p = clay.normals(pts), pts.T.astype(F)
    # What hides and shades it: the body, and what is worn with it.
    around = [o for o in pieces if o is q or not o["rule"] or o["rule"] == q["rule"]]
    ao = occlusion([o["clay"] for o in around], pts, n)
    c, r, shade = q["paint"](p, n, (clay.cavity(pts, .008), clay.cavity(pts, .022)), ao)
    dim = mixc(np.tile(shade * 1.5 + .16, (len(pts), 1)), np.ones(3, F), step(.10, .80, ao))
    c = np.clip(c if q["kind"] == GLOW else c * dim, 0, 1)
    me = bpy.data.meshes.new(q["name"])
    me.from_pydata(pts.tolist(), [], quads.tolist())
    me.shade_smooth()
    buried = np.zeros(len(pts), dtype=np.int32)
    for o in around:
        if o is not q:
            buried |= (o["clay"].sample(p) < -q["deep"]).astype(np.int32)
    me.attributes.new("buried", "INT", "POINT").data.foreach_set("value", buried)
    bone = q["bone"](p) if callable(q["bone"]) else [q["bone"]] * len(pts)
    me.attributes.new("bone", "INT", "POINT").data.foreach_set("value", np.array([NAMES.index(b) for b in bone], dtype=np.int32))
    for what, type_, other in (("dense", "FLOAT", F), ("keep", "INT", np.int32)):
        me.attributes.new(what, type_, "POINT").data.foreach_set("value", np.asarray(q[what](p) if q[what] else np.zeros(len(pts))).astype(other))
    me.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype(F).ravel())
    ob = bpy.data.objects.new(q["name"], me)
    bpy.context.scene.collection.objects.link(ob)
    m = bpy.data.materials.new(q["name"])
    m.use_nodes = True
    v = m.node_tree.nodes.new("ShaderNodeVertexColor")
    v.layer_name = "Col"
    m.node_tree.links.new(v.outputs["Color"], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = r
    me.materials.append(m)
    info.append({k: q[k] for k in ("name", "rule", "tris", "area", "soft", "reach", "kind", "solids")})
bones = [dict(b) for b in kit["bones"]]
for b in bones:
    if b["name"] in get("JOINTS", {}):
        b["at"] = [float(v) for v in own.JOINTS[b["name"]]]       # x, up, forward, as the kit has them
json.dump(dict(name=NAME, scale=kit["scale"], low=kit["low"], bones=bones, pieces=info), open(os.path.join(OUT, NAME + "_pieces.json"), "w"))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + "_high.blend"))
print("%.1fs saved, %d pieces" % (time.time() - began, len(info)), flush=True)
