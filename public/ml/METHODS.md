# Biogenesis Labs ML starters (synthetic, exploratory)

Seven reproducible synthetic ML starter projects, one per concept, run through a
shared stdlib-only CLI and per-concept configs. Display order: glucotrace,
ferriscope, nephroratio, lactapatch, triagearray, histaguard, tearprism.

> Synthetic exploratory starters only. Simulated optical features and surrogate
> targets; inert/approved educational surrogates, no actual samples or pathogens,
> no instructions for risky biology. No clinical, diagnostic, triage,
> food-safety, or independent experimental claims.

## Layout (owned paths: `ml/` and `public/ml/`)

- `ml/cli.py` shared CLI: `list`, `train <id>`, `run-all`, `infer <id>`, `export`
- `ml/common/` shared library: `data.py` (transparent generators + grouped splits),
  `models.py` (dummy + ridge-linear baselines), `metrics.py`, `plots.py` (SVG)
- `ml/concepts/<id>/config.json` per-concept config (generator + task + seed)
- `ml/outputs/<id>/` produced artifacts: `metrics.json`, `model.json`
  (portable JSON weights, schema in `ml/SCHEMA.md`), `parity.svg`, `shift.svg`,
  `dataset.csv` (full synthetic table with split/group columns)
- `public/ml/summary.json` web-consumable rollup `{ [id]: {...} }`; see `ml/SCHEMA.md`
- `public/ml/<id>.zip` per-concept standalone starter (config + `starter.py` +
  model + metrics + plots + README), stdlib only, ready to download

## Reproduce

```
python3 ml/cli.py run-all
python3 ml/cli.py export
python3 ml/cli.py infer glucotrace --features '[0.5,0.2,1.0,22.0,1.0]' --baseline physics --features '[0.5,0.2,1.0,22.0,1.0]'
```

## Method (same for all seven)

- Generator: features ~ Uniform ranges in config; target = intercept +
  dot(coefs, features) + per-group offset + Gaussian noise (binary histaguard
  uses a sigmoid + threshold + small label flip; triagearray has two outputs).
  Formulas and seeds are in `config.json` and `ml/common/data.py`.
- Splits: groups (strip lot / device / plate) shuffled by seed, split 60/20/20
  with non-overlapping groups for train/val/test.
- Baselines (all params fit on train groups only): dummy (mean/majority),
  physics (per-task interpretable calibration/threshold, see `ml/common/physics.py`
  and each config's `physics` block), ridge-linear (L2, closed form). Metrics:
  MAE/RMSE/R2 (regression, incl. multi-output mean), accuracy/precision/recall/F1
  + confusion counts (binary).
- Shift test: fresh groups with `shift_delta` added to feature 0 (illumination/gain
  shift); reported beside test metrics plus `shift.svg` bars.
- Serialize/infer: `model.json` holds weights + dummy + feature order; `infer`
  reloads it. Portable representation is plain JSON weights (see coordination note).
- Safety: histaguard uses an inert dye demo card only (no fish/allergens/histamine);
  lactapatch is benchtop kinetics only (no on-body wear, no sweat collection).

## Coordination note (open)

Portable model representation is currently plain-JSON weights (`model.json` +
`starter.py` inference). If you want an additional algorithm/transfer format
(e.g. ONNX, PMML, or a shared weight-exchange doc), say which and I will add an
exporter without changing the JSON default.
