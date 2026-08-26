---
name: Custom palette hydration
description: Async-restored custom palette values must hydrate any editor-local swatch state after the provider finishes loading.
---

Custom palette editors should treat provider state as asynchronously hydrated. Initialize local controls with safe defaults, then synchronize them when a saved palette becomes available; otherwise the selected custom theme can display correctly while the editor still shows defaults.

**Why:** Dilly Do restores AsyncStorage state after the first render, so one-time useState initializers cannot reliably represent a saved custom palette.

**How to apply:** Whenever a screen derives editable local controls from persisted context state, add an explicit synchronization effect keyed to the restored value.