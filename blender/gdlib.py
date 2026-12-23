"""Shared helpers for the Goblin Defend model scripts.

Everything is built from bevelled primitives, one vertex-colour "paint"
material per model plus a few emissive glow materials, so a creature or a
tower is one or two draw calls in three.js. Blender is Z-up and the front of
every model faces -Y, which the glTF exporter turns into +Z (the direction
the game's creatures walk in and Object3D.lookAt points projectiles).
"""
import bpy, bmesh, math, os
from mathutils import Matrix, Vector, Euler

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)

# One palette for everything, after art/STYLE.txt: woodland greens, warm
# wood and stone, blue/red/teal/yellow accents, gold trim.
PAL = {
    "stone": "#c2b8a3", "stone2": "#a39a87", "stone3": "#7f786b", "slate": "#5d6672",
    "wood": "#9a6440", "wood2": "#74472c", "wood3": "#5a3622", "plank": "#b98256",
    "roof_red": "#c0493b", "roof_blue": "#3f72b5", "roof_teal": "#2f9c8f", "roof_purple": "#6c4a9a",
    "gold": "#e8b84a", "brass": "#c9953a", "iron": "#4c525c", "iron2": "#6c7480", "rope": "#d8c08a",
    "cloth_red": "#b8402f", "cloth_blue": "#3c62a8", "cloth_purple": "#6e3f8f", "cloth_brown": "#7a5a3a",
    "leather": "#6b4428", "leather2": "#8c5c34",
    "goblin": "#7fae4a", "goblin2": "#5e8c36", "ghoul": "#8fa58a", "ghoul2": "#6a8167", "ghoul3": "#475c4d", "rope": "#c8a468", "goblin3": "#3f6327",
    "orc": "#5f8f3a", "orc2": "#46702a", "troll": "#6f8f4a", "troll2": "#526d36", "moss": "#5e8a36",
    "imp": "#d0533f", "imp2": "#9e3426", "lord": "#b8546a", "lord2": "#8a3a4e",
    "bone": "#ece2c6", "bone2": "#c9bd9c", "slime": "#7ccf5a", "slime2": "#4fa23d",
    "wraith": "#7fd0e0", "wraith2": "#3f7f99", "night": "#2c3448", "night2": "#3b4660",
    "skin_dark": "#3a2a2a", "white": "#f4f1ea", "black": "#1d1b1f", "teeth": "#f3ead2",
    "leaf": "#3f8a3a", "leaf2": "#2f6f34", "leaf3": "#58a046", "grass": "#6aa84a",
    "frost": "#a8e6ff", "ice": "#d8f4ff", "poison": "#86d04a", "flame": "#ff8a3a", "curse": "#b05ad8",
    "prism": "#7ee8ff", "chain": "#8ad8ff", "red": "#d33b30",
}
GLOWS = {  # emissive materials: colour, strength
    "eye_yellow": ("#ffd84a", 2.0), "eye_red": ("#ff4a3a", 2.0), "eye_cyan": ("#7ff4ff", 2.0),
    "eye_green": ("#9cff5a", 2.0), "eye_purple": ("#d27aff", 2.0),
    "frost": ("#9fe8ff", 1.6), "poison": ("#8cff4a", 1.6), "flame": ("#ff7a2a", 2.0),
    "curse": ("#c46aff", 1.8), "prism": ("#8ff0ff", 1.8), "chain": ("#9fe0ff", 1.8),
    "gold": ("#ffcf5a", 1.2), "teal": ("#4ff0d0", 1.6), "portal": ("#7a5cff", 1.6), "ember": ("#ffb04a", 1.4),
}


def srgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [1.0]


def lin(c):
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c[:3]] + [1.0]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.fps = 30


_mats = {}


def mat_paint():
    if "paint" in bpy.data.materials:
        return bpy.data.materials["paint"]
    m = bpy.data.materials.new("paint")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Color"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.85
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


def mat_glow(key):
    name = "glow_" + key
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    col, strength = GLOWS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = lin(srgb(col))
    bsdf.inputs["Emission Color"].default_value = lin(srgb(col))
    bsdf.inputs["Emission Strength"].default_value = strength
    bsdf.inputs["Roughness"].default_value = 0.5
    return m


def _bevel(bm, width, angle=50):
    if width <= 0:
        return
    edges = []
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a = e.link_faces[0].normal.angle(e.link_faces[1].normal, 0)
            if a > math.radians(angle):
                edges.append(e)
    if edges:
        r = bmesh.ops.bevel(bm, geom=edges, offset=width, segments=1, profile=0.5, affect="EDGES", clamp_overlap=True)
        for f in r["faces"]:
            f.tag = True  # worn edges are painted lighter, see EDGE


# ---- painted shading -------------------------------------------------------
# The game lights everything with one sun and a sky, so flat colours read as
# plain toy blocks. The shading is painted into the vertex colours instead: it
# costs no texture, no draw call and nothing per frame.
EDGE = 1.16                     # bevelled edges, as if the light caught them
AO_TINT = (0.42, 0.36, 0.50)    # what a fully hidden corner is multiplied by
LOW, HIGH = 0.80, 1.07          # the ground end and the top end of a model


def _dirs(n=28):
    out = []
    for i in range(n):
        z = 1 - (i + 0.5) / n
        r, a = math.sqrt(1 - z * z), i * 2.399963
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    return out


def shade(ob, reach=0.3, low=LOW, high=HIGH, zspan=None):
    """Multiply the "Color" attribute by ambient occlusion and a light-to-dark
    gradient. Glow faces keep their colour: it only mirrors the emission.
    reach is how far away a part can still darken another; zspan is (floor,
    top) when the gradient belongs to more than this one object."""
    from mathutils.bvhtree import BVHTree
    me = ob.data
    vs = [v.co.copy() for v in me.vertices]
    tree = BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in me.polygons])
    zs = [v.z for v in vs]
    z0, z1 = zspan or (min(zs), max(zs))
    col = me.color_attributes["Color"].data
    dirs = _dirs()
    for p in me.polygons:
        if me.materials[p.material_index].name != "paint":
            continue
        n = p.normal
        q = Vector((0, 0, 1)).rotation_difference(n)
        rays = [q @ d for d in dirs]
        for li in p.loop_indices:
            co = vs[me.loops[li].vertex_index]
            o = co.lerp(p.center, 0.12) + n * 0.004
            hid = 0.0
            for d in rays:
                hit = tree.ray_cast(o, d, reach)
                if hit[0] is not None:
                    hid += 1 - 0.6 * hit[3] / reach
            ao = max(0.0, 1 - 1.15 * hid / len(rays))
            t = min(1, max(0, (co.z - z0) / max(1e-4, z1 - z0)))
            g = low + (high - low) * t ** 0.8
            c = list(col[li].color_srgb)
            for i in range(3):
                c[i] = min(1.0, c[i] * (AO_TINT[i] + (1 - AO_TINT[i]) * ao) * g)
            col[li].color_srgb = c


class Builder:
    """Collects parts (each one object weighted to one bone) and joins them."""

    def __init__(self, name):
        self.name = name
        self.parts = []

    def add(self, kind, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), color="stone", bone=None,
            bevel=0.0, glow=None, smooth=False, seg=8, r2=None, sub=1, taper=None, name=None, ring=4, pts=None):
        """kind: box | cyl | cone | ico | sphere | wedge | panel | loft | pyramid.
        size is (x, y, z) full extents; rot in degrees (XYZ)."""
        bm = bmesh.new()
        sx, sy, sz = size
        if kind == "box":
            bmesh.ops.create_cube(bm, size=1.0)
        elif kind in ("cyl", "cone"):
            rb = 0.5
            rt = 0.0 if kind == "cone" else (0.5 if r2 is None else r2 * 0.5)
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=rb, radius2=rt, depth=1.0)
        elif kind == "ico":
            bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=0.5)
        elif kind == "sphere":
            bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=0.5)
        elif kind == "wedge":  # triangular prism, ridge along X at the top
            vs = [bm.verts.new(v) for v in [(-.5, -.5, -.5), (.5, -.5, -.5), (.5, .5, -.5), (-.5, .5, -.5), (-.5, 0, .5), (.5, 0, .5)]]
            for f in [(0, 1, 2, 3), (0, 4, 5, 1), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2)]:
                bm.faces.new([vs[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        elif kind == "panel":  # a flat outline (pts, roughly in the XZ plane) given size[1] of thickness along Y
            n = len(pts)
            vs = [bm.verts.new((x, y - sy / 2, z)) for (x, y, z) in pts] + [bm.verts.new((x, y + sy / 2, z)) for (x, y, z) in pts]
            bm.faces.new(vs[:n])
            bm.faces.new(vs[n:][::-1])
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new([vs[i], vs[n + i], vs[n + j], vs[j]])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            sx = sy = sz = 1
        elif kind == "loft":  # rings (z, half width, front y, back y[, corner cut]) skinned into one faceted solid
            rows = []
            for r in pts:
                z, w, yf, yb = r[:4]
                c = r[4] if len(r) > 4 else 0.3
                d, wc = (yb - yf) * c, w * (1 - c)
                rows.append([bm.verts.new(v) for v in [(-w, yf + d, z), (-wc, yf, z), (wc, yf, z), (w, yf + d, z),
                                                       (w, yb - d, z), (wc, yb, z), (-wc, yb, z), (-w, yb - d, z)]])
            for a, c in zip(rows, rows[1:]):
                for i in range(8):
                    j = (i + 1) % 8
                    bm.faces.new([a[i], a[j], c[j], c[i]])
            bm.faces.new(rows[0][::-1])
            bm.faces.new(rows[-1])
        elif kind == "pyramid":
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=4, radius1=0.7071, radius2=0, depth=1.0)
            bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(45), 3, "Z"))
        else:
            raise ValueError(kind)
        if taper is not None:  # scale the top ring (z > 0) by taper
            for v in bm.verts:
                if v.co.z > 0.01:
                    v.co.x *= taper
                    v.co.y *= taper
        bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
        bm.normal_update()
        if bevel and not smooth:
            _bevel(bm, bevel)
        m = Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot], "XYZ").to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        me = bpy.data.meshes.new(name or "part")
        bm.faces.ensure_lookup_table()
        worn = [f.tag for f in bm.faces]
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = smooth
        ob = bpy.data.objects.new(name or "part", me)
        bpy.context.scene.collection.objects.link(ob)
        attr = me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
        c = srgb(GLOWS[glow][0]) if glow else srgb(PAL.get(color, color))
        lit = [min(1.0, v * EDGE) for v in c[:3]] + [1.0]
        for p, w in zip(me.polygons, worn):
            for li in p.loop_indices:
                attr.data[li].color_srgb = lit if w and not glow else c
        me.materials.append(mat_glow(glow) if glow else mat_paint())
        if bone:
            ob.vertex_groups.new(name=bone).add(range(len(me.vertices)), 1.0, "REPLACE")
        self.parts.append(ob)
        return ob

    def mirror(self, fn):
        """Call fn(side) for side in (-1, 1): left/right symmetric parts."""
        for s in (-1, 1):
            fn(s)

    def turn(self, start, pivot, rot):
        """Rotate every part added since `start` (a len(self.parts)) about a
        point: a weapon is built upright on the hand, then tilted into its grip."""
        m = Matrix.Translation(pivot) @ Euler([math.radians(a) for a in rot], "XYZ").to_matrix().to_4x4() @ Matrix.Translation([-v for v in pivot])
        for ob in self.parts[start:]:
            ob.data.transform(m)

    def join(self, **shading):
        bpy.ops.object.select_all(action="DESELECT")
        for p in self.parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        ob = bpy.context.view_layer.objects.active
        ob.name = self.name
        ob.data.name = self.name
        # Merge duplicate materials into one slot each so the mesh has one
        # primitive per material.
        names = []
        remap = {}
        for i, s in enumerate(ob.material_slots):
            n = s.material.name
            if n not in names:
                names.append(n)
            remap[i] = names.index(n)
        if len(names) != len(ob.material_slots):
            # materials.clear() zeroes the face indices, so read them first
            idx = [remap[p.material_index] for p in ob.data.polygons]
            ob.data.materials.clear()
            for n in names:
                ob.data.materials.append(bpy.data.materials[n])
            for p, i in zip(ob.data.polygons, idx):
                p.material_index = i
        ob.data.color_attributes.active_color = ob.data.color_attributes["Color"]
        self.parts = []
        shade(ob, **shading)
        return ob


def armature(name, bones):
    """bones: list of (name, head, tail, parent). Bones should point up (+Z)
    so that every local X axis is the world X axis: rotation X swings a limb
    forward/back, Y twists it sideways (roll), Z turns it."""
    arm = bpy.data.armatures.new(name + "_rig")
    ob = bpy.data.objects.new(name + "_rig", arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for bn, head, tail, parent in bones:
        eb = arm.edit_bones.new(bn)
        eb.head = head
        eb.tail = tail
        eb.roll = 0
        if parent:
            eb.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "XYZ"
    return ob


def bind(mesh, rig):
    mesh.parent = rig
    mod = mesh.modifiers.new("Armature", "ARMATURE")
    mod.object = rig


def action(rig, name, keys, frames):
    """keys: {bone: [(frame, (rx, ry, rz) degrees or None, (lx, ly, lz) or None, scale or None)]}"""
    ad = rig.animation_data or rig.animation_data_create()
    act = bpy.data.actions.new(name)
    ad.action = act
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    for bn, seq in keys.items():
        pb = rig.pose.bones[bn]
        for k in seq:
            f, r, l = k[0], k[1], k[2]
            s = k[3] if len(k) > 3 else None
            if r is not None:
                pb.rotation_euler = [math.radians(a) for a in r]
                pb.keyframe_insert("rotation_euler", frame=f)
            if l is not None:
                pb.location = l
                pb.keyframe_insert("location", frame=f)
            if s is not None:
                pb.scale = s if isinstance(s, (tuple, list)) else (s, s, s)
                pb.keyframe_insert("scale", frame=f)
    track = ad.nla_tracks.new()
    track.name = name
    track.strips.new(name, int(min(k[0] for seq in keys.values() for k in seq)), act)
    ad.action = None
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    return act


def object_action(ob, name, keys):
    """Object-level animation. keys: [(frame, rot deg or None, loc or None, scale or None)]"""
    ad = ob.animation_data or ob.animation_data_create()
    act = bpy.data.actions.new(name)
    ad.action = act
    base_r, base_l, base_s = tuple(ob.rotation_euler), tuple(ob.location), tuple(ob.scale)
    for f, r, l, s in keys:
        if r is not None:
            ob.rotation_euler = [math.radians(a) for a in r]
            ob.keyframe_insert("rotation_euler", frame=f)
        if l is not None:
            ob.location = l
            ob.keyframe_insert("location", frame=f)
        if s is not None:
            ob.scale = s if isinstance(s, (tuple, list)) else (s, s, s)
            ob.keyframe_insert("scale", frame=f)
    track = ad.nla_tracks.new()
    track.name = name
    track.strips.new(name, int(min(k[0] for k in keys)), act)
    ad.action = None
    ob.rotation_euler, ob.location, ob.scale = base_r, base_l, base_s
    return act


def export(path, selection=None, animations=True, mode="ACTIONS"):
    if selection is not None:
        bpy.ops.object.select_all(action="DESELECT")
        for o in selection:
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=selection is not None,
        export_apply=True, export_yup=True, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_animations=animations, export_animation_mode=mode,
        export_force_sampling=True, export_optimize_animation_size=True, export_def_bones=True,
        export_skins=True, export_cameras=False, export_lights=False, export_extras=False,
        export_anim_slide_to_zero=True,
    )
    return os.path.getsize(path)


def studio(res=(800, 800), target=(0, 0, 0.65), dist=3.2, elev=18, azim=-35, ortho=None, bg="#dfe8d8"):
    """Camera, sun and soft world for preview renders. azim 0 = looking at
    the front (camera on -Y)."""
    s = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            s.render.engine = eng
            break
        except TypeError:
            pass
    s.render.resolution_x, s.render.resolution_y = res
    s.render.film_transparent = False
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = lin(srgb(bg))
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.9
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    s.collection.objects.link(cam)
    s.camera = cam
    a, e = math.radians(azim), math.radians(elev)
    t = Vector(target)
    cam.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.lens = 50
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    s.collection.objects.link(sun)
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
    try:
        sun.data.use_shadow = True
    except Exception:
        pass
    return cam


def ground(size=20, color="#9cc27a"):
    b = Builder("ground")
    b.add("box", (size, size, 0.02), (0, 0, -0.01), color=color)
    return b.join()


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
