"""Two pedestrian crossings and the slip from Virgen del Pilar to Profesor Reina."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import map_coordinates
import osmium as osm
from pyproj import Transformer
from central_walk import Survey
from parque import source
from pilar import anchor
from pilar_west import bands

north = 480987686
south = 12048176780
slip = 12048176783
give = 13591443814
merge = 480987929
corner = -265.48 - 188.60j
angle = -0.606


def controls():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    observations = {
        north: "crossing",
        south: "crossing",
        slip: "stop",
        give: "give_way",
        merge: "stop",
    }
    ways = {
        1300774483: slip,
        1300774484: give,
        1300774485: merge,
        1300774486: north,
        40014592: south,
    }
    points = {}
    checked = []
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter(list(observations) + list(ways))
    ):
        if o.is_node() and o.id in observations:
            assert o.tags["highway"] == observations[o.id]
            if observations[o.id] != "crossing":
                assert o.tags["direction"] == "forward"
            x, y = tr(o.lon, o.lat)
            points[o.id] = [round(x - 456365.48, 3), round(3109871.40 - y, 3)]
        if o.is_way() and o.id in ways:
            assert ways[o.id] in [n.ref for n in o.nodes]
            if o.id == 1300774483:
                assert o.tags["oneway"] == "yes"
            checked.append(o.id)
    assert set(checked) == set(ways) and set(points) == set(observations)
    return points


def stripes(a, point, unit):
    # Resample both crossings at 10 cm with the horizontal coordinate
    # along each street. Measure the bright core on a central 2.9 m slice.
    grid = point + unit * (
        np.arange(-65, 66)[None, :] * 0.1 + 1j * np.arange(-84, 85)[:, None] * 0.1
    )
    b = map_coordinates(
        a,
        [((grid - corner).imag) * 10 - 0.5, ((grid - corner).real) * 10 - 0.5],
        order=1,
    )
    found = []
    for lo, hi in bands(np.median(b[:, 50:79], axis=1), -8.45, 145):
        if lo <= -6 or hi >= 6.1 or not 0.3 < hi - lo < 0.99:
            continue
        k = round(84 + (lo + hi) * 5)
        extent = next(
            (
                [x, y]
                for x, y in bands(np.median(b[k - 1 : k + 2], axis=0), -6.55, 145)
                if x <= -0.25 and y >= 0.15 and 3.5 < y - x < 4.7
            ),
            None,
        )
        found.append([round((lo + hi) * 0.5, 2), round(hi - lo, 2), extent])
    if len(found) < 3:
        return None
    assert len(found) == 12 and max(abs(np.diff([r[0] for r in found]) - 1)) < 0.2
    ends = np.array([r[2] for r in found if r[2] is not None])
    assert len(ends) >= 8
    return dict(extent=np.median(ends, axis=0).round(3).tolist(), bands=found)


def flight(suffix):
    img = Survey("pablo-rada" + suffix + ".jpg", 0.1)
    assert abs(img.corner - anchor - corner) < 1e-5
    a = img.rgb.mean(0)

    def bar(top, bottom, target):
        return next(
            (x, y)
            for x, y in bands(np.median(a[top:bottom], axis=0), corner.real, 134)
            if x < target < y
        )

    stop = next(
        (
            (x, y)
            for x, y in bands(np.median(a[:, 636:662], axis=1), corner.imag, 139)
            if 7 < x < 11 and 0.25 < y - x < 0.9
        ),
        None,
    )
    yield_bar = next(
        (
            (x, y)
            for x, y in bands(np.median(a[1802:1808], axis=0), corner.real, 144)
            if -184 < x < -175 and 0.29 < y - x < 0.8 and (x < -182 or x > -178)
        ),
        None,
    )
    return dict(
        pilar=stripes(a, -227.88 - 8.72j, 1),
        reina=stripes(a, -223.18 + 30.10j, np.exp(1j * angle)),
        west=bar(1815, 1849, -231.28),
        east=bar(1761, 1794, -224.19),
        stop=stop,
        priority=yield_bar,
    )


def measure():
    flights = [flight(tag) for tag in ("", "21", "18")]
    assert all(f["pilar"] for f in flights)
    assert flights[0]["reina"] and flights[0]["stop"] and flights[0]["priority"]
    return dict(
        north=north,
        south=south,
        slip=slip,
        give=give,
        merge=merge,
        points=controls(),
        angle=angle,
        flights=flights,
    )


if __name__ == "__main__":
    path = Path("core/profesor-reina.json")
    data = measure()
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    for f in data["flights"]:
        print({k: v.get("extent") if isinstance(v, dict) else v for k, v in f.items()})
