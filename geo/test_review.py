import unittest
from observations import propose
class Bearings(unittest.TestCase):
    def test_intersection(self):
        r=dict(lon=-15.45,lat=28.1,source='test',authorized=True,date='2000-01-01',object=1,code='R-2',bearing_grid_deg=90)
        s=dict(r,lon=-15.4499,lat=28.0999,bearing_grid_deg=0)
        self.assertEqual(len(propose([r,s])),1)
        self.assertFalse(propose([r,r]))
        self.assertFalse(propose([r,dict(s,bearing_grid_deg=180)]))
        with self.assertRaises(ValueError):propose([dict(r,authorized=False)])
