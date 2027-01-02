"""Deterministic source pack consumed by the existing Godot 4.7.2 web runtime."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED
BASE=Path(__file__).parent
files="project.godot main.tscn main.gd plan.gd props.gd rex.gd island.gd hud.gd sound.gd".split()
with ZipFile(BASE/'insel3d.zip','w',compression=ZIP_STORED) as target:
    for name in files:
        target.writestr(ZipInfo(name), (BASE/name).read_text(encoding="utf-8").encode())
    target.writestr(ZipInfo('.godot/global_script_class_cache.cfg'), b'list=[]\n')
