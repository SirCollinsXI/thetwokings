"""Reproducible, source-only Godot pack. Run from this directory."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED

sources = ["project.godot", "main.tscn", "main.gd", "village.gd"]
with ZipFile("dorf.zip", "w", compression=ZIP_STORED) as target:
    for name in sources:
        target.writestr(ZipInfo(name), Path(name).read_text(encoding="utf-8").encode("utf-8"))
    # No class_name declarations. Include the same empty index as the editor.
    target.writestr(ZipInfo(".godot/global_script_class_cache.cfg"), b"list=[]\n")
