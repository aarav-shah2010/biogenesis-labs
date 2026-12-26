"""Regression + binary metrics, stdlib only."""
import math


def regression_metrics(y_true, y_pred):
    n = len(y_true)
    if n == 0:
        return {"n": 0, "mae": 0.0, "rmse": 0.0, "r2": 0.0}
    mae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / n
    mse = sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / n
    rmse = math.sqrt(mse)
    mean = sum(y_true) / n
    ss_tot = sum((a - mean) ** 2 for a in y_true)
    ss_res = sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) * 1.0
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 1e-12 else 0.0
    return {"n": n, "mae": mae, "rmse": rmse, "r2": r2}


def binary_metrics(y_true, y_pred):
    tp = sum(1 for a, b in zip(y_true, y_pred) if a == 1 and b == 1)
    tn = sum(1 for a, b in zip(y_true, y_pred) if a == 0 and b == 0)
    fp = sum(1 for a, b in zip(y_true, y_pred) if a == 0 and b == 1)
    fn = sum(1 for a, b in zip(y_true, y_pred) if a == 1 and b == 0)
    n = len(y_true)
    acc = (tp + tn) / n if n else 0.0
    prec = tp / (tp + fp) if (tp + fp) else 0.0
    rec = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = 2 * prec * rec / (prec + rec) if (prec + rec) else 0.0
    return {"n": n, "accuracy": acc, "precision": prec, "recall": rec,
            "f1": f1, "tp": tp, "tn": tn, "fp": fp, "fn": fn}


def multi_metrics(y_true, y_pred):
    k = len(y_true[0])
    per = []
    for j in range(k):
        per.append(regression_metrics([r[j] for r in y_true], [r[j] for r in y_pred]))
    mae = sum(p["mae"] for p in per) / k
    rmse = sum(p["rmse"] for p in per) / k
    return {"n": len(y_true), "outputs": per, "mae_mean": mae, "rmse_mean": rmse}
