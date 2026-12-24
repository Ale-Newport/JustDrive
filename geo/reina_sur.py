"""Crossing 480987896 on Profesor Reina. Coordinates relative to the OSM node."""

import gzip
import json
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import label, find_objects
from central_walk import Survey
from pilar import anchor

node = [-281.18, 152.5]
origin = anchor + complex(*node)
yaw = -0.92
axis = np.exp(1j * yaw)


def span(values, along, minimum):
    """Longest uninterrupted interval above the local cut."""
    full = values > minimum
    indices = np.flatnonzero(np.diff(np.r_[False, full, False])).reshape(-1, 2)
    if not len(indices):
        return
    a, b = max(indices, key=lambda x: x[1] - x[0])
    h = (along[1] - along[0]) / 2
    return [round(float(along[a] - h), 3), round(float(along[b - 1] + h), 3)]


def stripes(img):
    s = np.arange(-2.8, 2.81, 0.05)
    q = np.arange(-10.5, 6, 0.025)
    field = img.grid(s, q, origin, axis).mean(0)
    out = []
    for i in range(16):
        target = i - 9.8
        mask = np.abs(q - target) < 0.46
        profile = np.median(field[np.abs(s) < 2.1], axis=0)
        bounds = span(profile[mask], q[mask], 160)
        if not bounds or not 0.25 < bounds[1] - bounds[0] < 0.82:
            out.append(None)
            continue
        mid = np.mean(bounds)
        brightness = np.median(field[:, np.abs(q - mid) < 0.13], axis=1)
        ends = span(brightness, s, 155)
        out.append([round(float(mid), 3), round(bounds[1] - bounds[0], 3), ends])
    # At the east landing the centre of one stripe loses contrast.
    ends = []
    for sign in (-1, 1):
        for_side = s * sign > 0
        level = np.median(field[:, np.abs(q - 4.14) < 0.12], axis=1)
        ends.append(span(level[for_side], s[for_side], 210))
    return out, ends


def bars(img):
    result = []
    for sign, q0, q1 in ((-1, 0.48, 4.59), (1, -7.88, -0.64)):
        s = 3.15 * sign + np.arange(-0.49, 0.491, 0.02)
        q = np.arange(q0, q1, 0.05)
        samples = img.grid(s, q, origin, axis).mean(0)
        levels = np.median(samples, axis=1)
        result.append(span(levels, s, 150))
    return result


def transverse(img):
    # Find disconnected light objects and fit their principal axes.
    # Work in world axes first, then project onto the crossing frame.
    mask, _ = label(img.rgb.mean(axis=0) > 155)
    rows = []
    for j, section in enumerate(find_objects(mask)):
        y, x = np.where(mask[section] == j + 1)
        if not 135 <= len(x) <= 310:
            continue
        v = x + section[1].start + 0.5 + 1j * (y + section[0].start + 0.5)
        p = img.corner + v * img.pixel - origin
        centre = p.mean()
        here = centre / axis
        if not (
            (19 < here.real < 34 and -10 < here.imag < -3)
            or (-32 < here.real < -18 and 0 < here.imag < 3)
        ):
            continue
        d = p - centre
        angle = np.angle(np.mean(d * d)) / 2
        g = d / np.exp(1j * angle)
        length = np.ptp(g.real) + img.pixel
        width = len(g) * img.pixel**2 / length
        if not (0.18 < angle < 0.75 and 3 < length < 4.5 and 0.41 < width < 0.75):
            continue
        rows.append(np.round([here.real, here.imag, angle, length, width], 3).tolist())
    return sorted(rows)


def cover():
    # Shadow, rock and scrub cannot be separated reliably by colour alone.
    # Keep one darkness statistic per square metre, inside the two lots.
    import shapely as sh

    east = sh.Polygon(
        [
            (-254, 94),
            (-240, 90),
            (-228, 122),
            (-252, 158),
            (-264, 177),
            (-282, 200),
            (-292, 217),
            (-306, 249),
            (-350, 251),
            (-334, 231),
            (-322, 219),
            (-302, 209),
            (-286, 187),
            (-274, 167),
            (-263, 151),
            (-258, 133),
            (-255, 114),
        ]
    )
    west = sh.Polygon(
        [
            (-342, 96),
            (-320, 102),
            (-315, 113),
            (-293, 129),
            (-307, 151),
            (-324, 153),
            (-349, 144),
        ]
    )
    approach = sh.Polygon(
        [
            (-350, 251),
            (-316, 251),
            (-332, 263),
            (-357, 281),
            (-382, 305),
            (-399, 313),
            (-401, 306),
            (-398, 298),
            (-386, 283),
            (-376, 272),
        ]
    )
    xx, zz = np.arange(-402, -228), np.arange(90, 313)
    image = Survey("reina-sur.jpg", 0.1)
    # Keep stepped paving and the upper parking apron free of stones.
    # Mask their existing PBF geometry including the width of the walls.
    layers = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    keep_clear = []
    for layer in layers.values():
        for kind, key, *coords in layer:
            if key not in (623585853, 623585854, 1304115052, 1304115057, 1304115058):
                continue
            xy = np.reshape(coords, (-1, 2)) / 10 - [anchor.real, anchor.imag]
            p = sh.Polygon(xy) if kind == "parking" else sh.LineString(xy)
            keep_clear.append(p.buffer(2.0 if kind == "steps" else 1.15))
    exclusion = sh.union_all(keep_clear)
    result = []
    for polygon in (east, west, approach):
        if polygon is approach:
            image = Survey("reina-talud.jpg", 0.1)
        polygon = polygon.difference(exclusion)
        result.extend(appearance(image, polygon, xx, zz))
    return result


def appearance(image, polygon, xx, zz):
    import shapely as sh

    result = []
    contained = sh.contains_xy(polygon, xx[:, None] + 0.5, zz[None, :] + 0.5)
    for i, j in np.argwhere(contained):
        x, z = xx[i], zz[j]
        corner = (anchor + complex(x, z) - image.corner) / image.pixel
        u, v = round(corner.real), round(corner.imag)
        rgb = image.rgb[:, v : v + 10, u : u + 10]
        patch = rgb.mean(0)
        assert patch.shape == (10, 10)
        fraction = float(np.mean(patch < 87))
        if fraction >= 0.24:
            # Store only coarse appearance cues, not a land-use label.
            # A dark cell can also be rock, cast shadow or dry soil.
            r, g, b = rgb.mean((1, 2))
            texture = (
                int(patch.std() > 14)
                + 2 * int(patch.mean() < 52)
                + 4 * int(g > r and 2 * g - r - b > 3)
            )
            result.append([int(x), int(z), round(100 * fraction), texture])
    return result


def measure(tag):
    img = Survey("reina-sur" + tag + ".jpg", 0.1)
    marks, fragments = stripes(img)
    return dict(
        stripes=marks, fragments=fragments, bars=bars(img), bands=transverse(img)
    )


if __name__ == "__main__":
    flights = [measure(t) for t in ("", "21", "18")]
    scrub = cover()
    print("Celdas oscuras", len(scrub))
    data = dict(node=480987896, point=node, yaw=yaw, flights=flights, scrub=scrub)
    path = Path("core/reina-sur.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    for f in flights:
        print(
            sum(bool(s) for s in f["stripes"]),
            f["fragments"],
            f["bars"],
            len(f["bands"]),
        )
