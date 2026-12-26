# LactaPatch print and assembly manifest

Millimeters. Rev A. Digitally checked, physically untested. Matte black PLA for the hood interior or black card inserts to suppress glare. Keep the sensor face clean and uncovered.

## Build preparation

Use a 0.4 mm nozzle, 0.20 mm layers, four walls, five top and bottom layers, and 20% infill as starting estimates. Use a light brim for tall/inverted walls if needed. Test the short card guide with a clearance coupon first. Turn the hood roof toward the print bed as supplied. The card portal meets the plate when assembled and may need local bridge support depending on the slicer. Remove supports and debris before optics tests.

| Part | Estimate, g | Starting orientation |
|---|---:|---|
| Lower enclosure | 12.8 | Largest flat face on build plate |
| Optical guide deck | 8.4 | Largest flat face on build plate |
| Light exclusion hood | 17.0 | Roof on build plate |
| Instrument badge | 0.3 | Largest flat face on build plate |
| Indexed card carrier | 3.3 | Largest flat face on build plate |
| Optics cradle | 1.8 | Largest flat face on build plate |
| Benchtop mounting plate | 16.5 | Largest flat face on build plate |

Material uses 1.24 g/cm³ and a provisional effective 48% of solid CAD volume. Obtain a slicer-specific forecast for your settings. All printable parts fit a 180 mm cube in their supplied print orientations. Mounting hardware is 4 × M3 button-head screws and M3 hex nuts; check the exact stack on your calibration print. Nominal screw length for this height is 30 mm. Fit should retain full thread engagement with no underside protrusion.

## Assembly

1. Check the USB cutout with the actual connector before mounting. Seat the 51 × 21 mm Pico on the padded stops with its connector toward the left window. Fix it with approved removable tape. Keep conductors insulated.
2. Place the optics board in the cradle with its LED and sensor aimed through the lower aperture. Check the component and header orientation, attach the cradle to the hood underside, and leave wire slack. Use low-profile wiring and test before fitting the hood. Route an optional tethered switch through the small secondary slot; confirm mechanical strain relief.
3. Route wires through the deck opening. Join the hood, deck and base with four screws through the coaxial holes. Use shorter fasteners if your final head stack can fully engage the nuts without protrusion.
4. Mount the dry printed reference in the carrier pocket; seat and align it flat. Index the strip toward the sensor using the ordered zones listed below. Check the blank, white response, alignment and light leaks before collecting evidence.
5. For LactaPatch, attach the fixture plate to a stable benchtop. Use dry cards only in the assembled instrument.

## Read sequence

kinetics, white. Nominal index pitch 13 mm. The actual viewed area depends on emitter geometry, distance, material and light baffles. Establish repeatability with printed targets before citing any analytical capability.

## Validation limits

Under-0.02 mm³ overlaps are treated as numerical contact. B-rep validity and self-interference, STL manifold/orientation, print scale and modeled-part overlap are checked. An independent tessellated triangle self-intersection audit and cable installation paths need follow-up. Printer and material tolerances need a fit print. Use a cold fit test, cable bend-radius check, pull-and-reseat series, optical leak check and a repeated-reference study before presenting data. The geometry is an educational demonstrator design. Keep specimens and liquid samples out of the enclosure.
