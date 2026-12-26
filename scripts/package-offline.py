"""Pack the built site and standalone local startup script."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
if not (dist/"index.html").is_file():
    raise SystemExit("Run npm run build first.")
release = root / "release"
release.mkdir(exist_ok=True)
target = release / "BioGenesis-Labs-offline.zip"
prefix = "BioGenesis Labs"
with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=7) as archive:
    archive.writestr(f"{prefix}/START.txt", """BioGenesis Labs — Biosensor Innovation Studio

Extract the entire archive. Open a terminal in the BioGenesis Labs folder.
Run python3 start.py (or py start.py on Windows). A browser opens on localhost.
Leave that terminal open while using the studio. Press Ctrl+C to stop.
Use Chrome or Edge for Web Serial. Other browsers support examples and simulation.
The site requires no package installs or internet access after extraction.

Project setup, competition references and firmware are downloadable within the site.
""")
    archive.write(root / "scripts" / "serve-offline.py", f"{prefix}/start.py")
    for path in sorted(dist.rglob("*")):
        if path.is_file() and not path.name.startswith("."):
            archive.write(path, f"{prefix}/site/{path.relative_to(dist).as_posix()}")
with ZipFile(target) as check:
    bad = check.testzip()
if bad:
    raise RuntimeError(f"Invalid member: {bad}")
print(f"{target} ({target.stat().st_size/1024**2:.1f} MiB)")
