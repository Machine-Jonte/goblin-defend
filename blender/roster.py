# Executed inside creatures.py: the other eleven creatures.
PAL.update({"steel": "#7088aa", "steel2": "#4d6080", "steel3": "#34425a", "lordcape": "#8e2a2a",
            "bandana": "#f2c230", "vest": "#8a5a34", "robe": "#5b3680", "robe2": "#3f2560", "stone_g": "#9a958a",
            "stone_g2": "#77736a", "hood": "#3e5f78", "hood2": "#25394d"})


def weapon_sword(b, g, s=-1, length=0.5, color="iron2", bone=None, guard="brass", up=True):
    x, y, z = g["hand"](s)
    bn = bone or ("armR" if s < 0 else "armL")
    b.add("box", (0.05, 0.05, 0.14), (x, y - 0.02, z), color="leather", bone=bn)
    b.add("box", (0.18, 0.06, 0.04), (x, y - 0.02, z + 0.08), color=guard, bone=bn, bevel=0.01)
    b.add("box", (0.075, 0.025, length), (x, y - 0.02, z + 0.1 + length / 2), color=color, bone=bn, bevel=0.008, taper=0.4)


def ghoul_lord(b):
    p = dict(skin="lord", skin2="lord2", top="lord", pants="lord2", boot="skin_dark", hunch=12, heady=-0.08,
             arm=0.5, armw=0.13, hip=0.42, shoulder=0.84, headz=1.08, head=0.44, torso=(0.5, 0.34), ttaper=1.05,
             sleeve="lord", hand="lord2", legw=0.14, sw=0.3, shoulderc="iron")
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.28, earc="lord2", brow="lord2", nose="lord2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # gold crown with five points
    b.add("cyl", (hs * 0.95, hs * 0.95, 0.08), (0, hy, hz + hs * 0.48), color="gold", bone="head", seg=8, bevel=0.01)
    for i in range(5):
        a = math.radians(-90 + (i - 2) * 38)
        b.add("cone", (0.08, 0.08, 0.13), (math.cos(a) * hs * 0.42, hy + math.sin(a) * hs * 0.42, hz + hs * 0.58), color="gold", bone="head", seg=4)
    b.add("ico", (0.07, 0.07, 0.07), (0, hy - hs * 0.47, hz + hs * 0.49), glow="eye_red", bone="head")
    # spiked iron pauldrons
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.04)
        b.add("sphere", (0.26, 0.26, 0.18), (x, hy * 0.3, g["sh"] + 0.04), color="iron", bone=bn, seg=8, ring=4)
        b.add("cone", (0.07, 0.07, 0.14), (x + sd * 0.04, hy * 0.3, g["sh"] + 0.16), rot=(0, sd * 20, 0), color="bone", bone=bn, seg=4)
    # belt with gold buckle, loincloth
    b.add("box", (0.52, 0.36, 0.06), (0, 0, 0.52), color="leather", bone="hips", bevel=0.01)
    b.add("box", (0.1, 0.03, 0.08), (0, -0.185, 0.52), color="gold", bone="hips", bevel=0.01)
    b.add("box", (0.24, 0.05, 0.22), (0, -0.17, 0.38), rot=(-6, 0, 0), color="lordcape", bone="hips", bevel=0.01, taper=1.2)
    # cape
    b.add("box", (0.48, 0.04, 0.62), (0, 0.06, -0.33), rot=(8, 0, 0), color="lordcape", bone="cape", bevel=0.01, taper=1.0)
    # great cleaver
    x, y, z = g["hand"](-1)
    b.add("box", (0.05, 0.05, 0.36), (x, y - 0.02, z + 0.08), color="wood3", bone="armR")
    b.add("box", (0.04, 0.26, 0.4), (x, y - 0.1, z + 0.4), color="iron2", bone="armR", bevel=0.01, taper=0.85)
    b.add("box", (0.045, 0.04, 0.4), (x, y + 0.03, z + 0.4), color="iron", bone="armR")
    bones.append(("cape", (0, 0.2, g["sh"] - 0.02), (0, 0.2, g["sh"] + 0.1), "chest"))
    cape = [(0, (14, 0, 0), None), (6, (24, 0, 0), None), (12, (14, 0, 0), None), (18, (24, 0, 0), None), (24, (14, 0, 0), None)]
    return bones, dict(walk=dict(arm=26, swing=26, lean=8, bob=0.05, extra={"cape": cape}),
                       idle={"cape": [(0, (6, 0, 0), None), (24, (10, 0, 0), None), (48, (6, 0, 0), None)]},
                       death={"cape": [(0, (14, 0, 0), None), (14, (-30, 0, 0), None), (30, (-35, 0, 0), None)]})


def runner(b):
    p = dict(skin="goblin", skin2="goblin2", top="vest", pants="cloth_brown", boot="leather", hunch=8, heady=-0.06,
             arm=0.42, armw=0.09, hip=0.44, shoulder=0.84, headz=1.08, head=0.46, torso=(0.36, 0.26), ttaper=0.9,
             sleeve="goblin", hand="goblin2", legw=0.11, legx=0.1)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.36, earc="goblin2", nose="goblin2", teeth=False)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # grin
    b.add("box", (hs * 0.45, 0.03, 0.035), (0, hy - hs * 0.47, hz - hs * 0.26), color="black", bone="head")
    b.add("cone", (0.04, 0.04, 0.05), (hs * 0.1, hy - hs * 0.48, hz - hs * 0.22), rot=(180, 0, 0), color="teeth", bone="head", seg=4)
    # yellow bandana with trailing knot
    b.add("box", (hs * 1.06, hs * 0.98, hs * 0.26), (0, hy, hz + hs * 0.33), color="bandana", bone="head", bevel=0.03)
    b.add("box", (0.08, 0.07, 0.07), (0, hy + hs * 0.52, hz + hs * 0.3), color="bandana", bone="head", bevel=0.01)
    b.add("box", (0.1, 0.03, 0.2), (0.04, hy + hs * 0.56, hz + hs * 0.16), rot=(25, 18, 0), color="bandana", bone="head", bevel=0.01)
    b.add("box", (0.09, 0.03, 0.17), (-0.04, hy + hs * 0.56, hz + hs * 0.15), rot=(20, -22, 0), color="bandana", bone="head", bevel=0.01)
    # vest opening, belt with pouch
    b.add("box", (0.1, 0.02, 0.28), (0, -0.14, 0.7), color="goblin", bone="chest")
    b.add("box", (0.38, 0.28, 0.05), (0, 0, 0.52), color="leather", bone="hips", bevel=0.01)
    b.add("box", (0.1, 0.07, 0.1), (0.14, -0.13, 0.47), color="leather2", bone="hips", bevel=0.015)
    # dagger
    weapon_sword(b, g, -1, length=0.24, color="iron2", guard="leather2")
    return bones, dict(walk=dict(arm=42, swing=40, lean=14, bob=0.05, arms_out=4))


def orc(b):
    p = dict(skin="orc", skin2="orc2", top="leather", pants="cloth_brown", boot="leather", hunch=6, heady=-0.04,
             arm=0.48, armw=0.13, hip=0.44, shoulder=0.86, headz=1.08, head=0.42, torso=(0.5, 0.32), ttaper=1.12,
             sleeve="orc", hand="orc2", legw=0.14, sw=0.29, shoulderc="iron")
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_red", ears=0.16, earc="orc2", brow="orc2", teeth=False)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # under-bite jaw with tusks
    b.add("box", (hs * 0.8, hs * 0.5, hs * 0.3), (0, hy - hs * 0.08, hz - hs * 0.36), color="orc2", bone="head", bevel=0.03)
    for sd in (-1, 1):
        b.add("cone", (0.05, 0.05, 0.12), (sd * hs * 0.24, hy - hs * 0.32, hz - hs * 0.2), color="teeth", bone="head", seg=4)
    # top-knot
    b.add("box", (0.1, 0.2, 0.08), (0, hy + 0.02, hz + hs * 0.5), color="black", bone="head", bevel=0.02)
    b.add("box", (0.07, 0.07, 0.22), (0, hy + hs * 0.42, hz + hs * 0.34), rot=(-30, 0, 0), color="black", bone="head", bevel=0.02)
    # iron chest plate and a cross strap
    b.add("box", (0.4, 0.06, 0.26), (0, -0.16, 0.74), color="iron2", bone="chest", bevel=0.02)
    b.add("box", (0.08, 0.34, 0.5), (0, 0, 0.72), rot=(0, 38, 0), color="leather2", bone="chest")
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        b.add("box", (0.22, 0.26, 0.12), (sd * (g["sw"] + 0.05), 0, g["sh"] + 0.06), rot=(0, sd * -18, 0), color="iron", bone=bn, bevel=0.025)
        b.add("box", (0.15, 0.15, 0.06), (sd * (g["sw"] + 0.04), 0, g["sh"] - 0.36), color="leather2", bone=bn, bevel=0.01)
    b.add("box", (0.52, 0.34, 0.07), (0, 0, 0.52), color="leather2", bone="hips", bevel=0.01)
    # axe
    x, y, z = g["hand"](-1)
    b.add("box", (0.05, 0.05, 0.62), (x, y - 0.02, z + 0.16), color="wood2", bone="armR")
    b.add("wedge", (0.04, 0.24, 0.26), (x, y - 0.14, z + 0.4), rot=(0, 0, 0), color="iron2", bone="armR", bevel=0.005)
    b.add("box", (0.06, 0.08, 0.12), (x, y - 0.02, z + 0.4), color="iron", bone="armR", bevel=0.01)
    return bones, dict(walk=dict(arm=30, swing=30, lean=6, bob=0.04, arms_out=8))


def skeleton(b):
    p = dict(skin="bone", skin2="bone2", top="bone", pants="bone", boot="bone2", hunch=0, heady=-0.02,
             arm=0.46, armw=0.065, hip=0.46, shoulder=0.88, headz=1.1, head=0.4, torso=(0.3, 0.16), ttaper=1.2,
             sleeve="bone", hand="bone2", legw=0.075, legx=0.1, sw=0.22, shoulderc="bone2")
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    # sockets and nose hole, glowing pinpricks, a jaw with teeth
    for sd in (-1, 1):
        b.add("box", (hs * 0.26, 0.03, hs * 0.22), (sd * hs * 0.2, fy, hz + hs * 0.04), color="black", bone="head")
        b.add("ico", (0.05, 0.02, 0.05), (sd * hs * 0.2, fy - 0.012, hz + hs * 0.04), glow="eye_red", bone="head")
    b.add("cone", (0.06, 0.03, 0.07), (0, fy, hz - hs * 0.14), rot=(0, 0, 0), color="black", bone="head", seg=3)
    b.add("box", (hs * 0.74, hs * 0.7, hs * 0.22), (0, hy - 0.03, hz - hs * 0.5), color="bone2", bone="head", bevel=0.02)
    for i in range(5):
        b.add("box", (0.035, 0.02, 0.05), ((i - 2) * hs * 0.12, fy - 0.03, hz - hs * 0.38), color="teeth", bone="head")
    # ribcage bars and a spine
    for i in range(4):
        b.add("box", (0.34 - i * 0.03, 0.2, 0.035), (0, -0.005, 0.66 + i * 0.065), color="bone", bone="chest", bevel=0.008)
    b.add("box", (0.06, 0.06, 0.36), (0, 0.04, 0.72), color="bone2", bone="chest")
    # rusty half-helmet and a round shield on the left arm
    b.add("sphere", (hs * 1.08, hs * 1.04, hs * 0.66), (0, hy, hz + hs * 0.24), color="iron", bone="head", seg=8, ring=4)
    x, y, z = g["hand"](1)
    b.add("cyl", (0.4, 0.4, 0.06), (x + 0.06, y - 0.02, z + 0.2), rot=(0, 90, 0), color="wood", bone="armL", seg=10, bevel=0.01)
    b.add("cyl", (0.12, 0.12, 0.08), (x + 0.08, y - 0.02, z + 0.2), rot=(0, 90, 0), color="iron2", bone="armL", seg=8)
    b.add("cyl", (0.42, 0.42, 0.04), (x + 0.06, y - 0.02, z + 0.2), rot=(0, 90, 0), color="iron", bone="armL", seg=10, r2=1.0)
    weapon_sword(b, g, -1, length=0.46)
    return bones, dict(walk=dict(arm=26, swing=30, lean=2, bob=0.03, arms_out=6),
                       idle={"head": [(0, (0, -10, 4), None), (24, (6, 10, -4), None), (48, (0, -10, 4), None)]})


def imp(b):
    p = dict(skin="imp", skin2="imp2", top="imp", pants="imp2", boot="skin_dark", hunch=6, heady=-0.04,
             arm=0.36, armw=0.1, hip=0.36, shoulder=0.76, headz=1.0, head=0.5, torso=(0.42, 0.34), ttaper=0.8,
             sleeve="imp", hand="imp2", legw=0.13, legx=0.11)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.18, earc="imp2", brow="skin_dark", nose=None)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # curved horns
    for sd in (-1, 1):
        b.add("cone", (0.1, 0.1, 0.2), (sd * hs * 0.3, hy + 0.02, hz + hs * 0.58), rot=(-12, sd * 22, 0), color="bone", bone="head", seg=5)
    # belly
    b.add("box", (0.3, 0.06, 0.24), (0, -0.17, 0.6), color="#e07a5e", bone="chest", bevel=0.03)
    # bat wings on their own bones, hinged at the shoulder blades
    for sd in (-1, 1):
        bn = "wingL" if sd > 0 else "wingR"
        x0 = sd * 0.12
        b.add("box", (0.4, 0.03, 0.06), (x0 + sd * 0.2, 0.22, 0.98), rot=(0, sd * -28, 0), color="imp2", bone=bn)
        b.add("wedge", (0.42, 0.02, 0.34), (x0 + sd * 0.22, 0.22, 0.84), rot=(180, 0, sd * 0), color="skin_dark", bone=bn)
    # tail with a spade tip
    b.add("box", (0.05, 0.36, 0.05), (0, 0.32, 0.34), rot=(-20, 0, 0), color="imp", bone="tail")
    b.add("pyramid", (0.12, 0.04, 0.14), (0, 0.5, 0.42), rot=(-70, 0, 0), color="imp2", bone="tail")
    bones += [("wingL", (0.12, 0.17, 0.92), (0.12, 0.17, 1.02), "chest"),
              ("wingR", (-0.12, 0.17, 0.92), (-0.12, 0.17, 1.02), "chest"),
              ("tail", (0, 0.16, 0.38), (0, 0.16, 0.48), "hips")]
    flap = lambda d: [(0, (0, 0, d * 30), None), (3, (0, 0, d * -20), None), (6, (0, 0, d * 30), None),
                      (9, (0, 0, d * -20), None), (12, (0, 0, d * 30), None), (15, (0, 0, d * -20), None),
                      (18, (0, 0, d * 30), None), (21, (0, 0, d * -20), None), (24, (0, 0, d * 30), None)]
    tail = [(0, (0, -25, 0), None), (12, (0, 25, 0), None), (24, (0, -25, 0), None)]
    return bones, dict(walk=dict(arm=34, swing=34, lean=10, bob=0.06, extra={"wingL": flap(-1), "wingR": flap(1), "tail": tail}),
                       idle={"wingL": [(0, (0, 0, -10), None), (24, (0, 0, 10), None), (48, (0, 0, -10), None)],
                             "wingR": [(0, (0, 0, 10), None), (24, (0, 0, -10), None), (48, (0, 0, 10), None)],
                             "tail": [(0, (0, -20, 0), None), (24, (0, 20, 0), None), (48, (0, -20, 0), None)]},
                       death={"wingL": [(0, (0, 0, 0), None), (14, (0, 0, -40), None), (30, (0, 0, -40), None)],
                              "wingR": [(0, (0, 0, 0), None), (14, (0, 0, 40), None), (30, (0, 0, 40), None)]})


def wraith(b):
    p = dict(skin="hood2", skin2="wraith2", top="hood", pants="hood", boot="hood", hunch=10, heady=-0.06,
             arm=0.48, armw=0.11, hip=0.44, shoulder=0.88, headz=1.1, head=0.4, torso=(0.4, 0.3), ttaper=0.85,
             sleeve="hood", hand="wraith", legw=0.12, robe=True, feet=False, shoulderc="hood")
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("ico", (0.1, 0.04, 0.07), (sd * hs * 0.18, hy + 0.04 - hs * 0.575 - 0.05, hz), glow="eye_cyan", bone="head")
    # hood: a peaked shell around the dark face
    b.add("box", (hs * 1.25, hs * 1.15, hs * 1.05), (0, hy + 0.04, hz + 0.03), color="hood", bone="head", bevel=0.06, taper=0.7)
    b.add("cone", (hs * 0.8, hs * 0.8, hs * 0.5), (0, hy + 0.08, hz + hs * 0.65), rot=(-25, 0, 0), color="hood", bone="head", seg=6)
    b.add("box", (hs * 0.9, 0.03, hs * 0.78), (0, hy + 0.04 - hs * 0.575 - 0.02, hz - 0.02), color="black", bone="head")
    # robe skirt hanging from the hips, its ragged hem, wispy cyan glow
    b.add("cyl", (0.62, 0.52, 0.46), (0, 0.02, 0.28), color="hood", bone="hips", seg=8, r2=0.7, bevel=0.01)
    for i in range(8):
        a = math.radians(i * 45 + 22)
        b.add("cone", (0.12, 0.08, 0.16), (math.cos(a) * 0.27, 0.02 + math.sin(a) * 0.23, 0.02), rot=(180, 0, 0), color="hood2", bone="hips", seg=4)
    b.add("cyl", (0.34, 0.3, 0.06), (0, 0.02, 0.06), color="wraith", bone="hips", seg=8, glow="frost")
    # tattered sleeve cuffs and bony hands
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x, y, z = g["hand"](sd)
        b.add("cone", (0.18, 0.18, 0.16), (x, y, z + 0.08), rot=(180, 0, 0), color="hood2", bone=bn, seg=5, r2=None)
        for j in (-1, 1):
            b.add("cone", (0.025, 0.025, 0.1), (x + j * 0.025, y - 0.03, z - 0.1), rot=(180, 0, 0), color="wraith", bone=bn, seg=4)
    # float: the whole body bobs, arms reach forward
    bob = [(0, None, (0, 0.05, 0)), (12, None, (0, 0.11, 0)), (24, None, (0, 0.05, 0))]
    reach = lambda d: [(0, (-50, 0, d * 6), None), (12, (-60, 0, d * 10), None), (24, (-50, 0, d * 6), None)]
    custom_walk = {"root": bob, "armL": reach(1), "armR": reach(-1),
                   "hips": [(0, (8, -6, 0), None), (12, (8, 6, 0), None), (24, (8, -6, 0), None)],
                   "legL": [(0, (0, 0, 0), None)], "legR": [(0, (0, 0, 0), None)]}
    return bones, dict(walk=dict(arm=0, swing=0, lean=6, bob=0.0, extra=custom_walk),
                       idle={"root": [(0, None, (0, 0.05, 0)), (24, None, (0, 0.12, 0)), (48, None, (0, 0.05, 0))]},
                       death={"root": [(0, (0, 0, 0), (0, 0.05, 0), 1.0), (10, (0, 40, 0), (0, 0.2, 0), (1.1, 0.9, 1.1)),
                                       (24, (0, 160, 0), (0, -0.1, 0), (0.6, 0.15, 0.6)), (30, (0, 200, 0), (0, -0.2, 0), (0.3, 0.02, 0.3))]})


def troll(b):
    p = dict(skin="troll", skin2="troll2", top="troll", pants="cloth_brown", boot="troll2", hunch=22, heady=-0.16,
             arm=0.56, armw=0.15, hip=0.4, shoulder=0.84, headz=0.98, head=0.34, torso=(0.56, 0.42), ttaper=0.95,
             sleeve="troll", hand="troll2", legw=0.17, legx=0.14, sw=0.3, shoulderc="troll2")
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.14, earc="troll2", brow="troll2", nose="troll2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # big belly, moss and mushrooms on the back
    b.add("sphere", (0.46, 0.3, 0.34), (0, -0.1, 0.58), color="#86a65e", bone="chest", seg=8, ring=4)
    for (x, z, sc) in [(-0.14, 0.86, 1.0), (0.1, 0.74, 0.8), (0.18, 0.92, 0.7)]:
        b.add("ico", (0.2 * sc, 0.1 * sc, 0.16 * sc), (x, 0.22, z), color="moss", bone="chest")
    b.add("cyl", (0.04, 0.04, 0.06), (0.16, 0.25, 0.97), color="bone", bone="chest", seg=5)
    b.add("sphere", (0.12, 0.12, 0.06), (0.16, 0.25, 1.01), color="cloth_red", bone="chest", seg=6, ring=3)
    b.add("box", (0.58, 0.44, 0.16), (0, 0, 0.42), color="cloth_brown", bone="hips", bevel=0.02)
    # tusks
    for sd in (-1, 1):
        b.add("cone", (0.05, 0.05, 0.1), (sd * hs * 0.24, hy - hs * 0.48, hz - hs * 0.22), color="teeth", bone="head", seg=4)
    # club
    x, y, z = g["hand"](-1)
    b.add("cyl", (0.07, 0.07, 0.4), (x, y - 0.02, z + 0.1), color="wood2", bone="armR", seg=6)
    b.add("cyl", (0.2, 0.2, 0.36), (x, y - 0.02, z + 0.44), color="wood", bone="armR", seg=7, r2=1.3, bevel=0.02)
    for k in range(3):
        a = math.radians(k * 120)
        b.add("cone", (0.05, 0.05, 0.08), (x + math.cos(a) * 0.12, y - 0.02 + math.sin(a) * 0.12, z + 0.48), rot=(math.sin(a) * -90, math.cos(a) * 90, 0), color="iron", bone="armR", seg=4)
    return bones, dict(walk=dict(arm=24, swing=24, lean=6, bob=0.05, arms_out=10))


def golem(b):
    p = dict(skin="stone_g", skin2="stone_g2", top="stone_g", pants="stone_g2", boot="stone_g2", hunch=8, heady=-0.1,
             arm=0.5, armw=0.18, hip=0.4, shoulder=0.84, headz=1.0, head=0.3, torso=(0.6, 0.42), ttaper=1.15,
             sleeve="stone_g", hand="stone_g2", legw=0.2, legx=0.15, sw=0.32, shoulderc="stone_g2")
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    b.add("box", (hs * 0.8, 0.03, 0.06), (0, fy - 0.005, hz + 0.02), glow="teal", bone="head")
    # glowing crystals growing out of the shoulders and back, rune on the chest
    for (x, y, z, rx, ry, h) in [(0.18, 0.2, 0.95, -30, 20, 0.3), (-0.12, 0.22, 0.88, -40, -15, 0.26), (0.02, 0.24, 1.0, -20, 0, 0.36),
                                 (0.34, 0, 0.98, 0, 30, 0.2), (-0.36, 0.02, 0.96, 0, -30, 0.18)]:
        bn = "chest" if abs(x) < 0.3 else ("armL" if x > 0 else "armR")
        b.add("cone", (0.1, 0.1, h), (x, y, z), rot=(rx, ry, 0), glow="teal", bone=bn, seg=5)
    b.add("box", (0.16, 0.03, 0.16), (0, -0.215, 0.7), rot=(0, 45, 0), glow="teal", bone="chest")
    # chunky stone slabs: shoulder boulders, big fists
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x, y, z = g["hand"](sd)
        b.add("ico", (0.3, 0.3, 0.26), (sd * (g["sw"] + 0.06), 0, g["sh"] + 0.04), color="stone_g2", bone=bn)
        b.add("box", (0.26, 0.26, 0.24), (x, y, z), color="stone_g2", bone=bn, bevel=0.04)
        b.add("box", (0.22, 0.24, 0.12), (sd * 0.15, -0.05, 0.36), color="stone_g", bone="legL" if sd > 0 else "legR", bevel=0.03)
    b.add("box", (0.4, 0.06, 0.12), (0, -0.21, 0.84), color="moss", bone="chest", bevel=0.02)
    return bones, dict(walk=dict(arm=20, swing=22, lean=4, bob=0.06, arms_out=10),
                       idle={"head": [(0, (0, -8, 0), None), (24, (0, 8, 0), None), (48, (0, -8, 0), None)]})


def necromancer(b):
    p = dict(skin="bone", skin2="bone2", top="robe", pants="robe", boot="skin_dark", hunch=4, heady=-0.03,
             arm=0.46, armw=0.11, hip=0.44, shoulder=0.88, headz=1.1, head=0.36, torso=(0.4, 0.3), ttaper=0.85,
             sleeve="robe", hand="bone2", legw=0.12, robe=True, shoulderc="robe2")
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("box", (hs * 0.2, 0.03, hs * 0.16), (sd * hs * 0.16, hy - hs * 0.575 - 0.03, hz + hs * 0.04), color="black", bone="head")
        b.add("ico", (0.05, 0.02, 0.05), (sd * hs * 0.16, hy - hs * 0.575 - 0.045, hz + hs * 0.04), glow="eye_purple", bone="head")
    b.add("box", (hs * 0.36, 0.03, 0.035), (0, hy - hs * 0.575 - 0.03, hz - hs * 0.2), color="black", bone="head")
    # tall pointed hood, robe skirt with a gold hem, a sash
    b.add("box", (hs * 1.25, hs * 1.15, hs * 1.0), (0, hy + 0.04, hz + 0.04), color="robe2", bone="head", bevel=0.05, taper=0.75)
    b.add("cone", (hs * 0.85, hs * 0.85, hs * 0.8), (0, hy + 0.1, hz + hs * 0.75), rot=(-28, 0, 0), color="robe2", bone="head", seg=6)
    b.add("box", (hs * 0.9, 0.03, hs * 0.85), (0, hy + 0.04 - hs * 0.575 - 0.02, hz - 0.03), color="black", bone="head")
    b.add("box", (hs * 0.7, 0.03, hs * 0.66), (0, hy + 0.04 - hs * 0.575 - 0.04, hz - 0.04), color="bone", bone="head", bevel=0.01)
    b.add("cyl", (0.64, 0.56, 0.48), (0, 0.02, 0.3), color="robe", bone="hips", seg=8, r2=0.72, bevel=0.01)
    b.add("cyl", (0.66, 0.58, 0.05), (0, 0.02, 0.05), color="gold", bone="hips", seg=8)
    b.add("box", (0.42, 0.32, 0.06), (0, 0, 0.54), color="cloth_red", bone="hips", bevel=0.01)
    b.add("box", (0.08, 0.03, 0.24), (0.08, -0.17, 0.42), color="cloth_red", bone="hips")
    # skull pendant
    b.add("box", (0.09, 0.05, 0.09), (0, -0.17, 0.78), color="bone", bone="chest", bevel=0.015)
    # staff: gnarled shaft, skull on top, a glowing orb
    x, y, z = g["hand"](-1)
    b.add("cyl", (0.05, 0.05, 1.05), (x, y - 0.04, z + 0.22), color="wood3", bone="armR", seg=5)
    b.add("box", (0.13, 0.13, 0.12), (x, y - 0.04, z + 0.78), color="bone", bone="armR", bevel=0.025)
    b.add("box", (0.1, 0.02, 0.03), (x, y - 0.11, z + 0.77), color="black", bone="armR")
    b.add("ico", (0.12, 0.12, 0.12), (x, y - 0.04, z + 0.92), glow="curse", bone="armR", sub=1)
    for sd in (-1, 1):
        b.add("cone", (0.04, 0.04, 0.14), (x + sd * 0.06, y - 0.04, z + 0.86), rot=(0, sd * 25, 0), color="wood3", bone="armR", seg=4)
    return bones, dict(walk=dict(arm=12, swing=26, lean=2, bob=0.03, arms_out=4,
                                 extra={"armR": [(0, (-22, 0, -4), None), (12, (-12, 0, -4), None), (24, (-22, 0, -4), None)]}),
                       idle={"armR": [(0, (-20, 0, -4), None), (24, (-26, 0, -4), None), (48, (-20, 0, -4), None)]})


def deathknight(b):
    p = dict(skin="steel", skin2="steel2", top="steel", pants="steel2", boot="steel3", hunch=0, heady=-0.02,
             arm=0.48, armw=0.13, hip=0.46, shoulder=0.9, headz=1.12, head=0.36, torso=(0.48, 0.32), ttaper=1.15,
             sleeve="steel2", hand="steel3", legw=0.14, sw=0.27, shoulderc="steel")
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    # great helm: visor slit glowing red, a crest of horns
    b.add("box", (hs * 0.8, 0.03, 0.05), (0, fy - 0.005, hz + 0.03), glow="eye_red", bone="head")
    b.add("box", (0.04, 0.03, hs * 0.4), (0, fy - 0.005, hz - hs * 0.15), color="steel3", bone="head")
    for sd in (-1, 1):
        b.add("cone", (0.08, 0.08, 0.26), (sd * hs * 0.48, hy, hz + hs * 0.38), rot=(0, sd * 50, 0), color="bone2", bone="head", seg=5)
    b.add("box", (0.06, hs * 0.9, 0.1), (0, hy, hz + hs * 0.5), color="steel3", bone="head", bevel=0.01)
    # layered pauldrons, gold trim, chest emblem, armoured skirt
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.05)
        b.add("sphere", (0.28, 0.3, 0.2), (x, 0, g["sh"] + 0.05), color="steel", bone=bn, seg=8, ring=4)
        b.add("box", (0.26, 0.28, 0.05), (x + sd * 0.02, 0, g["sh"] - 0.04), rot=(0, sd * -25, 0), color="gold", bone=bn)
        b.add("cone", (0.06, 0.06, 0.12), (x, 0, g["sh"] + 0.17), color="steel3", bone=bn, seg=4)
    b.add("box", (0.14, 0.04, 0.16), (0, -0.18, 0.78), rot=(0, 45, 0), color="eye_red", bone="chest", glow="eye_red")
    b.add("box", (0.52, 0.36, 0.06), (0, 0, 0.56), color="gold", bone="hips", bevel=0.01)
    b.add("cyl", (0.54, 0.4, 0.2), (0, 0, 0.44), color="steel2", bone="hips", seg=8, r2=0.85)
    # tattered dark cape
    b.add("box", (0.5, 0.04, 0.72), (0, 0.06, -0.38), rot=(6, 0, 0), color="#3a2238", bone="cape", bevel=0.01, taper=1.0)
    for i in range(4):
        b.add("cone", (0.12, 0.03, 0.12), (-0.19 + i * 0.125, 0.1, -0.78), rot=(180, 0, 0), color="#3a2238", bone="cape", seg=4)
    bones.append(("cape", (0, 0.2, g["sh"] - 0.02), (0, 0.2, g["sh"] + 0.1), "chest"))
    # runed greatsword held point-down-forward
    x, y, z = g["hand"](-1)
    b.add("box", (0.05, 0.05, 0.18), (x, y - 0.02, z), color="leather", bone="armR")
    b.add("box", (0.24, 0.06, 0.05), (x, y - 0.02, z + 0.1), color="steel3", bone="armR", bevel=0.01)
    b.add("box", (0.1, 0.03, 0.66), (x, y - 0.02, z + 0.45), color="iron2", bone="armR", bevel=0.008, taper=0.5)
    b.add("box", (0.025, 0.035, 0.46), (x, y - 0.02, z + 0.4), glow="eye_red", bone="armR")
    cape = [(0, (16, 0, 0), None), (6, (26, 0, 0), None), (12, (16, 0, 0), None), (18, (26, 0, 0), None), (24, (16, 0, 0), None)]
    return bones, dict(walk=dict(arm=22, swing=26, lean=2, bob=0.035, arms_out=6, extra={"cape": cape}),
                       idle={"cape": [(0, (4, 0, 0), None), (24, (9, 0, 0), None), (48, (4, 0, 0), None)]},
                       death={"cape": [(0, (14, 0, 0), None), (14, (-30, 0, 0), None), (30, (-35, 0, 0), None)]})


def slime(b):
    # A blob on a three-bone hop rig: body squashes and stretches, the eyes
    # ride on top with a little lag.
    b.add("sphere", (0.78, 0.72, 0.62), (0, 0, 0.3), color="slime", bone="body", smooth=True, seg=14, ring=8)
    b.add("sphere", (0.84, 0.78, 0.12), (0, 0, 0.06), color="slime2", bone="body", smooth=True, seg=14, ring=4)
    b.add("sphere", (0.2, 0.14, 0.1), (-0.16, -0.18, 0.5), color="#c8f0a0", bone="body", smooth=True, seg=8, ring=4)
    for (x, y) in [(0.3, -0.18), (-0.28, 0.1), (0.1, 0.32)]:
        b.add("sphere", (0.1, 0.1, 0.14), (x, y, 0.08), color="slime2", bone="body", smooth=True, seg=6, ring=4)
    for sd in (-1, 1):
        b.add("sphere", (0.18, 0.12, 0.2), (sd * 0.13, -0.3, 0.42), color="white", bone="top", smooth=True, seg=10, ring=6)
        b.add("sphere", (0.09, 0.06, 0.11), (sd * 0.12, -0.355, 0.41), color="black", bone="top", smooth=True, seg=8, ring=4)
    b.add("box", (0.16, 0.03, 0.04), (0, -0.34, 0.25), rot=(0, 0, 0), color="slime2", bone="top", bevel=0.01)
    bones = [("root", (0, 0, 0), (0, 0, 0.1), None),
             ("body", (0, 0, 0), (0, 0, 0.3), "root"),
             ("top", (0, 0, 0.3), (0, 0, 0.5), "body")]

    def anims(rig):
        # bone-local Y is up: scale (x, y=up, z)
        action(rig, "Walk", {
            "body": [(0, None, (0, 0, 0), (1.18, 0.78, 1.18)), (4, None, (0, 0.2, 0), (0.88, 1.18, 0.88)),
                     (8, None, (0, 0.18, 0), (1.0, 1.0, 1.0)), (12, None, (0, 0, 0), (1.18, 0.78, 1.18)),
                     (16, None, (0, 0.2, 0), (0.88, 1.18, 0.88)), (20, None, (0, 0.18, 0), (1.0, 1.0, 1.0)),
                     (24, None, (0, 0, 0), (1.18, 0.78, 1.18))],
            "top": [(0, (6, 0, 0), None), (4, (-8, 0, 0), None), (12, (6, 0, 0), None), (16, (-8, 0, 0), None), (24, (6, 0, 0), None)],
        }, 24)
        action(rig, "Idle", {
            "body": [(0, None, None, (1.0, 1.0, 1.0)), (12, None, None, (1.06, 0.92, 1.06)), (24, None, None, (0.97, 1.05, 0.97)),
                     (36, None, None, (1.04, 0.95, 1.04)), (48, None, None, (1.0, 1.0, 1.0))],
            "top": [(0, (0, -8, 0), None), (24, (0, 8, 0), None), (48, (0, -8, 0), None)],
        }, 48)
        action(rig, "Death", {
            "body": [(0, None, (0, 0, 0), (1.0, 1.0, 1.0)), (5, None, (0, 0.08, 0), (0.85, 1.3, 0.85)),
                     (14, None, (0, 0, 0), (1.5, 0.35, 1.5)), (24, None, (0, 0, 0), (1.7, 0.12, 1.7))],
            "top": [(0, (0, 0, 0), None), (14, (30, 0, 0), None), (24, (40, 0, 0), None)],
        }, 24)
    return bones, dict(custom=anims)


CREATURES.update({"runner": runner, "slime": slime, "orc": orc, "skeleton": skeleton, "imp": imp, "wraith": wraith,
                  "troll": troll, "golem": golem, "necromancer": necromancer, "deathknight": deathknight, "brute": ghoul_lord})
