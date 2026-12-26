# BioGenesis Labs

> **Live Demo:** [aarav-biogenesis-labs.vercel.app](https://aarav-biogenesis-labs.vercel.app) — Live interactive 3D biosensor CAD studio

## Biosensor Innovation Studio

A local research and engineering workspace for the 2026–27 TSA Biotechnology Design theme. The home page features AfterDark, SipSense, and TearScan. Each has an interactive CAD assembly, a plain-language sensing pathway, and a proposed bench comparison. The bench ideas section adds UreaTwin, Ember, and Gumline. SipSense includes a local CSV analysis worksheet. Open Original workspaces for the earlier Pico optical designs and experiments. All sensor performance numbers currently in the studio are explicitly simulated or attributed to literature.

## Run the studio

Requirements for development: Node.js 22+ with npm and Python 3.10+ for the download catalog.

```sh
npm ci
npm run build
npm run preview
```

Open **http://127.0.0.1:4176/**. Use `npm run dev` for interactive development after `npm run prepare:assets`. To regenerate the offline release ZIP from dist, run `python3 scripts/package-offline.py`. Dependency installation uses the registry. The built website runs offline at localhost, with no accounts, external fonts, paid APIs, or backend services.

With a delivered `dist` directory, Python alone can also serve the studio offline:

```sh
python3 -m http.server 4176 --bind 127.0.0.1 --directory dist
```

The release ZIP also ships with start.py as an offline launcher. Keep the server running while using the site. Use Chrome or Edge for Web Serial, and close a serial console before connecting the firmware. Other browsers can use simulation and CSV/JSONL import.

## Build and verify

- **Frontend** – React, Vite, Three.js and Lucide, with dependencies pinned in `package-lock.json`.
- **CAD** – Python 3.12 recommended. Create a virtual environment, install `cad/requirements.txt`, then run `python cad/needle_free.py` for the three new models or `python cad/generate.py` for the original assemblies. The generator checks valid solids, closed consistently wound STL meshes, scale, print envelopes and pairwise assembly volumes. STEP and GLB are generated from the same solids. See each print manifest.
- **Firmware** – see `firmware/README.md`. Use only teacher-supervised, low-voltage, dry-card demonstrations. The hardware and USB device transaction remain physically untested.
- **Machine learning** – `python3 ml/cli.py run-all` then `python3 ml/cli.py export`. Each ZIP also trains and infers standalone. Models use synthetic features and held-out generated source groups.
- **Asset catalog** – `npm run prepare:assets` after replacing a downloadable file. Run `npm test` for unit/contract checks and `npm run test:browser` for the local browser suite with a preview server running.
- **Competition documents** – see `docs/COMPETITION.md`, `docs/EXPERIMENTS.md`, `docs/AI-LOG.md`, and `docs/CRITICAL-REVIEW.md`. Check the current event guide and applicable PA instructions with the chapter advisor.
- **SipSense Rev C** – the model and TSA pages link the engineering drawing PDF, draft portfolio, and editable CAD package. Regenerate the mechanical export with `python cad/needle_free.py sipsense`. The portfolio records the measurements the team needs to collect for a submission.

## Project map

| Path | Contents |
|---|---|
| `src/` | Studio, 3D viewer, digital twins, sensor monitor and ranking |
| `data/` | Dossiers, hardware records, weights, judge questions and roadmaps |
| `cad/` | Editable parametric definitions and exporter |
| `public/cad/` | Three needle-free models, seven original readers, and two exhibit assemblies |
| `ml/` | Grouped synthetic studies, inference and portable model weights |
| `firmware/` | Pico MicroPython source, local serial schema and examples |
| `docs/` | Engineering evidence, competition references and templates |

The default Decision Room starts at a $250 ceiling and eight weeks. GlucoTrace leads the default ranking based on the evidence for enzyme optics and the simplicity of its dry-reference experiment. NephroRatio provides the strongest paired-marker investigation. TearPrism is the higher-risk spatial readout.
