"""Conservative migration of directed edges and offline copies of reports."""

import argparse
import copy
import gzip
import json
import struct
from collections import defaultdict
from pathlib import Path
from review import contents


class Graph:
    def __init__(self, path):
        meta = json.loads((path / "manifest.json").read_text())
        self.stamp = meta["stamp"]

        def read(name):
            return contents(path, name, meta["files"][name])

        network = json.loads(read("network.gz"))
        self.points = list(struct.iter_unpack("<ii", read("positions.gz")))
        self.edges = [None, *struct.iter_unpack("<III", read("edges.gz"))]
        self.ways = network["roads"]
        self.turns = defaultdict(list)
        for a, via, b, rule in network["turns"]:
            self.turns[via].append((a, b, rule))

    def directed(self, i):
        if type(i) is not int or not 0 < abs(i) < len(self.edges):
            raise ValueError(f"Tramo desconocido {i}")
        a, b, j = self.edges[abs(i)]
        return (a, b, self.ways[j]) if i > 0 else (b, a, self.ways[j])

    def valid(self, i):
        w = self.directed(i)[2]
        return not (i < 0 and w[4]) and not any("conditional" in k for k in w[12])

    def key(self, i):
        a, b, w = self.directed(i)
        return w[0], self.points[a], self.points[b], w[8], w[13]

    def transition(self, i, j):
        _, v, a = self.directed(i)
        u, _, b = self.directed(j)
        if i == -j or v != u:
            return False
        for source, target, kind in self.turns[v]:
            if source != a[0]:
                continue
            if kind.startswith("only_"):
                if target != b[0]:
                    return False
            elif target == b[0] and not (source == target and kind == "no_u_turn"):
                return False
        return True

    def directions(self):
        for i in range(1, len(self.edges)):
            for d in (i, -i):
                if self.valid(d):
                    yield d


class Migration:
    def __init__(self, old, new):
        self.old = old
        self.new = new
        lookup = {}
        for i in new.directions():
            key = new.key(i)
            # Never resolve coincident candidates according to insertion order.
            lookup[key] = i if key not in lookup else None
        self.ids = {i: lookup.get(old.key(i)) for i in old.directions()}

    def mapping(self):
        changed = [[a, b] for a, b in self.ids.items() if b is not None and a != b]
        pending = [i for i, v in self.ids.items() if v is None]
        return dict(
            previous=self.old.stamp,
            candidate=self.new.stamp,
            total=len(self.ids),
            unchanged=len(self.ids) - len(changed) - len(pending),
            changed=changed,
            pending=pending,
        )

    def convert(self, i):
        n = self.ids.get(i)
        if n is None:
            raise ValueError(f"Revisar manualmente el tramo {i}")
        return n

    def location(self, p):
        if p is None:
            return
        if not (0 <= p["t"] <= 1):
            raise ValueError("Posición fuera del segmento")
        p["edge"] = self.convert(p["edge"])

    def settings(self, config):
        for loc in config.get("favorites", []):
            self.location(loc)
        self.location(config.get("last"))

    def copy_report(self, source):
        if source.get("migratedTo", source["version"].split("/")[0]) != self.old.stamp:
            raise ValueError("Versión de origen distinta")
        r = copy.deepcopy(source)
        self.location(r["start"])
        self.settings(r["config"])
        r["route"] = [self.convert(i) for i in r["route"]]
        for a, b in zip(r["route"], r["route"][1:]):
            if not self.new.transition(a, b):
                raise ValueError(f"Giro incompatible {a} a {b}")
        for event in r["events"]:
            event["edge"] = self.convert(event["edge"])
            for frame in event["frames"]:
                if frame.get("controls"):
                    frame["controls"]["edge"] = self.convert(frame["controls"]["edge"])
                for actor in frame["actors"]:
                    if "edge" in actor:
                        actor["edge"] = self.convert(actor["edge"])
        # Scores, source map/replay provenance and saved field notes stay intact.
        r["migratedTo"] = self.new.stamp
        return r


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("old", type=Path)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    migration = Migration(Graph(args.old), Graph(args.candidate))
    summary = migration.mapping()
    print(
        "Sentidos",
        summary["total"],
        "sin cambios",
        summary["unchanged"],
        "reasignados",
        len(summary["changed"]),
        "pendientes",
        len(summary["pending"]),
    )
    if args.report:
        data = json.loads(args.report.read_text())
        result = migration.copy_report(data)
        payload = json.dumps(result, ensure_ascii=False, indent=2).encode()
    else:
        payload = gzip.compress(
            json.dumps(summary, separators=(",", ":")).encode(), mtime=0
        )
    # Validation must complete before creating anything. No existing output is replaced.
    with args.output.open("xb") as f:
        f.write(payload)


if __name__ == "__main__":
    main()
