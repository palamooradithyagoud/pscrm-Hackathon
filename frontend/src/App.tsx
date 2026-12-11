import { useState } from 'react';
import { CategoriesSection } from './components/sections/CategoriesSection';
import { CoursesSection } from './components/sections/CoursesSection';
import { ClosingCtaSection, NewsletterSection } from './components/sections/CtaAndNewsletter';
import { ExperienceSection } from './components/sections/ExperienceSection';
import { FaqSection } from './components/sections/FaqSection';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { HowItWorksSection } from './components/sections/HowItWorksSection';
import { InstructorsSection } from './components/sections/InstructorsSection';
import { Navbar } from './components/layout/Navbar';
import { PreviewModal } from './components/ui/PreviewModal';
import { ResourcesSection } from './components/sections/ResourcesSection';
import { TestimonialsSection } from './components/sections/TestimonialsSection';
import { WhySection } from './components/sections/WhySection';
import { ArticleItem, CourseItem } from './data/rankupData';

export function App() {
  const [preview, setPreview] = useState<
    | { kind: 'course'; item: CourseItem }
    | { kind: 'article'; item: ArticleItem }
    | null
  >(null);

  return (
    <div className="page-shell">
      <Navbar />

      <main className="page-column">
        <HeroSection />
        <WhySection />
        <CategoriesSection />
        <CoursesSection onSelectCourse={(item) => setPreview({ kind: 'course', item })} />
        <HowItWorksSection />
        <ExperienceSection />
        <InstructorsSection />
        <TestimonialsSection />
        <ResourcesSection onSelectArticle={(item) => setPreview({ kind: 'article', item })} />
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
