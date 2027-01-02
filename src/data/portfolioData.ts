export type ProjectCategory =
  | 'All'
  | 'Clinical & AI'
  | 'Creative Web'
  | 'Games & Labs';

export type PlayableGameId =
  | 'prism-light'
  | 'memory-match'
  | 'wind-tunnel'
  | 'bug-hunter'
  | 'gravity-flip'
  | 'magnetic-ball'
  | 'canvas-snake';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  client: string;
  year: string;
  category: Exclude<ProjectCategory, 'All'>;
  discipline: string;
  summary: string;
  challenge: string;
  outcome: string;
  image: string;
  accentHex: string;
  tools: string[];
  linkLabel: string;
  linkUrl: string;
  standaloneUrl?: string;
  pagesUrl?: string;
  isPublishedOnPages?: boolean;
  playableId?: PlayableGameId;
  repoUrl?: string;
  metrics: ProjectMetric[];
  featuredSpan: 'wide' | 'standard';
  tunnelDepth: number;
  tunnelLane: number;
  tunnelElevation: number;
}

export interface ExtraRepoLink {
  name: string;
  note: string;
  url: string;
  isLive?: boolean;
}

export interface CarouselStatSlide {
  id: string;
  tag: string;
  shortTitle: string;
  headline: string;
  metric: string;
  detail: string;
  tags: string[];
}

export interface SkillGroup {
  id: string;
  title: string;
  countLabel: string;
  items: Array<{
    name: string;
    note?: string;
  }>;
}

export interface OwnerProfile {
  name: string;
  brand: string;
  monogram: string;
  role: string;
  company: string;
  location: string;
  timezone: string;
  bio: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  portraitDataUrl?: string;
}

export const DEFAULT_PROFILE: OwnerProfile = {
  name: 'Chitrarup Guha',
  brand: 'Profet',
  monogram: 'CG',
  role: 'BCA & DMLT Student · Aspiring Data Analyst',
  company: 'SVIMS & George Telegraph',
  location: 'South Kolkata · Rajpur Sonarpur, IN',
  timezone: 'Asia/Kolkata',
  bio: 'Building intelligent healthcare software where AI, laboratory science, and engineering intersect. Six months of AccuHealth clinical lab training powering computer vision and data analytics builds. Scroll to fly through the work.',
  email: 'chitrarupg@gmail.com',
  githubUrl: 'https://github.com/ChitrarupGuha',
  linkedinUrl: '',
  portraitDataUrl: '/assets/aistudio/image_5fa626e0.png',
};

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'nucleimapper',
    index: '01',
    title: 'NucleiMapper',
    client: 'Clinical AI · Computer Vision',
    year: '2026',
    category: 'Clinical & AI',
    discipline: 'ResNet18 · FastAPI · Python',
    summary:
      '10-class WBC CNN trained on real clinical blood smear images—built and validated from hands-on CBC bench experience at AccuHealth.',
    challenge:
      'Generic public leukocyte datasets lack the staining variance and preparation artifacts seen in real diagnostic laboratory slides.',
    outcome:
      'Trained a ResNet18 classifier served via FastAPI reaching 89.81% validation accuracy across 10 white blood cell classes.',
    image: '/src/assets/images/project_microscopy_atlas_1798292972115.jpg',
    accentHex: '#32C766',
    tools: ['ResNet18', 'FastAPI', 'Python'],
    linkLabel: 'View on GitHub',
    linkUrl: 'https://github.com/ChitrarupGuha/NucleiMapper',
    metrics: [
      { label: 'Validation Accuracy', value: '89.81%' },
      { label: 'WBC Classes', value: '10' },
      { label: 'Validation Source', value: 'AccuHealth Smears' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.2,
    tunnelLane: -0.76,
    tunnelElevation: -0.16,
  },
  {
    id: 'gesturizer',
    index: '02',
    title: 'Gesturizer',
    client: 'TechZeathon HackFest · 2nd Place',
    year: '2025',
    category: 'Clinical & AI',
    discipline: 'MediaPipe · Web Speech · JavaScript',
    summary:
      'Browser-native ASL A–Z + 0–9 recognition with real-time 21-point hand tracking, speller terminal, and live speech output—zero install needed.',
    challenge:
      'Assistive sign-language translators often depend on heavy server round-trips that introduce lag and break privacy.',
    outcome:
      'Engineered an entirely client-side MediaPipe + Web Speech pipeline awarded 2nd Place at TechZeathon HackFest.',
    image: '/src/assets/images/project_creative_web_1798292971648.jpg',
    accentHex: '#4A96FF',
    tools: ['MediaPipe', 'Web Speech', 'JavaScript'],
    linkLabel: 'Open Live Demo',
    linkUrl: 'https://chitrarupguha.github.io/TechZeathon/',
    metrics: [
      { label: 'Hackathon Award', value: '2nd Place' },
      { label: 'Hand Landmarks', value: '21-pt' },
      { label: 'Runtime', value: '100% Client' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.34,
    tunnelLane: 0.78,
    tunnelElevation: 0.14,
  },
  {
    id: 'symmetry-canvas',
    index: '03',
    title: 'Symmetry Canvas',
    client: 'Creative · Generative Art',
    year: '2026',
    category: 'Creative Web',
    discipline: 'p5.js · Canvas · JavaScript',
    summary:
      'Browser-based generative mandala studio featuring 2 to 12 adjustable symmetry axes, per-axis mirror reflection, custom brushes, and instant PNG export.',
    challenge:
      'Keep crisp, zero-latency radial mirroring at high stroke speeds inside a lightweight browser canvas.',
    outcome:
      'Delivered a zero-dependency generative studio deployed on GitHub Pages with instant high-DPI PNG downloads.',
    image: '/src/assets/images/project_data_pipeline_1798292973161.jpg',
    accentHex: '#10B981',
    tools: ['p5.js', 'JavaScript', 'Canvas'],
    linkLabel: 'Open Live Demo',
    linkUrl: 'https://chitrarupguha.github.io/Sketch_Canvas/',
    repoUrl: 'https://github.com/ChitrarupGuha/Sketch_Canvas',
    metrics: [
      { label: 'Symmetry Axes', value: '2–12' },
      { label: 'Server Dependency', value: 'Zero' },
      { label: 'Export Format', value: 'Instant PNG' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.48,
    tunnelLane: -0.78,
    tunnelElevation: 0.2,
  },
  {
    id: 'prism-light',
    index: '04',
    title: 'Prism Light 2.0',
    client: 'Puzzle Game · Optics',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML5 Canvas · Optics · JavaScript',
    summary:
      'Interactive laser-optics puzzle game with reflection, splitters, color filters, progressive levels, and a sandbox mode built on HTML5 Canvas.',
    challenge:
      'Prevent floating-point ray reflection drift across chained multi-mirror optical cavities.',
    outcome:
      'Implemented exact surface-normal reflection clamping, multi-level progression, and a custom sandbox builder.',
    image: '/src/assets/images/game_prism_light_1798296816802.jpg',
    accentHex: '#32C766',
    tools: ['HTML5 Canvas', 'Optics', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/prism-light.html',
    standaloneUrl: './games/prism-light.html',
    pagesUrl: 'https://chitrarupguha.github.io/Laser-Light-Strategy-game/',
    isPublishedOnPages: false,
    playableId: 'prism-light',
    repoUrl: 'https://github.com/ChitrarupGuha/Laser-Light-Strategy-game',
    metrics: [
      { label: 'Modes', value: 'Levels + Sandbox' },
      { label: 'Engine', value: 'Canvas 2D' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.62,
    tunnelLane: 0.76,
    tunnelElevation: -0.18,
  },
  {
    id: 'memory-match-pro',
    index: '05',
    title: 'Memory Match Pro',
    client: 'Card Game · Focus',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML · CSS 3D · JavaScript',
    summary:
      'Fast, clean browser card-matching game featuring crisp 3D flip animations, themed emoji decks, move tracking, and responsive touch play.',
    challenge:
      'Deliver zero-jitter 3D card flips and responsive multi-grid layouts across phone and desktop viewports.',
    outcome:
      'Shipped multiple grid difficulties with persistent high scores on GitHub Pages and local standalone play.',
    image: '/src/assets/images/game_memory_match_1798296816320.jpg',
    accentHex: '#4A96FF',
    tools: ['HTML', 'CSS 3D', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/memory-match-pro.html',
    standaloneUrl: './games/memory-match-pro.html',
    pagesUrl: 'https://chitrarupguha.github.io/Memory-Match-Pro/',
    isPublishedOnPages: false,
    playableId: 'memory-match',
    repoUrl: 'https://github.com/ChitrarupGuha/Memory-Match-Pro',
    metrics: [
      { label: 'Grids', value: 'Multi-Size' },
      { label: 'Best Scores', value: 'Saved Local' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.72,
    tunnelLane: -0.74,
    tunnelElevation: 0.1,
  },
  {
    id: 'wind-tunnel-lab',
    index: '06',
    title: 'Wind Tunnel Lab',
    client: 'Physics Lab · Simulation',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'Canvas 2D · Physics · JavaScript',
    summary:
      'Interactive 2D aerodynamic simulation exploring pressure and velocity fields, particle streamlines, Reynolds number, and dynamic pressure.',
    challenge:
      'Render responsive streamline flow around airfoil geometry smoothly on both desktop and mobile browsers.',
    outcome:
      'Built real-time particle advection and interactive Reynolds controls running smoothly at 60fps.',
    image: '/src/assets/images/game_wind_tunnel_1798296815745.jpg',
    accentHex: '#10B981',
    tools: ['Canvas 2D', 'Physics', 'JavaScript'],
    linkLabel: 'Open Simulation',
    linkUrl: './games/wind-tunnel-lab.html',
    standaloneUrl: './games/wind-tunnel-lab.html',
    pagesUrl: 'https://chitrarupguha.github.io/wind-tunnel-lab/',
    isPublishedOnPages: false,
    playableId: 'wind-tunnel',
    repoUrl: 'https://github.com/ChitrarupGuha/wind-tunnel-lab',
    metrics: [
      { label: 'Flow', value: 'Laminar Trails' },
      { label: 'Telemetry', value: 'Reynolds · q' },
      { label: 'Playable', value: 'Interactive Sim' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.82,
    tunnelLane: 0.72,
    tunnelElevation: -0.1,
  },
  {
    id: '404-bug-hunter',
    index: '07',
    title: '404: Bug Hunter',
    client: 'Platformer · Debugging',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML5 Canvas · Platformer · JavaScript',
    summary:
      'Code-themed platformer where you play as Byte patching classic programming bugs—Infinite Loop, Memory Leak, Stack Overflow, and BSOD boss.',
    challenge:
      'Keep non-blocking collision updates and RAM leak bar mechanics smooth at 60fps in pure HTML5 Canvas.',
    outcome:
      'Patched gameplay loop with responsive platformer physics playable directly in the built-in arcade or full standalone page.',
    image: '',
    accentHex: '#22D3EE',
    tools: ['HTML5 Canvas', 'Platformer', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/404-bug-hunter.html',
    standaloneUrl: './games/404-bug-hunter.html',
    isPublishedOnPages: false,
    playableId: 'bug-hunter',
    metrics: [
      { label: 'RAM Bar', value: 'Non-Blocking' },
      { label: 'Engine', value: 'Canvas 2D' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.9,
    tunnelLane: -0.7,
    tunnelElevation: 0.14,
  },
  {
    id: 'gravity-flip',
    index: '08',
    title: 'Gravity Flip',
    client: 'Puzzle Platformer · Physics',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML5 Canvas · Physics · JavaScript',
    summary:
      'Precision gravity-inversion puzzle platformer across 30 crafted chambers with ceiling/floor spikes, golden keys, and unlockable exit portals.',
    challenge:
      'Resolve crisp polarity inversion transitions and tight chamber portal hitboxes across 30 handcrafted levels.',
    outcome:
      'Delivered 30 playable chambers with Level 14 fixes included, playable both inline and fullscreen.',
    image: '',
    accentHex: '#38BDF8',
    tools: ['HTML5 Canvas', 'Physics', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/gravity-flip.html',
    standaloneUrl: './games/gravity-flip.html',
    isPublishedOnPages: false,
    playableId: 'gravity-flip',
    metrics: [
      { label: 'Levels', value: '30 Chambers' },
      { label: 'Fixes', value: 'Level 14 Fixed' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.94,
    tunnelLane: 0.72,
    tunnelElevation: -0.14,
  },
  {
    id: 'magnetic-ball',
    index: '09',
    title: 'Magnetic Ball',
    client: 'Physics Puzzle · Sandbox',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML5 Canvas · Vectors · JavaScript',
    summary:
      'Attract-and-repel physics puzzler where magnetic polarity tethers pull spheres, push crates onto floor switches, and unlock level goals.',
    challenge:
      'Balance magnetic tether force curves with box-pushing inertia on both mouse and phone touch input.',
    outcome:
      'Shipped vector-driven attract/repel mechanics with touch controls and interactive mini demo.',
    image: '',
    accentHex: '#F97316',
    tools: ['HTML5 Canvas', 'Vectors', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/magnetic-ball.html',
    standaloneUrl: './games/magnetic-ball.html',
    isPublishedOnPages: false,
    playableId: 'magnetic-ball',
    metrics: [
      { label: 'Polarity', value: 'Attract / Repel' },
      { label: 'Controls', value: 'Touch Ready' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.97,
    tunnelLane: -0.68,
    tunnelElevation: 0.08,
  },
  {
    id: 'canvas-snake',
    index: '10',
    title: 'Minimalist Canvas Snake',
    client: 'Arcade Game · Classic',
    year: '2026',
    category: 'Games & Labs',
    discipline: 'HTML5 Canvas · Arcade · JavaScript',
    summary:
      'Clean 4-mode arcade Snake featuring Classic, Wraparound, Speed Ramp, and Obstacle arenas with pause support and saved per-mode high scores.',
    challenge:
      'Keep directional input queueing responsive on fast ticks and swipe gestures on phones.',
    outcome:
      'Built 4 distinct arena rulesets with per-mode score persistence and instant mini play.',
    image: '',
    accentHex: '#32C766',
    tools: ['HTML5 Canvas', 'Arcade', 'JavaScript'],
    linkLabel: 'Open Full Game',
    linkUrl: './games/canvas-snake.html',
    standaloneUrl: './games/canvas-snake.html',
    isPublishedOnPages: false,
    playableId: 'canvas-snake',
    metrics: [
      { label: 'Arena Modes', value: '4 Modes' },
      { label: 'Scores', value: 'Saved Per Mode' },
      { label: 'Playable', value: 'Mini + Full' },
    ],
    featuredSpan: 'standard',
    tunnelDepth: 0.99,
    tunnelLane: 0.68,
    tunnelElevation: -0.06,
  },
];

export const MORE_REPOS: ExtraRepoLink[] = [
  {
    name: 'Anime-FyMe',
    note: 'Live Demo',
    url: 'https://chitrarupguha.github.io/Anime-FyMe/',
    isLive: true,
  },
  {
    name: 'HelixForge',
    note: 'DNA text encoder',
    url: 'https://github.com/ChitrarupGuha/HelixForge',
  },
  {
    name: 'Volt-orchestrator',
    note: 'Multi-agent EV dashboard',
    url: 'https://github.com/ChitrarupGuha/Volt-orchestrator',
  },
  {
    name: 'NFC-Workflow',
    note: 'Client-side encryption',
    url: 'https://github.com/ChitrarupGuha/NFC-Workflow',
  },
];

export const CAROUSEL_STATS: CarouselStatSlide[] = [
  {
    id: 'skills-loading',
    tag: 'Core Toolkit',
    shortTitle: 'Core Stack',
    headline: 'Balancing programming and real lab bench skill.',
    metric: '4 Areas',
    detail:
      'Active hands-on growth across Python, JavaScript, MediaPipe computer vision, and clinical laboratory procedures practiced during AccuHealth internships.',
    tags: ['Python', 'JavaScript', 'MediaPipe', 'Clinical Lab'],
  },
  {
    id: 'academic',
    tag: 'Academic Record',
    shortTitle: 'B+ Standing',
    headline: 'Science roots powering dual degree execution.',
    metric: 'B+',
    detail:
      'Completed Madhyamik in 2022 and Higher Secondary in 2024 (PCB track), now applying analytical discipline across both BCA and DMLT.',
    tags: ['Madhyamik 2022', 'HS 2024 PCB', 'SVIMS', 'George Telegraph'],
  },
  {
    id: 'project-growth',
    tag: 'Project Growth',
    shortTitle: '+10 Builds',
    headline: 'Consistent shipping since 2024.',
    metric: '10+',
    detail:
      'Ten or more practical builds shipped—from clinical AI classifiers and browser accessibility apps to generative canvas tools and interactive 3D interfaces.',
    tags: ['NucleiMapper', 'Gesturizer', 'Pixel Studio v10', 'Symmetry Canvas'],
  },
  {
    id: 'nucleimapper',
    tag: 'NucleiMapper',
    shortTitle: 'WBC AI',
    headline: '10-class blood smear analysis in training.',
    metric: '89.81%',
    detail:
      'ResNet18 + FastAPI CNN classifier reaching 89.81% validation accuracy on real stained blood smears collected from clinical laboratory work.',
    tags: ['ResNet18', 'FastAPI', 'Real Smears', '89.81% Val Acc'],
  },
  {
    id: 'lab-internship',
    tag: 'Lab Internship',
    shortTitle: 'AccuHealth ×2',
    headline: 'Six months inside a live diagnostic laboratory.',
    metric: '6mo',
    detail:
      'Completed two AccuHealth internships running CBC, HbA1c, blood grouping, smear making & staining, culture testing, prothrombin time, and reporting.',
    tags: ['CBC · HbA1c', 'Smear Staining', 'Culture Tests', 'PT'],
  },
  {
    id: 'parallel-tracks',
    tag: 'Parallel Tracks',
    shortTitle: '3 Tracks',
    headline: 'BCA, DMLT, and industry certifications together.',
    metric: '3×',
    detail:
      'Running three demanding tracks side by side since 2024: Bachelor of Computer Applications, Diploma in Medical Lab Technology, and Cisco/Google certs.',
    tags: ['BCA', 'DMLT', '7 Certifications'],
  },
  {
    id: 'timeline',
    tag: 'Journey Timeline',
    shortTitle: '2022 → 2026',
    headline: 'Steady upward momentum toward Data Analytics.',
    metric: 'Climbing',
    detail:
      'From foundational PCB studies in 2022 to clinical internships, hackathons (2nd Place TechZeathon), and focused Data Science & Analytics certifications in 2026.',
    tags: ['2022 Base', '2024 Dual Track', '2025 Internships', '2026 AI & Data'],
  },
  {
    id: 'stack-status',
    tag: 'Stack Status',
    shortTitle: 'Full Toolkit',
    headline: 'Verified tools ready for real-world builds.',
    metric: 'All Active',
    detail:
      'Working fluidly across Python, JavaScript, Docker, MediaPipe, Canvas API, Git/GitHub, and structured clinical data workflows.',
    tags: ['Python', 'JS', 'Docker', 'MediaPipe'],
  },
];

export const CAPABILITIES = [
  {
    number: '01',
    title: 'BCA — SVIMS (Since 2024)',
    description:
      'Bachelor of Computer Applications focused on software engineering, algorithms, relational SQL databases, and web systems.',
  },
  {
    number: '02',
    title: 'DMLT — George Telegraph (Since 2024)',
    description:
      'Diploma in Medical Laboratory Technology covering diagnostic pathology, hematology, smear staining, and clinical workflows.',
  },
  {
    number: '03',
    title: 'AccuHealth Diagnostics (2 Internships · 6mo)',
    description:
      'Six months of live diagnostic lab operations: CBC, HbA1c, blood grouping, smear making & staining, culture testing, and prothrombin time.',
  },
  {
    number: '04',
    title: 'Data Analytics & Clinical AI',
    description:
      'Combining Python, Pandas, SQL, ResNet18 CNN training, and MediaPipe computer vision to turn messy healthcare data into reliable tools.',
  },
];

export interface StudioMetric {
  value: string;
  label: string;
  target: number;
  decimals: number;
  suffix: string;
  onlySuffixAtEnd?: boolean;
}

export const STUDIO_METRICS: StudioMetric[] = [
  {
    value: '6 mo',
    label: 'AccuHealth Lab Internships',
    target: 6,
    decimals: 0,
    suffix: ' mo',
  },
  {
    value: '7',
    label: 'Cisco & Google Certifications',
    target: 7,
    decimals: 0,
    suffix: '',
  },
  {
    value: '10+',
    label: 'Shipped Builds Since 2024',
    target: 10,
    decimals: 0,
    suffix: '+',
    onlySuffixAtEnd: true,
  },
  {
    value: '89.81%',
    label: 'NucleiMapper Val Accuracy',
    target: 89.81,
    decimals: 2,
    suffix: '%',
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'technical',
    title: 'Technical',
    countLabel: '9 Skills',
    items: [
      { name: 'Python', note: 'Primary' },
      { name: 'JavaScript', note: 'Primary' },
      { name: 'HTML · CSS' },
      { name: 'Canvas API' },
      { name: 'Web Workers' },
      { name: 'p5.js' },
      { name: 'Flask · Pandas' },
      { name: 'C · C++' },
      { name: 'Linux · Bash' },
    ],
  },
  {
    id: 'ai-ml',
    title: 'AI · ML · Vision',
    countLabel: '7 Skills',
    items: [
      { name: 'MediaPipe', note: 'Shipped' },
      { name: 'Gemini AI API', note: 'Shipped' },
      { name: 'Computer Vision' },
      { name: 'CNN Training', note: 'Active' },
      { name: 'Model Checkpointing' },
      { name: 'Morphological Analysis' },
      { name: 'Dataset Curation' },
    ],
  },
  {
    id: 'clinical',
    title: 'Clinical Lab',
    countLabel: '8 Skills',
    items: [
      { name: 'CBC · HbA1c', note: 'Machine Op' },
      { name: 'Blood Grouping' },
      { name: 'Smear Making · Staining' },
      { name: 'Culture (Urine/Stool/Sputum)' },
      { name: 'Prothrombin Time' },
      { name: 'Centrifuge Operation' },
      { name: 'WBC Morphology Reading' },
      { name: 'Data Entry · Reporting' },
    ],
  },
  {
    id: 'certs',
    title: 'Certifications & Tools',
    countLabel: '7 Certs · 6 Tools',
    items: [
      { name: 'Cisco · Data Science', note: '2026' },
      { name: 'Cisco · Modern AI', note: '2026' },
      { name: 'Cisco · Analytics', note: '2026' },
      { name: 'Cisco · Data Careers', note: '2026' },
      { name: 'Cisco · AI & ML', note: '2026' },
      { name: 'Google · Python Crash Course', note: 'Active' },
      { name: 'FSB · Python Fundamentals' },
      { name: 'VS Code · Git · Docker' },
    ],
  },
];
