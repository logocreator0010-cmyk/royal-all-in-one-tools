export function triggerHaptic(enabled: boolean, pattern: number | number[] = 12): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on browsers that disallow vibration
  }
}
