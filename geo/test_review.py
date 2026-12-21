import unittest
from observations import propose


class Bearings(unittest.TestCase):
    def test_intersection(self):
        r = dict(
            lon=-15.45,
            lat=28.1,
            source="test",
            authorized=True,
            date="2000-01-01",
            object=1,
            code="R-2",
            bearing_grid_deg=90,
        )
        s = dict(r, lon=-15.4499, lat=28.0999, bearing_grid_deg=0)
        self.assertEqual(len(propose([r, s])), 1)
        self.assertFalse(propose([r, r]))
        self.assertFalse(propose([r, dict(s, bearing_grid_deg=180)]))
        with self.assertRaises(ValueError):
            propose([dict(r, authorized=False)])


class Package(unittest.TestCase):
    def test_content_and_integrity(self):
        import gzip
        import hashlib
        import tempfile
        from pathlib import Path
        from review import contents

        with tempfile.TemporaryDirectory() as root:
            a = Path(root) / "a.gz"
            b = Path(root) / "b.bin"
            a.write_bytes(gzip.compress(b"road", 1, mtime=0))
            b.write_bytes(gzip.compress(b"road", 9, mtime=1))

            def digest(f):
                return hashlib.sha256(f.read_bytes()).hexdigest()

            self.assertNotEqual(digest(a), digest(b))
            self.assertEqual(
                contents(a.parent, "a.gz", digest(a)),
                contents(b.parent, "b.gz", digest(b)),
            )
            with self.assertRaises(ValueError):
                contents(b.parent, "b.gz", digest(a))
