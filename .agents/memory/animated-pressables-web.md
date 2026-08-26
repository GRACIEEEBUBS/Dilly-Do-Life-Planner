---
name: Animated pressables on web
description: Reanimated Pressable styling behavior that affects Dilly Do's bubble-button interaction.
---

Use a direct style array on an `Animated.createAnimatedComponent(Pressable)` when applying Dilly Do's bubble transform. Avoid the normal React Native `style={({ pressed }) => ...}` callback on that animated component.

**Why:** In the Expo web preview, the animated Pressable retained its transform but ignored layout styles supplied through the callback. This broke flex-row actions into stacked text and icon elements.

**How to apply:** Keep the expand-and-return transform in `useAnimatedStyle`, then pass the normal layout style and animated style together as a direct array. Recheck a compact mobile-width web preview after changing shared interactive primitives.