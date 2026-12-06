#!/usr/bin/env python3
"""Breaks one behaviour of the module at a time and checks that the test suite notices.

Run it from the root of the module:

    python3 -I scripts/check-mutations.py scripts/mutations.json
    python3 -I scripts/check-mutations.py scripts/mutations.json "replace ignored"
    python3 -I scripts/check-mutations.py scripts/mutations.json -- -run TestBack

mutations.json is a list of objects:

    [{"name": "replace ignored", "file": "modal.go",
      "old": "m.replace = true", "new": "m.replace = false"}]

Each `old` must occur exactly once in its file. The script swaps it for `new`, runs
`go test -count=1 ./...` (with the arguments after `--` in place of `./...`), and always
restores the file, even on Ctrl-C. Verdicts:

    KILLED      at least one test failed: good
    SURVIVED    the tests passed, so no test covers this behaviour: add one
    EQUIVALENT  a mutation whose name ends in "(equivalent)" survived, as expected, because
                it can't change behaviour (say why in a comment beside it)
    NO-BUILD    the mutation didn't compile or vet; it proves nothing, so rewrite it
    SKIP        `old` wasn't found exactly once; make it more specific

`go test` runs `go vet` checks first, so a mutation that leaves an unused variable or import
is NO-BUILD, not KILLED. Exit status 1 when anything survived, didn't build or was skipped.
"""
import json
import re
import subprocess
import sys

args = sys.argv[1:]
go_args = []
if "--" in args:
    go_args = args[args.index("--") + 1:]
    args = args[: args.index("--")]
if not args or args[0] in ("-h", "--help"):
    print(__doc__)
    sys.exit(0 if args else 2)

mutations = json.load(open(args[0]))
only = set(args[1:])
failure = re.compile(r"^\s*--- FAIL: (\S+)", re.M)
no_build = re.compile(r"\[build failed\]|\[setup failed\]|^# \S+\n.*\.go:\d+:\d+: ", re.M)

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
        run = subprocess.run(["go", "test", "-count=1", *(go_args or ["./..."])], capture_output=True, text=True)
        output = run.stdout + run.stderr
        failed = sorted(set(failure.findall(output)))
        if failed:
            shown = ", ".join(failed[:6]) + (" ..." if len(failed) > 6 else "")
            print(f"KILLED {name}: {shown}", flush=True)
        elif no_build.search(output):
            print(f"NO-BUILD {name}", flush=True)
            bad += 1
        elif run.returncode != 0:
            print(f"KILLED {name}: exit {run.returncode}", flush=True)
        elif name.endswith("(equivalent)"):
            print(f"EQUIVALENT {name}", flush=True)
        else:
            print(f"SURVIVED {name}", flush=True)
            bad += 1
    finally:
        open(path, "w").write(original)

sys.exit(1 if bad else 0)
