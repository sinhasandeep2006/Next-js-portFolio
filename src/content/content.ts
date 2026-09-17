import type { Step } from '@/ui/terminal/runtime'
import type { BuildLogTile, Experience, FieldNote, HealthRow, Project } from './types'

export const identity = {
  name: 'SANDEEP SINHA',
  role: 'SOFTWARE ENGINEER',
  scrollPrompt: 'SCROLL TO INITIALIZE',
  closing: "LET'S BUILD SOMETHING.",
  /**
   * No photograph.
   *
   * With this null the identity acts use the procedural geometric form, which
   * the brief states it prefers over a literal likeness anyway. Set it to a
   * PNG with transparency to restore a real portrait — the alpha channel is
   * then the mask, and no colour heuristics are involved.
   */
  portrait: null as string | null,
  /**
   * Figures that fly in during act 03.
   *
   * Every one is a fact from the CV rather than a round number chosen to look
   * good: three roles in `experience` below, the degree in `education`, and
   * the LeetCode count in `achievements`.
   */
  figures: ['03 ROLES', '8.9 CGPA', '300+ DSA'],
  keywords: ['RAG', 'React', 'Next.js', 'Go', 'Docker', 'TypeScript', 'Kafka', 'Flutter'],
}

export const education = {
  degree: 'B.TECH COMPUTER SCIENCE',
  institution: 'GURU GOBIND SINGH INDRAPRASTHA UNIVERSITY',
  duration: '2023 → PRESENT',
  score: '8.9 CGPA',
  coursework: ['DATA STRUCTURES & ALGORITHMS', 'OOPS', 'DBMS', 'OPERATING SYSTEMS', 'COMPUTER NETWORKS'],
}

/** Competitive and recognition record. Each one is verifiable at `links`. */
export const achievements = [
  { label: 'LEETCODE', detail: '300+ problems solved' },
  { label: 'HACKERRANK', detail: '5-star rating' },
  { label: 'PROJECT HACKATHON', detail: '1st position' },
  { label: 'CODEATHON', detail: '1st position' },
  { label: 'PATENT (LEADER)', detail: 'Interactive web platform for culinary creativity' },
]

/**
 * Roles, most recent first.
 *
 * Act 06 flags index 0 as the current one rather than carrying a boolean, so
 * the order here is load-bearing: the newest role must stay at the top.
 */
export const experience: Experience[] = [
  {
    n: '01',
    company: 'MODICARE',
    role: 'SOFTWARE DEVELOPMENT INTERN (IT)',
    duration: 'JUN 2026 → PRESENT',
    summary: 'AI platforms, agent infrastructure and self-service apps for the KK Modi Group.',
    responsibilities: [
      'AI Roshini: built an interactive learning platform end to end — voice input, RAG retrieval and response generation behind a whiteboard UI.',
      'Shipped a RAG pipeline over 5 PDFs (~1.2K chunks), prototyped on ChromaDB before moving to a JSONL chunk store.',
      'Integrated DeepSeek and Hindi/Hinglish models through Next.js and Express APIs.',
      'APM: tested 50+ REST APIs across 30+ microservices and added a hash-based caching layer to cut redundant computation.',
      'Kirosk: built a self-service kiosk app in Expo and React Native, integrating 30+ APIs from concept to production.',
    ],
    tech: ['TYPESCRIPT', 'NEXT.JS', 'REACT NATIVE', 'GO', 'RAG', 'DOCKER'],
  },
  {
    n: '02',
    company: 'VOYAGEX.AI',
    role: 'SDE INTERN',
    duration: 'MAR 2026 → MAY 2026',
    summary: 'AI-integrated mobile features across the app and the backend behind it.',
    responsibilities: [
      'Built AI-integrated mobile features with Flutter, Riverpod and REST APIs.',
      'Optimised PocketBase synchronisation and API workflows, improving application performance.',
      'Contributed to feature work, debugging and architecture discussions across mobile and backend.',
    ],
    tech: ['FLUTTER', 'RIVERPOD', 'NODE.JS', 'POCKETBASE', 'FIREBASE', 'RAG'],
  },
  {
    n: '03',
    company: 'UNLISTEDSHAREWALA',
    role: 'WEB DEVELOPER INTERN',
    duration: 'FEB 2026 → MAR 2026',
    summary: 'Moved a Laravel backend onto Node and opened up its share datasets.',
    responsibilities: [
      'Migrated backend modules from Laravel to Node.js, Express and MongoDB.',
      'Designed and extended REST APIs for platform features and data services.',
      'Optimised backend systems and improved accessibility of unlisted share datasets.',
    ],
    tech: ['REACT', 'LARAVEL', 'NODE.JS', 'EXPRESS', 'MONGODB', 'MYSQL'],
  },
]

export const projects: Project[] = [
  {
    n: '01',
    name: 'MULTILANGUAGE SYSTEM',
    positioning:
      'A multilingual content delivery platform with real-time translation, scaled through Redis caching and Kafka queues behind a containerised Node API.',
    tech: ['Next.js', 'React', 'Node.js', 'Express', 'MySQL', 'Redis', 'Kafka', 'Docker'],
    pipeline: ['LOCALE', 'TRANSLATE', 'CACHE', 'QUEUE', 'DEPLOY'],
    liveUrl: null,
    sourceUrl: 'https://github.com/sinhasandeep2006/Frontend_Multilang',
    backendUrl: 'https://github.com/sinhasandeep2006/mutliLanguage_system_backend',
    image: null, // TODO:ASSET — e.g. '/projects/multilanguage.png'
    video: null, // TODO:ASSET
  },
  {
    n: '02',
    name: 'AI RESUME ANALYZER',
    positioning:
      'An AI resume analysis platform: drag-and-drop upload, PDF parsing and evaluation workflows behind an interactive React front end.',
    tech: ['React 19', 'Vite 6', 'TypeScript', 'Zustand', 'Tailwind CSS 4', 'PDF.js', 'Spline'],
    pipeline: ['UPLOAD', 'PARSE', 'ANALYSE', 'EVALUATE', 'RECOMMEND'],
    liveUrl: 'https://ai-based-resumer.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/ai-based-resumer',
    backendUrl: null,
    image: '/projects/ai-resume-analyzer.png',
    video: null, // TODO:ASSET
  },
  {
    n: '03',
    name: '3D SHIRT CUSTOMIZER',
    positioning:
      'Design a shirt in real time: pick colours, upload logos or generate AI textures with DALL·E, rendered in Three.js over a Node and MongoDB backend with Cloudinary uploads.',
    tech: ['React', 'Three.js', 'React Three Fiber', 'Valtio', 'Framer Motion', 'OpenAI API', 'Cloudinary', 'Node.js', 'MongoDB'],
    pipeline: ['PICK', 'UPLOAD', 'GENERATE', 'RENDER'],
    liveUrl: 'https://frontend-threejs-agoh.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/frontend-threejs',
    backendUrl: null,
    image: '/projects/shirt-customizer.png',
    video: null,
  },
  {
    n: '04',
    name: 'TASK BUDDY',
    positioning:
      'A collaborative task manager with Firebase Google sign-in, role-based admin dashboards, progress charts, file uploads and Excel report exports behind JWT-secured APIs.',
    tech: ['React', 'Vite', 'Tailwind CSS', 'Firebase Auth', 'JWT', 'Node.js', 'Express', 'MongoDB', 'Recharts', 'ExcelJS'],
    pipeline: ['AUTH', 'ASSIGN', 'TRACK', 'CHART', 'EXPORT'],
    liveUrl: 'https://task-buddy-q3lt.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/task-buddy',
    backendUrl: null,
    image: '/projects/task-buddy.png',
    video: null,
  },
  {
    n: '05',
    name: 'FOREVER',
    positioning:
      'A full-stack eCommerce platform: product search, carts and checkout through Stripe and Razorpay, with an admin dashboard for products and analytics and JWT-based auth.',
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT', 'Stripe', 'Razorpay'],
    pipeline: ['BROWSE', 'CART', 'CHECKOUT', 'PAY', 'MANAGE'],
    liveUrl: 'https://forever-m28p.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/Forever',
    backendUrl: null,
    image: '/projects/forever.png',
    video: null,
  },
  {
    n: '06',
    name: 'BST VISUALIZER',
    positioning:
      'An interactive teaching tool that animates binary search tree insertion, deletion and traversal in D3.js, with controls for the pace of each step.',
    tech: ['React', 'D3.js', 'Bootstrap', 'JavaScript'],
    pipeline: ['INSERT', 'DELETE', 'TRAVERSE', 'ANIMATE'],
    liveUrl: 'https://visualizer-rose.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/Binary-tree',
    backendUrl: null,
    image: '/projects/bst-visualizer.png',
    video: null,
  },
  {
    n: '07',
    name: 'HANGMAN',
    positioning:
      'The classic word game in React and TypeScript, with keyboard interaction, visual feedback on every guess and a layout that works on any screen.',
    tech: ['React', 'TypeScript', 'CSS Modules'],
    pipeline: ['GUESS', 'CHECK', 'REVEAL'],
    liveUrl: 'https://hangman-five-virid.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/Hangman',
    backendUrl: null,
    image: '/projects/hangman.png',
    video: null,
  },
  {
    n: '08',
    name: 'STORY APP',
    positioning:
      'A MERN travel journal: write, edit and search stories by date or keyword, with JWT auth, Multer media uploads and a personal dashboard.',
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT', 'Multer', 'Axios', 'Context API'],
    pipeline: ['AUTH', 'WRITE', 'UPLOAD', 'SEARCH'],
    liveUrl: null,
    sourceUrl: 'https://github.com/sinhasandeep2006/Story_app',
    backendUrl: null,
    image: '/projects/story-app.png',
    video: null,
  },
  {
    n: '09',
    name: 'ADOUGHRABLE',
    positioning:
      'A blogging platform for baking and recipes, with dynamic search, full post CRUD and JWT login, server-rendered with EJS over MongoDB.',
    tech: ['Node.js', 'Express', 'MongoDB', 'EJS', 'Bootstrap', 'JavaScript'],
    pipeline: ['SEARCH', 'READ', 'WRITE', 'PUBLISH'],
    liveUrl: 'https://adoughrable-online-5tkc.onrender.com',
    sourceUrl: 'https://github.com/sinhasandeep2006/bloging',
    backendUrl: null,
    image: '/projects/adoughrable.png',
    video: null,
  },
  {
    n: '10',
    name: 'CFG TO PDA',
    positioning:
      'An educational tool that converts context-free grammars into equivalent pushdown automata and visualises the transitions in D3.js as they are built.',
    tech: ['JavaScript', 'D3.js', 'HTML', 'CSS'],
    pipeline: ['GRAMMAR', 'CONVERT', 'VISUALISE'],
    liveUrl: 'https://convert-cga-to-pda.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/Convert_cga_to_pda',
    backendUrl: null,
    image: '/projects/cfg-to-pda.png',
    video: null,
  },
  {
    n: '11',
    name: 'USER MANAGEMENT',
    positioning:
      'A responsive CRUD front end over a third-party API, with Bootstrap modals, dynamic forms and error handling on every request.',
    tech: ['React', 'Vite', 'Bootstrap', 'Axios'],
    pipeline: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
    liveUrl: 'https://user-mangment.vercel.app/',
    sourceUrl: 'https://github.com/sinhasandeep2006/user-Mangment',
    backendUrl: null,
    image: '/projects/user-management.png',
    video: null,
  },
]

/**
 * The stack, curated to twenty.
 *
 * The CV lists close to fifty technologies. Act 15 scatters this array across
 * a single frame, and past roughly twenty the words start colliding and the
 * field reads as noise rather than range — so this is the breadth that
 * survives being shown all at once, not the full inventory.
 */
export const stack = [
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'Express',
  'Python',
  'Go',
  'Flutter',
  'React Native',
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'Redis',
  'Kafka',
  'Docker',
  'AWS',
  'Linux',
  'RAG',
  'LangChain',
  'CI/CD',
]

/**
 * Lines the entry loader cycles through as the count rises.
 *
 * Every figure is derived from content elsewhere in this file or stated in the
 * brief — nothing here is invented. `at` is the count the line appears on.
 */
export const loaderStages: { at: number; label: string; value: string }[] = [
  { at: 0, label: 'IDENTITY', value: identity.name },
  { at: 22, label: 'EXPERIENCE', value: String(experience.length).padStart(2, '0') },
  { at: 45, label: 'PROJECTS', value: String(projects.length).padStart(2, '0') },
  { at: 68, label: 'STACK', value: String(stack.length) },
  { at: 88, label: 'SYSTEM', value: 'READY' },
]

/**
 * The rolling phrase in the loader's centre band.
 *
 * Each clause names something actually present in this file — the projects,
 * the stack, the work described in `experience` — so the claim the visitor
 * reads first is one the rest of the site goes on to evidence.
 */
export const loaderPhrase = {
  prefix: 'I build',
  words: [
    'interfaces.',
    'APIs.',
    'databases.',
    'AI pipelines.',
    'systems.',
  ],
}

export const fieldNotes: FieldNote[] = [
  {
    n: '01',
    title: 'From Frontend to Database',
    url: 'https://medium.com/stackademic/from-frontend-to-database-connecting-react-and-node-js-to-mysql-for-beginners-baddd2785c11',
  },
  {
    n: '02',
    title: 'Redis Made Simple',
    url: 'https://medium.com/stackademic/redis-made-simple-why-developers-love-it-how-to-launch-instantly-with-docker-8f6e66501a3b',
  },
  {
    n: '03',
    title: 'Node.js 101',
    url: 'https://medium.com/stackademic/node-js-101-what-it-is-why-its-powerful-and-how-to-dive-in-ad08bc94a603',
  },
]

export const links = {
  github: 'https://github.com/sinhaSandeep2006',
  linkedin: 'https://www.linkedin.com/in/sandeep-sinha-full-stack',
  medium: 'https://medium.com/@avta',
  leetcode: 'https://leetcode.com/u/sinhaSandeep/',
  hackerrank: 'https://www.hackerrank.com/profile/avatdell',
  /**
   * Served straight out of public/. Static export copies that directory to the
   * site root, so this is a real file at build time rather than a route —
   * which is also why content.test.ts can assert the file is actually there.
   */
  resume: '/sandeep-sinha-resume.pdf',
  email: 'mailto:sandeep.sinha.dev@gmail.com',
  phone: 'tel:+919871586457',
}

export const buildLog: BuildLogTile[] = (
  ['TERMINAL', 'DOCKER', 'API', 'DATABASE', 'AI / RAG', 'CI/CD'] as const
).map((label) => ({
  label,
  webm: null, // TODO:ASSET — 3-8s clip
  mp4: null, // TODO:ASSET
  poster: '/posters/placeholder.svg',
}))

export const healthStatus: HealthRow[] = [
  { label: 'APPLICATION', status: 'ONLINE' },
  { label: 'API', status: 'ONLINE' },
  { label: 'DATABASE', status: 'ONLINE' },
]

/**
 * The deploy sequence fails once and succeeds on retry.
 *
 * Deliberate: the design requires a failure state, and simulated logs would
 * otherwise leave it dead code. Making failure canon is truer to engineering
 * than a flawless build, and it makes the ONLINE payoff earned.
 */
const deploy: Step[] = [
  { t: 'cmd', text: '$ cd multilanguage-system' },
  { t: 'cmd', text: '$ npm install' },
  { t: 'out', lines: ['Resolving dependencies...', 'Downloading packages...', 'Installing...'] },
  { t: 'ok', text: '428 packages installed' },
  { t: 'cmd', text: '$ npm run build' },
  { t: 'out', lines: ['vite building for production...'] },
  { t: 'fail', text: 'BUILD FAILED — Module not found: ./locale/registry' },
  { t: 'cmd', text: '$ npm run build' },
  {
    t: 'out',
    lines: ['vite building for production...', 'modules transformed', 'assets generated'],
  },
  { t: 'ok', text: 'build completed' },
  { t: 'cmd', text: '$ docker compose up -d' },
  { t: 'out', lines: ['[+] Running 3/3', '  frontend', '  backend', '  database'] },
  { t: 'cmd', text: '$ deploy' },
  { t: 'progress', label: 'Uploading build', ms: 1400 },
  { t: 'out', lines: ['Building container...', 'Starting services...', 'Health check...'] },
  { t: 'ok', text: 'DEPLOYMENT SUCCESSFUL' },
  { t: 'ok', text: 'HEALTH CHECK PASSED' },
  { t: 'ok', text: 'APPLICATION ONLINE' },
]

const contact: Step[] = [
  { t: 'cmd', text: '$ contact sandeep' },
  { t: 'prompt', field: 'NAME' },
  { t: 'prompt', field: 'EMAIL' },
  { t: 'prompt', field: 'MESSAGE' },
  { t: 'cmd', text: '$ send' },
  { t: 'ok', text: 'MESSAGE TRANSMITTED' },
]

const slug = (p: Project) => p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

/**
 * Dummy sessions for a project card's terminal. The deploy ends on a one-second
 * pause, so the preview (link or video) lands a beat after SUCCESS, not with it.
 */
export function projectScripts(p: Project): { deploy: Step[]; error: Step[] } {
  const s = slug(p)
  return {
    deploy: [
      { t: 'cmd', text: `$ git clone github.com/sinhaSandeep2006/${s}` },
      { t: 'cmd', text: '$ npm ci' },
      { t: 'out', lines: ['Resolving dependencies...', `added ${180 + p.tech.length * 31} packages`], speed: 300 },
      { t: 'cmd', text: '$ npm run build' },
      { t: 'progress', label: 'Building', ms: 1800 },
      { t: 'out', lines: p.pipeline.map((stage) => `  ✓ ${stage.toLowerCase()}`), speed: 160 },
      { t: 'cmd', text: `$ deploy ${s} --prod` },
      { t: 'progress', label: 'Uploading', ms: 1200 },
      { t: 'ok', text: 'DEPLOYMENT SUCCESSFUL' },
      { t: 'wait', ms: 1000 },
    ],
    error: [
      { t: 'cmd', text: `$ tail -n 40 logs/${s}/build.log` },
      { t: 'out', lines: ['[12:04:11] npm run build', '[12:04:13] compiling 214 modules...'], speed: 180 },
      { t: 'fail', text: `ERROR  Module not found: Can't resolve './config/${p.pipeline[0].toLowerCase()}'` },
      {
        t: 'out',
        lines: [
          '    at ModuleResolver.resolve (resolver.js:88:15)',
          '    at Compilation.build (compilation.js:412:9)',
          '[12:04:14] exit code 1',
          '[12:06:02] fix: add missing config module',
        ],
        speed: 140,
      },
      { t: 'ok', text: 'resolved in next build' },
    ],
  }
}

export const scripts = {
  deploy,
  contact,
  eggCommands: {
    help: { description: 'List available commands' },
    projects: { description: 'View projects' },
    experience: { description: 'View experience' },
    stack: { description: 'View technology stack' },
    github: { description: 'Open GitHub' },
    contact: { description: 'Contact Sandeep' },
  } as Record<string, { description: string }>,
}
