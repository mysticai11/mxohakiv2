---
name: rngh-fabric-gestures
description: React Native Gesture Handler 3.3 + Reanimated 4.7 + Fabric patterns that work (and conflict) on Android in HAKI.
---

# RNGH + Fabric Gestures in HAKI

## Patterns Verified in This Codebase
1. **Horizontal Slider Inside Vertical `ScrollView` (`mobile/src/screens/workout/SlideToLogBar.tsx`):**
   - Use `Gesture.Exclusive(pan, tap)` with:
     - `pan`: `.activeOffsetX([-6, 6]).failOffsetY([-18, 18]).shouldCancelWhenOutside(false)`
     - `tap`: forgiving thresholds (`maxDuration(500)`, `maxDistance(20)`) so Android scroll inertia never swallows taps.
2. **Root Passive Observer (`mobile/src/motion/RootTouchObserver.tsx`):**
   - Use `Gesture.Manual()` passively (`onTouchesDown` / `onTouchesMove` / `onTouchesUp` / `onTouchesCancelled`) WITHOUT calling `activate()`, `fail()`, or `end()` on the state manager. Only mutate flat `SharedValue<number>`s.
3. **Sheet Drag + Close Button Isolation (`mobile/src/kit/PhysicsSheet.tsx`):**
   - Keep sheet `×` / Back buttons **outside** the `GestureDetector` pan wrapper so drag-to-dismiss never swallows header taps.
   - Call `scheduleOnRN(Keyboard.dismiss)` on sheet drag `onStart` (`react-native-worklets`, NEVER `runOnJS`).
4. **Split-Node Rule (`mobile/src/kit/TactilePressable.tsx`):**
   - Outer `<Pressable>` owns layout/margins/`hitSlop`/accessibility; inner `<Animated.View>` owns ONLY `transform`/`opacity`.

## Android Conflicts to Avoid
- Never wrap `<Modal>` around RNGH views (use `PhysicsSheetPortal` / `Phase5OverlayHost`).
- Never use `runOnJS(` (banned) — always import `scheduleOnRN` from `react-native-worklets`.
- Never place paired icon buttons closer than `8 dp` with overlapping `hitSlop`.
