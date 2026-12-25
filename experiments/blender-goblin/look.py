"""Quick pictures of a .blend: blender -b out/high.blend --python look.py -- name view [view...]"""
import bpy, sys, math, os
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
VIEWS = {"front": ((1.0, -3.0, 1.35), (0, 0, .64), 26), "back": ((-1.2, 3.0, 1.6), (0, 0, .66), 26), "face": ((.55, -2.0, 1.1), (0, -.12, .99), 17), "face0": ((0, -2.0, .98), (0, -.12, .98), 17), "side": ((3.2, -.3, .9), (0, 0, .66), 26),
         "left": ((3.4, 0, .6), (0, 0, .62), 26), "ahead": ((0, -3.4, .8), (0, 0, .62), 26), "top": ((0, -1.1, 3.6), (0, 0, .7), 24), "hand": ((-1.0, -1.2, .7), (-.38, -.12, .47), 16), "handin": ((.5, -1.2, .5), (-.38, -.12, .47), 16), "feet": ((.7, -1.4, .7), (0, -.03, .2), 18)}
s = bpy.context.scene
if "low" in bpy.data.collections: bpy.data.collections["high" if args[0] == "hi" else "low"].hide_render = False; bpy.data.collections["low" if args[0] == "hi" else "high"].hide_render = True
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .55
def sun(rot, e, c, a=.1):
    l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.color = c; l.angle = a
    o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(x) for x in rot]; s.collection.objects.link(o)
sun((42, 0, 32), 3.6, (1, .92, .78)); sun((-60, 0, -40), 1.2, (.7, .83, 1))
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); s.collection.objects.link(cam); s.camera = cam
s.render.engine = "BLENDER_EEVEE"; s.render.resolution_x = s.render.resolution_y = 760; s.view_settings.view_transform = "Standard"
def pose(clip, phase):
    rig = bpy.data.objects["rig"]
    for t in rig.animation_data.nla_tracks: t.mute = True
    a = bpy.data.actions[clip]; rig.animation_data.action = a
    f = a.frame_range[1] * phase; s.frame_set(int(f), subframe=f % 1)
for v in args[1:]:
    if "@" in v:                                 # view@phase: a moment of the run
        v, ph = v.split("@"); pose("Walk", float(ph)); tag = v + "@" + ph
    else: tag = v
    e, a, f = VIEWS[v]
    cam.location = e; cam.rotation_euler = (Vector(a) - Vector(e)).to_track_quat("-Z", "Y").to_euler(); cam.data.angle = math.radians(f)
    s.render.filepath = os.path.join(OUT, "%s_%s.png" % (args[0], tag)); bpy.ops.render.render(write_still=True)
