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

export function detectDefaultQuality(): QualityPreset {
  const saved = window.localStorage?.getItem('fys_quality') as QualityPreset | null;
  if (saved && saved in QUALITY_PRESETS) return saved;
  const isTouchSmall = window.innerWidth <= 820 || window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (isTouchSmall || cores <= 2) return 'medium';
  if (cores >= 8) return 'high';
  return 'medium';
}
