"""Reversible sector distribution between two reviewed island packages."""

import argparse
import gzip
import hashlib
import json
import re
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo


def digest(payload):
    return hashlib.sha256(payload).hexdigest()


def encode(meta):
    return (
        json.dumps(meta, sort_keys=True, ensure_ascii=False, indent=2) + "\n"
    ).encode()


def check_names(meta):
    for name in meta["files"]:
        if not re.fullmatch(
            r"(?:(?:edges|network|height|positions|tiles/\d+_\d+)\.gz|relief\.png)",
            name,
        ):
            raise ValueError(f"Archivo de mapa inesperado {name}")


def manifest(root):
    meta = json.loads((root / "manifest.json").read_bytes())
    check_names(meta)
    return meta


def payload(root, key, expected):
    path = root / key
    if not path.is_file() and key.endswith(".gz"):
        path = path.with_suffix(".bin")
    data = path.read_bytes()
    if digest(data) != expected:
        raise ValueError(f"Huella incorrecta en {key}")
    return data


def make_delta(old, new, output):
    before = manifest(old)
    candidate = manifest(new)
    if before["schema"] != candidate["schema"]:
        raise ValueError("Requiere migración de esquema")
    after = deepcopy(candidate)
    members = {}
    packaging = 0
    for name in sorted(before["files"].keys() | candidate["files"].keys()):
        src = before["files"].get(name)
        dst = candidate["files"].get(name)
        a = payload(old, name, src) if src else None
        b = payload(new, name, dst) if dst else None
        if a == b:
            continue
        if (
            a
            and b
            and name.endswith(".gz")
            and gzip.decompress(a) == gzip.decompress(b)
        ):
            after["files"][name] = src
            packaging += 1
            continue
        if a is not None:
            members["before/" + name] = a
        if b is not None:
            members["after/" + name] = b
    with ZipFile(output, "x") as archive:
        for folder, meta in [("before", before), ("after", after)]:
            archive.writestr(ZipInfo(folder + "/manifest.json"), encode(meta))
        for name, data in members.items():
            archive.writestr(ZipInfo(name), data)
    return {
        "changed": len({k.split("/", 1)[1] for k in members}),
        "packagingOnly": packaging,
        "sha256": digest(output.read_bytes()),
    }


def apply_delta(root, patch, dest, reverse=False):
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(dest)
    source, target = ("after", "before") if reverse else ("before", "after")
    current = manifest(root)
    with ZipFile(patch) as archive:
        if current != json.loads(archive.read(source + "/manifest.json")):
            raise ValueError("Este parche no corresponde al mapa instalado")
        future = json.loads(archive.read(target + "/manifest.json"))
        check_names(future)
        if current["schema"] != future["schema"]:
            raise ValueError("Esquema incompatible")
        # No extractall. Only the approved filenames from the target are created.
        with TemporaryDirectory(dir=dest.parent) as tmp:
            stage = Path(tmp) / "world"
            stage.mkdir()
            for name, expected in future["files"].items():
                if current["files"].get(name) == expected:
                    data = payload(root, name, expected)
                else:
                    data = archive.read(target + "/" + name)
                    if digest(data) != expected:
                        raise ValueError(f"Contenido inválido en {name}")
                file = stage / name
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_bytes(data)
            (stage / "manifest.json").write_bytes(encode(future))
            stage.rename(dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("build", "apply", "rollback"))
    parser.add_argument("base", type=Path)
    parser.add_argument("other", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.action == "build":
        print(json.dumps(make_delta(args.base, args.other, args.output)))
    else:
        apply_delta(args.base, args.other, args.output, args.action == "rollback")
