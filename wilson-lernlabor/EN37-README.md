# EN 37 · V0.2 (2026-12-07)
Isolated integration preview. Open /wilson-lernlabor/?lang=de#lab/explore/nozzle; the EN 37 entry is available at the nozzle station and in component references. The lab opens in a new tab; original mission state stays in the original tab. The localized return link opens the nozzle section in the selected lab language. Close the tab to return to the exact original mission state. Standalone access remains possible.
All drawings are original principle schematics. Values are illustrative, not product dimensions or operating setpoints. Only public manufacturer sources are linked. No confidential files are included.
Local V0.2 standalone Chromium regression: 84,336 force states, three languages, sliders, quiz, touch emulation and responsive checks passed. Full repository integration and WebKit are covered by the dedicated pull-request workflow; do not treat them as passed until the corresponding checks finish. Physical iPhone/Safari acceptance remains separate.

## V0.1.14 integration preview · 2027-01-01

Use the station or the detail view at `/wilson-lernlabor/?lang=de#lab/explore/nozzle`. The EN 37 tab reads the same site appearance preference as the main lab. When storage is unavailable it follows the system. The drawing and force model are unchanged. Switch languages after choosing a pressure, return to the nozzle and resume the original task. Closing the exercise tab keeps the original view available.

With a static server at the repo root on port 8765 and Playwright installed, run `ENGINE=chromium node scripts/test-wilson-en37.cjs` and repeat with `ENGINE=webkit`. Each engine exercises both entries in DE/EN/ZH with light/dark preferences opposite to the system, desktop keyboard and emulated touch, an existing V1 mission, denied storage and standalone language fallback. No physical device or production approval is implied.
