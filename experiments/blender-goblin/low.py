"""The game version: a low mesh for every piece, one atlas, colour and normals baked from the clay.

blender -b out/high.blend --python low.py -- [atlas size, 1024 by default]
blender -b out/reforged_high.blend --python low.py -- 1024 reforged     (the Reforged-style one)
Writes out/colour.png, out/normal.png and out/low.blend (clay and low mesh).
"""
import sys, os, time, heapq
import bpy, bmesh
import numpy as np

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SIZE = int(ARGS[0]) if ARGS else 1024
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
began = time.time()
say = lambda *a: print("%.1fs" % (time.time() - began), *a, flush=True)

# name: from which clay, triangles, how much of the atlas a surface gets
LOW = {"face": ("skin", 1750, 1.7), "body": ("skin", 1950, .95), "cap": ("cap", 900, 1.35), "acorn": ("acorn", 80, .9), "scarf": ("scarf", 420, 1.0),
       "tails": ("tails", 300, .85), "hide": ("hide", 420, .95), "belt": ("belt", 460, .9), "strap": ("strap", 220, 1.0), "buckle": ("buckle", 60, 1.0),
       "pouch": ("pouch", 140, .8), "toggle": ("toggle", 24, .8), "limbs": ("limbs", 560, .95), "horn": ("horn", 600, .9), "eyes": ("eyes", 150, 2.4), "blade": ("blade", 170, 1.0), "grip": ("grip", 150, .9)}
if "reforged" in ARGS:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from reforged import LOW
TAG = "reforged_" if "reforged" in ARGS else ""
SPLIT = .785  # the face and the body part inside the scarf

scene = bpy.context.scene
high = {o.name: o for o in scene.objects if o.type == "MESH"}
lows = bpy.data.collections.new("low")
scene.collection.children.link(lows)


def only(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


for name, (src, tris, _) in LOW.items():
    me = high[src].data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    lay = bm.verts.layers.int["buried"]
    gone = []
    for f in bm.faces:
        z = f.calc_center_median().z
        c_ = f.calc_center_median()
        split = .825 if TAG == "reforged_" and abs(c_.x) > .13 else SPLIT                            # above the bare shoulder
        neck = name in ("face", "body") and .69 < z < .90 and abs(c_.x) < .125 and c_.y > -.16      # the neck shows when the head lifts
        if (all(v[lay] for v in f.verts) and not neck) or (LOW[name][0] == "cap" and f.normal.z < -.75 and f.calc_center_median().z > .98 and np.hypot(f.calc_center_median().x / .215, (f.calc_center_median().y + .036) / .225) < 1) or (name == "face" and z < split) or (name == "body" and z >= split):
            gone.append(f)
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    # Crumbs left between two buried parts.
    bm.faces.ensure_lookup_table()
    seen, crumbs = set(), []
    for f in bm.faces:
        if f.index in seen:
            continue
        pile, isle = [f], []
        seen.add(f.index)
        while pile:
            g = pile.pop()
            isle.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        pile.append(h)
        if len(isle) < (60 if name not in ("horn", "iron") else 25):
            crumbs += isle
    bmesh.ops.delete(bm, geom=crumbs, context="FACES")
    bmesh.ops.triangulate(bm, faces=bm.faces)
    n = len(bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("low_" + name, me)
    lows.objects.link(ob)
    m = ob.modifiers.new("d", "DECIMATE")
    m.ratio = tris / n
    only(ob)
    bpy.ops.object.modifier_apply(modifier="d")
    for a in [a.name for a in me.attributes if a.name in ("Col", "rough", "buried")]:
        me.attributes.remove(me.attributes[a])
    me.shade_smooth()
    say(name, len(me.polygons))

# ---- one atlas ----
def charts(me, tight=None, least=9):
    """Seams round patches that face about the same way, so they unwrap flat. `tight` narrows the angle per face."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    chart, means = [-1] * len(bm.faces), []
    angle = tight if tight is not None else np.full(len(bm.faces), 62.0)
    for seed in sorted(bm.faces, key=lambda f: -f.calc_area()):
        if chart[seed.index] >= 0:
            continue
        k, mean, limit = len(means), seed.normal * seed.calc_area(), np.cos(np.radians(angle[seed.index]))
        heap, tick = [(0, 0, seed)], 1
        while heap:
            _, _, f = heapq.heappop(heap)
            if chart[f.index] >= 0 or angle[f.index] != angle[seed.index] or f.normal.dot(mean.normalized()) < limit:
                continue
            chart[f.index] = k
            mean = mean + f.normal * f.calc_area()
            for e in f.edges:
                for g in e.link_faces:
                    if chart[g.index] < 0:
                        heapq.heappush(heap, (1 - g.normal.dot(mean.normalized()), tick, g))
                        tick += 1
        means.append(mean)
    for _ in range(12):                          # small patches join the neighbour they share most edge with
        size, touch = {}, {}
        for f in bm.faces:
            size[chart[f.index]] = size.get(chart[f.index], 0) + 1
        for e in bm.edges:
            if len(e.link_faces) == 2:
                p, q = (chart[f.index] for f in e.link_faces)
                if p != q:
                    for u, v in ((p, q), (q, p)):
                        touch.setdefault(u, {}).setdefault(v, 0)
                        touch[u][v] += e.calc_length()
        small = sorted((c for c in size if size[c] < least and c in touch), key=lambda c: size[c])
        if not small:
            break
        moved, into = set(), {}
        for c in small:
            best = [v for v in touch[c] if means[c].normalized().dot(means[v].normalized()) > .2 and v not in moved]
            if best and c not in into.values():
                into[c] = max(best, key=lambda v: touch[c][v])
                moved.add(c)
        if not into:
            break
        chart = [into.get(c, c) for c in chart]
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or chart[e.link_faces[0].index] != chart[e.link_faces[1].index]
    bm.to_mesh(me)
    bm.free()
    return np.array(chart)


def shoelace(me):
    uv = np.zeros(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    return (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2


obs = [bpy.data.objects["low_" + n] for n in LOW]
for name, ob in zip(LOW, obs):
    only(ob)
    ob.data.uv_layers.new(name="UVMap")
    tight = np.full(len(ob.data.polygons), 62.0)
    for go in range(7):
        chart = charts(ob.data, tight)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0)
        bpy.ops.object.mode_set(mode="OBJECT")
        # Patches that folded over or stretched are cut finer.
        flat, true = shoelace(ob.data), np.array([p.area for p in ob.data.polygons])
        bad = 0
        for c in np.unique(chart):
            i = chart == c
            r = flat[i] / np.maximum(true[i], 1e-9)
            r /= flat[i].sum() / true[i].sum() + 1e-12
            if (true[i] * ((r < .22) | (r > 4.5))).sum() > .04 * true[i].sum() and i.sum() > 3:
                tight[i] = np.maximum(12, tight[i] * .78)
                bad += 1
        if not bad:
            break
    say(name, "charts", len(np.unique(chart)), "still bad", bad)
    uv = np.zeros(len(ob.data.loops) * 2)
    ob.data.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    for c in np.unique(chart):                   # the same share for every patch, and no runaway slivers
        i = chart == c
        r = np.abs(flat[i]) / np.maximum(true[i], 1e-9)
        uv[i] *= 1 / np.sqrt(max(np.abs(flat[i]).sum() / true[i].sum(), r.max() / 5, 1e-12))
    ob.data.uv_layers[0].data.foreach_set("uv", uv.ravel())
    # every piece at its own share of the atlas
    me = ob.data
    uv = np.zeros(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
    real = sum(p.area for p in me.polygons)
    uv *= np.sqrt(real / area) * LOW[name][2]
    me.uv_layers[0].data.foreach_set("uv", uv.ravel())
only(*obs)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=.003, shape_method="CONCAVE")
bpy.ops.object.mode_set(mode="OBJECT")
used = 0
for ob in obs:
    uv = np.zeros(len(ob.data.loops) * 2)
    ob.data.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    used += np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
say("packed, atlas used %.0f%%" % (used * 100))

# ---- bake ----
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 4
scene.render.bake.use_selected_to_active = True
scene.render.bake.cage_extrusion = .010
scene.render.bake.max_ray_distance = .030
scene.render.bake.margin = 0
scene.render.bake.use_clear = False
BIG = SIZE * 2
images = {}
mat = bpy.data.materials.new("goblin")
mat.use_nodes = True
nt = mat.node_tree
for kind in ("colour", "normal"):
    im = bpy.data.images.new(kind + "_bake", BIG, BIG, alpha=True, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    im.generated_color = (0, 0, 0, 0)
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = im
    images[kind] = (im, n)
for ob in obs:
    ob.data.materials.clear()
    ob.data.materials.append(mat)
for o in high.values():                       # colour as light, so the bake has no lighting in it
    t = o.data.materials[0].node_tree
    e = t.nodes.new("ShaderNodeEmission")
    e.name = "flat"
    v = next(n for n in t.nodes if n.type == "VERTEX_COLOR")
    t.links.new(v.outputs["Color"], e.inputs["Color"])
for kind, (im, node) in images.items():
    nt.nodes.active = node
    for o in high.values():
        t = o.data.materials[0].node_tree
        out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL")
        t.links.new((t.nodes["flat"] if kind == "colour" else t.nodes["Principled BSDF"]).outputs[0], out.inputs["Surface"])
    for name, ob in zip(LOW, obs):
        src = high[LOW[name][0]]
        for o in list(high.values()) + obs:
            o.hide_render = o not in (src, ob)
        # Thin cloth and rough stand-ins need the rays to start further out; fingers and lips do not.
        reach = .010 if name in ("face", "body", "horn", "eyes") else .022
        only(src, ob)
        bpy.ops.object.bake(type="EMIT" if kind == "colour" else "NORMAL", use_selected_to_active=True, cage_extrusion=reach, max_ray_distance=reach * 3, margin=0, use_clear=False)
    say("baked", kind)


def finish(im, kind):
    a = np.zeros(BIG * BIG * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(BIG, BIG, 4)
    w = (a[..., 3:] > .5).astype(np.float32)
    c = a[..., :3] * w
    c = c.reshape(SIZE, 2, SIZE, 2, 3).sum((1, 3))
    w = w.reshape(SIZE, 2, SIZE, 2, 1).sum((1, 3))
    has = w > 0
    c = np.where(has, c / np.maximum(w, 1), 0)
    for _ in range(24):                          # colour runs on past the seams
        s, k = np.zeros_like(c), np.zeros_like(w)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            s += np.roll(c * has, (dy, dx), (0, 1))
            k += np.roll(has.astype(np.float32), (dy, dx), (0, 1))
        c = np.where(has, c, np.where(k > 0, s / np.maximum(k, 1), 0))
        has = has | (k > 0)
    if kind == "colour":
        c = np.where(has, c, c[has[..., 0]].mean(0))
        c = np.where(c > .0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055, c * 12.92)
    else:
        c = np.where(has, c, [.5, .5, 1])
        v = c * 2 - 1
        c = v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6) * .5 + .5
    o = bpy.data.images.new(kind, SIZE, SIZE, alpha=False)
    o.colorspace_settings.name = "sRGB" if kind == "colour" else "Non-Color"
    o.pixels.foreach_set(np.concatenate([np.clip(c, 0, 1), np.ones((SIZE, SIZE, 1))], -1).astype(np.float32).ravel())
    o.filepath_raw = os.path.join(OUT, TAG + kind + ".png")
    o.file_format = "PNG"
    o.save()
    o.pack()
    return o


done = {k: finish(im, k) for k, (im, _) in images.items()}
for im, n in images.values():
    nt.nodes.remove(n)
    bpy.data.images.remove(im)
b = nt.nodes["Principled BSDF"]
t = nt.nodes.new("ShaderNodeTexImage")
t.image = done["colour"]
nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
t = nt.nodes.new("ShaderNodeTexImage")
t.image = done["normal"]
m = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(t.outputs["Color"], m.inputs["Color"])
nt.links.new(m.outputs["Normal"], b.inputs["Normal"])
b.inputs["Roughness"].default_value = .78
for o in list(high.values()) + obs:
    o.hide_render = False
hc = bpy.data.collections.new("high")
scene.collection.children.link(hc)
for o in high.values():
    hc.objects.link(o)
    scene.collection.objects.unlink(o)
print("triangles", sum(len(o.data.polygons) for o in obs))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, TAG + "low.blend"))
