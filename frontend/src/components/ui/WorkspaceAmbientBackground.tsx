import { useCallback } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { NeatBackground } from '../landing/NeatCanvas';
import { createWorkspaceNeatConfig } from '../landing/neatConfigs';

/**
 * Fixed, low-intensity FireCMS NEAT background for authenticated workspace pages.
 * Automatically tracks personalSettings.theme ('light' | 'dark') and keeps
 * a readability scrim so dense tables, forms, and approval threads stay crisp.
 */
export function WorkspaceAmbientBackground() {
  const { personalSettings } = useAppState();
  const theme = personalSettings.theme === 'dark' ? 'dark' : 'light';
  const isDark = theme === 'dark';

  const buildConfig = useCallback(
    (isMobile: boolean, licenseKey?: string) =>
      createWorkspaceNeatConfig(isMobile, licenseKey, theme),
    [theme]
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <NeatBackground
        buildConfig={buildConfig}
        eager
        fallbackGradient={
          isDark
            ? 'radial-gradient(58rem 38rem at 8% 0%, rgba(52, 87, 213, 0.2), transparent 60%), radial-gradient(50rem 36rem at 92% 6%, rgba(98, 201, 194, 0.14), transparent 58%), #000000'
            : 'radial-gradient(58rem 38rem at 8% 0%, rgba(98, 201, 194, 0.16), transparent 60%), radial-gradient(50rem 36rem at 92% 6%, rgba(154, 140, 242, 0.16), transparent 58%), #F5F7FA'
        }
      />
      {/* Readability veil so glass sidebars and solid workspace cards pop cleanly */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 35%, rgba(0,0,0,0.58), rgba(0,0,0,0.72) 100%)'
            : 'radial-gradient(circle at 50% 35%, rgba(245,247,250,0.52), rgba(245,247,250,0.68) 100%)',
        }}
      />
    </div>
  );
}
