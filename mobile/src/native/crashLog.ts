/**
 * HAKI Offline Local Crash Ring Buffer (Zero-Telemetry, Node-Safe)
 *
 * Captures uncaught JS exceptions via `ErrorUtils.setGlobalHandler` into a
 * bounded 50-entry local ring buffer (`Paths.document/haki-crash-log.json`),
 * then delegates to the original React Native handler so fatal errors restart
 * cleanly instead of leaving corrupted UI state.
 */

export const MAX_CRASH_LOG_ENTRIES = 50;
export const CRASH_LOG_FILE = 'haki-crash-log.json';

export type CrashSource = 'ErrorUtils' | 'unhandledrejection';

export interface CrashLogEntry {
  readonly timestampIso: string;
  readonly source: CrashSource;
  readonly isFatal: boolean;
  readonly name: string;
  readonly message: string;
  readonly stack: string;
}

export interface CrashLogStorageAdapter {
  readonly read: () => string | null;
  readonly write: (payload: string) => void;
}

interface ErrorUtilsLike {
  readonly getGlobalHandler?: () => ((error: unknown, isFatal?: boolean) => void) | undefined;
  readonly setGlobalHandler?: (handler: (error: unknown, isFatal?: boolean) => void) => void;
}

interface ExpoFsLike {
  readonly File: new (...parts: unknown[]) => {
    readonly exists: boolean;
    readonly textSync: () => string;
    readonly write: (content: string) => void;
  };
  readonly Paths: { readonly document: unknown };
}

let installed = false;
let overrideStorage: CrashLogStorageAdapter | null = null;
let memoryBuffer: CrashLogEntry[] = [];

function getDefaultStorage(): CrashLogStorageAdapter | null {
  if (overrideStorage) return overrideStorage;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('expo-file-system') as Partial<ExpoFsLike> | null;
    if (!fs || !fs.File || !fs.Paths?.document) return null;
    const FileCtor = fs.File;
    const docRoot = fs.Paths.document;
    return {
      read: () => {
        try {
          const f = new FileCtor(docRoot, CRASH_LOG_FILE);
          return f.exists ? f.textSync() : null;
        } catch {
          return null;
        }
      },
      write: (payload: string) => {
        try {
          const f = new FileCtor(docRoot, CRASH_LOG_FILE);
          f.write(payload);
        } catch {
          // Never throw from a crash handler
        }
      },
    };
  } catch {
    return null;
  }
}

function sanitizeCrashError(
  error: unknown,
  isFatal: boolean,
  source: CrashSource,
  nowIso: string
): CrashLogEntry {
  const errObj = error instanceof Error ? error : null;
  const rawName = errObj?.name || 'Error';
  const rawMessage = errObj?.message || (typeof error === 'string' ? error : 'Unknown error');
  const rawStack = errObj?.stack || '';
  return {
    timestampIso: nowIso,
    source,
    isFatal: Boolean(isFatal),
    name: rawName.slice(0, 64),
    message: rawMessage.slice(0, 240),
    stack: rawStack.slice(0, 1000),
  };
}

export function readCrashLog(): CrashLogEntry[] {
  const storage = getDefaultStorage();
  if (storage) {
    try {
      const raw = storage.read();
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          memoryBuffer = parsed.slice(-MAX_CRASH_LOG_ENTRIES) as CrashLogEntry[];
        }
      }
    } catch {
      // Ignore malformed crash log file
    }
  }
  return memoryBuffer.slice();
}

export function recordCrashEntry(
  error: unknown,
  options: { readonly isFatal?: boolean; readonly source?: CrashSource; readonly nowIso?: string } = {}
): CrashLogEntry {
  const entry = sanitizeCrashError(
    error,
    Boolean(options.isFatal),
    options.source ?? 'ErrorUtils',
    options.nowIso ?? new Date().toISOString()
  );
  const current = readCrashLog();
  const next = [...current, entry].slice(-MAX_CRASH_LOG_ENTRIES);
  memoryBuffer = next;
  const storage = getDefaultStorage();
  if (storage) {
    try {
      storage.write(JSON.stringify(next));
    } catch {
      // Never throw from crash recording
    }
  }
  return entry;
}

export function clearCrashLog(): void {
  memoryBuffer = [];
  const storage = getDefaultStorage();
  if (storage) {
    try {
      storage.write('[]');
    } catch {
      // Ignore cleanup failure
    }
  }
}

export function installGlobalCrashHandlers(
  host: { readonly ErrorUtils?: ErrorUtilsLike } = globalThis as { readonly ErrorUtils?: ErrorUtilsLike }
): boolean {
  if (installed) return false;
  const errorUtils = host.ErrorUtils;
  if (!errorUtils?.setGlobalHandler) return false;

  const previousHandler = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
    recordCrashEntry(error, { isFatal: Boolean(isFatal), source: 'ErrorUtils' });
    if (previousHandler) {
      previousHandler(error, isFatal);
    }
  });
  installed = true;
  return true;
}

export function setCrashLogStorageForTesting(adapter: CrashLogStorageAdapter | null): void {
  overrideStorage = adapter;
}

export function resetCrashLogForTesting(): void {
  installed = false;
  overrideStorage = null;
  memoryBuffer = [];
}
