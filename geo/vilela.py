"""Cross-check Valeriano building parts, party walls and rooftop contrasts."""

from scipy import ndimage as nd
from scipy.spatial import cKDTree
from central_walk import Survey
import gzip
import json
from pathlib import Path
import numpy as np
from pyproj import Transformer
import shapely as sh
from zipfile import ZipFile
import re
import sys
from parque import source

f = json.loads(Path("core/valeriano.json").read_text())[1]
centre = np.array([f["x"], f["z"]])


def bars():
    additions = json.loads(
        gzip.decompress(Path("public/palmas/city.bin").read_bytes())
    )["additions"]
    for rows in additions.values():
        for row in rows:
            if abs(row[1] - 454680) > 3050 or abs(row[2] - 114840) > 3050:
                continue
            p = sh.Polygon(np.array(row[1:]).reshape(-1, 2) / 10 - centre)
            if p.distance(sh.Point(0, 0)) < 215:
                yield row, p


def exact(east=455468, north=3108516, anchor=centre):
    tr = Transformer.from_crs(32628, 4083, always_xy=True).transform
    with (
        ZipFile(source("palmas.json", "35017.zip")) as src,
        src.open(
            next(k for k in src.namelist() if k.endswith(".buildingpart.gml"))
        ) as f,
    ):
        for line in f:
            if b"<gml:Surface " in line:
                assert b"EPSG::32628" in line
                outline = None
                holes = []
                exterior = False
            elif b"<gml:exterior>" in line:
                exterior = True
            elif b"<gml:posList " in line:
                coords = line.split(b">")[1].split(b"<")[0]
                if exterior:
                    exterior = False
                    x0, y0 = coords.split(maxsplit=2)[:2]
                    if abs(float(x0) - east) > 245 or abs(float(y0) - north) > 245:
                        continue
                elif outline is None:
                    continue
                xy = np.fromstring(coords, sep=" ").reshape(-1, 2)
                x, y = tr(*xy.T)
                dm = np.column_stack(((x - 410000) * 10, (3120000 - y) * 10)).round()
                if outline is None:
                    outline = dm
                else:
                    holes.append(dm)
            elif b":numberOfFloorsAboveGround>" in line and outline is not None:
                levels = int(re.search(rb">(\d+)<", line)[1])
                poly = sh.Polygon(outline)
                if levels and poly.is_valid and poly.area > 1100:
                    p = (
                        np.asarray(poly.simplify(3).exterior.coords, dtype=int)[:-1]
                        .flatten()
                        .tolist()
                    )
                    yield (
                        (levels * 31, *p),
                        sh.Polygon(
                            outline / 10 - anchor, [h / 10 - anchor for h in holes]
                        ),
                    )


def verify(poly):
    def read(key):
        return gzip.decompress(Path("public/world", key + ".bin").read_bytes())

    positions = (
        np.frombuffer(read("positions"), dtype="<i4").reshape(-1, 2) / 10 - centre
    )
    edges = np.frombuffer(read("edges"), dtype="<u4").reshape(-1, 3)
    roads = json.loads(read("network"))["roads"]
    near = edges[np.linalg.norm(positions[edges[:, 0]], axis=1) < 320]

    def width(row):
        lanes = row[5] or (
            (2 if row[3] <= 1 else 1) if row[4] else (1 if row[3] == 8 else 2)
        )
        return 0.2 + min(
            16,
            max(
                1.3,
                (row[6] or lanes * (35 if row[3] < 4 else 39 if row[3] == 8 else 31.2))
                / 20,
            ),
        )

    lines = sh.linestrings(positions[near[:, :2]])
    widths = np.array([width(roads[i]) for i in near[:, 2]])
    osm = []
    for tile in Path("public/world/tiles").glob("*.bin"):
        for r in json.loads(gzip.decompress(tile.read_bytes())):
            if len(r) < 7:
                continue
            p = np.array(r[1:]).reshape(-1, 2) / 10 - centre
            if np.min(np.linalg.norm(p, axis=1)) < 270:
                osm.append(sh.Polygon(p))
    for _, p in poly:
        gaps = sh.distance(lines, p) - widths
        assert min(gaps) > 4 and min(sh.distance(osm, p)) > 100


def contrasts(img):
    # Compact dark objects with a local contrast, not a feature classifier.
    light = img.rgb.mean(axis=0)
    peaks = (light < 86) & (light < nd.uniform_filter(light, 30) - 23)
    a, _ = nd.label(peaks, np.ones((3, 3)))
    pts = []
    for j, (v, u) in enumerate(nd.find_objects(a), 1):
        if max(v.stop - v.start, u.stop - u.start) > 21 or (a[v, u] == j).sum() < 10:
            continue
        p = img.corner + ((u.start + u.stop) + 1j * (v.start + v.stop)) * 0.0625
        pts.append([p.real - centre[0], p.imag - centre[1]])
    return np.array(pts)


def matches(images):
    x, y, z = map(contrasts, images)
    out = []
    for p in x[(cKDTree(y).query(x)[0] < 1.8) | (cKDTree(z).query(x)[0] < 1.8)]:
        if np.linalg.norm(p) > 116 or any(np.linalg.norm(p - q) < 3.15 for q in out):
            continue
        out.append(p)
    return np.array(out).round(2)


def levels(p, images):
    # Common grid of pixel centres subsampled every half metre, eroded to
    # reduce the influence of parapets, registration and adjacent surfaces.
    x, z, X, Z = p.bounds
    v, u = np.mgrid[z:Z:0.5, x:X:0.5]
    coords = (u + 1j * v + complex(*centre) - images[0].corner) * 8
    mask = (
        sh.contains_xy(p.buffer(-1.35), u, v)
        & (coords.real >= 0)
        & (coords.real < 1920)
        & (coords.imag >= 0)
        & (coords.imag < 1920)
    )
    sample = coords[mask]
    if len(sample) < 32:
        return []
    return [
        int(
            np.median(
                img.rgb[:, sample.imag.astype(int), sample.real.astype(int)].mean(0)
            ).round()
        )
        for img in images
    ]


def survey():
    origin = sh.Point(0, 0)
    parts = list(bars())
    old = {tuple(raw) for raw, p in parts}
    gml = dict(exact())
    infill = []
    for raw, p in list(gml.items()):
        if raw in old or p.distance(origin) > 76:
            continue
        # The long six-storey wing exceeded the city importer's vertex budget.
        # Retain short edges on the small parts. Group the many sub-metre
        # segments of the continuous curved facade into longer chords.
        p = sh.remove_repeated_points(p)
        outline = p.simplify(0.14).exterior if p.area > 1000 else p.exterior
        coords = np.asarray(outline.coords)[:-1]
        row = [raw[0], *np.rint((coords + centre) * 10).astype(int).flatten().tolist()]
        gml[tuple(row)] = p
        infill.append((row, sh.Polygon(outline, p.interiors)))
    assert len(infill) == 9
    verify(infill)
    parts.extend(infill)
    # Count the ground floor only once, below each of the seven light wells.
    for i, (r, p) in enumerate(parts):
        if p.distance(origin) <= 76:
            parts[i] = (r, sh.Polygon(p.exterior, gml[tuple(r)].interiors))
    segura = json.loads(Path("core/segura.json").read_text())
    neighbours = parts + [
        (r, sh.Polygon(np.array(r[1:]).reshape(-1, 2) / 10 - centre))
        for r in segura["infill"]
    ]
    images = [Survey("vilela" + s + ".jpg", 0.125) for s in ("", "21", "18")]
    assert all(img.corner == images[0].corner for img in images)
    spots = matches(images)
    tree = sh.STRtree([p for r, p in neighbours])
    blocks = []
    for idx, (row, p) in enumerate(parts):
        if p.distance(origin) > 76:
            continue
        exact_part = gml[tuple(row)]
        assert p.is_valid and p.exterior.is_ccw, row[:5]
        delta = p.symmetric_difference(exact_part).area / p.area
        assert delta < 0.02, (row[:5], delta)
        edges = []
        coords = np.array(p.exterior.coords)
        for a, b in zip(coords, coords[1:]):
            d = b - a
            w = np.linalg.norm(d)
            assert w > 0.09
            normal = np.array([d[1], -d[0]]) / w
            n = max(1, round(w / 3.18))
            # Sample each bay separately. Long walls can adjoin several parts of different heights.
            u = (np.arange(n)[:, None] + np.array([0.15, 0.33, 0.5, 0.67, 0.85])) / n
            sites = a + u.reshape(-1, 1) * d + 0.32 * normal
            heights = np.zeros(n * 5, dtype=int)
            for at, k in tree.query(sh.points(sites), predicate="within").T:
                if k != idx:
                    heights[at] = max(heights[at], neighbours[k][0][0] // 31)
            edges.append(np.sort(heights.reshape(n, 5))[:, 3].tolist())
        q = p.representative_point()
        caps = (
            spots[sh.contains(p.buffer(-1.4), sh.points(spots))]
            if row[0] >= 124
            else np.empty((0, 2))
        )
        holes = []
        for h in p.interiors:
            court = sh.Polygon(h)
            assert any(
                r[0] == 31 and shape.intersection(court).area > court.area * 0.98
                for r, shape in neighbours
            )
            holes.append(
                np.rint((np.asarray(h.coords)[:-1] + centre) * 10)
                .astype(int)
                .flatten()
                .tolist()
            )
        if row == segura["high"]:
            assert holes == segura["wells"]
        blocks.append(
            dict(
                key=row[:5],
                wells=holes,
                floors=row[0] // 31,
                zone=int(q.x > 0) + 2 * int(q.y > 0),
                area=round(exact_part.area, 2),
                delta=round(delta, 5),
                edges=edges,
                light=levels(p, images),
                spots=caps.tolist(),
            )
        )
    assert sum(len(b["wells"]) for b in blocks) == 7
    assert len(blocks) == len({tuple(b["key"]) for b in blocks})
    data = dict(infill=[row for row, p in infill], blocks=blocks)
    print(
        len(blocks),
        len(infill),
        sum(len(b["edges"]) for b in blocks),
        sum(len(b["spots"]) for b in blocks),
        sum(bool(b["light"]) for b in blocks),
        max(b["delta"] for b in blocks),
    )
    output = Path("core/vilela.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        if output.read_text() != text:
            raise ValueError(f"{output} no coincide con la medición")
    else:
        output.write_text(text)


if __name__ == "__main__":
    survey()
