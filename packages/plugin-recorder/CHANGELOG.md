# @xcwds/plugin-recorder

## 0.1.1

### Patch Changes

- 15954d5: Reformat Svelte components for prettier-plugin-svelte 4.2, which puts element content on its own lines. Svelte 5 trims whitespace at the start and end of an element, so nothing renders differently. Apps from `npm create @xcwds` with the scanner get the same layout.
- 2707115: In Chrome and other Chromium browsers on Android, a take now stops and is saved when the page is hidden, with the background notice, instead of going on recording silence: Android silences the microphone of an app in the background without muting or ending the track (#387).
- f2da49b: In Firefox for Android too, a take now stops and is saved when the page is hidden, with the background notice, instead of going on recording silence: the recorder's Android check (`onAndroid`, which replaces the unreleased `chromiumOnAndroid`) now matches any browser on Android (#390).
- ed75309: README: in Safari's MP4 (before iOS 18.4) WebKit's code hands over audio only every 10 seconds, so a crash there can lose up to 10 seconds, not only the last `timeslice`.
- 0f5a6d0: README: Safari takes only `echoCancellation` (by WebKit's code): `false` turns Apple's echo cancellation and gain control off together there, and `noiseSuppression` or `autoGainControl` alone changes nothing.
- 0d0e019: README: Safari records WebM/Opus since 18.4 (by WebKit's release notes), so the recorder picks WebM there; MP4 is for older Safari.
- ad0461c: The recorder now stops and saves a take when the microphone is muted mid-recording, as Safari on iOS does while the page is hidden, and says why in `notice`, instead of going on with nothing captured. A take paused through a mute is saved rather than resumed into silence.

## 0.1.0

### Minor Changes

- bf2a590: First release of `@xcwds/plugin-vault` (sensitive data, files and backups encrypted with `@xcwds/plugin-lock`'s passcode), `@xcwds/plugin-recorder` (voice recordings kept in the app, the microphone on only while recording), `@xcwds/plugin-scanner` (paper documents scanned to a PDF on the device, with no metadata) and `@xcwds/plugin-notion` (Notion pages downloaded through a relay you deploy and read offline).
