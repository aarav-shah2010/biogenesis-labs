"""Shared CLI for seven synthetic exploratory ML starters (stdlib only).

Usage:
  python3 ml/cli.py list
  python3 ml/cli.py train <id>
  python3 ml/cli.py run-all
  python3 ml/cli.py infer <id> --features '[...]' [--baseline linear|physics|dummy]
  python3 ml/cli.py export

Three baselines per concept (params fitted on TRAIN only): dummy (mean/majority),
physics (per-task interpretable calibration or threshold, see ml/common/physics.py
and each config's "physics" block), and ridge-linear. All data are synthetic
from transparent generators. Inert/approved educational surrogates only.
No clinical or independent experimental claims.
"""
import argparse
import csv
import json
import os
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from ml.common import data as D
from ml.common import models as M
from ml.common import metrics as MT
from ml.common import plots as P
from ml.common import physics as PH

CONCEPT_DIR = os.path.join(HERE, "concepts")
OUTPUT_DIR = os.path.join(HERE, "outputs")
PUBLIC_DIR = os.path.join(ROOT, "public", "ml")
ORDER = ["glucotrace", "ferriscope", "nephroratio", "lactapatch",
         "triagearray", "histaguard", "tearprism"]
DISCLAIMER = ("Synthetic exploratory starter only. Simulated optical features "
              "and surrogate targets; inert educational surrogates, no real "
              "samples/pathogens. No clinical, diagnostic, triage, food-safety, "
              "or experimental claim.")


def load_config(cid):
    with open(os.path.join(CONCEPT_DIR, cid, "config.json")) as f:
        return json.load(f)


def list_concepts():
    for cid in ORDER:
        cfg = load_config(cid)
        print(f"{cid:14s} task={cfg['task']:10s} {cfg['title']}")


def headline_of(task, m):
    if task == "regression":
        return {"rmse": m["rmse"], "mae": m["mae"], "r2": m["r2"]}
    if task == "binary":
        return {"accuracy": m["accuracy"], "f1": m["f1"]}
    return {"rmse_mean": m["rmse_mean"], "mae_mean": m["mae_mean"]}


def run_concept(cid):
    cfg = load_config(cid)
    task = cfg["task"]
    seed = cfg["seed"]
    fnames = cfg["feature_names"]
    rows = D.generate_rows(cfg, seed, cfg["n_groups"], cfg["n_per_group"])
    tr, va, te, trg, vag, teg = D.grouped_split(rows, seed + 1)
    shift_rows = D.generate_rows(cfg, seed + 99, 4, 30, shift_delta=cfg.get("shift_delta", 0.1))
    Xtr = [r["x"] for r in tr]; Ytr = [r["y"] for r in tr]
    Xva = [r["x"] for r in va]; Yva = [r["y"] for r in va]
    Xte = [r["x"] for r in te]; Yte = [r["y"] for r in te]
    Xsh = [r["x"] for r in shift_rows]; Ysh = [r["y"] for r in shift_rows]
    out = {"id": cid, "task": task, "seed": seed,
            "groups": {"train": trg, "val": vag, "test": teg},
            "baselines": ["dummy", "physics", "linear"],
            "physics_spec": cfg.get("physics", {}),
            "disclaimer": DISCLAIMER}
    if task == "multi":
        k = len(Ytr[0])
        weights = [M.train_ridge(Xtr, [r[j] for r in Ytr], l2=cfg.get("l2", 1.0))
                   for j in range(k)]
        def lin_pred(X):
            raw = [[sum(a * b for a, b in zip([1.0] + r, w)) for w in weights]
                   for r in X]
            return [[raw[i][j] for j in range(k)] for i in range(len(X))]
        dummy = M.train_dummy(Ytr, task)
        s_tr = [PH.signal(cid, r) for r in Xtr]
        pparams = [PH.fit_line([s[j] for s in s_tr], [r[j] for r in Ytr])
                   for j in range(k)]
        def phy_pred(X):
            S = [PH.signal(cid, r) for r in X]
            cols = [[p[0] * S[i][j] + p[1] for i in range(len(X))]
                    for j, p in enumerate(pparams)]
            return [[cols[j][i] for j in range(k)] for i in range(len(X))]
        out["metrics"] = {"dummy_test": MT.multi_metrics(Yte, M.predict_dummy(len(Xte), dummy, task)),
                            "physics_test": MT.multi_metrics(Yte, phy_pred(Xte)),
                            "physics_val": MT.multi_metrics(Yva, phy_pred(Xva)),
                            "physics_shift": MT.multi_metrics(Ysh, phy_pred(Xsh)),
                            "linear_test": MT.multi_metrics(Yte, lin_pred(Xte)),
                            "linear_val": MT.multi_metrics(Yva, lin_pred(Xva)),
                            "linear_shift": MT.multi_metrics(Ysh, lin_pred(Xsh))}
        out["model"] = {"weights": weights, "dummy": dummy,
                          "feature_names": fnames,
                          "physics": {**cfg.get("physics", {}),
                                      "params": {"outputs": [{"a": p[0], "b": p[1]}
                                                               for p in pparams]}}}
        pairs = [(Yte[i][0], lin_pred(Xte)[i][0]) for i in range(len(Yte))]
    elif task == "binary":
        w = M.train_ridge(Xtr, Ytr, l2=cfg.get("l2", 1.0))
        def cls(X):
            return [1 if v >= 0.5 else 0 for v in M.predict_linear(X, w)]
        dummy = M.train_dummy(Ytr, task)
        thr = PH.fit_threshold([PH.signal(cid, r) for r in Xtr], Ytr)
        def phy_cls(X):
            return PH.predict_threshold([PH.signal(cid, r) for r in X], thr)
        out["metrics"] = {"dummy_test": MT.binary_metrics(Yte, M.predict_dummy(len(Xte), dummy, task)),
                            "physics_test": MT.binary_metrics(Yte, phy_cls(Xte)),
                            "physics_val": MT.binary_metrics(Yva, phy_cls(Xva)),
                            "physics_shift": MT.binary_metrics(Ysh, phy_cls(Xsh)),
                            "linear_test": MT.binary_metrics(Yte, cls(Xte)),
                            "linear_val": MT.binary_metrics(Yva, cls(Xva)),
                            "linear_shift": MT.binary_metrics(Ysh, cls(Xsh))}
        out["model"] = {"weights": w, "dummy": dummy,
                          "feature_names": fnames, "threshold": 0.5,
                          "physics": {**cfg.get("physics", {}),
                                      "params": {"threshold": thr}}}
        pairs = list(zip(Yte, M.predict_linear(Xte, w)))
    else:
        w = M.train_ridge(Xtr, Ytr, l2=cfg.get("l2", 1.0))
        dummy = M.train_dummy(Ytr, task)
        s_tr = [PH.signal(cid, r) for r in Xtr]
        pa, pb = PH.fit_line(s_tr, Ytr)
        def phy_reg(X):
            return PH.predict_line([PH.signal(cid, r) for r in X], pa, pb)
        out["metrics"] = {"dummy_test": MT.regression_metrics(Yte, M.predict_dummy(len(Xte), dummy, task)),
                            "physics_test": MT.regression_metrics(Yte, phy_reg(Xte)),
                            "physics_val": MT.regression_metrics(Yva, phy_reg(Xva)),
                            "physics_shift": MT.regression_metrics(Ysh, phy_reg(Xsh)),
                            "linear_test": MT.regression_metrics(Yte, M.predict_linear(Xte, w)),
                            "linear_val": MT.regression_metrics(Yva, M.predict_linear(Xva, w)),
                            "linear_shift": MT.regression_metrics(Ysh, M.predict_linear(Xsh, w))}
        out["model"] = {"weights": w, "dummy": dummy,
                          "feature_names": fnames,
                          "physics": {**cfg.get("physics", {}),
                                      "params": {"a": pa, "b": pb}}}
        pairs = list(zip(Yte, M.predict_linear(Xte, w)))
    out["counts"] = {"n_train": len(tr), "n_val": len(va), "n_test": len(te),
                        "n_shift": len(shift_rows)}
    odir = os.path.join(OUTPUT_DIR, cid)
    os.makedirs(odir, exist_ok=True)
    with open(os.path.join(odir, "metrics.json"), "w") as f:
        json.dump(out, f, indent=2)
    with open(os.path.join(odir, "model.json"), "w") as f:
        json.dump({"id": cid, "task": task, **out["model"],
                   "target": cfg.get("target_name"), "seed": seed,
                   "disclaimer": DISCLAIMER}, f, indent=2)
    with open(os.path.join(odir, "parity.svg"), "w") as f:
        f.write(P.parity_svg(pairs, f"{cid}: true vs predicted (test, synthetic)"))
    lin = out["metrics"]["linear_test"]
    lsh = out["metrics"]["linear_shift"]
    phy = out["metrics"]["physics_test"]
    psh = out["metrics"]["physics_shift"]
    key = "f1" if task == "binary" else ("rmse_mean" if task == "multi" else "rmse")
    with open(os.path.join(odir, "shift.svg"), "w") as f:
        f.write(P.bars_svg(["lin_test", "lin_shift", "phy_test", "phy_shift"],
                           [float(lin.get(key, 0.0)), float(lsh.get(key, 0.0)),
                            float(phy.get(key, 0.0)), float(psh.get(key, 0.0))],
                           f"{cid}: {key} linear vs physics, test vs shift"))
    tname = cfg.get("target_name")
    with open(os.path.join(odir, "dataset.csv"), "w", newline="") as f:
        cw = csv.writer(f)
        if task == "multi":
            tcols = [f"target_{t}" for t in tname] if isinstance(tname, list) else ["target_0", "target_1"]
            cw.writerow(["split", "group"] + fnames + tcols)
            for split, subset in (("train", tr), ("val", va), ("test", te), ("shift", shift_rows)):
                for r in subset:
                    cw.writerow([split, r["group"]] + r["x"] + list(r["y"]))
        else:
            cw.writerow(["split", "group"] + fnames + ["target"])
            for split, subset in (("train", tr), ("val", va), ("test", te), ("shift", shift_rows)):
                for r in subset:
                    cw.writerow([split, r["group"]] + r["x"] + [r["y"]])
    print(f"{cid}: linear_test={json.dumps(out['metrics']['linear_test'])[:140]}")
    print(f"{cid}: physics_test={json.dumps(out['metrics']['physics_test'])[:140]}")
    return out


def predict_with_model(m, cid, features):
    task = m["task"]
    if task == "multi":
        return [sum(a * b for a, b in zip([1.0] + features, w)) for w in m["weights"]]
    w = m["weights"]
    v = sum(a * b for a, b in zip([1.0] + features, w))
    if task == "binary":
        return {"score": v, "label": 1 if v >= m.get("threshold", 0.5) else 0}
    return {"prediction": v}


def predict_physics(m, cid, features):
    task = m["task"]
    phys = m.get("physics", {})
    kind = phys.get("kind", "linear_1d")
    s = PH.signal(cid, features)
    if kind == "threshold":
        thr = phys["params"]["threshold"]
        return {"signal": s, "label": 1 if s >= thr else 0, "threshold": thr}
    if kind == "multi_1d":
        outs = phys["params"]["outputs"]
        return {"signals": s, "predictions": [o["a"] * sv + o["b"]
                                                 for o, sv in zip(outs, s)]}
    a, b = phys["params"]["a"], phys["params"]["b"]
    return {"signal": s, "prediction": a * s + b, "a": a, "b": b}


def do_infer(cid, features, baseline="linear"):
    mpath = os.path.join(OUTPUT_DIR, cid, "model.json")
    with open(mpath) as f:
        m = json.load(f)
    if baseline == "physics":
        return {"baseline": "physics", **predict_physics(m, cid, features)}
    if baseline == "dummy":
        return {"baseline": "dummy", "value": m["dummy"]}
    res = predict_with_model(m, cid, features)
    if isinstance(res, list):
        return {"baseline": "linear", "predictions": res}
    return {"baseline": "linear", **res}


STARTER_TEMPLATE = '''"""Standalone synthetic starter for @@CID@@ (stdlib only).
@@TITLE@@

Synthetic exploratory demo. @@DISCLAIMER@@
Surrogate: @@SURROGATE@@
Physics baseline: @@PHYSICS_DESC@@
Run: python3 starter.py --train   then   python3 starter.py --infer --features \'[@@EXAMPLE@@]\'
"""
import json, math, random, argparse, os
HERE = os.path.dirname(os.path.abspath(__file__))
CONFIG = @@CONFIG_JSON@@
DISCLAIMER = """@@DISCLAIMER@@"""


def phys_signal(feats):
    cid = CONFIG["id"]
    if cid == "ferriscope":
        c = feats[2] if abs(feats[2]) > 1e-6 else 1e-6
        return (feats[0] - feats[1]) / c
    if cid == "nephroratio":
        num = feats[0] - feats[2]
        den = feats[1] - feats[3]
        if num < 1e-6:
            num = 1e-6
        if den < 1e-6:
            den = 1e-6
        return math.log(num / den)
    if cid == "triagearray":
        return [feats[0] - feats[4], feats[1] - feats[4]]
    if cid == "histaguard":
        return feats[0] - feats[2]
    if cid == "tearprism":
        return feats[0] - feats[3]
    return feats[0]


def sigmoid(x):
    return 1.0 / (1.0 + math.exp(-x)) if x >= 0 else math.exp(x) / (1.0 + math.exp(x))


def gen(seed, ng, npp, shift=0.0):
    rng = random.Random(seed)
    fn = CONFIG["feature_names"]
    fr = CONFIG["feature_ranges"]
    task = CONFIG["task"]
    coefs = CONFIG["coefs"]
    inter = CONFIG.get("intercept", 0.0)
    noise = CONFIG.get("noise_std", 0.1)
    gstd = CONFIG.get("group_std", 0.05)
    rows = []
    go = {}
    for gid in range(ng):
        if task == "multi":
            go[gid] = [rng.gauss(0.0, gstd) for _ in coefs]
        else:
            go[gid] = rng.gauss(0.0, gstd)
    for gid in range(ng):
        for _ in range(npp):
            feats = [rng.uniform(*fr[f]) for f in fn]
            feats[0] += shift
            if task == "binary":
                logit = inter + sum(c * f for c, f in zip(coefs, feats)) + go[gid]
                lab = 1 if rng.random() < sigmoid(logit) else 0
                if rng.random() < CONFIG.get("label_flip", 0.02):
                    lab = 1 - lab
                rows.append((gid, feats, lab))
            elif task == "multi":
                ys = [inter[k] + sum(c * f for c, f in zip(ck, feats)) + go[gid][k] + rng.gauss(0.0, noise) for k, ck in enumerate(coefs)]
                rows.append((gid, feats, ys))
            else:
                yv = inter + sum(c * f for c, f in zip(coefs, feats)) + go[gid] + rng.gauss(0.0, noise)
                rows.append((gid, feats, yv))
    return rows


def solve(A, b):
    n = len(A)
    M = [list(A[i]) + [b[i]] for i in range(n)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))
        M[col], M[piv] = M[piv], M[col]
        pv = M[col][col] if abs(M[col][col]) > 1e-12 else 1e-12
        M[col] = [v / pv for v in M[col]]
        for r in range(n):
            if r != col and M[r][col] != 0.0:
                f = M[r][col]
                M[r] = [a - f * c for a, c in zip(M[r], M[col])]
    return [M[i][n] for i in range(n)]


def train_ridge(X, y, l2=1.0):
    Xb = [[1.0] + list(r) for r in X]
    n = len(Xb[0])
    XtX = [[sum(Xb[k][i] * Xb[k][j] for k in range(len(Xb))) for j in range(n)] for i in range(n)]
    for i in range(1, n):
        XtX[i][i] += l2
    Xty = [sum(Xb[k][i] * y[k] for k in range(len(Xb))) for i in range(n)]
    return solve(XtX, Xty)


def fit_line(s, y):
    n = len(s)
    ms = sum(s) / n
    my = sum(y) / n
    d = sum((v - ms) ** 2 for v in s)
    if d < 1e-12:
        return 0.0, my
    a = sum((sv - ms) * (yv - my) for sv, yv in zip(s, y)) / d
    return a, my - a * ms


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--train", action="store_true")
    ap.add_argument("--infer", action="store_true")
    ap.add_argument("--features", default=None)
    a = ap.parse_args()
    if a.train:
        rows = gen(CONFIG["seed"], CONFIG["n_groups"], CONFIG["n_per_group"])
        print("synthetic rows:", len(rows), "task=" + CONFIG["task"])
        print("DISCLAIMER:", DISCLAIMER)
        X = [r[1] for r in rows]
        task = CONFIG["task"]
        if task == "multi":
            for j in range(len(CONFIG["coefs"])):
                w = train_ridge(X, [r[2][j] for r in rows])
                print("output", j, "ridge weights:", json.dumps([round(v, 4) for v in w]))
            S = [phys_signal(r) for r in X]
            for j in range(len(CONFIG["coefs"])):
                pa, pb = fit_line([s[j] for s in S], [r[2][j] for r in rows])
                print("output", j, "physics line: a=", round(pa, 4), "b=", round(pb, 4))
        elif task == "binary":
            w = train_ridge(X, [r[2] for r in rows])
            print("ridge weights:", json.dumps([round(v, 4) for v in w]))
            t = [phys_signal(r) for r in X]
            order = sorted(set(t))
            cands = list(order) + [(order[i] + order[i + 1]) / 2.0 for i in range(len(order) - 1)]
            thr = max(cands, key=lambda th: sum(1 for tv, (_, _, yv) in zip(t, rows) if (1 if tv >= th else 0) == yv))
            print("physics threshold:", round(thr, 4))
        else:
            w = train_ridge(X, [r[2] for r in rows])
            print("ridge weights:", json.dumps([round(v, 4) for v in w]))
            pa, pb = fit_line([phys_signal(r) for r in X], [r[2] for r in rows])
            print("physics line: a=", round(pa, 4), "b=", round(pb, 4))
    if a.infer:
        feats = json.loads(a.features or "[]")
        with open(os.path.join(HERE, "model.json")) as f:
            m = json.load(f)
        if m["task"] == "multi":
            lin = [sum(a * b for a, b in zip([1.0] + feats, w)) for w in m["weights"]]
            outs = m["physics"]["params"]["outputs"]
            sig = phys_signal(feats)
            phy = [o["a"] * sv + o["b"] for o, sv in zip(outs, sig)]
            print(json.dumps({"linear": lin, "physics": phy, "signals": sig}))
        else:
            v = sum(a * b for a, b in zip([1.0] + feats, m["weights"]))
            if m["task"] == "binary":
                thr = m["physics"]["params"]["threshold"]
                s = phys_signal(feats)
                print(json.dumps({"linear": {"score": v, "label": 1 if v >= 0.5 else 0}, "physics": {"signal": s, "label": 1 if s >= thr else 0}}))
            else:
                s = phys_signal(feats)
                p = m["physics"]["params"]
                print(json.dumps({"linear": {"prediction": v}, "physics": {"signal": s, "prediction": p["a"] * s + p["b"]}}))


if __name__ == "__main__":
    main()
'''


def do_export():
    os.makedirs(PUBLIC_DIR, exist_ok=True)
    summary = {}
    for cid in ORDER:
        cfg = load_config(cid)
        odir = os.path.join(OUTPUT_DIR, cid)
        with open(os.path.join(odir, "metrics.json")) as f:
            res = json.load(f)
        task = cfg["task"]
        lin = res["metrics"]["linear_test"]
        phy = res["metrics"]["physics_test"]
        with open(os.path.join(odir, "model.json")) as f:
            model_json = f.read()
        model_obj = json.loads(model_json)
        sig = cfg.get("physics", {}).get("signal", cfg["feature_names"][0])
        ex = ", ".join(str((lo + hi) / 2) for lo, hi in
                        [cfg["feature_ranges"][fn] for fn in cfg["feature_names"]])
        starter = STARTER_TEMPLATE.replace("@@CID@@", cid)
        starter = starter.replace("@@TITLE@@", cfg["title"])
        starter = starter.replace("@@DISCLAIMER@@", DISCLAIMER)
        starter = starter.replace("@@SURROGATE@@", cfg.get("surrogate", ""))
        starter = starter.replace("@@PHYSICS_DESC@@", cfg.get("physics", {}).get("desc", ""))
        starter = starter.replace("@@EXAMPLE@@", ex)
        starter = starter.replace("@@CONFIG_JSON@@", json.dumps(cfg, indent=2))
        readme = (f"# {cfg['title']} (synthetic starter)\n\n{DISCLAIMER}\n\n"
                  f"Surrogate: {cfg.get('surrogate','')}\n\n"
                  f"Task: {task}; target(s): {cfg.get('target_name')}\n\n"
                  f"Baselines (params fit on train groups only): dummy, physics "
                  f"({cfg.get('physics', {}).get('formula', '')}), ridge-linear.\n\n"
                  f"Run: python3 starter.py --train\n"
                  f"Infer: python3 starter.py --infer --features '[{ex}]'\n\n"
                  f"Grouped train/val/test by device/lot group; see metrics.json.\n"
                  f"Full synthetic table: dataset.csv (split, group, features, target).\n")
        summary[cid] = {
            "id": cid,
            "title": cfg["title"],
            "task": task,
            "target": cfg.get("target_name"),
            "features": cfg["feature_names"],
            "counts": res["counts"],
            "test_metrics_linear": lin,
            "shift_metrics_linear": res["metrics"]["linear_shift"],
            "test_metrics_physics": phy,
            "shift_metrics_physics": res["metrics"]["physics_shift"],
            "headline": headline_of(task, lin),
            "headline_physics": headline_of(task, phy),
            "physics_spec": model_obj.get("physics", {}),
            "seed": cfg["seed"],
            "surrogate": cfg.get("surrogate", ""),
            "artifacts": {"model": f"../ml/outputs/{cid}/model.json",
                           "metrics": f"../ml/outputs/{cid}/metrics.json",
                           "parity": f"../ml/outputs/{cid}/parity.svg",
                           "shift": f"../ml/outputs/{cid}/shift.svg",
                           "csv": f"./{cid}.csv",
                           "zip": f"./{cid}.zip"},
            "disclaimer": DISCLAIMER,
        }
        zpath = os.path.join(PUBLIC_DIR, f"{cid}.zip")
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr(f"{cid}/starter.py", starter)
            z.writestr(f"{cid}/config.json", json.dumps(cfg, indent=2))
            z.writestr(f"{cid}/model.json", model_json)
            z.writestr(f"{cid}/metrics.json", json.dumps(res, indent=2))
            z.writestr(f"{cid}/README.md", readme)
            z.writestr(f"{cid}/requirements.txt", "# stdlib only; python >= 3.10\n")
            with open(os.path.join(odir, "dataset.csv")) as f:
                z.writestr(f"{cid}/dataset.csv", f.read())
            for fn in ("parity.svg", "shift.svg"):
                p = os.path.join(odir, fn)
                if os.path.exists(p):
                    with open(p) as f:
                        z.writestr(f"{cid}/{fn}", f.read())
        with open(os.path.join(odir, "dataset.csv")) as f:
            csv_text = f.read()
        with open(os.path.join(PUBLIC_DIR, f"{cid}.csv"), "w") as f:
            f.write(csv_text)
    with open(os.path.join(PUBLIC_DIR, "summary.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print(f"wrote summary.json with {len(summary)} concepts (+ per-concept CSVs)")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    p1 = sub.add_parser("train"); p1.add_argument("concept")
    sub.add_parser("run-all")
    p2 = sub.add_parser("infer"); p2.add_argument("concept")
    p2.add_argument("--features", required=True)
    p2.add_argument("--baseline", default="linear", choices=["linear", "physics", "dummy"])
    sub.add_parser("export")
    a = ap.parse_args()
    if a.cmd == "list":
        list_concepts()
    elif a.cmd == "train":
        run_concept(a.concept)
    elif a.cmd == "run-all":
        for cid in ORDER:
            run_concept(cid)
    elif a.cmd == "infer":
        print(json.dumps(do_infer(a.concept, json.loads(a.features), a.baseline)))
    elif a.cmd == "export":
        do_export()


if __name__ == "__main__":
    main()
