export interface NavLinkItem {
  label: string;
  href: string;
  num: string;
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  price: string;
  description: string;
  badge: string;
  lessons: string;
  duration: string;
  rating: string;
  image: string;
}

export interface FeatureItem {
  variant: 'chat' | 'clock' | 'blocks' | 'chart';
  tag: string;
  title: string;
  text: string;
}

export interface CategoryItem {
  variant: 'burst' | 'asterisk' | 'orbit' | 'sun';
  title: string;
  skills: string;
}

export interface InstructorItem {
  id: string;
  tag: string;
  name: string;
  role: string;
  photo: string;
}

export interface ArticleItem {
  id: string;
  slug: string;
  category: string;
  readingTime: string;
  title: string;
  excerpt: string;
  action: string;
  image: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PartnerLogoItem {
  name: string;
  logoUrl: string;
  fontWeight: number;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', href: '#top', num: '{ 01 }' },
  { label: 'About', href: '#why', num: '{ 02 }' },
  { label: 'Courses', href: '#featured', num: '{ 03 }' },
  { label: 'Blog', href: '#resources', num: '{ 04 }' },
  { label: 'Contact', href: '#newsletter', num: '{ 05 }' },
];

export const HERO_DATA = {
  eyebrow: 'Your future, your way',
  headlinePrimary: 'India’s first',
  headlineAccent: 'personalized practicing platform',
  primaryCta: 'Explore Courses',
  secondaryCta: 'How It Works',
  description:
    'Learn in-demand skills, explore new possibilities, and turn your ambitions into real-world achievements with RankUp. Your next opportunity starts with what you learn today.',
  photoUrl:
    'https://framerusercontent.com/images/QG7c5ASqRlyvDSv7YPkF86Uf3UE.jpg?width=2000&height=1333',
  openHighlight: {
    badge: '01',
    title: 'Self-Paced Learning',
    subtitle: 'Learn at your own pace. Grow at your own speed.',
    chipLabel: 'Expert-led',
    avatars: [
      'https://framerusercontent.com/images/t4lLpMhfr6G9lB0jRfuq6NXJLJA.jpg?width=1200&height=1200',
      'https://framerusercontent.com/images/wHEFUGSsI6sNIKJGlRhQrcUIoM.jpg?width=1200&height=1200',
      'https://framerusercontent.com/images/9QB4mLUruYLqxnWzTG8EPA2irK0.jpg?width=1200&height=1200',
      'https://framerusercontent.com/images/t4lLpMhfr6G9lB0jRfuq6NXJLJA.jpg?width=1200&height=1200',
    ],
  },
  statHighlights: [
    { badge: '02', value: 10, suffix: 'K+', label: 'Active Learners*' },
    { badge: '03', value: 250, suffix: '+', label: 'Expert-Led Courses*' },
    { badge: '04', value: 95, suffix: '%', label: 'Learner Satisfaction*' },
  ],
};

export const TRUSTED_BY_DATA = {
  title: 'Learning that moves you forward.',
  subtitle:
    'Join a growing community of curious minds, ambitious professionals, and lifelong learners.',
  logos: [
    { name: 'JEE Main', logoUrl: '/exam-logos/nta-gov.png', fontWeight: 600 },
    { name: 'JEE Advanced', logoUrl: '/exam-logos/jee-advanced-emblem.png', fontWeight: 700 },
    { name: 'NEET', logoUrl: '/exam-logos/neet-nmc.png', fontWeight: 600 },
    { name: 'AP EAPCET', logoUrl: '/exam-logos/ap-eapcet-clean.png', fontWeight: 600 },
    { name: 'TG EAPCET', logoUrl: '/exam-logos/tg-eapcet-clean.png', fontWeight: 600 },
    { name: 'SSC CGL', logoUrl: '/exam-logos/ssc-cgl.png', fontWeight: 600 },
    { name: 'MHT CET', logoUrl: '/exam-logos/mht-cet.png', fontWeight: 600 },
    { name: 'NDA', logoUrl: '/exam-logos/nda.svg', fontWeight: 700 },
    { name: 'KCET', logoUrl: '/exam-logos/kea-official.png', fontWeight: 600 },
    { name: 'WBJEE', logoUrl: '/exam-logos/wbjee.svg', fontWeight: 600 },
    { name: 'VITEEE', logoUrl: '/exam-logos/viteee.svg', fontWeight: 700 },
    { name: 'AIT', logoUrl: '/exam-logos/ait.svg', fontWeight: 600 },
    { name: 'BITSAT', logoUrl: '/exam-logos/bitsat.svg', fontWeight: 700 },
  ] as PartnerLogoItem[],
};

export const WHY_LEROVA_DATA = {
  sectionLabel: 'The RankUp difference',
  leadHeading: 'More Than Learning. A Step Toward Your Future. ',
  mutedHeading:
    'Great learning should fit your life, support your goals, and help you make meaningful progress. RankUp brings everything together in one place.',
  ctaLabel: 'Learn more',
  features: [
    {
      variant: 'chat',
      tag: '{ mentors }',
      title: 'Learn From Industry Experts',
      text: 'Gain practical insights from experienced professionals who understand the skills that matter in the real world.',
    },
    {
      variant: 'clock',
      tag: '{ flexible }',
      title: 'Learn on Your Schedule',
      text: 'Fit learning into your day with flexible lessons designed to work around your life and commitments.',
    },
    {
      variant: 'blocks',
      tag: '{ practical }',
      title: 'Focus on Practical Skills',
      text: 'Explore hands-on projects, useful techniques, and knowledge you can apply beyond the classroom.',
    },
    {
      variant: 'chart',
      tag: '{ progress }',
      title: 'Make Progress That Matters',
      text: 'Build confidence, track your learning journey, and keep moving toward your personal and professional goals.',
    },
  ] as FeatureItem[],
};

export const CATEGORIES_DATA = {
  eyebrow: 'Find your direction',
  leadHeading: 'Discover What You Can Become. ',
  mutedHeading:
    'From creative thinking to technical expertise, explore learning paths that match your interests and ambitions.',
  items: [
    {
      variant: 'burst',
      title: 'Design & Creativity',
      skills: 'UI/UX, Graphic Design, Branding',
    },
    {
      variant: 'asterisk',
      title: 'Business & Marketing',
      skills: 'Digital Marketing, Strategy, Sales',
    },
    {
      variant: 'orbit',
      title: 'Technology & Development',
      skills: 'Web Development, Programming, AI',
    },
    {
      variant: 'sun',
      title: 'Data & Analytics',
      skills: 'Data Analysis, Visualization, Insights',
    },
  ] as CategoryItem[],
  pillLabel: 'Explore Category',
};

export const FEATURED_COURSES_DATA = {
  eyebrow: 'Handpicked for you',
  heading: 'Skills Worth Investing In.',
  subtitle:
    'Discover thoughtfully designed courses that help you move from curiosity to capability.',
  ctaLabel: 'View All Courses',
  courses: [
    {
      id: 'm1WdsvVBg',
      slug: 'ui-ux-design-from-zero-to-pro',
      title: 'UI/UX Design: From Zero to Pro',
      category: 'Design & Creativity',
      price: '$49',
      description:
        'Learn user research, wireframing, prototyping, and interface design.',
      badge: 'Bestseller',
      lessons: '12 Lessons',
      duration: '4.5 Hours',
      rating: '4.9',
      image:
        'https://framerusercontent.com/images/jCGAnjckMzXEX5eS1qslNRxHg.jpg?width=1200&height=1500',
    },
    {
      id: 'WjivrljEn',
      slug: 'digital-marketing-essentials',
      title: 'Digital Marketing Essentials',
      category: 'Business & Marketing',
      price: '$39',
      description:
        'Understand content strategy, SEO, social media, and campaign planning.',
      badge: 'Popular',
      lessons: '16 Lessons',
      duration: '6 Hours',
      rating: '4.8',
      image:
        'https://framerusercontent.com/images/dbsN6acjxIOv9FTSgo9nWBB5lbc.jpg?width=1200&height=1800',
    },
    {
      id: 'vgrkDVdis',
      slug: 'modern-web-development',
      title: 'Modern Web Development',
      category: 'Technology & Development',
      price: '$59',
      description:
        'Build responsive websites and understand the fundamentals of the modern web.',
      badge: 'New',
      lessons: '20 Lessons',
      duration: '8 Hours',
      rating: '4.9',
      image:
        'https://framerusercontent.com/images/4FwsuQAbI6VdsMd0pGUEhSWnA.jpg?width=1200&height=1800',
    },
    {
      id: 'kcW63fioa',
      slug: 'brand-identity-visual-design',
      title: 'Brand Identity & Visual Design',
      category: 'Design & Creativity',
      price: '$45',
      description:
        'Shape a brand from idea to identity with colour, type, and visual systems.',
      badge: "Editor's Pick",
      lessons: '14 Lessons',
      duration: '5 Hours',
      rating: '4.7',
      image:
        'https://framerusercontent.com/images/6OMOpv9V4en9z3Ftot4fQRXNs.jpg?width=1200&height=1800',
    },
    {
      id: 'HEc_b6tKx',
      slug: 'data-analytics-for-beginners',
      title: 'Data Analytics for Beginners',
      category: 'Data & Analytics',
      price: '$49',
      description:
        'Turn raw numbers into clear charts, insights, and better decisions.',
      badge: 'Popular',
      lessons: '15 Lessons',
      duration: '5.5 Hours',
      rating: '4.8',
      image:
        'https://framerusercontent.com/images/PclgnW6yv5vlDHbfe8nJpRyjrrU.jpg?width=1200&height=1800',
    },
    {
      id: 'womUvaxzY',
      slug: 'ai-tools-for-everyday-productivity',
      title: 'AI Tools for Everyday Productivity',
      category: 'Technology & Development',
      price: '$35',
      description:
        'Use AI assistants to plan, write, research, and get more done.',
      badge: 'New',
      lessons: '10 Lessons',
      duration: '3.5 Hours',
      rating: '4.7',
      image:
        'https://framerusercontent.com/images/M7GF0E0281WTpC7iYuqrHaDDJwM.jpg?width=1200&height=1600',
    },
  ] as CourseItem[],
};

export const HOW_IT_WORKS_DATA = {
  heading: 'Three Simple Steps. A World of Possibilities.',
  closingQuote:
    'Start small, stay consistent, and turn every lesson into progress.',
  step1: {
    tag: '{ step 01 }',
    title: 'Choose Your Path',
    text: 'Find courses that align with your interests, goals, and the skills you want to develop.',
    mockTitle: 'Pick a learning path',
    options: ['Design & Creativity', 'Business & Marketing', 'Technology'],
    mockCta: 'Start Path',
  },
  step2: {
    tag: '{ step 02 }',
    title: 'Learn at Your Pace',
    text: 'Follow expert-led lessons, practice new concepts, and make learning part of your routine.',
    lessons: [
      {
        title: 'User Research',
        meta: 'Lesson 3 · Completed',
        status: '✓',
        active: false,
      },
      {
        title: 'Wireframes',
        meta: 'Lesson 4 · 12 min left',
        status: '68%',
        active: true,
      },
      {
        title: 'User Flows',
        meta: 'Lesson 5 · Up next',
        status: '—',
        active: false,
      },
    ],
  },
  step3: {
    tag: '{ step 03 }',
    title: 'Put Skills Into Action',
    text: 'Apply what you learn to projects, your career, and the opportunities ahead.',
    mockTitle: 'Final project',
    photoUrl:
      'https://framerusercontent.com/images/8jjKKucjEJ4JcA2HIZtTbTi5LEs.jpg?width=1200&height=1200',
    statusTitle: 'Portfolio piece published',
    statusSub: 'Shared with 3 reviewers',
  },
};

export const EXPERIENCE_DATA = {
  sectionLabel: 'Built around you',
  wordmark: 'RankUp',
  lessonPhotoUrl:
    'https://framerusercontent.com/images/vYayXT21SByPrtaDjQdlK6jvFoU.jpg?width=1200&height=1798',
  lessonBadge: 'Lesson 4 of 12',
  progressTag: '{ your progress }',
  progressCourse: 'UI/UX Design: From Zero to Pro',
  progressValue: 68,
  continueLabel: 'Continue',
  benefits: [
    'Flexible, self-paced learning',
    'Practical lessons and exercises',
    'Progress tracking and milestones',
    'A growing library of learning resources',
  ],
  leadHeading: 'Your Goals. Your Pace. Your Progress. ',
  mutedHeading:
    'Learning works best when it feels personal. Create your own routine, revisit lessons whenever you need, and keep building confidence one step at a time.',
  ctaLabel: 'Start Your Learning Journey',
};

export const INSTRUCTORS_DATA = {
  sectionLabel: 'Learn from the best',
  leadHeading: 'Experience Meets Passion for Teaching. ',
  mutedHeading:
    'Learn from professionals who bring real-world experience, thoughtful guidance, and a passion for helping others grow.',
  ctaLabel: 'Meet All Instructors',
  instructors: [
    {
      id: 'HcuR9sHfZ',
      tag: '{ instructor }',
      name: 'Olivia Bennett',
      role: 'Product Design Mentor',
      photo:
        'https://framerusercontent.com/images/AbmhCstJDuQwBa5cD4fugrfpq4.jpg?width=1200&height=1500',
    },
    {
      id: 'mPD43s0DY',
      tag: '{ instructor }',
      name: 'Daniel Carter',
      role: 'Marketing Strategist',
      photo:
        'https://framerusercontent.com/images/SSVse3QhGxeywHPceDtRffNqZY.jpg?width=1200&height=1800',
    },
    {
      id: 'V3zA9Z1fT',
      tag: '{ instructor }',
      name: 'Ethan Brooks',
      role: 'Software Developer',
      photo:
        'https://framerusercontent.com/images/qXK7caowzD5pxvDl35z1NyWCgDE.jpg?width=1200&height=1800',
    },
    {
      id: 'vsAvaswg4',
      tag: '{ instructor }',
      name: 'Sophia Mitchell',
      role: 'Data Analytics Educator',
      photo:
        'https://framerusercontent.com/images/ohF4CZliflFs1vjmKQMPE98.jpg?width=1200&height=1800',
    },
  ] as InstructorItem[],
};

export const TESTIMONIAL_DATA = {
  eyebrow: 'Stories of growth',
  heading: 'Small Steps. Big Transformations.',
  subtitle:
    'Every learning journey is different. The right knowledge can help you discover new strengths and move forward with confidence.',
  quote: '“RankUp helped me turn my curiosity into real skills.”',
  body: 'The learning experience made complex topics feel more approachable. I could practice at my own pace and apply what I learned to my work.',
  author: 'Emily Parker',
  role: 'UX Designer · Sample testimonial',
  photoUrl:
    'https://framerusercontent.com/images/FzrkdnMRXJujRh9u2QwgHENrnHI.jpg?width=1200&height=1200',
  ctaLabel: 'Discover More Stories',
};

export const RESOURCES_DATA = {
  eyebrow: 'Ideas that inspire',
  leadHeading: 'Fresh Perspectives for Your Next Step. ',
  mutedHeading:
    'Explore practical advice, thoughtful insights, and useful resources to keep your curiosity alive.',
  ctaLabel: 'Explore All Articles',
  articles: [
    {
      id: 'tizI25s8b',
      slug: 'how-to-build-a-learning-habit-that-lasts',
      category: 'Learning Tips',
      readingTime: '6 min read',
      title: 'How to Build a Learning Habit That Lasts',
      excerpt:
        'Create a realistic routine and make consistent progress without feeling overwhelmed.',
      action: 'Read Article',
      image:
        'https://framerusercontent.com/images/AuNMTxFb2gdYMgzE5W1TQXHnLs4.jpg?width=2000&height=1333',
    },
    {
      id: 'RO4yQ_p9L',
      slug: 'the-skills-that-help-creative-careers-grow',
      category: 'Career Growth',
      readingTime: '5 min read',
      title: 'The Skills That Help Creative Careers Grow',
      excerpt:
        'Explore ways to develop your creative thinking and strengthen your professional toolkit.',
      action: 'Read Article',
      image:
        'https://framerusercontent.com/images/NaGMKeql8FnolnikdR35FIRdg.jpg?width=2000&height=1333',
    },
    {
      id: 'yeBE0bmcK',
      slug: 'a-beginners-guide-to-learning-web-development',
      category: 'Technology',
      readingTime: '8 min read',
      title: 'A Beginner’s Guide to Learning Web Development',
      excerpt:
        'Understand the fundamentals and discover a practical starting point for your journey.',
      action: 'Read Article',
      image:
        'https://framerusercontent.com/images/C1KpNH6IWsrXJkqpcGfPeLfsb8.jpg?width=2000&height=1333',
    },
  ] as ArticleItem[],
};

export const FAQ_DATA = {
  heading: 'Everything You Need to Know.',
  subtitle: 'Find answers to common questions about learning with RankUp.',
  items: [
    {
      id: 'kkYA6djGS',
      question: 'What is RankUp?',
      answer:
        'RankUp is a modern learning platform concept designed to help learners explore courses, develop practical skills, and grow at their own pace.',
    },
    {
      id: 'Pe8YSPIFP',
      question: 'Who are the courses designed for?',
      answer:
        'Courses are designed for curious beginners, students, and professionals who want to build practical skills. Each course lists its level so you can choose one that fits.',
    },
    {
      id: 'peFnmPkJE',
      question: 'Can I learn at my own pace?',
      answer:
        'Yes. Lessons are self-paced, so you can start, pause, and return whenever it suits your schedule.',
    },
    {
      id: 'YpnmbxY8f',
      question: 'Do I need previous experience?',
      answer:
        'Most courses start from the fundamentals and need no previous experience. Intermediate and advanced courses list what you should know before starting.',
    },
    {
      id: 'ewrJ_rkL0',
      question: 'Will I receive a certificate?',
      answer:
        'Certificate details depend on the course. Check the course page for what is included before you enrol.',
    },
    {
      id: 'Fs4QDWe4q',
      question: 'How do I get started?',
      answer:
        'Browse the course library, choose a course that matches your goals, and enrol. You can begin the first lesson right away.',
    },
  ] as FaqItem[],
};

export const CLOSING_CTA_DATA = {
  eyebrow: 'Your next chapter',
  title: 'Your Future Won’t Build Itself.',
  text: 'Take the first step toward something greater. Learn new skills, explore fresh ideas, and make your next move with RankUp.',
  buttonLabel: 'Start Learning Today',
};

export const NEWSLETTER_DATA = {
  title: 'A Little Inspiration for Your Inbox.',
  text: 'Get learning tips, fresh resources, and ideas to help you keep growing.',
  placeholder: 'Enter your email address',
  buttonLabel: 'Subscribe',
  disclaimer:
    'By subscribing, you agree to receive updates from RankUp. You can unsubscribe at any time.',
};

export const FOOTER_DATA = {
  tagline: 'A better way to learn, grow, and prepare for what’s next.',
  followHeading: 'Follow us',
  exploreColumn: {
    heading: 'Explore',
    links: [
      { label: 'Home', href: '#top' },
      { label: 'About Us', href: '#why' },
      { label: 'All Courses', href: '#featured' },
      { label: 'Our Instructors', href: '#instructors' },
    ],
  },
  resourcesColumn: {
    heading: 'Resources',
    links: [
      { label: 'Blog', href: '#resources' },
      { label: 'FAQs', href: '#faq' },
      { label: 'Contact', href: '#newsletter' },
      { label: 'Help Center', href: '#faq' },
    ],
  },
  followColumn: {
    heading: 'Follow Us',
    links: [
      { label: 'Instagram', href: 'https://www.instagram.com/' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
      { label: 'YouTube', href: 'https://www.youtube.com/' },
    ],
  },
  copyright: '© 2026 RankUp. All rights reserved.',
  previewNote:
    'Figures, prices, names and testimonials on this site are sample content for the template preview.',
};
