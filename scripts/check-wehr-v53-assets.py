#!/usr/bin/env python3
"""Verify the isolated V53 integration without starting or changing the game.

Run from any directory with Python 3 (standard library only). The default reads
the active manifest from das-wehr/index.html. --manifest can inspect a candidate
before the launch page is changed; --json writes the complete integrity report.
The original reference files below are pinned to main commit
97c7cf1b8a9ddcffeba68d740efe6746affb7479; the previous V53 touch engine is
also retained and pinned.
This checks compatibility and archive integrity; it cannot back up a player's
browser storage or establish a real iPhone's peak memory usage.
"""

import argparse
import collections
import gzip
import hashlib
import json
from pathlib import Path
import re
import struct
import sys


BASELINE = "97c7cf1b8a9ddcffeba68d740efe6746affb7479"
ORIGINAL_MANIFEST = "assets-fb5f9cf435f0f415.js"
ORIGINAL_ENGINE = "engine-ebd65656d2b42250.js"
TOUCH_ENGINE = "engine-e8b1deb39ab4d6c2.js"
MOVE_CALLBACK_START = b"function move_cb(evt){"
TOUCH_POINTER_GUARD = b'if(evt.pointerType==="touch")return;'
AUDIO_PAUSE_ORIGINAL = b"pause(enable=true){if(enable){this._pause();return}this._unpause()}"
AUDIO_PAUSE_GUARDED = (
    b"pause(enable=true){enable=!!enable;if(enable===this.isPaused)return;"
    b"if(enable){this._pause();return}this._unpause()}"
)
AUDIO_RESTART_ORIGINAL = b"_restart(){if(this._source!=null){this._source.disconnect()}"
AUDIO_RESTART_CLEANED = (
    b'_restart(){if(this._source!=null){this._source.removeEventListener("ended",this._onended);'
    b"this._source.disconnect()}"
)
PRESERVED_FILES = {
    "OFL-NotoSansSC.txt": "00d48b1b0944f80fa7e4dbafd83249fd413eeba732962b10e7c3d03e74d3ea72",
    ORIGINAL_MANIFEST: "fb5f9cf435f0f4158ddeb38af3dbcf8a8c7bfddd2203d9fa0ab5ff282edf48ad",
    "credits.html": "a2d1ff3d466bfe53729761bafabe110e2c844e9b8731a24ca5cc20fd0d200972",
    "engine-0-fb5b94f7619eb49f.bin": "fb5b94f7619eb49f12ec01bec0b6f6e5bce105c14ad212836afbe92f970b2f2b",
    ORIGINAL_ENGINE: "ebd65656d2b42250ecbbb9b2ab03010076cfa1f71ce2385a0f52b13eb713bcce",
    TOUCH_ENGINE: "e8b1deb39ab4d6c2b9442f00c09a7286885764854a83ccaf397562a1b9568dba",
    "game-0a-f1d13d29432f3248.bin": "f1d13d29432f32485dca1c5069b1de0a3500dba8446842f5f6982a7bf08874a5",
    "game-0b-d16b141d00da79cd.bin": "d16b141d00da79cd8a9eafbaa64d5132b5a7b0733b366eac91d5e6ce384a1d95",
    "game-1a-26afdf28d7fc8934.bin": "26afdf28d7fc89344cc876e600eca18bb63a3e0d09ae2ed3855f28b538720626",
    "game-1b-9901b93a035930d7.bin": "9901b93a035930d71a2d3c5b176e00677802c8aada68233c89c8fc7643647bd3",
    "game-2-30cb21dd3712e65c.bin": "30cb21dd3712e65cc695d89f1aff18cc8889f17c50ddd39c40c2fc40c3d41e67",
    "godot-notices.txt": "ae097028dceaf1024e4a8acd1f75b459400b9695b6e173dcc6b6e5af002c8048",
    "index.audio.position.worklet.js": "be33985bc7160d6bf9646f259cd86b259cd67b02ccb297ee5c44f8ac84327bc8",
    "index.audio.worklet.js": "5b476a9c9ce642c0ee4256436d1bc31d9c38f868aca0f9a8e2a57c18d2dec2a3",
    "launcher.js": "cb741f2645292aa3632bf845184164535130e3c02cdc378500fdeba9f55b0070",
    "style.css": "b2abbe9a4df747bb9c883c50f168598f2f3e26403670c6a0739cdb8963974bd9",
    "trike.png": "231a54d0a8ef51926b7b1eaa493c0899d31e1c9516260d2b2414cf8ac074aa81",
}
# PR #40 re-exported these scenes. Their decompressed data was checked: only
# node_ids arrays differ. Accept those exact reviewed bytes or the old scene.
REVIEWED_SCENES = {
    ".godot/exported/133200997/export-6601b85dd967bbb72a5d3b5e1b7992b7-wehr.scn":
        "6f05e5cc9a1a95e55f4ac69f6c6981b25926c03e39dac0122a57c99b84ed335d",
    ".godot/exported/133200997/export-7070b3e11cacc12a33a18b550a700a51-sami_island.scn":
        "f571c5e64109789d3da56c657316153af45e4a28ae877c908d118bdc25c1604e",
    ".godot/exported/133200997/export-fc001ff988512f43371ea7f9a816008b-sami_beam_test.scn":
        "b624bdeed8fb2703a4e31961797f45d79fe174c20cbd1cc554fb379b61bce4c0",
    ".godot/imported/linus_sculpture.glb-227656b89c61789ba51bc8d820aeb755.scn":
        "694bd51bc74462074bf509e62a6a11e96e7516e8f96df126a8d1ef0cb3e6656f",
    ".godot/imported/mara.glb-cc999bad082ff212c846401c0990ef86.scn":
        "7aa40bfdc10233a9f044c4f72dce62505f05ec30325d06be9992c71596bbc75d",
}
REVIEWED_CHANGES = {"mobile_hud.gdc", *REVIEWED_SCENES}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def hash_named_file(directory, name):
    require(Path(name).name == name, "Unsafe asset path: " + name)
    content = (directory / name).read_bytes()
    suffix = re.search(r"-([0-9a-f]{16})\.(?:js|bin)$", name)
    require(suffix is not None, "Missing content hash: " + name)
    require(sha256(content).startswith(suffix[1]), "Filename hash mismatch: " + name)
    return content


def read_manifest(directory, name):
    content = hash_named_file(directory, name).decode("utf-8")
    match = re.fullmatch(r"\s*window\.dinoAssets\s*=\s*(\{.*\})\s*;?\s*", content, re.S)
    require(match is not None, "Unexpected manifest format: " + name)
    manifest = json.loads(match[1])
    require(set(manifest) == {"index.wasm", "index.pck"}, "Unexpected asset keys")
    return manifest


def join_asset(directory, definition):
    parts = []
    for part in definition["parts"]:
        content = hash_named_file(directory, part["name"])
        require(len(content) == part["bytes"], "Part length mismatch: " + part["name"])
        parts.append(content)
    content = b"".join(parts)
    if definition["gzip"]:
        content = gzip.decompress(content)
    require(len(content) == definition["size"], "Assembled asset length mismatch")
    return content


def read_pck(data):
    require(data[:4] == b"GDPC", "Invalid Godot package signature")
    version, major, minor, patch, flags = struct.unpack_from("<5I", data, 4)
    require((version, major, minor, patch, flags) == (4, 4, 7, 2, 2),
            "Unexpected/encrypted PCK format or Godot version")
    base, directory_offset = struct.unpack_from("<QQ", data, 24)
    require(112 <= base <= directory_offset < len(data) - 4, "Invalid PCK directory")
    count = struct.unpack_from("<I", data, directory_offset)[0]
    require(count == 653, "V53 must retain all 653 resource paths")
    offset = directory_offset + 4
    entries = {}
    for _ in range(count):
        length = struct.unpack_from("<I", data, offset)[0]
        offset += 4
        require(0 < length < 4096 and offset + length + 36 <= len(data), "Invalid PCK entry")
        name = data[offset:offset + length].rstrip(b"\0").decode("utf-8")
        offset += length
        relative, size = struct.unpack_from("<QQ", data, offset)
        expected_md5 = data[offset + 16:offset + 32].hex()
        file_flags = struct.unpack_from("<I", data, offset + 32)[0]
        offset += 36
        begin = base + relative
        require(file_flags == 0 and base <= begin <= begin + size <= directory_offset,
                "Invalid/encrypted file entry: " + name)
        require(name not in entries, "Duplicate package path: " + name)
        content = data[begin:begin + size]
        require(hashlib.md5(content).hexdigest() == expected_md5, "PCK MD5 mismatch: " + name)
        entries[name] = {"size": size, "sha256": sha256(content), "content": content}
    require(offset == len(data), "Unexpected trailing PCK directory data")
    return entries


def verify(directory, active_name):
    for name, expected in PRESERVED_FILES.items():
        require(sha256((directory / name).read_bytes()) == expected,
                "Original download/support file changed or removed: " + name)
    launch_page = (directory / "index.html").read_text(encoding="utf-8")
    sources = re.findall(r'<script\s+src="([^\"]+)"', launch_page)
    engine_sources = [source for source in sources if source.startswith("engine-")]
    require(len(engine_sources) == 1, "Expected exactly one active engine script")
    active_engine_name = engine_sources[0]
    original_engine = hash_named_file(directory, ORIGINAL_ENGINE)
    active_engine = hash_named_file(directory, active_engine_name)
    require(original_engine.count(MOVE_CALLBACK_START) == 1,
            "The original engine must contain exactly one mouse move callback")
    expected_engine = original_engine.replace(
        MOVE_CALLBACK_START, MOVE_CALLBACK_START + TOUCH_POINTER_GUARD, 1)
    touch_engine = hash_named_file(directory, TOUCH_ENGINE)
    require(touch_engine == expected_engine,
            "The previous touch engine must retain exactly its reviewed touch-pointer guard")
    require(expected_engine.count(AUDIO_PAUSE_ORIGINAL) == 1,
            "The touch engine must contain exactly one sample pause method")
    expected_engine = expected_engine.replace(AUDIO_PAUSE_ORIGINAL, AUDIO_PAUSE_GUARDED, 1)
    require(expected_engine.count(AUDIO_RESTART_ORIGINAL) == 1,
            "The engine must contain exactly one sample restart source replacement")
    expected_engine = expected_engine.replace(AUDIO_RESTART_ORIGINAL, AUDIO_RESTART_CLEANED, 1)
    require(active_engine == expected_engine,
            "Active engine must contain only the reviewed touch guard, sample pause guard and ended-listener cleanup")
    require([source for source in sources if source.startswith("launcher.js")] == ["launcher.js?v=ios-start-v1"],
            "The launch page must retain the PR #41 launcher reference")
    original = read_manifest(directory, ORIGINAL_MANIFEST)
    active = read_manifest(directory, active_name)
    require(active_name != ORIGINAL_MANIFEST, "The launch page still uses the pre-touch V53 package")
    require(active["index.wasm"] == original["index.wasm"], "WebAssembly reference changed")
    engine = join_asset(directory, active["index.wasm"])
    require(engine[:4] == b"\0asm", "Invalid WebAssembly signature")
    before_bytes = join_asset(directory, original["index.pck"])
    after_bytes = join_asset(directory, active["index.pck"])
    before, after = read_pck(before_bytes), read_pck(after_bytes)
    require(before.keys() == after.keys(), "Package resource paths were added or removed")
    changed = sorted(name for name in before if before[name]["sha256"] != after[name]["sha256"])
    require(set(changed) <= REVIEWED_CHANGES, "Unreviewed resource changes: " + str(set(changed) - REVIEWED_CHANGES))
    for name in set(changed) & REVIEWED_SCENES.keys():
        require(after[name]["sha256"] == REVIEWED_SCENES[name], "Unreviewed scene content: " + name)
    require("mobile_hud.gdc" in changed, "Touch camera improvement is absent")
    require(before["project.binary"] == after["project.binary"], "Project/storage identity changed")

    voices = []
    languages = collections.Counter()
    targets = set()
    lines = json.loads(after["audio/dialog/lines.json"]["content"].rstrip(b"\0"))
    require(len(lines) == 50 and len({line["id"] for line in lines}) == 50, "Expected 50 dialog IDs")
    for line in lines:
        for language in ("de", "en", "zh_CN"):
            require(bool(line.get(language)), "Missing translated dialog text")
            import_name = "audio/dialog/" + language + "/" + line["id"] + ".mp3.import"
            require(import_name in after, "Missing voice import: " + import_name)
            match = re.search(rb'path="res://([^"\r\n]+\.mp3str)"', after[import_name]["content"])
            require(match is not None, "Missing imported voice target: " + import_name)
            target = match[1].decode("utf-8")
            require(target in after and after[target]["size"] > 0, "Missing/empty audio: " + target)
            require(before[target]["sha256"] == after[target]["sha256"], "Voice bytes changed: " + target)
            require(before[import_name] == after[import_name], "Voice mapping changed: " + import_name)
            targets.add(target)
            languages[language] += 1
            voices.append({"id": line["id"], "language": language, "resource": target,
                           "bytes": after[target]["size"], "sha256": after[target]["sha256"]})
    require(dict(languages) == {"de": 50, "en": 50, "zh_CN": 50}, "Voice language count mismatch")
    require(targets == {name for name in after if name.endswith(".mp3str")} and len(targets) == 150,
            "Expected exactly 150 distinct imported voice resources")
    save_resources = ["project.binary", "sami_checkpoint.gdc", "sami_expedition.gdc",
                      "walker.gdc", "localization/l10n.gdc", "audio/dialog/voice_pack.gdc"]
    for name in save_resources:
        require(before[name] == after[name], "Save/load/configuration resource changed: " + name)
    return {
        "passed": True,
        "baseline_commit": BASELINE,
        "active_manifest": active_name,
        "preserved_files_sha256": PRESERVED_FILES,
        "engine_bridge": {
            "original_file": ORIGINAL_ENGINE,
            "original_sha256": sha256(original_engine),
            "previous_touch_file": TOUCH_ENGINE,
            "previous_touch_sha256": sha256(touch_engine),
            "active_file": active_engine_name,
            "active_sha256": sha256(active_engine),
            "exact_reviewed_transformations": True,
            "changes": [
                "Ignore touch pointers in the mouse move callback.",
                "Apply sample pause/resume only when the boolean pause state changes.",
                "Remove the old sample source's ended listener before replacing that source.",
            ],
            "touch_pointer_guard": TOUCH_POINTER_GUARD.decode("ascii"),
            "sample_pause_method": AUDIO_PAUSE_GUARDED.decode("ascii"),
            "sample_restart_prefix": AUDIO_RESTART_CLEANED.decode("ascii"),
            "all_other_engine_bytes_unchanged": True,
        },
        "launcher": {
            "file": "launcher.js",
            "reference": "launcher.js?v=ios-start-v1",
            "sha256": PRESERVED_FILES["launcher.js"],
            "identical_to_baseline": True,
        },
        "pck": {"before_bytes": len(before_bytes), "after_bytes": len(after_bytes),
                "before_sha256": sha256(before_bytes), "after_sha256": sha256(after_bytes),
                "entry_count": len(after), "all_internal_md5_valid": True, "changed_paths": changed},
        "wasm_bytes": len(engine),
        "save_resources_sha256": {name: after[name]["sha256"] for name in save_resources},
        "voice_counts": dict(languages),
        "voice_resources": voices,
        "limitations": ["Does not access or back up existing player/browser storage.",
                        "Preview origins have separate IndexedDB storage from the live domain.",
                        "Runtime startup, touch behavior and memory require separate browser tests."],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", help="Candidate manifest filename; defaults to the launch page")
    parser.add_argument("--json", type=Path, help="Write detailed JSON including all 150 audio hashes")
    args = parser.parse_args()
    directory = Path(__file__).resolve().parents[1] / "das-wehr"
    if args.manifest:
        active_name = args.manifest
    else:
        match = re.search(r'<script\s+src="(assets-[0-9a-f]{16}\.js)"', (directory / "index.html").read_text())
        require(match is not None, "No active V53 asset manifest found")
        active_name = match[1]
    report = verify(directory, active_name)
    if args.json:
        args.json.parent.mkdir(parents=True, exist_ok=True)
        args.json.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("PASS: preserved all %d protected download/support files" % len(PRESERVED_FILES))
    print("PASS: active engine contains exactly the touch guard, sample pause guard and ended-listener cleanup")
    print("PASS: retained both the original and previous touch engine unchanged")
    print("PASS: preserved the PR #41 launcher bytes and launch reference")
    print("PASS: verified both 653-entry PCK archives and every part/hash/MD5")
    print("PASS: preserved 150 voice recordings and mappings (50 DE / 50 EN / 50 zh_CN)")
    print("PASS: preserved project identity, checkpoint/load code and voice-pack configuration")
    print("Active manifest:", active_name)
    print("Reviewed changed resources:", ", ".join(report["pck"]["changed_paths"]))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, struct.error) as error:
        print("FAIL:", error, file=sys.stderr)
        sys.exit(1)
