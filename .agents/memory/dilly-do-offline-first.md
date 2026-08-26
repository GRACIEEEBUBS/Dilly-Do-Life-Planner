---
name: Dilly Do offline-first AI boundary
description: The product constraint that local planning remains useful when optional AI services are unavailable.
---

Core Dilly Do planning and discovery flows must work without an OpenAI key or network access. Provider-backed AI is an optional enhancement behind the secure API server, while local rule-based scheduling, project breakdown, hobby scoring, and Crazy Day generation remain the usable baseline.

**Why:** The product brief explicitly requires development and core use without an OpenAI credential and forbids fake AI buttons that imply a request happened.

**How to apply:** When adding an AI-labelled feature, implement the local fallback first, keep provider calls server-side, label network-dependent states honestly, and make generated results editable before they are saved.