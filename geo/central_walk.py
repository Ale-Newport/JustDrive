"""Measure the two directions of the paving and the stop approach on Hoya."""

import gzip
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.signal import find_peaks
from scipy.optimize import minimize
from patios import read
from signals import survey, drive
import shapely as sh

data = json.loads(Path("core/signals.json").read_text())
s = data["sites"][0]
assert s["node"] == 4278325383
origin = complex(s["x"], s["z"])
axis = np.exp(1j * s["yaw"])
outline = sh.Polygon(data["plan"]["boundary"])
assert outline.is_valid


class Survey:
    def __init__(self, name, pixel=0.2):
        self.pixel = pixel
        self.rgb = read("north.json", name)
        source = json.loads(Path("geo/north.json").read_text())[name][0]
        x, z, X, Z = map(float, source.split("&BBOX=")[1].split("&")[0].split(","))
        self.corner = complex(x - 410000, 3120000 - Z)
        h, w = self.rgb.shape[1:]
        assert abs(X - x - w * pixel) < 1e-6 and abs(Z - z - h * pixel) < 1e-6

    def grid(self, u, q, anchor=origin, bearing=axis):
        p = (anchor + bearing * (u[:, None] + 1j * q) - self.corner) / self.pixel
        a, b = p.imag - 0.5, p.real - 0.5
        assert min(a.min(), b.min()) >= 0
        assert a.max() < self.rgb.shape[1] - 1 and b.max() < self.rgb.shape[2] - 1
        return np.stack([map_coordinates(c, [a, b], order=1) for c in self.rgb])

    def plaza(self):
        # Original pixel centres inside the OSM polygon, away from its edges.
        h, w = self.rgb.shape[1:]
        v, u = np.ogrid[:h, :w]
        p = (self.corner + self.pixel * (u + 0.5 + 1j * (v + 0.5)) - origin) / axis
        inside = sh.contains_xy(outline.buffer(-0.55), p.real, p.imag)
        z = p[inside]
        brightness = self.rgb.mean(0)[inside]
        return z, brightness


def grid_fit(z, brightness):
    # Search two separate cones. No imposed orthogonality or common pitch.
    weight = np.clip(brightness, 55, 215)
    weight -= weight.mean()
    fits = []
    for sign in (-1, 1):

        def project(p):
            theta, length = p
            return (z.real * np.cos(theta) + z.imag * np.sin(theta)) / length

        def objective(p):
            return -abs(np.mean(weight * np.exp(2j * np.pi * project(p))))

        start = min(
            [
                (np.deg2rad(t * sign), wavelength)
                for t in range(32, 59, 3)
                for wavelength in np.arange(4, 13, 0.4)
            ],
            key=objective,
        )
        result = minimize(objective, start, method="Nelder-Mead")
        assert result.success
        angle, pitch = result.x
        phase = project(result.x)
        bins = np.floor((phase % 1) * 96).astype(int)
        response = gaussian_filter1d(
            np.bincount(bins, weights=brightness) / np.bincount(bins), 1.2, mode="wrap"
        )
        peaks, properties = find_peaks(np.tile(response, 3), width=3, prominence=10)
        keep = np.flatnonzero((peaks >= 96) & (peaks < 192))
        i = max(keep, key=lambda j: properties["prominences"][j])
        shift = ((properties["left_ips"][i] + properties["right_ips"][i] + 1) / 192) % 1
        width = properties["widths"][i] * pitch / 96
        print(
            "fit",
            len(z),
            np.round(
                [
                    np.degrees(angle),
                    pitch,
                    shift,
                    shift * pitch,
                    width,
                    -result.fun,
                    properties["prominences"][i],
                ],
                4,
            ),
        )
        fits.append([np.cos(angle), np.sin(angle), pitch, shift, width])
    return np.array(fits)


def dash_fit(photo):
    u = np.arange(-820, -40) / 10
    q = np.arange(27, 36) / 10
    v = photo.grid(u, q).mean(0)
    periods = np.arange(1.7, 2.7, 0.0025)
    inside = (u > -81) & (u < -4)
    t = u[inside]
    light = v[inside] - v[inside].mean(0)
    amp = np.exp(2j * np.pi * t[:, None] / periods).T @ light / t.size
    k, j = np.unravel_index(abs(amp).argmax(), amp.shape)
    pitch = periods[k]
    phase = np.angle(amp[k, j]) * pitch / (2 * np.pi)
    centres = pitch * np.arange(-50, 1) + phase
    centres = centres[(centres > -80) & (centres < -4)]
    y = v[:, j]
    idx, props = find_peaks(
        gaussian_filter1d(y, 0.95),
        height=110,
        prominence=32,
        distance=14,
        width=(4, 16),
    )
    widths = props["widths"] / 10
    observed = []
    for c in centres:
        i = np.argmin(abs(c - u[idx]))
        if abs(u[idx[i]] - c) < 0.38:
            observed.append([u[idx[i]], widths[i]])
    print(
        "parking",
        np.round([pitch, phase, q[j], abs(amp[k, j])], 4),
        len(centres),
        len(observed),
        np.median(np.array(observed)[:, 1]),
    )
    print("detections", np.array(observed)[:, 0])
    return centres, q[j], np.asarray(observed)


def crossing(photo):
    q = np.arange(-110, 111) / 20
    u = np.arange(-110, 140) / 20
    grey = photo.grid(u, q).mean(0)
    marks = []
    for row in s["rows"]:
        line = grey[abs(u - row) < 0.14].mean(0)
        ix, props = find_peaks(line, prominence=35, distance=14, width=(6, 15))
        print("row", row, "centres", q[ix], props["prominences"].round(1))
        for i, k in enumerate(ix):
            y = grey[:, abs(q - q[k]) < 0.17].mean(1)
            mask = abs(u - row) < 1
            jx, more = find_peaks(y[mask], prominence=34, width=(6, 16))
            if len(jx) != 1 or abs(u[mask][jx[0]] - row) > 0.2:
                continue

            def span(t, p):
                return np.interp(
                    [p["left_ips"][0], p["right_ips"][0]], np.arange(len(t)), t
                )

            a, b = span(u[mask], more)
            left, right = np.interp(
                [props["left_ips"][i], props["right_ips"][i]], np.arange(len(q)), q
            )
            marks.append([a, b, left, right])
    bars = []
    for sign, ref in [(1, s["stop"]), (-1, s["opposite"])]:
        line = grey[:, abs(q - 1.6 * sign) < 0.96].mean(1)
        ix, props = find_peaks(line, prominence=45, width=(6, 16))
        i = np.argmin(abs(u[ix] - ref))
        assert abs(u[ix[i]] - ref) < 0.65
        bars.append([u[ix[i]], props["widths"][i] / 20])
    print("bars", np.round(bars, 3))
    return np.array(marks), np.array(bars)


def edge_profile(image):
    # Signed gradients in two search windows either side of the private
    # asphalt. Beyond this interval the building shadows cover the edges.
    u = np.arange(-54, -41, 0.05)
    sides = []
    for d in range(18, 35):
        profile = image.grid(u, np.arange(-d - 1, -d + 1, 0.2)).mean((0, 2))
        grad = np.gradient(gaussian_filter1d(profile, 2))
        idx = [
            np.argmax(sign * grad * ((u > a) & (u < b)))
            for a, b, sign in [(-51.5, -49.5, -1), (-45.5, -43.5, 1)]
        ]
        if min(abs(grad[idx])) > 4 and 5.6 < np.ptp(u[idx]) < 6.6:
            sides.append(u[idx])
    limits = np.median(sides, 0)
    print("entrance", len(sides), limits, np.ptp(limits))
    assert len(sides) >= 12
    return limits


def hedges(images):
    # Vegetation support in both mosaics within the two OSM grass polygons.
    # This is not a survey of trunk positions or species.
    layers = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    gardens = {}
    for items in layers.values():
        for kind, key, *coords in items:
            if kind == "grass" and key in (583836759, 1185166896):
                shape = (np.array(coords[::2]) + 1j * np.array(coords[1::2])) / 10
                shape = (shape - origin) / axis
                gardens[key] = sh.Polygon(np.c_[shape.real, shape.imag]).buffer(-1.04)
    assert len(gardens) == 2
    border = np.array(data["plan"]["boundary"][1:] + [data["plan"]["boundary"][0]])
    result = []
    samples = 0
    for u in range(-81, -3, 2):
        for d in (1.7, 4.2):
            q = round(float(np.interp(u, *border.T) + d), 2)
            inside = [
                key for key, poly in gardens.items() if sh.contains_xy(poly, u, q)
            ]
            if not inside or abs(u - data["plan"]["entry"][0]) < 5:
                continue
            samples += 1
            greens = []
            window = np.arange(-4, 5) * 0.2
            for image in images:
                r, g, b = image.grid(u + window, q + window)
                greens.append(np.mean((g - r > 3) & (g - b > 3)))
            if min(greens) > 0.45:
                result.append([inside[0], u, q, round(float(min(greens)), 2)])
    print("green", samples, len(result))
    assert len(result) > 18
    return result


def measure():
    ways = survey()
    road = ways[s["way"]]
    access = [(p - origin) / axis for p in ways[drive].values()]
    assert len(access) == 4
    i = list(road).index(s["node"])
    local = [(p - origin) / axis for p in list(road.values())[i - 3 : i + 3]]
    previous = (list(road.values())[i - 4] - origin) / axis
    incoming = round(
        float((previous.imag - local[0].imag) / (previous.real - local[0].real)), 7
    )
    street = [[round(float(p.real), 6), round(float(p.imag), 6)] for p in local]
    assert len(street) == 6 and street[3] == [0, 0]
    assert abs(street[1][0] - data["plan"]["driveway"][0]) < 0.01
    print("axis", street)
    recent, old = [Survey(name) for name in ("hoya-central.jpg", "hoya-central21.jpg")]
    plants = hedges([recent, old])
    sides = edge_profile(recent)
    assert np.max(abs(sides - edge_profile(old))) < 0.24
    z1, b1 = Survey("hoya-parque18.jpg").plaza()
    z2, b2 = Survey("hoya-feria18.jpg").plaza()
    past = (np.r_[z1, z2], np.r_[b1, b2])
    profiles = [past, old.plaza(), recent.plaza()]
    assert all(len(z) == 11300 for z, _ in profiles)
    fits = np.array([grid_fit(z, b) for z, b in profiles])
    assert np.ptp(fits[:, :, 2], axis=0).max() < 0.18
    assert np.ptp(fits[:, :, 4], axis=0).max() < 0.06
    assert np.min(fits[:, :, 4]) > 1.4 and np.max(fits[:, :, 4]) < 1.6
    centres, q, marks = dash_fit(recent)
    older, _, prev = dash_fit(old)
    assert len(centres) == len(older) == 37 and len(marks) == 23 and len(prev) == 16
    assert abs(np.diff(centres).mean() - np.diff(older).mean()) < 0.01
    length = np.median(marks[:, 1])
    dashes = []
    for c in centres:
        i = np.argmin(abs(marks[:, 0] - c))
        if abs(marks[i, 0] - c) < 0.38:
            pos, w = marks[i]
            seen = True
        else:
            pos, w, seen = c, length, False
        dashes.append(
            [round(float(pos - w / 2), 2), round(float(pos + w / 2), 2), seen]
        )
    earlier, previous = crossing(old)
    dots, bars = crossing(recent)
    assert len(earlier) == 0 and len(dots) == 15
    assert np.max(abs(bars[:, 0] - previous[:, 0])) <= 0.51
    assert np.max(abs(bars[:, 0] - np.array([s["stop"], s["opposite"]]))) < 0.06
    assert np.all((bars[:, 1] > 0.4) & (bars[:, 1] < 0.55))
    # Fill the five uncertain positions in the second row using the
    # opposite row and the measured median length of this one.
    rows = []
    for u in s["rows"]:
        row = []
        same = dots[abs(dots[:, 0] - u) < 0.6]
        size = np.median(same[:, 1] - same[:, 0])
        for lateral in s["dots"]:
            k = np.argmin(abs(same[:, 2:4].mean(1) - lateral))
            if abs(same[k, 2:4].mean() - lateral) < 0.27:
                row.append([*np.round(same[k], 2).tolist(), True])
            else:
                assert len(rows) == 1
                _, _, left, right, _ = rows[0][len(row)]
                row.append(
                    [
                        round(float(u - size / 2), 2),
                        round(float(u + size / 2), 2),
                        left,
                        right,
                        False,
                    ]
                )
        assert sum(r[4] for r in row) == len(same)
        rows.append(row)
    return dict(
        incoming=incoming,
        axis=street,
        garden=plants,
        access=[[round(float(p.real), 4), round(float(p.imag), 4)] for p in access],
        edges=sides.round(2).tolist(),
        paving=fits[-1].round(6).tolist(),
        dashes=[dict(lo=a, hi=b, seen=seen) for a, b, seen in dashes],
        q=float(q),
        dots=[
            [
                dict(lo=a, hi=b, left=lateral, right=r, seen=seen)
                for a, b, lateral, r, seen in row
            ]
            for row in rows
        ],
        bars=bars[:, 1].round(2).tolist(),
    )


if __name__ == "__main__":
    result = measure()
    Path("core/central-walk.json").write_text(
        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    )
