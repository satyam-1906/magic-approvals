import { useCallback, type CSSProperties } from 'react';
import { useAppState } from '../context/AppStateContext';
import { ContactSection } from '../components/landing/ContactSection';
import { CustomCursor } from '../components/landing/CustomCursor';
import { HeroSection } from '../components/landing/HeroSection';
import { ImmersiveFooter } from '../components/landing/ImmersiveFooter';
import { LandingNav } from '../components/landing/LandingNav';
import { PricingSection } from '../components/landing/PricingSection';
import { TrustStrip } from '../components/landing/TrustStrip';
import { TutorialsSection } from '../components/landing/TutorialsSection';

// Force DESIGN.md light theme tokens on the landing page regardless of workspace dark mode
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

export function LandingPage() {
  const { isAuthenticated } = useAppState();

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div
      style={LANDING_LIGHT_VARS}
      className="min-h-[100dvh] bg-[#F5F7FA] text-[#17212B] selection:bg-[#3457D5]/15 selection:text-[#17212B]"
    >
      <CustomCursor />
      <LandingNav
        isAuthenticated={isAuthenticated}
        onScrollToSection={scrollToSection}
      />

      <main>
        <HeroSection
          isAuthenticated={isAuthenticated}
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
