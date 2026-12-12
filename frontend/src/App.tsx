import { useCallback, useEffect, useState } from 'react';
import { CategoriesSection } from './components/sections/CategoriesSection';
import { CoursesSection } from './components/sections/CoursesSection';
import { ClosingCtaSection, NewsletterSection } from './components/sections/CtaAndNewsletter';
import { ExperienceSection } from './components/sections/ExperienceSection';
import { FaqSection } from './components/sections/FaqSection';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { HowItWorksSection } from './components/sections/HowItWorksSection';
import { Navbar } from './components/layout/Navbar';
import { PreviewModal } from './components/ui/PreviewModal';
import { TestimonialsSection } from './components/sections/TestimonialsSection';
import { WhySection } from './components/sections/WhySection';
import { CourseItem } from './data/rankupData';
import { AiDoubtPage } from './pages/AiDoubtPage';
import { FlashCardsPage } from './pages/FlashCardsPage';
import { GetStartedPage } from './pages/GetStartedPage';
import { JeeMainPage } from './pages/JeeMainPage';

const GET_STARTED_PATH = '/get-started';
const JEE_MAIN_PATH = '/jee-main';
const DOUBTS_PATH = '/doubts';
const AI_PATH = '/ai';
const FLASH_CARDS_PATH = '/flash-cards';
const DEFAULT_TITLE = 'RankUp — India’s First Personalized Practicing Platform';

const normalizePath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

export function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  const [preview, setPreview] = useState<{ kind: 'course'; item: CourseItem } | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setPreview(null);
      setPath(normalizePath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (path === GET_STARTED_PATH) {
      document.title = 'Get Started — RankUp';
    } else if (path === JEE_MAIN_PATH) {
      document.title = 'JEE Main — RankUp';
    } else if (path === DOUBTS_PATH) {
      document.title = 'Doubt Queue — RankUp';
    } else if (path === AI_PATH) {
      document.title = 'Rankiee — RankUp';
    } else if (path === FLASH_CARDS_PATH) {
      document.title = 'Flash Cards — RankUp';
    } else {
      document.title = DEFAULT_TITLE;
    }
  }, [path]);

  const navigateTo = useCallback((nextPath: string) => {
    const normalized = normalizePath(nextPath);
    if (normalized !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', normalized);
    }
    setPreview(null);
    setPath(normalized);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  if (path === GET_STARTED_PATH) {
    return (
      <GetStartedPage
        onOpenJeeMain={() => navigateTo(JEE_MAIN_PATH)}
        onOpenDoubts={() => navigateTo(DOUBTS_PATH)}
        onOpenAi={() => navigateTo(AI_PATH)}
        onOpenFlashCards={() => navigateTo(FLASH_CARDS_PATH)}
      />
    );
  }

  if (path === AI_PATH) {
    return (
      <AiDoubtPage
        onBack={() => navigateTo(GET_STARTED_PATH)}
        onOpenPyqBank={() => navigateTo(JEE_MAIN_PATH)}
      />
    );
  }

  if (path === FLASH_CARDS_PATH) {
    return (
      <FlashCardsPage
        onBack={() => navigateTo(GET_STARTED_PATH)}
        onPracticeJee={() => navigateTo(JEE_MAIN_PATH)}
      />
    );
  }

  if (path === JEE_MAIN_PATH) {
    return <JeeMainPage initialTab="practice" onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  if (path === DOUBTS_PATH) {
    return <JeeMainPage initialTab="doubts" onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  return (
    <div className="page-shell">
      <Navbar onGetStarted={() => navigateTo(GET_STARTED_PATH)} />

      <main className="page-column">
        <HeroSection />
        <WhySection />
        <CategoriesSection />
        <CoursesSection onSelectCourse={(item) => setPreview({ kind: 'course', item })} />
        <HowItWorksSection />
        <ExperienceSection />
        <TestimonialsSection />
        <FaqSection />
        <ClosingCtaSection />
        <NewsletterSection />
      </main>

      <Footer />

      <PreviewModal payload={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

export default App;
