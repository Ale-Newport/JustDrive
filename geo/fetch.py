"""Descarga la versión fijada o prepara un candidato sin tocar el mapa en uso."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

src = Path(".cache")
src.mkdir(exist_ok=True)
for name, (url, checksum) in json.loads(Path("geo/sources.json").read_text()).items():
    f = src / name
    if name.endswith(".pbf") and "--latest" in sys.argv:
        url = "https://download.geofabrik.de/africa/canary-islands-latest.osm.pbf"
        checksum = None
    if (
        checksum
        and f.exists()
        and hashlib.sha256(f.read_bytes()).hexdigest() == checksum
    ):
        continue
    tmp = f.with_suffix(".part")
    subprocess.run(
        [
            "curl",
            "-fLsS",
            "--retry",
            "3",
            "-w",
            "%{url_effective}\n",
            url,
            "-o",
            str(tmp),
        ],
        check=True,
    )
    actual = hashlib.sha256(tmp.read_bytes()).hexdigest()
    if checksum and actual != checksum:
        raise ValueError(f"Integridad incorrecta {name}")
    print(name, actual)
    tmp.replace(f)
