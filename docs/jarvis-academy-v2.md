# JARVIS Hardware Academy V2 — review gate
Status: isolated development prototype, 2026-12-07. Not a release or AAA-quality claim.

## Why rebuild
The merged GPU exercise (PR 59) uses a CPU rasterizer on Canvas 2D and simplified geometry. The case and screen extents overlap. The homepage only advertises PC checks / prices, and Wilson’s learning corner has no hardware lab link. Preserve the existing GPU exercise and PC advisor; do not merge until the new path is accepted.

## Delivered in this branch
- Local Three.js r180 WebGL modules with upstream MIT licence and original blob SHAs. Source: https://github.com/mrdoob/three.js/tree/r180. No external CDN, external textures, or network requests by the academy. Procedural reference scene, not manufacturer CAD.
- Upright generic ATX case, tray and stand-offs, separate desk monitor, motherboard 305 × 244 mm, horizontal 278 mm example GPU, rear brackets, PSU, fans, RAM, CPU/cooler, NVMe and cable representations. World units are centimetres; numeric checks cover principal enclosure bounds and clearance, not every mesh.
- Physical-material approximation, generated room environment/reflections, shadow maps, tone mapping, detailed procedural geometry, exploded view and component focus. Reflections are environment-based, not ray traced or true object-to-object reflections. Some vents are visual representations, not cut-out mesh or airflow simulation.
- Three simplified diagnosis scenarios, safety preparation, randomized answer positions, progress for the current page session. Hardware work and electrical testing are simulated; no real temperature or voltage computation.
- 13 terms with DE article/singular/plural, English, Mandarin and pinyin. Vocabulary is secondary to diagnosis and is also directly reachable from Wilson's hub. No changes to the existing Wilson lexicon or shared progress; integration is navigation only at this stage.
- Homepage spotlight near opening, explicit 3D preview only on user activation, direct diagnosis and vocabulary links; workshop and Wilson entry localized DE/EN/ZH.

## Review and next stages
1. Inspect real scene screenshots from the browser workflow. Review all rear I/O, GPU latch, RAM key, PSU shroud, cooling, standoffs, mounting screw alignment, and dimensions with a hardware reference. Review front/rear from multiple angles. No absolute fidelity claims before this.
2. Run desktop on the user's RTX 2060 at 1080p: target at least 60 FPS during interaction on high preset, measure frame times and memory (targets, not measured). For iPhone Safari target at least 30 FPS during interactions on economy preset, measure on real device. WebKit CI is simulation, not an iPhone test. Test pinch, drag and portrait layouts; assess alternative fallback.
3. Build high-detail models with bevels, physically accurate fasteners/connectors, actual perforations, PBR texture sets and LODs; consider baked lighting, higher fidelity materials, screen-space reflections or a separate native Unreal/Godot showcase. Do not equate WebGL shadow maps and environment maps with ray tracing or GTA VI fidelity. Use legal original or licensed source assets and maintain attribution.
4. Add disassembly/assembly actions with constraints and collision checks (DIMM key, PCIe retention, screw support, cooler mounting, cable connectors); add POST, thermal/airflow and power diagnosis with explicitly labelled model assumptions. Current choice-driven missions are not full physical assembly.
5. Connect stable hardware term IDs to Wilson review / repetition only after duplicate check and consent-aware local storage design; add audio/IPA and vocabulary directions after language review. Existing 879+ cards and their progress remain untouched.
6. Replace typographic homepage visual with a verified screenshot from the actual new scene after visual acceptance; preserve optional interactive preview. Maintain existing content, music, price radar and privacy behavior.
7. Only merge after real acceptance and regression review. This branch is independent; rebase against concurrent homepage/Wilson changes before merging.

## Current verification scope
The geometry/vocabulary data and JavaScript syntax were checked in a JavaScript isolate at authoring time. Browser workflow and screenshots are provided, but no real browser/GPU/iPhone result is claimed until recorded. Live website remained unchanged. No clinical/electrical advice, no PSU opening or live rewiring.
