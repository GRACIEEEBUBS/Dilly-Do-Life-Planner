---
name: Catalog image matching
description: Prevents approved local activity photos from being assigned through accidental substring matches.
---

Match specific activity phrases before generic category words. Short image keys such as “tin” must use whole-word matching rather than substring checks.

**Why:** A substring check for “tin” also matched “painting,” which assigned the Altoid-tin photo to Mini Painting.

**How to apply:** When adding catalog images, put exact multi-word matches first and use word boundaries for short terms that may occur inside unrelated activity names.