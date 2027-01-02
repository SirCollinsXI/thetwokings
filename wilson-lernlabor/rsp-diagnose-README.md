# Wilson RSP diagnosis lesson — V0.4

Open `rsp-diagnose.html?lang=de|en|zh` directly or use the second tab in the ball/ring lab. With `from=lab` either lesson links back to the screw station. The ring replacement control compares the original and new radial clearances at the selected position. Changing the measurement position recalculates both values for that bore. Editing a bore or the ring diameter clears the comparison. The reference gap is illustrative.

## Learning sequence

1. **Identify the three components.** The conventional ring valve is shown as screw tip, moving check ring, and rear thrust/seat ring. These are separate parts. An original front view offers two, three or four vanes and optional carbide contact inserts. Neither selection changes a simulated performance score: vane count alone is not a quality ranking, and an insert cannot repair an enlarged barrel bore.
2. **Measure both partners.** Six fictitious bore readings represent three axial sections in the valve's working region, each in directions A and B. The ring outside diameter is measured separately. The selected reading determines the teaching clearance. A/B variation is a pair of readings, not a complete roundness measurement.
3. **Follow an external leak despite a closed seat.** The model deliberately holds the inner seat closed. The outer clearance between check ring and barrel remains a separate return route. Replacing only the ring restores its reference diameter and preserves every bore reading.

The measurement illustration is original and generic. Actual inspection requires the machine's measurement plan, suitable calibrated equipment, clean accessible measuring surfaces and a comparable documented temperature. Local maxima require additional measurements. Cold measurements are not automatically operating clearances; thermal expansion is not calculated. There are no universal OEM rejection limits in this lesson.

## Mathematical contract

`rsp-diagnose-model.js` is independent of the DOM and exports the same API as CommonJS and `window.RSPDiagnoseModel`:

- `defaults`, `presets`: frozen teaching assumptions and four fictitious wear cases;
- `inspect(readings, ringDiameter)`: section differences and diametral/radial clearances;
- `normalize(params)`: validates and copies inputs;
- `leakage(params)`: the ideal annular-clearance conductance;
- `simulate(params)`: 201 time samples, reserve and pressure histories, and a complete volume balance.

For a round concentric pair, diametral clearance is `c = D - d`; radial gap is `h = c / 2`. The mean diameter is `Dm = (D + d) / 2`. A thin Newtonian slit wrapped around the circumference gives the teaching approximation:

```text
Q = pi * Dm * h^3 * deltaP / (12 * viscosity * length)
```

The code converts mm to m, bar to Pa, and m³/s to cm³/s. It returns conductance `K` in cm³/(s·bar). A selected local measurement is intentionally idealized as a uniform clearance over the whole assumed sealing length. This does not reconstruct the leakage of a locally washed-out, eccentric or oval barrel. The thin-gap guard `h/Dm <= 0.02` is a mathematical model-domain limit, not a wear tolerance. Actual shear-thinning, temperature and pressure effects are excluded.

The pressure model starts at the selected target pressure. All pressures are relative to the screw-side return region. It isolates extra screw advance caused by leakage; normal flow to the tool is set to zero. With compliance `C`:

```text
C * dP/dt = Qin - K * P
reserve volume = nominal screw area * remaining cushion
```

The controller supplies enough to hold the target when possible, subject to a maximum supply rate and remaining reserve. Constant-supply intervals use an exact exponential update. If reserve ends inside a time step, that step is split at the actual exhaustion time. No reserve means no further screw delivery; stored compressed melt can still leak while pressure decays.

The numerical volume check is:

```text
delivered volume + C * initial pressure
  = leaked volume + C * current pressure
```

## Teaching examples, not measured machine data

At the common defaults (40 mm nominal size, viscosity 300 Pa·s, 400 bar pressure difference, 8 mm seal length, 3 cm³/s supply limit, 5 mm initial reserve, 3 s, compliance 0.002 cm³/bar):

| Fictitious case | Selected bore / ring Ø | Radial gap | Final reserve | Final model pressure |
|---|---|---|---|---|
| Reference | 40.00 / 39.94 mm | 0.030 mm | 4.989 mm | 400 bar |
| Worn ring | 40.00 / 39.70 mm | 0.150 mm | 3.599 mm | 400 bar |
| Enlarged bore, new ring | 40.30 / 39.94 mm | 0.180 mm | 2.563 mm | 400 bar |
| Both worn | 40.30 / 39.70 mm | 0.300 mm | 0 mm | about 1.23 bar |

The third case is intentional: leakage consumes reserve while pressure is still compensated. The fourth reaches both the chosen supply limit and the end of reserve. A pressure drop is not forced merely because a wear scenario is selected. Changing material viscosity assumptions changes the result.

The model does **not** calculate cavity pressure, a real machine setting, actual part weight or a wear diagnosis. Setpoint, cylinder melt pressure and cavity pressure are different quantities. Constant leakage creates systematic extra advance here; cycle-to-cycle variation requires varying conditions. Normal screw advance used to feed tool shrinkage is not proof of valve leakage.

## Public primary references

Reviewed 2026-12-07. References support the principles and inspection context, not the numerical teaching parameters. No source artwork or private attachments are copied.

- [Inmex — low-wear non-return valve, p. 1](https://inmex.de/wp-db6de-content/uploads/2025/06/Verschleissarme-Rueckstromsperre-1.pdf#page=1): conventional three components and protected contact surfaces; its special split-ring design is not copied into the generic drawing.
- [ARBURG today 18/2001, p. 19](https://www.arburg.com/media/daten/publications/today/ARBURG_today18_2001_524441_de.pdf#page=19): distinct radial and axial wear locations, longer closing travel after axial wear, and a particular carbide disc/pin implementation.
- [Reiloy Screw & Barrel Handbook, printed pp. 33–34 / PDF pp. 37–38](https://reiloyusa.com/assets/template/Medien/Dateien/reiloy-usa-11th-screw-barrel-hdbk-0819.pdf#page=37): measuring conditions, bore gauge and axial record. Its general clearance table is not reused as an RSP acceptance limit.
- [Mitutoyo — Inside Micrometers](https://www2.mitutoyo.co.jp/eng/about-metrology/knowledge/inside-measurements/): temperature, alignment and reference setting affect measurement.
- [ENGEL — process optimization](https://www.engelglobal.com/de/de/blog/tipps-zur-prozessoptimierung-beim-spritzgiessen): cushion variation has multiple causes; inspect valve, screw and barrel together.
- [Groche — non-return valves](https://www.groche.com/produkte/rueckstromsperren/): two-vane and conventional three-piece variants.
- [Köbel, RWTH Aachen (2024), p. 24 / PDF p. 29](https://publications.rwth-aachen.de/record/989203/files/989203.pdf#page=29): conventional three-vane valve and geometry-dependent closing.
- [EP1226920A1, Karl Hehl](https://patents.google.com/patent/EP1226920A1/en): four-vane example and wear-resistant contact elements; historical construction evidence, not a current spare-part recommendation.
- [EP0197431B1, Battenfeld](https://patents.google.com/patent/EP0197431B1/de): cylinder/tool pressure distinction, leakage and remaining cushion in process control; historical primary technical literature.

## Checks

```sh
node scripts/test-wilson-rsp-diagnose-model.cjs
python3 -m http.server 8765 --bind 127.0.0.1
# In a second terminal, with Playwright available:
ENGINE=chromium node scripts/test-wilson-rsp-diagnose-browser.cjs
ENGINE=webkit node scripts/test-wilson-rsp-diagnose-browser.cjs
```

Numerical checks use independent analytical cases and volume conservation, including capacity limitation, reserve exhaustion within a step, zero pressure/gap/duration and extremely small positive clearance. Browser checks cover the real controls, component/variant selection, measurement preservation after ring replacement, language changes, pressure/reserve behavior, invalid inputs, accessible interaction and mobile layout. Emulation is not a physical-machine or physical-phone validation.
