"""Quick pictures side by side: blender -b out/<name>_high.blend --python look.py -- <name> out.png view[:gear=level,...] ...
Views: front back face side top; gear as in front:armor=3,health=6 ."""
import bpy, sys, math, os, json
import numpy as np
from mathutils import Vector
NAME, TO, *SHOTS = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
VIEWS = {"front": ((1.0, -3.0, 1.35), (0, 0, .66), 28), "back": ((-1.2, 3.0, 1.6), (0, 0, .66), 28), "face": ((.55, -2.0, 1.2), (0, -.10, .93), 20),
         "side": ((3.2, -.3, .9), (0, 0, .66), 28), "top": ((0, -1.6, 3.2), (0, 0, .7), 26), "hand": ((-1.0, -1.4, .7), (-.4, -.1, .5), 20)}
info = json.load(open(os.path.join(OUT, NAME + "_pieces.json")))
low = "low" in bpy.data.collections
s = bpy.context.scene
if low:
    bpy.data.collections["high"].hide_render = True
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
def sun(rot, e, c):
    l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.color = c; l.angle = .1
    o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(x) for x in rot]; s.collection.objects.link(o)
sun((42, 0, 32), 3.6, (1, .92, .78)); sun((-60, 0, -40), 1.2, (.7, .83, 1))
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); s.collection.objects.link(cam); s.camera = cam
s.render.engine = "BLENDER_EEVEE"; s.render.resolution_x = s.render.resolution_y = 640; s.view_settings.view_transform = "Standard"
def fits(rule, wear):
    what, when = rule
    if what == "spell": return wear.get("spell") == when
    have = int(wear.get(what, 0))
    return when[0] <= have <= when[1] if isinstance(when, list) else have >= when
pics = []
for i, shot in enumerate(SHOTS):
    view, _, wear = shot.partition(":")
    wear = dict(g.split("=") for g in wear.split(",")) if wear else {}
    for q in info["pieces"]:
        o = bpy.data.objects.get(("low_" if low else "") + q["name"])
        if o: o.hide_render = not all(fits(r, wear) for r in q["rule"])
    e, a, f = VIEWS[view]
    cam.location = e; cam.rotation_euler = (Vector(a) - Vector(e)).to_track_quat("-Z", "Y").to_euler(); cam.data.angle = math.radians(f)
    s.render.filepath = os.path.join(OUT, "look%d.png" % i); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(s.render.filepath, check_existing=False)
    pics.append(np.array(im.pixels[:], dtype=np.float32).reshape(640, 640, 4))
all_ = np.concatenate(pics, 1)
o = bpy.data.images.new("sheet", all_.shape[1], 640); o.pixels.foreach_set(all_.ravel()); o.filepath_raw = TO; o.file_format = "PNG"; o.save()
