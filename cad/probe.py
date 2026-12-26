"""Probe available packages."""
import sys
sys.path.insert(0, "/tmp/cadpkgs")
for mod in ["numpy", "trimesh", "matplotlib", "reportlab", "PIL"]:
    try:
        m = __import__(mod)
        print(mod, getattr(m, "__version__", "ok"))
    except Exception as e:
        print(mod, "MISSING", str(e)[:120])
