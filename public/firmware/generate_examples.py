"""Generate openly synthetic USB-serial and CSV demo logs, with no hardware."""
import csv
import json
import math
from pathlib import Path

from config import STATIONS

EXAMPLES = Path(__file__).resolve().parent / "examples"
CHANNELS = ["r", "g", "b", "clear"]
HEADER = [
    "schema", "origin", "device_id", "run_id", "t_ms", "seq", "profile", "station", "units",
    "saturation", "gain", "integration_ms", *(f"raw_{c}" for c in CHANNELS),
    *(f"dark_{c}" for c in CHANNELS),
]
EXAMPLES.mkdir(exist_ok=True)
for profile, stations in STATIONS.items():
    rows = []
    for seq in range(54):
        idx = seq % len(stations)
        station = stations[idx]
        t = seq // len(stations)
        fraction = 1 if station == "white" else .40 + idx*.10 + .14*math.sin((t+idx)/3)
        dark = [int(41+4*j+4*math.sin(seq*.3+j)) for j in range(4)]
        raw = [int(v*fraction + dark[j] + 40*math.cos(seq*.4 + j)) for j,v in enumerate((8000,8500,6600,14700))]
        rows.append(dict(
            schema="biogenesis/v1", origin="simulated", device_id=f"sim-{profile}", run_id="example",
            t_ms=seq*300, seq=seq, profile=profile, station=station, units="count",
            raw=raw, dark=dark, saturation=21504, gain=4, integration_ms=50.4,
        ))
    (EXAMPLES / f"{profile}_demo.jsonl").write_text("".join(json.dumps(row)+"\n" for row in rows))
    with (EXAMPLES / f"{profile}_demo.csv").open("w",newline="") as fp:
        writer = csv.DictWriter(fp,HEADER,extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({
                **row, **{f"raw_{c}":x for c,x in zip(CHANNELS,row["raw"])},
                **{f"dark_{c}":x for c,x in zip(CHANNELS,row["dark"])},
            })
