# Carrier room

The hero's Enter carrier button and tuner channel 00 open the same native dialog.
The chapter links close it and use the existing anchor and scroll behavior.
Escape or Close returns focus to the opener. The tuner uses 0 to enter or exit
Carrier and 1–4 for the artifact rooms. The artifact links in the hero lead
to their case studies when the room shaders are unavailable.

`carrier.js` progressively enhances the original sigil SVG. The first open
loads the unmodified local Three.js r185 modules from the npm package
`three@0.185.1` with the MIT license in `vendor/LICENSE-three.txt`. It draws the
sigil as one 3D point cloud. The portrait button scatters or reassembles the
points, and mouse movement tilts the cloud. The bounded canvas redraws while
the pointer or scatter transition settles and stops when the art is offscreen,
the room closes, or the tab is hidden. It listens to `portfolio:motion` and
uses still endpoints when motion is reduced. If WebGL or the renderer is
unavailable, the same button switches between two still SVG treatments.

Chapter colors still travel with scroll via the existing `data-chroma-zone`
and `--chroma-*` hooks. The palette mixes ground colors into graphite and
reduces hue travel, cursor tint and shader saturation.
