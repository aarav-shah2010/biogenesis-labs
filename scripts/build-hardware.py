"""Generate architecture records from the same variant definitions as CAD."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
designs = json.loads((root/"cad/designs.json").read_text())
profiles = {
    "glucotrace": ([35,68],[6,7], "Dry grayscale card series. Compare the variance of uncorrected counts and white-normalized readings, including repositioning and light leakage."),
    "ferriscope": ([39,77],[6,8], "Dry test/control stripes. Include blank, faint stripe, missing control and high background. Record control/test contrast separately."),
    "nephroratio": ([46,89],[7,8], "Pair independently printed optical zones. Replicate each and include a weak denominator case. Track cross-zone leakage and ratio errors against reference labels."),
    "lactapatch": ([45,86],[7,8], "Use the bench fixture and numbered gradient cards. Record delays between known card swaps, perturb fixture position and compare with fixed runs."),
    "triagearray": ([51,103],[7,9], "Use four independent indexed zones. Include discordant patterns and a missing blank, and verify controls are attached to the correct identity."),
    "histaguard": ([37,74],[6,8], "Use a printed kinetic sequence and shuffled steps. Compare endpoint and fixed-slope optical features without testing fish, histamine or allergens."),
    "tearprism": ([57,117],[8,10], "Scan registered left, center and right regions. Include scratch, offset and edge-glare patterns and check whether spatial contrast survives reseating."),
}
def row(part,model,price,quantity,url,dimensions,role):
    return dict(part=part,model=model,quantity=quantity,price=price,url=url,dimensions=dimensions,role=role)
records={}
for id,cfg in designs.items():
    cost,weeks,case=profiles[id]
    length=35 if cfg["height"]>=38 else 30
    bom=[
        row("Microcontroller","Raspberry Pi Pico SC0915",4,1,"https://pip.raspberrypi.com/categories/610-raspberry-pi-pico","51 × 21 mm PCB, 1 mm thick","USB CDC acquisition and I²C control"),
        row("Optical sensor","Adafruit 1334 TCS34725",7.95,1,"https://www.adafruit.com/product/1334","20.44 × 20.28 mm PCB","RGBC detector with white LED and IR filter"),
        row("Capture input","Normally-open momentary button or insulated bench switch",1.5,1,None,"Optional tethered input, choose after wiring layout","Selects the next indexed capture on GP5"),
        row("Wiring","Insulated low-profile hookup wires",2.5,1,None,"Measure available height and bend radius on first build","Power, control and local data"),
        row("Data and power cable","USB A or C to micro-B data cable",5,1,None,"Connector overmold must fit actual cutout","5 V USB source for bench and serial transport"),
        row("Fabrication","Matte PLA and opaque index card",8.5 if id!="tearprism" else 10,1,None,f'{cfg["length"]} × {cfg["depth"]} × {cfg["height"]} mm enclosure',"Light exclusion, alignment and detachable dry standards"),
        row("Fasteners",f"M3 × {length} mm button-head screws + matching M3 captive nuts",.75,4,None,"Verify screw engagement and no protrusion","Removable shell assembly"),
        row("Mounting","Thin insulated removable mounting tape",2.5,1,None,"Fit and trim using the actual mounting recess","Secure electronics and plaque without piercing PCBs"),
        row("Reference set","Matte white, black and numbered gray or colored card stock",2.5,1,None,f'{cfg["cardWidth"]} mm holder envelope',"Blank, illumination reference and repeatable challenge pattern"),
    ]
    if id=="lactapatch":
        bom.append(row("Benchtop fixture","PLA fixture with removable mounting tabs",3,1,None,"See fixture STL","Holds the wearable-form housing on a stable fixture"))
    records[id]=dict(
        cost=cost,weeks=weeks,bom=bom,
        architecture=[
            {"title":"Index the dry reference", "text":"Carrier positions in order: "+", ".join(cfg["stations"])+". Center the first printed target under the aperture and move one station between captures."},
            {"title":"Acquire dark and illuminated RGBC","text":"The #1334 sensor uses its white LED at fixed gain and integration. It is interrogated over I²C at address 0x29."},
            {"title":"Stream local frames","text":"The Pico captures one paired read per button press and streams schema biogenesis/v1 JSONL over the micro-USB CDC connection."},
            {"title":"Normalize and evaluate","text":"The browser subtracts the dark read, checks clipping and compares to the matching white reference. Missing calibration withholds normalized outputs."},
        ],
        power="Bench estimate 30–90 mA from 5 V USB (0.15–0.45 W). Instrument current and LED duty cycle require measurement. Use only low-voltage USB at the bench. Consult the current event guide for venue power rules.",
        compatibility="Pico GP0 SDA / GP1 SCL at 3.3 V logic, GP2 low or high-impedance for LED control, GP5 pull-up pushbutton. VIN uses 3V3(OUT). The sensor and Pico cavities use published PCB dimensions with fit allowances; loose wiring and connector envelopes need a first-build check.",
        firmware="MicroPython config.py chooses the device profile. main.py reads dark/illuminated channels and serializes timestamps, device ID, station, gain, raw units and ADC limit; the browser adds calibration and quality outputs.",
        bench=["Check the actual Pico and optics envelopes, wire strain relief and USB connector clearance before mounting.","Test fixed white and black cards repeatedly with the same spacing and gain.",case,"Collect repeat trials and save both the raw capture file and the session notes."],
        limitations="Physical measurements, connector fit, cross-zone leakage and region-dependent color calibration remain open. The prototype design uses only dry optical references. Cost includes spares and uncertainty; printer access, laptop, shipping and clinical components are outside the estimate.",
    )
(root/"data/hardware.json").write_text(json.dumps(records,indent=2,ensure_ascii=False)+"\n")
