# Emmas Küche: vom Garten in die Pfanne

## Plan

Restore the 16 September 2026 photo story without adding another carousel or changing recipe data. Keep cooking mode, three interactive photo aids, serving multipliers, print layout and DE/EN/简体中文. User authorized publication in the follow-up on 26 December 2026, after checks.

## Do

- One genuine harvest photo beside the ingredients, with an explicit historical-batch caption. All seven tomatoes remain visible; serving changes do not imply that the archive photo changes.
- One optional native details element recalls the initial two tomatoes. Its image has no src/srcset until opened. Expanded state survives language changes.
- The pan source **already existed** as `tomaten.webp`. Its interactive aid now uses `tomaten-garten.webp` with responsive sources and contain framing; no extra duplicate in the recipe. Old asset retained for cached clients.
- Adobe Photoshop crops and tonal adjustments only: highlights -15, darks +8, saturation -3. No generative fill, object removal, added food, duplicated tomatoes or altered cooking states.
- The automatic harvest crop clipped some garlic; corrected to bounds (left 0, top .32, right .94, bottom .82). Automatic pan crop clipped lower onions; corrected to (0, .20, 1, .96).
- Pantry crop from Adobe: x291 y401 w815 h556 of 1536×1152. Both tomatoes and the onion bag remain. Background distraction is reduced by cropping, not replaced.
- Adobe generated lossless PNG intermediates and proportional 480/960px (pantry 480/800px) variants. Sharp only encoded WebP at quality 78, stripping metadata. No extra local photo editing.
- Originals remain unchanged in the owner's saved files; only website derivatives enter Git. No private chat or source-file links are exposed on the website.

## Check

- Compared the three edited photos with their originals. Verified seven whole tomatoes in the harvest, two in the pantry photo, and the same pan contents and browning.
- All six derivatives have no EXIF, XMP, IPTC or ICC metadata. Fixed width/height, responsive sources, async decoding and deferred optional loading.
- WebP bytes: harvest 17,018 / 54,734; pantry 28,008 / 51,388; pan 60,510 / 201,380. Typical small-screen harvest adds about 17 KB at 1× density; high-density screens can select the larger version.
- Local WebKit recipe suite passes at 320px DE, 390px EN, 768px 中文, 1280px DE: both recipes, serving amounts, checkboxes, all six cooking steps, photo choices, zoom, timer, language/state persistence, print, offline/error fallbacks and no horizontal overflow.
- New tests cover deferred pantry source assignment, translated captions, persistent details state, immutable historical photo during scaling, contain framing and absence on the Baggers recipe.
- Chromium and deployment checks run on the separate PR. Real iPhone hardware is not available in this session; WebKit/touch checks are browser simulations.

## Act

Rejected two overly tight machine-selected crops, retained the existing three photo aids, avoided loading the optional image before interaction, and kept all original recipe quantities unchanged. Release only after PR checks and preview inspection; verify the production route after merge.
