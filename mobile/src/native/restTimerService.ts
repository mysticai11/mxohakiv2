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
let permissionPrompted = false;
const actionListeners = new Set<(event: NativeRestTimerActionEvent) => void>();

export interface NotificationsModuleLike {
  readonly AndroidImportance: { readonly HIGH: number };
  readonly SchedulableTriggerInputTypes: { readonly DATE: string };
  readonly setNotificationChannelAsync?: (id: string, config: Record<string, unknown>) => Promise<unknown>;
  readonly getPermissionsAsync: () => Promise<{ readonly granted: boolean }>;
  readonly requestPermissionsAsync: () => Promise<{ readonly granted: boolean }>;
  readonly scheduleNotificationAsync: (req: {
    readonly content: { readonly title: string; readonly body: string; readonly sound?: string };
    readonly trigger: { readonly type: unknown; readonly date: Date; readonly channelId?: string };
  }) => Promise<string>;
  readonly cancelScheduledNotificationAsync: (id: string) => Promise<void>;
}

let notificationsOverride: NotificationsModuleLike | null | undefined = undefined;

export function setNotificationsModuleForTesting(mod: NotificationsModuleLike | null): void {
  notificationsOverride = mod;
}

export function resetRestTimerServiceForTesting(): void {
  persistedEndsAtMs = null;
  scheduledNotificationId = null;
  lastExerciseName = null;
  channelConfigured = false;
  permissionPrompted = false;
  notificationsOverride = undefined;
}

function getNotificationsModule(): NotificationsModuleLike | null {
  if (notificationsOverride !== undefined) {
    return notificationsOverride;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-notifications') as NotificationsModuleLike;
    if (!mod || typeof mod.scheduleNotificationAsync !== 'function') return null;
    return mod;
  } catch {
    return null;
  }
}

async function ensureRestChannelAndPermission(
  Notifications: NotificationsModuleLike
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
    if (permissionPrompted) return false;
    permissionPrompted = true;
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
        type: Notifications.SchedulableTriggerInputTypes.DATE as never,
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
  async cancelIfExpired(nowMs = Date.now()): Promise<void> {
    if (persistedEndsAtMs !== null && nowMs >= persistedEndsAtMs) {
      persistedEndsAtMs = null;
      lastExerciseName = null;
      await cancelScheduledNotification();
    }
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
