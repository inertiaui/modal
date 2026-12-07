#!/usr/bin/env python3
"""Breaks one behaviour of the crate at a time and checks that the test suite notices.

Run it from the root of the crate:

    python3 -I scripts/check-mutations.py scripts/mutations.json
    python3 -I scripts/check-mutations.py scripts/mutations.json "terminate ignored"
    python3 -I scripts/check-mutations.py scripts/mutations.json -- --workspace --all-features

mutations.json is a list of objects:

    [{"name": "except list ignored", "file": "src/middleware.rs",
      "old": "if self.skipped.iter().any(|s| s == path) {",
      "new": "if false && self.skipped.iter().any(|s| s == path) {"}]

Each `old` must occur exactly once in its file. The script swaps it for `new`, runs
`cargo test --locked --no-fail-fast -q` (plus any arguments after `--`), and always restores
the file, even on Ctrl-C. Verdicts:

    KILLED         at least one test failed: good
    SURVIVED       the tests passed, so no test covers this behaviour: add one
    EQUIVALENT     a mutation whose name ends in "(equivalent)" survived, as expected,
                   because it can't change behaviour (say why in a comment beside it)
    COMPILE-ERROR  the mutation didn't compile; it proves nothing, so rewrite it
    SKIP           `old` wasn't found exactly once; make it more specific

`--no-fail-fast` matters: plain `cargo test` stops at the first failing test binary and
under-reports. Run it on its own; it shares cargo's build lock with anything else you run.
Exit status 1 when anything survived, didn't compile or was skipped.
"""
import json
import os
import re
import subprocess
import sys

args = sys.argv[1:]
cargo_args = []
if "--" in args:
    cargo_args = args[args.index("--") + 1:]
    args = args[: args.index("--")]
if not args:
    sys.exit(__doc__)

mutations = json.load(open(args[0]))
only = set(args[1:])
env = dict(
    os.environ,
    PATH=os.path.expanduser("~/.cargo/bin") + os.pathsep + os.environ.get("PATH", ""),
    RUSTFLAGS="-A warnings",
)

bad = 0
for mutation in mutations:
    name, path, old, new = mutation["name"], mutation["file"], mutation["old"], mutation["new"]
    if only and name not in only:
        continue
    original = open(path).read()
    count = original.count(old)
    if count != 1:
        print(f"SKIP {name}: target found {count} times in {path}", flush=True)
        bad += 1
        continue
    try:
        open(path, "w").write(original.replace(old, new))
        run = subprocess.run(
            ["cargo", "test", "--locked", "--no-fail-fast", "-q", *cargo_args],
            env=env,
            capture_output=True,
            text=True,
        )
        output = run.stdout + run.stderr
        failed = sorted(set(re.findall(r"^test (\S+) \.\.\. FAILED", output, re.M)))
        failed += sorted(set(re.findall(r"^    ([A-Za-z_][\w:]*)$", output, re.M)) - set(failed))
        if re.search(r"^error\[E\d+\]|could not compile", output, re.M):
            print(f"COMPILE-ERROR {name}", flush=True)
            bad += 1
        elif run.returncode == 0:
            if name.endswith("(equivalent)"):
                print(f"EQUIVALENT {name}", flush=True)
            else:
                print(f"SURVIVED {name}", flush=True)
                bad += 1
        else:
            shown = ", ".join(failed[:8]) + (" ..." if len(failed) > 8 else "")
            print(f"KILLED {name}: {shown or f'exit {run.returncode}'}", flush=True)
    finally:
        open(path, "w").write(original)

sys.exit(1 if bad else 0)
