# Restlicht V0.5 – quiet homepage entry

> Historical V0.5 behavior. For the current original Club Mix and 0–100% playback control, see [Restlicht V0.7](restlicht-volume-v07.md).

The homepage opens the persistent player collapsed and selects `Restlicht (One Light – Extended Mix)`, the existing multilingual recording. It attempts native audio playback once. Browsers that permit audible autoplay start it immediately; a denial keeps the track at its beginning, shows a compact localized “Start music” hint, and leaves the Play button available. No unrelated click, navigation, timer, or muted-playback trick retries or bypasses a denied policy.

## Quiet audio

The background entry uses `music/audio/restlicht-one-light-background.mp3`, a playback derivative attenuated by 18 dB from the existing international MP3. The original six release recordings and `audio-manifest.json` remain unchanged. The derivative is not a seventh release title. `background-manifest.json` records its reproducible ffmpeg command, original/output hashes, dimensions and full-file decoded measurements.

Using a quieter source also works when iOS does not implement the media element's JavaScript volume adjustment. It retains the existing native audio pipeline without adding an AudioContext or its additional suspended/interrupted states. Attenuation describes the file signal, not device volume or perceived loudness. The listener controls the final device volume.

The homepage overlay identifies the international source as a quiet mix. Selecting the other language versions deliberately plays their original recordings; the expanded panel explains the difference. A normal direct visit to `/music/` retains its manual, original-recording player. Bringing an already playing standalone player onto the homepage preserves its actual source, position and level. Reloading a shell whose host pathname is `/music/` initializes the quiet international default, just like `/`.

## Listener choices

- The homepage and restored browsing URLs start collapsed. An explicit Music link opens the playlist.
- Pause, including the native audio/system controls, sets `sessionStorage['ttk.music.autostart'] = 'off'`. Navigation and reload respect this choice for the current tab.
- Closing pauses and returns to a normal page. The remembered choice prevents immediately opening again on the homepage. If session storage is unavailable, the returned URL carries `music=off` so closing still works.
- Explicit Play or successful native playback starts a listening session again. Merely opening the playlist does not undo a stop.
- Automatic entry starts a fresh quiet international recording; it does not pretend to preserve playback across a full reload.
- Same-tab internal browsing retains the identical native audio element and source. Collapse and repeated selection of the current track do not reload it.

## Verification

`scripts/test-music-overlay.cjs` runs real Chromium with two explicit autoplay policies. Permitted-policy tests require audible, advancing playback without a preceding click. Blocked-policy tests in DE/EN/ZH require a real denial, a compact visible hint, no navigation-triggered retry, and successful native playback after an actual Play click. Both use the deployed MP3 rather than mocked audio. Existing audio-identity/event probes cover homepage, lab routes, comics, sea chart, browser Back/Forward, language changes, and 390/320 px touch layouts. Further checks cover pause/reload, stop/manual restart, and unchanged standalone adoption.

Content-specific homepage/game suites initialize the real visitor state “music stopped in this tab” so their existing page-layout and app assertions stay scoped to those features. The dedicated overlay suite exercises default-on content navigation independently.

Mobile Chromium is not physical iPhone Safari. V0.4's continuous browsing was accepted by the user; V0.5's new automatic-entry and quiet-level behavior still needs observation on that device. Audible autoplay is a browser decision, including on iPhone, and is never promised universally.

## Primary references

- [WebKit autoplay guidance](https://webkit.org/blog/7734/auto-play-policy-changes-for-macos/): handle the `play()` promise and keep user controls.
- [MDN autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay): audible media may require user activation.
- [MDN media volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume) and [current compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/HTMLMediaElement.json): iOS Safari's volume limitation.
