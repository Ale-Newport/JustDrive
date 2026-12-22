"""Reproject the park and measure periodic markings in the pinned Hoya orthoimage."""

import hashlib
import json
from pathlib import Path
import warnings

import numpy as np
import osmium as osm
from pyproj import Transformer
import rasterio as rio
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks


def source(manifest, filename):
    path = Path(".cache", filename)
    expected = json.loads(Path("geo", manifest).read_text())[filename][1]
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Revisar la versión de {filename}")
    return path


# Station along the OSM road and positive offset to the driver's right (west).
north = 45831.3 + 11304.9j
south = 45790.7 + 11514j
axis = (south - north) / abs(south - north)


def measure():
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(source("palmas.json", "hoya.jpg")) as img:
            # GetMap, EPSG:4083, 455735 3108420 455900 3108750.
            assert img.shape == (1500, 750)
            gray = img.read().mean(axis=0)

    def sample(station, offset):
        pt = north + axis * (station[:, None] + 1j * offset)
        return map_coordinates(
            gray,
            [(pt.imag - 11250) / 0.22 - 0.5, (pt.real - 45735) / 0.22 - 0.5],
            order=1,
        )

    d = np.arange(2030, 2141) / 10
    q = np.arange(-27, 28) / 5
    pixels = sample(d, q)
    bright = np.flatnonzero((pixels > 143).sum(axis=1) >= 10)
    runs = np.split(bright, np.flatnonzero(np.diff(bright) > 1) + 1)
    rows = max(runs, key=len)
    peaks = find_peaks(
        pixels[rows].mean(axis=0), height=140, prominence=45, distance=4
    )[0]
    if len(peaks) < 6 or not 34 < len(rows) < 45:
        raise ValueError("Revisar el paso de peatones en la ortofoto")
    stripes = q[peaks]
    # Two independent profiles on either side of the central ramp.
    u = np.arange(1604, 1681, 2) / 10
    flights = []
    for side in [21, 33]:
        profile = sample(u, np.arange(side, side + 7, 0.2)).mean(axis=1)
        flights.append(u[find_peaks(profile, prominence=20, distance=3)[0]])
    if len(flights[0]) != 9 or not np.allclose(*flights, atol=0.21):
        raise ValueError("Revisar los perfiles de las bandas de la plaza")
    return {
        "crossing": {
            "from": d[rows[0]],
            "to": d[rows[-1]],
            "visible": stripes.tolist(),
            "pitch": round(float(np.median(np.diff(stripes))), 2),
        },
        "bands": np.mean(flights, axis=0).round(1).tolist(),
    }


def extract():
    names = {
        31508227: "park",
        158811022: "lake",
        583834049: "pond",
        583836328: "running",
        583836320: "cafe",
        583836321: "terrace",
        583836322: "east",
        583836323: "west",
        583834050: "hutA",
        583834051: "hutB",
        830862205: "sport",
        583836324: "multi",
        583836325: "green",
        583836319: "playground",
        158811037: "avenue",
        583836331: "gym",
        510315277: "turf",
        510315278: "red",
        583836317: "landing",
        583836318: "fitness",
        583836329: "palms",
        583836330: "square",
        583836332: "track",
    }
    transform = Transformer.from_crs(4326, 4083, always_xy=True).transform
    result = {}
    for way in (
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.WAY | osm.osm.NODE
        )
        .with_locations()
        .with_filter(osm.filter.IdFilter(list(names)))
    ):
        if not way.is_way() or way.id not in names:
            continue
        coords = []
        for n in way.nodes:
            x, y = transform(n.lon, n.lat)
            pt = (complex(x - 410000, 3120000 - y) - north) / axis
            coords.append([round(pt.real, 2), round(pt.imag, 2)])
        if way.is_closed() and names[way.id] not in ("running", "track"):
            coords.pop()
        result[names[way.id]] = {"id": way.id, "points": coords}
    if set(result) != set(names.values()):
        raise ValueError("Faltan elementos de Juan Pablo II")
    return result


if __name__ == "__main__":
    data = measure()
    print(data)
    data.update(extract())
    Path("core/parque.json").write_text(json.dumps(data, sort_keys=True) + "\n")
