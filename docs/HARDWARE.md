# Bench electronics and hardware integration

All seven assemblies use one Raspberry Pi Pico SC0915 (RP2040) and one Adafruit #1334 TCS34725 breakout. Each design changes the dry optical reference, mechanical registration, signal-quality task, and educational interpretation. One detector views the zones in sequence. It is a reflection experiment using broad RGB bands.

| Check | Engineering decision |
|---|---|
| Pico envelope | Nominal 51 × 21 mm PCB with 1 mm thickness. Test the actual USB overmold and wire routing before assembly. |
| RGB breakout envelope | 20.44 × 20.28 mm. The cradle pocket adds nominal clearance. The viewed area depends on sensor placement and the white LED. |
| Electrical link | I²C 0x29, 100 kHz, 3.3 V logic. USB CDC data from Pico to browser. |
| Illumination | Active-low LED control. GP2 drives low for dark and releases high impedance to let the breakout enable reflected light. |
| Power | 30–90 mA from 5 V USB provisional estimate. Measure using an approved low-voltage USB power meter. |
| Mounting | Keep the optical face clear, close the hood, route insulated wires away from the carrier and use a strain-relieved cable. |
| Files | Download the firmware starter ZIP, the sample CSV for your enclosure, and the CAD print manifest through the studio. |

## Verification ladder

1. Mechanical demonstrator: physically print an enclosure, fit a card, verify the indexed scan and check for fastener protrusion.
2. Functional sensor demonstrator: document real RGBC measurements using no-contact dry printed references in the teacher-supervised bench build. This is the intended competition prototype level.
3. Analytical biosensor: biological recognition must produce the measured signal. For this project that requires a separately approved educational assay and validation. No analytical assay has been run.
4. Clinical device: requires professional analytical and clinical validation and the applicable regulatory assessment. No clinical use is proposed for the studio.

## Bench acceptance candidates

Record enclosure revision, sample ID, index, operator, light condition and repeat count. First confirm dark response, white response and saturation. Run a series of repeated reseating trials. Select acceptance and rejection limits before opening the held-out trials. Print only one reader until you can verify that the cable, detector, screw stack and registration all fit.

- [Raspberry Pi Pico datasheet](https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf)
- [Adafruit TCS34725 breakout specifications](https://www.adafruit.com/product/1334)
- [Adafruit illumination and raw data reference](https://learn.adafruit.com/adafruit-color-sensors?view=all)
- [MicroPython RP2040 firmware](https://micropython.org/download/RPI_PICO/)
