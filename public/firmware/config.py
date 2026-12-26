"""Pick the CAD-matched dry optical demonstrator profile."""
PROFILE = "glucotrace"
CAPTURE_PIN = 5         # normally open switch or momentary bench jumper to ground
SDA_PIN = 0
SCL_PIN = 1
LED_PIN = 2            # Low turns the Adafruit #1334 LED off; high impedance turns it on
INTEGRATION_REG = 0xEB # 21 cycles × 2.4 ms
GAIN_REG = 1          # 4×
STATIONS = {
    "glucotrace": ("signal", "white"),
    "ferriscope": ("test", "control", "white"),
    "nephroratio": ("albumin", "creatinine", "white"),
    "lactapatch": ("kinetics", "white"),
    "triagearray": ("crp", "pct", "blank", "white"),
    "histaguard": ("kinetics", "white"),
    "tearprism": ("left", "center", "right", "white"),
}
