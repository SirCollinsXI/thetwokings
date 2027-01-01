"""Run free-riding tests and compare Godot contact laws with portable C++17."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

here = Path(__file__).resolve().parent
godot = shutil.which(os.environ.get("GODOT", "godot"))
if not godot:
    raise SystemExit("Set GODOT to a Godot 4 executable.")
with tempfile.TemporaryDirectory() as work:
    tmp = Path(work)
    (tmp / "project.godot").write_text("config_version=5\n")
    for f in ("world.gd", "roam.gd", "roam_test.gd"):
        shutil.copyfile(here.parent / f, tmp / f)
    trace = tmp / "contacts.txt"
    subprocess.run([str(Path(godot).absolute()), "--headless", "--path", work,
                    "--script", "roam_test.gd", "--", "--trace", str(trace)],
                   check=True, timeout=60)
    test = tmp / "roam_parity"
    subprocess.run([os.environ.get("CXX", "g++"), "-std=c++17", "-Wall", "-Wextra", "-pedantic",
                    "-O2", str(here / "roam_parity.cpp"), "-o", str(test)], check=True)
    with trace.open("rb") as stream:
        subprocess.run([str(test)], stdin=stream, check=True, timeout=15)
