/**
 * Single source of truth for all portfolio content.
 * Edit anything here and every section updates automatically.
 */

export const NAV_LINKS = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
]

/* Punchy, scroll-revealed lines — one line per array entry */
export const ABOUT_LINES = [
  'Full Stack Developer with 1.5+ years of professional experience.',
  'I design and ship end-to-end web applications.',
  'From database schema & REST API design to responsive, interactive UIs.',
  'Frontend — React · Next.js · Redux Toolkit.',
  'Backend — Node.js · Express · MySQL · MongoDB.',
  'Three live production projects shipped at an agency — a payment-integrated e-commerce platform, a device-locked Electron portal, and a full-stack portfolio app.',
]

export const ABOUT_STATS = [
  { value: '1.5+', label: 'Years of experience' },
  { value: '3', label: 'Live production projects' },
  { value: '10+', label: 'Technologies shipped' },
]

/* accent maps into the ACCENT_TEXT palette below so every group gets a hue */
export const SKILL_GROUPS = [
  { name: 'Frontend', accent: 0, skills: ['React.js', 'Next.js', 'JavaScript (ES6+)', 'HTML5', 'CSS3'] },
  { name: 'State Management', accent: 1, skills: ['Redux', 'Redux Toolkit'] },
  { name: 'Styling', accent: 2, skills: ['Tailwind CSS', 'Bootstrap 5', 'Material UI', 'Figma'] },
  { name: 'Backend', accent: 0, skills: ['Node.js', 'Express.js', 'REST API Design'] },
  { name: 'Databases', accent: 1, skills: ['MySQL', 'MongoDB'] },
  { name: 'Tools', accent: 2, skills: ['Git', 'GitHub', 'Electron.js', 'Vercel', 'Razorpay API'] },
  {
    name: 'Concepts',
    accent: 0,
    skills: [
      'Full Stack Architecture',
      'SSR / CSR',
      'Authentication & Authorization',
      'Permission-Based Access Control',
      'Responsive Design',
    ],
  },
]

export const ACCENT_TEXT = ['text-accent', 'text-accent-2', 'text-accent-3']
export const ACCENT_DOT = ['bg-accent', 'bg-accent-2', 'bg-accent-3']

export const EXPERIENCE = {
  role: 'Full Stack Developer',
  company: 'Banyan Infotech',
  location: 'Coimbatore',
  period: 'Dec 2023 — Present',
  summary:
    'End-to-end development of production client applications — from system design and API development to frontend implementation and deployment.',
  points: [
    'Delivered 3 production-grade client projects end-to-end — system design, API development, frontend implementation, and deployment — collaborating directly with clients and engineers.',
    'Built the full stack of a B2C e-commerce platform (aammii.com): REST APIs, OTP-based authentication, a 3-tier category system (category → sub-category → sub-child), Redux Toolkit state management, and Razorpay payment gateway integration.',
    'Architected a secure, device-locked sales portal (sales.stgroup.co.in) using Electron.js with cross-platform machine fingerprinting (Windows MachineGuid/SHA-256, macOS motherboard serial) for single-device authentication.',
    'Engineered a permission-based document viewer (images, videos, PDFs, PPT, Excel) with role-gated access control.',
    'Developed stmplastic.com using Next.js with SSR for improved load performance and SEO.',
    'Maintained clean, reviewable code using Git/GitHub in an agile team environment.',
  ],
}

export const PROJECTS = [
  {
    index: '01',
    title: 'Nebula E-Commerce',
    tag: 'Full Stack',
    live: 'https://nebula-e-com.vercel.app',
    github: 'https://github.com/ANISH-351/nebula-e-com',
    tech: ['React', 'Redux', 'Tailwind', 'Express', 'MySQL'],
    bullets: [
      'Designed and built the complete full stack independently — React/Redux frontend, Express REST APIs, MySQL database.',
      'Architected the MySQL schema covering users, products, categories, cart, orders and wishlists with relational joins.',
      'Built RESTful Express APIs for product catalog, JWT auth, cart management, order processing, and Razorpay integration.',
      'Managed global client-side state (cart, wishlist, auth, filters) with Redux Toolkit.',
      'Implemented featured products, new arrivals, multi-level category browsing, product detail pages, wishlist, cart, and order history.',
    ],
  },
  {
    index: '02',
    title: 'Aammii E-Commerce',
    tag: 'B2C Platform',
    live: 'https://aammii.com',
    github: null,
    tech: ['React', 'Redux', 'Bootstrap', 'Node.js', 'REST APIs'],
    bullets: [
      'Contributed to the full stack of a live production shopping platform.',
      'Implemented OTP-based login flow for improved security.',
      'Built a 3-tier category hierarchy synced with API data.',
      'Managed cart, session, and category state with Redux Toolkit; fully responsive 320px to 1440px.',
    ],
  },
  {
    index: '03',
    title: 'ST Group Sales Portal',
    tag: 'Desktop App',
    live: 'https://sales.stgroup.co.in',
    github: null,
    tech: ['React', 'Tailwind', 'Electron.js', 'Node.js'],
    bullets: [
      'Built a device-locked desktop app — browser users see a download prompt, only verified machine fingerprints authenticate.',
      'Built a Node.js/Express endpoint to validate SHA-256 machine fingerprints and issue session tokens to registered devices.',
      'Developed a unified file viewer supporting 5+ file types with role-based permission checks.',
    ],
  },
  {
    index: '04',
    title: 'STM Plastic',
    tag: 'Corporate Site',
    live: 'https://stmplastic.com',
    github: null,
    tech: ['Next.js', 'Tailwind CSS', 'SSR'],
    bullets: [
      'Built a company marketing site with Next.js SSR for fast time-to-first-byte and improved Google indexability.',
    ],
  },
]

export const EDUCATION = [
  {
    degree: 'B.Sc. Computer Science',
    school: 'SNMV College of Arts and Science',
    period: '2021 — 2024',
    meta: 'Aggregate: 73%',
  },
  {
    degree: 'HSC',
    school: 'Dr. V.G.N Matriculation Higher Secondary School',
    period: '2021',
    meta: 'Score: 78%',
  },
]

export const CERTIFICATIONS = [
  'Scaler — JavaScript Core & Advanced',
  'Scaler — React.js',
  'ICT & Honeywell — Artificial Intelligence',
]

export const CONTACT = {
  tagline: "Let's build something.",
  email: 'anishani351@gmail.com',
  phone: '+91 82200 11127',
  location: 'Coimbatore, Tamil Nadu',
  github: 'https://github.com/ANISH-351',
  githubHandle: 'ANISH-351',
}