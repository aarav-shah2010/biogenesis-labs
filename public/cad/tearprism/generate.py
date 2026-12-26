"""Parametric, millimeter CAD generator for seven optical demonstrators.

Run from any directory with Python 3.12 and cad/requirements.txt installed.
STL parts are laid on the print plane, STEP keeps assembly coordinates, and
GLB uses meters, Y-up, Z-front. Only printable parts get individual STLs.
"""
from __future__ import annotations

import argparse
import itertools
import json
import math
import shutil
import zipfile
from dataclasses import dataclass
from pathlib import Path
from xml.sax.saxutils import escape

import cadquery as cq
import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial
from OCP.BOPAlgo import BOPAlgo_ArgumentAnalyzer

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / "designs.json").read_text())
OUTPUT = ROOT.parent / "public" / "cad"
TOL = 0.065
WALL = 2.5
PLATE = 2.7
CARD_T = 3.0
PCB_X, PCB_Y = 51, 21
OPT_X, OPT_Y = 20.44, 20.28
BED = (180, 180, 180)
FORMAT = "BioGenesis CAD rev A"
FASTENERS = "4 × M3 button-head screws and M3 hex nuts; check the exact stack on your calibration print"


@dataclass
class Part:
    id: str
    name: str
    shape: cq.Shape
    color: str
    role: str
    material: str = "PLA"
    printable: bool = True
    cost: float = 0
    invert: bool = False
    motion: tuple = (0, 1, 0)
    layer: str = "Structure"


def block(x, y, z, dx, dy, dz):
    return cq.Solid.makeBox(dx, dy, dz, cq.Vector(x, y, z))


def rounded(x, y, z, dx, dy, dz, radius):
    return (cq.Workplane("XY", origin=(x+dx/2, y+dy/2, z)).rect(dx, dy)
            .extrude(dz).edges("|Z").fillet(radius).val())


def cylinder(x, y, z, height, radius):
    return cq.Solid.makeCylinder(radius, height, cq.Vector(x, y, z))


def hex_socket(x, y, z, height):
    return (cq.Workplane("XY", origin=(x, y, z)).polygon(6, 6.85)
            .extrude(height).val())


def size(shape):
    bb = shape.BoundingBox()
    return [round(v, 3) for v in (bb.xlen, bb.ylen, bb.zlen)]


def fastener_positions(L, D):
    return [(8, 9), (L - 8, 9), (8, D - 9), (L - 8, D - 9)]


def instrument(config):
    L, D, H, R = [config[k] for k in ("length", "depth", "height", "radius")]
    W, C = config["cardWidth"], config["cardLength"]
    cy, bx = D / 2, L - 29
    split = H - 24
    rail_floor = split + PLATE
    card_z = rail_floor + .15
    mount_z = card_z + 8.6
    optic_top = H - PLATE
    pcb_y = D / 2 - PCB_Y / 2
    screws = fastener_positions(L, D)
    base = rounded(0, 0, 0, L, D, split, R)
    base = base.cut(rounded(WALL, WALL, 2.9, L-2*WALL, D-2*WALL, split, R-WALL))
    for x, y in screws:
        base = base.fuse(cylinder(x, y, 0, split, 4.6))
        base = base.cut(cylinder(x, y, -.3, split+.6, 1.70), hex_socket(x, y, -.3, 6.3))
    # Pico aligns with the left-wall USB opening. Use low-profile adhesive strips within the cradle.
    for x in (5.0, 49.0):
        base = base.fuse(block(x, pcb_y-1.1, 2.4, 5, PCB_Y+2.2, 2.0))
    base = base.cut(block(-.3, pcb_y + PCB_Y/2 - 6.5, 3.6, 4.4, 13, 8.9))
    base = base.cut(block(-.3, D/2+PCB_Y/2+2, 5.4, 4.4, 4.2, 3.4))
    base = base.clean()
    table = rounded(.2, .2, split, L-.4, D-.4, PLATE, R-.15)
    for x, y in screws:
        table = table.cut(cylinder(x, y, split-.1, PLATE+.2, 1.72))
    # Rails sit outside the card. Their lateral clearances are 0.40 mm per side.
    for y in (cy-W/2-2.2, cy+W/2+.4):
        table = table.fuse(block(L-C+6, y, rail_floor-.22, C-14, 1.8, 2.7))
    table = table.cut(block(bx-13.5, cy+W/2+3, split-.1, 13, 8, PLATE+.2)).clean()
    hood = rounded(0, 0, rail_floor, L, D, H-rail_floor, R)
    hood = hood.cut(rounded(WALL, WALL, rail_floor-.22, L-2*WALL, D-2*WALL, H-rail_floor-PLATE+.22, R-WALL))
    port_w = W+1.15
    hood = hood.cut(block(L-WALL-.35, cy-port_w/2, rail_floor-.08, WALL+.7, port_w, CARD_T+1.25))
    for x, y in screws:
        hood = hood.fuse(cylinder(x, y, rail_floor, H-rail_floor, 4.5))
        hood = hood.cut(cylinder(x, y, rail_floor-.1, H-rail_floor+.3, 1.74))
        hood = hood.cut(cylinder(x, y, H-2.2, 2.4, 3.25))
    # Decorative recessed top plaque plus a shallow bypass key, clear of optical PCB.
    badge_x = R+1
    badge_y = D/2-10
    hood = hood.cut(rounded(badge_x, badge_y, H-.9, 29, 20, 1.15, 3)).clean()
    badge = rounded(badge_x+.25, badge_y+.25, H-.87, 28.5, 19.5, .85, 2.75)
    cx0 = L-C+8
    carrier = rounded(cx0, cy-W/2, card_z, C, W, CARD_T, 3.6)
    grip_x = L+3.5
    handle = rounded(grip_x, cy-(W+8)/2, card_z, 12.5, W+8, CARD_T+1.3, 3.1)
    carrier = carrier.fuse(handle)
    carrier = carrier.cut(block(cx0+3, cy-W/2+3.1, card_z+CARD_T-.55, C-18, W-6.2, .67))
    # Edge nicks are visual index marks for the manual operator.
    station_pitch = min(13, (C-20)/len(config["stations"]))
    for index, _ in enumerate(config["stations"]):
        sx = bx-index*station_pitch
        carrier = carrier.cut(cylinder(sx, cy+W/2+.1, card_z-.1, CARD_T+.2, 1.2))
    carrier = carrier.clean()
    bracket = rounded(bx-14, cy-14, mount_z, 28, 28, optic_top-mount_z, 3)
    pocket_z = mount_z+1.7
    bracket = bracket.cut(block(bx-(OPT_X+1.12)/2, cy-(OPT_Y+1.12)/2, pocket_z, OPT_X+1.12, OPT_Y+1.12, optic_top-pocket_z+.3))
    bracket = bracket.cut(cylinder(bx, cy, mount_z-.1, 2.0, 8.5))
    bracket = bracket.cut(block(bx-8, cy+9, mount_z+2, 16, 6, optic_top-mount_z)).clean()
    card = rounded(cx0+4, cy-W/2+3.6, card_z+CARD_T-.54, C-20, W-7.2, .35, 2)
    pico = block(5.2, pcb_y, 4.45, PCB_X, PCB_Y, 1.0)
    chip = rounded(26, pcb_y+7.35, 5.48, 9, 9, 1, .7)
    usb = rounded(3.62, pcb_y + PCB_Y/2 - 4.2, 5.5, 6.72, 8.4, 2.6, .65)
    optics = rounded(bx-OPT_X/2, cy-OPT_Y/2, pocket_z+.02, OPT_X, OPT_Y, 1.55, 1.4)
    detector = rounded(bx-2.75, cy-2.3, pocket_z-.85, 5.5, 4.6, .84, .5)
    core = [
        Part("base", "Lower enclosure", base, "#273841", "Supports the controller and defines the USB port and four captive nut pockets.", layer="Enclosure"),
        Part("rail-deck", "Optical guide deck", table, "#526972", "Registration rails hold the dry card under the detector. The rear opening passes the small wire harness.", motion=(0, .62, 0)),
        Part("hood", "Light exclusion hood", hood, config["lid"], "Reduces ambient light and maintains the relationship between the optical carrier and the indexed card.", invert=True, motion=(0, 1.45, 0), layer="Enclosure"),
        Part("badge", "Instrument badge", badge, config["accent"], "Press-fits into the shallow recess with removable double-sided tape.", motion=(-.65, 1.5, 0), layer="Enclosure"),
        Part("carrier", "Indexed card carrier", carrier, config["accent"], "The handle and index nicks let the operator present each dry reference zone to one detector.", motion=(1.1, .50, 0), layer="Cartridge"),
        Part("bridge", "Optics cradle", bracket, "#425960", "Seats the #1334 board downward behind the round aperture. Secure to the hood underside using thin, insulated removable tape.", motion=(0, 1, 0), layer="Optics"),
        Part("reference-card", "Dry optical reference", card, "#eadcbc", "Replaceable printed reference target. Optical density on the paper is the measured surrogate.", material="Card stock", printable=False, cost=.35, motion=(1.4,.88,0),layer="Cartridge"),
        Part("pico", "Raspberry Pi Pico", pico, "#2b986c", "Reads RGBC over I²C and emits local measurement records over USB.", material="FR-4", printable=False, cost=4, motion=(-.62,.30,0),layer="Electronics"),
        Part("controller-ic", "RP2040 package", chip, "#252c39", "Microcontroller package shown for placement context.", material="Packaged IC", printable=False, cost=0, motion=(-.62,.30,0),layer="Electronics"),
        Part("usb-port", "Micro USB receptacle", usb, "#aab9bd", "Low-voltage power and serial transport. The actual cable bend radius requires a fit check.", material="Steel and polymer", printable=False, cost=0, motion=(-.62,.30,0),layer="Electronics"),
        Part("tcs34725", "Adafruit #1334 color sensor", optics, "#3b8299", "White LED and RGBC channels acquire the optical response at each index.", material="FR-4", printable=False, cost=7.95, motion=(0, .90, 0),layer="Optics"),
        Part("photodiode-package", "Optical detector package", detector, "#d9a36d", "RGB and broadband clear channels capture reflected light from the same spot.", material="Packaged IC", printable=False, cost=0, motion=(0, .90, 0),layer="Optics"),
    ]
    if config["name"] == "LactaPatch":
        fixture = rounded(-4, -6, -4, L+8, D+12, 4, 19)
        for x in (15, L-15):
            for y in (-3.5, D+3.5):
                fixture = fixture.cut(cylinder(x,y,-4.2,4.5,1.7))
        core.append(Part("fixture","Benchtop mounting plate",fixture,"#528397","Bolts to a benchtop motion fixture. The demonstrator is never worn.",motion=(0,-.65,0)))
    return core


def mesh(shape, *, meters=False):
    vertices, triangles = shape.tessellate(TOL, .12)
    coords = np.asarray([tuple(v) for v in vertices], dtype=float)
    if meters:
        coords = coords[:, [0, 2, 1]] * np.array([.001, .001, -.001])
    result = trimesh.Trimesh(vertices=coords, faces=np.asarray(triangles, dtype=int), process=True, validate=True)
    if result.volume < 0:
        result.invert()
    return result


def rgb(hex_value):
    return [int(hex_value[i:i+2], 16) for i in (1,3,5)] + [255]


def print_orientation(part):
    shape = part.shape.rotate((0,0,0),(1,0,0),180) if part.invert else part.shape
    bb = shape.BoundingBox()
    return shape.translate((-bb.xmin, -bb.ymin, -bb.zmin))


def archive(folder, filename, paths):
    with zipfile.ZipFile(folder/filename, "w", zipfile.ZIP_DEFLATED) as zipped:
        for path in paths:
            zipped.write(path, path.relative_to(folder))


def model_assets(parts, out, config, *, exhibit=False):
    scene = trimesh.Scene()
    assembly = cq.Assembly(name="biogenesis-assembly")
    results = []
    collisions = []
    part_files = []
    for part in parts:
        if not part.shape.isValid() or len(part.shape.Solids())!=1:
            raise RuntimeError(f"Invalid single solid: {part.id}")
        analyzer = BOPAlgo_ArgumentAnalyzer()
        analyzer.SetShape1(part.shape.wrapped)
        analyzer.SelfInterMode = True
        analyzer.Perform()
        if analyzer.HasFaulty():
            raise RuntimeError(f"B-rep surface self-interference: {part.id}")
        placed = mesh(part.shape, meters=True)
        placed.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(baseColorFactor=rgb(part.color), metallicFactor=.08, roughnessFactor=.44))
        scene.add_geometry(placed, node_name=part.id, geom_name=part.id)
        assembly.add(part.shape, name=part.id, color=cq.Color(*[v/255 for v in rgb(part.color)[:3]]))
        dims = size(part.shape)
        volume = part.shape.Volume()
        price = part.cost
        checks = None
        if part.printable:
            oriented = print_orientation(part)
            m = mesh(oriented)
            edges = np.bincount(m.edges_unique_inverse)
            checks = {"watertight":bool(m.is_watertight),"windingConsistent":bool(m.is_winding_consistent),"brepSelfInterference":False,"openEdges":int(np.sum(edges==1)),"nonManifoldEdges":int(np.sum(edges>2)),"triangles":int(len(m.faces)),"stlBoundsMm":[round(float(v),3) for v in m.extents],"fits180mmCube":bool(np.all(m.extents <= BED)),"brepValid":True}
            if not (checks["watertight"] and checks["windingConsistent"] and checks["fits180mmCube"] and np.all(edges==2)):
                raise RuntimeError(f"Mesh quality failure {part.id} {checks}")
            if np.max(np.abs(np.array(size(oriented)) - m.extents)) > .15:
                raise RuntimeError(f"STL scale mismatch {part.id}")
            step = out/f"{part.id}.step"
            stl = out/f"{part.id}.stl"
            m.export(stl)
            cq.exporters.export(oriented, str(step))
            stepshape = cq.importers.importStep(str(step)).val()
            if not stepshape.isValid() or abs(stepshape.Volume()-volume)>.02:
                raise RuntimeError(f"STEP round-trip failure for {part.id}")
            part_files.extend([step,stl])
            price = round(1.24*volume/1000*.48 * .026,2)
        results.append({"id":part.id,"name":part.name,"hue":part.color,"dimensionsMm":dims,"layer":part.layer,"material":part.material,"function":part.role,"costUsd":price,
                        "explode":list(part.motion),"printable":part.printable,"orientation":"Roof on build plate" if part.invert else "Largest flat face on build plate","checks":checks,"massEstimateG":round(1.24*volume/1000*.48,1) if part.printable else None})
    for a,b in itertools.combinations(parts,2):
        overlap = a.shape.intersect(b.shape).Volume()
        if overlap > .02:
            collisions.append({"parts":[a.id,b.id],"volumeMm3":round(overlap,3)})
    if collisions:
        raise RuntimeError(f"{config['name']} has positive-volume intersections: {collisions}")
    (out/"assembly.glb").write_bytes(scene.export(file_type="glb"))
    assembly.export(str(out/"assembly.step"))
    returned = cq.importers.importStep(str(out/"assembly.step")).val()
    if not returned.isValid() or len(returned.Solids()) != len(parts):
        raise RuntimeError(f"Assembly STEP round-trip lost or invalidated a solid in {config['name']}")
    installed = trimesh.load_scene(out/"assembly.glb")
    if set(installed.graph.nodes_geometry) != {part.id for part in parts}:
        raise RuntimeError(f"GLB export lost part identities for {config['name']}")
    bounds = cq.Compound.makeCompound([part.shape for part in parts]).BoundingBox()
    dimensions = np.array([bounds.xlen,bounds.ylen,bounds.zlen])
    if not np.allclose(installed.extents*1000,dimensions[[0,2,1]],atol=.17):
        raise RuntimeError(f"GLB scale mismatch, {installed.extents}, {dimensions}")
    manifest = {"name":config["name"],"description":config["profile"],"revision":FORMAT,"units":"mm","glbUnits":"m","dimensionsMm":[round(v,2) for v in dimensions],"parts":results,
                "stationOrder":config.get("stations",[]),"pairwisePositiveVolumeCollisions":collisions,"pairwisePairsChecked":len(parts)*(len(parts)-1)//2,
                "status":"Digitally checked · physically untested","printBedMm":BED,
                "limits":"Under-0.02 mm³ overlaps are treated as numerical contact. B-rep validity and self-interference, STL manifold/orientation, print scale and modeled-part overlap are checked. An independent tessellated triangle self-intersection audit and cable installation paths need follow-up. Printer and material tolerances need a fit print."}
    if not exhibit:
        manifest["cardPitchMm"] = min(13, (config["cardLength"]-20)/len(config["stations"]))
        manifest["opticsGapMm"] = 8.6 + 1.7 - .85 - CARD_T + .54
    (out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    return manifest,part_files


def dim_svg(config, manifest, out, exhibit=False):
    if exhibit:
        L,D,H = manifest["dimensionsMm"]
        R = 12
    else:
        L,D,H,R = [config[k] for k in ("length","depth","height","radius")]
    S = min(2.55, 413/L, 122/D, 122/H)
    l,d,h,rad = [v*S for v in (L,D,H,R)]
    parts = "".join(
        f'<text x="25" y="{478+i*20}" font-size="13">{escape(p["name"])}</text>'
        f'<text x="325" y="{478+i*20}" font-size="13">{" × ".join(f"{x:g}" for x in p["dimensionsMm"])}</text>'
        f'<text x="608" y="{478+i*20}" font-size="12">{escape(p["material"])}</text>'
        for i,p in enumerate(manifest["parts"])
    )
    xl, yt = 75, 146
    xf, yf = 75, 401-h
    arrow = 'marker-start="url(#tip)" marker-end="url(#tip)"'
    def dim(x1,y1,x2,y2,label,tx,ty):
        return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" {arrow} stroke="#40636d" stroke-width="1"/><text x="{tx}" y="{ty}" font-size="14" fill="#173842">{label:g} mm</text>'
    dims = (dim(xl,yt-15,xl+l,yt-15,L,xl+l/2-26,yt-22)
            + dim(xl-19,yt,xl-19,yt+d,D,12,yt+d/2)
            + dim(xf+l+20,yf,xf+l+20,yf+h,H,xf+l+26,yf+h/2))
    screw = ""
    if not exhibit:
        screw = "".join(f'<circle cx="{xl+x*S}" cy="{yt+y*S}" r="{1.74*S}" fill="white" stroke="#2d4e56"/>' for x,y in fastener_positions(L,D))
    holder = "" if exhibit else f'<rect x="{xl+l-12}" y="{yt+d/2-config["cardWidth"]*S/2}" width="37" height="{config["cardWidth"]*S}" rx="3" fill="{config["accent"]}" stroke="#2d4e56"/>'
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="816" height="{510+len(manifest["parts"])*20}" viewBox="0 0 816 {510+len(manifest["parts"])*20}" role="img">
<title>{escape(config["name"])} dimensioned outline and part envelope drawing</title>
<defs><marker id="tip" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto-start-reverse"><path d="M0 0L6 3.5L0 7Z" fill="#40636d"/></marker></defs>
<rect width="816" height="100%" fill="white"/><g font-family="Arial,sans-serif" fill="#142b31">
<path d="M25 80H792" stroke="#9ab0b4"/>
<text x="25" y="44" font-size="27" font-weight="bold">{escape(config["name"])}</text>
<text x="25" y="66" font-size="13">{FORMAT} | engineering outline | dimensions in millimeters | digitally checked</text>
<text x="25" y="107" font-size="14" font-weight="bold">TOP PLAN</text>
<rect x="{xl}" y="{yt}" width="{l}" height="{d}" rx="{rad}" fill="#cfdfdf" stroke="#2d4e56"/>
{holder}{screw}
<text x="564" y="116" font-size="14" font-weight="bold">BUILD NOTES</text>
<text x="564" y="145" font-size="13">{'Full-scale exhibit envelope' if exhibit else 'Shut enclosure, carrier installed'}</text>
<text x="564" y="167" font-size="13">{'Outline only. Lay out panels from plan.' if exhibit else 'Nominal wall 2.50 mm'}</text>
<text x="564" y="189" font-size="13">{'Physical assembly remains untested.' if exhibit else 'Rails allow 0.40 mm per side.'}</text>
<text x="564" y="211" font-size="13">{'Review current TSA event rules.' if exhibit else 'Cross-hole Ø3.4 mm nominal.'}</text>
<text x="564" y="233" font-size="13">Refer to STEP for solid geometry.</text>
<text x="25" y="{yf-11}" font-size="14" font-weight="bold">FRONT ELEVATION</text>
<rect x="{xf}" y="{yf}" width="{l}" height="{h}" fill="#e1e9e7" stroke="#2d4e56"/>
{dims}
<path d="M25 430H792 M25 455H792" stroke="#9ab0b4"/>
<text x="25" y="447" font-size="13" font-weight="bold">COMPONENT</text><text x="325" y="447" font-size="13" font-weight="bold">X × Y × Z, mm</text><text x="608" y="447" font-size="13" font-weight="bold">MATERIAL</text>
{parts}</g></svg>'''
    (out/"engineering-drawing.svg").write_text(svg+"\n")


def reference_svg(config, manifest, out):
    """Print mat of inert swatches in the CAD carrier pocket coordinate system."""
    length, width = config["cardLength"] - 20, config["cardWidth"] - 7.2
    start = 15
    pitch = manifest["cardPitchMm"]
    stations = config["stations"]
    rows = [("A • reference",.34),("B • intermediate",.62),("C • strong",.87),
            ("D • discordant or shifted",.64),("E • white and blank",0)]
    labels = "".join(f'<text x="{5+i*45}" y="{20+(i//4)*4}" font-size="2.6">{i+1}  {escape(station)}</text>' for i,station in enumerate(stations))
    cards=[]
    for k,(label,level) in enumerate(rows):
        y=29+k*(width+6)
        inner = []
        for i,station in enumerate(stations):
            if station=="white":
                continue
            cx=start+length-21-i*pitch
            if not 0<cx-start<length: raise RuntimeError(f"Reference {config['name']} zone outside card")
            distortion = .20 if k == 3 and i == 1 else 1
            offset = 2.8 if k == 3 and i == 0 and len(stations)>2 else 0
            amount = level * (1-i*.11) * distortion
            if station=="blank":
                amount = 0
            color = f'#{int(250-163*amount):02x}{int(250-183*amount):02x}{int(250-198*amount):02x}'
            if amount:
                inner.append(f'<rect x="{cx-5+offset}" y="{y+1.5}" width="10" height="{width-3}" rx="0.7" fill="{color}"/>')
        cards.append(f'<text x="5" y="{y-1.3}" font-size="2.7">{label}</text><rect x="{start}" y="{y}" width="{length}" height="{width}" rx="2" fill="white" stroke="#a9b9b9" stroke-width=".25"/>{"".join(inner)}')
    height=38+len(rows)*(width+6)+18
    text=f'''<svg xmlns="http://www.w3.org/2000/svg" width="190mm" height="{height}mm" viewBox="0 0 190 {height}">
<rect width="190" height="{height}" fill="white"/>
<g font-family="Arial,sans-serif" fill="#142b31">
<text x="5" y="7" font-size="4.6" font-weight="bold">{escape(config["name"])} dry optical reference strips</text>
<text x="5" y="13" font-size="2.7">Print at actual size (100%). These cards demonstrate reflectance. Dye values are nominal design levels.</text>
{labels}
{"".join(cards)}
<text x="5" y="{height-12}" font-size="2.7">Align the strip with the handle side to the right. Read from right to left as the carrier is withdrawn.</text>
<line x1="5" y1="{height-6}" x2="55" y2="{height-6}" stroke="#142b31" stroke-width=".35"/>
<text x="58" y="{height-5}" font-size="2.6">50 mm check mark</text>
</g></svg>'''
    (out/"reference-cards.svg").write_text(text+"\n")


def manifest_print(config, manifest, out):
    text = f'''# {config["name"]} print and assembly manifest

Millimeters. Rev A. Digitally checked, physically untested. Matte black PLA for the hood interior or black card inserts to suppress glare. Keep the sensor face clean and uncovered.

## Build preparation

Use a 0.4 mm nozzle, 0.20 mm layers, four walls, five top and bottom layers, and 20% infill as starting estimates. Use a light brim for tall/inverted walls if needed. Test the short card guide with a clearance coupon first. Turn the hood roof toward the print bed as supplied. The card portal meets the plate when assembled and may need local bridge support depending on the slicer. Remove supports and debris before optics tests.

| Part | Estimate, g | Starting orientation |
|---|---:|---|
'''
    for part in manifest["parts"]:
        if part["printable"]:
            text+=f'| {part["name"]} | {part["massEstimateG"]} | {part["orientation"]} |\n'
    text+=f'''
Material uses 1.24 g/cm³ and a provisional effective 48% of solid CAD volume. Obtain a slicer-specific forecast for your settings. All printable parts fit a 180 mm cube in their supplied print orientations. Mounting hardware is {FASTENERS}. Nominal screw length for this height is {35 if config["height"]>=38 else 30} mm. Fit should retain full thread engagement with no underside protrusion.

## Assembly

1. Check the USB cutout with the actual connector before mounting. Seat the 51 × 21 mm Pico on the padded stops with its connector toward the left window. Fix it with approved removable tape. Keep conductors insulated.
2. Place the optics board in the cradle with its LED and sensor aimed through the lower aperture. Check the component and header orientation, attach the cradle to the hood underside, and leave wire slack. Use low-profile wiring and test before fitting the hood. Route an optional tethered switch through the small secondary slot; confirm mechanical strain relief.
3. Route wires through the deck opening. Join the hood, deck and base with four screws through the coaxial holes. Use shorter fasteners if your final head stack can fully engage the nuts without protrusion.
4. Mount the dry printed reference in the carrier pocket; seat and align it flat. Index the strip toward the sensor using the ordered zones listed below. Check the blank, white response, alignment and light leaks before collecting evidence.
5. For LactaPatch, attach the fixture plate to a stable benchtop. Use dry cards only in the assembled instrument.

## Read sequence

{", ".join(config["stations"])}. Nominal index pitch {manifest["cardPitchMm"]:g} mm. The actual viewed area depends on emitter geometry, distance, material and light baffles. Establish repeatability with printed targets before citing any analytical capability.

## Validation limits

{manifest["limits"]} Use a cold fit test, cable bend-radius check, pull-and-reseat series, optical leak check and a repeated-reference study before presenting data. The geometry is an educational demonstrator design. Keep specimens and liquid samples out of the enclosure.
'''
    (out/"PRINT.md").write_text(text)


def exhibit_parts(config):
    # Full-scale, 704 × 347 × 1120 mm, inside 30 × 15 × 48 inches.
    accent = config["accent"]
    pieces = [
        Part("floor","Table footprint",block(0,0,0,704,347,18),"#324248","Defines the 704 × 347 mm footprint.",material="Board",printable=False),
        Part("back","Backplane",block(0,325,18,704,16,1102),"#40676b","Carries the evidence and recognition panels beneath the height guard.",material="Foam board",printable=False,motion=(0,0,-.4)),
        Part("recognition","Biological recognition panel",block(22,322,640,312,3,430),"#d9e7df","Biomarker through interpretation with separate mechanism and device claims.",material="Printed board",printable=False,motion=(-.45,.2,.2)),
        Part("calibration","Calibration and limitations panel",block(353,322,640,329,3,430),accent,"Displays blank and repeat measurements, acceptance gates and limits.",material="Printed board",printable=False,motion=(.45,.2,.2)),
        Part("impacts","Access, waste and budget panel",block(22,322,330,660,3,282),"#9ebfc0","Addresses environmental, economic, social and ethical effects.",material="Printed board",printable=False,motion=(0,.32,.3)),
        Part("plinth","Prototype and cutaway plinth",rounded(42,91,18,320,186,77,15),"#637879","Positions the reader in reach and anchors the cutaway next to it.",material="Board",printable=False),
        Part("guide","Self-guided demo placard",block(41,38,18,210,43,30),accent,"Explains how to start the reference-card read and interpret the uncertainty and scope.",material="Printed board",printable=False,motion=(-.32,0,.38)),
        Part("portfolio","Documentation portfolio envelope",rounded(418,30,18,243,290,28,8),"#cfdfd5","Shows the portfolio inside the total allowed footprint.",material="Portfolio",printable=False,motion=(.3,0,.3)),
        Part("cutaway","Sectioned model envelope",rounded(224,138,95,118,75,48,9),"#779f9f","Shows the placement of the open cutaway illustrating the sensor bridge.",material="PLA",printable=False,motion=(.35,.25,0)),
    ]
    for part in instrument(config):
        part.shape = part.shape.translate((65, 150, 95))
        part.printable = False
        part.id = "instrument-" + part.id
        part.layer = "Physical prototype"
        pieces.append(part)
    return pieces


def generate(ids):
    OUTPUT.mkdir(parents=True,exist_ok=True)
    for id in ids:
        cfg = CONFIG[id]
        folder = OUTPUT/id
        folder.mkdir(parents=True,exist_ok=True)
        manifest, individual=model_assets(instrument(cfg),folder,cfg)
        dim_svg(cfg,manifest,folder)
        manifest_print(cfg,manifest,folder)
        reference_svg(cfg,manifest,folder)
        for name in ("generate.py","designs.json","requirements.txt"):
            shutil.copy(ROOT/name,folder/name)
        archive(folder,"engineering-package.zip",individual+[folder/f for f in ("assembly.glb", "assembly.step", "engineering-drawing.svg", "reference-cards.svg", "manifest.json", "PRINT.md", "designs.json", "generate.py", "requirements.txt")])
        print(f"{id}: {len(individual)//2} printable parts, {manifest['pairwisePairsChecked']} collision pairs",flush=True)
        if id in ("glucotrace","nephroratio"):
            folder=OUTPUT/("display-"+id)
            folder.mkdir(parents=True,exist_ok=True)
            design={**cfg,"name":cfg["name"]+" exhibition","profile":"Full-scale physical display and portfolio planning model"}
            manifest,_=model_assets(exhibit_parts(cfg),folder,design,exhibit=True)
            L,D,H=manifest["dimensionsMm"]
            assert L < 762 and D < 381 and H < 1219.2
            dim_svg(design,manifest,folder,exhibit=True)
            archive(folder,"exhibition-package.zip",[folder/f for f in ("assembly.glb","assembly.step","engineering-drawing.svg","manifest.json")])
            print(f"display-{id}: {L:g} × {D:g} × {H:g} mm",flush=True)


if __name__ == "__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("ids",nargs="*",help="Concept ids. Empty generates all seven.")
    args=cli.parse_args()
    if unknown:=set(args.ids)-CONFIG.keys():
        cli.error(f"Unknown concept ids: {', '.join(sorted(unknown))}")
    generate(args.ids or list(CONFIG))
