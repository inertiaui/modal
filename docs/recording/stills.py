"""Renders single frames of a take at the given page times, to check framing and timing before the full render.

Usage: venv/bin/python stills.py captures/TAKE OUT_DIR SECONDS...
"""

import json
import sys
from pathlib import Path

from PIL import Image

import render


def main():
    if len(sys.argv) < 4 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        sys.exit(1)
    take_dir, out_dir, *times = sys.argv[1:]
    here = Path(__file__).parent
    state = render.prepare(take_dir, 60)
    render.init(state, str(here / "cursor.png"), json.loads((here / "cursor.json").read_text()))
    Path(out_dir).mkdir(parents=True, exist_ok=True)
    for t in times:
        data = render.render(float(t))
        Image.frombytes("RGB", (render.OUT_W, render.OUT_H), data).save(Path(out_dir) / f"{float(t):05.1f}.png")


if __name__ == "__main__":
    main()
