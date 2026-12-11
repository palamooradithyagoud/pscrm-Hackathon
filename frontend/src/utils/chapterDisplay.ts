import { ChapterNode } from '../api/practiceApi';

const CHAPTER_DISPLAY_OVERRIDES: Record<string, string> = {
  'Moving charges and': 'Moving Charges & Magnetism',
  'Class 12 Physics Chapter 3': 'Semiconductor Electronics',
  'Class 11 Physics Chapter 13': 'Photoelectric Effect',
  'Class 11 Physics Chapter 2': 'Electrostatics & Thermal Radiation',
  'Class 11 Physics Gravitation': 'Gravitation (Class 11)',
  'Class 11 Physics': 'Physics Basics & Kinematics',
  'Class 11/12 Physics Alternating Current': 'Alternating Current (Misc)',
  'E-M waves': 'Electromagnetic Waves (Part I)',
  'EM wave': 'Electromagnetic Waves',
  'Kinetic theory of gasses': 'Kinetic Theory of Gases (Set II)',
  'Modern physics': 'Modern Physics (Set II)',
  'Unit and dimension': 'Units & Dimensions',
  'Error analysis': 'Error Analysis',
  'Thermal properties of matter': 'Thermal Properties of Matter',
  'Mechanical properties of matter': 'Mechanical Properties of Solids',
  'Electronic device': 'Electronic Devices',
  'Class 11 Chemistry Chapter 8': 'Redox Reactions & Borax Test',
  'Class 11 Chemistry Chapter 9': 'Coordination Compounds (Set II)',
  'Class 11/12 Chemistry': 'Chemistry Foundations',
  'Chapter 1: Some Basic Concepts in Chemistry': 'Some Basic Concepts in Chemistry',
  Halogen: 'Haloalkanes & Haloarenes',
  'Periodic table': 'Periodic Table & Periodicity',
  'd and f Block Elements': 'd and f-Block Elements',
  'P-block VA, VIA, VIIA elements': 'p-Block Elements (Groups 15–17)',
  'Continuity and differentiability': 'Continuity & Differentiability',
  'Application of derivatives': 'Application of Derivatives',
  'Indefinite integration': 'Indefinite Integration',
  'Differential equation': 'Differential Equations',
  'Inverse Trigonometric functions': 'Inverse Trigonometric Functions',
  'Logarithm and its applications': 'Logarithms & Applications',
  'Matrix and determinants': 'Matrices & Determinants',
  'Properties of triangle': 'Properties of Triangles',
  Relation: 'Relations & Functions Basics',
};

export function formatChapterTitle(rawChapter: string, chapterNode?: ChapterNode): string {
  const override = CHAPTER_DISPLAY_OVERRIDES[rawChapter];
  if (override) return override;

  const trimmed = rawChapter.trim();
  if ((trimmed === 'Physics' || trimmed === 'Chemistry') && chapterNode?.topics?.length) {
    return `${trimmed}: ${chapterNode.topics[0].topic}`;
  }
  return trimmed;
}
