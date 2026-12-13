/**
 * HAKI Native Rest Timer Service (expo-notifications + timestamp-anchored handoff)
 *
 * Maintains timestamp-anchored `endsAtMs` handoff for active workout rest timers.
 * Persisted source of truth lives in SQLite `rest_timer_state`; schedules/cancels
 * local lock-screen notifications via `expo-notifications` with graceful fallback
 * if permissions are denied or running in a headless/test environment.
 */

export type NativeRestTimerActionType = 'adjust_minus_15' | 'adjust_plus_15' | 'skip' | 'expired';

export interface NativeRestTimerActionEvent {
  readonly action: NativeRestTimerActionType;
  readonly endsAtMs: number;
}

let persistedEndsAtMs: number | null = null;
let scheduledNotificationId: string | null = null;
let lastExerciseName: string | null = null;
let channelConfigured = false;
const actionListeners = new Set<(event: NativeRestTimerActionEvent) => void>();

type NotificationsModule = typeof import('expo-notifications');

function getNotificationsModule(): NotificationsModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-notifications') as NotificationsModule;
    if (!mod || typeof mod.scheduleNotificationAsync !== 'function') return null;
    return mod;
  } catch {
    return null;
  }
}

async function ensureRestChannelAndPermission(
  Notifications: NotificationsModule
): Promise<boolean> {
  try {
    if (!channelConfigured && typeof Notifications.setNotificationChannelAsync === 'function') {
      await Notifications.setNotificationChannelAsync('rest-timer', {
        name: 'Rest Timer',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 200, 100, 200],
      });
      channelConfigured = true;
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted);
  } catch {
    return false;
  }
}

async function cancelScheduledNotification(): Promise<void> {
  const id = scheduledNotificationId;
  scheduledNotificationId = null;
  if (!id) return;
  const Notifications = getNotificationsModule();
  if (!Notifications) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Ignore cancellation errors (e.g., already fired)
  }
}

async function scheduleRestNotification(
  endsAtMs: number,
  exerciseName: string | null
): Promise<void> {
  await cancelScheduledNotification();
  if (!Number.isFinite(endsAtMs) || endsAtMs <= Date.now()) return;

  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  const allowed = await ensureRestChannelAndPermission(Notifications);
  if (!allowed) return;

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest Complete',
        body: exerciseName ? `Next up: ${exerciseName}` : 'Time for your next set.',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(endsAtMs),
        channelId: 'rest-timer',
      },
    });
    scheduledNotificationId = id;
  } catch {
    // Graceful fallback: in-app timer still runs
  }
}

export const restTimerService = {
  isNativeSupported(): boolean {
    return true;
  },
  async start(endsAtMs: number, _totalSeconds: number, exerciseName: string | null): Promise<void> {
    persistedEndsAtMs = endsAtMs;
    lastExerciseName = exerciseName;
    await scheduleRestNotification(endsAtMs, exerciseName);
  },
  async update(endsAtMs: number, _totalSeconds: number): Promise<void> {
    persistedEndsAtMs = endsAtMs;
    await scheduleRestNotification(endsAtMs, lastExerciseName);
  },
  async stop(): Promise<void> {
    persistedEndsAtMs = null;
    lastExerciseName = null;
    await cancelScheduledNotification();
  },
  async getPersistedEndsAtMs(): Promise<number | null> {
    return persistedEndsAtMs && persistedEndsAtMs > Date.now() ? persistedEndsAtMs : null;
  },
  emitAction(event: NativeRestTimerActionEvent): void {
    for (const listener of actionListeners) {
      listener(event);
    }
  },
  subscribeToNotificationActions(
    listener: (event: NativeRestTimerActionEvent) => void
  ): () => void {
    actionListeners.add(listener);
    return () => {
      actionListeners.delete(listener);
    };
  },
};
