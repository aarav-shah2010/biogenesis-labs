"""CadQuery smoke test."""
import sys
sys.path.insert(0, "/tmp/cadpkgs")
import cadquery as cq
box = cq.Workplane("XY").box(10, 10, 10)
print("VOLUME", box.val().Volume())
box.val().exportStl("/tmp/cqsmoke.stl")
print("STL_OK")
