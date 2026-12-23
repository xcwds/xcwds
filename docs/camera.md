# Camera support

What each browser lets a page do with the camera, for
[`@xcwds/plugin-camera`](../packages/plugin-camera/README.md) and the plugins that build on it
([#142](https://github.com/xcwds/xcwds/issues/142)), and with the microphone, for
[`@xcwds/plugin-recorder`](../packages/plugin-recorder/README.md) ([#150](https://github.com/xcwds/xcwds/issues/150)). Published compatibility data disagrees with
itself here, so each cell says where it comes from:

- **✅ checked**: run in that browser, at the version given.
- **📚 sources**: what the linked sources say, not yet checked on a device.
- **📱 check**: the sources don't settle it; it needs a check on a real phone or computer.

Firefox and Chrome on iOS are built on WebKit (Apple requires it), so they behave like the Safari
column, except that only Safari can add a page to the Home Screen.

## The matrix

| Feature                                                                      | Chrome, Android                                                                                                                                                                                                         | Firefox, Android                                                                                                                                                                                                                                                                         | Safari, iOS (browser · Home Screen app)                                                                                                                                                                                                        | Chrome, computer                                                                                                                                                                                  | Firefox, computer                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`getUserMedia`][gum] video                                                  | 📚 yes                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                                   | 📚 yes · 📚 yes since iOS 13.4                                                                                                                                                                                                                 | ✅ yes (Chromium 159, Linux)                                                                                                                                                                      | ✅ yes (Firefox 160, Linux)                                                                                                                                                                                                                      |
| [`facingMode`][facing] front / back                                          | 📚 yes                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                                   | 📚 yes                                                                                                                                                                                                                                         | 📚 webcams usually report none; ✅ none on the fake camera (Chromium 159)                                                                                                                         | 📚 webcams usually report none; ✅ `environment` on the fake camera (Firefox 160)                                                                                                                                                                |
| Switching cameras without a new prompt                                       | 📚 yes, any camera ([Chromium][cr-mdc])                                                                                                                                                                                 | 📚 only with "Remember decision for this site" ticked: the answer then covers every camera on the site; without it each request asks again ([Firefox for Android][ff-cam]); 📱 check with two cameras                                                                                    | 📚 yes while the page stays loaded: an Allow covers every camera for that page and site until it loads a new document, or the camera has been off for 10 minutes ([WebKit][wk-gum])                                                            | ✅ yes, one grant covers every camera (Chromium 159, two fake cameras)                                                                                                                            | 📚 only with "Remember for all cameras" ticked: without it an Allow covers the camera picked in the prompt, and that camera for an hour after it stops in that tab, so another camera asks again ([Firefox][ff-perm]); 📱 check with two cameras |
| Permission remembered                                                        | 📚 yes, per site                                                                                                                                                                                                        | 📚 only with "Remember decision for this site" ticked (unticked by default, and not offered in a private tab): then per site, for every camera; without it the answer lasts for that one request ([Firefox for Android][ff-cam])                                                         | 📚 only as Safari or the Home Screen app keeps it: WebKit keeps an Allow only while the page stays loaded and asks the app about every other request ([WebKit][wk-ask]); 📱 check whether a Home Screen app asks on every launch (reported to) | ✅ yes, per site: a stored Allow or Block still holds after a relaunch (Chromium 159); 📚 except "Allow this time" (since Chrome 116), which ends with the visit ([Chrome][otp])                  | ✅ yes, per site: a remembered Allow or Block still holds after a relaunch (Firefox 160)                                                                                                                                                         |
| Largest stream, `width`/`height` `ideal` 4096                                | 📚 the camera's largest size, by width + height, of the YUV sizes it lists; each side over 4096 is cropped to 4096, so a camera over it both ways gives 4096 × 4096 ([Chromium][cr-ideal]); 📱 check what a phone lists | 📚 the camera's largest size; each side over 4096 is cropped to 4096, so a camera over it both ways gives 4096 × 4096 ([Gecko][ff-ideal]); 📱 check what a phone lists                                                                                                                   | 📚 the camera's largest width and largest height, each capped at 4096, when one format has that size, such as 4032 × 3024 ([WebKit][wk-ideal]); 📱 check what an iPhone's cameras list                                                         | ✅ the camera's largest (3840 × 2160 from the fake camera, Chromium 159)                                                                                                                          | ✅ the camera's largest (4096 × 2160 from the fake camera, Firefox 160)                                                                                                                                                                          |
| Largest stream, no constraints                                               | 📚 640 × 480, or the camera's size nearest it ([Chromium][cr-default])                                                                                                                                                  | 📚 640 × 480, or the camera's nearest size at or above it ([Gecko][ff-default])                                                                                                                                                                                                          | 📚 aims for 640 × 480 at 30 fps, the `ideal` WebKit adds when the page names no size ([WebKit][wk-default])                                                                                                                                    | ✅ 640 × 480 (Chromium 159, fake camera)                                                                                                                                                          | ✅ 640 × 480 (Firefox 160, fake camera)                                                                                                                                                                                                          |
| [`getCapabilities()`][caps], `getSettings()`, `applyConstraints()`           | 📚 yes                                                                                                                                                                                                                  | 📚 yes, `getCapabilities()` since Firefox 132 ([BCD][bcd-track])                                                                                                                                                                                                                         | 📚 yes                                                                                                                                                                                                                                         | ✅ yes (Chromium 159)                                                                                                                                                                             | ✅ yes (Firefox 160)                                                                                                                                                                                                                             |
| [Image Capture constraints][spec]: `zoom`, `pan`, `tilt`                     | 📚 `zoom` on cameras that have it ([web.dev][ptz])                                                                                                                                                                      | 📚 no ([1419688][bz-zoom])                                                                                                                                                                                                                                                               | 📚 `zoom` since iOS 17 ([Safari 17][s-17]): from 0.5× on a phone with an ultra-wide camera, up to 10× at most ([WebKit][wk-cap]); no `pan` or `tilt` ([WebKit][wk-idl])                                                                        | 📚 pan/tilt/zoom webcams ([web.dev][ptz]); ✅ only once the site has the pan-tilt-zoom permission: then all three on the fake camera, else none (Chromium 159); 📚 asking for them prompts for it | 📚 no ([1419688][bz-zoom]); ✅ none on the fake camera (Firefox 160)                                                                                                                                                                             |
| `torch`                                                                      | 📚 yes, back camera                                                                                                                                                                                                     | 📚 no ([888177][bz-ic])                                                                                                                                                                                                                                                                  | 📚 yes, on a camera with a light (the back one), already in iOS 17; `getSettings()` read it wrong until iOS 18.4 ([WebKit 280970][wk-torch])                                                                                                   | 📚 webcams have none; ✅ none on the fake camera (Chromium 159)                                                                                                                                   | 📚 no ([888177][bz-ic]); ✅ none on the fake camera (Firefox 160)                                                                                                                                                                                |
| `focusMode`, `focusDistance`, `exposureMode`, `whiteBalanceMode`             | 📚 where the camera has them                                                                                                                                                                                            | 📚 no ([888177][bz-ic])                                                                                                                                                                                                                                                                  | 📚 `whiteBalanceMode` since iOS 17.4 ([Safari 17.4][s-174]); `focusDistance` in `getCapabilities()` only, so it can be read but not set; no `focusMode` or `exposureMode` ([WebKit][wk-idl])                                                   | ✅ focus and exposure from the fake camera (Chromium 159)                                                                                                                                         | 📚 no ([888177][bz-ic]); ✅ none on the fake camera (Firefox 160)                                                                                                                                                                                |
| [`ImageCapture`][ic]: `takePhoto`, `grabFrame`, `getPhotoCapabilities`       | 📚 yes                                                                                                                                                                                                                  | 📚 no; `dom.imagecapture.enabled` (off, as on a computer) gives the same old draft: `takePhoto()` only, a JPEG of the next frame in a `photo` event ([Gecko][ff-ic-pref])                                                                                                                | 📚 yes since iOS 18.4, `grabFrame` since iOS 26 ([BCD][bcd-ic])                                                                                                                                                                                | ✅ yes (Chromium 159)                                                                                                                                                                             | ✅ no; `dom.imagecapture.enabled` gives an old draft: `takePhoto()` only, the photo in a `photo` event (Firefox 160)                                                                                                                             |
| [`BarcodeDetector`][bd] and `getSupportedFormats()`                          | 📚 yes                                                                                                                                                                                                                  | 📚 no                                                                                                                                                                                                                                                                                    | 📚 only behind the Shape Detection API feature flag, since iOS 17 ([BCD][bcd-bd])                                                                                                                                                              | 📚 macOS and ChromeOS only; ✅ none on Linux (Chromium 159)                                                                                                                                       | ✅ no (Firefox 160)                                                                                                                                                                                                                              |
| [`createImageBitmap`][cib] with `imageOrientation: 'from-image'`             | 📚 yes                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                                   | 📚 yes since iOS 15 ([BCD][bcd-cib])                                                                                                                                                                                                           | ✅ yes (Chromium 159)                                                                                                                                                                             | ✅ yes (Firefox 160)                                                                                                                                                                                                                             |
| [`OffscreenCanvas`][oc]                                                      | 📚 yes                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                                   | 📚 yes since Safari 16.4                                                                                                                                                                                                                       | ✅ yes (Chromium 159)                                                                                                                                                                             | ✅ yes (Firefox 160)                                                                                                                                                                                                                             |
| [`canvas.toBlob`][tb] `image/jpeg` · `image/webp`                            | 📚 yes · yes                                                                                                                                                                                                            | 📚 yes · yes                                                                                                                                                                                                                                                                             | 📚 yes · no (it falls back to PNG)                                                                                                                                                                                                             | ✅ yes · yes (Chromium 159)                                                                                                                                                                       | ✅ yes · yes (Firefox 160)                                                                                                                                                                                                                       |
| [`navigator.storage.persist()`][persist]                                     | 📚 granted silently or refused, by how the site is used                                                                                                                                                                 | 📚 asks with a prompt, and remembers the answer for the site ([Firefox for Android][ff-persist])                                                                                                                                                                                         | 📚 never asks: refused in the browser unless Safari lists the site · granted in a Home Screen app ([WebKit][wk-persist])                                                                                                                       | ✅ refused without a prompt on a new site (Chromium 159); 📚 granted silently once the site is used more                                                                                          | ✅ asks with a prompt (Firefox 160)                                                                                                                                                                                                              |
| The stream when the page is hidden, the phone locks, and the app is reopened | 📚 stopped while Chrome is in the background or the phone is locked, started again when it's back; the track stays live and unmuted ([Chromium][cr-bg]); 📱 check                                                       | 📚 muted while Firefox is in the background or the phone is locked: the track fires `mute` and stays live, and Android closes the camera; when Firefox is back the track fires `unmute`, but nothing opens the camera again, so it most likely gets no frames ([Gecko][ff-bg]); 📱 check | 📚 muted while hidden: the track stays live but fires `mute` and gets no frames, then `unmute` when the page is shown ([WebKit][wk-hide]); 📱 check the lock                                                                                   | ✅ a hidden tab keeps it: the track stays live and unmuted and frames keep coming, though the page paints none until the tab is back in front, and nothing else changes then (Chromium 159)       | ✅ a hidden tab keeps it: the track stays live and unmuted, frames keep coming, and nothing changes when the tab is back in front (Firefox 160)                                                                                                  |
| [Web Share with files][share] (`canShare({ files })`)                        | 📚 yes                                                                                                                                                                                                                  | 📚 no: Web Share, but not with files ([BCD][bcd-share])                                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                         | 📚 Windows, ChromeOS and macOS; ✅ no Web Share on Linux (Chromium 159)                                                                                                                           | ✅ no Web Share on Linux (Firefox 160); 📚 on any system only behind `dom.webshare.enabled`, and never with files ([BCD][bcd-share])                                                                                                             |
| Manifest [`share_target`][target] with files                                 | 📚 yes, for installed apps                                                                                                                                                                                              | 📚 no                                                                                                                                                                                                                                                                                    | 📚 no                                                                                                                                                                                                                                          | 📚 ChromeOS only: on Windows, macOS and Linux Chrome keeps it but puts the app in no share menu ([Chromium][cr-share])                                                                            | 📚 no                                                                                                                                                                                                                                            |

Whatever a cell says, the plugin checks the feature at run time rather than by browser: no
hardware zoom means an honestly labelled digital zoom, no `ImageCapture` means a frame from the
video, no Web Share with files means Save.

### Microphone and recording

| Feature                                                              | Chrome, Android                                                                                                                                                                                                                                         | Firefox, Android                                                                                                                                                                                                                                                          | Safari, iOS (browser · Home Screen app)                                                                                                              | Chrome, computer                                          | Firefox, computer                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------ |
| [`getUserMedia`][gum] audio                                          | 📚 yes                                                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                    | 📚 yes · 📱 check (may ask on every launch, as for the camera)                                                                                       | ✅ yes (Chromium 159, Linux)                              | ✅ yes (Firefox 160, Linux)                      |
| `echoCancellation`, `noiseSuppression`, `autoGainControl` turned off | 📚 yes                                                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                    | 📚 `echoCancellation` only, and `false` turns Apple's echo cancellation and gain control off together; the other two are ignored ([WebKit][wk-vpio]) | ✅ yes, all three (Chromium 159)                          | ✅ yes, all three (Firefox 160)                  |
| [`MediaRecorder`][mr] [types][mr-type]: WebM/Opus · Ogg/Opus · MP4   | 📚 yes · no · yes since Chrome 126                                                                                                                                                                                                                      | 📚 yes · yes · no                                                                                                                                                                                                                                                         | 📚 yes since iOS 18.4 ([WebKit][wk-184]) · no · yes (AAC)                                                                                            | ✅ yes · no · yes, Opus in MP4 (Chromium 159)             | ✅ yes · yes · no (Firefox 160)                  |
| Chunks every `timeslice`, joined into one file that plays            | 📚 yes                                                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                    | 📚 yes, WebM and MP4: each chunk is the next bytes of one file, MP4's every 10 s ([WebKit][wk-chunks])                                               | ✅ yes (Chromium 159)                                     | ✅ yes (Firefox 160)                             |
| `<audio>` [plays][cpt] WebM/Opus · Ogg/Opus · MP4 AAC                | 📚 yes · yes · yes                                                                                                                                                                                                                                      | 📚 yes · yes · yes                                                                                                                                                                                                                                                        | 📚 yes since iOS 17.4 ([Safari 17.4][s-174], [WebKit 238546][wk-webm]) · yes since iOS 18.4 ([WebKit][wk-184]) · yes                                 | ✅ yes · yes · yes (Chromium 159)                         | ✅ yes · yes · yes (Firefox 160)                 |
| The microphone when the page is hidden or the phone locks            | 📚 silent while Chrome is in the background or the phone is locked ([Android][aosp-silence]), with no `mute` or `ended`, so the recorder stops and saves the take when the page is hidden ([#387](https://github.com/xcwds/xcwds/issues/387)); 📱 check | 📚 silent while Firefox is in the background or the phone is locked ([Android][aosp-silence]), with no `mute` or `ended` ([Gecko][ff-bg]), so the recorder stops and saves the take when the page is hidden ([#390](https://github.com/xcwds/xcwds/issues/390)); 📱 check | 📚 muted while hidden, not ended ([WebKit][wk-hide]): the recorder stops and saves the take on the mute; 📱 check the lock                           | ✅ keeps recording in a hidden tab (Chromium 159)         | ✅ keeps recording in a hidden tab (Firefox 160) |
| [Screen Wake Lock][wake]                                             | 📚 yes                                                                                                                                                                                                                                                  | 📚 yes since Firefox 126                                                                                                                                                                                                                                                  | 📚 yes since iOS 16.4 · 📚 yes since iOS 18.4; before, not in Home Screen apps ([BCD][bcd-wake], [WebKit 254545][wk-wake])                           | ✅ yes (Chromium 159)                                     | ✅ yes (Firefox 160), 📚 since Firefox 126       |
| [Web Locks][locks] (`navigator.locks`)                               | 📚 yes                                                                                                                                                                                                                                                  | 📚 yes                                                                                                                                                                                                                                                                    | 📚 yes since Safari 15.4                                                                                                                             | ✅ yes (Chromium 159)                                     | ✅ yes (Firefox 160)                             |
| [Web Share][share] with audio files                                  | 📚 yes                                                                                                                                                                                                                                                  | 📚 no files ([BCD][bcd-share])                                                                                                                                                                                                                                            | 📚 yes                                                                                                                                               | 📚 as for photos; ✅ no Web Share on Linux (Chromium 159) | ✅ no Web Share on Linux (Firefox 160)           |

The recorder checks these at run time too: it takes the first type `MediaRecorder` accepts (WebM,
then Ogg, then MP4) and saves the type it got with each recording, a recording that stops on its
own is saved with a sentence saying why, and no Web Share with files means Save.

### How the ✅ cells are checked

`examples/minimal/e2e/camera-support.test.ts` runs the probes in Playwright's Chromium with its
fake camera and microphone (`--use-fake-device-for-media-stream`) and fails when a ✅ cell above
stops being true.
It is a smoke test of what the plugin relies on, not proof of what a real camera does: the fake
camera has no torch or facing, and headless Linux has no Web Share or `BarcodeDetector`.
Chromium's fake camera does have pan, tilt and zoom, but Chromium reports them only once the
site has the camera's pan-tilt-zoom permission, and then to every stream, asked for or not. The
probe grants it over CDP, since Playwright has no name for it. Without it, a camera with hardware
zoom reports none, as on Firefox. 📚 A page gets the permission by asking for them (`pan`, `tilt`
or `zoom: true` in the constraints), and Chrome then asks to use and move the camera. The camera
plugin never asks, so in Chrome it offers the digital zoom unless the site already has the
permission.
`examples/minimal/e2e/camera-switch.test.ts` checks the switch with two fake cameras, the camera
permission granted and no fake prompt UI, so a camera the grant didn't cover would be refused.
Firefox's switch on a computer is 📚 from Firefox's own desktop code, not checked: its fake camera
is a single device, and a headless Firefox shows a prompt no one can answer. Firefox keeps an Allow
per camera (in [`WebRTCParent.sys.mjs`][ff-perm], keyed by the camera's id, plus an hour's grace once it stops, set by
`privacy.webrtc.deviceGracePeriodTimeoutMs`), and only "Remember for all cameras" in the prompt
stores an Allow for the whole site. A request that names a facing or a device (in
[`WebRTCChild.sys.mjs`][ff-child], `facingMode`, even as `ideal`, counts) skips the prompt only
when the camera that fits it best is already allowed. So where the cameras report their facing, the
camera plugin's Switch, which asks for the other `facingMode`, prompts again unless that box was
ticked. Webcams usually report none, so neither fits better: the first may be the allowed one, and
then the Switch gets it back with no prompt and no switch. Both are 📚 until checked on a computer
with two cameras, the 📱 left in the cell.

Firefox for Android doesn't use that code: GeckoView hands a camera request to the app, and its
two cells are 📚 from the app's code, as of commit `3b9fb2f`. Fenix asks for the camera by
default ([`PhoneFeature`][ff-persist-default]), and android-components shows the prompt with a
"Remember decision for this site" box, unticked unless the app says otherwise, which Fenix doesn't,
and hidden in a private tab ([`SitePermissionsFeature`][ff-cam], [`BaseBrowserFragment`][ff-fenix-perm]).
A ticked answer is stored once for the site, not per camera, and a stored Allow grants the next
request without a prompt whichever camera it asks for ([`GeckoPermissionRequest`][ff-media]). An
unticked answer isn't kept at all: only requests GeckoView stores itself, such as `persist()`, get a
temporary entry, and a camera request isn't one of them ([`GeckoSitePermissionsStorage`][ff-temp]).
So the camera plugin's Switch asks again unless the box was ticked, and so does reopening the
camera. Whether Gecko itself holds on to a grant for a page that already has the camera open isn't
in this code, so the switch keeps its 📱 until a phone with two cameras shows it.

The Chrome for Android and Safari switch cells are 📚 from the browsers' own code. Chrome, on
Android as on a computer, checks a camera request against the site's camera permission
([`MediaStreamDevicesController`][cr-mdc], as of Chromium commit `5fefb86`), a setting per site
with no camera in it. The request's camera ids ride along only for the camera preview in the
computer's prompt ([`PermissionRequest`][cr-req]), so once the site may use the camera, the camera
plugin's Switch gets the other camera with no new prompt, as the two fake cameras show on a
computer. WebKit keeps each Allow for the page instead
([`UserMediaPermissionRequestManagerProxy`][wk-gum], as of commit `8791922`): a later camera
request from the same frame and site is granted with no prompt, whichever camera it asks for,
unless the capture is muted. WebKit forgets those grants when the page loads a new document, a
reload or a link to another page, though not SvelteKit's in-app navigation
([`WebPageProxy::didChangeMainDocument`][wk-reset]); when the person stops the capture from the
browser; and once the camera has been off for 10 minutes ([`watchdogTimerFired`][wk-watchdog],
`InactiveMediaCaptureStreamRepromptIntervalInMinutes`). A request without a tap waits less: on an
iPhone it asks again once the camera has been off for a minute
([`WebPreferencesDefaultValues`][wk-gesture]). The Switch stops the old camera and asks for the
new one at once, well within both, so in Safari it switches with no new prompt. Whether Safari's
own per-site setting (Settings → Apps → Safari → Camera) adds anything on top isn't in WebKit's
code, which is why both cells stay 📚 until a phone shows them.

Safari's "Permission remembered" cell is 📚 from the same code, for WebKit's part only. WebKit
stores no camera or microphone answer of its own across page loads: the grants above live in
memory for the page. For any other request it asks the app showing the page, Safari or the Home
Screen app, whether to grant it ([`askDelegateToDecide`][wk-ask-decide], through
`requestMediaCapturePermissionForOrigin`, which can answer grant, deny or prompt); an app that
implements neither it nor its older private form gets WebKit's own prompt ([`UIDelegate`][wk-ask]). WebKit also
asks the app whether the site already has the camera or microphone
([`getUserMediaPermissionInfo`][wk-ask-query], through `queryPermission`), but that answer doesn't
skip the prompt: it decides smaller things, such as whether a request that fails on a constraint
is told which one ([`setHasPersistentAccess`][wk-ask-persistent]). So whatever is remembered after
a reload or a relaunch is the app's stored answer, such as Safari's per-site setting, and that code
isn't WebKit's. Each launch of a Home Screen app loads a new page, so WebKit's grants never carry
over; whether the Home Screen app keeps an answer of its own is what the 📱 asks.

`examples/minimal/e2e/camera-permission.test.ts` checks that the answer is remembered: it
closes Chromium and launches it again on the same profile, as a person quits and reopens the
browser. Playwright's own grants and the fake prompt UI last only as long as the browser, so the
test uses two answers that are stored in the profile instead. A headless Chromium refuses a
camera it would have to ask for and stores that like a person's Block, and after the relaunch
the site's permission reads `denied`. An Allow written into the profile the way Chrome stores
"Allow on every visit" opens the camera after the relaunch without a prompt. Another site, on
another port, still gets asked both times. What a real prompt stores when someone taps Allow
isn't covered, since a headless browser shows no prompt.

`examples/minimal/e2e-firefox/camera-permission.test.ts` does the same in Firefox, with its
prompt left on. A headless Firefox doesn't refuse: it shows a prompt no one can answer, and the
site's permission stays `prompt`. So the test writes an Allow for one site and a Block for
another into the profile's `permissions.sqlite` while Firefox is closed, as rows that never
expire. Over two relaunches the allowed site opens the camera without a prompt and reads
`granted`, the blocked one is refused and reads `denied`, a third site is still asked, and both
answers are still in the profile. What a real prompt stores when someone answers it, with
"Remember this decision" ticked or not, isn't covered, since the test can't answer one.

The Firefox cells come from the same probes in `examples/minimal/e2e-firefox/`, run in an
installed Firefox with its fake camera and microphone (`media.navigator.streams.fake`):
`FIREFOX_PATH=/usr/bin/firefox pnpm test:firefox`. It drives Firefox over WebDriver BiDi
(Playwright's experimental `moz-firefox` channel) with whichever version is installed, so it
isn't part of `pnpm test:e2e` or CI: run it when you change a Firefox cell, and give the version
it ran. Firefox's fake camera does report a facing (`environment`), unlike Chromium's.

MP4 AAC playback is `canPlayType('audio/mp4; codecs="mp4a.40.2"')`, as for WebM and Ogg; no
browser here records AAC, so the probe has no file of its own to play. A real AAC `.m4a` played
by hand too, in Playwright's Chromium 159 (a Chrome for Testing build, which has the AAC decoder)
and in Google Chrome 157. Open-source Chromium builds without the proprietary codecs may not play
it. Firefox answers `'probably'` too, though the very first launch of a fresh install answered
`''` once. That doesn't reach the recorder, which never decides by `canPlayType` (it keeps the
type it recorded).

`navigator.storage.persist()` is checked on a fresh profile, so on a site the browser hasn't
seen before. Chromium answers at once with a refusal and shows no prompt; the
`persistent-storage` permission then reads `denied`. Firefox hasn't answered after 3 seconds and
the permission reads `prompt`, because it's waiting on a prompt the test can't see. That's why
the camera plugin asks only once it has saved a photo, never when it opens.

The phone cells for `persist()` are 📚 from the browsers' own code. Firefox for Android hands Gecko's
`persistent-storage` request to the app ([GeckoView][gv-persist], as of commit `3b9fb2f`), whose
default for "Persistent Storage" is to ask ([`PhoneFeature`][ff-persist-default]): a prompt "Allow …
to store data in persistent storage?" with no "remember" box, because the answer is always kept for
the site ([`SitePermissionsFeature`][ff-persist]). Safari shows no prompt at all. WebKit grants
`persist()` only to a top-level page whose site is exempt from website data deletion, and refuses it
in a third-party frame ([`NetworkStorageManager.cpp`][wk-persist], as of commit `8791922`). The
exempt sites are a Home Screen app's own site, app-bound and managed domains, and sites the browser
lists through `_persistedSites` (iOS 18.2 and later)
([`ResourceLoadStatisticsStore.cpp`][wk-exempt],
[`WKWebsiteDataStorePrivate.h`][wk-persisted-sites]); which sites Safari lists isn't public. So in
Safari a photo is safest in the Home Screen app, which matches WebKit's [storage policy][wk-storage]
(it grants `persist()` on "heuristics like whether the website is opened as a Home Screen Web App").

The hidden-page rows are checked with another tab of the same window in front, opened from a
link as a person would. Playwright keeps every page it opens itself visible: in Chromium it turns
on focus emulation for each page it attaches to, which keeps `document.visibilityState` at
`visible` behind another tab, and another debugging session can't turn it off; a Firefox page from
`context.newPage()` gets a window of its own. So `examples/minimal/e2e/hidden-page.test.ts`
starts Chromium itself and drives the page over the DevTools protocol directly, without
Playwright attaching to it (`connectOverCDP`'s `noDefaults` stopped leaving focus emulation off
in Playwright 1.66), and `examples/minimal/e2e-firefox/hidden-page.test.ts` opens the
other tab from a link in Firefox. Both show the camera in a `<video>` and record the microphone in
250 ms chunks: while the page is hidden, chunks keep coming and both tracks stay live and unmuted,
and once the other tab closes the page is visible again with no `mute` or `ended` on either track.
Firefox keeps painting the hidden page's video. Chromium paints none of it while the tab is hidden,
but its track's `stats.deliveredFrames` shows the camera still delivering frames all the while:
the camera stays on, and only the page stops drawing. A minimised window or a locked
screen on a computer isn't covered in either browser.

The Safari cells for the Image Capture constraints are 📚 from WebKit's own camera code
([`AVVideoCaptureSource.mm`][wk-cap], as of commit `3e24eb6`) and Apple's release notes. The
dictionaries a page sees ([`MediaTrackSupportedConstraints`][wk-idl],
[`MediaTrackCapabilities`][wk-idl-caps], `MediaTrackConstraints`) have `zoom`, `torch` and `whiteBalanceMode`, and `focusDistance` among the
capabilities only; `pan`, `tilt`, `focusMode` and `exposureMode` are still marked "FIXME: add".
A camera reports `zoom` when its formats support it (Safari 17 added it to the capabilities). On
an iPhone whose back camera is built from several lenses (the dual-wide and triple cameras),
WebKit halves the device's zoom factor, so 1× is the wide lens and 0.5× the ultra-wide, and caps
the top at 10× ("as it might require elevated permissions"). It asks for no extra permission, unlike
Chrome's pan-tilt-zoom. A camera reports `torch` when it has a light, and `whiteBalanceMode`
when it supports any of the locked, single-shot or continuous modes. The camera plugin reads
these from `getCapabilities()` at run time, so a 0.5× minimum needs nothing of it: the slider
goes from the camera's minimum to its maximum.

Firefox for Android's `ImageCapture` cell is 📚 from Gecko, as of commit `3b9fb2f`, which is the
same code on a phone as on a computer. `dom.imagecapture.enabled` is `false` in
[`StaticPrefList.yaml`][ff-ic-pref], and neither GeckoView's prefs nor `all.js` turn it on, so
`ImageCapture` isn't there unless someone sets the pref. Set, it exposes the draft
[`ImageCapture.webidl`][ff-ic-idl] that `examples/minimal/e2e-firefox/image-capture.test.ts` checks
on a computer: `takePhoto()` returns nothing and there's no `grabFrame` or `getPhotoCapabilities`.
Every camera, on Android too, is a `MediaEngineRemoteVideoSource`
([`MediaEngineWebRTC::CreateSource`][ff-ic-source]), which keeps the base class's `TakePhoto`
that answers "not implemented" ([`MediaEngineSource`][ff-ic-base]). So
[`ImageCapture::TakePhoto`][ff-ic-take] always falls back to a [`CaptureTask`][ff-ic-task]: the
next frame of the stream, at the stream's size, encoded as JPEG and sent in a `photo` event. No
larger still comes from the phone's camera, and the camera plugin, which gets no Blob back from
`takePhoto()`, takes the viewfinder's frame instead, as it does on a computer.

Safari's voice processing cell is 📚 from WebKit's microphone code, as of commit `8791922`. Its
[`MediaTrackSupportedConstraints`][wk-idl] (the same at `3e24eb6` and `8791922`) has
`echoCancellation` but neither `noiseSuppression` nor `autoGainControl`, and the microphone's
[`settings()`][wk-vpio] report only that one of the three, so Safari ignores the other two. On iOS
every microphone track shares one capture unit, and [`createAudioUnit`][wk-vpio-unit] makes it
Apple's voice-processing unit (`VoiceProcessingIO`) when echo cancellation is on and a plain one
(`RemoteIO`) when it's off. WebKit sets no gain or noise property on it (only how much other audio
is ducked); the gain control is the voice-processing unit's own (Apple's
`kAUVoiceIOProperty_VoiceProcessingEnableAGC`, on by default), so `echoCancellation: false` turns
the echo cancellation and the gain control off together, and `noiseSuppression: false` or
`autoGainControl: false` on its own changes nothing. A track that starts later sets the shared
unit for every track ([`echoCancellationChanged`][wk-vpio-changed] updates the others' settings),
which doesn't matter to the recorder: it opens one track at a time.

Safari's chunks cell is 📚 from WebKit's recorder code, as of commit `8791922`. At each
`timeslice`, [`fetchData`][wk-chunks] hands over whatever the file writer has written since the
last chunk, and the writer only ever adds to the end: the WebM one tells its muxer it can't seek
back ([`Seekable()` is false][wk-chunks-webm]), and the MP4 one has Apple's `AVAssetWriter` write a
fragmented MP4 (CMAF for one track) and passes on each fragment as it comes
([`didOutputSegmentData`][wk-chunks-mp4]). So the chunks, joined in order, are the file, and the
first chunk with any bytes carries its header; a later chunk alone doesn't play. A take joined after
the app closed mid-recording lacks only what the writer adds when it stops (WebM's cues). The MP4 writer
holds its fragment until it's told to end it ([no segment interval][wk-chunks-interval]), and for
audio that's [every 10 seconds][wk-chunks-segment], so in MP4 most chunks at the recorder's 3
seconds are empty, which the recorder skips, and a crash can lose the last 10 seconds. WebM's muxer
writes each frame as it comes. The recorder records MP4 only where Safari has no WebM, before iOS
18.4, which runs older WebKit code than this commit, so the 10 seconds there is likely but not
checked.

Chrome's `share_target` cell on a computer is 📚 from Chromium's own code, as of commit `5a547c0`.
Every desktop Chrome reads the manifest's `share_target` and turns it into share intent filters
for the installed app ([`WebAppPublisherHelper`][cr-share]), and the app opens its target only
when it's launched with a share intent ([`WebAppLaunchProcess`][cr-share-launch]). Only ChromeOS
makes one: share intents come from its sharesheet, which builds for ChromeOS alone
([`sharesheet/BUILD.gn`][cr-sharesheet]), and from its Files app and Nearby Share. On Windows,
macOS and Linux nothing tells the system about the target: an installed app gets shortcuts, file
and protocol handlers, a shortcut menu, a run-at-login entry and an uninstall entry, but no
share target ([`OsIntegrationManager`][cr-os]), so the system's share menu never lists it. That
matches the [ChromeStatus][wst] entry, whose platform note names only ChromeOS, and corrects this
cell's earlier "since Chrome 89", which holds for ChromeOS but not for Windows, macOS or Linux.

The phones' cells for a stream with no constraints are 📚 from the browsers' own code, which has
one default for every system, 640 × 480 at 30 fps. Chrome, as of commit `5a547c0`, keeps it as
[`kDefaultWidth` and `kDefaultHeight`][cr-default-size] and, when the page names no size, picks the
camera's native size nearest it ([`AppendDistancesFromDefault`][cr-default]), which may be a little
smaller or larger. Firefox, as of commit `3b9fb2f`, leaves `media.navigator.video.default_width` and
`default_height` at 0 ([`all.js`][ff-default-pref]), which means [640 × 480][ff-default-size]. When
the constraints leave several of the camera's sizes tied, it picks the one nearest that default
([`ChooseCapability`][ff-default]). Its default resize mode, crop-and-scale, prefers a size at or
above it ([`FeasibilityDistance`][ff-default-dist]) and then scales nothing, because no size was
asked for, so the stream is the camera's own size. WebKit, as of commit `8791922`, adds an `ideal`
of 640 × 480 at 30 fps to any request without a size ([`setDefaultVideoConstraints`][wk-default],
called from [`getUserMedia`][wk-default-gum]); which of the camera's presets it then picks isn't
settled here, so the phone check confirms the size Safari delivers. None
of these code paths checks which system it runs on, and the computer checks above agree (640 × 480
in Chromium and Firefox). So a page that wants a sharp photo has to ask for a size: the camera
plugin asks for an `ideal` 1920 × 1080.

Safari's cells for a hidden page are 📚 from WebKit's code, as of commit `8791922`. On iOS,
`InterruptVideoOnPageVisibilityChangeEnabled` and `InterruptAudioOnPageVisibilityChangeEnabled`
are on ([`UnifiedWebPreferences.yaml`][wk-hide-prefs]). When the page's visibility changes, the
document mutes each camera and microphone source while it's hidden and unmutes it once it's shown
([`updateCaptureSourceToPageMutedState`][wk-hide], called from [`visibilityStateChanged`][wk-hide-change]
unless the media session is interrupted, as by a call). A muted source stops capturing
([`RealtimeMediaSource::setMuted`][wk-hide-mute]), and the track fires `mute` but stays `live`,
so `ended` never fires. The camera plugin doesn't depend on that: it turns the camera off itself
when the page is hidden and on again when it's shown. The recorder treats a mute like the track
ending ([#379](https://github.com/xcwds/xcwds/issues/379)): it stops, saves what was recorded and
says in `notice` that the browser turns the microphone off in the background, rather than going on
with nothing captured until the page is shown. A lock hides the page too, so it should act the
same; whether iOS also interrupts the media session then, or suspends the app, isn't in
WebKit's code, which is why the lock stays 📱.

Chrome for Android's cells for a hidden page are 📚 from Chromium's code, as of commit `35e6798`,
and Android's documentation. Chromium doesn't look at a tab's visibility here; it looks at
whether Chrome itself is in front. Unless `kAndroidEnableBackgroundMediaCapturing` is on (it's off
by default, [`media_switches.cc`][cr-bg-flag], and turned on only in Chrome's builds for desktop
Android, "no conclusion whether to enable this on mobile phones yet":
[`chrome_browser_field_trials.cc`][cr-bg-desktop]), the video capture manager listens to Chrome's
application state: when Chrome's activities stop (another app in front, or the phone locked) it
stops every camera, and when they run again it starts them again
([`OnApplicationStateChange`][cr-bg], [`ReleaseDevices`][cr-bg-release]). It doesn't tell the page,
so the track stays `live`. Blink would mark a track `muted` after a stretch without frames, but
that monitor is switched off by default ([`StartFrameMonitoring`][cr-bg-monitor]), so the track
stays unmuted too, and the stream has a gap. The camera plugin doesn't depend on that: it turns the
camera off itself when the page is hidden. Chromium leaves the microphone running, but on a phone
Chrome posts its "using your microphone" notification as a plain notification; it starts it as a
foreground service, with the `camera` and `microphone` types, only with the same feature on
([`MediaCaptureNotificationServiceImpl`][cr-bg-mic]). Since Android 9, an app in the background
can't use the microphone ([Android 9][and-bg]); carrying on a recording there takes a foreground
service of the `microphone` type ([service types][and-fgs-mic]). Android's audio policy doesn't
stop a recording that's already running: it silences it once the app's state drops, and the app
keeps running and gets silence ([`setAppState_l`][aosp-silence], [Sharing audio input][and-silence]).
Chromium's audio input reports only the system's
microphone mute ([`AAudioInputStream::IsMuted`][cr-bg-aaudio]), not that silencing, so the track
most likely fires neither `mute` nor `ended`. So in Chromium on Android the recorder stops and
saves a take as soon as the page is hidden, rather than go on recording silence with no notice
([#387](https://github.com/xcwds/xcwds/issues/387)). Locking the phone stops Chrome's
activity like any other app's (Chromium's own screen-lock handling skips Android:
[`OnScreenLocked`][cr-bg-lock]), so it should act the same; the cells stay 📱 until a phone
confirms what the page sees.

Firefox for Android's cells for a hidden page are 📚 from Gecko's code, as of commit `3b9fb2f`,
and Android's. Like Chromium, Gecko looks at whether Firefox itself is in front, not at the tab:
GeckoView tells Gecko the app is in the background when Android's process lifecycle pauses
([`GeckoRuntime`][ff-bg-lifecycle]), which happens when another app comes to the front or the phone
locks, and Gecko passes that on to every content process ([`ContentChild`][ff-bg-child]). There
the media manager mutes every camera, but not microphones, with
`media.getusermedia.camera.background.mute.enabled`, on only on Android
([`StaticPrefList.yaml`][ff-bg-pref], [`MediaManager`][ff-bg]), and unmutes them when Firefox is
back. So, unlike in Chrome, the track fires `mute`, then `unmute`, and stays `live`. The mute
doesn't turn the camera off: that would take `media.getusermedia.camera.off_while_disabled.enabled`,
which is off on Android ([`all.js`][ff-bg-off], [`SetDeviceMuted`][ff-bg-device]). Android does it
instead: Firefox has no foreground service of the `camera` type ([manifest][ff-bg-fgs]), so while it's
in the background, Android takes its camera away, sending `ERROR_CAMERA_DISABLED` and disconnecting
it ([`opChanged`][aosp-cam-block]). libwebrtc stops capturing then ([`Camera2Session`][ff-bg-c2]),
Gecko's handlers for that error and the disconnect do nothing ([`VideoCaptureAndroid`][ff-bg-vca]),
and only screen capture can end a track that way ([`CamerasParent`][ff-bg-ended]). So when
Firefox is back, nothing opens the camera again, and the unmuted track most likely gets no frames.
The camera plugin doesn't depend on any of that: it turns the camera off when the page is hidden
and asks for a new stream when it's shown. Whether Firefox hides the page when it goes to the
background isn't in this code, so the cell keeps its 📱 until a phone shows the camera coming back.
For the microphone, Firefox's "using your microphone" notification is a plain notification
([`RecordingDevicesMiddleware`][ff-bg-mic]), and Android silences the microphone of an app in the
background, as for Chrome. Gecko neither mutes the microphone nor ends its track then, so a take
would go on recording silence. So, as in Chrome, the recorder stops and saves the take when the page
is hidden in Firefox for Android ([#390](https://github.com/xcwds/xcwds/issues/390)). That relies on
Firefox hiding the page when it goes to the background, which a phone has yet to show (📱).

The phones' cells for the largest stream are 📚 from the browsers' own code, which leaves only
the list of sizes to the camera. Chrome, as of commit `5a547c0`, uses Camera2 on Android and lists
every size the camera's stream map offers ([`getDeviceSupportedFormats`][cr-ideal-list]), keeping
the YUV ones ([`video_capture_device_factory_android.cc`][cr-ideal-yuv]), with no cap on size.
Blink's fitness distance for an `ideal` width and height then prefers the size nearest 4096 on
each side, so the largest, and keeps it as it is unless a cropped and scaled copy fits better
([`Fitness`][cr-ideal]): each side over 4096 is cut down to 4096, so a 4624 × 3472 camera gives
4096 × 3472, and one that lists 8000 × 6000 gives a 4096 × 4096 square.
Firefox, as of commit `3b9fb2f`, lists Camera2's preview sizes, or Camera1's on an old phone
([`VideoCaptureDeviceInfoAndroid`][ff-ideal-list], [`Camera2Enumerator`][ff-ideal-sizes]), with
no cap either. Its distance prefers a size at or above the `ideal` to any below it, and among
those the one nearest it ([`FeasibilityDistance`][ff-default-dist]), so it picks the largest
unless several sizes pass 4096. It never scales up and, with both `ideal`s given, crops each side
to at most 4096 on its own ([`CalculateDesiredSize`][ff-ideal]), so it too gives 4096 × 4096 for
a camera over 4096 both ways.
WebKit, as of commit `8791922`, makes a preset of every format the camera has, skipping only
ProRes RAW and repeated sizes ([`generatePresets`][wk-ideal-presets]). It caps each `ideal` at
the largest width and the largest height among them on its own
([`valueForCapabilityRange`][wk-ideal-clamp]), then looks for a preset of exactly that size and
never one smaller ([`bestSupportedSizeFrameRateAndZoom`][wk-ideal]). A camera whose largest format
is 4032 × 3024 gives that; whether every iPhone camera has one format with both the largest width
and the largest height isn't in WebKit's code. Firefox turns each frame upright
([`media.webrtc.capture.apply-rotation`][ff-ideal-rotate-pref], on by default, applied in
[`CamerasParent`][ff-ideal-rotate]), and WebKit swaps the width and height it reports when the
frames are turned a quarter ([`UserMediaCaptureManagerProxy`][wk-ideal-rotate]), so a phone
held upright reports the size the other way round (3024 × 4032). The camera plugin asks for an
`ideal` 1920 × 1080, below any of these, and the photo is the size the browser gives.

### Still to check on devices

Every 📱 cell, and the 📚 ones for the phones, need a real device. The ones that change what the
plugins do come first:

1. Safari on iOS: whether `zoom` and `torch` work as WebKit's code says (📚: the 0.5× to 10×
   range, the light on the back camera), whether `ImageCapture.takePhoto()`
   (📚 since iOS 18.4, which the camera plugin uses where it exists) gives a still larger than the
   stream, whether a Home Screen app asks for the camera and microphone on every launch (📚: WebKit
   keeps no answer across launches, so it's the app's own), and whether
   `persist()` is granted in a Home Screen app and refused in the browser (📚).
2. Firefox on Android: what `getCapabilities()` (📚 since Firefox 132) reports for a phone's
   cameras, and whether the camera plugin's Switch asks again when "Remember decision for
   this site" wasn't ticked (📚).
3. Every phone: what happens to the stream when the page is hidden, the phone locks, and the app is
   reopened (📚 in Safari: muted while hidden, unmuted when shown; 📚 in Chrome for Android:
   stopped while Chrome is in the background, with the track live and unmuted, and the
   microphone silent, so the recorder stops a take when the page is hidden,
   [#387](https://github.com/xcwds/xcwds/issues/387); check the gap is silent; 📚 in Firefox for
   Android: muted while Firefox is in the background, then unmuted with no frames, and the
   microphone silent with no `mute`, so the recorder stops a take when the page is hidden,
   [#390](https://github.com/xcwds/xcwds/issues/390); check whether the page is hidden then, so
   that a take stops and is saved, and that the camera plugin's camera comes back); the largest stream with
   `ideal` constraints (📚 the camera's largest), and that it's 640 × 480 without them (📚); and
   that the camera plugin's Switch changes camera with no new prompt in Chrome and Safari (📚).
4. Safari on iOS: whether the WebM it records (📚 since iOS 18.4, which the recorder picks there
   ahead of MP4) joins from chunks into a file that plays (📚), that `echoCancellation: false` turns the
   voice processing off as WebKit's code says (📚), and the microphone in the background (📚
   muted, not ended, while the page is hidden; with a Home Screen app too).

## What the page can't control

The plugins control the network (none), the photo's metadata, where photos live, and when the
camera is on. They can't reach:

- **The image signal processor.** The phone processes every frame (HDR, sharpening, face and scene
  detection) before the browser sees it, and no web API turns that off.
- **The operating system's camera indicator and prompts.** The green dot or camera light and the
  permission prompts belong to the system and the browser.
- **The browser itself.** What it logs, syncs or reports is its own business; pick one you trust.
- **Anything after a share.** A shared or saved photo is outside the app: the gallery, a chat or a
  cloud backup may keep it, copy it or read it.

## Zoom in Firefox

Firefox has never implemented the Image Capture spec, where `zoom`, `pan`, `tilt`, `torch` and
`focusDistance` live ([888177][bz-ic], [1419688][bz-zoom]), so a page in Firefox gets the picture
but no zoom control. No extension can fix that: extensions can't reach the camera or the media
pipeline, and scaling the page's `<video>` with CSS is only a picture of a zoom. The plugin gives
Firefox (and every browser without hardware zoom) a digital zoom that crops the photo, labelled as
such.

On a computer, a USB (UVC) webcam keeps pan, tilt and zoom as device controls that carry into
every app, so Firefox gets an already-zoomed picture:

- **Linux**: `v4l2-ctl -d /dev/video0 --list-ctrls` lists them, then
  `v4l2-ctl -d /dev/video0 --set-ctrl=zoom_absolute=200` zooms (the range is in the list).
- **Windows**: the webcam maker's utility, or a generic UVC control utility.
- **macOS**: the webcam maker's utility.

Phones have no such workaround: Firefox for Android has the same limit, and Firefox on iOS is
WebKit, so it behaves like Safari.

[gum]: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
[facing]: https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/facingMode
[caps]: https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/getCapabilities
[spec]: https://w3c.github.io/mediacapture-image/
[ptz]: https://web.dev/articles/camera-pan-tilt-zoom
[ic]: https://developer.mozilla.org/en-US/docs/Web/API/ImageCapture
[bd]: https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector
[cib]: https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap
[oc]: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas
[tb]: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
[persist]: https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist
[otp]: https://developer.chrome.com/blog/one-time-permissions
[share]: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare
[target]: https://developer.mozilla.org/en-US/docs/Web/Manifest/share_target
[bcd-share]: https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json
[wst]: https://chromestatus.com/feature/6124071381106688
[bcd-track]: https://github.com/mdn/browser-compat-data/blob/main/api/MediaStreamTrack.json
[bcd-ic]: https://github.com/mdn/browser-compat-data/blob/main/api/ImageCapture.json
[bcd-bd]: https://github.com/mdn/browser-compat-data/blob/main/api/BarcodeDetector.json
[bcd-cib]: https://github.com/mdn/browser-compat-data/blob/main/api/_globals/createImageBitmap.json
[bcd-wake]: https://github.com/mdn/browser-compat-data/blob/main/api/WakeLock.json
[wk-wake]: https://webkit.org/b/254545
[bz-ic]: https://bugzilla.mozilla.org/show_bug.cgi?id=888177
[bz-zoom]: https://bugzilla.mozilla.org/show_bug.cgi?id=1419688
[ff-perm]: https://github.com/mozilla-firefox/firefox/blob/main/browser/actors/WebRTCParent.sys.mjs
[ff-child]: https://github.com/mozilla-firefox/firefox/blob/main/browser/actors/WebRTCChild.sys.mjs
[mr]: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
[mr-type]: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static
[wk-184]: https://webkit.org/blog/16574/webkit-features-in-safari-18-4/
[s-174]: https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes
[s-17]: https://developer.apple.com/documentation/safari-release-notes/safari-17-release-notes
[wk-cap]: https://github.com/WebKit/WebKit/blob/3e24eb6bd655ab53a079eb654a7c9b04ad83514b/Source/WebCore/platform/mediastream/cocoa/AVVideoCaptureSource.mm
[wk-torch]: https://webkit.org/b/280970
[wk-idl]: https://github.com/WebKit/WebKit/blob/3e24eb6bd655ab53a079eb654a7c9b04ad83514b/Source/WebCore/Modules/mediastream/MediaTrackSupportedConstraints.idl
[wk-idl-caps]: https://github.com/WebKit/WebKit/blob/3e24eb6bd655ab53a079eb654a7c9b04ad83514b/Source/WebCore/Modules/mediastream/MediaTrackCapabilities.idl
[wk-webm]: https://webkit.org/b/238546
[cpt]: https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/canPlayType
[wake]: https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API
[locks]: https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API
[ff-persist]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/android-components/components/feature/sitepermissions/src/main/java/mozilla/components/feature/sitepermissions/SitePermissionsFeature.kt#L929
[ff-persist-default]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/fenix/app/src/main/java/org/mozilla/fenix/settings/PhoneFeature.kt#L166
[gv-persist]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/geckoview/src/main/java/org/mozilla/geckoview/GeckoSession.java#L7565
[ff-cam]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/android-components/components/feature/sitepermissions/src/main/java/mozilla/components/feature/sitepermissions/SitePermissionsFeature.kt#L915
[ff-fenix-perm]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/fenix/app/src/main/java/org/mozilla/fenix/browser/BaseBrowserFragment.kt#L1398
[ff-media]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/android-components/components/browser/engine-gecko/src/main/java/mozilla/components/browser/engine/gecko/permission/GeckoPermissionRequest.kt#L199
[ff-temp]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/android-components/components/browser/engine-gecko/src/main/java/mozilla/components/browser/engine/gecko/permission/GeckoSitePermissionsStorage.kt#L66
[ff-ic-pref]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/modules/libpref/init/StaticPrefList.yaml#L3516
[ff-ic-idl]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/webidl/ImageCapture.webidl#L12
[ff-ic-source]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaEngineWebRTC.cpp#L309
[ff-ic-base]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaEngineSource.cpp#L63
[ff-ic-take]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/imagecapture/ImageCapture.cpp#L129
[ff-ic-task]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/imagecapture/CaptureTask.cpp#L158
[wk-persist]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/NetworkProcess/storage/NetworkStorageManager.cpp#L948
[wk-exempt]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/NetworkProcess/Classifier/ResourceLoadStatisticsStore.cpp#L811
[wk-persisted-sites]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/API/Cocoa/WKWebsiteDataStorePrivate.h#L66
[wk-storage]: https://webkit.org/blog/14403/updates-to-storage-policy/
[cr-mdc]: https://github.com/chromium/chromium/blob/5fefb862dbdbc0626e3c714f1cc2d67d60e427ff/components/webrtc/media_stream_devices_controller.cc#L129
[cr-req]: https://github.com/chromium/chromium/blob/5fefb862dbdbc0626e3c714f1cc2d67d60e427ff/components/permissions/permission_request.cc#L583
[cr-share]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/chrome/browser/web_applications/app_service/web_app_publisher_helper.cc#L749-L752
[cr-share-launch]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/chrome/browser/ui/web_applications/web_app_launch_process.cc#L381-L386
[cr-sharesheet]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/chrome/browser/sharesheet/BUILD.gn#L5
[cr-os]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/chrome/browser/web_applications/os_integration/os_integration_manager.cc#L199-L211
[wk-gum]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/UserMediaPermissionRequestManagerProxy.cpp#L494
[wk-ask]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/Cocoa/UIDelegate.mm#L1382-L1390
[wk-ask-query]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/UserMediaPermissionRequestManagerProxy.cpp#L1060-L1080
[wk-ask-decide]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/UserMediaPermissionRequestManagerProxy.cpp#L908-L931
[wk-ask-persistent]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/UserMediaPermissionRequestManagerProxy.cpp#L788-L795
[wk-reset]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/WebPageProxy.cpp#L11829
[wk-watchdog]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/UIProcess/UserMediaPermissionRequestManagerProxy.cpp#L1372
[wk-gesture]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/Shared/WebPreferencesDefaultValues.cpp#L142
[wk-vpio]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/cocoa/CoreAudioCaptureSource.cpp#L293
[wk-vpio-unit]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/cocoa/CoreAudioCaptureUnit.cpp#L75
[wk-vpio-changed]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/cocoa/CoreAudioCaptureSource.cpp#L421
[wk-chunks]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediarecorder/MediaRecorderPrivateEncoder.cpp#L979-L997
[wk-chunks-webm]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediarecorder/cocoa/MediaRecorderPrivateWriterWebM.cpp#L91-L101
[wk-chunks-mp4]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediarecorder/cocoa/MediaRecorderPrivateWriterAVFObjC.mm#L71-L77
[wk-chunks-interval]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediarecorder/cocoa/MediaRecorderPrivateWriterAVFObjC.mm#L104
[wk-chunks-segment]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediarecorder/MediaRecorderPrivateWriter.cpp#L82-L101
[cr-default-size]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/third_party/blink/public/web/modules/mediastream/media_stream_video_source.h#L79-L80
[cr-default]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/third_party/blink/renderer/modules/mediastream/media_stream_constraints_util_video_device.cc#L1052-L1057
[ff-default-pref]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/modules/libpref/init/all.js#L270-L271
[ff-default-size]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaEnginePrefs.h#L21-L22
[ff-default]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaEngineRemoteVideoSource.cpp#L1137-L1150
[ff-default-dist]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaTrackConstraints.h#L323-L343
[wk-default]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/MediaConstraints.cpp#L689-L705
[wk-default-gum]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/Modules/mediastream/MediaDevices.cpp#L202
[wk-hide]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/dom/Document.cpp#L6577-L6591
[wk-hide-change]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/dom/Document.cpp#L2560-L2567
[wk-hide-prefs]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml#L3463-L3480
[wk-hide-mute]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/RealtimeMediaSource.cpp#L212-L231
[cr-ideal]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/third_party/blink/renderer/modules/mediastream/media_stream_constraints_util_video_device.cc#L347-L428
[cr-ideal-list]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/media/capture/video/android/java/src/org/chromium/media/VideoCaptureCamera2.java#L1671-L1718
[cr-ideal-yuv]: https://github.com/chromium/chromium/blob/5a547c012394f83904ebb73f2c838a45e70dbcc9/media/capture/video/android/video_capture_device_factory_android.cc#L174-L190
[ff-ideal]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/webrtc/MediaEngineRemoteVideoSource.cpp#L112-L159
[ff-ideal-list]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/systemservices/android_video_capture/java/src/org/webrtc/videoengine/VideoCaptureDeviceInfoAndroid.java#L37-L45
[ff-ideal-sizes]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/third_party/libwebrtc/sdk/android/api/org/webrtc/Camera2Enumerator.java#L138-L165
[wk-ideal]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/RealtimeVideoCaptureSource.cpp#L289-L297
[wk-ideal-presets]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/cocoa/AVVideoCaptureSource.mm#L1531-L1560
[wk-ideal-clamp]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebCore/platform/mediastream/MediaConstraints.h#L285-L286
[ff-ideal-rotate-pref]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/modules/libpref/init/StaticPrefList.yaml#L14540-L14547
[ff-ideal-rotate]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/systemservices/CamerasParent.cpp#L785-L814
[wk-ideal-rotate]: https://github.com/WebKit/WebKit/blob/879192258084fd4740cb73a7c1551e1868b4bb2d/Source/WebKit/GPUProcess/webrtc/UserMediaCaptureManagerProxy.cpp#L268-L276
[cr-bg]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/content/browser/renderer_host/media/video_capture_manager.cc#L993-L1009
[cr-bg-flag]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/media/base/media_switches.cc#L1335-L1337
[cr-bg-desktop]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/chrome/browser/chrome_browser_field_trials.cc#L173-L178
[cr-bg-release]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/content/browser/renderer_host/media/video_capture_manager.cc#L1011-L1022
[cr-bg-monitor]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/third_party/blink/renderer/modules/mediastream/video_track_adapter.cc#L945-L951
[cr-bg-mic]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/chrome/android/java/src/org/chromium/chrome/browser/media/MediaCaptureNotificationServiceImpl.java#L444-L451
[cr-bg-aaudio]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/media/audio/android/aaudio_input.cc#L401-L403
[cr-bg-lock]: https://github.com/chromium/chromium/blob/35e679888c786e869e9aab404e042dcf37b60a6c/content/browser/renderer_host/media/video_capture_manager.cc#L1053-L1055
[and-silence]: https://developer.android.com/media/platform/sharing-audio-input#pre-q-behavior
[and-bg]: https://developer.android.com/about/versions/pie/android-9.0-changes-all#bg-sensor-access
[and-fgs-mic]: https://developer.android.com/develop/background-work/services/fgs/service-types#microphone
[aosp-silence]: https://android.googlesource.com/platform/frameworks/av/+/e2f098935447ca4945946de5cb69db843fe3f003/services/audiopolicy/service/AudioPolicyService.cpp#1214
[aosp-cam-block]: https://android.googlesource.com/platform/frameworks/av/+/e2f098935447ca4945946de5cb69db843fe3f003/services/camera/libcameraservice/CameraService.cpp#4651
[ff-bg]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/MediaManager.cpp#L4194-L4203
[ff-bg-pref]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/modules/libpref/init/StaticPrefList.yaml#L14196-L14201
[ff-bg-lifecycle]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/geckoview/src/main/java/org/mozilla/geckoview/GeckoRuntime.java#L217-L226
[ff-bg-child]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/ipc/ContentChild.cpp#L2638-L2654
[ff-bg-off]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/modules/libpref/init/all.js#L273-L275
[ff-bg-device]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/MediaManager.cpp#L4905-L4917
[ff-bg-fgs]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/fenix/app/src/main/AndroidManifest.xml
[ff-bg-c2]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/third_party/libwebrtc/sdk/android/src/java/org/webrtc/Camera2Session.java#L95-L112
[ff-bg-vca]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/systemservices/android_video_capture/java/src/org/webrtc/videoengine/VideoCaptureAndroid.java#L230-L235
[ff-bg-ended]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/dom/media/systemservices/CamerasParent.cpp#L405-L409
[ff-bg-mic]: https://github.com/mozilla-firefox/firefox/blob/3b9fb2f9da7aca14f092375a815b3194d58f7607/mobile/android/android-components/components/feature/media/src/main/java/mozilla/components/feature/media/middleware/RecordingDevicesMiddleware.kt#L174-L191
