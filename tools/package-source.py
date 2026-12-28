"""Bundle the deployed game with its build inputs and the verified original media."""
import hashlib
from pathlib import Path
import subprocess
import sys
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

# The licensed v1.0.3 release contains the originals outside this Git repository.
baseline = Path(sys.argv[1])
digest = "95173eac1b6da2cb77760a6e3f3f478c007a199967d7eb262d95c3452e7fd829"
with baseline.open("rb") as f:
    if hashlib.file_digest(f, "sha256").hexdigest() != digest:
        sys.exit("Unexpected source archive. Check the v1.0.3 download.")

game = "Cat Warfare United.html"
pages = Path("artifacts/github-pages")
target = Path("artifacts/Cat-Warfare-United.zip")
paths = subprocess.check_output(["git", "ls-files", "-z", "--",
    "src", "art", "tools", "tests", "docs", "pages", "index.html",
    "package.json", "package-lock.json", "tsconfig.json", "LICENSE.md",
    "README.md", "README.de.md", ".githooks/pre-push", ".github/workflows/pages.yml",
]).decode().split("\0")[:-1]

with ZipFile(baseline) as original:
    assets = {name for name in original.namelist() if name.startswith("art/")}
    current = {str(p) for p in Path("art").iterdir() if not p.name.startswith(".")}
    if current != assets or not assets.issubset(paths):
        sys.exit("The asset list changed. Supply matching originals before publishing.")
    for name in sorted(assets):
        if Path(name).read_bytes() != original.read(name):
            sys.exit(f"{name} changed. Supply matching originals before publishing.")

    with ZipFile(target, "w", compression=ZIP_DEFLATED) as out:
        out.write(pages / game, game)
        for name in paths:
            path = Path(name)
            if path.is_symlink() or not path.is_file():
                sys.exit(f"Expected a regular file: {name}")
            out.write(path, name)
        for name in original.namelist():
            if name.startswith("media-sources/"):
                out.writestr(name, original.read(name), compress_type=ZIP_STORED)

with ZipFile(target) as archive:
    if archive.testzip() or archive.read(game) != (pages / game).read_bytes():
        sys.exit("Source archive verification failed")
    print(f"{target}: {len(archive.namelist())} files, {target.stat().st_size / 2**20:.1f} MiB")
