"""Shared parametric platform for Biogenesis Labs optical readers.

Coordinate convention: millimeters, origin at the outer bottom
front-left corner of the base. X = width (right), Y = depth (back),
Z = up. Every part is modeled in final assembled coordinates.

Common electrical architecture (coordination assumption, see
LIMITATIONS.md): Raspberry Pi Pico (51 x 21 mm) plus one compact
optical breakout (25.4 x 20.3 mm class) per read channel.
"""
import math
import cadquery as cq

WALL = 2.5
FLOOR = 3.0
DECK_T = 3.0
LID_T = 3.0
PICO = {"x": 51.0, "y": 21.0, "t": 8.0, "clear": 1.0}
OPTICS = {"x": 25.4, "y": 20.3, "t": 6.0, "clear": 0.6}
EPS = 0.6

PALETTE = {
    "base": (58, 110, 165),
    "deck": (45, 150, 140),
    "carrier": (232, 160, 60),
    "lid": (200, 205, 212),
    "display": (122, 90, 60),
    "pico": (35, 130, 70),
    "optics": (150, 80, 170),
    "block": (232, 160, 60),
    "holder": (232, 160, 60),
    "tray": (232, 160, 60),
    "shell": (58, 110, 165),
    "cover": (200, 205, 212),
    "adapter": (120, 130, 140),
}


def box_at(x0, y0, z0, x1, y1, z1):
    return cq.Solid.makeBox(x1 - x0, y1 - y0, z1 - z0,
                             cq.Vector(x0, y0, z0))


def cyl_at(cx, cy, z0, z1, r):
    h = z1 - z0
    return cq.Solid.makeCylinder(r, h, cq.Vector(cx, cy, z0),
                                    cq.Vector(0, 0, 1))


def cut_box(s, x0, y0, z0, x1, y1, z1):
    return s.cut(box_at(x0 - EPS, y0 - EPS, z0 - EPS,
                        x1 + EPS, y1 + EPS, z1 + EPS))


def cut_cyl(s, cx, cy, z0, z1, r):
    return s.cut(cyl_at(cx, cy, z0 - EPS, z1 + EPS, r))


def cut_rot_box(s, cx, cy, cz, sx, sy, sz, angle_deg):
    b = cq.Solid.makeBox(sx, sy, sz,
                           cq.Vector(cx - sx / 2, cy - sy / 2, cz - sz / 2))
    b = b.rotate(cq.Vector(cx, cy, cz), cq.Vector(1, 0, 0), angle_deg)
    pad = box_at(cx - sx, cy - sy, cz - sz, cx + sx, cy + sy, cz + sz)
    tool = b.fuse(pad, pad)  # placeholder replaced below
    tool = b
    return s.cut(tool)


def corner_xy(ox, oy, inset):
    return [(inset, inset), (ox - inset, inset),
            (inset, oy - inset), (ox - inset, oy - inset)]


def base_shell(ox, oy, bh, pico_c, usb=True):
    s = box_at(0, 0, 0, ox, oy, bh)
    s = cut_box(s, WALL, WALL, FLOOR, ox - WALL, oy - WALL, bh)
    px, py = pico_c
    pw = PICO["x"] + 2 * PICO["clear"]
    pd = PICO["y"] + 2 * PICO["clear"]
    s = cut_box(s, px - pw / 2, py - pd / 2, FLOOR,
                px + pw / 2, py + pd / 2, FLOOR + 2.0)
    for (hx, hy) in [(px - pw / 2 - 3.5, py - pd / 2 - 3.5),
                       (px + pw / 2 + 3.5, py - pd / 2 - 3.5),
                       (px - pw / 2 - 3.5, py + pd / 2 + 3.5),
                       (px + pw / 2 + 3.5, py + pd / 2 + 3.5)]:
        if 4 < hx < ox - 4 and 4 < hy < oy - 4:
            s = s.fuse(cyl_at(hx, hy, FLOOR, FLOOR + 7.0, 4.2))
            s = cut_cyl(s, hx, hy, FLOOR, FLOOR + 7.0, 1.5)
    for (cx, cy) in corner_xy(ox, oy, 6.0):
        s = s.fuse(cyl_at(cx, cy, 0, bh, 4.5))
        s = cut_cyl(s, cx, cy, bh - 10.0, bh, 1.5)
    if usb:
        s = cut_box(s, px - 7.0, -EPS, FLOOR, px + 7.0, WALL + EPS, FLOOR + 10.0)
    return s


def deck_plate(ox, oy, z):
    return box_at(0, 0, z, ox, oy, z + DECK_T)


def deck_optics_pocket(s, cx, cy, top_z):
    w = OPTICS["x"] + 2 * OPTICS["clear"]
    d = OPTICS["y"] + 2 * OPTICS["clear"]
    return cut_box(s, cx - w / 2, cy - d / 2, top_z - 2.0,
                     cx + w / 2, cy + d / 2, top_z)


def deck_screw_clearance(s, ox, oy, z):
    for (cx, cy) in corner_xy(ox, oy, 6.0):
        s = cut_cyl(s, cx, cy, z, z + LID_T + DECK_T, 1.6)
    return s


def lid_plate(ox, oy, z):
    return box_at(0, 0, z, ox, oy, z + LID_T)


def lid_screw_holes(s, ox, oy, z):
    for (cx, cy) in corner_xy(ox, oy, 6.0):
        s = cut_cyl(s, cx, cy, z, z + LID_T, 1.6)
    return s


def chimney(s, cx, cy, ow, od, z0, z1, t=2.0):
    outer = box_at(cx - ow / 2, cy - od / 2, z0, cx + ow / 2, cy + od / 2, z1)
    inner = box_at(cx - ow / 2 + t, cy - od / 2 + t, z0 - EPS,
                     cx + ow / 2 - t, cy + od / 2 - t, z1 + EPS)
    return s.fuse(outer.cut(inner))


def post(s, cx, cy, z0, z1, r=3.0):
    return s.fuse(cyl_at(cx, cy, z0, z1, r))


def pico_ref(px, py, pz):
    return box_at(px - PICO["x"] / 2, py - PICO["y"] / 2, pz,
                    px + PICO["x"] / 2, py + PICO["y"] / 2, pz + PICO["t"])


def optics_ref(cx, cy, pz):
    return box_at(cx - OPTICS["x"] / 2, cy - OPTICS["y"] / 2, pz,
                    cx + OPTICS["x"] / 2, cy + OPTICS["y"] / 2, pz + OPTICS["t"])


def display_stand(ox, oy, gap=8.0):
    pw = ox + 40.0
    pd = oy + 30.0
    cx, cy = ox / 2, oy / 2
    pcx, pcy = pw / 2 + (pw / 2 - ox / 2) * 0, pd / 2
    plaque = box_at(cx - pw / 2, cy - pd / 2, -gap - 4.0,
                      cx + pw / 2, cy + pd / 2, -gap)
    risers = []
    for sx in (-1, 1):
        risers.append(box_at(cx + sx * (ox / 2 - 12.0) - 10.0,
                                 cy - 10.0, -gap,
                                 cx + sx * (ox / 2 - 12.0) + 10.0,
                                 cy + 10.0, 0.0))
    label = box_at(cx - 35.0, cy + pd / 2 - 14.0, -gap,
                     cx + 35.0, cy + pd / 2 - 12.0, -gap + 2.0)
    return {"plaque": plaque, "risers": risers, "label": label,
            "size": (pw, pd)}
