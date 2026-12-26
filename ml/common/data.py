"""Transparent synthetic generators + grouped splits. Stdlib only."""
import random
import math


def _sigmoid(x):
    if x >= 0:
        return 1.0 / (1.0 + math.exp(-x))
    e = math.exp(x)
    return e / (1.0 + e)


def generate_rows(config, seed, n_groups, n_per_group, shift_delta=0.0):
    """Generate synthetic rows. Transparent linear generator documented in README.

    features[i] ~ Uniform(lo, hi) per feature_spec; target = intercept +
    dot(coefs, features) + group_offset + Gaussian noise. shift_delta is added
    to features[0] to simulate an illumination/gain shift for robustness tests.
    No real samples, analytes, or calibrations are involved.
    """
    rng = random.Random(seed)
    fnames = config["feature_names"]
    franges = config["feature_ranges"]
    task = config["task"]
    rows = []
    group_offsets = {}
    coefs = config["coefs"]
    intercept = config.get("intercept", 0.0)
    noise = config.get("noise_std", 0.1)
    gstd = config.get("group_std", 0.05)
    for gid in range(n_groups):
        goff = rng.gauss(0.0, gstd)
        if task == "multi":
            goff = [rng.gauss(0.0, gstd) for _ in coefs]
        group_offsets[gid] = goff
    for gid in range(n_groups):
        goff = group_offsets[gid]
        for _ in range(n_per_group):
            feats = []
            for fn in fnames:
                lo, hi = franges[fn]
                v = rng.uniform(lo, hi)
                feats.append(v)
            feats[0] = feats[0] + shift_delta
            if task == "binary":
                logit = intercept + sum(c * f for c, f in zip(coefs, feats)) + goff
                p = _sigmoid(logit)
                label = 1 if rng.random() < p else 0
                if rng.random() < config.get("label_flip", 0.02):
                    label = 1 - label
                rows.append({"group": gid, "x": feats, "y": label})
            elif task == "multi":
                ys = []
                for k, ck in enumerate(coefs):
                    yv = intercept[k] + sum(c * f for c, f in zip(ck, feats))
                    yv += goff[k] + rng.gauss(0.0, noise)
                    ys.append(yv)
                rows.append({"group": gid, "x": feats, "y": ys})
            else:
                yv = intercept + sum(c * f for c, f in zip(coefs, feats))
                yv += goff + rng.gauss(0.0, noise)
                rows.append({"group": gid, "x": feats, "y": yv})
    return rows


def grouped_split(rows, seed, train_frac=0.6, val_frac=0.2):
    """Split by group id (non-overlapping groups). Deterministic on seed."""
    rng = random.Random(seed)
    groups = sorted(set(r["group"] for r in rows))
    rng.shuffle(groups)
    n = len(groups)
    n_train = max(1, int(n * train_frac))
    n_val = max(1, int(n * val_frac))
    train_g = set(groups[:n_train])
    val_g = set(groups[n_train:n_train + n_val])
    test_g = set(groups[n_train + n_val:])
    if not test_g:
        test_g = set([groups[-1]])
        val_g = val_g - test_g
    tr = [r for r in rows if r["group"] in train_g]
    va = [r for r in rows if r["group"] in val_g]
    te = [r for r in rows if r["group"] in test_g]
    return tr, va, te, sorted(train_g), sorted(val_g), sorted(test_g)
