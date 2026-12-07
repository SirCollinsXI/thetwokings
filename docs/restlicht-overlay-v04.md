# Restlicht V0.4 – persistent browsing player

Historical V0.4 behavior is documented below. V0.5 changes homepage entry to a collapsed, quiet international mix with an autoplay attempt and explicit fallback; see [restlicht-autostart-v05.md](restlicht-autostart-v05.md). The same persistent audio/navigation architecture remains in use.

Music links on the homepage open an expandable player. The host retains one native audio element while same-origin content pages navigate in their own iframe. A listener can also return from the standalone Music Lounge without replacing an already playing audio element.

## Navigation and scope

- The player appears after an explicit music-link click. Opening it does not autoplay.
- The compact bar reserves space below the page, including the mobile safe area. The expanded playlist overlays the lower part of the content.
- Page scripts, forms, games and local storage keep their own document context. No HTML replacement or repeated execution of global application scripts is used.
- The iframe owns native session history. Its load, popstate, hashchange and History API changes are mirrored with parent replaceState, never an additional parent pushState.
- The host keeps its original path; `music=1&view=<relative page URL>` makes the selected content restorable and shareable. Restoring/reloading does not autoplay.
- Existing absolute production links are normalized to the current deployment. External links and inline media documents open separately; explicit downloads and modified/new-tab clicks retain their behavior.
- Reopening Music shows the same player. Re-selecting the current song does not reload it. Collapsing does not pause it. The clearly labelled stop button ends playback and opens the current content as a regular top-level page.

## Shared playback

`music/catalog.js` defines the six existing tracks and translations. `music/playback.js` owns audio state, optional auto-next and available Media Session actions. Both the standalone lounge and overlay use the same controller. Music binaries and cover remain unchanged.

## Verification

`scripts/test-music-overlay.cjs` runs against `BASE_URL` or `PREVIEW_URL`. It exercises actual audio playback across homepage, learning-lab routes, comic pages, sea chart, language changes and browser Back/Forward. It requires the identical connected audio element and source, advancing playback time, and no pause/loadstart/emptied/abort/ended/error events during navigation. Additional checks cover adopting a playing standalone element, track selection, explicit pause/stop, restoring a URL without autoplay, and 390/320 px touch layouts.

The existing Cloudflare preview and production workflow runs this regression. Mobile Chromium emulation is not a real iPhone Safari acceptance test. Reloading the host, closing the tab, leaving the site in the same tab, or browser/OS interruption can stop playback. The implementation does not promise background playback beyond browser capabilities.
