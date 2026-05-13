const DEBUG_ENABLED = import.meta.env.VITE_DEBUG === 'true';

export function debugLog(scope: string, message: string, data?: unknown) {
  if (!DEBUG_ENABLED) {
    return;
  }

  if (data === undefined) {
    console.log(`[Xenhanced:${scope}] ${message}`);
    return;
  }

  console.log(`[Xenhanced:${scope}] ${message}`, data);
}

export function debugWarn(scope: string, message: string, data?: unknown) {
  if (!DEBUG_ENABLED) {
    return;
  }

  if (data === undefined) {
    console.warn(`[Xenhanced:${scope}] ${message}`);
    return;
  }

  console.warn(`[Xenhanced:${scope}] ${message}`, data);
}
