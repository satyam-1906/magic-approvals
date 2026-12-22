import { useCallback, useState, type CSSProperties } from 'react';
import { useAppState } from '../context/AppStateContext';
import { ContactSection } from '../components/landing/ContactSection';
import { CustomCursor } from '../components/landing/CustomCursor';
import { HeroSection } from '../components/landing/HeroSection';
import { ImmersiveFooter } from '../components/landing/ImmersiveFooter';
import { LandingNav } from '../components/landing/LandingNav';
import { PricingSection } from '../components/landing/PricingSection';
import { TrustStrip } from '../components/landing/TrustStrip';
import { TutorialsSection } from '../components/landing/TutorialsSection';
import type { LandingTheme } from '../components/landing/neatConfigs';

const LANDING_LIGHT_VARS = {
  '--canvas': '#F5F7FA',
  '--surface': '#FFFFFF',
  '--surface-subtle': '#F8FAFC',
  '--surface-glass': 'rgba(255, 255, 255, 0.76)',
  '--surface-glass-strong': 'rgba(255, 255, 255, 0.88)',
  '--ink': '#17212B',
  '--ink-secondary': '#526170',
  '--ink-muted': '#7C8996',
  '--line': '#E4EAF0',
  '--line-strong': '#D5DEE7',
  '--brand': '#3457D5',
  '--brand-strong': '#2646B8',
  '--brand-soft': '#EAF0FF',
  '--success': '#16845B',
  '--success-soft': '#E8F6EF',
  '--danger': '#C3444D',
  '--danger-soft': '#FCECEE',
  '--glass-border': 'rgba(255, 255, 255, 0.78)',
  '--glass-shadow': '0 10px 30px rgba(23, 33, 43, 0.06)',
  '--shadow-card': '0 1px 2px rgba(23, 33, 43, 0.04)',
  '--shadow-elevated': '0 12px 32px rgba(23, 33, 43, 0.1)',
} as CSSProperties;

const LANDING_DARK_VARS = {
  '--canvas': '#000000',
  '--surface': '#0A0A0D',
  '--surface-subtle': '#121216',
  '--surface-glass': 'rgba(10, 10, 13, 0.78)',
  '--surface-glass-strong': 'rgba(14, 14, 18, 0.88)',
  '--ink': '#F5F7FA',
  '--ink-secondary': '#A1A8B3',
  '--ink-muted': '#6E7681',
  '--line': '#1D1D24',
  '--line-strong': '#2B2B34',
  '--brand': '#8EA7FF',
  '--brand-strong': '#6D8BFF',
  '--brand-soft': 'rgba(142, 167, 255, 0.14)',
  '--success': '#34B883',
  '--success-soft': 'rgba(52, 184, 131, 0.14)',
  '--danger': '#EB6E77',
  '--danger-soft': 'rgba(235, 110, 119, 0.14)',
  '--glass-border': 'rgba(255, 255, 255, 0.1)',
  '--glass-shadow': '0 14px 36px rgba(0, 0, 0, 0.55)',
  '--shadow-card': '0 1px 2px rgba(0, 0, 0, 0.4)',
  '--shadow-elevated': '0 16px 40px rgba(0, 0, 0, 0.65)',
} as CSSProperties;

const STORAGE_KEY = 'ma_landing_theme';

export function LandingPage() {
  const { isAuthenticated } = useAppState();
  const [theme, setTheme] = useState<LandingTheme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: LandingTheme = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div
      style={theme === 'dark' ? LANDING_DARK_VARS : LANDING_LIGHT_VARS}
      className="min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-300 selection:bg-[var(--brand)]/20 selection:text-[var(--ink)]"
    >
      <CustomCursor />
      <LandingNav
        isAuthenticated={isAuthenticated}
        theme={theme}
        onToggleTheme={toggleTheme}
        onScrollToSection={scrollToSection}
      />

      <main>
        <HeroSection
          isAuthenticated={isAuthenticated}
          theme={theme}
          onWatchDemo={() => scrollToSection('tutorials')}
        />
        <TrustStrip />
        <TutorialsSection />
        <PricingSection isAuthenticated={isAuthenticated} />
        <ContactSection />
      </main>

      <ImmersiveFooter
        isAuthenticated={isAuthenticated}
        onScrollToSection={scrollToSection}
      />
    </div>
  );
}
