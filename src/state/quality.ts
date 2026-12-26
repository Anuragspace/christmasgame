export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface QualityConfig {
  label: string;
  pixelRatioCap: number;
  shadowsEnabled: boolean;
  bloomEnabled: boolean;
  colorGradeEnabled: boolean;
  exposure: number;
}

export const QUALITY_PRESETS: Record<QualityPreset, QualityConfig> = {
  low: {
    label: 'Low',
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    bloomEnabled: false,
    colorGradeEnabled: false,
    exposure: 1.18,
  },
  medium: {
    label: 'Med',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    bloomEnabled: true,
    colorGradeEnabled: true,
    exposure: 1.16,
  },
  high: {
    label: 'High',
    pixelRatioCap: 1.75,
    shadowsEnabled: true,
    bloomEnabled: true,
    colorGradeEnabled: true,
    exposure: 1.16,
  },
  ultra: {
    label: 'Ultra',
    pixelRatioCap: 2.0,
    shadowsEnabled: true,
    bloomEnabled: true,
    colorGradeEnabled: true,
    exposure: 1.16,
  },
};

export const QUALITY_ORDER: QualityPreset[] = ['low', 'medium', 'high', 'ultra'];

export function readSavedQuality(): QualityPreset | null {
  try {
    const saved = window.localStorage?.getItem('fys_quality') as QualityPreset | null;
    return saved && saved in QUALITY_PRESETS ? saved : null;
  } catch {
    return null;
  }
}

export function detectDefaultQuality(): QualityPreset {
  const saved = readSavedQuality();
  if (saved) return saved;
  const isTouchSmall = window.innerWidth <= 820 || window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (isTouchSmall || cores <= 2) return 'medium';
  if (cores >= 8) return 'high';
  return 'medium';
}

/**
 * Lightweight rolling frame-interval monitor with hysteresis:
 * - Uses RAF delta (CPU + GPU + scheduling combined, not isolated GPU time)
 * - Intentionally performs a one-way automatic fallback (never steps back up)
 * - Ignores warmup frames (first 60 frames) and tab-switch delta spikes
 * - Steps down ONE preset only when smoothed frame interval stays
 *   above 28 ms (~35 FPS) continuously for 4.0 seconds
 * - Enforces a cooldown so quality never oscillates/thrashes
 */
export interface FrameMonitorState {
  warmupFrames: number;
  avgFrameMs: number;
  slowSeconds: number;
  cooldownSeconds: number;
  userPinned: boolean;
}

export function createFrameMonitor(userPinned = false): FrameMonitorState {
  return {
    warmupFrames: 60,
    avgFrameMs: 16.67,
    slowSeconds: 0,
    cooldownSeconds: 0,
    userPinned,
  };
}

export function updateFrameMonitor(
  monitor: FrameMonitorState,
  dtSeconds: number,
  currentPreset: QualityPreset
): QualityPreset | null {
  if (monitor.userPinned || currentPreset === 'low') return null;
  if (monitor.cooldownSeconds > 0) {
    monitor.cooldownSeconds = Math.max(0, monitor.cooldownSeconds - dtSeconds);
    return null;
  }
  if (dtSeconds <= 0 || dtSeconds > 0.25) return null; // Ignore tab-switch spikes
  if (monitor.warmupFrames > 0) {
    monitor.warmupFrames--;
    return null;
  }
  const frameMs = dtSeconds * 1000;
  monitor.avgFrameMs = monitor.avgFrameMs * 0.92 + frameMs * 0.08;
  if (monitor.avgFrameMs > 28) {
    monitor.slowSeconds += dtSeconds;
    if (monitor.slowSeconds >= 4.0) {
      monitor.slowSeconds = 0;
      monitor.cooldownSeconds = 12.0;
      const idx = QUALITY_ORDER.indexOf(currentPreset);
      return idx > 0 ? QUALITY_ORDER[idx - 1] : null;
    }
  } else {
    monitor.slowSeconds = Math.max(0, monitor.slowSeconds - dtSeconds * 1.5);
  }
  return null;
}
