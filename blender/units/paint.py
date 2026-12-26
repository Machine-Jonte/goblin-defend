"""Painting the clay the way a painter does a miniature: broad strokes, light above, dark
below, bright worn edges, dark creases. Colours are linear, points in Blender space."""
import numpy as np
from sdf import *


def P(x, f, z):  # to the left, to the front, up
    return (x, -f, z)


def rgb(h):
    c = np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255
    return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92).astype(F)


def mixc(a, b, t):
    return a + (b - a) * np.asarray(t)[..., None]


def close(p, c, r, soft=.5):
    return step(r, r * soft, length(sub(p, np.array(c, dtype=F))))


def tile(h, p):
    return np.tile(rgb(h), (p.shape[1], 1))


def brush(p, seed, along=(1, 1, 1), scale=13):
    """Broad strokes: patches with fairly hard sides, -1..1."""
    v = fbm(p * np.array(along, dtype=F).reshape(3, 1), scale, 2, seed)
    return step(-.16, .04, v) + step(.10, .24, v) - 1


def painted(c, light, dark, p, n, cav, seed, along=(1, 1, 1), scale=13, edge=.7, strokes=.16, top=.42):
    """What a painter does to a form: light above, dark below, broad strokes, bright edges, dark creases."""
    fine, wide = cav
    light, dark = rgb(light), rgb(dark)
    b = brush(p, seed, along, scale)
    c = mixc(c, light, step(-.15, .85, n[2] + .10 * b - .15 * n[1]) * top)
    c = mixc(c, dark, step(.25, -.85, n[2] + .10 * b) * .50)
    c = mixc(c, dark, step(.02, .26, wide) * .50)
    c = mixc(c, light, step(.03, .22, -wide) * .34)
    c = c * (1 + strokes * (b + .7 * brush(p, seed + 50, along, scale * 2.6)))[:, None]
    c = mixc(c, np.minimum(1, light * 1.22), step(.04, .16, -fine) * edge)
    return mixc(c, dark * .55, step(.05, .22, fine) * .75)


def stuff(base, light, dark, seed, shade=0x3a1c18, rough=.8, **k):
    return lambda p, n, cav, ao: (painted(tile(base, p), light, dark, p, n, cav, seed, **k), rough, rgb(shade))


def metal(base, light, dark, seed, rust=.5):
    """Painted iron: a bright sky, a dark horizon, warm light from below; worn bright on the edges."""
    def paint(p, n, cav, ao):
        b = brush(p, seed, (1, .5, 1), 16)
        v = n[2] + .12 * b - .25 * n[1]
        c = tile(base, p)
        c = mixc(c, rgb(light), step(.25, .75, v) * .75)
        c = mixc(c, rgb(dark), step(.25, .02, v) * step(-.55, -.25, v) * .75)
        c = mixc(c, rgb(0x9a7a5c), step(-.35, -.8, v) * .5)
        c = mixc(c, rgb(0x8f5b38), step(.02, .20, cav[1] + .05 * b) * rust)
        c = c * (1 + .08 * b)[:, None]
        c = mixc(c, rgb(0xd5dad8), step(.06, .22, -cav[0]) * .65)
        return mixc(c, rgb(0x231d1e), step(.05, .22, cav[0]) * .8), .5, rgb(0x2a2434)
    return paint
