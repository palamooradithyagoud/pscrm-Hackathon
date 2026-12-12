export type FlashSectionId =
  | 'sets'
  | 'relations'
  | 'functions'
  | 'matter'
  | 'stoichiometry'
  | 'units'
  | 'errors'
  | 'dimensions';

export type CardShapeKind =
  | 'set-braces'
  | 'venn-capsule'
  | 'power-lattice'
  | 'relation-arcs'
  | 'equivalence-loop'
  | 'function-bridge'
  | 'mapping-split'
  | 'composition-chain';

export interface FlashFormulaLine {
  label?: string;
  latex: string;
}

export interface FlashCardItem {
  id: string;
  code: string;
  section: FlashSectionId;
  shape: CardShapeKind;
  title: string;
  subtitle: string;
  formulas: FlashFormulaLine[];
  traps: string[];
  exampleLatex: string;
}

export interface FlashSectionMeta {
  id: FlashSectionId;
  label: string;
  tag: string;
  shapeName: string;
  accentGradient: string;
  description: string;
}

export interface FlashUnitMeta {
  id: string;
  subject: 'Mathematics' | 'Physics' | 'Chemistry';
  unitCode: string;
  title: string;
  syllabusLine: string;
  sections: FlashSectionMeta[];
  cards: FlashCardItem[];
}

export const CHEM_UNIT_1_FLASHCARDS: FlashUnitMeta = {
  id: 'chem-unit-1-basic-concepts',
  subject: 'Chemistry',
  unitCode: 'UNIT 01',
  title: 'Some Basic Concepts in Chemistry',
  syllabusLine:
    "Matter & nature, Dalton's theory, atom/molecule/element/compound, laws of combination, atomic/molecular masses, mole concept, % composition, empirical/molecular formulae & stoichiometry",
  sections: [
    {
      id: 'matter',
      label: 'Matter, Atoms & Laws',
      tag: 'Atoms · Laws',
      shapeName: 'Matter & Combination Laws',
      accentGradient: 'linear-gradient(135deg, #1f9d61 0%, #4cc25c 58%, #bfe9d2 100%)',
      description: 'Classification of matter, Dalton postulates, and laws of chemical combination.',
    },
    {
      id: 'stoichiometry',
      label: 'Mole, Formulae & Stoichiometry',
      tag: 'Mole · Equations',
      shapeName: 'Mole Hub & Stoichiometry',
      accentGradient: 'linear-gradient(135deg, #0d9488 0%, #2dd4bf 58%, #a7f3d0 100%)',
      description: 'Masses, mole conversions, % composition, empirical formula & limiting reagent.',
    },
  ],
  cards: [
    {
      id: 'chem-matter-nature',
      code: '01 · MATTER',
      section: 'matter',
      shape: 'set-braces',
      title: 'Matter and its Nature',
      subtitle: 'States, Classification & Temperature Scales',
      formulas: [
        { label: 'States', latex: 'Solid (fixed shape & vol), Liquid (fixed vol), Gas (compressible fluid)' },
        { label: 'Pure', latex: 'Elements (1 type of atom) & Compounds (fixed ratio, chemical separation)' },
        { label: 'Mixtures', latex: 'Homogeneous (uniform solution) & Heterogeneous (variable composition)' },
        { label: 'Temp Scales', latex: '$K = ^\\circ\\text{C} + 273.15$; $\\ ^\\circ\\text{F} = \\frac{9}{5}(^\\circ\\text{C}) + 32$' },
      ],
      traps: [
        'Components of a mixture keep their properties and separate physically; compounds require chemical methods.',
        'At $-40^\\circ$, Celsius and Fahrenheit read the exact same value ($-40^\\circ\\text{C} = -40^\\circ\\text{F}$).',
      ],
      exampleLatex: 'Body temp $37^\\circ\\text{C} = 310.15\\text{ K} = 98.6^\\circ\\text{F}$.',
    },
    {
      id: 'chem-dalton-theory',
      code: '02 · DALTON',
      section: 'matter',
      shape: 'power-lattice',
      title: "Dalton's Atomic Theory",
      subtitle: 'Postulates & Modern Modifications',
      formulas: [
        { label: 'Matter', latex: 'All matter consists of tiny indivisible particles called atoms' },
        { label: 'Identity', latex: 'Atoms of a given element are identical in mass & chemical properties' },
        { label: 'Compounds', latex: 'Atoms combine in fixed small whole-number ratios to form compounds' },
        { label: 'Reactions', latex: 'Reactions only reorganize atoms (neither created nor destroyed)' },
      ],
      traps: [
        'Modern exception 1: Atoms are divisible into $e^-, p^+, n^0$.',
        'Modern exception 2: Isotopes ($^{12}\\text{C}, ^{14}\\text{C}$) have different masses for the same element; Isobars have same mass for different elements.',
      ],
      exampleLatex: 'Explains Law of Conservation of Mass and Law of Definite Proportions.',
    },
    {
      id: 'chem-atom-molecule',
      code: '03 · ENTITIES',
      section: 'matter',
      shape: 'venn-capsule',
      title: 'Atom, Molecule, Element & Compound',
      subtitle: 'Building Blocks & Atomicity',
      formulas: [
        { label: 'Atom', latex: 'Smallest particle of an element taking part in a chemical reaction' },
        { label: 'Molecule', latex: 'Smallest stable independent unit ($\\text{He},\\ \\text{O}_2,\\ \\text{P}_4,\\ \\text{S}_8,\\ \\text{H}_2\\text{O}$)' },
        { label: 'Atomicity', latex: 'Number of atoms per molecule: $n = \\frac{\\text{Molecular Mass}}{\\text{Atomic Mass}}$' },
        { label: 'Compound', latex: 'Formed by $\\ge 2$ different elements in a fixed stoichiometric ratio' },
      ],
      traps: [
        'Noble gases ($\\text{He}, \\text{Ne}, \\text{Ar}$) are monoatomic: atomicity $= 1$.',
        'Ionic solids like $\\text{NaCl}$ exist as 3D crystal lattices, not discrete molecules (use Formula Unit).',
      ],
      exampleLatex: 'Ozone ($\\text{O}_3$) is a homoatomic molecule of an element with atomicity $3$.',
    },
    {
      id: 'chem-laws-combination',
      code: '04 · LAWS',
      section: 'matter',
      shape: 'relation-arcs',
      title: 'Laws of Chemical Combination',
      subtitle: '5 Core Quantitative Laws',
      formulas: [
        { label: 'Conservation', latex: '$\\sum m_{\\text{reactants}} = \\sum m_{\\text{products}}$ (Lavoisier)' },
        { label: 'Definite', latex: 'A pure compound always has the exact same elements in fixed mass ratio' },
        { label: 'Multiple', latex: 'Fixed mass of $A$ combines with masses of $B$ in small whole-number ratio' },
        { label: 'Gay-Lussac', latex: 'Gases react in simple whole-number volume ratios at same $T, P$' },
        { label: 'Avogadro', latex: 'Equal volumes of all gases at same $T, P$ contain equal molecules ($V \\propto n$)' },
      ],
      traps: [
        'Conservation of mass does NOT strictly hold in nuclear reactions ($\\Delta E = \\Delta m c^2$).',
        'Non-stoichiometric compounds (e.g. $\\text{Fe}_{0.93}\\text{O}$) deviate from Law of Definite Proportions.',
      ],
      exampleLatex: 'In $\\text{CO}$ ($12:16$) and $\\text{CO}_2$ ($12:32$), oxygen masses for $12\\text{ g C}$ are in ratio $1:2$.',
    },
    {
      id: 'chem-atomic-mass',
      code: '05 · MASSES',
      section: 'stoichiometry',
      shape: 'equivalence-loop',
      title: 'Atomic & Molecular Masses',
      subtitle: 'amu ($\\text{u}$), Isotopic Average & Vapour Density',
      formulas: [
        { label: '1 amu (u)', latex: '$1\\text{ u} = \\frac{1}{12}\\text{ mass of } ^{12}\\text{C atom} = 1.66056 \\times 10^{-24}\\text{ g} = \\frac{1}{N_A}\\text{ g}$' },
        { label: 'Avg Atomic', latex: '$A_{\\text{avg}} = \\frac{\\sum (\\%\\text{ abundance}_i \\times A_i)}{100}$' },
        { label: 'Molecular', latex: '$M = \\sum (\\text{number of atoms}_i \\times A_i)$' },
        { label: 'Vapour Den.', latex: '$\\text{VD} = \\frac{M_{\\text{gas}}}{M_{\\text{H}_2}} = \\frac{M_{\\text{gas}}}{2} \\implies M_{\\text{gas}} = 2 \\times \\text{VD}$' },
      ],
      traps: [
        'Atomic mass of 1 atom is in $\\text{u}$ (amu), whereas Gram Atomic Mass (1 mole) is numerically the same in $\\text{g/mol}$.',
        'For a gas mixture, $M_{\\text{mix}} = \\sum \\chi_i M_i = 2 \\times \\text{VD}_{\\text{mix}}$.',
      ],
      exampleLatex: 'Chlorine ($75\\%\\ ^{35}\\text{Cl},\\ 25\\%\\ ^{37}\\text{Cl}$): $A_{\\text{avg}} = 0.75(35)+0.25(37) = 35.5\\text{ u}$.',
    },
    {
      id: 'chem-mole-concept',
      code: '06 · MOLE HUB',
      section: 'stoichiometry',
      shape: 'function-bridge',
      title: 'Mole Concept & Molar Mass',
      subtitle: '$N_A$, STP Volume & Concentration Bridges',
      formulas: [
        { label: 'Avogadro', latex: '$1\\text{ mol} = N_A = 6.022 \\times 10^{23}\\text{ entities}$' },
        { label: 'Mole Formula', latex: '$n = \\frac{m\\text{ (g)}}{M\\text{ (g/mol)}} = \\frac{N}{N_A} = \\frac{V_{\\text{STP}}}{22.4\\text{ L}}$ ($1\\text{ atm}, 273\\text{ K}$)' },
        { label: 'New STP', latex: 'At $1\\text{ bar},\\ 273.15\\text{ K}$: $1\\text{ mol ideal gas} = 22.7\\text{ L}$' },
        { label: 'Concentration', latex: 'Molarity $M = \\frac{n}{V(\\text{L})}$; Molality $m = \\frac{n}{W_{\\text{solvent}}(\\text{kg})}$; $\\chi_A = \\frac{n_A}{n_A+n_B}$' },
      ],
      traps: [
        'Use $22.4\\text{ L}$ (or $22.7\\text{ L}$ at $1\\text{ bar}$) ONLY for gases at STP—never for liquids or solids!',
        'Molality ($m$) and Mole Fraction ($\\chi$) are temperature-independent; Molarity ($M$) decreases as $T$ rises.',
      ],
      exampleLatex: '$44\\text{ g CO}_2 = 1\\text{ mol} = 6.022\\times 10^{23}\\text{ molecules} = 3 N_A\\text{ atoms}$.',
    },
    {
      id: 'chem-percentage-comp',
      code: '07 · % COMP',
      section: 'stoichiometry',
      shape: 'mapping-split',
      title: 'Percentage Composition',
      subtitle: 'Elemental Mass % & Sample Purity',
      formulas: [
        { label: 'Element %', latex: '$\\%\\text{ of element} = \\frac{\\text{No. of atoms} \\times \\text{Atomic Mass}}{\\text{Molar Mass of compound}} \\times 100$' },
        { label: 'Minimum $M$', latex: '$M_{\\min} = \\frac{100 \\times A_{\\text{element}}}{\\%\\text{ of element}}$ (assuming $1$ atom per molecule)' },
        { label: 'Purity %', latex: '$\\%\\text{ Purity} = \\frac{\\text{Mass of pure substance}}{\\text{Total impure sample mass}} \\times 100$' },
      ],
      traps: [
        'Minimum molar mass questions assume at least $1$ atom of that trace element ($\\text{Fe}, \\text{S}, \\text{Mg}$) in the molecule.',
        'Sum of mass percentages of all elements in a pure compound must equal $100\\%$.',
      ],
      exampleLatex: 'In $\\text{H}_2\\text{O}$ ($M=18$): $\\%\\text{H} = \\frac{2}{18}\\times 100 = 11.11\\%$, $\\%\\text{O} = 88.89\\%$.',
    },
    {
      id: 'chem-empirical-molecular',
      code: '08 · FORMULAE',
      section: 'stoichiometry',
      shape: 'composition-chain',
      title: 'Empirical & Molecular Formulae',
      subtitle: 'Simplest Ratio to Actual Molecule',
      formulas: [
        { label: 'Step 1–2', latex: 'Divide $\\%$ (or mass) by atomic mass $\\to$ moles; divide all by smallest mole' },
        { label: 'Multiplier', latex: '$n = \\frac{\\text{Molar Mass}}{\\text{Empirical Formula Mass}} = \\frac{2 \\times \\text{VD}}{M_{\\text{emp}}}$' },
        { label: 'Molecular', latex: '$\\text{Molecular Formula} = (\\text{Empirical Formula})_n$' },
      ],
      traps: [
        'If mole ratios come out as $.5, .33, .25$, multiply all ratios by $2, 3, 4$ to get whole numbers—never round $1.5$ to $2$!',
        'Two different compounds can share the same empirical formula (e.g. $\\text{CH}_2\\text{O}$ for $\\text{HCHO}$ and $\\text{C}_6\\text{H}_{12}\\text{O}_6$).',
      ],
      exampleLatex: 'Empirical $\\text{CH}_2\\text{O}$ ($M_{\\text{emp}}=30$) with $M=180 \\implies n = \\frac{180}{30}=6 \\implies \\text{C}_6\\text{H}_{12}\\text{O}_6$.',
    },
    {
      id: 'chem-stoichiometry',
      code: '09 · STOICH',
      section: 'stoichiometry',
      shape: 'function-bridge',
      title: 'Chemical Equations & Stoichiometry',
      subtitle: 'Limiting Reagent, % Yield & POAC',
      formulas: [
        { label: 'Mole Ratio', latex: 'For $aA + bB \\to cC + dD$: $\\frac{n_{A,\\text{reacted}}}{a} = \\frac{n_{B,\\text{reacted}}}{b} = \\frac{n_{C,\\text{formed}}}{c}$' },
        { label: 'Limiting', latex: 'Limiting Reagent (LR) has the smallest value of $\\frac{n_{\\text{given}}}{\\text{coeff}}$' },
        { label: '% Yield', latex: '$\\%\\text{ Yield} = \\frac{\\text{Actual product moles/mass}}{\\text{Theoretical product (from LR)}} \\times 100$' },
        { label: 'POAC', latex: 'Principle of Atom Conservation: $\\text{moles of atoms}_X\\text{ in reactants} = \\text{moles of atoms}_X\\text{ in products}$' },
      ],
      traps: [
        'Product amount is ALWAYS governed by the Limiting Reagent—never the reactant with larger mass!',
        'POAC works without balancing multi-step equations as long as the element goes into a single product.',
      ],
      exampleLatex: '$2\\text{H}_2 + \\text{O}_2 \\to 2\\text{H}_2\\text{O}$: $3\\text{ mol H}_2 + 1\\text{ mol O}_2 \\implies \\text{O}_2$ is LR ($\\frac{1}{1} < \\frac{3}{2}$), giving $2\\text{ mol H}_2\\text{O}$.',
    },
  ],
};

export const PHY_UNIT_1_FLASHCARDS: FlashUnitMeta = {
  id: 'phy-unit-1-units-measurements',
  subject: 'Physics',
  unitCode: 'UNIT 01',
  title: 'Units and Measurements',
  syllabusLine:
    'Units & systems (SI, fundamental & derived), Precision & Errors (least count, significant figures, error propagation), Dimensions & dimensional analysis',
  sections: [
    {
      id: 'units',
      label: 'Units & Systems',
      tag: 'SI · Derived',
      shapeName: 'SI Base & Derived Units',
      accentGradient: 'linear-gradient(135deg, #d61f84 0%, #ee64ac 58%, #f7bddd 100%)',
      description: '7 SI base units, supplementary units, derived quantities & practical scales.',
    },
    {
      id: 'errors',
      label: 'Precision, Least Count & Errors',
      tag: 'LC · Sig Figs · Δx',
      shapeName: 'Measurement & Error Rules',
      accentGradient: 'linear-gradient(135deg, #e11d48 0%, #fb7185 58%, #fecdd3 100%)',
      description: 'Significant figures, Vernier/Screw gauge least count & error propagation.',
    },
    {
      id: 'dimensions',
      label: 'Dimensions & Analysis',
      tag: '[M L T A K]',
      shapeName: 'Dimensional Formulae & Applications',
      accentGradient: 'linear-gradient(135deg, #9333ea 0%, #c084fc 58%, #f5d0fe 100%)',
      description: 'Dimensional formulae, homogeneity, unit conversion & limitations.',
    },
  ],
  cards: [
    {
      id: 'phy-si-units',
      code: '01 · SI BASE',
      section: 'units',
      shape: 'set-braces',
      title: 'Units, Systems & 7 SI Base Units',
      subtitle: 'Fundamental vs Derived Quantities',
      formulas: [
        { label: 'Measure', latex: 'Physical Quantity $Q = n \\cdot u \\implies n_1 u_1 = n_2 u_2$' },
        { label: 'Systems', latex: 'CGS ($\\text{cm, g, s}$), FPS ($\\text{ft, lb, s}$), MKS ($\\text{m, kg, s}$), SI (7 base)' },
        { label: '7 SI Base', latex: 'Length ($\\text{m}$), Mass ($\\text{kg}$), Time ($\\text{s}$), Current ($\\text{A}$), Temp ($\\text{K}$), Amount ($\\text{mol}$), Luminous ($\\text{cd}$)' },
        { label: 'Suppl.', latex: 'Plane angle: radian ($\\text{rad}$); Solid angle: steradian ($\\text{sr}$) — dimensionless' },
      ],
      traps: [
        'Plane angle ($\\text{rad}$) and solid angle ($\\text{sr}$) have units but NO dimensions ($[M^0L^0T^0]$)!',
        'Smaller unit means larger numerical value ($n \\propto 1/u$).',
      ],
      exampleLatex: '$1\\text{ m/s} = 3.6\\text{ km/h}$; $1\\text{ N} = 10^5\\text{ dyne}$; $1\\text{ J} = 10^7\\text{ erg}$.',
    },
    {
      id: 'phy-derived-units',
      code: '02 · DERIVED',
      section: 'units',
      shape: 'power-lattice',
      title: 'Derived Units, Prefixes & Scales',
      subtitle: 'SI Equivalents & Astronomical Lengths',
      formulas: [
        { label: 'Mechanics', latex: '$\\text{N} = \\text{kg m s}^{-2}$; $\\ \\text{J} = \\text{kg m}^2\\text{s}^{-2}$; $\\ \\text{W} = \\text{J s}^{-1}$; $\\ \\text{Pa} = \\text{kg m}^{-1}\\text{s}^{-2}$' },
        { label: 'EM Units', latex: '$\\text{C} = \\text{A s}$; $\\ \\text{V} = \\text{J C}^{-1}$; $\\ \\Omega = \\text{V A}^{-1}$; $\\ \\text{T} = \\text{N A}^{-1}\\text{m}^{-1}$' },
        { label: 'Astro Scales', latex: '$1\\text{ AU} = 1.496\\times 10^{11}\\text{ m}$; $\\ 1\\text{ ly} = 9.46\\times 10^{15}\\text{ m}$; $\\ 1\\text{ pc} = 3.08\\times 10^{16}\\text{ m}$' },
        { label: 'Micro', latex: '$1\\text{ \\AA} = 10^{-10}\\text{ m}$; $\\ 1\\text{ fm} = 10^{-15}\\text{ m}$; $\\ 1\\text{ barn} = 10^{-28}\\text{ m}^2$' },
      ],
      traps: [
        'Light year ($\\text{ly}$) and parsec ($\\text{pc}$) measure distance, NOT time!',
        '$1\\text{ parsec} \\approx 3.26\\text{ light years} > 1\\text{ ly} > 1\\text{ AU}$.',
      ],
      exampleLatex: 'Pressure $\\text{Pa} = \\text{N/m}^2 = \\text{J/m}^3$ (same unit as Energy Density!).',
    },
    {
      id: 'phy-sig-figs',
      code: '03 · SIG FIGS',
      section: 'errors',
      shape: 'venn-capsule',
      title: 'Significant Figures & Rounding',
      subtitle: 'Counting & Arithmetic Precision Rules',
      formulas: [
        { label: 'Non-Zero', latex: 'All non-zero digits & zeros trapped between non-zero digits are significant' },
        { label: 'Trailing 0', latex: 'Leading zeros never count ($0.0042 \\to 2$); trailing zeros count ONLY after decimal ($2.300 \\to 4$)' },
        { label: 'Add / Sub', latex: 'Result keeps the least number of decimal places among inputs' },
        { label: 'Mul / Div', latex: 'Result keeps the least number of significant figures among inputs' },
      ],
      traps: [
        'Changing units NEVER changes significant figures ($2.30\\text{ m} = 230\\text{ cm} = 2.30\\times 10^2\\text{ cm} \\to 3$ SF).',
        'Exact counting numbers & constants like $2$ in $2\\pi r$ have infinite ($\\infty$) significant figures.',
      ],
      exampleLatex: '$12.11 + 18.0 + 1.012 = 31.122 \\to 31.1$ (1 decimal place from $18.0$).',
    },
    {
      id: 'phy-least-count',
      code: '04 · LEAST COUNT',
      section: 'errors',
      shape: 'relation-arcs',
      title: 'Least Count: Vernier & Screw Gauge',
      subtitle: 'Instrument Resolution & Zero Error',
      formulas: [
        { label: 'Vernier LC', latex: '$\\text{LC} = 1\\text{ MSD} - 1\\text{ VSD}$ (if $n\\text{ VSD}=(n-1)\\text{ MSD}$, $\\text{LC}=\\frac{1\\text{ MSD}}{n}$)' },
        { label: 'Vernier Read', latex: '$\\text{Reading} = \\text{MSR} + (\\text{VSR} \\times \\text{LC}) - \\text{Zero Error}$' },
        { label: 'Screw LC', latex: '$\\text{LC} = \\frac{\\text{Pitch}}{\\text{Total Circular Scale Divisions }(N)}$' },
        { label: 'Screw Read', latex: '$\\text{Reading} = \\text{PSR} + (\\text{CSR} \\times \\text{LC}) - \\text{Zero Error}$' },
      ],
      traps: [
        'Always subtract zero error WITH sign: positive zero error is subtracted; negative zero error is added!',
        'If $n\\text{ VSD} = (n-2)\\text{ MSD}$ (non-standard Vernier), compute $\\text{LC} = 1\\text{ MSD} - \\frac{n-2}{n}\\text{ MSD} = \\frac{2\\text{ MSD}}{n}$.',
      ],
      exampleLatex: 'Screw gauge pitch $1\\text{ mm}$, $100$ divisions $\\implies \\text{LC} = \\frac{1}{100} = 0.01\\text{ mm}$.',
    },
    {
      id: 'phy-error-types',
      code: '05 · ERRORS',
      section: 'errors',
      shape: 'equivalence-loop',
      title: 'Absolute, Relative & Percentage Errors',
      subtitle: 'Mean Value & Uncertainty Reporting',
      formulas: [
        { label: 'Mean Value', latex: '$\\bar{a} = \\frac{a_1 + a_2 + \\dots + a_n}{n}$ (best estimate of true value)' },
        { label: 'Abs. Error', latex: '$\\Delta a_i = |a_i - \\bar{a}|$; $\\ \\Delta \\bar{a} = \\frac{\\sum |a_i - \\bar{a}|}{n}$' },
        { label: 'Relative', latex: 'Relative error $= \\frac{\\Delta \\bar{a}}{\\bar{a}}$' },
        { label: 'Percent', latex: '$\\%\\text{ Error} = \\frac{\\Delta \\bar{a}}{\\bar{a}} \\times 100\\%$; Report as $\\bar{a} \\pm \\Delta \\bar{a}$' },
      ],
      traps: [
        'Random errors decrease by $\\frac{1}{n}$ when taking the mean of $n$ readings; systematic errors do NOT cancel by averaging.',
        'If no repeated trials are given, take half or full Least Count ($\\text{LC}$) as $\\Delta a$ per question convention.',
      ],
      exampleLatex: 'If $L = (10.0 \\pm 0.2)\\text{ cm}$, $\\%\\text{ error} = \\frac{0.2}{10.0}\\times 100\\% = 2\\%$.',
    },
    {
      id: 'phy-error-propagation',
      code: '06 · PROPAGATION',
      section: 'errors',
      shape: 'composition-chain',
      title: 'Propagation of Errors',
      subtitle: 'Sum, Difference, Product, Quotient & Powers',
      formulas: [
        { label: 'Sum / Diff', latex: '$Z = A \\pm B \\implies \\Delta Z = \\Delta A + \\Delta B$ (absolute errors ALWAYS add)' },
        { label: 'Mul / Div', latex: '$Z = A \\cdot B$ or $\\frac{A}{B} \\implies \\frac{\\Delta Z}{Z} = \\frac{\\Delta A}{A} + \\frac{\\Delta B}{B}$' },
        { label: 'Power Rule', latex: '$Z = \\frac{A^p B^q}{C^r} \\implies \\frac{\\Delta Z}{Z} = |p|\\frac{\\Delta A}{A} + |q|\\frac{\\Delta B}{B} + |r|\\frac{\\Delta C}{C}$' },
        { label: 'Max % Error', latex: '$\\%\\text{ error in } Z = p(\\%\\Delta A) + q(\\%\\Delta B) + r(\\%\\Delta C)$' },
      ],
      traps: [
        'Even when subtracting ($Z = A - B$) or dividing ($Z = A / B$), errors NEVER subtract—always ADD magnitudes!',
        'When a percentage error is large ($>5\\%$), use exact $(1+\\delta)^p - 1$ instead of linear differential $p\\delta$.',
      ],
      exampleLatex: '$K = \\frac{1}{2}mv^2$ with $1\\%$ in $m$, $2\\%$ in $v \\implies \\frac{\\Delta K}{K} = 1\\% + 2(2\\%) = 5\\%$.',
    },
    {
      id: 'phy-dimensions',
      code: '07 · DIMENSIONS',
      section: 'dimensions',
      shape: 'function-bridge',
      title: 'Dimensions of Physical Quantities',
      subtitle: 'High-Yield JEE Dimensional Formulae',
      formulas: [
        { label: 'Core Mech', latex: 'Force $[MLT^{-2}]$; Energy/Torque $[ML^2T^{-2}]$; Pressure/Modulus $[ML^{-1}T^{-2}]$' },
        { label: 'Constants', latex: 'Planck $h$ & $L$: $[ML^2T^{-1}]$; Gravitation $G$: $[M^{-1}L^3T^{-2}]$; Viscosity $\\eta$: $[ML^{-1}T^{-1}]$' },
        { label: 'EM & Heat', latex: '$\\varepsilon_0$: $[M^{-1}L^{-3}T^4A^2]$; $\\mu_0$: $[MLT^{-2}A^{-2}]$; Gas const $R$: $[ML^2T^{-2}K^{-1}\\text{mol}^{-1}]$' },
        { label: 'RC / LR', latex: 'Time constants $RC$, $L/R$, $\\sqrt{LC}$ all have dimension $[T]$' },
      ],
      traps: [
        'Pairs with identical dimensions: (Work, Energy, Torque), (Pressure, Stress, Young’s Modulus, Energy Density), (Angular Momentum, Planck’s Constant $h$).',
        'Use $F = qvB$, $U = \\frac{1}{2}LI^2$, $U = \\frac{1}{2}CV^2$ to derive EM dimensions in 5 seconds instead of cramming!',
      ],
      exampleLatex: '$\\frac{1}{\\sqrt{\\mu_0 \\varepsilon_0}} = c \\implies [\\mu_0 \\varepsilon_0]^{-1/2} = [LT^{-1}]$.',
    },
    {
      id: 'phy-dimensional-analysis',
      code: '08 · HOMOGENEITY',
      section: 'dimensions',
      shape: 'mapping-split',
      title: 'Principle of Homogeneity & Applications',
      subtitle: 'Checking, Converting & Deriving Equations',
      formulas: [
        { label: 'Homogeneity', latex: 'Only quantities with identical dimensions can be added, subtracted, or equated' },
        { label: 'Transcend.', latex: 'Arguments of $\\sin\\theta$, $\\cos\\theta$, $e^x$, $\\ln x$, $a^x$ are dimensionless $[M^0L^0T^0]$' },
        { label: 'Conversion', latex: '$n_2 = n_1 \\left(\\frac{M_1}{M_2}\\right)^a \\left(\\frac{L_1}{L_2}\\right)^b \\left(\\frac{T_1}{T_2}\\right)^c$' },
        { label: 'Derivation', latex: 'Assume $Q = k\\, X^a Y^b Z^c$ and equate $[M],[L],[T]$ exponents' },
      ],
      traps: [
        'In $y = A\\sin(\\omega t - kx)$, BOTH $\\omega t$ and $kx$ are $[M^0L^0T^0]$ AND $[y] = [A]$.',
        'A dimensionally correct equation may still be physically wrong (e.g. wrong numerical constant like $s = ut + at^2$).',
      ],
      exampleLatex: 'Van der Waals $(P + \\frac{a}{V^2})(V - b) = RT$: $[a] = [PV^2] = [ML^5T^{-2}]$, $[b] = [V] = [L^3]$.',
    },
    {
      id: 'phy-dimensional-limits',
      code: '09 · LIMITS',
      section: 'dimensions',
      shape: 'set-braces',
      title: 'Limitations of Dimensional Analysis',
      subtitle: 'Where Dimensional Analysis Fails',
      formulas: [
        { label: 'Constants', latex: 'Cannot determine dimensionless numerical constants ($2\\pi,\\ \\frac{1}{2},\\ \\frac{4}{3}\\pi$)' },
        { label: 'Multi-Term', latex: 'Cannot derive equations with sums/differences of terms ($s = ut + \\frac{1}{2}at^2$)' },
        { label: 'Functions', latex: 'Cannot derive formulas containing $\\sin, \\cos, e^x, \\ln$ functions' },
        { label: 'Variables', latex: 'Fails if quantity depends on $>3$ independent variables in mechanics ($[M],[L],[T]$)' },
      ],
      traps: [
        'Cannot distinguish between scalar and vector quantities sharing the same dimension (e.g., Work vs Torque).',
        'If a formula has a dimensional constant like $G$ or $h$ omitted, dimensional analysis cannot spot it.',
      ],
      exampleLatex: 'Can give $T \\propto \\sqrt{l/g}$ for a pendulum, but CANNOT find the factor $2\\pi$.',
    },
  ],
};

export const MATH_UNIT_1_FLASHCARDS: FlashUnitMeta = {
  id: 'math-unit-1-sets-relations-functions',
  subject: 'Mathematics',
  unitCode: 'UNIT 01',
  title: 'Sets, Relations & Functions',
  syllabusLine:
    'Set representation, Union/Intersection/Complement algebra, Power set, Relations & Equivalence, One-One, Into, Onto & Composition',
  sections: [
    {
      id: 'sets',
      label: 'Sets & Power Set',
      tag: '{ Set Braces & Venn }',
      shapeName: 'Set-Brace & Venn Geometry',
      accentGradient: 'linear-gradient(135deg, #6a48eb 0%, #8b6cf7 55%, #d66ac2 100%)',
      description: 'Every card is framed inside { } braces or overlapping Venn boundaries.',
    },
    {
      id: 'relations',
      label: 'Relations & Equivalence',
      tag: 'a ⇄ b Node Arcs',
      shapeName: 'Directed Mapping & Self-Loop Geometry',
      accentGradient: 'linear-gradient(135deg, #d61f84 0%, #ee64ac 58%, #f7bddd 100%)',
      description: 'Directed node-link rails showing self-loops, symmetry pairs, and partitions.',
    },
    {
      id: 'functions',
      label: 'Functions & Composition',
      tag: 'X → Y → Z Pipelines',
      shapeName: 'Domain-Codomain Bridge & Chain Geometry',
      accentGradient: 'linear-gradient(135deg, #4b50c7 0%, #6a48eb 56%, #9b6be8 100%)',
      description: 'Split mapping capsules and f ∘ g pipeline bridges for injective, surjective & inverse rules.',
    },
  ],
  cards: [
    {
      id: 'set-rep',
      code: '01 · SETS',
      section: 'sets',
      shape: 'set-braces',
      title: 'Set Representation & Cardinality',
      subtitle: 'Roster vs Set-Builder Form',
      formulas: [
        { label: 'Roster', latex: '$A = \\{a_1, a_2, \\dots, a_n\\}$ (order & repetition ignored)' },
        { label: 'Builder', latex: '$A = \\{x : P(x) \\text{ holds}\\}$' },
        { label: 'Empty & Equal', latex: '$\\emptyset = \\{\\}$, $n(\\emptyset)=0$; $A=B \\iff A\\subseteq B \\land B\\subseteq A$' },
        { label: 'Subset Count', latex: '$A \\subseteq B$ if $x\\in A \\Rightarrow x\\in B$; total subsets $= 2^{n(A)}$' },
      ],
      traps: [
        '$\\emptyset \\neq \\{\\emptyset\\}$: $\\emptyset$ has $0$ elements, while $\\{\\emptyset\\}$ has $1$ element.',
        'Proper subsets of $A$ is $2^n - 1$ (excludes $A$ itself); non-empty proper subsets $= 2^n - 2$ ($n\\ge 1$).',
      ],
      exampleLatex: 'If $A = \\{1, 2, 2, 3\\}$, then $n(A) = 3$ and proper subsets $= 2^3 - 1 = 7$.',
    },
    {
      id: 'power-set',
      code: '02 · POWER SET',
      section: 'sets',
      shape: 'power-lattice',
      title: 'Power Set $P(A)$ & Nested Subsets',
      subtitle: 'Collection of All Subsets of $A$',
      formulas: [
        { label: 'Definition', latex: '$P(A) = \\{S : S \\subseteq A\\}$' },
        { label: 'Cardinality', latex: '$n(A) = m \\implies n(P(A)) = 2^m$' },
        { label: 'Nested Power', latex: '$n(P(P(A))) = 2^{2^m}$, $n(P(P(\\emptyset))) = 2^{2^0} = 2$' },
        { label: 'Set Algebra', latex: '$P(A\\cap B) = P(A)\\cap P(B)$; $P(A)\\cup P(B) \\subseteq P(A\\cup B)$' },
      ],
      traps: [
        'Every element of $P(A)$ is a set, so $\\emptyset \\in P(A)$ AND $\\emptyset \\subseteq P(A)$ are both true.',
        '$P(A) \\cup P(B) = P(A \\cup B)$ holds ONLY when $A \\subseteq B$ or $B \\subseteq A$.',
      ],
      exampleLatex: 'For $A = \\{a, b\\}$: $P(A) = \\{\\emptyset, \\{a\\}, \\{b\\}, \\{a,b\\}\\}$ and $n(P(A)) = 4$.',
    },
    {
      id: 'union-intersection',
      code: '03 · VENN ALGEBRA',
      section: 'sets',
      shape: 'venn-capsule',
      title: 'Union, Intersection & Inclusion-Exclusion',
      subtitle: '2-Set & 3-Set Cardinality Rules',
      formulas: [
        { label: '2 Sets', latex: '$n(A \\cup B) = n(A) + n(B) - n(A \\cap B)$' },
        { label: 'Disjoint', latex: '$A \\cap B = \\emptyset \\implies n(A \\cup B) = n(A) + n(B)$' },
        {
          label: '3 Sets',
          latex:
            '$n(A\\cup B\\cup C) = n(A)+n(B)+n(C) - n(A\\cap B) - n(B\\cap C) - n(C\\cap A) + n(A\\cap B\\cap C)$',
        },
        { label: 'Exactly 2', latex: '$n((A\\cap B)\\cup(B\\cap C)\\cup(C\\cap A)) - 3n(A\\cap B\\cap C)$' },
      ],
      traps: [
        '"In at least one" uses $n(A\\cup B\\cup C)$; "in exactly one" subtracts $2\\sum n(A\\cap B) - 3n(A\\cap B\\cap C)$.',
        'Bounds: $\\max(n(A),n(B)) \\le n(A\\cup B) \\le n(A)+n(B)$ and $n(A\\cap B) \\le \\min(n(A),n(B))$.',
      ],
      exampleLatex: 'Max $n(A\\cap B)$ for $n(U)=50, n(A)=30, n(B)=25$ is $\\min(30,25)=25$; min is $30+25-50=5$.',
    },
    {
      id: 'complement-demorgan',
      code: '04 · COMPLEMENT',
      section: 'sets',
      shape: 'venn-capsule',
      title: "Complement, Difference & De Morgan's Laws",
      subtitle: 'Negation & Relative Difference',
      formulas: [
        { label: 'Complement', latex: "$A' = U - A = \\{x\\in U : x\\notin A\\}$, $(A')'=A$" },
        { label: "De Morgan's", latex: "$(A \\cup B)' = A' \\cap B'$, $(A \\cap B)' = A' \\cup B'$" },
        { label: 'Difference', latex: "$A - B = A \\cap B' = A - (A\\cap B)$, $n(A-B) = n(A)-n(A\\cap B)$" },
        { label: 'Identity', latex: "$A \\cup A' = U$, $A \\cap A' = \\emptyset$, $U'=\\emptyset$, $\\emptyset'=U$" },
      ],
      traps: [
        '$A - B \\neq B - A$ in general; $(A - B) \\cap (B - A) = \\emptyset$ always.',
        '$A \\subseteq B \\iff B\' \\subseteq A\'$ (order reverses under complement!).',
      ],
      exampleLatex: "Neither $A$ nor $B$ equals $n(U) - n(A \\cup B) = n(A' \\cap B')$.",
    },
    {
      id: 'algebraic-laws',
      code: '05 · SET LAWS',
      section: 'sets',
      shape: 'set-braces',
      title: 'Algebraic Properties & Symmetric Difference',
      subtitle: 'Distributive, Absorption & $A \\Delta B$',
      formulas: [
        {
          label: 'Distributive',
          latex: '$A\\cup(B\\cap C)=(A\\cup B)\\cap(A\\cup C)$; $A\\cap(B\\cup C)=(A\\cap B)\\cup(A\\cap C)$',
        },
        { label: 'Absorption', latex: '$A \\cup (A \\cap B) = A$; $A \\cap (A \\cup B) = A$' },
        { label: 'Idempotent', latex: '$A \\cup A = A$; $A \\cap A = A$' },
        {
          label: 'Sym. Diff.',
          latex: '$A \\Delta B = (A - B) \\cup (B - A) = (A \\cup B) - (A \\cap B)$',
        },
        { label: 'Count', latex: '$n(A \\Delta B) = n(A) + n(B) - 2n(A \\cap B)$' },
      ],
      traps: [
        'Symmetric difference is associative and commutative: $(A\\Delta B)\\Delta C = A\\Delta(B\\Delta C)$.',
        '$A \\Delta A = \\emptyset$ and $A \\Delta \\emptyset = A$.',
      ],
      exampleLatex: 'If $A=\\{1,2,3\\}$ and $B=\\{3,4,5\\}$, then $A\\Delta B = \\{1,2,4,5\\}$ ($n=4$).',
    },
    {
      id: 'cartesian-relations',
      code: '06 · RELATIONS',
      section: 'relations',
      shape: 'relation-arcs',
      title: 'Cartesian Product & Total Relations',
      subtitle: 'Ordered Pairs & Subsets of $A \\times B$',
      formulas: [
        { label: 'Product', latex: '$A \\times B = \\{(a, b) : a \\in A,\\ b \\in B\\}$, $n(A\\times B) = n(A)\\cdot n(B)$' },
        { label: 'Relation', latex: '$R \\subseteq A \\times B$; Domain $\\subseteq A$, Range $\\subseteq B$' },
        { label: 'Total Count', latex: 'Relations from $A$ to $B = 2^{mn}$ ($m=n(A),\\ n=n(B)$)' },
        { label: 'Inverse', latex: '$R^{-1} = \\{(b, a) : (a, b) \\in R\\}$, $\\text{Dom}(R^{-1})=\\text{Range}(R)$' },
      ],
      traps: [
        'If $A \\neq B$ and both non-empty, $A \\times B \\neq B \\times A$, though $n(A \\times B) = n(B \\times A)$.',
        'On a single set $A$ with $n$ elements, total relations $= 2^{n^2}$ (including empty $\\emptyset$ and universal $A\\times A$).',
      ],
      exampleLatex: 'If $n(A)=2, n(B)=3$, non-empty relations from $A$ to $B = 2^{6} - 1 = 63$.',
    },
    {
      id: 'reflexive-irreflexive',
      code: '07 · REFLEXIVE',
      section: 'relations',
      shape: 'equivalence-loop',
      title: 'Reflexive, Irreflexive & Identity Relations',
      subtitle: 'Self-Loops $(a, a)$ on Set $A$ ($|A| = n$)',
      formulas: [
        { label: 'Identity', latex: '$I_A = \\{(a, a) : a \\in A\\}$ (smallest reflexive relation)' },
        { label: 'Reflexive', latex: '$\\forall a \\in A,\\ (a, a) \\in R \\iff I_A \\subseteq R$' },
        { label: 'Irreflexive', latex: '$\\forall a \\in A,\\ (a, a) \\notin R$' },
        { label: 'Counts', latex: 'Reflexive $= 2^{n^2 - n}$; Irreflexive $= 2^{n^2 - n}$' },
      ],
      traps: [
        '"Not reflexive" does NOT mean "irreflexive"—a relation can have *some* $(a,a)$ and miss others (neither!).',
        'Every reflexive relation is automatically non-empty when $A \\neq \\emptyset$.',
      ],
      exampleLatex: 'For $n=3$, $3$ diagonal pairs are fixed, leaving $9-3=6$ free pairs: $2^6 = 64$ reflexive relations.',
    },
    {
      id: 'symmetric-antisymmetric',
      code: '08 · SYMMETRY',
      section: 'relations',
      shape: 'relation-arcs',
      title: 'Symmetric, Asymmetric & Antisymmetric',
      subtitle: 'Two-Way Pair Rules ($|A| = n$)',
      formulas: [
        { label: 'Symmetric', latex: '$(a, b) \\in R \\implies (b, a) \\in R \\iff R = R^{-1}$' },
        { label: 'Sym. Count', latex: 'Symmetric relations on $A = 2^{n(n+1)/2}$' },
        { label: 'Antisymmetric', latex: '$(a, b)\\in R \\land (b, a)\\in R \\implies a = b$' },
        { label: 'Antisym. Count', latex: 'Antisymmetric relations $= 2^n \\cdot 3^{n(n-1)/2}$' },
        { label: 'Asymmetric', latex: '$(a, b)\\in R \\implies (b, a)\\notin R$ (irreflexive + antisymmetric)' },
      ],
      traps: [
        'Identity $I_A$ and empty relation $\\emptyset$ are BOTH symmetric AND antisymmetric!',
        'Reflexive + Symmetric count $= 2^{n(n-1)/2}$ (diagonal fixed, only upper triangle chosen).',
      ],
      exampleLatex: 'For $n=3$: symmetric $= 2^{6} = 64$; reflexive + symmetric $= 2^3 = 8$.',
    },
    {
      id: 'transitive-equivalence',
      code: '09 · EQUIVALENCE',
      section: 'relations',
      shape: 'equivalence-loop',
      title: 'Transitive, Equivalence & Partitions',
      subtitle: 'Equivalence Classes & Bell Numbers $B_n$',
      formulas: [
        { label: 'Transitive', latex: '$(a, b) \\in R \\land (b, c) \\in R \\implies (a, c) \\in R$' },
        { label: 'Equivalence', latex: '$R$ is Reflexive + Symmetric + Transitive' },
        { label: 'Eq. Class', latex: '$[a] = \\{x \\in A : (x, a) \\in R\\}$; either $[a]=[b]$ or $[a]\\cap[b]=\\emptyset$' },
        { label: 'Bell Count', latex: 'Equivalence relations on $n$ elements: $B_1=1,\\ B_2=2,\\ B_3=5,\\ B_4=15$' },
      ],
      traps: [
        'Vacuous transitivity: if no $(a,b)$ and $(b,c)$ share a middle element $b$, $R$ IS transitive (e.g. $\\emptyset$, $\\{(1,2)\\}$).',
        'Intersection $R_1 \\cap R_2$ of two equivalence relations is ALWAYS equivalence; union $R_1 \\cup R_2$ is NOT always transitive.',
      ],
      exampleLatex: 'Modulo $m$ congruence: $a \\equiv b \\pmod m$ partitions $\\mathbb{Z}$ into $m$ equivalence classes.',
    },
    {
      id: 'function-basics',
      code: '10 · FUNCTIONS',
      section: 'functions',
      shape: 'function-bridge',
      title: 'Functions, Domain, Range & Total Count',
      subtitle: 'Unique Output Rule $f : A \\to B$',
      formulas: [
        { label: 'Rule', latex: '$\\forall x \\in A,\\ \\exists !\\ y \\in B$ such that $(x, y) \\in f$' },
        { label: 'Sets', latex: 'Domain $= A$, Codomain $= B$, $\\text{Range}(f) = f(A) \\subseteq B$' },
        { label: 'Total Count', latex: 'Functions from $A$ ($m$) to $B$ ($n$) $= n^m$' },
        { label: 'Equal Fns', latex: '$f = g \\iff \\text{Dom}(f)=\\text{Dom}(g),\\ \\text{Codom}(f)=\\text{Codom}(g),\\ f(x)=g(x)$' },
      ],
      traps: [
        'Two elements in $A$ CAN map to the same $y \\in B$, but one $x \\in A$ CANNOT map to two $y$ values (Vertical Line Test).',
        'Watch the exponent order: $A \\to B$ has $n^m = |B|^{|A|}$ functions, NOT $m^n$.',
      ],
      exampleLatex: 'If $n(A)=3$ and $n(B)=2$, total functions $f: A \\to B = 2^3 = 8$.',
    },
    {
      id: 'one-one-injective',
      code: '11 · ONE-ONE',
      section: 'functions',
      shape: 'mapping-split',
      title: 'One-One (Injective) vs Many-One',
      subtitle: 'Distinct Inputs $\\Rightarrow$ Distinct Outputs',
      formulas: [
        { label: 'Condition', latex: '$f(x_1) = f(x_2) \\implies x_1 = x_2$ (or $x_1 \\neq x_2 \\implies f(x_1) \\neq f(x_2)$)' },
        { label: 'Calculus Test', latex: 'Strictly increasing ($f\'(x)>0$) or strictly decreasing ($f\'(x)<0$) $\\implies$ 1-1' },
        {
          label: 'Count',
          latex: 'One-one functions $A(m) \\to B(n) = \\begin{cases} ^nP_m = \\frac{n!}{(n-m)!}, & n \\ge m \\\\ 0, & n < m \\end{cases}$',
        },
        { label: 'Many-One', latex: 'Count $= n^m - {^nP_m}$ (for $n \\ge m$)' },
      ],
      traps: [
        'Horizontal Line Test: every horizontal line $y = k$ cuts $y = f(x)$ at most once.',
        'Even functions ($f(-x)=f(x)$) on symmetric domains are always many-one.',
      ],
      exampleLatex: '$f(x)=x^2$ is many-one on $\\mathbb{R}$, but one-one on $[0, \\infty)$.',
    },
    {
      id: 'onto-into',
      code: '12 · ONTO & INTO',
      section: 'functions',
      shape: 'mapping-split',
      title: 'Onto (Surjective) vs Into Functions',
      subtitle: 'Range vs Codomain Coverage',
      formulas: [
        { label: 'Onto', latex: '$\\text{Range}(f) = \\text{Codomain}(B)$ ($\\forall y\\in B,\\ \\exists x\\in A:\\ f(x)=y$)' },
        { label: 'Into', latex: '$\\text{Range}(f) \\subsetneq B$ (at least one $y \\in B$ has no pre-image)' },
        {
          label: 'Onto Count',
          latex: '$\\sum_{r=0}^{n} (-1)^r \\binom{n}{r} (n - r)^m$ for $m \\ge n$ (else $0$)',
        },
        { label: 'Into Count', latex: '$n^m - \\text{Onto count}$' },
      ],
      traps: [
        'Changing only the codomain changes onto/into! $f(x)=x^2$ is onto $[0,\\infty)$ but into $\\mathbb{R}$.',
        'Every odd-degree polynomial $f: \\mathbb{R} \\to \\mathbb{R}$ is onto; even-degree polynomials $\\mathbb{R} \\to \\mathbb{R}$ are into.',
      ],
      exampleLatex: 'For $m=3, n=2$: Onto $= 2^3 - \\binom{2}{1}1^3 = 8 - 2 = 6$; Into $= 8 - 6 = 2$.',
    },
    {
      id: 'bijective-inverse',
      code: '13 · BIJECTION',
      section: 'functions',
      shape: 'function-bridge',
      title: 'Bijective Functions & Inverse $f^{-1}$',
      subtitle: 'One-One + Onto & Invertibility',
      formulas: [
        { label: 'Bijective', latex: 'Both One-One and Onto ($n(A) = n(B) = n$ for finite sets)' },
        { label: 'Count', latex: 'Number of bijections between two $n$-element sets $= n!$' },
        { label: 'Inverse', latex: '$f: A \\to B$ invertible $\\iff f$ is bijective; $f^{-1}: B \\to A$' },
        { label: 'Symmetry', latex: '$f^{-1}(f(x))=x$, $f(f^{-1}(y))=y$; graph reflected across $y = x$' },
      ],
      traps: [
        'Points where $f(x) = x$ lie on $f(x) = f^{-1}(x)$, but $f(x) = f^{-1}(x)$ can also have solutions off $y=x$ if $f$ is decreasing!',
        '$(f^{-1})^{-1} = f$.',
      ],
      exampleLatex: 'On $A=\\{1,2,3\\}$, total bijections $A \\to A = 3! = 6$.',
    },
    {
      id: 'composition-functions',
      code: '14 · COMPOSITION',
      section: 'functions',
      shape: 'composition-chain',
      title: 'Composition of Functions ($f \\circ g$)',
      subtitle: 'Chained Pipeline $X \\xrightarrow{g} Y \\xrightarrow{f} Z$',
      formulas: [
        { label: 'Definition', latex: '$(f \\circ g)(x) = f(g(x))$; exists iff $\\text{Range}(g) \\subseteq \\text{Dom}(f)$' },
        { label: 'Order', latex: 'Generally $f \\circ g \\neq g \\circ f$; Associative: $(h\\circ g)\\circ f = h\\circ(g\\circ f)$' },
        { label: 'Inverse', latex: '$(f \\circ g)^{-1} = g^{-1} \\circ f^{-1}$ (socks-and-shoes rule!)' },
        { label: 'Preserve', latex: '$f, g$ 1-1 $\\implies f\\circ g$ 1-1; $f, g$ onto $\\implies f\\circ g$ onto' },
        {
          label: 'Converse',
          latex: '$f\\circ g$ is 1-1 $\\implies g$ is 1-1; $f\\circ g$ is onto $\\implies f$ is onto',
        },
      ],
      traps: [
        'If $f \\circ g$ is 1-1, the inner function $g$ MUST be 1-1, while $f$ might NOT be 1-1.',
        'If $f \\circ g$ is onto, the outer function $f$ MUST be onto, while $g$ might NOT be onto.',
        'For piecewise $f(g(x))$, track intervals where $g(x)$ crosses $f$\'s breakpoints!',
      ],
      exampleLatex: 'If $g(x)=x^2$ ($\\mathbb{R}\\to[0,\\infty)$) and $f(x)=\\sqrt{x}$, $(f\\circ g)(x)=|x|$, while $(g\\circ f)(x)=x$ ($x\\ge 0$).',
    },
  ],
};

export type FlashSubjectId = 'mathematics' | 'physics' | 'chemistry';

export interface FlashBookUnitEntry {
  id: string;
  unitCode: string;
  title: string;
  subtitle: string;
  shapeHint: string;
  unitData?: FlashUnitMeta;
}

export interface FlashBookSubjectMeta {
  id: FlashSubjectId;
  name: string;
  code: string;
  tagline: string;
  accentGradient: string;
  accentColor: string;
  tintBg: string;
  units: FlashBookUnitEntry[];
}

export const FLASH_BOOK_SUBJECTS: FlashBookSubjectMeta[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    code: 'SUBJ · 01',
    tagline: 'Algebra, Calculus, Coordinate Geometry & Vectors',
    accentGradient: 'linear-gradient(135deg, #6a48eb 0%, #8b6cf7 55%, #d66ac2 100%)',
    accentColor: '#5232d4',
    tintBg: '#f3f0ff',
    units: [
      {
        id: MATH_UNIT_1_FLASHCARDS.id,
        unitCode: 'UNIT 01',
        title: 'Sets, Relations and Functions',
        subtitle:
          'Set representation, Union/Intersection/Complement, Power set, Equivalence relations, One-One, Into, Onto & Composition',
        shapeHint: 'Set Braces · Venn · Mapping Arcs',
        unitData: MATH_UNIT_1_FLASHCARDS,
      },
      {
        id: 'math-unit-2-complex-quadratics',
        unitCode: 'UNIT 02',
        title: 'Complex Numbers & Quadratic Equations',
        subtitle: 'Argand plane, modulus-argument, roots of unity & quadratic relations',
        shapeHint: 'Argand Polar Wheel',
      },
      {
        id: 'math-unit-3-matrices-determinants',
        unitCode: 'UNIT 03',
        title: 'Matrices and Determinants',
        subtitle: 'Matrix algebra, adjoint, inverse, Cramer’s rule & system consistency',
        shapeHint: '[ Matrix Bracket Grid ]',
      },
      {
        id: 'math-unit-4-pnc-binomial',
        unitCode: 'UNIT 04',
        title: 'Permutations, Combinations & Binomial',
        subtitle: 'Counting principles, circular arrangements, general & middle terms',
        shapeHint: 'Pascal Triangle Lattice',
      },
    ],
  },
  {
    id: 'physics',
    name: 'Physics',
    code: 'SUBJ · 02',
    tagline: 'Mechanics, Electrodynamics, Optics & Modern Physics',
    accentGradient: 'linear-gradient(135deg, #d61f84 0%, #ee64ac 58%, #f7bddd 100%)',
    accentColor: '#c7006d',
    tintBg: '#fdf2f8',
    units: [
      {
        id: PHY_UNIT_1_FLASHCARDS.id,
        unitCode: 'UNIT 01',
        title: 'Units and Measurements',
        subtitle:
          'SI base & derived units, least count, significant figures, error propagation & dimensional analysis',
        shapeHint: 'SI Wheel · Vernier · [M L T]',
        unitData: PHY_UNIT_1_FLASHCARDS,
      },
      {
        id: 'phy-unit-2-kinematics',
        unitCode: 'UNIT 02',
        title: 'Kinematics & Laws of Motion',
        subtitle: 'Motion graphs, projectile trajectories, NLM & friction free-body rules',
        shapeHint: 'Parabolic Trajectory Frame',
      },
      {
        id: 'phy-unit-3-electrostatics',
        unitCode: 'UNIT 03',
        title: 'Electrostatics & Capacitance',
        subtitle: 'Gauss law shells, electric potential, dipole & capacitor networks',
        shapeHint: 'Concentric Field Shells',
      },
      {
        id: 'phy-unit-4-optics',
        unitCode: 'UNIT 04',
        title: 'Ray & Wave Optics',
        subtitle: 'Lens maker, prism deviation, YDSE fringes & diffraction',
        shapeHint: 'Prism & Lens Geometry',
      },
    ],
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    code: 'SUBJ · 03',
    tagline: 'Physical, Organic Mechanisms & Inorganic Trends',
    accentGradient: 'linear-gradient(135deg, #1f9d61 0%, #4cc25c 58%, #bfe9d2 100%)',
    accentColor: '#15803d',
    tintBg: '#ecfdf3',
    units: [
      {
        id: CHEM_UNIT_1_FLASHCARDS.id,
        unitCode: 'UNIT 01',
        title: 'Some Basic Concepts in Chemistry',
        subtitle:
          "Matter, Dalton's theory, atom/molecule/compound, laws of combination, mole concept, % composition & stoichiometry",
        shapeHint: 'Mole Hub · Empirical · POAC',
        unitData: CHEM_UNIT_1_FLASHCARDS,
      },
      {
        id: 'chem-unit-2-atomic-bonding',
        unitCode: 'UNIT 02',
        title: 'Atomic Structure & Chemical Bonding',
        subtitle: 'Bohr orbitals, quantum numbers, VSEPR shapes, MOT & hybridization',
        shapeHint: 'Orbital & VSEPR Polygons',
      },
      {
        id: 'chem-unit-3-thermodynamics-eq',
        unitCode: 'UNIT 03',
        title: 'Thermodynamics & Equilibrium',
        subtitle: 'Enthalpy, Gibbs free energy, Kp/Kc, buffer & solubility product',
        shapeHint: 'PV-Cycle Loop Frame',
      },
      {
        id: 'chem-unit-4-organic-goc',
        unitCode: 'UNIT 04',
        title: 'General Organic Chemistry & Hydrocarbons',
        subtitle: 'Inductive/resonance effects, aromaticity, isomerism & reaction pathways',
        shapeHint: 'Benzene Hexagon Ring',
      },
    ],
  },
];
