export type RoadmapSubject = 'Physics' | 'Chemistry' | 'Mathematics';
export type ClassLevel = '11th' | '12th';

export interface SubtopicBar {
  label: string;
  tag: 'Concept' | 'Formula' | 'PYQ Focus' | 'Numerical';
}

export interface SubtopicItem {
  id: string;
  title: string;
  bars: SubtopicBar[];
}

export interface TopicNode {
  order: number;
  title: string;
  subtopics: SubtopicItem[];
}

export interface ChapterNode {
  id: string;
  order: number;
  title: string;
  checkpointAfter?: string;
  hasDetailedTopics?: boolean;
}

export interface SubjectRoadmap {
  subject: RoadmapSubject;
  tagline: string;
  chapters11: ChapterNode[];
  chapters12: ChapterNode[];
  firstChapterTopics: TopicNode[];
}

export const ROADMAPS_BY_SUBJECT: Record<RoadmapSubject, SubjectRoadmap> = {
  Physics: {
    subject: 'Physics',
    tagline: 'Priority-ordered JEE Physics syllabus from Foundations to Modern Physics',
    chapters11: [
      { id: 'phy-11-1', order: 1, title: 'Units and Measurements', hasDetailedTopics: true },
      { id: 'phy-11-2', order: 2, title: 'Motion in a Straight Line' },
      { id: 'phy-11-3', order: 3, title: 'Motion in a Plane', checkpointAfter: 'Checkpoint — Kinematics Mastery' },
      { id: 'phy-11-4', order: 4, title: 'Laws of Motion' },
      { id: 'phy-11-5', order: 5, title: 'Work, Energy and Power' },
      { id: 'phy-11-6', order: 6, title: 'System of Particles & Rotational Motion', checkpointAfter: 'Checkpoint — Classical Mechanics' },
      { id: 'phy-11-7', order: 7, title: 'Gravitation' },
      { id: 'phy-11-8', order: 8, title: 'Mechanical Properties of Solids & Fluids' },
      { id: 'phy-11-9', order: 9, title: 'Thermal Properties & Thermodynamics', checkpointAfter: 'Checkpoint — Thermal Physics' },
      { id: 'phy-11-10', order: 10, title: 'Kinetic Theory of Gases' },
      { id: 'phy-11-11', order: 11, title: 'Oscillations (SHM)' },
      { id: 'phy-11-12', order: 12, title: 'Waves' },
    ],
    chapters12: [
      { id: 'phy-12-1', order: 1, title: 'Electric Charges and Fields' },
      { id: 'phy-12-2', order: 2, title: 'Electrostatic Potential and Capacitance' },
      { id: 'phy-12-3', order: 3, title: 'Current Electricity', checkpointAfter: 'Checkpoint — Electrostatics & Circuits' },
      { id: 'phy-12-4', order: 4, title: 'Moving Charges and Magnetism' },
      { id: 'phy-12-5', order: 5, title: 'Magnetism and Matter' },
      { id: 'phy-12-6', order: 6, title: 'Electromagnetic Induction & AC', checkpointAfter: 'Checkpoint — Electromagnetism' },
      { id: 'phy-12-7', order: 7, title: 'Electromagnetic Waves' },
      { id: 'phy-12-8', order: 8, title: 'Ray Optics and Optical Instruments' },
      { id: 'phy-12-9', order: 9, title: 'Wave Optics', checkpointAfter: 'Checkpoint — Optics' },
      { id: 'phy-12-10', order: 10, title: 'Dual Nature of Radiation and Matter' },
      { id: 'phy-12-11', order: 11, title: 'Atoms and Nuclei' },
      { id: 'phy-12-12', order: 12, title: 'Semiconductor Electronics' },
    ],
    firstChapterTopics: [
      {
        order: 1,
        title: 'Units & Systems of Measurement',
        subtopics: [
          {
            id: 'p-1-1',
            title: 'Physical Quantities & Systems (CGS, FPS, MKS, SI)',
            bars: [
              { label: 'Fundamental vs Derived Quantities (Q = n·u)', tag: 'Concept' },
              { label: 'CGS ↔ SI Conversion Factors (Force, Energy, Viscosity)', tag: 'Formula' },
            ],
          },
          {
            id: 'p-1-2',
            title: '7 SI Base Units & Supplementary Units',
            bars: [
              { label: 'kg, m, s, A, K, mol, cd + Plane Angle (rad) & Solid Angle (sr)', tag: 'Concept' },
              { label: 'SI Prefixes (femto 10⁻¹⁵ to tera 10¹²) & Order of Magnitude', tag: 'Formula' },
            ],
          },
          {
            id: 'p-1-3',
            title: 'Practical Units of Length, Mass & Time',
            bars: [
              { label: 'Astronomical Unit (AU), Light Year (ly), Parsec & Fermi', tag: 'PYQ Focus' },
            ],
          },
        ],
      },
      {
        order: 2,
        title: 'Dimensions & Dimensional Formulae',
        subtopics: [
          {
            id: 'p-2-1',
            title: 'Dimensional Formulae of Mechanics & Gravitation',
            bars: [
              { label: 'Universal Gravitational Constant G [M⁻¹L³T⁻²] & Torque', tag: 'PYQ Focus' },
              { label: 'Coefficient of Viscosity η, Surface Tension & Stress/Modulus', tag: 'Formula' },
            ],
          },
          {
            id: 'p-2-2',
            title: 'Dimensions of Thermal & Electromagnetic Constants',
            bars: [
              { label: 'Planck Constant h, Boltzmann Constant k_B & Stefan Constant σ', tag: 'PYQ Focus' },
              { label: 'Permittivity ε₀, Permeability μ₀, Resistance R, L, C & RC/LC', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'p-2-3',
            title: 'Principle of Homogeneity',
            bars: [
              { label: 'Only same-dimension quantities can be added or equated', tag: 'Concept' },
              { label: 'Dimensionless arguments of sin, cos, exp & log functions', tag: 'PYQ Focus' },
            ],
          },
        ],
      },
      {
        order: 3,
        title: 'Applications & Limitations of Dimensional Analysis',
        subtopics: [
          {
            id: 'p-3-1',
            title: 'Checking Consistency & Finding Unknown Constants',
            bars: [
              { label: 'Van der Waals equation constants a, b & wave equation terms', tag: 'Numerical' },
            ],
          },
          {
            id: 'p-3-2',
            title: 'Deriving Relations & New Fundamental Base Systems',
            bars: [
              { label: 'Expressing [M], [L], [T] in terms of Force (F), Velocity (V), Time (T)', tag: 'PYQ Focus' },
              { label: 'Expressing quantities in terms of Energy (E), Momentum (P), h, c, G', tag: 'Numerical' },
            ],
          },
          {
            id: 'p-3-3',
            title: 'Unit Conversion (n₁u₁ = n₂u₂) & Limitations',
            bars: [
              { label: 'Cannot find dimensionless constants or >3 variable dependencies', tag: 'Concept' },
            ],
          },
        ],
      },
      {
        order: 4,
        title: 'Significant Figures & Rounding',
        subtopics: [
          {
            id: 'p-4-1',
            title: 'Rules for Counting Significant Figures',
            bars: [
              { label: 'Leading zeros, trailing zeros after decimal & scientific notation', tag: 'Concept' },
            ],
          },
          {
            id: 'p-4-2',
            title: 'Arithmetic Operations & Rounding Off',
            bars: [
              { label: 'Addition/Subtraction → least decimal places', tag: 'Formula' },
              { label: 'Multiplication/Division → least significant figures', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 5,
        title: 'Measurement Errors & Propagation',
        subtopics: [
          {
            id: 'p-5-1',
            title: 'Systematic, Random & Least Count Errors',
            bars: [
              { label: 'Accuracy vs Precision & Instrumental/Zero errors', tag: 'Concept' },
            ],
          },
          {
            id: 'p-5-2',
            title: 'Mean, Absolute, Relative & Percentage Error',
            bars: [
              { label: 'Δa_mean = Σ|a_i − a_mean|/n & Fractional Error Δa/a', tag: 'Formula' },
            ],
          },
          {
            id: 'p-5-3',
            title: 'Combination / Propagation of Errors',
            bars: [
              { label: 'Sum & Difference: ΔZ = ΔA + ΔB', tag: 'Formula' },
              { label: 'Powers & Products (Z = AᵃBᵇ/Cᶜ): ΔZ/Z = a(ΔA/A) + b(ΔB/B) + c(ΔC/C)', tag: 'PYQ Focus' },
              { label: 'Experiment Drills: Simple Pendulum (g), Ohm’s Law, Young’s Modulus', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 6,
        title: 'Measuring Instruments & Least Count',
        subtopics: [
          {
            id: 'p-6-1',
            title: 'Vernier Callipers',
            bars: [
              { label: 'Least Count: LC = 1 MSD − 1 VSD (e.g. N VSD = (N−1) MSD)', tag: 'PYQ Focus' },
              { label: 'Reading = MSR + (VSR × LC) − (± Zero Error)', tag: 'Numerical' },
            ],
          },
          {
            id: 'p-6-2',
            title: 'Screw Gauge (Micrometer) & Spherometer',
            bars: [
              { label: 'Pitch = Distance moved / Rotations; LC = Pitch / Circular Divisions', tag: 'PYQ Focus' },
              { label: 'Positive & Negative Zero Error Correction in Wire Diameter', tag: 'Numerical' },
            ],
          },
        ],
      },
    ],
  },

  Chemistry: {
    subject: 'Chemistry',
    tagline: 'Priority-ordered JEE Chemistry across Physical, Inorganic & Organic',
    chapters11: [
      { id: 'che-11-1', order: 1, title: 'Some Basic Concepts of Chemistry', hasDetailedTopics: true },
      { id: 'che-11-2', order: 2, title: 'Structure of Atom' },
      { id: 'che-11-3', order: 3, title: 'Classification of Elements & Periodicity', checkpointAfter: 'Checkpoint — Atomic & Periodic Core' },
      { id: 'che-11-4', order: 4, title: 'Chemical Bonding and Molecular Structure' },
      { id: 'che-11-5', order: 5, title: 'Chemical Thermodynamics' },
      { id: 'che-11-6', order: 6, title: 'Equilibrium (Chemical & Ionic)', checkpointAfter: 'Checkpoint — Physical Chemistry Core' },
      { id: 'che-11-7', order: 7, title: 'Redox Reactions' },
      { id: 'che-11-8', order: 8, title: 'Organic Chemistry: Basic Principles & GOC' },
      { id: 'che-11-9', order: 9, title: 'Hydrocarbons' },
    ],
    chapters12: [
      { id: 'che-12-1', order: 1, title: 'Solutions' },
      { id: 'che-12-2', order: 2, title: 'Electrochemistry' },
      { id: 'che-12-3', order: 3, title: 'Chemical Kinetics', checkpointAfter: 'Checkpoint — Physical Chemistry 12th' },
      { id: 'che-12-4', order: 4, title: 'd- and f-Block Elements' },
      { id: 'che-12-5', order: 5, title: 'Coordination Compounds', checkpointAfter: 'Checkpoint — Inorganic Mastery' },
      { id: 'che-12-6', order: 6, title: 'Haloalkanes and Haloarenes' },
      { id: 'che-12-7', order: 7, title: 'Alcohols, Phenols and Ethers' },
      { id: 'che-12-8', order: 8, title: 'Aldehydes, Ketones and Carboxylic Acids', checkpointAfter: 'Checkpoint — Carbonyls & Mechanisms' },
      { id: 'che-12-9', order: 9, title: 'Amines' },
      { id: 'che-12-10', order: 10, title: 'Biomolecules' },
    ],
    firstChapterTopics: [
      {
        order: 1,
        title: 'Matter & Dalton’s Atomic Theory',
        subtopics: [
          {
            id: 'c-1-1',
            title: 'Classification & Physical Properties of Matter',
            bars: [
              { label: 'Pure Substances (Elements, Compounds) vs Homogeneous/Heterogeneous Mixtures', tag: 'Concept' },
            ],
          },
          {
            id: 'c-1-2',
            title: 'Dalton’s Atomic Theory Postulates',
            bars: [
              { label: 'Indivisible atoms, fixed whole-number ratios & modern modifications', tag: 'Concept' },
            ],
          },
        ],
      },
      {
        order: 2,
        title: 'Laws of Chemical Combination',
        subtopics: [
          {
            id: 'c-2-1',
            title: 'Conservation of Mass & Definite Proportions',
            bars: [
              { label: 'Total mass of reactants = products; fixed mass ratio in pure compound', tag: 'Concept' },
            ],
          },
          {
            id: 'c-2-2',
            title: 'Multiple Proportions, Gay-Lussac’s & Avogadro’s Law',
            bars: [
              { label: 'Simple whole-number mass ratios (CO vs CO₂) & gaseous volume ratios', tag: 'PYQ Focus' },
            ],
          },
        ],
      },
      {
        order: 3,
        title: 'Atomic, Molecular & Equivalent Mass',
        subtopics: [
          {
            id: 'c-3-1',
            title: 'Unified Atomic Mass (amu / u) & Isotopic Abundance',
            bars: [
              { label: '1 amu = 1/12 mass of ¹²C atom = 1.66 × 10⁻²⁴ g', tag: 'Formula' },
              { label: 'M_avg = Σ(% abundance × M_i) / 100', tag: 'Numerical' },
            ],
          },
          {
            id: 'c-3-2',
            title: 'Molecular Mass, Vapour Density & Average Molar Mass',
            bars: [
              { label: 'Molar Mass = 2 × Vapour Density (M = 2·VD)', tag: 'Formula' },
              { label: 'Gas Mixture M_mix = (n₁M₁ + n₂M₂) / (n₁ + n₂)', tag: 'Numerical' },
            ],
          },
          {
            id: 'c-3-3',
            title: 'Equivalent Weight & n-Factor Basics',
            bars: [
              { label: 'E = M / n-factor (Acids, Bases, Salts & Redox species)', tag: 'Concept' },
            ],
          },
        ],
      },
      {
        order: 4,
        title: 'Mole Concept & Molar Volume',
        subtopics: [
          {
            id: 'c-4-1',
            title: 'Avogadro Constant (N_A) & Mole Interconversions',
            bars: [
              { label: 'n = w/M = N/N_A (N_A = 6.022 × 10²³ mol⁻¹)', tag: 'Formula' },
              { label: 'Counting atoms, electrons, protons & neutrons in molecules/ions', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'c-4-2',
            title: 'Molar Volume at STP / NTP & Ideal Gas',
            bars: [
              { label: '22.4 L at 1 atm, 273 K vs 22.7 L at 1 bar, 273 K (PV = nRT)', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 5,
        title: 'Percentage Composition & Formulae',
        subtopics: [
          {
            id: 'c-5-1',
            title: 'Mass Percentage of Elements & Minimum Molar Mass',
            bars: [
              { label: '% Element = (Atomic mass × count / Molar mass) × 100', tag: 'Formula' },
            ],
          },
          {
            id: 'c-5-2',
            title: 'Empirical & Molecular Formula Determination',
            bars: [
              { label: 'Mole ratio division by smallest value → Molecular = (Empirical)_n', tag: 'PYQ Focus' },
              { label: 'Organic Combustion Analysis (CO₂, H₂O & Dumas/Kjeldahl N)', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 6,
        title: 'Chemical Equations, Stoichiometry & POAC',
        subtopics: [
          {
            id: 'c-6-1',
            title: 'Stoichiometric Coefficients & Limiting Reagent',
            bars: [
              { label: 'Smallest (moles / stoichiometric coeff) determines Limiting Reagent', tag: 'PYQ Focus' },
              { label: 'Calculating leftover excess reagent & product formed', tag: 'Numerical' },
            ],
          },
          {
            id: 'c-6-2',
            title: 'Percentage Yield, Purity & Sequential Reactions',
            bars: [
              { label: '% Yield = (Actual / Theoretical) × 100 across multi-step reactions', tag: 'Numerical' },
            ],
          },
          {
            id: 'c-6-3',
            title: 'POAC (Principle of Atom Conservation) & Eudiometry',
            bars: [
              { label: 'Conserving moles of atoms without balancing complex reactions', tag: 'PYQ Focus' },
              { label: 'Gas volume contraction & KOH/alkaline pyrogallol absorption', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 7,
        title: 'Concentration Terms & Solution Mixing',
        subtopics: [
          {
            id: 'c-7-1',
            title: 'Molarity (M), Molality (m), Mole Fraction (χ) & ppm',
            bars: [
              { label: 'Temperature-dependent (M, N, %w/v) vs independent (m, χ, %w/w)', tag: 'PYQ Focus' },
              { label: 'Interconversion: m = (1000·M) / (1000·d − M·M_solute)', tag: 'Formula' },
            ],
          },
          {
            id: 'c-7-2',
            title: 'Dilution, Mixing & Oleum / H₂O₂ Strength',
            bars: [
              { label: 'M₁V₁ + M₂V₂ = M_f(V₁ + V₂) & Normality N = M × n-factor', tag: 'Numerical' },
              { label: '% Labelling of Oleum (e.g. 109% = 40% free SO₃) & Volume Strength of H₂O₂', tag: 'PYQ Focus' },
            ],
          },
        ],
      },
    ],
  },

  Mathematics: {
    subject: 'Mathematics',
    tagline: 'Priority-ordered JEE Mathematics from Algebra to Calculus & Vectors',
    chapters11: [
      { id: 'math-11-1', order: 1, title: 'Quadratic Equations', hasDetailedTopics: true },
      { id: 'math-11-2', order: 2, title: 'Sets, Relations and Functions' },
      { id: 'math-11-3', order: 3, title: 'Trigonometric Functions & Equations', checkpointAfter: 'Checkpoint — Algebra & Trig Base' },
      { id: 'math-11-4', order: 4, title: 'Complex Numbers' },
      { id: 'math-11-5', order: 5, title: 'Permutations and Combinations' },
      { id: 'math-11-6', order: 6, title: 'Binomial Theorem', checkpointAfter: 'Checkpoint — Combinatorics & Series' },
      { id: 'math-11-7', order: 7, title: 'Sequences and Series' },
      { id: 'math-11-8', order: 8, title: 'Straight Lines and Circles' },
      { id: 'math-11-9', order: 9, title: 'Conic Sections (Parabola, Ellipse, Hyperbola)', checkpointAfter: 'Checkpoint — Coordinate Geometry' },
      { id: 'math-11-10', order: 10, title: 'Limits and Derivatives' },
      { id: 'math-11-11', order: 11, title: 'Statistics and Probability' },
    ],
    chapters12: [
      { id: 'math-12-1', order: 1, title: 'Relations and Functions' },
      { id: 'math-12-2', order: 2, title: 'Inverse Trigonometric Functions' },
      { id: 'math-12-3', order: 3, title: 'Matrices and Determinants', checkpointAfter: 'Checkpoint — Linear Algebra' },
      { id: 'math-12-4', order: 4, title: 'Continuity and Differentiability' },
      { id: 'math-12-5', order: 5, title: 'Applications of Derivatives', checkpointAfter: 'Checkpoint — Differential Calculus' },
      { id: 'math-12-6', order: 6, title: 'Indefinite & Definite Integrals' },
      { id: 'math-12-7', order: 7, title: 'Application of Integrals & Differential Equations', checkpointAfter: 'Checkpoint — Integral Calculus' },
      { id: 'math-12-8', order: 8, title: 'Vector Algebra' },
      { id: 'math-12-9', order: 9, title: 'Three-Dimensional Geometry', checkpointAfter: 'Checkpoint — Vectors & 3D' },
      { id: 'math-12-10', order: 10, title: 'Probability' },
    ],
    firstChapterTopics: [
      {
        order: 1,
        title: 'Basics of Quadratic Equations & Identities',
        subtopics: [
          {
            id: 'm-1-1',
            title: 'Quadratic Polynomial, Equation & Identity',
            bars: [
              { label: 'ax² + bx + c = 0 (a ≠ 0) vs Identity (> 2 roots ⇒ a = b = c = 0)', tag: 'Concept' },
            ],
          },
          {
            id: 'm-1-2',
            title: 'Solving Methods & Complex Roots',
            bars: [
              { label: 'Factorization, Completing the Square & Sridharacharya Formula', tag: 'Formula' },
              { label: 'Roots in Complex Number System when D < 0: (−b ± i√|D|) / 2a', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 2,
        title: 'Discriminant & Nature of Roots',
        subtopics: [
          {
            id: 'm-2-1',
            title: 'Real, Equal & Complex Conjugate Roots',
            bars: [
              { label: 'D = b² − 4ac: D > 0 (distinct real), D = 0 (equal), D < 0 (p ± iq)', tag: 'Formula' },
            ],
          },
          {
            id: 'm-2-2',
            title: 'Rational, Irrational & Integer Roots',
            bars: [
              { label: 'a,b,c ∈ ℚ & D is perfect square ⇒ rational roots; else surd pairs p ± √q', tag: 'PYQ Focus' },
              { label: 'Integral roots condition (a = 1, b,c ∈ ℤ ⇒ roots divide c)', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 3,
        title: 'Relation Between Roots & Coefficients',
        subtopics: [
          {
            id: 'm-3-1',
            title: 'Sum, Product & Symmetric Functions of Roots',
            bars: [
              { label: 'α + β = −b/a, αβ = c/a, |α − β| = √D / |a|', tag: 'Formula' },
              { label: 'Evaluating α²+β², α³+β³, 1/α + 1/β without finding roots', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'm-3-2',
            title: 'Newton’s Power Sum Recurrence (S_n)',
            bars: [
              { label: 'a·S_{n+2} + b·S_{n+1} + c·S_n = 0 where S_n = αⁿ + βⁿ (High-freq PYQ)', tag: 'PYQ Focus' },
              { label: 'Mixed root relations like aα² + bα + c = 0 substitution drills', tag: 'Numerical' },
            ],
          },
          {
            id: 'm-3-3',
            title: 'Vieta’s Relations for Cubic & Biquadratic',
            bars: [
              { label: 'Σα = −b/a, Σαβ = c/a, αβγ = −d/a for ax³ + bx² + cx + d = 0', tag: 'Formula' },
            ],
          },
        ],
      },
      {
        order: 4,
        title: 'Formation & Transformation of Equations',
        subtopics: [
          {
            id: 'm-4-1',
            title: 'Forming Equations from Given Roots',
            bars: [
              { label: 'x² − (α + β)x + αβ = 0', tag: 'Formula' },
            ],
          },
          {
            id: 'm-4-2',
            title: 'Transformation of Roots Shortcut',
            bars: [
              { label: 'Roots 1/α, 1/β ⇒ replace x → 1/x; Roots α+k, β+k ⇒ replace x → x−k', tag: 'PYQ Focus' },
              { label: 'Roots α², β² or −α, −β by direct algebraic substitution', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 5,
        title: 'Common Roots',
        subtopics: [
          {
            id: 'm-5-1',
            title: 'Condition for One Common Root',
            bars: [
              { label: 'Cross-multiplication: (b₁c₂ − b₂c₁)(a₁b₂ − a₂b₁) = (c₁a₂ − c₂a₁)²', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'm-5-2',
            title: 'Condition for Both Roots Common',
            bars: [
              { label: 'a₁/a₂ = b₁/b₂ = c₁/c₂ (also applies when a quadratic shares non-real root)', tag: 'PYQ Focus' },
            ],
          },
        ],
      },
      {
        order: 6,
        title: 'Quadratic Graphs & Location of Roots',
        subtopics: [
          {
            id: 'm-6-1',
            title: 'Parabola Vertex, Axis & Sign of ax² + bx + c',
            bars: [
              { label: 'Vertex (−b/2a, −D/4a); always positive iff a > 0 and D < 0', tag: 'Formula' },
            ],
          },
          {
            id: 'm-6-2',
            title: 'Both Roots > k, Both Roots < k, or k Between Roots',
            bars: [
              { label: 'Both > k ⇒ D ≥ 0, a·f(k) > 0, −b/2a > k', tag: 'PYQ Focus' },
              { label: 'k lies between roots (α < k < β) ⇒ a·f(k) < 0 (single condition!)', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'm-6-3',
            title: 'Roots in Interval (k₁, k₂) & Exactly One Root in (k₁, k₂)',
            bars: [
              { label: 'f(k₁)·f(k₂) < 0 + boundary check at f(k₁) = 0 or f(k₂) = 0', tag: 'Numerical' },
            ],
          },
        ],
      },
      {
        order: 7,
        title: 'Maximum, Minimum & Inequalities',
        subtopics: [
          {
            id: 'm-7-1',
            title: 'Range of Quadratic on ℝ vs Closed Interval [p, q]',
            bars: [
              { label: 'Check vertex −b/2a ∈ [p, q] along with endpoints f(p), f(q)', tag: 'Concept' },
            ],
          },
          {
            id: 'm-7-2',
            title: 'Range of Rational Quadratic Expressions',
            bars: [
              { label: 'Set y = (ax²+bx+c)/(px²+qx+r) and apply D ≥ 0 for real x', tag: 'PYQ Focus' },
            ],
          },
          {
            id: 'm-7-3',
            title: 'Wavy Curve Method & Reducible Equations',
            bars: [
              { label: 'Sign scheme for rational inequalities & modulus/exponential quadratics', tag: 'Numerical' },
            ],
          },
        ],
      },
    ],
  },
};
