"""Fail on Godot errors even when the Godot process itself returned success."""

import sys
from pathlib import Path

for filename in sys.argv[1:]:
    text = Path(filename).read_text(encoding="utf-8")
    failures = [line for line in text.splitlines() if "ERROR:" in line or line.startswith("FAIL ")]
    if failures:
        raise SystemExit(f"Godot errors in {filename}:\n" + "\n".join(failures))
