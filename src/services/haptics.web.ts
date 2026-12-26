const vibrate = (pattern: number | number[]) => {
  try {
    (globalThis as any).navigator?.vibrate?.(pattern);
  } catch {
    // desteklenmiyorsa sessizce geç
  }
};

export const haptics = {
  light: () => vibrate(8),
  medium: () => vibrate(14),
  selection: () => vibrate(4),
  success: () => vibrate([10, 40, 16]),
  warning: () => vibrate([16, 60, 16]),
};
