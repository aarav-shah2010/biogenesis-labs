# `public/ml/summary.json` schema

Top level: `{ [id]: ConceptSummary }` with ids in display order: `glucotrace`,
`ferriscope`, `nephroratio`, `lactapatch`, `triagearray`, `histaguard`,
`tearprism`.

## ConceptSummary fields

- `id` (string), `title` (string), `task` (`regression` | `binary` | `multi`).
- `target` (string | string[]): synthetic surrogate target name(s); simulation
  units only, not a real analyte scale.
- `features` (string[]): feature names in model order.
- `counts`: `{ n_train, n_val, n_test, n_shift }`; splits are group-disjoint
  (see `groups` in `ml/outputs/<id>/metrics.json`).
- `test_metrics_linear` / `shift_metrics_linear`: ridge-linear metrics.
- `test_metrics_physics` / `shift_metrics_physics`: interpretable-baseline
  metrics, same shape as the linear ones.
  - regression: `{ n, mae, rmse, r2 }`
  - binary: `{ n, accuracy, precision, recall, f1, tp, tn, fp, fn }`
  - multi: `{ n, outputs: [{...regression} x2], mae_mean, rmse_mean }`
- `headline` / `headline_physics`: card-sized subsets (`rmse/mae/r2`,
  `accuracy/f1`, or `rmse_mean/mae_mean`).
- `physics_spec`: `{ kind, signal, formula, desc, params }` fitted on train only;
  `params` is `{ a, b }`, `{ threshold }`, or `{ outputs: [{ a, b } x2] }`.
- `seed`, `surrogate`, `disclaimer`.
- `artifacts`: relative paths `{ model, metrics, parity, shift, csv, zip }`.

# `model.json` schema (exact, for browser inference)

One file per concept at `ml/outputs/<id>/model.json` (also inside each zip).
Field order is not significant; all numbers are JSON numbers.

```
{
  "id": "glucotrace",
  "task": "regression" | "binary" | "multi",
  "feature_names": ["...", ...],
  "target": "..." | ["...", "..."],
  "weights": [bias, w1, ...] | [[bias, w1, ...], [bias, w1, ...]],
  "dummy": number | 0 | 1 | [number, ...],
  "threshold": 0.5,                 // binary task only (linear head)
  "physics": {
    "kind": "linear_1d" | "threshold" | "multi_1d",
    "signal": "abs_630nm",        // human-readable signal definition
    "formula": "y = a*abs_630nm + b",
    "desc": "...",
    "params": { "a": ..., "b": ... }          // linear_1d
             | { "threshold": ... }               // threshold
             | { "outputs": [{ "a":..., "b":... }, ...] }  // multi_1d
  },
  "seed": 101,
  "disclaimer": "..."
}
```

Browser inference, given a feature array `x` in `feature_names` order:

- regression: `prediction = weights[0] + sum(weights[i+1] * x[i])`.
- binary linear: `score = weights[0] + sum(weights[i+1] * x[i])`,
  `label = score >= threshold ? 1 : 0` (threshold is 0.5).
- multi linear: per output k, `p[k] = weights[k][0] + sum(weights[k][i+1] * x[i])`.
- physics `linear_1d`: compute the signal `s` per the concept's `signal`
  definition (see formulas below), then `prediction = a * s + b`.
- physics `threshold` (histaguard): `t = enzyme_color - background`,
  `label = t >= params.threshold ? 1 : 0`.
- physics `multi_1d` (triagearray): `s0 = spot_a - background`,
  `s1 = spot_b - background`, `p[k] = outputs[k].a * s[k] + outputs[k].b`.
- dummy: `value` is the train mean (regression/multi) or majority class (binary).

Per-concept signal formulas live in each config's `physics` block and in
`ml/common/physics.py#signal`. All signals use background subtraction,
ratiometric normalisation, a single kinetic slope, or a log-ratio; none use
real samples or calibrations.

# CSV downloads

`public/ml/<id>.csv` (also `ml/outputs/<id>/dataset.csv` and inside each zip)
columns: `split,group,<features...>,target` (or `target_<name>` per output for
triagearray). `split` is one of `train,val,test,shift`; `group` is the
device/lot id, disjoint across train/val/test. Regenerate everything with
`python3 ml/cli.py run-all && python3 ml/cli.py export`.
