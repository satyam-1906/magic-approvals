import type { NeatConfig } from '@firecms/neat';

export const MAGIC_PALETTE = {
  midnight: '#080719',
  deepNavy: '#160B35',
  electricPurple: '#5425C7',
  violet: '#8247FF',
  cobalt: '#383BDB',
  cyan: '#28C5E8',
} as const;

export function createHeroNeatConfig(
  isMobile: boolean,
  licenseKey?: string
): Omit<NeatConfig, 'ref'> {
  return {
    ...(licenseKey ? { licenseKey } : {}),
    colors: [
      { color: MAGIC_PALETTE.midnight, enabled: true },
      { color: MAGIC_PALETTE.deepNavy, enabled: true },
      { color: MAGIC_PALETTE.electricPurple, enabled: true },
      { color: MAGIC_PALETTE.violet, enabled: true },
      { color: MAGIC_PALETTE.cobalt, enabled: true },
      { color: MAGIC_PALETTE.cyan, enabled: true },
    ],
    speed: isMobile ? 1.3 : 1.9,
    horizontalPressure: 4,
    verticalPressure: 4,
    waveFrequencyX: 3,
    waveFrequencyY: 4,
    waveAmplitude: isMobile ? 2.8 : 4,
    shadows: 5,
    highlights: 4,
    colorBrightness: 0.95,
    colorSaturation: 1,
    colorBlending: 6,
    grainScale: 2,
    grainIntensity: isMobile ? 0.12 : 0.22,
    grainSparsity: 0.05,
    grainSpeed: 0.08,
    wireframe: false,
    backgroundColor: MAGIC_PALETTE.midnight,
    backgroundAlpha: 1,
    flowEnabled: true,
    flowDistortionA: 1.4,
    flowDistortionB: 1.2,
    flowScale: 1.2,
    flowEase: 0.4,
    vignetteIntensity: 0.35,
    vignetteRadius: 0.85,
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
      { color: MAGIC_PALETTE.midnight, enabled: true },
      { color: MAGIC_PALETTE.deepNavy, enabled: true },
      { color: MAGIC_PALETTE.cobalt, enabled: true },
      { color: MAGIC_PALETTE.electricPurple, enabled: true },
      { color: MAGIC_PALETTE.violet, enabled: true },
      { color: MAGIC_PALETTE.cyan, enabled: true },
    ],
    speed: isMobile ? 1.1 : 1.6,
    horizontalPressure: 3,
    verticalPressure: 5,
    waveFrequencyX: 2,
    waveFrequencyY: 5,
    waveAmplitude: isMobile ? 3 : 4.5,
    secondaryWaveEnabled: !isMobile,
    secondaryWaveFrequencyX: 4,
    secondaryWaveFrequencyY: 3,
    secondaryWaveAmplitude: 3.2,
    secondaryWaveSpeed: 0.7,
    secondaryWaveAngle: 0.65,
    shadows: 6,
    highlights: 5,
    colorBrightness: 0.9,
    colorSaturation: 1.4,
    colorBlending: 7,
    grainScale: 2,
    grainIntensity: isMobile ? 0.1 : 0.18,
    grainSparsity: 0.05,
    grainSpeed: 0.06,
    wireframe: false,
    backgroundColor: MAGIC_PALETTE.midnight,
    backgroundAlpha: 1,
    fresnelEnabled: true,
    fresnelPower: 2.5,
    fresnelIntensity: 0.35,
    fresnelColor: MAGIC_PALETTE.cyan,
    vignetteIntensity: 0.45,
    vignetteRadius: 0.82,
    resolution: isMobile ? 0.45 : 0.75,
    renderScale: isMobile ? 0.55 : 0.8,
  };
}
