# Rückstromsperren · V0.3
Independent preview based on main, not dependent on EN37 PR #71. No merge or production deployment.
- From the screw station open its reference details and the new localized RSP lab link.
- Direct route: /wilson-lernlabor/rsp-labor.html?lang=de (en, zh also supported).
- Original schematic, not manufacturer's CAD or images. Ball and ring travel are illustrative and independently adjustable. No claim that a real ball valve always has longer travel.
- Injection time 0.8 s, holding time 1.2 s, ideal mass 50 g. Close time h/v; opening fraction max(0,1-t/tc). Backflow q(t)=4*opening+qLeak*(1-opening), where qLeak represents assumed effective flow and not physical gap. Integrated mass balance distinguishes closing and leakage losses. Holding compensation, material properties and machine controls omitted. Not predicted part or shot weight.
- Ten deterministic common perturbations (speed and leakage factors) for both designs; compare means and ranges, not empirical capability.
- Source: WITTMANN public plasticizing systems page, COMPLAST RSP function page, Milacron public C-series brochure p.19 (text verified, page-image retrieval unavailable). No drawings or private material used.
- Verified 294063 model states in the JavaScript implementation prior to commit; defaults 60 ms ball/20 ms ring; 0.120 g vs 0.040 g closure loss. Ring leak of 0.6 g/s reverses the result. Three complete translation dictionaries checked.
- Browser checks supplied for Chromium and WebKit, desktop/normal motion, emulated touch/normal and reduced motion. CI and physical iPhone acceptance pending until separately verified.
- Existing reference script URL version stays unchanged on this isolated preview to avoid overlapping PR #71. When subsequently merging, bump the cache version after resolving any concurrent reference changes.
