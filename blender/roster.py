# Executed inside creatures.py: the other eleven creatures.
PAL.update({"steel": "#7088aa", "steel2": "#4d6080", "steel3": "#34425a", "lordcape": "#8e2a2a",
            "bandana": "#f2c230", "wing_imp": "#7c2f3a", "bandana2": "#c98a1c", "vest": "#8a5a34", "robe": "#5b3680", "robe2": "#3f2560", "stone_g": "#9a958a",
            "stone_g2": "#77736a", "marrow": "#54493d", "rust": "#8a4f30", "hood": "#3e5f78", "hood2": "#25394d"})


GRIP = 62  # degrees a held weapon tips forward: the game looks almost straight
           # down, where an upright blade is a dot and a levelled one is a blade


def grip(b, g, s, n0, tilt=GRIP, side=0):
    """Tip everything added since n0 forward (and outward) round the fist."""
    b.turn(n0, g["hand"](s), (tilt, 0, s * side))


def weapon_sword(b, g, s=-1, length=0.5, color="iron2", bone=None, guard="brass", tilt=GRIP, side=8, width=0.09):
    x, y, z = g["hand"](s)
    bn = bone or ("armR" if s < 0 else "armL")
    n0 = len(b.parts)
    b.add("box", (0.05, 0.05, 0.2), (x, y, z + 0.02), color="leather", bone=bn)
    b.add("ico", (0.07, 0.07, 0.07), (x, y, z - 0.09), color=guard, bone=bn)
    b.add("box", (width * 2.4, 0.06, 0.045), (x, y, z + 0.13), color=guard, bone=bn, bevel=0.012)
    # a blade with a ridge and a point, its flat side up so it shows from above
    w = width / 2
    b.add("loft", (1, 1, length), (x, y, z + 0.14 + length / 2), color=color, bone=bn,
          pts=[(-0.5, w, -0.018, 0.018, 0.5), (0.26, w * 0.86, -0.016, 0.016, 0.5), (0.5, w * 0.12, -0.004, 0.004, 0.5)])
    grip(b, g, s, n0, tilt, side)


CAPE_Y = 0.215  # just behind an upright back at shoulder height


def cape_bone(g, y=CAPE_Y):
    return ("cape", (0, y, g["sh"] + 0.04), (0, y, g["sh"] + 0.16), "chest")


def cape_at(b, g, width, length, tilt, color, mantle=0.0, y=CAPE_Y):
    """A cape hung from the cape bone's head, narrower at the shoulders than at
    the hem. Builder.add takes world positions, so the box centre is the
    hanging point less half the length, pushed back by the tilt so its top edge
    stays on the shoulders. The first capes were placed as if relative to the
    bone and hung below the feet, and the game's height fit then shrank the
    whole creature around them and stood it on the hem. mantle > 0 adds a
    collar across the shoulders, so the cape reads as worn, not floating. A
    hunched torso leans its shoulders forward, so pass a smaller y and more tilt
    to keep the cape on the back rather than a hand's width behind it."""
    top = g["sh"] + 0.04
    t = math.radians(tilt)
    cy, cz = y + length / 2 * math.sin(t), top - length / 2 * math.cos(t)
    b.add("box", (width, 0.08, length), (0, cy, cz), rot=(tilt, 0, 0), color=color, bone="cape", bevel=0.012, taper=0.72)
    if mantle:
        b.add("box", (mantle, 0.38, 0.09), (0, y - 0.17, top + 0.01), color=color, bone="chest", bevel=0.02, taper=0.85)
    return y + length * math.sin(t), top - length * math.cos(t)


def ghoul_lord(b):
    p = dict(skin="lord", skin2="lord2", top="lord", pants="lord2", boot="skin_dark", hunch=12, heady=-0.08,
             arm=0.5, armw=0.13, hip=0.42, shoulder=0.84, headz=1.08, head=0.44, torso=(0.5, 0.34), ttaper=1.05,
             sleeve="lord", hand="lord2", legw=0.14, sw=0.3, shoulderc="iron", bend=(40, 58), out=0.1)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.28, earc="lord2", brow="lord2", nose="lord2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # gold crown: a band that leaves the skull bare in the middle, and seven points
    b.add("cyl", (hs * 1.0, hs * 0.98, 0.1), (0, hy + 0.02, hz + hs * 0.38), color="gold", bone="head", seg=8, bevel=0.012)
    b.add("cyl", (hs * 0.78, hs * 0.76, 0.03), (0, hy + 0.02, hz + hs * 0.38 + 0.045), color="lord2", bone="head", seg=8)
    for i in range(7):
        a = math.radians(-90 + i * 360 / 7)
        b.add("cone", (0.09, 0.09, 0.17 if i == 0 else 0.13), (math.cos(a) * hs * 0.44, hy + 0.02 + math.sin(a) * hs * 0.44, hz + hs * 0.54), color="gold", bone="head", seg=4)
    b.add("ico", (0.08, 0.06, 0.08), (0, hy - hs * 0.47, hz + hs * 0.39), glow="eye_red", bone="head")
    # spiked iron pauldrons
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.04)
        b.add("sphere", (0.3, 0.3, 0.22), (x, hy * 0.3, g["sh"] + 0.04), color="iron2", bone=bn, seg=8, ring=4)
        b.add("cyl", (0.33, 0.33, 0.05), (x, hy * 0.3, g["sh"] + 0.02), rot=(0, sd * 14, 0), color="gold", bone=bn, seg=8)
        for j in (-1, 0, 1):
            b.add("cone", (0.07, 0.07, 0.16), (x + sd * 0.07, hy * 0.3 + j * 0.09, g["sh"] + 0.15), rot=(-j * 24, sd * 34, 0), color="bone", bone=bn, seg=4)
        bracer(b, g, sd, "iron")
    # belt with gold buckle, loincloth
    b.add("box", (0.52, 0.36, 0.06), (0, 0, 0.52), color="leather", bone="hips", bevel=0.01)
    b.add("box", (0.1, 0.03, 0.08), (0, -0.185, 0.52), color="gold", bone="hips", bevel=0.01)
    b.add("box", (0.24, 0.05, 0.22), (0, -0.17, 0.38), rot=(-6, 0, 0), color="lordcape", bone="hips", bevel=0.01, taper=1.2)
    # cape
    cape_at(b, g, 0.6, 0.7, 12, "lordcape", mantle=0.5, y=0.14)
    # great cleaver, held out flat side up
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    b.add("box", (0.055, 0.055, 0.36), (x, y, z + 0.04), color="wood3", bone="armR")
    b.add("loft", (1, 1, 0.5), (x - 0.05, y, z + 0.46), color="iron2", bone="armR",
          pts=[(-0.5, 0.1, -0.022, 0.022, 0.2), (-0.3, 0.15, -0.024, 0.024, 0.2), (0.3, 0.17, -0.024, 0.024, 0.2), (0.5, 0.11, -0.02, 0.02, 0.2)])
    b.add("box", (0.05, 0.06, 0.46), (x + 0.09, y, z + 0.44), color="iron", bone="armR", bevel=0.01)
    b.add("box", (0.05, 0.055, 0.05), (x - 0.1, y, z + 0.6), color="black", bone="armR")
    grip(b, g, -1, n0, 58, 10)
    bones.append(cape_bone(g, y=0.14))
    cape = [(0, (3, 0, 0), None), (6, (9, 0, 0), None), (12, (3, 0, 0), None), (18, (9, 0, 0), None), (24, (3, 0, 0), None)]
    return bones, dict(walk=dict(arm=26, arm_r=12, swing=26, lean=9, bob=0.05, roll=6, sway=0.04, extra={"cape": cape}),
                       idle={"cape": [(0, (2, 0, 0), None), (24, (6, 0, 0), None), (48, (2, 0, 0), None)]},
                       death={"style": "front", "cape": [(0, (3, 0, 0), None), (12, (20, 0, 0), None), (22, (-6, 0, 0), None), (30, (4, 0, 0), None)]})


def runner(b):
    # Fast and light: a big-eared head low over long strides, bandana tails flying.
    p = dict(skin="goblin", skin2="goblin2", top="vest", pants="cloth_brown", boot="leather", hunch=16, heady=-0.13,
             arm=0.44, armw=0.085, hip=0.44, shoulder=0.82, headz=1.05, head=0.46, torso=(0.36, 0.26), ttaper=0.95,
             sleeve="goblin", hand="goblin2", legw=0.11, legx=0.1, bend=(75, 60), out=0.08)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.42, earc="goblin2", nose="goblin2", teeth=False)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # grin
    b.add("box", (hs * 0.45, 0.03, 0.035), (0, hy - hs * 0.47, hz - hs * 0.26), color="black", bone="head")
    b.add("cone", (0.04, 0.04, 0.05), (hs * 0.1, hy - hs * 0.48, hz - hs * 0.22), rot=(180, 0, 0), color="teeth", bone="head", seg=4)
    # a tied bandana: crown, a darker band round the brow, knot and two long tails
    shell(b, g, (0.2, 0.36, 0.5), 0.035, "bandana")
    shell(b, g, (0.16, 0.26), 0.06, "bandana2")
    b.add("box", (0.1, 0.08, 0.08), (0, hy + hs * 0.54, hz + hs * 0.22), color="bandana2", bone="head", bevel=0.015)
    b.add("box", (0.11, 0.035, 0.3), (0.07, hy + hs * 0.54 + 0.12, hz + hs * 0.17), rot=(62, 0, 24), color="bandana", bone="head", bevel=0.01, taper=0.6)
    b.add("box", (0.1, 0.035, 0.25), (-0.07, hy + hs * 0.54 + 0.09, hz + hs * 0.12), rot=(50, 0, -26), color="bandana", bone="head", bevel=0.01, taper=0.6)
    # open vest, belt with pouch, wrist wraps
    b.add("box", (0.1, 0.02, 0.26), (0, -0.165, 0.68), rot=(16, 0, 0), color="goblin", bone="chest")
    b.add("box", (0.38, 0.28, 0.05), (0, 0, 0.52), color="leather", bone="hips", bevel=0.01)
    b.add("box", (0.1, 0.07, 0.1), (0.14, -0.13, 0.47), color="leather2", bone="hips", bevel=0.015)
    # a loot sack on the back
    b.add("ico", (0.24, 0.22, 0.26), (0.05, 0.2, 0.74), color="rope", bone="chest")
    b.add("box", (0.07, 0.06, 0.07), (0.06, 0.24, 0.89), rot=(-20, 0, 0), color="leather2", bone="chest", bevel=0.01, taper=1.4)
    for s in (-1, 1):
        bracer(b, g, s, "bandana2")
    weapon_sword(b, g, -1, length=0.3, color="iron2", guard="leather2", tilt=78, side=14)
    return bones, dict(walk=dict(arm=46, swing=44, lean=16, bob=0.07, arms_out=6, lift=0.09, roll=2, arm_r=24), death={"style": "spin"})


def orc(b):
    p = dict(skin="orc", skin2="orc2", top="leather", pants="cloth_brown", boot="leather", hunch=6, heady=-0.04,
             arm=0.48, armw=0.13, hip=0.44, shoulder=0.86, headz=1.08, head=0.42, torso=(0.5, 0.32), ttaper=1.12,
             sleeve="orc", hand="orc2", legw=0.14, sw=0.29, shoulderc="orc", kind="brute", bend=(45, 58), out=0.1)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_red", ears=0.16, earc="orc2", brow="orc2", teeth=False)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # under-bite jaw with tusks
    b.add("box", (hs * 0.8, hs * 0.5, hs * 0.3), (0, hy - hs * 0.08, hz - hs * 0.36), color="orc2", bone="head", bevel=0.03)
    for sd in (-1, 1):
        b.add("cone", (0.07, 0.07, 0.17), (sd * hs * 0.3, hy - hs * 0.42, hz - hs * 0.16), rot=(14, sd * 12, 0), color="teeth", bone="head", seg=4)
    # a mane: a crest over the skull, tied, with the tail down the back
    b.add("box", (0.1, 0.3, 0.12), (0, hy + 0.02, hz + hs * 0.46), color="black", bone="head", bevel=0.03, taper=0.7)
    b.add("cyl", (0.12, 0.12, 0.05), (0, hy + hs * 0.46, hz + hs * 0.34), rot=(-60, 0, 0), color="brass", bone="head", seg=6)
    b.add("box", (0.13, 0.1, 0.32), (0, hy + hs * 0.46 + 0.08, hz + hs * 0.08), rot=(20, 0, 0), color="black", bone="head", bevel=0.03, taper=0.7)
    # iron chest plate and a cross strap
    b.add("box", (0.4, 0.06, 0.26), (0, -0.16, 0.74), color="iron2", bone="chest", bevel=0.02)
    b.add("box", (0.08, 0.34, 0.5), (0, 0, 0.72), rot=(0, 38, 0), color="leather2", bone="chest")
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        # layered pauldron, the far one bigger: armour taken from someone else
        k = 1.15 if sd > 0 else 0.95
        b.add("box", (0.26 * k, 0.3 * k, 0.1), (sd * (g["sw"] + 0.05), 0, g["sh"] + 0.09), rot=(0, sd * 20, 0), color="iron2", bone=bn, bevel=0.03, taper=0.75)
        b.add("box", (0.24 * k, 0.32 * k, 0.07), (sd * (g["sw"] + 0.1), 0, g["sh"] + 0.02), rot=(0, sd * 34, 0), color="iron", bone=bn, bevel=0.02)
        b.add("cone", (0.08, 0.08, 0.16 * k), (sd * (g["sw"] + 0.09), 0, g["sh"] + 0.19), rot=(0, sd * 24, 0), color="bone", bone=bn, seg=4)
        bracer(b, g, sd, "leather2")
    b.add("box", (0.52, 0.34, 0.07), (0, 0, 0.52), color="leather2", bone="hips", bevel=0.01)
    # bearded axe, the blade lying flat so its edge shows from above
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    b.add("box", (0.05, 0.05, 0.72), (x, y, z + 0.16), color="wood2", bone="armR")
    b.add("loft", (1, 1, 0.3), (x, y, z + 0.4), color="iron", bone="armR", pts=[(-0.2, 0.05, -0.04, 0.04), (0.3, 0.05, -0.04, 0.04)])
    b.add("panel", (1, 0.045, 1), (x - 0.02, y, z + 0.4), pts=[(0, 0, -0.07), (0, 0, 0.08), (-0.18, 0, 0.17), (-0.24, 0, 0.02), (-0.2, 0, -0.2), (-0.12, 0, -0.11)], color="iron2", bone="armR")
    b.add("cone", (0.06, 0.05, 0.12), (x + 0.08, y, z + 0.42), rot=(0, 90, 0), color="iron", bone="armR", seg=4)
    grip(b, g, -1, n0, 60, 6)
    return bones, dict(walk=dict(arm=30, arm_r=14, swing=30, lean=8, bob=0.045, arms_out=8, roll=5, sway=0.035), death={"style": "front"})


def skeleton(b):
    p = dict(skin="bone", skin2="bone2", top="marrow", pants="bone", boot="bone2", hunch=4, heady=-0.05,
             arm=0.46, armw=0.065, hip=0.46, shoulder=0.88, headz=1.1, head=0.4, torso=(0.3, 0.16), ttaper=1.2,
             sleeve="bone", hand="bone2", legw=0.085, legx=0.1, sw=0.22, shoulderc="bone2", kind="skull", bend=(80, 62), out=0.07)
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
    # ribs over a dark hollow, collarbones, and a spine that shows from behind
    for i in range(4):
        b.add("box", (0.36 + i * 0.022, 0.2 + i * 0.014, 0.036), (0, -0.01 - i * 0.004, 0.6 + i * 0.07), rot=(6, 0, 0), color="bone", bone="chest", bevel=0.01)
    b.add("box", (0.44, 0.08, 0.05), (0, -0.05, 0.91), color="bone", bone="chest", bevel=0.012)
    for i in range(0, 4, 2):
        b.add("box", (0.07, 0.07, 0.09), (0, 0.105 + i * 0.006, 0.62 + i * 0.08), rot=(-14, 0, 0), color="bone2", bone="chest")
    # a rag at the hips
    b.add("box", (0.2, 0.03, 0.2), (0.02, -0.09, 0.36), rot=(-5, 4, 0), color="cloth_red", bone="hips", taper=1.2)
    b.add("box", (0.3, 0.18, 0.05), (0, 0, 0.5), color="leather", bone="hips", bevel=0.01)
    # a dented kettle helm, its brim wide enough to read from above
    b.add("cyl", (hs * 1.42, hs * 1.36, 0.035), (0, hy + 0.01, hz + hs * 0.26), rot=(-5, 4, 0), color="iron", bone="head", seg=10, bevel=0.008)
    b.add("sphere", (hs * 1.26, hs * 1.3, hs * 0.8), (0, hy + 0.03, hz + hs * 0.26), rot=(-5, 4, 0), color="iron2", bone="head", seg=8, ring=4)
    b.add("box", (0.05, hs * 0.9, 0.05), (0, hy + 0.01, hz + hs * 0.64), rot=(-5, 0, 0), color="rust", bone="head", bevel=0.01)
    # round shield raised in front, tipped up so its boss and planks show
    x, y, z = g["hand"](1)
    n0 = len(b.parts)
    b.add("cyl", (0.44, 0.44, 0.05), (x, y, z), color="iron", bone="armL", seg=9)
    b.add("cyl", (0.37, 0.37, 0.05), (x, y, z + 0.012), color="wood", bone="armL", seg=9)
    b.add("box", (0.05, 0.36, 0.05), (x, y, z + 0.018), color="rust", bone="armL")
    b.add("sphere", (0.14, 0.14, 0.09), (x, y, z + 0.04), color="iron2", bone="armL", seg=8, ring=4)
    b.turn(n0, (x, y, z), (56, 0, 22))
    for ob in b.parts[n0:]:
        ob.data.transform(Matrix.Translation((0.03, -0.06, 0.05)))
    weapon_sword(b, g, -1, length=0.42)
    return bones, dict(walk=dict(arm=12, arm_r=20, swing=30, lean=5, bob=0.03, arms_out=5, roll=5, nod=5, lift=0.07),
                       idle={"head": [(0, (0, -10, 4), None), (24, (6, 10, -4), None), (48, (0, -10, 4), None)]}, death={"style": "crumble"})


def bat_wing(b, sd, root, k, spar, skin, bone, tilt):
    """An arm bar to a clawed tip, finger spars fanning down from it and a
    membrane scalloped between them, k times life size. Built hanging, then
    tilted so the trailing edge lifts behind and the wing shows from above."""
    x0, y0, z0 = root
    n0 = len(b.parts)
    at = lambda x, y, z: (x0 + sd * x * k, y0 + y * k, z0 + z * k)
    wrist, tip = at(0.34, 0.02, 0.3), at(0.72, 0.1, 0.3)
    ends = [at(0.8, 0.12, -0.08), at(0.46, 0.1, -0.34), at(0.12, 0.03, -0.38)]
    strut(b, root, wrist, 0.065 * k, 0.05 * k, color=spar, bone=bone)
    strut(b, wrist, tip, 0.05 * k, 0.03 * k, color=spar, bone=bone)
    strut(b, tip, ends[0], 0.03 * k, 0.012 * k, color=spar, bone=bone, seg=4)
    for e in ends[1:]:
        strut(b, wrist, e, 0.035 * k, 0.014 * k, color=spar, bone=bone, seg=4)
    outline = [root, wrist, tip, ends[0]]
    for a, c in zip(ends, ends[1:]):
        outline.append(((a[0] + c[0]) / 2 - sd * 0.04 * k, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2 + 0.12 * k))
        outline.append(c)
    b.add("panel", (1, 0.018, 1), pts=outline, color=skin, bone=bone)
    b.add("cone", (0.05 * k, 0.05 * k, 0.14 * k), (wrist[0], wrist[1], wrist[2] + 0.06 * k), color="bone", bone=bone, seg=4)
    b.turn(n0, root, (tilt, 0, 0))


def imp(b):
    p = dict(skin="imp", skin2="imp2", top="imp", pants="imp2", boot="skin_dark", hunch=6, heady=-0.04,
             arm=0.36, armw=0.1, hip=0.36, shoulder=0.76, headz=1.0, head=0.5, torso=(0.42, 0.34), ttaper=0.8,
             sleeve="imp", hand="imp2", legw=0.13, legx=0.11, bend=(75, 75), out=0.08)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.18, earc="imp2", brow="skin_dark", nose=None)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # horns that sweep out and forward
    for sd in (-1, 1):
        x, y, z = sd * hs * 0.3, hy - 0.02, hz + hs * 0.36
        strut(b, (x, y, z), (x + sd * 0.1, y - 0.02, z + 0.12), 0.11, 0.08, color="bone2", bone="head")
        strut(b, (x + sd * 0.1, y - 0.02, z + 0.12), (x + sd * 0.11, y - 0.12, z + 0.23), 0.08, 0.012, color="bone", bone="head")
    # belly, a tuft between the horns, claws
    b.add("sphere", (0.32, 0.16, 0.3), (0, -0.13, 0.58), color="#ee9470", bone="chest", seg=8, ring=4)
    b.add("cone", (0.1, 0.16, 0.16), (0, hy + 0.06, hz + hs * 0.52), rot=(-40, 0, 0), color="skin_dark", bone="head", seg=4)
    for sd in (-1, 1):
        x, y, z = g["hand"](sd)
        for j in (-1, 0, 1):
            b.add("cone", (0.034, 0.034, 0.1), (x + j * 0.04, y - 0.09, z), rot=(80, 0, 0), color="bone", bone="armL" if sd > 0 else "armR", seg=4)
    # bat wings held out flat on their own bones: seen from above they are the creature
    for sd in (-1, 1):
        bat_wing(b, sd, (sd * 0.1, 0.17, 0.86), 0.8, "imp2", "wing_imp", "wingL" if sd > 0 else "wingR", tilt=58)
    # tail with a spade tip
    b.add("box", (0.05, 0.36, 0.05), (0, 0.32, 0.34), rot=(-20, 0, 0), color="imp", bone="tail")
    b.add("pyramid", (0.12, 0.04, 0.14), (0, 0.5, 0.42), rot=(-70, 0, 0), color="imp2", bone="tail")
    bones += [("wingL", (0.12, 0.17, 0.92), (0.12, 0.17, 1.02), "chest"),
              ("wingR", (-0.12, 0.17, 0.92), (-0.12, 0.17, 1.02), "chest"),
              ("tail", (0, 0.16, 0.38), (0, 0.16, 0.48), "hips")]
    flap = lambda d: [(f, (0, 0, d * (6 - 26 * math.cos(math.radians(f * 45)))), None) for f in range(0, 25)]
    tail = [(0, (0, -25, 0), None), (12, (0, 25, 0), None), (24, (0, -25, 0), None)]
    return bones, dict(walk=dict(arm=22, swing=36, lean=12, bob=0.08, lift=0.1, roll=2, arms_out=8, extra={"wingL": flap(-1), "wingR": flap(1), "tail": tail}),
                       idle={"wingL": [(0, (0, 0, -10), None), (24, (0, 0, 10), None), (48, (0, 0, -10), None)],
                             "wingR": [(0, (0, 0, 10), None), (24, (0, 0, -10), None), (48, (0, 0, 10), None)],
                             "tail": [(0, (0, -20, 0), None), (24, (0, 20, 0), None), (48, (0, -20, 0), None)]},
                       death={"style": "spin", "wingL": [(0, (0, 0, 0), None), (14, (0, 0, -40), None), (30, (0, 0, -40), None)],
                              "wingR": [(0, (0, 0, 0), None), (14, (0, 0, 40), None), (30, (0, 0, 40), None)]})


def wraith(b):
    p = dict(skin="hood2", skin2="wraith2", top="hood", pants="hood", boot="hood", hunch=10, heady=-0.06,
             arm=0.48, armw=0.11, hip=0.44, shoulder=0.88, headz=1.1, head=0.4, torso=(0.4, 0.3), ttaper=0.85,
             sleeve="hood", hand="wraith", legw=0.12, robe=True, feet=False, shoulderc="hood", kind=None, bend=(30, 30), out=0.1)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("ico", (0.1, 0.04, 0.07), (sd * hs * 0.18, hy + 0.04 - hs * 0.575 - 0.05, hz), glow="eye_cyan", bone="head")
    # hood: a peaked shell around the dark face
    b.add("loft", (hs, hs, hs), (0, hy + 0.04, hz), color="hood", bone="head",
          pts=[(-0.55, 0.62, -0.56, 0.6), (-0.1, 0.68, -0.6, 0.66), (0.34, 0.54, -0.6, 0.66), (0.62, 0.3, -0.34, 0.78), (0.8, 0.1, 0.3, 1.0), (0.82, 0.02, 0.8, 1.16)])
    b.add("box", (hs * 0.05, hs * 0.9, 0.03), (0, hy + 0.06, hz + hs * 0.56), rot=(-8, 0, 0), color="wraith", bone="head")
    b.add("box", (hs * 0.9, 0.03, hs * 0.78), (0, hy + 0.04 - hs * 0.575 - 0.02, hz - 0.02), color="black", bone="head")
    # robe skirt hanging from the hips, its ragged hem, wispy cyan glow
    b.add("cyl", (0.66, 0.56, 0.46), (0, 0.02, 0.3), color="hood", bone="hips", seg=8, r2=0.6, bevel=0.01)
    for i in range(8):
        a = math.radians(i * 45 + 22)
        b.add("cone", (0.16, 0.1, 0.2 + 0.08 * (i % 2)), (math.cos(a) * 0.29, 0.02 + math.sin(a) * 0.25, 0.04), rot=(180, 0, 0), color="hood2", bone="hips", seg=4)
    # shroud over the shoulders with a torn edge, and rags trailing behind
    b.add("cyl", (0.62, 0.5, 0.2), (0, 0.02, 0.86), color="wraith2", bone="chest", seg=8, r2=0.62, bevel=0.012)
    for i in range(10):
        a = math.radians(i * 36 + 18)
        b.add("cone", (0.13, 0.06, 0.12 + 0.05 * (i % 2)), (math.cos(a) * 0.28, 0.02 + math.sin(a) * 0.225, 0.73), rot=(180, 0, math.degrees(a) + 90), color="wraith2", bone="chest", seg=4)
    for (x, l) in [(-0.15, 0.34), (0.0, 0.5), (0.15, 0.3)]:
        b.add("box", (0.13, 0.03, l), (x, 0.27 + l * 0.38, 0.26), rot=(58, 0, x * 60), color="wraith2", bone="hips", taper=2.2)
    b.add("cyl", (0.34, 0.3, 0.06), (0, 0.02, 0.06), color="wraith", bone="hips", seg=8, glow="frost")
    # tattered sleeve cuffs and bony hands
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x, y, z = g["hand"](sd)
        limb(b, g["elbow"](sd), (x, y - 0.03, z), 0.12, 0.22, "hood2", bn)
        for j in (-1, 0, 1):
            b.add("cone", (0.034, 0.034, 0.17), (x + j * 0.05, y - 0.08, z - 0.09), rot=(140, 0, j * 14), color="wraith", bone=bn, seg=4)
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
             arm=0.56, armw=0.15, hip=0.4, shoulder=0.84, headz=0.98, head=0.37, torso=(0.56, 0.42), ttaper=0.95,
             sleeve="troll", hand="troll2", legw=0.17, legx=0.14, sw=0.3, shoulderc="troll", kind="brute", bend=(30, 55), out=0.13)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.14, earc="troll2", brow="troll2", nose="troll2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    # big belly, moss and mushrooms on the back
    b.add("sphere", (0.46, 0.3, 0.34), (0, -0.1, 0.58), color="#86a65e", bone="chest", seg=8, ring=4)
    # a humped back grown over like a boulder, which is most of a troll from above
    b.add("sphere", (0.5, 0.34, 0.4), (0, 0.13, 0.82), color="troll2", bone="chest", seg=8, ring=4)
    for (x, y, z, sc) in [(-0.13, 0.2, 0.98, 1.2), (0.06, 0.28, 0.8, 1.0), (0.17, 0.12, 1.0, 0.8)]:
        b.add("ico", (0.24 * sc, 0.2 * sc, 0.12 * sc), (x, y, z), rot=(-30, 0, 40), color="moss", bone="chest")
    for (x, y, z, sc) in [(0.12, 0.2, 1.04, 1.0), (0.03, 0.27, 0.96, 0.7)]:
        b.add("cyl", (0.05 * sc, 0.05 * sc, 0.1), (x, y, z), rot=(-14, 0, 0), color="bone", bone="chest", seg=5)
        b.add("sphere", (0.17 * sc, 0.17 * sc, 0.1 * sc), (x, y + 0.01, z + 0.06), rot=(-14, 0, 0), color="cloth_red", bone="chest", seg=6, ring=4)
        b.add("box", (0.04 * sc, 0.04 * sc, 0.02), (x - 0.02 * sc, y - 0.01, z + 0.06 + 0.047 * sc), color="bone", bone="chest")
    # wrappings on the forearms, toenails
    for sd in (-1, 1):
        bracer(b, g, sd, "rope", w=1.15, ln=0.5)
        for j in (-1, 0, 1):
            b.add("box", (0.05, 0.05, 0.05), (sd * 0.15 + j * 0.07, -0.24, 0.035), color="bone2", bone="legL" if sd > 0 else "legR")
    b.add("box", (0.58, 0.44, 0.16), (0, 0, 0.42), color="cloth_brown", bone="hips", bevel=0.02)
    # tusks
    for sd in (-1, 1):
        b.add("cone", (0.05, 0.05, 0.1), (sd * hs * 0.24, hy - hs * 0.48, hz - hs * 0.22), color="teeth", bone="head", seg=4)
    # club
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    b.add("cyl", (0.07, 0.07, 0.44), (x, y, z + 0.06), color="wood2", bone="armR", seg=6)
    b.add("cyl", (0.2, 0.2, 0.44), (x, y, z + 0.44), color="wood", bone="armR", seg=7, r2=1.35, bevel=0.025)
    b.add("cyl", (0.26, 0.26, 0.05), (x, y, z + 0.4), color="iron", bone="armR", seg=7)
    for k in range(6):
        a = math.radians(k * 60)
        b.add("cone", (0.06, 0.06, 0.1), (x + math.cos(a) * 0.15, y + math.sin(a) * 0.15, z + (0.5 if k % 2 else 0.6)), rot=(math.sin(a) * -90, math.cos(a) * 90, 0), color="bone", bone="armR", seg=4)
    grip(b, g, -1, n0, 60, 12)
    return bones, dict(walk=dict(arm=26, arm_r=12, swing=22, lean=7, bob=0.06, arms_out=8, sway=0.06, roll=9, lift=0.04), death={"style": "front"})


def golem(b):
    p = dict(skin="stone_g", skin2="stone_g2", top="stone_g", pants="stone_g2", boot="stone_g2", hunch=8, heady=-0.1,
             arm=0.5, armw=0.18, hip=0.4, shoulder=0.84, headz=1.0, head=0.3, torso=(0.6, 0.42), ttaper=1.15,
             sleeve="stone_g", hand="stone_g2", legw=0.2, legx=0.15, sw=0.32, shoulderc="stone_g2", kind="block", bend=(35, 35), out=0.12)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    b.add("box", (hs * 0.8, 0.03, 0.06), (0, fy - 0.005, hz + 0.02), glow="teal", bone="head")
    # glowing crystals growing out of the shoulders and back, rune on the chest
    for (x, y, z, rx, ry, h) in [(0.18, 0.2, 0.95, -30, 20, 0.3), (-0.12, 0.22, 0.88, -40, -15, 0.26), (0.02, 0.24, 1.0, -20, 0, 0.36),
                                 (0.34, 0, 0.98, 0, 30, 0.2), (-0.36, 0.02, 0.96, 0, -30, 0.18)]:
        bn = "chest" if abs(x) < 0.3 else ("armL" if x > 0 else "armR")
        b.add("cone", (0.1, 0.1, h), (x, y, z), rot=(rx, ry, 0), glow="teal", bone=bn, seg=5)
    b.add("box", (0.16, 0.03, 0.16), (0, -0.24, 0.7), rot=(0, 45, 0), glow="teal", bone="chest")
    # chunky stone slabs: shoulder boulders, big fists
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x, y, z = g["hand"](sd)
        b.add("ico", (0.3, 0.3, 0.26), (sd * (g["sw"] + 0.06), 0, g["sh"] + 0.04), color="stone_g2", bone=bn)
        b.add("box", (0.26, 0.26, 0.24), (x, y, z), color="stone_g2", bone=bn, bevel=0.04)
        b.add("box", (0.22, 0.24, 0.12), (sd * 0.15, -0.05, 0.36), color="stone_g", bone="legL" if sd > 0 else "legR", bevel=0.03)
    # moss where rain would settle, and glowing veins across the back
    for (x, y, z, w, d, r) in [(-0.2, -0.06, 0.985, 0.3, 0.24, -10), (0.24, 0.06, 0.975, 0.2, 0.26, 12), (0.42, -0.04, 1.0, 0.2, 0.22, 20)]:
        b.add("box", (w, d, 0.05), (x, y, z), rot=(4, r, 24), color="moss", bone="armL" if x > 0.3 else "chest", bevel=0.02, taper=0.7)
    for (x, r) in [(-0.13, 24), (0.14, -20)]:
        b.add("box", (0.03, 0.03, 0.3), (x, 0.235, 0.74), rot=(-6, r, 0), glow="teal", bone="chest")
    return bones, dict(walk=dict(arm=18, swing=20, lean=4, bob=0.05, arms_out=8, sway=0.06, roll=8, lift=0.07, nod=1),
                       idle={"head": [(0, (0, -8, 0), None), (24, (0, 8, 0), None), (48, (0, -8, 0), None)]}, death={"style": "crumble"})


def necromancer(b):
    p = dict(skin="bone", skin2="bone2", top="robe", pants="robe", boot="skin_dark", hunch=4, heady=-0.03,
             arm=0.46, armw=0.11, hip=0.44, shoulder=0.88, headz=1.1, head=0.36, torso=(0.4, 0.3), ttaper=0.85,
             sleeve="robe", hand="bone2", legw=0.12, robe=True, shoulderc="robe2", kind=None, bend=(80, 60), out=0.09)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("box", (hs * 0.2, 0.03, hs * 0.16), (sd * hs * 0.16, hy - hs * 0.575 - 0.03, hz + hs * 0.04), color="black", bone="head")
        b.add("ico", (0.05, 0.02, 0.05), (sd * hs * 0.16, hy - hs * 0.575 - 0.045, hz + hs * 0.04), glow="eye_purple", bone="head")
    b.add("box", (hs * 0.36, 0.03, 0.035), (0, hy - hs * 0.575 - 0.03, hz - hs * 0.2), color="black", bone="head")
    # tall pointed hood, robe skirt with a gold hem, a sash
    b.add("loft", (hs, hs, hs), (0, hy + 0.04, hz), color="robe2", bone="head",
          pts=[(-0.55, 0.62, -0.56, 0.6), (-0.1, 0.68, -0.6, 0.66), (0.34, 0.54, -0.6, 0.66), (0.62, 0.3, -0.34, 0.78), (0.8, 0.1, 0.3, 1.0), (0.82, 0.02, 0.8, 1.16)])
    b.add("box", (hs * 0.9, 0.03, hs * 0.85), (0, hy + 0.04 - hs * 0.575 - 0.02, hz - 0.03), color="black", bone="head")
    b.add("box", (hs * 0.7, 0.03, hs * 0.66), (0, hy + 0.04 - hs * 0.575 - 0.04, hz - 0.04), color="bone", bone="head", bevel=0.01)
    b.add("cyl", (0.66, 0.58, 0.48), (0, 0.02, 0.3), color="robe", bone="hips", seg=8, r2=0.62, bevel=0.01)
    b.add("cyl", (0.69, 0.61, 0.06), (0, 0.02, 0.06), color="gold", bone="hips", seg=8)
    # a mantle with a gold edge and bone toggles; wide sleeves; a book on the belt
    b.add("cyl", (0.68, 0.54, 0.05), (0, 0.02, 0.8), color="gold", bone="chest", seg=8)
    b.add("cyl", (0.66, 0.52, 0.18), (0, 0.02, 0.89), color="robe2", bone="chest", seg=8, r2=0.6, bevel=0.012)
    for a in (-150, -30, 30, 90, 150):
        c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
        b.add("box", (0.08, 0.08, 0.07), (c * 0.28, 0.02 + d * 0.225, 0.9), rot=(0, 0, a), color="bone", bone="chest", bevel=0.015)
    for sd in (-1, 1):
        limb(b, g["elbow"](sd), g["hand"](sd), 0.13, 0.21, "robe2", "armL" if sd > 0 else "armR")
    b.add("box", (0.05, 0.16, 0.2), (0.27, -0.04, 0.44), rot=(0, -10, 0), color="cloth_red", bone="hips", bevel=0.01)
    b.add("box", (0.035, 0.17, 0.17), (0.262, -0.045, 0.44), rot=(0, -10, 0), color="bone", bone="hips")
    # a wisp of curse cupped in the free hand
    x, y, z = g["hand"](1)
    b.add("cone", (0.13, 0.13, 0.22), (x, y - 0.04, z + 0.16), glow="curse", bone="armL", seg=5)
    b.add("box", (0.42, 0.32, 0.06), (0, 0, 0.54), color="cloth_red", bone="hips", bevel=0.01)
    b.add("box", (0.08, 0.03, 0.24), (0.08, -0.17, 0.42), color="cloth_red", bone="hips")
    # skull pendant
    b.add("box", (0.09, 0.05, 0.09), (0, -0.17, 0.78), color="bone", bone="chest", bevel=0.015)
    # staff: gnarled shaft, skull on top, a glowing orb
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    b.add("cyl", (0.05, 0.05, 1.05), (x, y - 0.04, z + 0.22), color="wood3", bone="armR", seg=5)
    b.add("box", (0.13, 0.13, 0.12), (x, y - 0.04, z + 0.78), color="bone", bone="armR", bevel=0.025)
    b.add("box", (0.1, 0.02, 0.03), (x, y - 0.11, z + 0.77), color="black", bone="armR")
    b.add("ico", (0.12, 0.12, 0.12), (x, y - 0.04, z + 0.92), glow="curse", bone="armR", sub=1)
    for sd in (-1, 1):
        b.add("cone", (0.04, 0.04, 0.14), (x + sd * 0.06, y - 0.04, z + 0.86), rot=(0, sd * 25, 0), color="wood3", bone="armR", seg=4)
    grip(b, g, -1, n0, 34, 6)
    return bones, dict(walk=dict(arm=12, swing=26, lean=2, bob=0.03, arms_out=4,
                                 extra={"armR": [(0, (-22, 0, -4), None), (12, (-12, 0, -4), None), (24, (-22, 0, -4), None)]}),
                       idle={"armR": [(0, (-20, 0, -4), None), (24, (-26, 0, -4), None), (48, (-20, 0, -4), None)]},
                       death={"style": "back"})


def deathknight(b):
    p = dict(skin="steel", skin2="steel2", top="steel", pants="steel2", boot="steel3", hunch=0, heady=-0.02,
             arm=0.48, armw=0.13, hip=0.46, shoulder=0.9, headz=1.12, head=0.36, torso=(0.48, 0.32), ttaper=1.15,
             sleeve="steel2", hand="steel3", legw=0.14, sw=0.27, shoulderc="steel", kind="helm", fore="steel", bend=(40, 62), out=0.1)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    # great helm: visor slit glowing red, a crest of horns
    b.add("box", (hs * 0.8, 0.03, 0.05), (0, fy - 0.005, hz + 0.03), glow="eye_red", bone="head")
    b.add("box", (0.04, 0.03, hs * 0.4), (0, fy - 0.005, hz - hs * 0.15), color="steel3", bone="head")
    for sd in (-1, 1):
        x, z = sd * hs * 0.42, hz + hs * 0.3
        strut(b, (x, hy, z), (x + sd * 0.16, hy - 0.03, z + 0.07), 0.1, 0.075, color="bone2", bone="head")
        strut(b, (x + sd * 0.16, hy - 0.03, z + 0.07), (x + sd * 0.19, hy - 0.16, z + 0.18), 0.075, 0.012, color="bone", bone="head")
    b.add("box", (0.07, hs * 1.15, 0.14), (0, hy + 0.05, hz + hs * 0.5), rot=(-8, 0, 0), color="cloth_red", bone="head", bevel=0.015, taper=0.8)
    # layered pauldrons, gold trim, chest emblem, armoured skirt
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.05)
        b.add("sphere", (0.28, 0.3, 0.2), (x, 0, g["sh"] + 0.05), color="steel", bone=bn, seg=8, ring=4)
        b.add("box", (0.26, 0.28, 0.05), (x + sd * 0.02, 0, g["sh"] - 0.04), rot=(0, sd * -25, 0), color="gold", bone=bn)
        b.add("cone", (0.06, 0.06, 0.12), (x, 0, g["sh"] + 0.17), color="steel3", bone=bn, seg=4)
    b.add("box", (0.14, 0.04, 0.16), (0, -0.19, 0.78), rot=(0, 45, 0), color="eye_red", bone="chest", glow="eye_red")
    b.add("box", (0.52, 0.36, 0.06), (0, 0, 0.56), color="gold", bone="hips", bevel=0.01)
    b.add("cyl", (0.54, 0.4, 0.2), (0, 0, 0.44), color="steel2", bone="hips", seg=8, r2=0.85)
    # tattered dark cape
    by, bz = cape_at(b, g, 0.6, 0.72, 5, "#3a2238", mantle=0.5)
    for i in range(4):
        b.add("cone", (0.12, 0.03, 0.12), (-0.19 + i * 0.125, by, bz - 0.04), rot=(180, 0, 0), color="#3a2238", bone="cape", seg=4)
    bones.append(cape_bone(g))
    # runed greatsword levelled ahead
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    b.add("box", (0.05, 0.05, 0.26), (x, y, z - 0.02), color="leather", bone="armR")
    b.add("ico", (0.08, 0.08, 0.08), (x, y, z - 0.17), color="gold", bone="armR")
    b.add("box", (0.32, 0.07, 0.06), (x, y, z + 0.12), color="steel3", bone="armR", bevel=0.015)
    b.add("loft", (1, 1, 0.72), (x, y, z + 0.5), color="iron2", bone="armR",
          pts=[(-0.5, 0.075, -0.022, 0.022, 0.5), (0.3, 0.06, -0.02, 0.02, 0.5), (0.5, 0.008, -0.004, 0.004, 0.5)])
    b.add("box", (0.03, 0.056, 0.46), (x, y, z + 0.4), glow="eye_red", bone="armR")
    grip(b, g, -1, n0, 62, 10)
    cape = [(0, (3, 0, 0), None), (6, (9, 0, 0), None), (12, (3, 0, 0), None), (18, (9, 0, 0), None), (24, (3, 0, 0), None)]
    return bones, dict(walk=dict(arm=20, arm_r=9, swing=26, lean=4, bob=0.035, arms_out=5, roll=4, nod=1, extra={"cape": cape}),
                       idle={"cape": [(0, (2, 0, 0), None), (24, (6, 0, 0), None), (48, (2, 0, 0), None)]},
                       death={"style": "front", "cape": [(0, (3, 0, 0), None), (12, (20, 0, 0), None), (22, (-6, 0, 0), None), (30, (4, 0, 0), None)]})


def slime(b):
    # A blob on a three-bone hop rig: body squashes and stretches, the eyes
    # ride on top with a little lag.
    b.add("sphere", (0.78, 0.72, 0.62), (0, 0, 0.3), color="slime", bone="body", smooth=True, seg=14, ring=8)
    b.add("sphere", (0.84, 0.78, 0.12), (0, 0, 0.06), color="slime2", bone="body", smooth=True, seg=14, ring=4)
    b.add("sphere", (0.2, 0.14, 0.1), (-0.16, -0.18, 0.5), color="#c8f0a0", bone="body", smooth=True, seg=8, ring=4)
    for (x, y) in [(0.3, -0.18), (-0.28, 0.1), (0.1, 0.32)]:
        b.add("sphere", (0.1, 0.1, 0.14), (x, y, 0.08), color="slime2", bone="body", smooth=True, seg=6, ring=4)
    # what it has eaten, half sunk in the top: a bone, a coin, a boot nail; bubbles
    b.add("box", (0.2, 0.045, 0.045), (0.1, 0.14, 0.575), rot=(-18, 10, 35), color="bone", bone="body")
    for d in (-1, 1):
        b.add("sphere", (0.08, 0.08, 0.07), (0.1 + d * 0.09, 0.14 + d * 0.06, 0.575 - d * 0.018), color="bone", bone="body", seg=6, ring=4)
    b.add("cyl", (0.11, 0.11, 0.03), (-0.17, 0.12, 0.56), rot=(-22, -18, 0), color="gold", bone="body", seg=8)
    for (x, y, z, r) in [(0.24, -0.08, 0.5, 0.09), (0.3, 0.04, 0.42, 0.06), (-0.02, 0.28, 0.46, 0.08), (-0.27, -0.02, 0.45, 0.06)]:
        b.add("sphere", (r, r, r), (x, y, z), color="#c8f0a0", bone="body", smooth=True, seg=6, ring=4)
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


PAL.update({"obsidian": "#66525a", "obsidian2": "#4a3a42", "basalt": "#a08e8e", "rimeb": "#d4e4ec", "rimeb2": "#a9bfcc",
            "froststeel": "#5f84a3", "froststeel2": "#3d5a75", "frostcloak": "#2c4862", "demon": "#6b2f5e", "demon2": "#4a1f42",
            "royal": "#4b2a7a", "royal2": "#2f1a52", "wingm": "#2a1830"})
GLOWS.update({"lava": ("#ff6a1a", 2.4)})


def strut(b, p0, p1, w0, w1, color=None, bone=None, glow=None, seg=5):
    """A tapered cylinder from p0 to p1 (world): horn segments, glaive shafts."""
    d = [p1[i] - p0[i] for i in range(3)]
    ln = math.sqrt(sum(c * c for c in d))
    rx = -math.degrees(math.asin(d[1] / ln))
    ry = math.degrees(math.atan2(d[0], d[2]))
    mid = tuple((p0[i] + p1[i]) / 2 for i in range(3))
    b.add("cyl", (w0, w0, ln), mid, rot=(rx, ry, 0), color=color, glow=glow, bone=bone, seg=seg, taper=w1 / w0)


def curl_horn(b, base, sd, r, turns, w, color, bone, n=4, rise=0.0):
    """A ram's horn: n tapering segments curling up, out and down beside the
    head, coming round toward the front as they go."""
    pts = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(turns * t)
        rr = r * (1 - 0.4 * t)
        pts.append((base[0] + sd * (r - rr * math.cos(a)), base[1] - r * 0.7 * t, base[2] + rr * math.sin(a) + rise * t))
    for i in range(n):
        strut(b, pts[i], pts[i + 1], w * (1 - 0.2 * i), w * (1 - 0.2 * (i + 1)), color=color, bone=bone)


def colossus(b):
    # An obsidian giant with lava in its cracks: a broad block of a body, a
    # small head sunk between the shoulders, ram horns, fists like anvils.
    p = dict(skin="obsidian", skin2="obsidian2", top="obsidian", pants="obsidian2", boot="obsidian2", hunch=14, heady=-0.14,
             arm=0.56, armw=0.2, hip=0.42, shoulder=0.88, headz=1.06, head=0.32, torso=(0.7, 0.46), ttaper=1.25,
             sleeve="obsidian", hand="obsidian2", legw=0.22, legx=0.16, sw=0.36, shoulderc="basalt", kind="block", bend=(35, 35), out=0.13)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("box", (hs * 0.22, 0.03, 0.05), (sd * hs * 0.18, fy - 0.005, hz + 0.02), rot=(0, sd * -12, 0), glow="lava", bone="head")
        curl_horn(b, (sd * hs * 0.42, hy + 0.04, hz + hs * 0.3), sd, 0.15, 290, 0.1, "basalt", "head", n=5)
    b.add("box", (hs * 0.6, 0.03, 0.04), (0, fy - 0.005, hz - hs * 0.28), glow="lava", bone="head")
    # molten core showing through the chest, cracks running down the body
    b.add("ico", (0.2, 0.06, 0.2), (0, -0.265, 0.74), glow="lava", bone="chest", sub=1)
    for (x, z, rz, h) in [(-0.16, 0.86, 30, 0.2), (0.17, 0.62, -35, 0.22), (0.2, 0.88, 50, 0.14), (-0.18, 0.6, -20, 0.16)]:
        b.add("box", (0.03, 0.03, h), (x, -0.265, z), rot=(0, rz, 0), glow="lava", bone="chest")
    for sd in (-1, 1):
        lg = "legL" if sd > 0 else "legR"
        b.add("box", (0.03, 0.03, 0.18), (sd * 0.16, -0.12, 0.22), rot=(0, sd * 20, 0), glow="lava", bone=lg)
    # basalt slab shoulders with lava seams, anvil fists with glowing knuckles
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x, y, z = g["hand"](sd)
        sx = sd * (g["sw"] + 0.08)
        b.add("box", (0.36, 0.42, 0.22), (sx, 0, g["sh"] + 0.06), rot=(0, sd * -18, 0), color="basalt", bone=bn, bevel=0.03, taper=0.75)
        b.add("box", (0.3, 0.03, 0.03), (sx, -0.215, g["sh"] + 0.03), rot=(0, sd * -18, 0), glow="lava", bone=bn)
        b.add("box", (0.34, 0.34, 0.3), (x, y, z - 0.04), color="obsidian2", bone=bn, bevel=0.04)
        b.add("box", (0.3, 0.03, 0.06), (x, y - 0.175, z), glow="lava", bone=bn)
        # a seam splits each slab along the top, where the game camera looks
        n0 = len(b.parts)
        b.add("box", (0.035, 0.3, 0.03), (sx, 0.05, g["sh"] + 0.17), rot=(0, 0, sd * 18), glow="lava", bone=bn)
        b.add("box", (0.14, 0.03, 0.03), (sx + sd * 0.06, -0.03, g["sh"] + 0.17), rot=(0, 0, sd * 30), glow="lava", bone=bn)
        b.turn(n0, (sx, 0, g["sh"] + 0.06), (0, sd * -18, 0))
        for k in (-1, 1):
            b.add("cone", (0.1, 0.1, 0.18), (sx + sd * 0.15, k * 0.13, g["sh"] + 0.2), rot=(0, sd * 28, 0), color="obsidian2", bone=bn, seg=4)
    # the back is a small volcano: a leaning cone with a lake of lava in its mouth
    n0 = len(b.parts)
    b.add("cyl", (0.5, 0.46, 0.3), (0, 0.18, 0.98), color="obsidian2", bone="chest", seg=8, r2=0.62, bevel=0.015)
    b.add("cyl", (0.34, 0.32, 0.06), (0, 0.18, 1.12), color="basalt", bone="chest", seg=8, bevel=0.015)
    b.add("cyl", (0.24, 0.22, 0.03), (0, 0.18, 1.145), glow="lava", bone="chest", seg=8)
    for (a, h) in [(-50, 0.24), (35, 0.2), (90, 0.26), (150, 0.18), (-130, 0.22)]:
        c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
        b.add("box", (0.035, 0.03, h), (c * 0.215, 0.18 + d * 0.2, 0.99), rot=(d * 20, -c * 20, 0), glow="lava", bone="chest")
    b.turn(n0, (0, 0.18, 0.9), (-24, 0, 0))
    for (z, h) in [(0.82, 0.2), (0.66, 0.16)]:
        b.add("cone", (0.12, 0.12, h), (0, 0.27, z), rot=(-60, 0, 0), color="basalt", bone="chest", seg=4)
    b.add("box", (0.62, 0.46, 0.14), (0, 0, 0.46), color="basalt", bone="hips", bevel=0.02)
    return bones, dict(walk=dict(arm=18, swing=20, lean=6, bob=0.07, arms_out=10, sway=0.07, roll=8, lift=0.05, nod=1),
                       idle={"chest": [(0, (0, 0, 0), None, 1.0), (24, (-4, 0, 0), None, (1.04, 1.0, 1.04)), (48, (0, 0, 0), None, 1.0)],
                             "head": [(0, (0, -6, 0), None), (24, (0, 6, 0), None), (48, (0, -6, 0), None)]},
                       death={"style": "front"})


def revenant(b):
    # A tall frost-bound skeleton knight: an ice crown, icicle pauldrons, a
    # frayed cloak and a ribcage lit from inside, carrying a glaive.
    p = dict(skin="rimeb", skin2="rimeb2", top="froststeel2", pants="froststeel2", boot="froststeel", hunch=2, heady=-0.02,
             arm=0.5, armw=0.085, hip=0.5, shoulder=0.96, headz=1.18, head=0.36, torso=(0.34, 0.2), ttaper=1.3,
             sleeve="rimeb", hand="rimeb2", legw=0.1, legx=0.11, sw=0.24, shoulderc="froststeel", kind="skull", bend=(45, 60), out=0.1)
    bones, g = humanoid(b, p)
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    fy = hy - hs * 0.46
    for sd in (-1, 1):
        b.add("box", (hs * 0.26, 0.03, hs * 0.22), (sd * hs * 0.2, fy, hz + hs * 0.04), color="black", bone="head")
        b.add("ico", (0.06, 0.02, 0.06), (sd * hs * 0.2, fy - 0.012, hz + hs * 0.04), glow="eye_cyan", bone="head")
    b.add("box", (hs * 0.74, hs * 0.7, hs * 0.22), (0, hy - 0.03, hz - hs * 0.5), color="rimeb2", bone="head", bevel=0.02)
    # ice crown: a band and five icicle points, the middle one tallest
    b.add("cyl", (hs * 1.0, hs * 1.0, 0.06), (0, hy, hz + hs * 0.46), color="froststeel", bone="head", seg=8)
    for i in range(5):
        a = math.radians(-90 + (i - 2) * 36)
        h = 0.26 if i == 2 else (0.18 if i in (1, 3) else 0.13)
        b.add("cone", (0.07, 0.07, h), (math.cos(a) * hs * 0.44, hy + math.sin(a) * hs * 0.44, hz + hs * 0.5 + h / 2), glow="frost", bone="head", seg=4)
    # glowing core behind open ribs
    b.add("box", (0.22, 0.06, 0.26), (0, -0.12, 0.8), glow="frost", bone="chest")
    for i in range(4):
        b.add("box", (0.4 + i * 0.03, 0.28 + i * 0.012, 0.035), (0, -0.02, 0.68 + i * 0.075), color="rimeb", bone="chest", bevel=0.008)
    b.add("box", (0.4, 0.26, 0.08), (0, 0, 0.6), color="froststeel", bone="hips", bevel=0.01)
    b.add("cyl", (0.4, 0.3, 0.22), (0, 0, 0.48), color="froststeel2", bone="hips", seg=6, r2=0.8)
    # icicle pauldrons
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.05)
        b.add("sphere", (0.24, 0.26, 0.16), (x, 0, g["sh"] + 0.04), color="froststeel", bone=bn, seg=8, ring=4)
        for k, (dx, h) in enumerate([(-0.07, 0.2), (0.0, 0.28), (0.07, 0.18)]):
            b.add("cone", (0.06, 0.06, h), (x + sd * 0.06, dx, g["sh"] + 0.1 + h * 0.4), rot=(0, sd * 35, 0), glow="frost", bone=bn, seg=4)
    # frayed cloak
    by, bz = cape_at(b, g, 0.56, 0.86, 6, "frostcloak", mantle=0.46)
    for i in range(5):
        b.add("cone", (0.1, 0.03, 0.14 + (i % 2) * 0.06), (-0.2 + i * 0.1, by, bz - 0.05), rot=(180, 0, 0), color="frostcloak", bone="cape", seg=4)
    b.add("box", (0.5, 0.03, 0.04), (0, by - 0.045, bz + 0.12), color="ice", bone="cape")
    bones.append(cape_bone(g))
    # glaive: long shaft, a curved blade with a frost edge, a counterweight spike
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    strut(b, (x, y - 0.02, z - 0.3), (x, y - 0.02, z + 0.72), 0.05, 0.045, color="froststeel2", bone="armR")
    b.add("panel", (1, 0.035, 1), (x, y - 0.02, z + 0.66), pts=[(0.03, 0, 0), (0.05, 0, 0.2), (0.0, 0, 0.44), (-0.09, 0, 0.3), (-0.12, 0, 0.12), (-0.04, 0, 0)], color="froststeel", bone="armR")
    b.add("panel", (1, 0.028, 1), (x - 0.02, y - 0.02, z + 0.66), pts=[(0.02, 0, 0.44), (-0.09, 0, 0.3), (-0.12, 0, 0.12), (-0.04, 0, 0), (-0.09, 0, 0), (-0.17, 0, 0.12), (-0.13, 0, 0.32)], glow="frost", bone="armR")
    b.add("cone", (0.06, 0.06, 0.12), (x, y - 0.02, z - 0.36), rot=(180, 0, 0), glow="frost", bone="armR", seg=4)
    grip(b, g, -1, n0, 56, 8)
    cape = [(0, (3, 0, 0), None), (6, (10, 0, 0), None), (12, (3, 0, 0), None), (18, (10, 0, 0), None), (24, (3, 0, 0), None)]
    return bones, dict(walk=dict(arm=12, swing=24, lean=0, bob=0.025, arms_out=6,
                                 extra={"cape": cape, "armR": [(0, (-18, 0, -6), None), (12, (-10, 0, -6), None), (24, (-18, 0, -6), None)]}),
                       idle={"cape": [(0, (2, 0, 0), None), (24, (7, 0, 0), None), (48, (2, 0, 0), None)],
                             "armR": [(0, (-16, 0, -4), None), (24, (-20, 0, -4), None), (48, (-16, 0, -4), None)]},
                       # sinks to its knees and slumps forward, rather than toppling
                       death={"root": [(0, (0, 0, 0), (0, 0, 0)), (8, (6, 0, 0), (0, -0.25, 0)), (16, (24, 0, 0), (0, -0.5, 0)), (30, (30, 0, 0), (0, -0.55, 0))],
                              "legL": [(0, (0, 0, 0), None), (10, (60, 0, 0), None), (30, (80, 0, 0), None)],
                              "legR": [(0, (0, 0, 0), None), (10, (50, 0, 0), None), (30, (75, 0, 0), None)],
                              "chest": [(0, (0, 0, 0), None), (14, (25, 0, 0), None), (30, (35, 0, 6), None)],
                              "head": [(0, (0, 0, 0), None), (16, (30, 10, 0), None), (30, (40, 15, 0), None)],
                              "armL": [(0, (0, 0, 0), None), (16, (20, 0, 20), None), (30, (25, 0, 25), None)],
                              "armR": [(0, (-18, 0, -6), None), (16, (10, 0, -25), None), (30, (15, 0, -30), None)],
                              "cape": [(0, (6, 0, 0), None), (16, (-10, 0, 0), None), (30, (-12, 0, 0), None)]})


def sovereign(b):
    # The last wave's demon lord: curling horns under a floating crown, bat
    # wings that beat slowly, a royal robe and cape, an eye open in its chest.
    p = dict(skin="demon", skin2="demon2", top="royal", pants="royal", boot="black", hunch=4, heady=-0.04,
             arm=0.5, armw=0.12, hip=0.46, shoulder=0.9, headz=1.12, head=0.38, torso=(0.46, 0.32), ttaper=1.1,
             sleeve="royal", hand="demon2", legw=0.13, robe=True, shoulderc="gold", bend=(60, 60), out=0.1)
    bones, g = humanoid(b, p)
    face(b, g, eye="eye_yellow", ears=0.16, earc="demon2", brow="black", nose="demon2")
    hz, hs, hy = g["hz"], g["hs"], g["hy"]
    for sd in (-1, 1):
        curl_horn(b, (sd * hs * 0.34, hy + 0.04, hz + hs * 0.4), sd, 0.12, 120, 0.09, "black", "head", n=4, rise=0.14)
    # floating crown on its own bone, so it bobs above the head
    cz = hz + hs * 0.95
    b.add("cyl", (hs * 0.8, hs * 0.8, 0.07), (0, hy, cz), color="gold", bone="crown", seg=8)
    for i in range(6):
        a = math.radians(i * 60)
        b.add("cone", (0.06, 0.06, 0.12), (math.cos(a) * hs * 0.36, hy + math.sin(a) * hs * 0.36, cz + 0.09), color="gold", bone="crown", seg=4)
    b.add("ico", (0.07, 0.07, 0.07), (0, hy - hs * 0.4, cz + 0.02), glow="curse", bone="crown")
    # chest eye in a gold setting
    b.add("cyl", (0.2, 0.2, 0.04), (0, -0.17, 0.78), rot=(90, 0, 0), color="gold", bone="chest", seg=8)
    b.add("sphere", (0.15, 0.06, 0.12), (0, -0.19, 0.78), glow="eye_yellow", bone="chest", seg=8, ring=4)
    b.add("box", (0.03, 0.03, 0.1), (0, -0.225, 0.78), color="black", bone="chest")
    # robe skirt, gold hem and sash
    b.add("cyl", (0.66, 0.58, 0.5), (0, 0.02, 0.3), color="royal", bone="hips", seg=8, r2=0.72, bevel=0.01)
    b.add("cyl", (0.68, 0.6, 0.05), (0, 0.02, 0.05), color="gold", bone="hips", seg=8)
    b.add("box", (0.48, 0.34, 0.06), (0, 0, 0.56), color="gold", bone="hips", bevel=0.01)
    # spiked gold pauldrons
    for sd in (-1, 1):
        bn = "armL" if sd > 0 else "armR"
        x = sd * (g["sw"] + 0.05)
        b.add("sphere", (0.24, 0.26, 0.16), (x, 0, g["sh"] + 0.04), color="gold", bone=bn, seg=8, ring=4)
        b.add("cone", (0.06, 0.06, 0.16), (x + sd * 0.04, 0, g["sh"] + 0.16), rot=(0, sd * 25, 0), color="black", bone=bn, seg=4)
    # cape between the wings
    cape_at(b, g, 0.5, 0.86, 6, "royal2", mantle=0.48)
    bones.append(cape_bone(g))
    for sd in (-1, 1):
        bat_wing(b, sd, (sd * 0.14, 0.25, g["sh"] - 0.02), 1.0, "wingm", "demon2", "wingL" if sd > 0 else "wingR", tilt=50)
    bones += [("wingL", (0.14, 0.27, g["sh"] - 0.06), (0.14, 0.27, g["sh"] + 0.04), "chest"),
              ("wingR", (-0.14, 0.27, g["sh"] - 0.06), (-0.14, 0.27, g["sh"] + 0.04), "chest"),
              ("crown", (0, hy, cz - 0.06), (0, hy, cz + 0.04), "head")]
    # sceptre: gold shaft, a horned head holding a curse orb
    x, y, z = g["hand"](-1)
    n0 = len(b.parts)
    strut(b, (x, y - 0.04, z - 0.3), (x, y - 0.04, z + 0.76), 0.045, 0.045, color="gold", bone="armR")
    b.add("ico", (0.13, 0.13, 0.13), (x, y - 0.04, z + 0.88), glow="curse", bone="armR", sub=1)
    for sd in (-1, 1):
        b.add("cone", (0.04, 0.04, 0.16), (x + sd * 0.07, y - 0.04, z + 0.86), rot=(0, sd * 30, 0), color="gold", bone="armR", seg=4)
    grip(b, g, -1, n0, 36, 6)
    flap = lambda d: [(f, (0, 0, d * (6 - 18 * math.cos(math.radians(f * 30)))), None) for f in range(0, 25, 2)]
    bob = [(0, None, (0, 0, 0)), (12, None, (0, 0.04, 0)), (24, None, (0, 0, 0))]
    cape = [(0, (3, 0, 0), None), (6, (8, 0, 0), None), (12, (3, 0, 0), None), (18, (8, 0, 0), None), (24, (3, 0, 0), None)]
    return bones, dict(walk=dict(arm=12, swing=24, lean=2, bob=0.03, arms_out=4,
                                 extra={"wingL": flap(-1), "wingR": flap(1), "crown": bob, "cape": cape,
                                        "armR": [(0, (-22, 0, -4), None), (12, (-12, 0, -4), None), (24, (-22, 0, -4), None)]}),
                       idle={"wingL": [(0, (0, 0, -8), None), (24, (0, 0, 12), None), (48, (0, 0, -8), None)],
                             "wingR": [(0, (0, 0, 8), None), (24, (0, 0, -12), None), (48, (0, 0, 8), None)],
                             "crown": [(0, (0, 0, 0), (0, 0, 0)), (24, (0, 20, 0), (0, 0.05, 0)), (48, (0, 40, 0), (0, 0, 0))],
                             "cape": [(0, (2, 0, 0), None), (24, (6, 0, 0), None), (48, (2, 0, 0), None)],
                             "armR": [(0, (-20, 0, -4), None), (24, (-26, 0, -4), None), (48, (-20, 0, -4), None)]},
                       death={"wingL": [(0, (0, 0, 0), None), (14, (0, 0, -45), None), (30, (0, 0, -50), None)],
                              "wingR": [(0, (0, 0, 0), None), (14, (0, 0, 45), None), (30, (0, 0, 50), None)],
                              "crown": [(0, (0, 0, 0), (0, 0, 0)), (10, (30, 0, 20), (0, 0.15, -0.1)), (30, (80, 0, 40), (0, -0.2, -0.3))],
                              "cape": [(0, (14, 0, 0), None), (14, (-30, 0, 0), None), (30, (-35, 0, 0), None)]})


CREATURES.update({"runner": runner, "slime": slime, "orc": orc, "skeleton": skeleton, "imp": imp, "wraith": wraith,
                  "troll": troll, "golem": golem, "necromancer": necromancer, "deathknight": deathknight, "brute": ghoul_lord,
                  "colossus": colossus, "revenant": revenant, "sovereign": sovereign})
