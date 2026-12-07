"""Renders a take from recorder.mjs as the final video: 60 fps, as wide as the take's output width, 1920 pixels by
default, with the viewport's aspect ratio (1920x1200 for a 1280x800 viewport), with a smooth camera and a drawn cursor,
or for a touch take, a fingertip that shows while the finger touches the screen.

Usage: venv/bin/python render.py captures/TAKE OUTPUT.mp4 [--from SECONDS] [--to SECONDS] [--fps 60] [--crf 16]

The camera eases between the boxes the script asked for. Its size moves in log scale, so a zoom looks equally fast
from start to end, and its position moves as a fraction of the room left around it, so it never leaves the page and
the point it zooms toward stays still on screen. The cursor follows the exact curves the recorder drew, scales with
the camera, sits at fractional pixels, and dips briefly when it clicks.

Each output frame blends the two captures around its exact time, and fast camera and cursor moves get motion blur
from a half-frame shutter, sampled as often as their speed needs.
"""

import argparse
import bisect
import json
import math
import subprocess
import sys
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

import numpy
from PIL import Image

# Set from the take by init(): its output width, and the viewport's aspect ratio.
OUT_W = 1920
OUT_H = 1200
# The cursor's height in CSS pixels, a little larger than a real one so it is easy to follow on a phone.
CURSOR_HEIGHT = 30

# How long a fingertip takes to show as it lands, and to fade as it lifts, in seconds.
TOUCH_IN = 0.05
TOUCH_OUT = 0.2

take = None
cursor_image = None
touch_image = None
cursor_meta = None


def smoother(p):
    """Quintic smootherstep: no speed and no acceleration at either end, so camera moves start and stop softly."""
    p = min(max(p, 0.0), 1.0)
    return p * p * p * (p * (p * 6 - 15) + 10)


def camera_rect(rect_target, zoom, padding, align=None):
    """The page box the camera shows for a target, in CSS pixels, with the page's aspect ratio. With align "top", a
    target taller than the box keeps its top edge in view, padding below the box's top, instead of its center."""
    w, h = take["width"], take["height"]
    if rect_target is None:
        return (0.0, 0.0, float(w), float(h))
    cx = rect_target["x"] + rect_target["width"] / 2
    cy = rect_target["y"] + rect_target["height"] / 2
    if zoom:
        width = w / zoom
    else:
        width = max(rect_target["width"] + 2 * padding, (rect_target["height"] + 2 * padding) * w / h)
    width = min(width, w)
    height = width * h / w
    x = min(max(cx - width / 2, 0), w - width)
    top = rect_target["y"] - padding if align == "top" else cy - height / 2
    y = min(max(top, 0), h - height)
    return (x, y, width, height)


def blend(a, b, e):
    """Moves from box a to box b: size in log scale, position as a fraction of the room around the box."""
    w, h = take["width"], take["height"]
    width = math.exp(math.log(a[2]) + (math.log(b[2]) - math.log(a[2])) * e)
    height = width * h / w

    def fraction(box, room_total, size, offset):
        room = room_total - size
        return None if room < 1e-6 else offset / room

    fx = [fraction(a, w, a[2], a[0]), fraction(b, w, b[2], b[0])]
    fy = [fraction(a, h, a[3], a[1]), fraction(b, h, b[3], b[1])]
    fx = [v if v is not None else (fx[1 - i] if fx[1 - i] is not None else 0.5) for i, v in enumerate(fx)]
    fy = [v if v is not None else (fy[1 - i] if fy[1 - i] is not None else 0.5) for i, v in enumerate(fy)]
    px = fx[0] + (fx[1] - fx[0]) * e
    py = fy[0] + (fy[1] - fy[0]) * e
    return (px * (w - width), py * (h - height), width, height)


def resolve_camera_states():
    """Each move starts from where the previous one ended, or from where it was when the next one interrupted it."""
    full, moves = take["_camera_raw"]
    resolved = []
    state = full
    for index, (start, duration, target) in enumerate(moves):
        if resolved:
            prev_start, prev_duration, prev_origin, prev_target = resolved[-1]
            if start < prev_start + prev_duration:
                e = smoother((start - prev_start) / prev_duration)
                state = blend(prev_origin, prev_target, e)
            else:
                state = prev_target
        resolved.append((start, duration, state, target))
    return full, resolved


def camera_state(t):
    full, resolved = take["_camera"]
    state = full
    for start, duration, origin, target in resolved:
        if t < start:
            return state
        e = smoother((t - start) / duration) if duration > 0 else 1.0
        state = target if e >= 1 else blend(origin, target, e)
    return state


def cursor_at(t):
    points = take["cursor"]
    times = take["_cursor_times"]
    i = bisect.bisect_right(times, t)
    if i == 0:
        return points[0]["x"], points[0]["y"]
    if i >= len(points):
        return points[-1]["x"], points[-1]["y"]
    a, b = points[i - 1], points[i]
    span = b["t"] - a["t"]
    f = 0 if span <= 0 else (t - a["t"]) / span
    return a["x"] + (b["x"] - a["x"]) * f, a["y"] + (b["y"] - a["y"]) * f


def click_scale(t):
    scale = 1.0
    for click in take["clicks"]:
        dt = t - click["t"]
        if 0 <= dt < 0.4:
            press = smoother(dt / 0.07) if dt < 0.07 else 1 - smoother((dt - 0.07) / 0.33)
            scale = min(scale, 1 - 0.18 * press)
    return scale


@lru_cache(maxsize=3)
def load_frame(index):
    image = Image.open(Path(take["_dir"]) / "frames" / take["frames"][index]["file"])
    image.load()
    return image.convert("RGB")


def source_at(t):
    """The page at time t: the two captured frames around it, blended by how close each one is. The captures are
    about 10 ms apart, so this lands every output frame on its exact time, with no repeated or skipped frames."""
    times = take["_frame_times"]
    i = bisect.bisect_right(times, t) - 1
    if i < 0:
        return load_frame(0)
    if i >= len(times) - 1:
        return load_frame(len(times) - 1)
    span = times[i + 1] - times[i]
    w = 0 if span <= 0 else (t - times[i]) / span
    if w < 0.03:
        return load_frame(i)
    if w > 0.97:
        return load_frame(i + 1)
    return Image.blend(load_frame(i), load_frame(i + 1), w)


def crop(source, rect):
    s = take["scale"]
    x, y, width, height = rect
    return source.resize((OUT_W, OUT_H), Image.LANCZOS, box=(x * s, y * s, (x + width) * s, (y + height) * s), reducing_gap=3.0)


@lru_cache(maxsize=64)
def cursor_sprite(quarter_px):
    """The cursor scaled to a height, in quarter pixels, so sizes repeat and the cache works."""
    factor = quarter_px / 4 / cursor_image.height
    return cursor_image.resize((max(1, round(cursor_image.width * factor)), max(1, round(cursor_image.height * factor))), Image.LANCZOS), factor


def cursor_placement(t, rect):
    """Where the cursor's sprite goes in the output at time t, in fractional pixels, and the sprite."""
    x, y, width, _ = rect
    px_per_css = OUT_W / width
    cx, cy = cursor_at(t)
    height_px = CURSOR_HEIGHT * px_per_css * click_scale(t) * cursor_meta["size"]["height"] / 30
    sprite, factor = cursor_sprite(max(4, round(height_px * 4)))
    zoom = cursor_meta["zoom"]
    ox = (cx - x) * px_per_css - cursor_meta["tip"]["x"] * zoom * factor
    oy = (cy - y) * px_per_css - cursor_meta["tip"]["y"] * zoom * factor
    return ox, oy, sprite


def touch_state(t):
    """The fingertip at time t: where it shows, how opaque, and its size, or None while no finger touches. It lands
    a little small and grows into place, and it grows a little as it fades after the finger lifts."""
    for touch in take["touches"]:
        if touch["start"] <= t <= touch["end"]:
            p = smoother((t - touch["start"]) / TOUCH_IN)
            x, y = cursor_at(t)
            return x, y, p, 0.85 + 0.15 * p
        if touch["end"] < t <= touch["end"] + TOUCH_OUT:
            p = smoother((t - touch["end"]) / TOUCH_OUT)
            return touch["x"], touch["y"], 1 - p, 1 + 0.25 * p
    return None


@lru_cache(maxsize=256)
def touch_sprite(quarter_px, opacity):
    """The fingertip scaled to a size, in quarter pixels, at an opacity in 32nds, so sizes repeat and the cache works."""
    side = max(1, round(quarter_px / 4))
    sprite = touch_image.resize((side, side), Image.LANCZOS)
    if opacity < 32:
        sprite.putalpha(sprite.getchannel("A").point(lambda a: a * opacity // 32))
    return sprite


def touch_placement(t, rect):
    """Where the fingertip's sprite goes in the output at time t, in fractional pixels, and the sprite, or None."""
    state = touch_state(t)
    if state is None:
        return None
    cx, cy, opacity, size = state
    x, y, width, _ = rect
    px_per_css = OUT_W / width
    opacity = round(opacity * 32)
    if opacity <= 0:
        return None
    sprite = touch_sprite(max(4, round(cursor_meta["touch"]["size"] * px_per_css * size * 4)), opacity)
    return (cx - x) * px_per_css - sprite.width / 2, (cy - y) * px_per_css - sprite.height / 2, sprite


def placement(t, rect):
    return touch_placement(t, rect) if take.get("touch") else cursor_placement(t, rect)


def draw_cursor(image, ox, oy, sprite):
    """Pastes the sprite at a fractional position: it is shifted by the fraction with bicubic resampling, so slow moves
    glide instead of stepping a pixel at a time."""
    x0, y0 = math.floor(ox), math.floor(oy)
    fx, fy = ox - x0, oy - y0
    size = (sprite.width + 2, sprite.height + 2)
    shifted = sprite.transform(size, Image.AFFINE, (1, 0, -fx, 0, 1, -fy), resample=Image.BICUBIC)
    image.paste(shifted, (x0, y0), shifted)


SHUTTER = 0.5  # of a frame, centered on its time: the motion blur of a 180 degree film shutter.


def render(t):
    dt = take["_frame_duration"] * SHUTTER
    rect = camera_state(t)
    source = source_at(t)

    # Camera motion blur: how far the frame's edges travel while the shutter is open decides how many samples it takes.
    before, after = camera_state(t - dt / 2), camera_state(t + dt / 2)
    travel = max(abs(a - b) for a, b in zip(before, after)) * OUT_W / rect[2]
    samples = min(max(math.ceil(travel / 1.5), 1), 12)
    if samples > 1:
        total = None
        for k in range(samples):
            ts = t - dt / 2 + dt * (k + 0.5) / samples
            sub_rect = camera_state(ts)
            frame = crop(source, sub_rect)
            place = placement(ts, sub_rect)
            if place:
                draw_cursor(frame, *place)
            array = numpy.asarray(frame, dtype=numpy.float32)
            total = array if total is None else total + array
        return (total / samples + 0.5).astype(numpy.uint8).tobytes()

    frame = crop(source, rect)

    # Cursor motion blur, on the small area the cursor covers while the shutter is open.
    placements = [placement(t - dt / 2 + dt * k / 4, rect) for k in range(5)]
    if None in placements:
        # A fingertip that lands or fades while the shutter is open: no blur.
        place = placement(t, rect)
        if place:
            draw_cursor(frame, *place)
        return frame.tobytes()
    travel = max(math.hypot(placements[k + 1][0] - placements[k][0], placements[k + 1][1] - placements[k][1]) for k in range(4)) * 4
    samples = min(max(math.ceil(travel / 1.5), 1), 16)
    if samples == 1:
        draw_cursor(frame, *placement(t, rect))
        return frame.tobytes()
    subs = [placement(t - dt / 2 + dt * (k + 0.5) / samples, rect) for k in range(samples)]
    left = max(math.floor(min(p[0] for p in subs)) - 2, 0)
    top = max(math.floor(min(p[1] for p in subs)) - 2, 0)
    right = min(math.ceil(max(p[0] + p[2].width for p in subs)) + 4, OUT_W)
    bottom = min(math.ceil(max(p[1] + p[2].height for p in subs)) + 4, OUT_H)
    if right <= left or bottom <= top:
        return frame.tobytes()
    region = frame.crop((left, top, right, bottom))
    total = None
    for ox, oy, sprite in subs:
        layer = region.copy()
        draw_cursor(layer, ox - left, oy - top, sprite)
        array = numpy.asarray(layer, dtype=numpy.float32)
        total = array if total is None else total + array
    frame.paste(Image.fromarray((total / samples + 0.5).astype(numpy.uint8)), (left, top))
    return frame.tobytes()


def prepare(take_dir, fps):
    """Loads a take's timeline and resolves its camera moves, ready for init()."""
    global take
    state = json.loads((Path(take_dir) / "timeline.json").read_text())
    state["_dir"] = str(take_dir)
    state["_frame_duration"] = 1 / fps
    state["_frame_times"] = [f["t"] for f in state["frames"]]
    state["cursor"].sort(key=lambda p: p["t"])
    state.setdefault("touches", [])
    state["_cursor_times"] = [p["t"] for p in state["cursor"]]
    take = state
    full = camera_rect(None, None, 0)
    raw = [(e["t"], e["duration"], camera_rect(e["target"], e["zoom"], e["padding"], e.get("align"))) for e in sorted(state["camera"], key=lambda e: e["t"])]
    state["_camera_raw"] = (full, raw)
    state["_camera"] = resolve_camera_states()
    del state["_camera_raw"]
    return state


def init(state, cursor_path, meta):
    global take, cursor_image, touch_image, cursor_meta, OUT_W, OUT_H
    take = state
    cursor_image = Image.open(cursor_path).convert("RGBA")
    touch_image = Image.open(Path(cursor_path).with_name("touch.png")).convert("RGBA")
    cursor_meta = meta
    OUT_W = state.get("output", 1920)
    OUT_H = round(OUT_W * state["height"] / state["width"] / 2) * 2


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("take")
    parser.add_argument("output")
    parser.add_argument("--from", dest="start", type=float, default=0.0)
    parser.add_argument("--to", dest="end", type=float, default=None)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--crf", type=int, default=16)
    args = parser.parse_args()

    here = Path(__file__).parent
    state = prepare(args.take, args.fps)
    meta = json.loads((here / "cursor.json").read_text())
    init(state, str(here / "cursor.png"), meta)

    end = args.end if args.end is not None else state["duration"]
    times = [args.start + i / args.fps for i in range(int((end - args.start) * args.fps))]

    ffmpeg = subprocess.Popen(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}", "-r", str(args.fps), "-i", "-",
            "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
            "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", str(args.crf), "-profile:v", "high",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
            "-movflags", "+faststart", args.output,
        ],
        stdin=subprocess.PIPE,
    )
    with Pool(3, initializer=init, initargs=(state, str(here / "cursor.png"), meta)) as pool:
        for index, data in enumerate(pool.imap(render, times, chunksize=6)):
            ffmpeg.stdin.write(data)
            if index % 120 == 0:
                print(f"\r{index}/{len(times)}", end="", file=sys.stderr, flush=True)
    ffmpeg.stdin.close()
    ffmpeg.wait()
    print(f"\r{len(times)}/{len(times)} -> {args.output}", file=sys.stderr)


if __name__ == "__main__":
    main()
