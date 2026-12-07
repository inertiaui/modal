"""Drops the captured frames that differ from both neighbors while the neighbors match, such as a frame where the open
panel momentarily disappears: venv/bin/python -I despike.py captures/TAKE [--dry-run]

It keeps the original timeline as timeline.orig.json and writes the timeline without those frames.
"""

import json
import sys
from pathlib import Path

import numpy
from PIL import Image


def thumb(path):
    image = Image.open(path).convert("L")
    image.draft("L", (image.width // 8, image.height // 8))
    return numpy.asarray(image.resize((320, 200), Image.BILINEAR), dtype=numpy.float32)


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        sys.exit(1)
    take = Path(sys.argv[1])
    dry = "--dry-run" in sys.argv
    original = take / "timeline.orig.json"
    timeline = json.loads((original if original.exists() else take / "timeline.json").read_text())
    frames = timeline["frames"]
    thumbs = [thumb(take / "frames" / frame["file"]) for frame in frames]
    diff = lambda a, b: float(numpy.abs(thumbs[a] - thumbs[b]).mean())

    spikes = []
    for i in range(1, len(frames) - 1):
        before, after, across = diff(i - 1, i), diff(i, i + 1), diff(i - 1, i + 1)
        if min(before, after) > 1.5 and across < 0.35 * min(before, after):
            spikes.append((i, round(frames[i]["t"], 3), round(before, 2), round(after, 2), round(across, 2)))

    for spike in spikes:
        print("spike", *spike)
    print(f"{len(spikes)} of {len(frames)} frames dropped" if not dry else f"{len(spikes)} spikes (dry run)")

    if not dry and spikes:
        if not original.exists():
            original.write_text(json.dumps(timeline))
        dropped = {i for i, *_ in spikes}
        timeline["frames"] = [frame for i, frame in enumerate(frames) if i not in dropped]
        (take / "timeline.json").write_text(json.dumps(timeline))


if __name__ == "__main__":
    main()
