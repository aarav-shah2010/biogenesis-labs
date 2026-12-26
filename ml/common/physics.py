"""Physically interpretable calibration / signal-quality baselines (stdlib only).

Each concept gets one transparent single-signal baseline that a practitioner
would recognise, fitted on TRAIN rows only:

- glucotrace : single-wavelength Beer-Lambert style line, y = a*abs_630nm + b
- ferriscope : background-corrected, control-normalised line,
                s = (spot - background) / control, y = a*s + b
- nephroratio: log-ratio of background-corrected spots,
                s = ln((alb - alb_bg) / (cre - cre_bg)), y = a*s + b
- lactapatch : kinetic-slope sensitivity line, y = a*kinetic_slope + b
- triagearray: per-output background-subtracted spot lines,
                s0 = spot_a - bg, s1 = spot_b - bg, yk = ak*sk + bk
- histaguard : signal-quality threshold on t = enzyme_color - background,
                label = 1 iff t >= thr, thr maximising train accuracy
- tearprism  : background-subtracted centre-intensity line,
                s = center - background, y = a*s + b

All signals use inert synthetic features only. No clinical meaning is claimed.
"""
import math

EPS = 1e-6


def signal(cid, feats):
    """Derived interpretable signal from a raw feature list (model order)."""
    if cid == "glucotrace":
        return feats[0]
    if cid == "ferriscope":
        ctrl = feats[2] if abs(feats[2]) > EPS else EPS
        return (feats[0] - feats[1]) / ctrl
    if cid == "nephroratio":
        num = feats[0] - feats[2]
        den = feats[1] - feats[3]
        if num < EPS:
            num = EPS
        if den < EPS:
            den = EPS
        return math.log(num / den)
    if cid == "lactapatch":
        return feats[0]
    if cid == "triagearray":
        return [feats[0] - feats[4], feats[1] - feats[4]]
    if cid == "histaguard":
        return feats[0] - feats[2]
    if cid == "tearprism":
        return feats[0] - feats[3]
    raise ValueError("unknown concept: " + str(cid))


def fit_line(s, y):
    """Least-squares y = a*s + b on train pairs. Returns (a, b)."""
    n = len(s)
    ms = sum(s) / n
    my = sum(y) / n
    denom = sum((v - ms) ** 2 for v in s)
    if denom < 1e-12:
        return 0.0, my
    a = sum((sv - ms) * (yv - my) for sv, yv in zip(s, y)) / denom
    return a, my - a * ms


def predict_line(s, a, b):
    return [a * v + b for v in s]


def fit_threshold(t, y):
    """Threshold maximising train accuracy (sweep midpoints of sorted t)."""
    order = sorted(set(t))
    cands = list(order)
    for i in range(len(order) - 1):
        cands.append((order[i] + order[i + 1]) / 2.0)
    best_thr, best_acc = order[0] if order else 0.0, -1.0
    for thr in cands:
        acc = sum(1 for tv, yv in zip(t, y) if (1 if tv >= thr else 0) == yv) / len(y)
        if acc > best_acc:
            best_acc, best_thr = acc, thr
    return best_thr


def predict_threshold(t, thr):
    return [1 if v >= thr else 0 for v in t]
