"""Needle-free optical demonstrator concepts for BioGenesis Labs.

Three parametric millimeter assemblies: AfterDark, SipSense, TearScan.
This module imports cad/generate.py (never edits it) and validates every
concept through generate.model_assets, which checks B-rep validity,
self-interference, watertight printable meshes, print-bed fit, STEP and GLB
round-trips, and zero inter-part overlap. Geometry only. No biological
protocols are described or implied.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from zipfile import ZIP_DEFLATED, ZipFile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import generate as G
from PIL import Image, ImageDraw

ROOT = HERE.parent
CAD_OUT = ROOT / "public" / "cad"
PREVIEW_OUT = ROOT / "public" / "previews"


def P(pid, name, shape, color, role, *, material="PLA", printable=True,
      cost=0.0, invert=False, motion=(0, 1, 0), layer="Structure"):
    return G.Part(pid, name, shape, color, role, material=material,
                   printable=printable, cost=cost, invert=invert,
                   motion=motion, layer=layer)


def build_sipsense():
    cfg = {
        "name": "SipSense",
        "profile": "Dual-path glucose biosensor with an enzyme well and a matched reference well",
        "stations": ["active", "blank"],
        "cardLength": 96,
    }
    base = G.rounded(0, 0, 0, 112, 64, 16, 8)
    base = base.cut(G.rounded(4, 4, 4.5, 104, 56, 11.5, 4))
    for x, y in ((12, 12), (100, 12), (12, 52), (100, 52)):
        base = base.fuse(G.cylinder(x, y, 0, 16, 4.6))
        base = base.cut(G.cylinder(x, y, -0.3, 16.6, 1.7))
        base = base.cut(G.hex_socket(x, y, -0.3, 6.3))
    base = base.cut(G.block(-0.3, 24, 5.0, 4.5, 9, 6.5))
    base = base.fuse(G.block(4, 22, 10.5, 104, 2, 1.5))
    base = base.fuse(G.block(4, 40, 10.5, 104, 2, 1.5))
    for y in (22.15, 40.15):
        base = base.cut(G.block(51.8, y, 10.6, 2.4, 1.7, 1.6))
    for x in (32, 75):
        for y in (2.35, 61.65):
            base = base.cut(G.cylinder(x, y, 13.9, 2.3, 1.25))
    base = base.cut(G.block(100, 22, 11.5, 12.5, 20, 4.7))
    for gx, gy in ((1, 1), (101, 1), (1, 53), (101, 53)):
        base = base.fuse(G.block(gx, gy, 4.5, 9, 10, 7))
    for ry, rh in ((22.5, 1.5), (33.0, 1.5)):
        base = base.fuse(G.block(3.5, ry, 5.0, 3.5, rh, 6.5))
    base = base.clean()
    bridge = G.rounded(28, 0.5, 16.05, 51, 7, 21.95, 2.5)
    bridge = bridge.fuse(G.rounded(28, 56.5, 16.05, 51, 7, 21.95, 2.5))
    bridge = bridge.fuse(G.rounded(28, 0.5, 34, 51, 63, 6, 2.5))
    for x in (32, 75):
        for y in (2.35, 61.65):
            bridge = bridge.fuse(G.cylinder(x, y, 14.2, 2.1, 1.0))
    bridge = bridge.fuse(G.cylinder(35, 32, 40, 0.9, 4.3))
    bridge = bridge.fuse(G.cylinder(71, 32, 40, 0.9, 4.3))
    bridge = bridge.fuse(G.block(66, 38, 40, 2, 6, 0.7))
    bridge = bridge.fuse(G.block(70, 38, 40, 2, 6, 0.7))
    bridge = bridge.fuse(G.block(74, 38, 40, 2, 6, 0.7))
    bridge = bridge.fuse(G.block(33, 38, 40, 4, 6, 0.7))
    bridge = bridge.cut(G.cylinder(35, 32, 33.5, 7.6, 3.0))
    bridge = bridge.cut(G.cylinder(71, 32, 33.5, 7.6, 3.0))
    bridge = bridge.cut(G.block(50, 62.7, 34, 6, 1.0, 3))
    bridge = bridge.clean()
    paddle = G.rounded(8, 25, 12.4, 92, 14, 2.5, 1.2)
    paddle = paddle.cut(G.block(56, 28, 14.3, 30, 8, 0.7))
    paddle = paddle.cut(G.block(20, 28, 14.3, 30, 8, 0.7))
    paddle = paddle.cut(G.cylinder(53, 39, 12.2, 3.0, 2.5))
    paddle = paddle.cut(G.block(94.8, 29.75, 12.75, 5.4, 4.5, 1.75))
    paddle = paddle.clean()
    baffle = G.rounded(52, 10, 15.4, 2, 44, 18.4, 0.5)
    for y in (22.35, 40.35):
        baffle = baffle.fuse(G.block(52, y, 10.9, 2, 1.3, 4.7))
    baffle = baffle.clean()
    grip = G.rounded(100.2, 23, 12.4, 15.8, 18, 3.0, 1.5)
    grip = grip.fuse(G.block(95.2, 30, 13, 5.3, 4, 1.25))
    for i in range(5):
        grip = grip.fuse(G.block(102.5 + i * 2.4, 23.8, 15.4, 1.2, 16.4, 1.1))
    grip = grip.cut(G.cylinder(110, 32, 12.2, 3.4, 2.8))
    grip = grip.clean()
    optics = [
        ("enzyme", 71, "#71d9ae", "Glucose oxidase and the color reporter generate the active signal."),
        ("reference", 35, "#c2a3f0", "The same sample and reporter without glucose oxidase track background change."),
    ]
    pico = G.block(8, 18, 4.7, 51, 21, 1.0)
    usb = G.block(0.7, 24.5, 5.9, 11, 8, 2.4)
    parts = [
        P("dock-base", "Dock base", base, "#2e4a57",
          "Lower dock with carrier ledges, baffle pockets, bridge pin sockets, corner gussets and a USB window.",
          motion=(0, 0.4, 0), layer="Enclosure"),
        P("dock-bridge", "Rounded sensor bridge", bridge, "#9db8c2",
          "Pinned bridge with a triple-tick enzyme aperture, single-bar reference aperture and rear cable notch. Detector mounting and light sealing need a fit check.",
          motion=(0, 1.2, 0), layer="Enclosure"),
        P("paddle", "Paired-well carrier", paddle, "#e8d9b0",
          "Dry holder with enzyme and reference pockets plus a center finger scoop. Mates with the removable ribbed grip.",
          material="PLA", motion=(1.1, 0.5, 0), layer="Cartridge"),
        P("carrier-grip", "Ribbed carrier grip", grip, "#d9c48f",
          "Removable pull with five ribs, a pull hole, and a locating tongue. Check pull retention on a fit print.",
          material="PLA", motion=(1.4, 0.5, 0), layer="Cartridge"),
        P("light-baffle", "Inter-path light baffle", baffle, "#7d97a1",
          "Tab-located partition between the enzyme and reference paths. Check seating, light leakage and crosstalk on the bench.",
          material="PLA", motion=(0, 0.9, 0), layer="Structure"),
        P("pico", "Controller board", pico, "#2b986c",
          "Controller that reads the sensor and reports records over USB.",
          material="FR-4", printable=False, cost=4, motion=(-0.6, 0.3, 0), layer="Electronics"),
        P("usb-port", "USB receptacle", usb, "#aab9bd",
          "Low-voltage power and serial transport connector model.",
          material="Steel and polymer", printable=False, cost=0,
          motion=(-0.6, 0.3, 0), layer="Electronics"),
    ]
    for name, x, hue, role in optics:
        parts.extend([
            P(f"{name}-well", f"{name.title()} well insert",
              G.block(x-10, 28.5, 14.35, 20, 7, 0.5), hue, role,
              material="Assay well envelope", printable=False, motion=(1.1, 0.7, 0), layer="Cartridge"),
            P(f"{name}-optics", f"{name.title()} optical module",
              G.block(x-4, 27, 31.3, 8, 12, 2.5).fuse(G.cylinder(x, 32, 29.3, 2.0, 2.0)), hue,
              f"Detector envelope with lens barrel centered above the {name} aperture and well. The readout measures optical change over time.",
              material="Electronics envelope", printable=False, motion=(0, 0.9, 0), layer="Optics"),
        ])
    return cfg, parts, ["enzyme-well", "enzyme-optics", "pico", "usb-port"], ["dock-bridge"], 16.45


def build_afterdark():
    cfg = {
        "name": "AfterDark",
        "profile": "Three-position carousel for completed cortisol assay wells and an optical reference",
        "stations": ["night-one", "night-two", "reference"],
        "cardLength": 68,
    }
    center = 43
    base = G.cylinder(center, center, 0, 6, 42)
    base = base.fuse(G.cylinder(center, center, 5.8, 6.5, 4))
    # Fixed emitter sits in the base below the optical station.
    base = base.cut(G.cylinder(65, center, 3, 3.3, 5.5)).clean()
    rotor = G.cylinder(center, center, 7, 5, 34)
    rotor = rotor.cut(G.cylinder(center, center, 6.8, 5.5, 4.35))
    # Angular stations spaced 120 degrees apart at a common read radius.
    stations = [(65, 43), (32, 62.05), (32, 23.95)]
    for x, y in stations:
        rotor = rotor.cut(G.cylinder(x, y, 6.8, 5.5, 5.2))
        rotor = rotor.cut(G.cylinder(x, y, 10, 2.2, 6.6))
    rotor = rotor.clean()
    hood = G.block(77, 35, 6.05, 5, 16, 21)
    hood = hood.fuse(G.block(58, 35, 22.5, 24, 16, 6))
    hood = hood.cut(G.cylinder(65, 43, 22.3, 2.9, 3.9)).clean()
    parts = [
        P("base", "Reader base and axle", base, "#384970",
          "Supports the rotating carrier and seats the light source at one read station.",
          motion=(0, -0.4, 0), layer="Enclosure"),
        P("rotor", "Three-position assay carousel", rotor, "#785ecd",
          "Three angular positions share the same optical path. Prototype the indexing outside the assay first.",
          motion=(-0.65, 0.45, 0), layer="Cartridge"),
        P("hood", "Detector bridge", hood, "#536599",
          "Holds the detector above the fixed emitter. Final baffling and part fit need a bench check.",
          motion=(0.65, 1.05, 0), layer="Enclosure"),
        P("emitter", "Optical emitter envelope", G.cylinder(65, 43, 3.15, 2.55, 4.4),
          "#a1b9ff", "Illuminate the selected well from below at the assay's measurement band.",
          material="Electronics envelope", printable=False, motion=(0.5, 0.15, 0), layer="Optics"),
        P("detector", "Detector envelope", G.cylinder(65, 43, 22.55, 2.4, 3.5),
          "#a1b9ff", "Measures light transmitted through the selected well.",
          material="Electronics envelope", printable=False, motion=(0.65, 1.2, 0), layer="Optics"),
    ]
    labels = [("night-one", "Night one assay insert", "#f5c55c"), ("night-two", "Night two assay insert", "#dc8c35"),
              ("reference", "Optical reference insert", "#c8d7ff")]
    for (x, y), (part_id, name, color) in zip(stations, labels):
        insert = G.cylinder(x, y, 7.3, 4.4, 4.8).fuse(G.cylinder(x, y, 10.2, 1.8, 6.25)).clean()
        parts.append(P(part_id, name, insert, color, "Envelope for a compatible commercial well or dry reference.",
                       material="Assay insert envelope", printable=False, motion=(-0.65, 0.85, 0), layer="Cartridge"))
    return cfg, parts, ["emitter", "night-one", "detector"], ["hood"], 10.55


def build_tearscan():
    cfg = {
        "name": "TearScan",
        "profile": ("Upright camera tower with a sliding tear test cassette "
                      "under a visible optical hood"),
        "stations": ["lane-a", "lane-b", "white"],
        "cardLength": 70,
    }
    base = G.rounded(0, 0, 0, 90, 70, 12, 8)
    base = base.cut(G.rounded(6, 40, 4, 50, 24, 8.2, 3))
    base = base.clean()
    column = G.block(8, 52, 12.05, 20, 14, 49.9)
    stage = G.block(10, 14, 12.05, 76, 2, 2.5)
    stage = stage.fuse(G.block(10, 50, 12.05, 76, 2, 2.5))
    stage = stage.fuse(G.block(82, 14, 12.05, 4, 38, 2.5))
    stage = stage.clean()
    tray = G.rounded(10, 18, 12.6, 70, 30, 3, 1.5)
    tray = tray.fuse(G.rounded(78, 22, 14.7, 18, 22, 3.2, 2))
    tray = tray.cut(G.block(20, 24, 15.0, 20, 8, 0.7))
    tray = tray.cut(G.block(46, 24, 15.0, 20, 8, 0.7))
    tray = tray.clean()
    head = G.block(8, 30, 87.05, 24, 30, 10)
    head = head.fuse(G.block(25, 18, 85, 40, 38, 3))
    head = head.fuse(G.block(25, 18, 62, 40, 2.5, 26))
    head = head.fuse(G.block(25, 53.5, 62, 40, 2.5, 26))
    head = head.fuse(G.block(25, 18, 62, 2.5, 38, 26))
    head = head.fuse(G.block(62.5, 18, 62, 2.5, 38, 26))
    head = head.clean()
    cam = G.block(38, 28, 80.5, 14, 14, 2.0)
    cam = cam.fuse(G.cylinder(45, 35, 78.0, 2.7, 4))
    cam = cam.clean()
    pico = G.block(9, 43, 4.2, 46, 18, 1.0)
    usb = G.block(20, 52, 5.4, 6, 4, 2.4)
    parts = [
        P("tower-base", "Tower base", base, "#273841",
          "Tower footing with an electronics pocket and the slide stage footprint.",
          motion=(0, 0.4, 0), layer="Enclosure"),
        P("tower-column", "Tower column", column, "#526972",
          "Upright column that carries the camera head over the sliding cassette.",
          motion=(0, 0.7, 0), layer="Structure"),
        P("slide-stage", "Slide stage", stage, "#6b8a94",
          "U-shaped guide stage that registers the sliding test cassette.",
          motion=(0, 0.55, 0), layer="Structure"),
        P("slide-cassette", "Sliding test cassette", tray, "#af92e5",
          "Sliding tear test cassette with two read lanes and a finger grip.",
          motion=(1.1, 0.5, 0), layer="Cartridge"),
        P("camera-head", "Camera head and hood", head, "#d6cce8",
          "Overhanging camera head forming the visible open-bottom optical hood.",
          invert=True, motion=(0, 1.4, 0), layer="Enclosure"),
        P("camera-module", "Camera module", cam, "#3b8299",
          "Camera board and lens model mounted inside the hood above the cassette.",
          material="FR-4", printable=False, cost=9.5,
          motion=(0, 1.0, 0), layer="Optics"),
        P("pico", "Controller board", pico, "#2b986c",
          "Controller that reads the camera module and reports records over USB.",
          material="FR-4", printable=False, cost=4,
          motion=(-0.6, 0.3, 0), layer="Electronics"),
        P("usb-port", "USB receptacle", usb, "#aab9bd",
          "Low-voltage power and serial transport connector model.",
          material="Steel and polymer", printable=False, cost=0,
          motion=(-0.6, 0.3, 0), layer="Electronics"),
    ]
    return cfg, parts, ["slide-cassette", "camera-module", "pico", "usb-port"], ["camera-head"], 63.0


def render_preview(items, path, size=(720, 470), *, dark=False):
    W, H = size
    az, el = math.radians(38), math.radians(27)
    ca, sa = math.cos(az), math.sin(az)
    ce, se = math.cos(el), math.sin(el)
    L = np.array([0.45, 0.40, 0.80])
    L = L / np.linalg.norm(L)
    lx1 = L[0] * ca - L[1] * sa
    ly1 = L[0] * sa + L[1] * ca
    ly2 = ly1 * ce - L[2] * se
    lz2 = ly1 * se + L[2] * ce
    geoms = []
    for shape, color in items:
        verts, tris = shape.tessellate(0.18, 0.25)
        v = np.array([tuple(p) for p in verts], dtype=float)
        f = np.asarray(tris, dtype=np.int64).reshape(-1, 3)
        x1 = v[:, 0] * ca - v[:, 1] * sa
        y1 = v[:, 0] * sa + v[:, 1] * ca
        y2 = y1 * ce - v[:, 2] * se
        z2 = y1 * se + v[:, 2] * ce
        p1 = v[f[:, 0]]
        p2 = v[f[:, 1]]
        p3 = v[f[:, 2]]
        n = np.cross(p2 - p1, p3 - p1)
        nl = np.linalg.norm(n, axis=1)
        nl[nl == 0.0] = 1.0
        nn = n / nl[:, None]
        nx1 = nn[:, 0] * ca - nn[:, 1] * sa
        ny1 = nn[:, 0] * sa + nn[:, 1] * ca
        ny2 = ny1 * ce - nn[:, 2] * se
        nz2 = ny1 * se + nn[:, 2] * ce
        keep = ny2 < 0.0
        diff = np.clip(nx1 * lx1 + ny2 * ly2 + nz2 * lz2, 0.0, 1.0)
        shade = 0.52 + 0.48 * diff
        base = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)], dtype=float)
        cols = np.clip(base[None, :] * shade[:, None], 0, 255).astype(np.uint8)
        depth = y2[f].mean(axis=1)
        proj = np.stack([x1, z2], axis=1)
        geoms.append((proj, f, cols, depth, keep))
    pts = np.vstack([g[0] for g in geoms])
    minx, miny = pts.min(axis=0)
    maxx, maxy = pts.max(axis=0)
    cx, cy = (minx + maxx) / 2.0, (miny + maxy) / 2.0
    spanx = max(maxx - minx, 1e-9)
    spany = max(maxy - miny, 1e-9)
    scale = min((W - 90) / spanx, (H - 120) / spany)
    img = Image.new("RGB", (W, H))
    top, bot = ((30, 28, 50), (12, 15, 28)) if dark else ((244, 248, 247), (210, 224, 222))
    bg = ImageDraw.Draw(img)
    for yy in range(H):
        t = yy / (H - 1)
        bg.line([(0, yy), (W, yy)],
                fill=(int(top[0] + (bot[0] - top[0]) * t),
                      int(top[1] + (bot[1] - top[1]) * t),
                      int(top[2] + (bot[2] - top[2]) * t)))
    shx = W / 2.0
    shy = H / 2.0 + (maxy - cy) * scale + 26.0
    rx = spanx * scale * 0.40
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(overlay).ellipse([shx - rx, shy - 14, shx + rx, shy + 14],
                                    fill=(120, 140, 138, 70))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(img)
    faces = []
    for proj, f, cols, depth, keep in geoms:
        idx = np.nonzero(keep)[0]
        for i in idx:
            tri = proj[f[i]]
            px = (tri[:, 0] - cx) * scale + W / 2.0
            py = H / 2.0 - (tri[:, 1] - cy) * scale - 8.0
            faces.append((float(depth[i]),
                          [(float(px[0]), float(py[0])),
                           (float(px[1]), float(py[1])),
                           (float(px[2]), float(py[2]))],
                          (int(cols[i][0]), int(cols[i][1]), int(cols[i][2]))))
    faces.sort(key=lambda t: t[0])
    for _, poly, col in faces:
        draw.polygon(poly, fill=col, outline=col)
    img.save(path, "WEBP", quality=90)
    return len(faces)


BUILDERS = {
    "sipsense": build_sipsense,
    "afterdark": build_afterdark,
    "tearscan": build_tearscan,
}


def generate_concept(cid, builder):
    cfg, parts, route, cover, gap = builder()
    out = CAD_OUT / cid
    out.mkdir(parents=True, exist_ok=True)
    manifest, part_files = G.model_assets(parts, out, cfg)
    ids = [p["id"] for p in manifest["parts"]]
    missing_route = [k for k in route if k not in ids]
    missing_cover = [k for k in cover if k not in ids]
    if missing_route or missing_cover:
        raise RuntimeError(f"{cid}: unknown signal/cover ids "
                           f"{missing_route} {missing_cover} vs {ids}")
    manifest["signalRoute"] = list(route)
    manifest["coverParts"] = list(cover)
    manifest["opticsGapMm"] = round(float(gap), 3)
    if cid == "sipsense":
        manifest["designRevision"] = "C"
        enzyme_route = ["enzyme-well", "enzyme-optics", "pico", "usb-port"]
        reference_route = ["reference-well", "reference-optics", "pico", "usb-port"]
        for key in (*enzyme_route, *reference_route):
            if key not in ids:
                raise RuntimeError(f"sipsense: unknown signalRoutes id {key} vs {ids}")
        manifest["signalRoutes"] = {"enzyme": list(enzyme_route), "reference": list(reference_route)}
    manifest_file = out / "manifest.json"
    manifest_file.write_text(json.dumps(manifest, indent=2) + "\n")
    print_guide = out / "PRINT.md"
    printable = [part for part in manifest["parts"] if part["printable"]]
    print_guide.write_text(
        f"# {manifest['name']} mechanical model\n\n"
        "Digitally checked geometry. Print a fit sample before committing to a full build. "
        "Printed cartridges are dry fit models. Use commercially supplied sample-contact hardware for analytical work.\n\n"
        "STL units are millimeters. Orient the supplied STLs flat on the build plane. "
        "Use the placed STEP assembly to identify component positions.\n\n"
        + "\n".join(f"- {part['name']} · {part['id']}.stl" for part in printable)
        + "\n"
    )
    with ZipFile(out / "engineering-package.zip", "w", ZIP_DEFLATED) as package:
        for path in [*part_files, manifest_file, out / "assembly.glb", out / "assembly.step", print_guide]:
            package.write(path, path.name)
        for path in [Path(__file__), HERE / "generate.py", HERE / "designs.json", HERE / "requirements.txt"]:
            package.write(path, "cad/" + path.name)
    PREVIEW_OUT.mkdir(parents=True, exist_ok=True)
    hues = {p["id"]: p["hue"] for p in manifest["parts"]}
    items = [(part.shape, hues[part.id]) for part in parts]
    preview = PREVIEW_OUT / f"{cid}.webp"
    drawn = render_preview(items, preview, dark=cid == "afterdark")
    files = sorted(p.name for p in out.iterdir())
    summary = {
        "id": cid,
        "name": manifest["name"],
        "parts": len(manifest["parts"]),
        "printable": sum(1 for p in manifest["parts"] if p["printable"]),
        "pairsChecked": manifest["pairwisePairsChecked"],
        "collisions": manifest["pairwisePositiveVolumeCollisions"],
        "signalRoute": manifest["signalRoute"],
        "coverParts": manifest["coverParts"],
        "opticsGapMm": manifest["opticsGapMm"],
        "signalRoutes": manifest.get("signalRoutes"),
        "files": files,
        "previewTriangles": drawn,
        "previewBytes": preview.stat().st_size,
        "assemblyGlbBytes": (out / "assembly.glb").stat().st_size,
        "assemblyStepBytes": (out / "assembly.step").stat().st_size,
    }
    print(json.dumps(summary), flush=True)
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("concepts", nargs="*", help="Model IDs. Omit to generate all three.")
    ids = parser.parse_args().concepts or list(BUILDERS)
    for cid in ids:
        if cid not in BUILDERS:
            parser.error(f"Unknown model ID: {cid}")
    CAD_OUT.mkdir(parents=True, exist_ok=True)
    results = [generate_concept(cid, BUILDERS[cid]) for cid in ids]
    print(json.dumps({"done": [r["id"] for r in results]}), flush=True)


if __name__ == "__main__":
    main()
