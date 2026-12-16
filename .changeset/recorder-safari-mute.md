---
'@xcwds/plugin-recorder': patch
---

The recorder now stops and saves a take when the microphone is muted mid-recording, as Safari on iOS does while the page is hidden, and says why in `notice`, instead of going on with nothing captured. A take paused through a mute is saved rather than resumed into silence.
