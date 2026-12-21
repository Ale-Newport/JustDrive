"""Compara dos paquetes, sin publicar ni modificar el anterior."""

import gzip
import hashlib
import json
import struct
import sys
from pathlib import Path
from collections import defaultdict


def contents(root, name, expected):
    path = root / name
    if not path.is_file():
        path = path.with_suffix(".bin")
    payload = path.read_bytes()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise ValueError(f"Integridad incorrecta: {name}")
    return gzip.decompress(payload) if name.endswith(".gz") else payload


def package(root):
    manifest = json.loads((root / "manifest.json").read_text())

    def data(name):
        return contents(root, name, manifest["files"][name])

    # gzip OS header and compressor versions can differ between hosts.
    manifest["contentHashes"] = {
        k: hashlib.sha256(data(k)).hexdigest() for k in manifest["files"]
    }
    db = json.loads(data("network.gz"))
    points = list(struct.iter_unpack("<ii", data("positions.gz")))
    roads = db["roads"]
    geom = defaultdict(list)
    for a, b, r in struct.iter_unpack("<III", data("edges.gz")):
        if a == b or points[a] == points[b]:
            raise ValueError("Segmento degenerado")
        geom[roads[r][0]].extend([points[a], points[b]])
    if len(manifest["municipalities"]) != 21:
        raise ValueError("Revisar límites")
    ways = {
        r[0]: dict(
            name=r[1],
            ref=r[2],
            kind=r[3],
            oneway=r[4],
            lanes=r[5],
            width=r[6],
            speed=r[7],
            structure=r[8],
            circle=r[9],
            other=r[12],
            access=r[13],
            date=r[14],
            geometry=hashlib.sha256(str(geom[r[0]]).encode()).hexdigest(),
        )
        for r in roads
    }
    signs = {
        r[1]: dict(
            place=points[r[0]],
            kind=r[2],
            sign=r[3],
            direction=r[4],
            date=r[5],
            crossing=r[6],
        )
        for r in db["controls"]
    }
    turns = {(a, *points[node], b): kind for a, node, b, kind in db["turns"]}
    return manifest, ways, signs, turns


def changes(a, b):
    return {
        "added": sorted(b.keys() - a.keys()),
        "removed": sorted(a.keys() - b.keys()),
        "modified": [
            {"id": k, "before": a[k], "after": b[k]}
            for k in sorted(a.keys() & b.keys())
            if a[k] != b[k]
        ],
    }


def compare(old, new):
    a, w, s, t = package(old)
    b, W, S, T = package(new)
    return dict(
        status="pendiente",
        previous=a["stamp"],
        candidate=b["stamp"],
        roads=changes(w, W),
        controls=changes(s, S),
        turns=changes(t, T),
        files=changes(a["contentHashes"], b["contentHashes"]),
        packagingOnly=sum(
            a["files"][k] != b["files"][k]
            and a["contentHashes"][k] == b["contentHashes"][k]
            for k in a["files"].keys() & b["files"].keys()
        ),
    )


if __name__ == "__main__":
    print(
        json.dumps(
            compare(Path(sys.argv[1]), Path(sys.argv[2])), ensure_ascii=False, indent=2
        )
    )
