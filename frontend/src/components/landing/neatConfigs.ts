import type { NeatConfig } from '@firecms/neat';

/**
 * Palette derived directly from Documents/DESIGN.md:
 * - Light canvas & brand: #F5F7FA, #EAF0FF, #3457D5, #62C9C2 (aqua), #9A8CF2 (violet)
 * - Dark theme & footer horizon: #0D131B, #141D28, #1B2734, #3457D5, #62C9C2, #9A8CF2
 */
export const DESIGN_PALETTE = {
  canvasLight: '#F5F7FA',
  brandSoft: '#EAF0FF',
  brand: '#3457D5',
  brandStrong: '#2646B8',
  aqua: '#62C9C2',
  violet: '#9A8CF2',
  darkCanvas: '#0D131B',
  darkSurface: '#141D28',
  darkRaised: '#1B2734',
  darkBrand: '#8EA7FF',
} as const;

export function createHeroNeatConfig(
  isMobile: boolean,
  licenseKey?: string
): Omit<NeatConfig, 'ref'> {
  return {
    ...(licenseKey ? { licenseKey } : {}),
    colors: [
      { color: DESIGN_PALETTE.canvasLight, enabled: true },
      { color: DESIGN_PALETTE.brandSoft, enabled: true },
      { color: DESIGN_PALETTE.aqua, enabled: true, influence: 0.45 },
      { color: DESIGN_PALETTE.violet, enabled: true, influence: 0.45 },
      { color: DESIGN_PALETTE.brand, enabled: true, influence: 0.35 },
    ],
    speed: isMobile ? 1.0 : 1.5,
    horizontalPressure: 3,
    verticalPressure: 3,
    waveFrequencyX: 2.5,
    waveFrequencyY: 3,
    waveAmplitude: isMobile ? 2.2 : 3.2,
    shadows: 2,
    highlights: 5,
    colorBrightness: 1.05,
    colorSaturation: -1,
    colorBlending: 6,
    grainScale: 2,
    grainIntensity: isMobile ? 0.05 : 0.1,
    grainSparsity: 0.05,
    grainSpeed: 0.05,
    wireframe: false,
    backgroundColor: DESIGN_PALETTE.canvasLight,
    backgroundAlpha: 1,
    flowEnabled: true,
    flowDistortionA: 1.1,
    flowDistortionB: 0.9,
    flowScale: 1.1,
    flowEase: 0.35,
    vignetteIntensity: 0.08,
    vignetteRadius: 0.9,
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
      { color: DESIGN_PALETTE.darkCanvas, enabled: true },
      { color: DESIGN_PALETTE.darkSurface, enabled: true },
      { color: DESIGN_PALETTE.darkRaised, enabled: true },
      { color: DESIGN_PALETTE.brand, enabled: true, influence: 0.55 },
      { color: DESIGN_PALETTE.aqua, enabled: true, influence: 0.45 },
      { color: DESIGN_PALETTE.violet, enabled: true, influence: 0.45 },
    ],
    speed: isMobile ? 1.0 : 1.4,
    horizontalPressure: 3,
    verticalPressure: 4,
    waveFrequencyX: 2,
    waveFrequencyY: 4,
    waveAmplitude: isMobile ? 2.6 : 3.8,
    secondaryWaveEnabled: !isMobile,
    secondaryWaveFrequencyX: 3.5,
    secondaryWaveFrequencyY: 2.5,
    secondaryWaveAmplitude: 2.5,
    secondaryWaveSpeed: 0.65,
    secondaryWaveAngle: 0.55,
    shadows: 5,
    highlights: 4,
    colorBrightness: 0.92,
    colorSaturation: 0.5,
    colorBlending: 7,
    grainScale: 2,
    grainIntensity: isMobile ? 0.08 : 0.14,
    grainSparsity: 0.05,
    grainSpeed: 0.05,
    wireframe: false,
    backgroundColor: DESIGN_PALETTE.darkCanvas,
    backgroundAlpha: 1,
    fresnelEnabled: true,
    fresnelPower: 2.4,
    fresnelIntensity: 0.25,
    fresnelColor: DESIGN_PALETTE.aqua,
    vignetteIntensity: 0.35,
    vignetteRadius: 0.85,
    resolution: isMobile ? 0.45 : 0.75,
    renderScale: isMobile ? 0.55 : 0.8,
  };
}
