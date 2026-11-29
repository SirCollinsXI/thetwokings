#!/usr/bin/env python3
"""Build a test-only copy of the active V53 PCK with three input trace points.

Requires Python 3 and zstandard (`python3 -m pip install zstandard`).
Usage: python3 scripts/diagnose-wehr-v53-input.py --output "$RUNNER_TEMP/v53-input-diagnostic"
The explicit output directory must be empty and outside this repository.
Playwright routes diagnostic-assets.js and the listed parts only in its test
context. No application file, production package, or source manifest is changed.
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import struct

import zstandard


REPO = Path(__file__).resolve().parents[1]
FIXTURE = Path(__file__).with_name("fixtures") / "wehr-gdscript-tokenizer-v101.json"
PINNED_SCRIPTS = {
    "mobile_hud.gdc": "f86dadb4254c6997d2a7fba79ddfa361cbcbf9ee820eec01326508e67ea29c36",
    "walker.gdc": "8211b6bee792f570eb39d1507e0de938d0d80b31350aa1ef954d489c3ba5141a",
}
PINNED_ENGINE = "1b0e53e05581b69f9c553b2e8a705d9acd0ba21ccab1109551381fbfb094d231"
# This function only reads the in-memory filesystem. It deliberately does not
# call sync(), write, rename, delete, or change the save/persistence lifecycle.
FS_TRACE = r'''globalThis.dinoFsSnapshot = function () {
    const snapshot = {
        syncing: GodotFS._syncing, persistent: !!GodotFS.is_persistent(),
        mountPoints: GodotFS._mount_points.slice(), files: [], errors: [], truncated: false
    };
    const visit = (path, depth) => {
        if (depth > 8 || snapshot.files.length >= 64) { snapshot.truncated = true; return; }
        try {
            const stat = FS.stat(path);
            const directory = FS.isDir(stat.mode);
            const entry = {path, directory, size: stat.size, mtime: stat.mtime.getTime()};
            snapshot.files.push(entry);
            if (directory) {
                for (const name of FS.readdir(path)) {
                    if (name !== '.' && name !== '..') visit(path + '/' + name, depth + 1);
                }
            } else if (/(?:^|\/)dino-expedition\.save(?:\.(?:new|bak))?$/.test(path)) {
                if (stat.size <= 8 * 1024 * 1024) entry.bytes = Array.from(FS.readFile(path));
                else entry.bytesOmitted = true;
            }
        } catch (error) {
            snapshot.errors.push({path, message: String(error)});
        }
    };
    visit('/userfs', 0);
    return snapshot;
};
'''
TRACE = {
    "mobile_hud.gdc": [(225, '; print ( "Godot DINO_TOUCH motion=" , motion , " pos=" , event . position , " index=" , event . index , " yaw=" , active_scene . player . rotation . y , " surface=" , surface . size , " viewport=" , get_viewport ( ) . get_visible_rect ( ) . size )')],
    "walker.gdc": [
        (55, '; print ( "Godot DINO_MOUSE device=" , event . device , " relative=" , event . relative , " frame=" , Engine . get_process_frames ( ) )'),
        (67, '; print ( "Godot DINO_WALKER motion=" , motion , " yaw=" , rotation . y , " frame=" , Engine . get_process_frames ( ) , " stack=" , get_stack ( ) )'),
    ],
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unpack_gdc(blob):
    require(blob[:8] == b"GDSCe\0\0\0", "Expected Godot tokenizer version 101")
    size = struct.unpack_from("<I", blob, 8)[0]
    raw = zstandard.ZstdDecompressor().decompress(blob[12:]) if size else blob[12:]
    require(not size or len(raw) == size, "GDC decompressed length mismatch")
    ni, nc, nl, nt = struct.unpack_from("<4I", raw)
    at, identifiers, constants = 16, [], []
    for _ in range(ni):
        n = struct.unpack_from("<I", raw, at)[0]
        at += 4
        identifiers.append(bytes(b ^ 0xB6 for b in raw[at:at + n * 4]).decode("utf-32-le"))
        at += n * 4
    for _ in range(nc):
        start = at
        tag = struct.unpack_from("<I", raw, at)[0]
        at += 4
        kind, wide = tag & 0xFFFF, bool(tag & 0x10000)
        if kind == 0:
            pass
        elif kind in (1, 2, 3):
            at += 8 if wide else 4
        elif kind in (4, 21):
            n = struct.unpack_from("<I", raw, at)[0]
            at += 4 + ((n + 3) & ~3)
        else:
            raise ValueError("Unsupported constant type: " + str(kind))
        constants.append(raw[start:at])
    lines = dict(struct.unpack_from("<II", raw, at + i * 8) for i in range(nl))
    at += nl * 8
    columns = dict(struct.unpack_from("<II", raw, at + i * 8) for i in range(nl))
    at += nl * 8
    tokens = []
    for _ in range(nt):
        n = 4 if raw[at] & 0x80 else 1
        tag = int.from_bytes(raw[at:at + n], "little")
        at += n
        line = struct.unpack_from("<I", raw, at)[0]
        at += 4
        tokens.append((tag, line))
    require(at == len(raw), "Unexpected trailing token data")
    return identifiers, constants, lines, columns, tokens


def pack_gdc(identifiers, constants, lines, columns, tokens):
    raw = bytearray(struct.pack("<4I", len(identifiers), len(constants), len(lines), len(tokens)))
    for name in identifiers:
        raw += struct.pack("<I", len(name))
        raw += bytes(b ^ 0xB6 for b in name.encode("utf-32-le"))
    for value in constants:
        raw += value
    for table in (lines, columns):
        for key, value in table.items():
            raw += struct.pack("<II", key, value)
    for tag, line in tokens:
        raw += struct.pack("<II", tag | 0x80, line)
    return b"GDSCe\0\0\0" + struct.pack("<I", len(raw)) + zstandard.ZstdCompressor(level=3).compress(raw)


def instrument(blob, line, expression, token_names):
    identifiers, constants, lines, columns, tokens = unpack_gdc(blob)
    inserted = []
    for match in re.finditer(r'"[^"\n]*"|[A-Za-z_][A-Za-z0-9_]*|[;(),.]', expression):
        word = match[0]
        if word.startswith('"'):
            value = word[1:-1].encode("utf-8")
            constants.append(struct.pack("<II", 4, len(value)) + value + b"\0" * (-len(value) % 4))
            tag = 3 | ((len(constants) - 1) << 8)
        elif re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", word):
            if word not in identifiers:
                identifiers.append(word)
            tag = 2 | (identifiers.index(word) << 8)
        else:
            tag = token_names.index(word)
        inserted.append((tag | 0x80, line))
    indices = [i for i, (_, actual) in enumerate(tokens) if actual == line]
    require(indices, "Expected trace statement line is missing")
    pos = max(indices) + 1
    tokens[pos:pos] = inserted
    lines = {k + len(inserted) if k >= pos else k: v for k, v in lines.items()}
    columns = {k + len(inserted) if k >= pos else k: v for k, v in columns.items()}
    return pack_gdc(identifiers, constants, lines, columns, tokens)


def build(output):
    output = output.resolve()
    require(not output.is_relative_to(REPO), "Diagnostic files must stay outside the repository")
    require(not output.exists() or (output.is_dir() and not any(output.iterdir())), "Output directory must be empty")
    fixture = json.loads(FIXTURE.read_text())
    require(fixture["tokenizer_version"] == 101, "Unexpected token fixture version")
    token_names = fixture["tokens"]
    spec = importlib.util.spec_from_file_location("wehr_assets", REPO / "scripts/check-wehr-v53-assets.py")
    assets = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(assets)
    directory = REPO / "das-wehr"
    launch_html = (directory / "index.html").read_text()
    manifest_name = re.search(r'src="(assets-[0-9a-f]+\.js)"', launch_html)[1]
    engine_name = re.search(r'src="(engine-[0-9a-f]+\.js)"', launch_html)[1]
    engine_bytes = (directory / engine_name).read_bytes()
    require(hashlib.sha256(engine_bytes).hexdigest() == PINNED_ENGINE, "Refusing to instrument an unreviewed engine")
    engine_text = engine_bytes.decode("utf-8")
    require(engine_text.count("var GodotOS={") == 1, "Unexpected engine diagnostic insertion point")
    diagnostic_engine = engine_text.replace("var GodotOS={", FS_TRACE + "var GodotOS={", 1)
    require(diagnostic_engine.replace(FS_TRACE, "", 1) == engine_text, "Original engine code changed")
    manifest = assets.read_manifest(directory, manifest_name)
    require(not manifest["index.pck"]["gzip"], "This diagnostic expects the uncompressed V53 game archive")
    package = assets.join_asset(directory, manifest["index.pck"])
    before = assets.read_pck(package)  # Validate MD5s, bounds and V53 format first.
    base, directory_offset = struct.unpack_from("<QQ", package, 24)
    table = bytearray(package[directory_offset:])
    count = struct.unpack_from("<I", table)[0]
    at, entries = 4, {}
    for _ in range(count):
        length = struct.unpack_from("<I", table, at)[0]
        at += 4
        name = table[at:at + length].rstrip(b"\0").decode("utf-8")
        at += length
        offset, size = struct.unpack_from("<QQ", table, at)
        entries[name] = at, offset + base, size
        at += 36
    data = bytearray(package[:directory_offset])
    for name, trace_points in TRACE.items():
        entry, offset, size = entries[name]
        original = package[offset:offset + size]
        require(hashlib.sha256(original).hexdigest() == PINNED_SCRIPTS[name], "Refusing to instrument an unreviewed script: " + name)
        traced = original
        for line, expression in trace_points:
            traced = instrument(traced, line, expression, token_names)
        struct.pack_into("<QQ", table, entry, len(data) - base, len(traced))
        table[entry + 16:entry + 32] = hashlib.md5(traced).digest()
        data += traced
    struct.pack_into("<Q", data, 32, len(data))
    data += table
    after = assets.read_pck(bytes(data))
    require(before.keys() == after.keys(), "Diagnostic resource paths changed")
    changed = {name for name in before if before[name]["sha256"] != after[name]["sha256"]}
    require(changed == set(TRACE), "Diagnostic changed resources outside its two trace scripts")
    output.mkdir(parents=True, exist_ok=True)
    parts, at = [], 0
    for i, part in enumerate(manifest["index.pck"]["parts"]):
        end = at + part["bytes"] if i < len(manifest["index.pck"]["parts"]) - 1 else len(data)
        content = data[at:end]
        filename = "diagnostic-" + str(i) + ".bin"
        (output / filename).write_bytes(content)
        parts.append({"original": part["name"], "local": filename, "bytes": len(content)})
        part["bytes"] = len(content)
        at = end
    manifest["index.pck"]["size"] = len(data)
    (output / "diagnostic-assets.js").write_text("window.dinoAssets = " + json.dumps(manifest, separators=(",", ":")) + ";\n")
    (output / "diagnostic-engine.js").write_text(diagnostic_engine)
    report = {
        "manifest_name": manifest_name, "manifest_file": "diagnostic-assets.js", "parts": parts,
        "engine_name": engine_name, "engine_file": "diagnostic-engine.js", "source_engine_sha256": PINNED_ENGINE,
        "source_pck_sha256": hashlib.sha256(package).hexdigest(),
        "diagnostic_pck_sha256": hashlib.sha256(data).hexdigest(),
        "diagnostic_bytes": len(data), "instrumented_scripts": list(TRACE), "production_changed": False,
    }
    (output / "diagnostic-routes.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    build(parser.parse_args().output)
