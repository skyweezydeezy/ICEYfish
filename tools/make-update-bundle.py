#!/usr/bin/env python3
"""
Builds what goldfish/update.py downloads from the site: <out>/app.zip (start.bat, README.md, LICENSE and the goldfish/ folder of the
checked-out commit, tracked files only) and <out>/manifest.json (commit, version, zip name, size, sha256).
Run by .github/workflows/pages.yml before the deploy-only price files are added, so the zip holds exactly what the repository holds.

    python3 tools/make-update-bundle.py goldfish/static/update
"""
import hashlib
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INCLUDE = ["start.bat", "README.md", "LICENSE", "goldfish"]


def git(*a):
    return subprocess.run(["git", "-C", str(ROOT)] + list(a), check=True, capture_output=True).stdout


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "goldfish" / "static" / "update")
    out.mkdir(parents=True, exist_ok=True)
    sha = git("rev-parse", "HEAD").decode().strip()
    files = [f for f in git("ls-files", "-z", "--", *INCLUDE).decode().split("\0") if f]
    top = "ICEYfish-%s/" % sha[:7]
    zpath = out / "app.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(files):
            p = ROOT / f
            if not p.is_file():
                continue
            info = zipfile.ZipInfo(top + f, (2020, 1, 1, 0, 0, 0))     # fixed time: the same commit gives the same bytes
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, p.read_bytes())
    data = zpath.read_bytes()
    m = re.search(r"ISF_VERSION = (\d+);", (ROOT / "goldfish/static/version.js").read_text(encoding="utf-8"))
    manifest = {"sha": sha, "version": int(m.group(1)) if m else None, "zip": "app.zip", "bytes": len(data),
                "sha256": hashlib.sha256(data).hexdigest(), "files": len(files)}
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    print("update bundle: version %s, %d files, %.1f MB" % (manifest["version"], len(files), len(data) / 1e6))


if __name__ == "__main__":
    main()
