"""Sculpting with distance fields: shapes that melt into each other, evaluated on a
grid and meshed by OpenVDB. A shape is (function of p, low corner, high corner); p is an
array (3, ...) in Blender space: x to the goblin's left, y backwards, z up."""
import numpy as np

F = np.float32


def V(*a):
    return np.array(a, dtype=F)


def dot(p, n):
    return p[0] * n[0] + p[1] * n[1] + p[2] * n[2]


def length(q):
    return np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2)


def sub(p, c):
    return np.stack([p[0] - c[0], p[1] - c[1], p[2] - c[2]])


def unit(v):
    v = np.array(v, dtype=float)
    return v / np.linalg.norm(v)


def rot(rx=0, ry=0, rz=0):
    x, y, z = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])).astype(F)


def turn(p, R):  # into the frame whose axes are the columns of R
    return np.stack([dot(p, R[:, 0]), dot(p, R[:, 1]), dot(p, R[:, 2])])


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25


def smax(a, b, k):
    return -smin(-a, -b, k)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---- shapes ----
def ball(c, r, R=None):
    r = np.array([r] * 3 if np.isscalar(r) else r, dtype=F)
    c = V(*c)
    m = r.max()

    def f(p):
        q = sub(p, c)
        if R is not None:
            q = turn(q, R)
        a = length([q[i] / r[i] for i in range(3)])
        b = length([q[i] / r[i] ** 2 for i in range(3)])
        return a * (a - 1) / np.maximum(b, 1e-6)
    return f, c - m, c + m


def cone(a, b, ra, rb):  # a capsule with an end of each size
    a, b = V(*a), V(*b)
    ab = b - a
    L2 = float(ab @ ab)

    def f(p):
        q = sub(p, a)
        t = np.clip(dot(q, ab) / L2, 0, 1)
        return length([q[i] - ab[i] * t for i in range(3)]) - (ra + (rb - ra) * t)
    m = max(ra, rb)
    return f, np.minimum(a, b) - m, np.maximum(a, b) + m


def curve(points, n=10):  # Catmull-Rom through the points
    P = [np.array(q, dtype=float) for q in points]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n
            out.append(.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    out.append(P[-2])
    return np.array(out)


def tube(points, radii, n=6, k=0, flat=None):
    """flat=(axis, factor) squashes the section along that axis."""
    pts = np.array([list(p) + [r] for p, r in zip(points, radii if np.ndim(radii) else [radii] * len(points))], dtype=float)
    c = curve(pts, n) if len(pts) > 2 else pts
    c[:, 3] = np.maximum(c[:, 3], .001)
    ax = fac = None
    if flat:
        ax, fac = unit(flat[0]).astype(F), flat[1]
    segs = [(c[i], c[i + 1]) for i in range(len(c) - 1)]

    def f(p):
        d = None
        for a, b in segs:
            ab = (b - a)[:3]
            L2 = max(float(ab @ ab), 1e-12)
            q = sub(p, a)
            t = np.clip(dot(q, ab.astype(F)) / F(L2), 0, 1)
            w = np.stack([q[i] - F(ab[i]) * t for i in range(3)])
            if ax is not None:
                h = dot(w, ax) * F(1 / fac - 1)
                w = np.stack([w[i] + ax[i] * h for i in range(3)])
            e = length(w) - F(a[3]) - F(b[3] - a[3]) * t
            d = e if d is None else (np.minimum(d, e) if not k else smin(d, e, k))
        return d * (F(min(1, fac * 1.6)) if fac else F(1))
    m = c[:, 3].max()
    return f, (c[:, :3].min(0) - m).astype(F), (c[:, :3].max(0) + m).astype(F)


def box(c, half, r=.01, R=None):
    c = V(*c)
    half = V(*half) - F(r)
    m = float(np.linalg.norm(half)) + r

    def f(p):
        q = sub(p, c)
        if R is not None:
            q = turn(q, R)
        q = np.abs(q) - half.reshape(3, *([1] * (q.ndim - 1)))
        return length(np.maximum(q, 0)) + np.minimum(q.max(0), 0) - F(r)
    return f, c - m, c + m


def torus(c, R0, r, R=None, scale=(1, 1)):  # lies in xy
    c = V(*c)
    m = R0 * max(scale) + r

    def f(p):
        q = sub(p, c)
        if R is not None:
            q = turn(q, R)
        a = np.sqrt((q[0] / scale[0]) ** 2 + (q[1] / scale[1]) ** 2)
        return np.sqrt(((a - R0) * F(min(scale))) ** 2 + q[2] ** 2) - F(r)
    return f, c - m, c + m


def rope(c, rx, ry, r, strands=3, twists=26, wave=None):
    """A twisted rope lying round z."""
    c = V(*c)
    m = max(rx, ry) + r * 2

    def f(p):
        q = sub(p, c)
        a = np.arctan2(q[1] / ry, q[0] / rx)
        R0 = 1 / np.sqrt((np.cos(a) / rx) ** 2 + (np.sin(a) / ry) ** 2)
        u = np.sqrt(q[0] ** 2 + q[1] ** 2) - R0
        v = q[2] - (wave(a) if wave else 0)
        d = None
        for i in range(strands):
            t = a * twists / strands + i * 2 * np.pi / strands
            e = np.sqrt((u - np.cos(t) * r * .52) ** 2 + (v - np.sin(t) * r * .52) ** 2) - r * .56
            d = e if d is None else np.minimum(d, e)
        return d * F(.8)
    return f, c - m, c + m


def func(f, lo, hi):
    return f, V(*lo), V(*hi)


def mirror(shape):
    f, lo, hi = shape
    return (lambda p: f(np.stack([-p[0], p[1], p[2]]))), V(-hi[0], lo[1], lo[2]), V(-lo[0], hi[1], hi[2])


# ---- noise ----
_lattice = np.random.default_rng(5).random((32, 32, 32)).astype(F)


def noise(p, scale, seed=0):  # -1..1
    q = p * F(scale) + F(seed * 7.31 + 100)
    i = np.floor(q).astype(np.int32)
    f = q - i
    f = f * f * (3 - 2 * f)
    i &= 31
    j = (i + 1) & 31
    L = _lattice
    x0 = L[i[0], i[1], i[2]] * (1 - f[0]) + L[j[0], i[1], i[2]] * f[0]
    x1 = L[i[0], j[1], i[2]] * (1 - f[0]) + L[j[0], j[1], i[2]] * f[0]
    y0 = L[i[0], i[1], j[2]] * (1 - f[0]) + L[j[0], i[1], j[2]] * f[0]
    y1 = L[i[0], j[1], j[2]] * (1 - f[0]) + L[j[0], j[1], j[2]] * f[0]
    return ((x0 * (1 - f[1]) + x1 * f[1]) * (1 - f[2]) + (y0 * (1 - f[1]) + y1 * f[1]) * f[2]) * 2 - 1


def fbm(p, scale, octaves=3, seed=0):
    return sum(noise(p, scale * 2 ** i, seed + i) * .5 ** i for i in range(octaves)) / (2 - .5 ** (octaves - 1))


# ---- the grid ----
class Clay:
    def __init__(self, lo, hi, voxel):
        self.lo, self.v = V(*lo), F(voxel)
        self.n = np.ceil((V(*hi) - self.lo) / voxel).astype(int) + 1
        self.d = np.full(self.n, F(.2))
        self.steps = []

    def window(self, lo, hi, pad):
        a = np.clip(np.floor((lo - pad - self.lo) / self.v).astype(int), 0, self.n)
        b = np.clip(np.ceil((hi + pad - self.lo) / self.v).astype(int) + 1, 0, self.n)
        if (b <= a).any():
            return None, None
        p = np.stack(np.meshgrid(*[self.lo[i] + np.arange(a[i], b[i], dtype=F) * self.v for i in range(3)], indexing="ij"))
        return tuple(slice(a[i], b[i]) for i in range(3)), p

    def _do(self, shape, k, op):
        f, lo, hi = shape
        w, p = self.window(lo, hi, k + .03)
        if w is None:
            return self
        self.d[w] = op(self.d[w], f(p).astype(F), F(k))
        return self

    def add(self, shape, k=0.):
        return self._do(shape, k, smin)

    def cut(self, shape, k=0.):
        return self._do(shape, k, lambda a, b, k: smax(a, -b, k))

    def keep(self, shape, k=0.):  # everything outside goes
        f, lo, hi = shape
        w, p = self.window(self.lo, self.lo + self.n * self.v, 0)
        self.d = smax(self.d, f(p).astype(F), F(k))
        return self

    def both(self, how, shape, k=0.):
        getattr(self, how)(shape, k)
        return getattr(self, how)(mirror(shape), k)

    def push(self, f, lo=None, hi=None, band=.03):
        """Moves the surface outwards by f(p), near the surface only."""
        lo = self.lo if lo is None else V(*lo)
        hi = self.lo + self.n * self.v if hi is None else V(*hi)
        w, p = self.window(lo, hi, 0)
        near = np.abs(self.d[w]) < band
        q = p[:, near]
        d = self.d[w]
        d[near] -= f(q).astype(F)
        self.d[w] = d
        return self

    def sample(self, p):  # trilinear, for shapes that follow this one
        q = (p - self.lo.reshape(3, *([1] * (p.ndim - 1)))) / self.v
        n = self.n
        q = np.stack([np.clip(q[i], 0, n[i] - 1.001) for i in range(3)])
        i = q.astype(np.int32)
        f = q - i
        d = self.d
        out = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    out = out + d[i[0] + a, i[1] + b, i[2] + c] * (f[0] if a else 1 - f[0]) * (f[1] if b else 1 - f[1]) * (f[2] if c else 1 - f[2])
        outside = np.maximum(0, np.abs(p - (self.lo + (n - 1) * self.v / 2).reshape(3, *([1] * (p.ndim - 1)))) - ((n - 1) * self.v / 2).reshape(3, *([1] * (p.ndim - 1)))).max(0)
        return out + outside

    def smooth(self, times=1):
        for _ in range(times):
            d = np.pad(self.d, 1, mode="edge")
            self.d = (2 * d[1:-1, 1:-1, 1:-1] + d[2:, 1:-1, 1:-1] + d[:-2, 1:-1, 1:-1] + d[1:-1, 2:, 1:-1] + d[1:-1, :-2, 1:-1] + d[1:-1, 1:-1, 2:] + d[1:-1, 1:-1, :-2]) / 8
        return self

    def mesh(self):
        import openvdb
        g = openvdb.FloatGrid(.05)
        g.copyFromArray(np.clip(self.d, -.05, .05) / self.v)
        pts, quads = g.convertToQuads(0.0)
        return pts * self.v + self.lo, quads

    def normals(self, pts):
        p = pts.T.astype(F)
        e = self.v
        n = np.stack([self.sample(p + V(*(e if j == i else 0 for j in range(3))).reshape(3, 1)) - self.sample(p - V(*(e if j == i else 0 for j in range(3))).reshape(3, 1)) for i in range(3)])
        return n / np.maximum(length(n), 1e-9)

    def cavity(self, pts, r):
        """Above 0 in creases, below 0 on ridges."""
        p, n = pts.T.astype(F), self.normals(pts)
        t = np.cross(n.T, [0.31, .77, .55]).T.astype(F)
        t /= np.maximum(length(t), 1e-6)
        b = np.cross(n.T, t.T).T.astype(F)
        s = sum(self.sample(p + (t * np.cos(a) + b * np.sin(a)) * F(r)) for a in np.arange(6) * np.pi / 3) / 6
        return -s / r


def occlusion(clays, pts, nor, reach=(.012, .03, .06, .1)):
    """How open to the sky each point is, all pieces counted."""
    p, out, weight = pts.T.astype(F), 0, 0
    for i, r in enumerate(reach):
        d = None
        for c in clays:
            e = c.sample(p + nor * F(r))
            d = e if d is None else np.minimum(d, e)
        w = .75 ** i
        out = out + np.clip(1 - d / r, 0, 1.4) * w
        weight += w
    return np.clip(1 - out / weight, 0, 1)
