---
name: Expo workspace React alignment
description: Why an Expo app's React upgrade may require a shared pnpm catalog change
---

When upgrading the Expo app's React version, align the workspace catalog's React and React DOM pins with the SDK-required versions, not just the Expo artifact's direct dependencies.

**Why:** Expo Doctor inspects transitive React installations. A shared dependency resolved against an older catalog React produced a second React copy even though the Expo artifact's direct React dependency matched its SDK.

**How to apply:** After Expo's dependency fix, check Expo Doctor for duplicate native modules; if React is duplicated through catalog-based workspace packages, update the shared catalog pins and reinstall from the workspace root.