import type { NeatConfig } from '@firecms/neat';

/**
 * FireCMS NEAT "Clouds" gradient configuration harmonized with Documents/DESIGN.md:
 * - Light canvas & clouds: #F5F7FA, #E8F0FE, #C6D7F8, #8AB4F8, #3457D5
 * - Soft aqua/violet highlights for footer: #62C9C2, #9A8CF2
 */
export const DESIGN_PALETTE = {
  canvasLight: '#F5F7FA',
  surfaceSubtle: '#F8FAFC',
  cloudPale: '#E8F0FE',
  cloudSoft: '#C6D7F8',
  cloudBlue: '#8AB4F8',
  brand: '#3457D5',
  aqua: '#62C9C2',
  violet: '#9A8CF2',
} as const;

export function createHeroNeatConfig(
  isMobile: boolean,
  licenseKey?: string
): Omit<NeatConfig, 'ref'> {
  return {
    ...(licenseKey ? { licenseKey } : {}),
    colors: [
      { color: DESIGN_PALETTE.cloudPale, enabled: true },
      { color: DESIGN_PALETTE.cloudSoft, enabled: true },
      { color: DESIGN_PALETTE.cloudBlue, enabled: true },
      { color: DESIGN_PALETTE.brand, enabled: true, influence: 0.5 },
      { color: DESIGN_PALETTE.canvasLight, enabled: true },
    ],
    speed: isMobile ? 1.3 : 2.0,
    horizontalPressure: 3,
    verticalPressure: 3,
    waveFrequencyX: 3,
    waveFrequencyY: 3,
    waveAmplitude: isMobile ? 1.6 : 2.2,
    shadows: 0,
    highlights: 1,
    colorBrightness: 1.04,
    colorSaturation: 0,
    colorBlending: 6,
    grainScale: 2,
    grainIntensity: isMobile ? 0.03 : 0.06,
    grainSparsity: 0.05,
    grainSpeed: 0.05,
    wireframe: false,
    backgroundColor: DESIGN_PALETTE.canvasLight,
    backgroundAlpha: 1,
    flowEnabled: true,
    flowDistortionA: 1.0,
    flowDistortionB: 0.8,
    flowScale: 1.0,
    flowEase: 0.35,
    vignetteIntensity: 0.04,
    vignetteRadius: 0.92,
    resolution: isMobile ? 0.5 : 0.8,
    renderScale: isMobile ? 0.6 : 0.85,
  };
}

export function createFooterNeatConfig(
  isMobile: boolean,
  licenseKey?: string
): Omit<NeatConfig, 'ref'> {
  return {
    ...(licenseKey ? { licenseKey } : {}),
    colors: [
      { color: '#0D131B', enabled: true },
      { color: '#141D28', enabled: true },
      { color: '#3457D5', enabled: true, influence: 0.7 },
      { color: '#9A8CF2', enabled: true, influence: 0.65 },
      { color: '#62C9C2', enabled: true, influence: 0.45 },
    ],
    speed: isMobile ? 1.2 : 1.8,
    horizontalPressure: 3,
    verticalPressure: 4,
    waveFrequencyX: 2.5,
    waveFrequencyY: 3.5,
    waveAmplitude: isMobile ? 2.4 : 3.6,
    secondaryWaveEnabled: !isMobile,
    secondaryWaveFrequencyX: 3.5,
    secondaryWaveFrequencyY: 2.5,
    secondaryWaveAmplitude: 2.5,
    secondaryWaveSpeed: 0.7,
    secondaryWaveAngle: 0.55,
    shadows: 5,
    highlights: 4,
    colorBrightness: 0.96,
    colorSaturation: 0.6,
    colorBlending: 7,
    grainScale: 2,
    grainIntensity: isMobile ? 0.06 : 0.12,
    grainSparsity: 0.05,
    grainSpeed: 0.05,
    wireframe: false,
    backgroundColor: '#0D131B',
    backgroundAlpha: 1,
    flowEnabled: true,
    flowDistortionA: 1.1,
    flowDistortionB: 0.9,
    flowScale: 1.1,
    flowEase: 0.35,
    vignetteIntensity: 0.32,
    vignetteRadius: 0.88,
    resolution: isMobile ? 0.45 : 0.75,
    renderScale: isMobile ? 0.55 : 0.8,
  };
}
