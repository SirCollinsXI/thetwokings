"""Reproducible plaintext scene pack for the shared Godot web runtime."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_STORED
BASE=Path(__file__).parent
files=['project.godot','main.tscn','main.gd','roam.gd','expedition.gd','hatching.gd','bond.gd','chick.gd','elements.gd','stunt.gd','excursion.gd','playmate.gd']
files += ['caravan.gd', 'sanctuary.gd', 'gauntlet.gd']
files += sorted(p.name for p in BASE.glob('*.gd') if p.name.startswith(('trike','world')) and not p.name.endswith('_test.gd'))
with ZipFile(BASE/'coast.zip','w',compression=ZIP_STORED) as target:
    for name in files:
        target.writestr(ZipInfo(name), (BASE/name).read_text(encoding="utf-8").encode())
    target.writestr(ZipInfo('.godot/global_script_class_cache.cfg'), b'list=[]\n')
