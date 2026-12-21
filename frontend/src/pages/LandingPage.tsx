import { useCallback } from 'react';
import { useAppState } from '../context/AppStateContext';
import { ContactSection } from '../components/landing/ContactSection';
import { CustomCursor } from '../components/landing/CustomCursor';
import { HeroSection } from '../components/landing/HeroSection';
import { ImmersiveFooter } from '../components/landing/ImmersiveFooter';
import { LandingNav } from '../components/landing/LandingNav';
import { TrustStrip } from '../components/landing/TrustStrip';
import { TutorialsSection } from '../components/landing/TutorialsSection';

export function LandingPage() {
  const { isAuthenticated } = useAppState();

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] text-[var(--ink)] selection:bg-[var(--brand)]/20 selection:text-[var(--ink)]">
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
        <ContactSection />
      </main>

      <ImmersiveFooter
        isAuthenticated={isAuthenticated}
        onScrollToSection={scrollToSection}
      />
    </div>
  );
}
