"""Rebuild the V53 Web pack segments after applying bojen-bestzeit.patch to its source.

With Godot 4.7.2, run godot --headless --path SOURCE --export-pack Web web.pck
then python scripts/dino-v53/build-buoy-update.py web.pck. The original, deployed
V53 asset manifest supplies the voices, saves and all resources besides this script.
"""
from pathlib import Path
import hashlib
import json
import struct
import sys

SITE = Path(__file__).resolve().parents[2] / "das-wehr"
ORIGINAL = "assets-3d04fa407c4de55d.js"
SCRIPT = "sami_signal_buoys.gdc"


def named_file(prefix, extension, content):
    path = SITE / (prefix + "-" + hashlib.sha256(content).hexdigest()[:16] + extension)
    path.write_bytes(content)
    return path.name


def locate(pack):
    if pack[:4] != b"GDPC" or struct.unpack_from("<5I", pack, 4) != (4, 4, 7, 2, 2):
        raise ValueError("Expected an unencrypted Godot 4.7.2 PCK v4")
    base, directory = struct.unpack_from("<QQ", pack, 24)
    row = directory + 4
    for _ in range(struct.unpack_from("<I", pack, directory)[0]):
        length = struct.unpack_from("<I", pack, row)[0]
        name = pack[row + 4:row + 4 + length].rstrip(b"\0").decode()
        row += 4 + length
        offset, size = struct.unpack_from("<QQ", pack, row)
        if name == SCRIPT:
            content = pack[base + offset:base + offset + size]
            if hashlib.md5(content).digest() != pack[row + 16:row + 32]:
                raise ValueError("Corrupt buoy course resource")
            return content, base, directory, row - directory
        row += 36
    raise ValueError("Missing buoy script")


def main():
    manifest = json.loads((SITE / ORIGINAL).read_text().split(" = ", 1)[1].strip().rstrip(";"))
    definition = manifest["index.pck"]
    parts = definition["parts"]
    original = b"".join((SITE / part["name"]).read_bytes() for part in parts)
    previous, base, directory, row = locate(original)
    compiled, *_ = locate(Path(sys.argv[1]).read_bytes())
    if previous == compiled:
        raise ValueError("Apply bojen-bestzeit.patch before exporting")
    table = bytearray(original[directory:])
    struct.pack_into("<QQ", table, row, directory - base, len(compiled))
    table[row + 16:row + 32] = hashlib.md5(compiled).digest()
    padding = bytes(-(directory + len(compiled)) % 16)
    tail = compiled + padding + table
    header = bytearray(original[:40])
    struct.pack_into("<Q", header, 32, directory + len(compiled) + len(padding))
    # Keep every existing game chunk immutable. Only omit the superseded header and table.
    parts[0]["start"] = len(header)
    parts[-1]["end"] = parts[-1]["bytes"] - len(table)
    parts.insert(0, {"name": named_file("regatta-header", ".bin", header), "bytes": len(header)})
    parts.append({"name": named_file("regatta-course", ".bin", tail), "bytes": len(tail)})
    definition["size"] = directory + len(tail)
    code = "window.dinoAssets = " + json.dumps(manifest, separators=(",", ":")) + ";\n"
    print(named_file("assets", ".js", code.encode()))


if __name__ == "__main__":
    main()
