"""Package only the studio sources and assets needed to rebuild them."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
targets = ["README.md", "package.json", "package-lock.json", "vite.config.js", "index.html", ".gitignore",
           "src", "data", "docs", "scripts", "tests", "firmware", "ml",
           "cad/generate.py", "cad/needle_free.py", "cad/sipsense_drawings.py", "cad/designs.json", "cad/requirements.txt",
           "public/cad", "public/previews", "public/ml"]
excluded = {"__pycache__", ".DS_Store", "public/ml/results"}
output = root / "public" / "docs" / "BioGenesis-Labs-source.zip"
output.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=5) as archive:
    for target in targets:
        item = root / target
        for path in (sorted(item.rglob("*")) if item.is_dir() else [item]):
            relative = path.relative_to(root)
            if (not path.is_file() or set(relative.parts) & excluded
                    or relative.as_posix().startswith("public/ml/results/")
                    or path.suffix in {".pyc", ".pyo"}):
                continue
            archive.write(path, f"biogenesis-labs/{relative.as_posix()}")
