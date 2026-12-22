---
'@xcwds/plugin-recorder': patch
---

README: in Safari's MP4 (before iOS 18.4) WebKit's code hands over audio only every 10 seconds, so a crash there can lose up to 10 seconds, not only the last `timeslice`.
