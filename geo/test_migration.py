"""Small artificial graphs exercise migration without relying on a download."""

import gzip
import json
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
import unittest

from delta import make_delta, apply_delta, manifest, digest
from migration import Graph, Migration


def pack(root, stamp, raw):
    root.mkdir()
    hashes = {}
    for name, value in raw.items():
        dest = root / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(value)
        hashes[name] = digest(value)
    (root / "manifest.json").write_text(
        json.dumps(dict(stamp=stamp, schema=1, files=hashes))
    )


def graph(root, stamp, edges, oneway=False, blocked=False):
    roads = [
        [i, "", "", "", int(oneway), 2, 0, 30, 0, 0, 0, 0, {}, "yes"]
        for i in [125, 240]
    ]
    turns = [[125, 1, 240, "no_left_turn"]] if blocked else []
    pack(
        root,
        stamp,
        {
            "edges.gz": gzip.compress(
                b"".join(struct.pack("<III", *row) for row in edges)
            ),
            "positions.gz": gzip.compress(struct.pack("<iiiiii", 0, 0, 15, 0, 15, 13)),
            "network.gz": gzip.compress(
                json.dumps(dict(roads=roads, turns=turns)).encode()
            ),
        },
    )
    return Graph(root)


class MigrationTests(unittest.TestCase):
    def test_reverse_direction_and_history(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            old = graph(root / "a", "old", [(0, 1, 0), (1, 2, 1)])
            new = graph(root / "b", "new", [(2, 1, 1), (0, 1, 0)])
            source = dict(
                version="old/terrain",
                start=dict(edge=1, t=0.43),
                route=[1, 2],
                config=dict(
                    favorites=[dict(edge=-2, t=0.21)], last=dict(edge=2, t=0.5)
                ),
                events=[
                    dict(
                        edge=2,
                        grade="L",
                        frames=[dict(actors=[dict(edge=-1)], controls=dict(edge=2))],
                    )
                ],
            )
            result = Migration(old, new).copy_report(source)
            self.assertEqual(source["route"], [1, 2])
            self.assertEqual(result["route"], [2, -1])
            self.assertEqual(result["config"]["favorites"], [dict(edge=1, t=0.21)])
            self.assertEqual(result["config"]["last"]["edge"], -1)
            self.assertEqual(result["events"][0]["frames"][0]["actors"][0]["edge"], -2)
            self.assertEqual(result["events"][0]["frames"][0]["controls"]["edge"], -1)
            self.assertEqual(result["events"][0]["grade"], "L")
            back = Migration(new, old).copy_report(result)
            del back["migratedTo"]
            self.assertEqual(back, source)
            with self.assertRaises(ValueError):
                Migration(old, new).copy_report(result)
            for i, (oneway, blocked) in enumerate([(True, False), (False, True)]):
                changed = graph(
                    root / str(i), "c", [(2, 1, 1), (0, 1, 0)], oneway, blocked
                )
                with self.assertRaises(ValueError):
                    Migration(old, changed).copy_report(source)
            dup = graph(root / "dup", "d", [(0, 1, 0), (0, 1, 0)])
            with self.assertRaises(ValueError):
                Migration(old, dup).convert(1)

    def test_sector_patch_and_rollback(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            a, b, patch, c, d = [
                root / name for name in ("a", "b", "patch.zip", "c", "d")
            ]
            old = gzip.compress(b"same", mtime=1)
            pack(
                a,
                "old",
                {
                    "tiles/12_10.gz": old,
                    "tiles/12_11.gz": gzip.compress(b"removed"),
                    "relief.png": b"old",
                },
            )
            pack(
                b,
                "new",
                {
                    "tiles/12_10.gz": gzip.compress(b"same", mtime=2),
                    "tiles/12_12.gz": gzip.compress(b"added"),
                    "relief.png": b"new",
                },
            )
            info = make_delta(a, b, patch)
            self.assertEqual(info["changed"], 3)
            self.assertEqual(info["packagingOnly"], 1)
            apply_delta(a, patch, c)
            self.assertEqual((c / "tiles/12_10.gz").read_bytes(), old)
            self.assertFalse((c / "tiles/12_11.gz").exists())
            self.assertEqual((c / "relief.png").read_bytes(), b"new")
            with self.assertRaises(FileExistsError):
                apply_delta(a, patch, c)
            with self.assertRaises(ValueError):
                apply_delta(c, patch, d)
            apply_delta(c, patch, d, True)
            self.assertEqual(manifest(a), manifest(d))
            for key in manifest(a)["files"]:
                self.assertEqual((a / key).read_bytes(), (d / key).read_bytes())
            (a / "tiles/12_10.gz").write_bytes(b"corrupt")
            with self.assertRaises(ValueError):
                apply_delta(a, patch, root / "bad")
            self.assertFalse((root / "bad").exists())
