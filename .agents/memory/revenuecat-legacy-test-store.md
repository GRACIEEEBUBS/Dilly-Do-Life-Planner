---
name: RevenueCat legacy Test Store availability
description: Existing RevenueCat projects may lack Test Store provisioning, affecting Expo Go preview purchases.
---

Do not assume every preexisting RevenueCat project has a Test Store app, even though newer setup documentation says projects include one.

**Why:** Dilly Do's connected project exposed Apple and Google apps but no Test Store app, and the RevenueCat API rejected an attempt to create one directly. Expo Go rejects native store keys in Browser Mode; trying an Apple key there produced a runtime configuration error.

**How to apply:** Inspect the project's actual apps before promising Test Store testing. Use a Test Store public key only when one really exists; otherwise keep Expo Go billing unavailable and verify purchases in a native development build with Apple/Google sandbox accounts. Never substitute a platform key in web or Expo Go.