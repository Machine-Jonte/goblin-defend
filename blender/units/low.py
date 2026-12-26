"""The game's version of a unit: a low mesh for every piece, two atlases side by side (the body
as it stands bare on the left, all gear on the right), the paint baked from the clay.
blender -b out/<name>_high.blend --python low.py -- <name> [atlas height, 512]
Writes out/<name>.webp, out/<name>_mesh.json for pack.mjs and out/<name>_low.blend."""
import sys, os, time, heapq, json
HERE = os.path.dirname(os.path.abspath(__file__))
import bpy, bmesh
import numpy as np
from mathutils.kdtree import KDTree

ARGS = sys.argv[sys.argv.index("--") + 1:]
NAME, SIZE = ARGS[0], int(ARGS[1]) if len(ARGS) > 1 else 512
OUT = os.path.join(HERE, "out")
info = json.load(open(os.path.join(OUT, NAME + "_pieces.json")))
BONES = [b["name"] for b in info["bones"]]
began = time.time()
say = lambda *a: print("%.1fs" % (time.time() - began), *a, flush=True)

scene = bpy.context.scene
high = {o.name: o for o in scene.objects if o.type == "MESH"}
lows = bpy.data.collections.new("low")
scene.collection.children.link(lows)


def only(*obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]


def attr(me, name):
    a = np.zeros(len(me.vertices), dtype=np.float32 if me.attributes[name].data_type == "FLOAT" else np.int32)
    me.attributes[name].data.foreach_get("value", a)
    return a


# ---- what can be seen, cut down ----
for q in info["pieces"]:
    src = high[q["name"]]
    me = src.data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    lay, keep = bm.verts.layers.int["buried"], bm.verts.layers.int["keep"]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v[lay] and not v[keep] for v in f.verts)], context="FACES")
    bm.faces.ensure_lookup_table()
    seen, crumbs = set(), []                     # crumbs left between two buried parts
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
        if len(isle) < 40:
            crumbs += isle
    bmesh.ops.delete(bm, geom=crumbs, context="FACES")
    bmesh.ops.triangulate(bm, faces=bm.faces)
    n, surface = len(bm.faces), sum(f.calc_area() for f in bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("low_" + q["name"], me)
    lows.objects.link(ob)
    want = q["tris"] if q["tris"] > 12 else q["tris"] * (6 * q["solids"] + 330 * (surface / .1) ** .75)
    if n:
        m = ob.modifiers.new("d", "DECIMATE")
        m.ratio = min(1, want / n)
        dense = attr(me, "dense")
        if dense.any():                          # finer where people look
            g = ob.vertex_groups.new(name="finer")
            for v in (0, .5, 1):
                g.add(np.nonzero(np.abs(dense - v) <= .25)[0].tolist(), 1 - v * .8, "REPLACE")
            m.vertex_group = "finer"
        only(ob)
        bpy.ops.object.modifier_apply(modifier="d")
    q["got"] = len(me.polygons)
    if q["got"] < 4:
        lows.objects.unlink(ob)
info["pieces"] = [q for q in info["pieces"] if q["got"] >= 4]
say("low", {q["name"]: q["got"] for q in info["pieces"]})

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


obs = [bpy.data.objects["low_" + q["name"]] for q in info["pieces"]]
for q, ob in zip(info["pieces"], obs):
    name = q["name"]
    for a in list(ob.data.uv_layers): ob.data.uv_layers.remove(a)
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
    uv = np.zeros(len(ob.data.loops) * 2)
    ob.data.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    dense = attr(ob.data, "dense")[np.array([list(p.vertices) for p in ob.data.polygons])].mean(1)
    for c in np.unique(chart):                   # the same share for every patch, and no runaway slivers
        i = chart == c
        r = np.abs(flat[i]) / np.maximum(true[i], 1e-9)
        uv[i] *= 1 / np.sqrt(max(np.abs(flat[i]).sum() / true[i].sum(), r.max() / 5, 1e-12)) * (1 + .8 * dense[i].mean())
    ob.data.uv_layers[0].data.foreach_set("uv", uv.ravel())
    # every piece at its own share of the atlas
    me = ob.data
    uv = np.zeros(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    e1, e2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
    real = sum(p.area for p in me.polygons)
    uv *= np.sqrt(real / area) * q["area"]
    me.uv_layers[0].data.foreach_set("uv", uv.ravel())
body, gear = ([ob for q, ob in zip(info["pieces"], obs) if bool(q["rule"]) == g] for g in (False, True))
for half, some in enumerate((body, gear)):
    if not some:
        continue
    only(*some)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=.0035, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    for ob in some:
        uv = np.zeros(len(ob.data.loops) * 2)
        ob.data.uv_layers[0].data.foreach_get("uv", uv)
        uv[::2] = (uv[::2] + half) / (2 if gear else 1)
        ob.data.uv_layers[0].data.foreach_set("uv", uv)
    say("packed", "gear" if half else "body", "%.0f%%" % (100 * sum(np.abs(shoelace(ob.data)).sum() for ob in some) * (2 if gear else 1)))
WIDE = SIZE * (2 if gear else 1)

# ---- bake ----
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 4
scene.render.bake.use_selected_to_active = True
scene.render.bake.use_clear = False
im = bpy.data.images.new("bake", WIDE * 2, SIZE * 2, alpha=True, float_buffer=True)
im.colorspace_settings.name = "Non-Color"
im.generated_color = (0, 0, 0, 0)
mat = bpy.data.materials.new(NAME)
mat.use_nodes = True
nt = mat.node_tree
node = nt.nodes.new("ShaderNodeTexImage")
node.image = im
nt.nodes.active = node
for ob in obs:
    ob.data.materials.clear()
    ob.data.materials.append(mat)
for o in high.values():                          # colour as light, so the bake has no lighting in it
    t = o.data.materials[0].node_tree
    e = t.nodes.new("ShaderNodeEmission")
    t.links.new(next(n for n in t.nodes if n.type == "VERTEX_COLOR").outputs["Color"], e.inputs["Color"])
    t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL").inputs["Surface"])
for q, ob in zip(info["pieces"], obs):
    src = high[q["name"]]
    for o in list(high.values()) + obs:
        o.hide_render = o not in (src, ob)
    only(src, ob)
    bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, cage_extrusion=q["reach"], max_ray_distance=q["reach"] * 3, margin=0, use_clear=False)
say("baked")
a = np.zeros(WIDE * SIZE * 16, dtype=np.float32)
im.pixels.foreach_get(a)
a = a.reshape(SIZE * 2, WIDE * 2, 4)
w = (a[..., 3:] > .5).astype(np.float32)
c = (a[..., :3] * w).reshape(SIZE, 2, WIDE, 2, 3).sum((1, 3))
w = w.reshape(SIZE, 2, WIDE, 2, 1).sum((1, 3))
has = w > 0
c = np.where(has, c / np.maximum(w, 1), 0)
for _ in range(24):                              # colour runs on past the seams
    s, k = np.zeros_like(c), np.zeros_like(w)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
        s += np.roll(c * has, (dy, dx), (0, 1))
        k += np.roll(has.astype(np.float32), (dy, dx), (0, 1))
    c = np.where(has, c, np.where(k > 0, s / np.maximum(k, 1), 0))
    has = has | (k > 0)
c = np.where(has, c, c[has[..., 0]].mean(0))
c = np.where(c > .0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055, c * 12.92)
o = bpy.data.images.new("colour", WIDE, SIZE, alpha=False)
o.pixels.foreach_set(np.concatenate([np.clip(c, 0, 1), np.ones((SIZE, WIDE, 1))], -1).astype(np.float32).ravel())
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 82
scene.view_settings.view_transform = "Raw"
o.save_render(os.path.join(OUT, NAME + ".webp"), scene=scene)
o.pack()
node.image = o
nt.links.new(node.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = .8

# ---- for the game: points, their normals from the clay, their bones ----
made = []
for q, ob in zip(info["pieces"], obs):
    me, src = ob.data, high[q["name"]].data
    n = len(src.vertices)
    nor, bone = np.zeros(n * 3, dtype=np.float32), attr(src, "bone")
    src.vertices.foreach_get("normal", nor)
    nor = nor.reshape(-1, 3)
    tree = KDTree(n)
    for i, v in enumerate(src.vertices):
        tree.insert(v.co, i)
    tree.balance()
    count = len(me.vertices)
    normal, weight = np.zeros((count, 3)), np.zeros((count, len(BONES)))
    for v in me.vertices:
        near = [i for _, i, _ in tree.find_n(v.co, 5) if nor[i] @ np.array(v.normal) > .1]
        m = nor[near].sum(0) if near else np.array(v.normal)
        normal[v.index] = m / max(np.linalg.norm(m), 1e-9)
        weight[v.index, bone[tree.find(v.co)[1]]] = 1
    if q["soft"]:                                # flesh bends over a stretch, everything else stays stiff
        ends = np.array([list(e.vertices) for e in me.edges])
        for _ in range(q["soft"]):
            near, much = weight.copy() * 1.0, np.ones((count, 1))
            for a, b in (ends.T, ends.T[::-1]):
                np.add.at(near, a, weight[b])
                np.add.at(much, a, 1)
            weight = near / much
    best = np.argsort(-weight, 1)[:, :4]
    w = np.take_along_axis(weight, best, 1)
    w[w < .06] = 0
    w /= w.sum(1, keepdims=True)
    uv = np.zeros(len(me.loops) * 2)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    corner, points, index = {}, [], []
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.loops[li].vertex_index
            key = (v, round(uv[li][0] * 8192), round(uv[li][1] * 8192))
            if key not in corner:
                corner[key] = len(points)
                points.append((v, li))
            index.append(corner[key])
    v, li = np.array(points).T
    co = np.array([list(x.co) for x in me.vertices])[v]
    turn = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    made.append(dict(name=q["name"], rule=q["rule"], kind=q["kind"], index=index, position=((turn(co) - [0, info["low"], 0]) * info["scale"]).round(5).ravel().tolist(), normal=turn(normal[v]).round(4).ravel().tolist(),
                     uv=np.stack([uv[li][:, 0], 1 - uv[li][:, 1]], 1).round(5).ravel().tolist(), joints=best[v].ravel().tolist(), weights=w[v].round(4).ravel().tolist()))
json.dump(dict(name=NAME, scale=info["scale"], low=info["low"], bones=info["bones"], pieces=made), open(os.path.join(OUT, NAME + "_mesh.json"), "w"))
for o in list(high.values()) + obs:
    o.hide_render = False
hc = bpy.data.collections.new("high")
scene.collection.children.link(hc)
for o in high.values():
    hc.objects.link(o)
    scene.collection.objects.unlink(o)
bare = sum(q["got"] for q in info["pieces"] if not q["rule"])
say("saved: bare", bare, "gear", sum(q["got"] for q in info["pieces"]) - bare)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + "_low.blend"))
