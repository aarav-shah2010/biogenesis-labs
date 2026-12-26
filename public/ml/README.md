# public/ml (web consumption)

- `summary.json`: `{ [id]: {...} }` rollup for the seven concepts, in display
  order glucotrace, ferriscope, nephroratio, lactapatch, triagearray, histaguard,
  tearprism. Schema documented in `ml/SCHEMA.md`, including the exact
  `model.json` schema for browser inference.
- `<id>.zip`: standalone per-concept starter (stdlib only): `starter.py`,
  `config.json`, `model.json` (portable JSON weights + physics params),
  `metrics.json`, `dataset.csv`, `parity.svg`, `shift.svg`, `README.md`.
  Unzip and run `python3 starter.py --train`, then
  `python3 starter.py --infer --features '[...]'` (works from any directory).
- `<id>.csv`: synthetic feature/target table (`split,group,features,target`)
  for direct download; `split` is train/val/test/shift.
- Paths in `summary.json` `artifacts` are relative to this directory.

Each concept reports three baselines (dummy, physics, ridge-linear), all fitted
on train groups only. Synthetic exploratory content only. No clinical or
experimental claims.
