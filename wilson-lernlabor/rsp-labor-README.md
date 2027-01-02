# Wilson RSP functional lab — V0.4

The screw station and its detailed reading both open `rsp-labor.html` in a new tab. `?from=lab&lang=de|en|zh` enables the localized return to `#lab/explore/screw` from either lesson. Closing the tab preserves the original view. The site appearance preference is read only. If storage is unavailable, the system theme applies. The nozzle station keeps its separate EN 37 lesson.

## Next lesson: components and barrel wear

The localized next-step link opens `rsp-diagnose.html`, documented in [rsp-diagnose-README.md](rsp-diagnose-README.md). It identifies the three standard ring-valve components and explores measurement of ring/barrel wear and the separate outer leakage path. The functional model on this page still isolates internal seat leakage.

## Corrected principle cross-sections

`rsp-diagram.js` contains an original, dimensionless schematic. The ball is an explicit, large circular sealing element inside the screw tip. Dosing flow enters through angled channels behind the ball, passes the open seat and travels around the ball. Injection pressure moves the ball rearwards relative to the screw tip. At zero lift, it touches both cross-section points of the annular seat. A qualitative solid pressure arrow is distinct from the dashed melt-flow arrows. No flow is drawn through an ideal closed seat. An intentionally selected leakage rate shows an assumed leakage path, not a dimensioned physical defect.

The ring drawing shows the opening gap at the rear seat and the internal annular passage. Both drawings use the screw tip as their reference frame; they do not animate the complete screw stroke. Displayed travel changes in proportion to the selected model travel. SVG nodes are updated without recreating the flow animation on every frame. Numbered component keys and localized accessible descriptions identify the ball/ring, seat, passages and ball travel stop.

No manufacturer CAD, photos, attachments, contact details or confidential source documents are included. Public sources are linked, not copied as artwork.

## Model and boundaries

- Neutral starting values for both designs: **0.8 mm travel, 40 mm/s relative closing speed, 0 g/s seat leakage**. These are teaching assumptions, not measured properties or a design ranking.
- Closing time `t_close = stroke / speed`. Opening decreases linearly to zero. The assumed backflow rate decreases from 4 g/s to the selected seat-leakage rate. Loss is its exact time integral.
- Ideal model mass 50 g; injection 0.8 s plus holding 1.2 s. The ten model shots use the same deterministic speed/leakage factors for both designs. Chart axes adapt to the displayed values.
- With the neutral defaults both close in 20 ms and lose 0.040 g during closure. An explicit comparison with 2.4 mm ball travel and 0.8 mm ring travel gives 60/20 ms and 0.120/0.040 g. These differences follow from the chosen inputs, not the valve names.
- The model excludes pressure-dependent speed and flow, viscosity, temperature, compressibility, cavities, runners, packing compensation and actual part weight. The qualitative pressure arrows are not pressure calculations.
- Only the internal seat path is modelled. Possible external clearance leakage between screw tip and barrel is excluded. A tight ball seat does not prove a leak-free complete valve.

## Public technical references

Reviewed 2026-12-07. Manufacturer descriptions are qualitative; none provides the simulation's calibration values.

1. [Ganzelewski — Rückstromsperren](https://ganzelewski.de/rueckstromsperren/): opening/closing principle, high tightness, its low-wear design and replaceable ball/seat disc.
2. [Euro-Stel — Non-return valves](https://eurostel.be/en/injection-moulding/terugslagkleppen/): response and repeatability, manufacturing complexity/cost and design-specific refurbishment. No universal precision ranking is inferred.
3. [WITTMANN — Plasticizing Systems, p. 11](https://www.wittmann-group.com/sites/default/files/2020-10/plastifiziersysteme_en_2019-01_web.pdf#page=11): ring/ball designs and flow cross-sections. Its wear discussion (pp. 5–7) explains the influence of material and process.
4. [Demag — DE10210464A1 (2003), description](https://patents.google.com/patent/DE10210464A1/de): design-specific external leakage/wear/shear trade-off. This historical patent is not a current product specification.
5. [Milacron — C series, p. 19](https://www.milacron.com/wp-content/uploads/2025/09/C-Serie-0925-A4-Prospekt-EN_k0.pdf#page=19): short-stroke sliding ring reference.
6. [COMPLAST — RSP](https://www.complast.de/produkte/ersatzteile/spritzeinheiten/rsp/): general non-return valve function.

Abrasive wear and ease of replacement are application- and construction-dependent. The page does not present greater abrasive wear or harder replacement as inherent to every ball valve.

## Reproducible checks

Run from the repository root:

```sh
node scripts/test-wilson-rsp-model.cjs
python3 -m http.server 8765 --bind 127.0.0.1
# In a second terminal with Playwright installed:
ENGINE=chromium node scripts/test-wilson-rsp-browser.cjs
ENGINE=webkit node scripts/test-wilson-rsp-browser.cjs
ENGINE=chromium node scripts/test-wilson-rsp-route.cjs
ENGINE=webkit node scripts/test-wilson-rsp-route.cjs
```

Model checks cover numerical reference cases, closure boundaries, conservation/monotonic loss, neutral defaults, phase continuity and invalid inputs. Diagram checks verify actual ball-seat contact and exact minimum distance of each flow segment from the sphere, including nearly closed positions.

Browser checks exercise the actual reference link/pop-up and return route, all three languages, visible circular ball and proportional movement, melt direction and seat closure, leakage precision, play/pause, reset, keyboard controls, motion preference and expanded table layout at 320/390/1280 px. Mobile emulation is not a physical iPhone test.

The isolated CI pins Ubuntu 24.04 because Playwright 1.56.1 does not support Ubuntu 26.04, which the previous `ubuntu-latest` runner selected. The workflow has read-only repository permissions and no production deployment step. RSP resource URLs and the lab reference script have preview cache versions.
