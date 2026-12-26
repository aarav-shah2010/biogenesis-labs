"""Minimal SVG plots (stdlib only): parity + shift comparison."""


def _esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def parity_svg(pairs, title, max_pts=200):
    pts = pairs[:max_pts]
    W, H, P = 420, 320, 44
    if not pts:
        return "<svg xmlns='http://www.w3.org/2000/svg' width='420' height='320'></svg>"
    xs = [a for a, _ in pts]; ys = [b for _, b in pts]
    lo = min(min(xs), min(ys)); hi = max(max(xs), max(ys))
    if hi - lo < 1e-9:
        hi = lo + 1.0
    def X(v):
        return P + (v - lo) / (hi - lo) * (W - 2 * P)
    def Y(v):
        return H - P - (v - lo) / (hi - lo) * (H - 2 * P)
    s = [f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' role='img'>"]
    s.append(f"<title>{_esc(title)}</title>")
    s.append(f"<rect x='0' y='0' width='{W}' height='{H}' fill='white'/>")
    s.append(f"<text x='{W//2}' y='20' text-anchor='middle' font-size='13' font-family='sans-serif'>{_esc(title)}</text>")
    s.append(f"<line x1='{X(lo)}' y1='{Y(lo)}' x2='{X(hi)}' y2='{Y(hi)}' stroke='#999' stroke-dasharray='4 3'/>")
    for a, b in pts:
        s.append(f"<circle cx='{X(a):.1f}' cy='{Y(b):.1f}' r='2.4' fill='#2563eb' opacity='0.65'/>")
    s.append(f"<text x='{W//2}' y='{H-8}' text-anchor='middle' font-size='11' font-family='sans-serif'>true (synthetic units)</text>")
    s.append(f"<text x='12' y='{H//2}' font-size='11' font-family='sans-serif' transform='rotate(-90 12 {H//2})' text-anchor='middle'>predicted</text>")
    s.append("</svg>")
    return "\n".join(s)


def bars_svg(labels, values, title):
    W, H, P = 420, 260, 44
    n = len(labels)
    mx = max(values) if values else 1.0
    if mx <= 0:
        mx = 1.0
    bw = (W - 2 * P) / max(n, 1)
    s = [f"<svg xmlns='http://www.w3.org/2000/svg' width='{W}' height='{H}' role='img'>"]
    s.append(f"<title>{_esc(title)}</title>")
    s.append(f"<rect x='0' y='0' width='{W}' height='{H}' fill='white'/>")
    s.append(f"<text x='{W//2}' y='20' text-anchor='middle' font-size='13' font-family='sans-serif'>{_esc(title)}</text>")
    for i, (lab, v) in enumerate(zip(labels, values)):
        h = (v / mx) * (H - 90)
        x = P + i * bw + 8
        y = H - 40 - h
        s.append(f"<rect x='{x:.1f}' y='{y:.1f}' width='{bw-16:.1f}' height='{h:.1f}' fill='#0d9488'/>")
        s.append(f"<text x='{x + (bw-16)/2:.1f}' y='{H-24}' text-anchor='middle' font-size='10' font-family='sans-serif'>{_esc(lab)}</text>")
        s.append(f"<text x='{x + (bw-16)/2:.1f}' y='{y-4:.1f}' text-anchor='middle' font-size='10' font-family='sans-serif'>{v:.3f}</text>")
    s.append("</svg>")
    return "\n".join(s)
