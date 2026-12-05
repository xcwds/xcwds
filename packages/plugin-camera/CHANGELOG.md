# @xcwds/plugin-camera

## 0.5.2

### Patch Changes

- f7dbdf6: README: `capture()` gets a full-resolution still from `ImageCapture.takePhoto()` in Safari too, since iOS 18.4 by published data, not only in Chromium on Android.
- 15954d5: Reformat Svelte components for prettier-plugin-svelte 4.2, which puts element content on its own lines. Svelte 5 trims whitespace at the start and end of an element, so nothing renders differently. Apps from `npm create @xcwds` with the scanner get the same layout.

## 0.5.1

### Patch Changes

- ddd132e: `capture()` takes the viewfinder's frame when `ImageCapture.takePhoto()` gives no Blob, as the older draft that Firefox's `dom.imagecapture.enabled` turns on does, instead of relying on `createImageBitmap` to reject.

## 0.5.0

### Minor Changes

- Needs `@xcwds/sveltekit` 0.8 (peer range `^0.8.0`).

### Patch Changes

- Updated dependencies [3eccb4f]
  - @xcwds/sveltekit@0.8.0

## 0.4.0

### Minor Changes

- Needs `@xcwds/sveltekit` 0.7 (peer range `^0.7.0`).

### Patch Changes

- Updated dependencies [b3d3376]
  - @xcwds/sveltekit@0.7.0

## 0.3.0

### Minor Changes

- Needs `@xcwds/core` 0.5 (peer range `^0.5.0`).
- Needs `@xcwds/sveltekit` 0.6 (peer range `^0.6.0`).

### Patch Changes

- Updated dependencies [715bcae]
- Updated dependencies
  - @xcwds/core@0.5.0
  - @xcwds/sveltekit@0.6.0

## 0.2.0

### Patch Changes

- Updated dependencies [5775a2b]
  - @xcwds/sveltekit@0.5.0

## 0.1.0

### Minor Changes

- 19ce9ce: First release of `@xcwds/plugin-camera` (photos taken inside the app with no metadata, the camera on only while it's used, and photos kept in the app) and `@xcwds/plugin-qr` (QR codes made and scanned on the device, from images or the camera).
