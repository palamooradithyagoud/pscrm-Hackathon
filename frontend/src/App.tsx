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
import { AuthUser, clearAuthSession, fetchCurrentUser, getStoredAuthUser } from './api/authApi';
import { AiDoubtPage } from './pages/AiDoubtPage';
import { FlashCardsPage } from './pages/FlashCardsPage';
import { FriendMockPage } from './pages/FriendMockPage';
import { GetStartedPage } from './pages/GetStartedPage';
import { JeeMainPage } from './pages/JeeMainPage';
import { LearnPage } from './pages/LearnPage';
import { LoginPage } from './pages/LoginPage';
import { MockTestPage } from './pages/MockTestPage';
import { RoadmapsPage } from './pages/RoadmapsPage';

const GET_STARTED_PATH = '/get-started';
const LOGIN_PATH = '/login';
const FRIEND_MOCK_PATH = '/friend-mock';
const JEE_MAIN_PATH = '/jee-main';
const DOUBTS_PATH = '/doubts';
const AI_PATH = '/ai';
const FLASH_CARDS_PATH = '/flash-cards';
const LEARN_PATH = '/learn';
const MOCK_PATH = '/mock';
const ROADMAPS_PATH = '/roadmaps';
const DEFAULT_TITLE = 'RankUp — India’s First Personalized Practicing Platform';

const normalizePath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

const readInviteParam = (): string | null => {
  try {
    return new URLSearchParams(window.location.search).get('invite');
  } catch {
    return null;
  }
};

export function App() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuthUser());
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(() => readInviteParam());
  const [postLoginPath, setPostLoginPath] = useState<string>(() =>
    readInviteParam() ? FRIEND_MOCK_PATH : GET_STARTED_PATH,
  );
  const [preview, setPreview] = useState<{ kind: 'course'; item: CourseItem } | null>(null);

  useEffect(() => {
    void fetchCurrentUser().then((user) => {
      if (user) setAuthUser(user);
    });
  }, []);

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
    } else if (path === LOGIN_PATH) {
      document.title = 'Sign In — RankUp';
    } else if (path === FRIEND_MOCK_PATH) {
      document.title = 'Friend Mock — RankUp';
    } else if (path === JEE_MAIN_PATH) {
      document.title = 'JEE Main — RankUp';
    } else if (path === DOUBTS_PATH) {
      document.title = 'Doubt Queue — RankUp';
    } else if (path === AI_PATH) {
      document.title = 'Rankiee — RankUp';
    } else if (path === FLASH_CARDS_PATH) {
      document.title = 'Flash Cards — RankUp';
    } else if (path === LEARN_PATH) {
      document.title = 'Learn — JEE Main Lessons — RankUp';
    } else if (path === MOCK_PATH) {
      document.title = 'Mock Tests — RankUp';
    } else if (path === ROADMAPS_PATH) {
      document.title = 'Roadmaps — RankUp';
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

  const handleGetStartedClick = useCallback(() => {
    if (authUser) {
      navigateTo(GET_STARTED_PATH);
      return;
    }
    setPostLoginPath(GET_STARTED_PATH);
    navigateTo(LOGIN_PATH);
  }, [authUser, navigateTo]);

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setAuthUser(null);
    setPendingInviteToken(null);
    navigateTo('/');
  }, [navigateTo]);

  if (path === LOGIN_PATH || ((path === GET_STARTED_PATH || path === FRIEND_MOCK_PATH) && !authUser)) {
    return (
      <LoginPage
        pendingInviteNotice={Boolean(pendingInviteToken)}
        onBack={() => navigateTo('/')}
        onSuccess={(user) => {
          setAuthUser(user);
          navigateTo(pendingInviteToken ? FRIEND_MOCK_PATH : postLoginPath);
        }}
      />
    );
  }

  if (path === FRIEND_MOCK_PATH && authUser) {
    return (
      <FriendMockPage
        user={authUser}
        initialInviteToken={pendingInviteToken}
        onConsumeInviteToken={() => {
          setPendingInviteToken(null);
          if (window.location.search) {
            window.history.replaceState({}, '', FRIEND_MOCK_PATH);
          }
        }}
        onBack={() => navigateTo(GET_STARTED_PATH)}
      />
    );
  }

  if (path === GET_STARTED_PATH) {
    return (
      <GetStartedPage
        onOpenJeeMain={() => navigateTo(JEE_MAIN_PATH)}
        onOpenDoubts={() => navigateTo(DOUBTS_PATH)}
        onOpenAi={() => navigateTo(AI_PATH)}
        onOpenFlashCards={() => navigateTo(FLASH_CARDS_PATH)}
        onOpenLearn={() => navigateTo(LEARN_PATH)}
        onOpenMock={() => navigateTo(MOCK_PATH)}
        onOpenRoadmaps={() => navigateTo(ROADMAPS_PATH)}
        onOpenFriendMock={() => navigateTo(FRIEND_MOCK_PATH)}
        onLogout={handleLogout}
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

  if (path === LEARN_PATH) {
    return <LearnPage onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  if (path === JEE_MAIN_PATH) {
    return <JeeMainPage initialTab="practice" onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  if (path === DOUBTS_PATH) {
    return <JeeMainPage initialTab="doubts" onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  if (path === MOCK_PATH) {
    return <MockTestPage onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  if (path === ROADMAPS_PATH) {
    return <RoadmapsPage onBack={() => navigateTo(GET_STARTED_PATH)} />;
  }

  return (
    <div className="page-shell">
      <Navbar onGetStarted={handleGetStartedClick} />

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
