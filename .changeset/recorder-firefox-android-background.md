---
'@xcwds/plugin-recorder': patch
---

In Firefox for Android too, a take now stops and is saved when the page is hidden, with the background notice, instead of going on recording silence: the recorder's Android check (`onAndroid`, which replaces the unreleased `chromiumOnAndroid`) now matches any browser on Android (#390).
