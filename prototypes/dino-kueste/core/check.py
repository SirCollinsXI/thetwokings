"""Replay headless Godot traces in a separate C++17 process."""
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
    for f in ("ride.gd", "ride_test.gd"):
        shutil.copyfile(here.parent / f, tmp / f)
    trace = tmp / "inputs.txt"
    subprocess.run([str(Path(godot).absolute()), "--headless", "--path", work,
                    "--script", "ride_test.gd", "--", "--trace", str(trace)],
                   check=True, timeout=60)
    test = tmp / "parity"
    subprocess.run([os.environ.get("CXX", "g++"), "-std=c++17", "-Wall", "-Wextra", "-pedantic",
                    "-O2", str(here / "parity.cpp"), "-o", str(test)], check=True)
    with trace.open("rb") as stream:
        subprocess.run([str(test)], stdin=stream, check=True, timeout=15)
