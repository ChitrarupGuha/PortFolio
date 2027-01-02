import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import SpatialShowcase from './components/SpatialShowcase';
import SelectedWorks from './components/SelectedWorks';
import StatsCarouselSection from './components/StatsCarouselSection';
import PracticeSection from './components/PracticeSection';
import ContactSection from './components/ContactSection';
import ProjectModal from './components/ProjectModal';
import CredentialModal from './components/CredentialModal';
import ToastBanner, { ToastData } from './components/ToastBanner';
import {
  DEFAULT_PROFILE,
  OwnerProfile,
  PORTFOLIO_PROJECTS,
  PortfolioProject,
} from './data/portfolioData';

const THEME_KEY = 'portfolio_theme';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [profile] = useState<OwnerProfile>(() => DEFAULT_PROFILE);

  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);
  const [credentialOpen, setCredentialOpen] = useState(false);
  const [credentialTab, setCredentialTab] = useState<'resume' | 'certificate'>('resume');
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((title: string, message: string, isError = false) => {
    setToast({ title, message, isError });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const handleOpenCredentials = useCallback((tab: 'resume' | 'certificate') => {
    setCredentialTab(tab);
    setCredentialOpen(true);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  return (
    <div
      data-theme={theme}
      className="min-h-screen bg-[#F5F4F0] text-[#0C0D10] dark:bg-[#060608] dark:text-[#F4F4F6] transition-colors duration-200"
    >
      <Navbar brandName={profile.name} monogram={profile.monogram} />

      <main>
        <SpatialShowcase
          profile={profile}
          projects={PORTFOLIO_PROJECTS}
          theme={theme}
          onToggleTheme={setTheme}
          onSelectProject={setActiveProject}
        />

        <SelectedWorks
          projects={PORTFOLIO_PROJECTS}
          onSelectProject={setActiveProject}
        />

        <StatsCarouselSection />

        <PracticeSection profile={profile} theme={theme} />
      </main>

      <ContactSection
        profile={profile}
        onToast={showToast}
        onOpenCredentials={handleOpenCredentials}
      />

      <ProjectModal
        project={activeProject}
        projects={PORTFOLIO_PROJECTS}
        onClose={() => setActiveProject(null)}
        onNavigate={setActiveProject}
      />

      <CredentialModal
        open={credentialOpen}
        tab={credentialTab}
        profile={profile}
        onTabChange={setCredentialTab}
        onClose={() => setCredentialOpen(false)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
