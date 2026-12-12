/**
 * HAKI Native Motion Tokens — Reanimated v4.7.1 Critically-Damped & Asymmetric Springs
 *
 * Every preset honors `ReduceMotion.System` and follows physical hardware inertia:
 * quick authoritative press-down, weighted detent releases, and zero-bounce sheet settle.
 */

import { ReduceMotion, type WithSpringConfig } from 'react-native-reanimated';

export const SPRING_PRESETS = {
  /** Fast, grounded finger press-down with zero overshoot (~110ms) */
  pressDown: {
    stiffness: 680,
    damping: 38,
    mass: 0.5,
    overshootClamping: true,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Crisp light release for chips, icons, switches, and compact controls (~150ms) */
  pressReleaseQuick: {
    stiffness: 520,
    damping: 30,
    mass: 0.56,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Weighted mechanical release for primary hardware CTAs and cards (~190ms) */
  pressReleaseHeavy: {
    stiffness: 420,
    damping: 27,
    mass: 0.72,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Velocity-aware ScrubbableRail & dock pill glide (~165ms) */
  thumb: {
    stiffness: 500,
    damping: 36,
    mass: 0.65,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Micro-tilt return for static hero/hub MachinedCards */
  tilt: {
    stiffness: 420,
    damping: 30,
    mass: 0.58,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Odometer rolling digit drum */
  drum: {
    stiffness: 520,
    damping: 38,
    mass: 0.55,
    overshootClamping: true,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Elastic recoil for flywheel coast boundary or button commit punch */
  recoil: {
    stiffness: 430,
    damping: 28,
    mass: 0.72,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Critically-damped zero-bounce settle for PhysicsSheet and backdrop recession (~195ms) */
  settle: {
    stiffness: 380,
    damping: 36,
    mass: 0.78,
    overshootClamping: true,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,

  /** Controlled emphasis pop for earned completion markers */
  pop: {
    stiffness: 480,
    damping: 24,
    mass: 0.66,
    reduceMotion: ReduceMotion.System,
  } satisfies WithSpringConfig,
} as const;

export const MOTION_DURATIONS = {
  /** Instantaneous micro-interaction press feedback ceiling */
  microPressMs: 160,
  /** Main 3-tab horizontal glide */
  navTabGlideMs: 200,
  /** Fullscreen overlay horizontal push/pop */
  overlayPushMs: 220,
  /** Active workout dedicated vertical rise */
  workoutRiseMs: 240,
  /** Specular sweep across Tier-1 CTA on commit */
  specularSweepMs: 290,
  /** Circular Skia clip theme transition */
  wavefrontRevealMs: 460,
  /** Automatic clean full-screen crossfade fallback if snapshot capture is unavailable */
  themeCrossfadeFallbackMs: 200,
  /** Scroll-intent cancellation window on interactive MachinedCards */
  scrollCancelMs: 35,
  /** Strict tap-vs-drag guard ceiling on FlywheelStepper */
  flywheelTapMaxMs: 240,
  /** Long-press hold-repeat cadence on FlywheelStepper keycaps */
  holdRepeatInitialMs: 360,
  holdRepeatIntervalMs: 85,
} as const;

export const MOTION_THRESHOLDS = {
  /** Maximum architectural string-wave displacement in dp */
  maxWaveDisplacementDp: 8,
  /** Maximum card micro-tilt angle in degrees (only when allowTilt is true on static cards) */
  cardMaxTiltDeg: 1.4,
  /** Card press-down Z-travel in dp */
  cardPressTravelDp: 1.5,
  /** TactileButton press-down Z-travel in dp */
  buttonPressTravelDp: 2.2,
  /** Scroll-intent travel threshold before cancelling card tilt/press */
  scrollCancelDp: 8,
  /** Flywheel tap-vs-drag maximum travel in dp */
  flywheelTapMaxDp: 6,
  /** SwipeableRow drag threshold before revealing Delete tray */
  swipeRevealMinDp: 12,
  /** ScrubbableRail velocity projection factor (seconds) */
  railVelocityProjectionSec: 0.085,
  /** PhysicsSheet velocity projection factor (seconds) */
  sheetVelocityProjectionSec: 0.12,
  /** PhysicsSheet swipe-to-dismiss ratio of sheet height */
  sheetDismissHeightRatio: 0.34,
  /** Background viewport scale when root-portal sheet is open */
  viewportRecedeScale: 0.976,
  /** Background viewport border radius when root-portal sheet is open */
  viewportRecedeRadius: 20,
} as const;
