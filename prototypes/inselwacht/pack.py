"""Reproducible, source-only Godot pack. Run from this directory."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED

sources = ["project.godot", "main.tscn", "main.gd", "welt.gd", "figuren.gd", "regeln.gd"]
with ZipFile("insel.zip", "w", compression=ZIP_STORED) as target:
    for name in sources:
        target.writestr(ZipInfo(name), Path(name).read_bytes())
