"""Locate raised devices on OSM ways, without inferring which roads have them."""

from pathlib import Path
import json
import warnings
import numpy as np
import rasterio as rio
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks
import osmium as osm
from pyproj import Transformer
from parque import source


def read_ortho(name):
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(source("north.json", name)) as img:
            return img.read().mean(axis=0)


def falla(devices):
    gray = read_ortho("falla.jpg")
    assert gray.shape == (1440, 1200)
    # Manual orientation from the two approaches. Check successive white stripes
    # inside the visible carriageway, excluding parked cars at either edge.
    for ref, yaw in [(370353877, 2.0), (370353879, 2.016)]:
        row = devices[ref]
        u = np.arange(-65, 66) / 10
        q = np.arange(-58, 59) / 10
        xy = (
            complex(row["x"] - 45870, row["z"] - 11960)
            + np.exp(1j * yaw) * (u[:, None] + 1j * q)
        ) * 4
        profile = map_coordinates(gray, [xy.imag - 0.5, xy.real - 0.5], order=1)
        bright = np.flatnonzero((profile[:, 24:-24] > 153).sum(axis=1) > 17)
        runs = np.split(bright, np.flatnonzero(np.diff(bright) > 1) + 1)
        rows = max(runs, key=len)
        peaks = find_peaks(
            profile[rows].mean(axis=0), height=136, prominence=32, distance=6
        )[0]
        if len(peaks) < 8 or not 49 <= len(rows) <= 58:
            raise ValueError(f"Revisar el paso {ref}")
        row["observed"] = {
            "yaw": yaw,
            "from": u[rows[0]],
            "to": u[rows[-1]],
            "stripes": q[peaks].tolist(),
        }


def extract():
    transform = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    for obj in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
    ).with_filter(osm.filter.KeyFilter("traffic_calming", "highway")):
        if obj.is_node():
            kind = obj.tags.get("traffic_calming")
            if kind not in ("hump", "bump", "table", "rumble_strip"):
                continue
            e, n = transform(obj.lon, obj.lat)
            if 410000 < e < 466000 and 3064000 < n < 3120000:
                nodes[obj.id] = dict(
                    id=obj.id,
                    x=round(e - 410000, 1),
                    z=round(3120000 - n, 1),
                    kind=kind,
                    crossing=obj.tags.get("highway") == "crossing",
                    ways=[],
                )
        elif obj.is_way() and "highway" in obj.tags:
            for vertex in obj.nodes:
                if vertex.ref in nodes:
                    nodes[vertex.ref]["ways"].append(obj.id)
    falla(nodes)
    return list(nodes.values())


if __name__ == "__main__":
    devices = extract()
    print(len(devices))
    Path("core/calming.json").write_text(json.dumps(devices) + "\n")
