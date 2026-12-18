// Everything you might want to edit lives in this file.
// The room reads it on load, so no other code needs touching.

export const GITHUB_USER = 'joerobson22';

export const LINKS = {
  github: 'https://github.com/joerobson22',
  linkedin: 'https://www.linkedin.com/in/joe-robson-785b4a335/',
  cv: 'documents/Joe_Robson_CV.pdf',
  classic: 'classic.html',
};

// ---------------------------------------------------------------------------
// Projects shown on the monitor.
// Public, non-fork GitHub repos are pulled in live. Make a repo private
// (or add `hide: true` below) to keep it off the screen.
// ---------------------------------------------------------------------------

// Tweaks for GitHub repos, keyed by repo name (case-insensitive).
// Any field here wins over what GitHub returns.
export const REPO_OVERRIDES = {
  'fpl-simulator': {
    title: 'FPL Simulator',
    thumb: 'images/thumbnails/fpl-simulator.png',
    tags: 'Java · C++ · Python',
    description: 'Simulate past Premier League seasons while managing your own Fantasy team.',
    featured: true,
  },
  'portfolio-website': {
    title: 'Portfolio Website',
    thumb: 'images/thumbnails/website.png',
    tags: 'Three.js · HTML · CSS',
    description: "What you're looking at right now!",
  },
  chess: {
    thumb: 'images/thumbnails/chess.png',
    tags: 'Java',
    description: "Standard vanilla computer science project. It's chess.",
  },
  'cache-noisettes': {
    title: 'Cache Noisettes',
    thumb: 'images/thumbnails/cachenoisettes.png',
    tags: 'Java',
    description: 'French puzzle game about squirrels and nuts. Made for an Easter project at university.',
  },
  'journey-planner': {
    title: 'Journey Planner',
    thumb: 'images/thumbnails/journeyplanner.png',
    tags: 'Java',
    description: "Dijkstra's algorithm planning the fastest routes through the Manchester Metrolink.",
    hide: true,
  },
  poker: {
    thumb: 'images/thumbnails/poker.png',
    tags: 'C#',
    description: "Single player Texas Hold 'em Poker for my A Level Computer Science NEA.",
  },
};

// Projects that don't live on GitHub (itch.io games, client work).
export const EXTRA_PROJECTS = [
  {
    title: 'CRUB',
    year: 2026,
    url: 'https://loominggoblin.itch.io/crub',
    thumb: 'images/thumbnails/CRUB.png',
    tags: 'Godot',
    description: "Video game recreation (and expansion) of a 'push your luck' card game I invented.",
    source: 'itch.io',
  },
  {
    title: 'RINGMIND',
    year: 2026,
    url: 'http://ringmind.org/',
    thumb: 'images/thumbnails/ringmind.png',
    tags: 'Java',
    description: 'Planetary ring simulation managed by Bron Szerszynski.',
    source: 'ringmind.org',
  },
  {
    title: 'Paws and Progress',
    year: 2025,
    url: 'https://loominggoblin.itch.io/paws-and-progress',
    thumb: 'images/thumbnails/pawsandprogress.png',
    tags: 'Godot',
    description: 'A productivity app about walking different animals through relaxing scenery while you work.',
    source: 'itch.io',
  },
  {
    title: 'AI vs Family',
    year: 2023,
    url: 'https://loominggoblin.itch.io/ai',
    thumb: 'images/thumbnails/aivsfamily.png',
    tags: 'Godot',
    description: 'Made in 2 days for the 2023 Wowie Game Jam. Ranked in the top 100 of 1,000 entries.',
    source: 'itch.io',
  },
  {
    title: 'VAFS',
    year: 2023,
    url: 'https://loominggoblin.itch.io/very-accurate-football-simulator-vafs',
    thumb: 'images/thumbnails/vafs.png',
    tags: 'Godot',
    description: 'Very Accurate Football Simulator: a (slightly dodgy) top-down football sim.',
    source: 'itch.io',
  },
];

// Used only if the GitHub API can't be reached (offline, rate limited).
export const FALLBACK_REPOS = [
  { name: 'FPL-Simulator', year: 2025 },
  { name: 'Portfolio-Website', year: 2025 },
  { name: 'Chess', year: 2025 },
  { name: 'Cache-Noisettes', year: 2025 },
  { name: 'Poker', year: 2024 },
];

// ---------------------------------------------------------------------------
// Shelf items. The lower shelf shows a caption on hover; the top shelf
// holds trinkets that just hop.
// ---------------------------------------------------------------------------
export const SHELF_CAPTIONS = {
  kilimanjaro: {
    title: 'Kilimanjaro',
    body: 'I climbed to Uhuru Peak, the roof of Africa, at 5,895 m.',
  },
  football: {
    title: 'Football',
    body: "A lifelong fan. It sneaks into my projects too, like FPL Simulator and VAFS.",
  },
  tct: {
    title: 'Teenage Cancer Trust',
    body: 'This year I raised £3,000 for Teenage Cancer Trust.',
  },
};

// ---------------------------------------------------------------------------
// Photo wall: polaroids pinned at slightly random spots and angles.
// Add or remove entries and the wall re-arranges itself. The caption is
// written on the polaroid and shown under the full-size photo.
// Use small copies in images/room/ (about 600–900px) so the page stays fast.
// ---------------------------------------------------------------------------
export const PHOTOS = [
  { src: 'images/room/kili.jpg', caption: 'On the roof of Africa.' },
  { src: 'images/room/coast-run.jpg', caption: '' },
  { src: 'images/room/biscuit-sofa.jpg', caption: '' },
  { src: 'images/room/kili-tent.jpg', caption: '' },
  { src: 'images/room/profile-picture.jpg', caption: '' },
  { src: 'images/room/zanzibar-night.jpg', caption: '' },
  { src: 'images/room/cool-tree.jpg', caption: 'These trees only grow on Kilimanjaro!' },
  { src: 'images/room/lakes-sunglasses.jpg', caption: '' },
  { src: 'images/room/kili-drinks.jpg', caption: '' },
  { src: 'images/room/hill.jpg', caption: '' },
  { src: 'images/room/top-gun.jpg', caption: '' },
  { src: 'images/room/zanzibar-selfie.jpg', caption: '' },
  { src: 'images/room/biscuit.jpg', caption: '' },
  { src: 'images/room/mountain.jpg', caption: '' },
  { src: 'images/room/pink-shirt.jpg', caption: '' },
  { src: 'images/room/biscuit-curled.jpg', caption: '' },
  { src: 'images/room/valley.jpg', caption: '' },
];

// ---------------------------------------------------------------------------
// About drawer.
// ---------------------------------------------------------------------------
export const ABOUT = {
  intro: [
    "I'm a Computer Science student at <b>Lancaster University</b>, graduating in 2027 and hoping to become a <b>full-stack software engineer</b>.",
    "I love programming, and I'm always working on creative projects and games in my spare time.",
    "I'm confident in <b>Java, Python and C++</b>. My favourite project is the <b>FPL Simulator</b>, where I used all three.",
  ],
  skills: ['Java', 'Python', 'C++', 'Golang', 'TypeScript', 'Git', 'Linux'],
  experience: [
    {
      role: 'Software Engineer, Summer Internship',
      org: 'BAE Systems',
      url: 'https://www.baesystems.com/en-uk/uk-businesses/digital-intelligence',
      when: 'Jun – Sep 2026',
      body: 'Worked on the ILAS team in a large codebase, with sprint planning, code reviews and end-of-sprint demos.',
    },
    {
      role: 'Micro Internship',
      org: 'RINGMIND',
      url: 'http://ringmind.org/',
      when: 'Dec 2025 – Jan 2026',
      body: 'Fixed bugs and added features to a planetary ring simulator managed by Bron Szerszynski.',
    },
    {
      role: 'Telephone Fundraiser',
      org: 'Lancaster University',
      url: 'https://www.lancaster.ac.uk/giving/student-call-team/',
      when: 'Feb – Mar 2025',
      body: "Part of a team that raised over £160,000 for the university's Opportunity Fund.",
    },
    {
      role: 'Crew Member',
      org: 'KFC',
      url: '',
      when: 'Oct 2022 – Sep 2025',
      body: 'Learnt to present myself professionally with customers and colleagues.',
    },
  ],
  // Split up so simple scrapers can't harvest it.
  email: { user: 'joe_a_r', domain: 'icloud.com' },
};
