import hashlib, json, os, pathlib, subprocess
source = pathlib.Path("media-transfer")
target = pathlib.Path(os.environ["DEST"])
manifest = json.loads((source / "manifest.json").read_text())
assert len(manifest) == 6
(target / "music/audio").mkdir(parents=True, exist_ok=True)
for entry in manifest:
    name = entry["file"]
    assert pathlib.Path(name).name == name and name.endswith(".mp3")
    result = bytearray()
    for i, expected in enumerate(entry["parts"]):
        part = (source / name / f"{i:02d}.bin").read_bytes()
        assert hashlib.sha1(f"blob {len(part)}\0".encode() + part).hexdigest() == expected
        result.extend(part)
    assert len(result) == entry["bytes"]
    assert hashlib.sha256(result).hexdigest() == entry["sha256"]
    out = target / "music/audio" / name
    out.write_bytes(result)
    assert subprocess.check_output(["git", "hash-object", str(out)], text=True).strip() == entry["git"]
    print(f"PASS {name}: {len(result)} bytes, SHA-256 {entry['sha256']}")
cover = (source / "cover.jpg").read_bytes()
assert len(cover) == 1515211
assert hashlib.sha256(cover).hexdigest() == "ffd26ace243a9a7d70234072e341242a0c9c63b2f176f7f02f916f2a66c70eb4"
(target / "music/cover.jpg").write_bytes(cover)
print("PASS cover.jpg")
(target / "docs/restlicht-v03-preview.md").write_text("""# Restlicht – V0.3 (Vorschau, NICHT MERGEN)

Sechs freigegebene Titel, DE/EN/ZH, neue künstlerische Namen. Die sechs MP3s und das Originalcover wurden aus den lokal geprüften Dateien byteidentisch rekonstruiert. SHA-256, Dateigrößen und Git-Hashes wurden vor dem Commit geprüft. Die temporären Transferteile und der einmalige Workflow gehören nicht zu diesem Vorschau-Branch.

Vor Merge: echte Cloudflare-Vorschau, Wiedergabe auf Desktop und iPhone Safari, Seek/Range, alle Titel, Sprachwechsel und Homepage-Einstieg prüfen. Keine Masterdateien, keine Veröffentlichung auf main. Der lokale Test der Vorgängerfassung war eine Simulation, kein realer Browsertest.
""", encoding="utf-8")
