---
'@xcwds/plugin-timers': patch
---

Timers started in the same millisecond no longer share an id, which could lose one of them on a reload. New ids are whole numbers, kept above every saved timer's id.
