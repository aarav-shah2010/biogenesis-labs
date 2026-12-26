"""MicroPython, Raspberry Pi Pico and Adafruit #1334. Dry targets only."""
import machine
import os
import time
import ubinascii
import ujson

from config import CAPTURE_PIN, GAIN_REG, INTEGRATION_REG, LED_PIN, PROFILE, SDA_PIN, SCL_PIN, STATIONS

ADDR = 0x29
REG_ENABLE = 0x00
REG_INTEGRATION = 0x01
REG_CONTROL = 0x0F
REG_ID = 0x12
REG_STATUS = 0x13
REG_CHANNELS = 0x14
COMMAND = 0x80
AUTO_INCREMENT = 0x20
MAX_COUNT = min(65535, (256 - INTEGRATION_REG) * 1024)
WAIT_MS = int((256 - INTEGRATION_REG) * 4.8) + 9


class Reflectance:
    def __init__(self, i2c, illumination):
        self.i2c = i2c
        self.led = illumination
        chip = self.i2c.readfrom_mem(ADDR, COMMAND | REG_ID, 1)[0]
        if chip != 0x44:
            raise RuntimeError("Expected TCS34725 ID 0x44, got %02x" % chip)
        self.write(REG_ENABLE, 1)
        time.sleep_ms(5)
        self.write(REG_INTEGRATION, INTEGRATION_REG)
        self.write(REG_CONTROL, GAIN_REG)

    def write(self, register, byte):
        self.i2c.writeto_mem(ADDR, COMMAND | register, bytes((byte,)))

    def read(self, lit):
        if lit:
            self.led.init(machine.Pin.IN)
        else:
            self.led.init(machine.Pin.OUT, value=0)
        self.write(REG_ENABLE, 1)
        self.write(REG_ENABLE, 3)
        time.sleep_ms(WAIT_MS)
        if not (self.i2c.readfrom_mem(ADDR, COMMAND | REG_STATUS, 1)[0] & 1):
            raise RuntimeError("RGBC conversion incomplete")
        raw = self.i2c.readfrom_mem(ADDR, COMMAND | AUTO_INCREMENT | REG_CHANNELS, 8)
        self.write(REG_ENABLE, 1)
        counts = [raw[i] | (raw[i + 1] << 8) for i in (0, 2, 4, 6)]
        return counts[1:] + counts[:1]

    def capture(self):
        dark = self.read(False)
        raw = self.read(True)
        self.led.init(machine.Pin.OUT, value=0)
        return raw, dark


def emit(record):
    print(ujson.dumps(record))


def main():
    stages = STATIONS[PROFILE]
    device = "pico-" + ubinascii.hexlify(machine.unique_id()).decode()
    i2c = machine.I2C(0, sda=machine.Pin(SDA_PIN), scl=machine.Pin(SCL_PIN), freq=100000)
    light = machine.Pin(LED_PIN, machine.Pin.OUT, value=0)
    switch = machine.Pin(CAPTURE_PIN, machine.Pin.IN, machine.Pin.PULL_UP)
    sensor = Reflectance(i2c, light)
    run_id = ubinascii.hexlify(os.urandom(6)).decode()
    session = time.ticks_ms()
    seq = 0
    was_down = False
    while True:
        down = not switch.value()
        if down and not was_down:
            time.sleep_ms(30)
            down = not switch.value()
            if down:
                try:
                    raw, dark = sensor.capture()
                    emit({
                        "schema": "biogenesis/v1", "origin": "device",
                        "device_id": device, "run_id": run_id, "t_ms": time.ticks_diff(time.ticks_ms(), session),
                        "seq": seq, "profile": PROFILE, "station": stages[seq % len(stages)],
                        "units": "count", "raw": raw, "dark": dark,
                        "saturation": MAX_COUNT, "gain": (1, 4, 16, 60)[GAIN_REG],
                        "integration_ms": (256 - INTEGRATION_REG) * 2.4,
                    })
                    seq += 1
                except (OSError, RuntimeError) as error:
                    light.init(machine.Pin.OUT, value=0)
                    emit({"type": "log", "level": "error", "message": str(error)})
        was_down = down
        time.sleep_ms(17)


if __name__ == "__main__":
    main()
