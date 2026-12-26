# Pico optical bench firmware

Educational dry-reference starter, physically untested. Use teacher-supervised low-voltage power and dry cards. One pixel-sized RGBC detector reads whichever card zone the operator indexes under its aperture.

## Compile and load

1. Use the RP2040 Pico build of MicroPython from [micropython.org/download/RPI_PICO](https://micropython.org/download/RPI_PICO/). Follow the official BOOTSEL instructions.
2. Edit PROFILE in config.py to match your assembly. Copy config.py and main.py to the Pico filesystem with Thonny or mpremote. Close the REPL/serial terminal before using the browser. Leave only one serial client connected.
3. With USB disconnected, connect the Adafruit #1334 breakout VIN to Pico 3V3(OUT), GND to GND, SDA to GP0, SCL to GP1 and LED to GP2. Connect a normally-open low-voltage momentary switch between GP5 and ground. Power only through the Pico micro-USB cable. Record your actual board revision and pinout.
4. Attach the enclosure. Connect the Pico to Chrome or Edge at the local studio URL. Align the first zone indicated by the manifest. Press once per index, moving the card between presses. Each sequence wraps after white. Reset the board and re-index if a step is skipped. Dark and illuminated captures require the card to stay still during each press.
5. If the browser or prototype is unavailable, use the simulated example CSVs. Those logs intentionally declare simulated origin.

## Data contract

Each capture is one UTF-8 JSON line with schema biogenesis/v1. Raw and dark arrays use red, green, blue, clear order. t_ms is elapsed controller time. seq increments from zero when firmware restarts. device_id names the controller. run_id identifies a boot session so calibration cannot cross restart boundaries. profile and station name the enclosure and manual index. Raw units are integer counts. Saturation, gain and integration_ms describe the acquisition settings. The browser adds receipt timestamps and keeps capture origin distinct from import and replay transport.

The browser computes max(0, raw-dark) and divides by the same-run white zone counts to obtain a reference ratio. High ambient or clip flags invalidate the affected read. The browser exports the raw and corrected channels in CSV, and captures a provenance-preserving JSONL plus a run log. Its data checks operate on optics only. The ML Lab models use different synthetic feature definitions.

## Bench checks

Check breakout ID and address, mount orientation, USB plug clearance, reference polarity, detector saturation, ambient/dark readings, spacer height, repeatability, and index registration. Calibrate using a dry opaque white target with the hood assembled. Verify the capture order against the assembly manifest. Log raw and dark counts and keep food-grade or biological materials outside the instrument.

References: [Pico datasheet](https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf) · [Adafruit breakout](https://www.adafruit.com/product/1334) · [Adafruit learning system](https://learn.adafruit.com/adafruit-color-sensors?view=all)
